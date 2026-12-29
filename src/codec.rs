//! State codec shared by SQLite and IndexedDB. No database or clock dependency.
use crate::{
    config::{Arithmetic, Config},
    observer::{Buffer, Entry, State},
};
use anyhow::{Context, Result, ensure};
use flate2::{Compression, read::ZlibDecoder, write::ZlibEncoder};
use std::io::{BufReader, BufWriter, Read};
pub struct Packed {
    pub bytes: Vec<u8>,
    pub hash: String,
}
const V2: &[u8] = b"GENESIS\x02";
impl Packed {
    pub fn encode(state: &State) -> Result<Self> {
        // A terrain contains millions of scalar writes. Pass blocks, not individual bytes, to zlib.
        let prefix = match state.world.config.arithmetic {
            Arithmetic::Portable => V2.to_vec(),
            Arithmetic::Native => Vec::new(),
        };
        let mut stream =
            BufWriter::with_capacity(128 * 1024, ZlibEncoder::new(prefix, Compression::fast()));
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
        let (compressed, profile, field) = if let Some(stream) = self.bytes.strip_prefix(V2) {
            (stream, Arithmetic::Portable, vec![])
        } else {
            (
                self.bytes.as_slice(),
                Arithmetic::Native,
                bincode::serialize(&Arithmetic::Native)?,
            )
        };
        // State begins with World, which begins with Config. Reintroduce the
        // missing v1 tag as a reader prefix, without rewriting the original.
        let mut decoder = BufReader::with_capacity(
            128 * 1024,
            field.as_slice().chain(ZlibDecoder::new(compressed)),
        );
        let state: State =
            bincode::deserialize_from(&mut decoder).context("Spielstand unlesbar")?;
        ensure!(
            state.world.config.arithmetic == profile,
            "Inkonsistentes Rechenmodell"
        );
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

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        config::Arithmetic,
        world::{Runtime, World},
    };
    #[test]
    fn both_profiles_survive_save_branch_and_replay() -> Result<()> {
        for profile in [Arithmetic::Native, Arithmetic::Portable] {
            let config = Config {
                arithmetic: profile,
                seed: 27,
                size: 64,
                population: 35,
                ..Default::default()
            };
            let mut start = State::from_world(World::new(config)?);
            let mut rt = Runtime::default();
            let mut b = Buffer::default();
            for _ in 0..73 {
                start.step(&mut rt, &mut b)
            }
            let packed = Packed::encode(&start)?;
            assert_eq!(
                packed.bytes.starts_with(V2),
                profile == Arithmetic::Portable
            );
            let mut restored = packed.decode()?;
            assert_eq!(restored.world.config.arithmetic, profile);
            assert_eq!(start.world.digest(), restored.world.digest());
            let mut other = Runtime::default();
            for _ in 0..52 {
                start.step(&mut rt, &mut b);
                restored.step(&mut other, &mut Buffer::default());
            }
            assert_eq!(start.world.digest(), restored.world.digest());
            intervene(&mut restored, &serde_json::json!({"learning":0.2}))?;
            assert_eq!(restored.world.config.arithmetic, profile);
            assert!(intervene(&mut restored, &serde_json::json!({"arithmetic":"native"})).is_err());
        }
        Ok(())
    }
    #[test]
    fn standard_profile_matches_the_independent_browser_checkpoints() -> Result<()> {
        let mut state = State::from_world(World::new(Config::default())?);
        let mut rt = Runtime::default();
        for hour in 1..=168 {
            state.step(&mut rt, &mut Buffer::default());
            if hour == 24 {
                assert_eq!(
                    state.world.digest(),
                    "bc8ca8e608950b410cd8410deb8d3f561c9c0fa8dc7a5c9594d1a49d1747dfee"
                );
            }
        }
        assert_eq!(
            state.world.digest(),
            "0753416b458d0b38715bb95bfc35a0abee51cd1e8132c0aeac786b4041a03d36"
        );
        Ok(())
    }
}
