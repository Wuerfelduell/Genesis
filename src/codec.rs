//! State codec shared by SQLite and IndexedDB. No database or clock dependency.
use crate::{
    config::Config,
    observer::{Buffer, Entry, State},
};
use anyhow::{Context, Result, ensure};
use flate2::{Compression, read::ZlibDecoder, write::ZlibEncoder};
use std::io::{BufReader, BufWriter, Read};
pub struct Packed {
    pub bytes: Vec<u8>,
    pub hash: String,
}
impl Packed {
    pub fn encode(state: &State) -> Result<Self> {
        // A terrain contains millions of scalar writes. Pass blocks, not individual bytes, to zlib.
        let mut stream = BufWriter::with_capacity(
            128 * 1024,
            ZlibEncoder::new(Vec::new(), Compression::fast()),
        );
        bincode::serialize_into(&mut stream, state)?;
        let zip = stream.into_inner().map_err(|e| e.into_error())?;
        let bytes = zip.finish()?;
        let hash = blake3::hash(&bytes).to_hex().to_string();
        Ok(Self { bytes, hash })
    }
    pub fn decode(self) -> Result<State> {
        ensure!(
            blake3::hash(&self.bytes).to_hex().as_str() == self.hash,
            "Prüfsumme des Spielstands stimmt nicht"
        );
        let mut decoder =
            BufReader::with_capacity(128 * 1024, ZlibDecoder::new(self.bytes.as_slice()));
        let state: State =
            bincode::deserialize_from(&mut decoder).context("Spielstand unlesbar")?;
        ensure!(
            decoder.read(&mut [0u8; 1])? == 0,
            "Zusatzdaten im Spielstand"
        );
        state.world.config.validate()?;
        let n = state.world.config.size;
        ensure!(
            state.world.map.n == n && state.world.map.tiles.len() == n * n,
            "Ungültiges Kartenraster"
        );
        Ok(state)
    }
}
pub fn validate_name(name: &str) -> Result<&str> {
    let s = name.trim();
    ensure!(
        !s.is_empty() && s.chars().count() <= 80 && !s.chars().any(|c| c.is_control()),
        "Bitte 1 bis 80 druckbare Zeichen verwenden"
    );
    Ok(s)
}
pub fn intervene(state: &mut State, changes: &serde_json::Value) -> Result<Buffer> {
    let mut b = Buffer::default();
    if !changes.is_null() {
        let obj = changes
            .as_object()
            .context("Eingriffe müssen ein JSON-Objekt sein")?;
        let mut cfg = serde_json::to_value(&state.world.config)?;
        for (key, value) in obj {
            ensure!(
                matches!(
                    key.as_str(),
                    "resources"
                        | "climate"
                        | "rainfall"
                        | "memory"
                        | "learning"
                        | "communication"
                        | "inheritance"
                        | "mutation"
                        | "vision"
                        | "hearing"
                        | "planning"
                        | "autosave"
                ),
                "Änderung von {key} im laufenden Modell ausgeschlossen"
            );
            cfg[key] = value.clone();
        }
        state.world.config = serde_json::from_value::<Config>(cfg)?.normalized()?;
        if !obj.is_empty() {
            state.observer.entry(
                &mut b,
                Entry {
                    seq: 0,
                    tick: state.world.tick,
                    cell: 0,
                    people: Vec::new(),
                    kind: "Eingriff".into(),
                    text: format!("Im Abzweig wurden Modellparameter geändert. {changes}"),
                    uncertainty: None,
                    prior: Vec::new(),
                    fact: None,
                },
            );
        }
    }
    Ok(b)
}
