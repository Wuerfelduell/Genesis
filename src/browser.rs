//! One kernel per Web Worker. Rust owns both transfer buffers. JS copies the response
//! before calling another export. There is no DOM, host clock, entropy or network import.
use crate::{
    codec::{Packed, intervene},
    config::Config,
    observer::{Buffer, State, Summary, period_bounds},
    research,
    terrain::Terrain,
    view,
    world::{Runtime, World},
};
use anyhow::{Context, Result, bail, ensure};
use serde::Serialize;
use serde_json::{Value, json};
use std::cell::RefCell;

#[derive(Default)]
struct Kernel {
    input: Vec<u8>,
    output: Vec<u8>,
    state: Option<State>,
    runtime: Runtime,
    pending: Buffer,
}
thread_local! {static SESSION:RefCell<Kernel>=RefCell::default();}

#[unsafe(no_mangle)]
pub extern "C" fn reserve(n: usize) -> *mut u8 {
    SESSION.with_borrow_mut(|k| {
        k.input.resize(n, 0);
        k.input.as_mut_ptr()
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn result_size() -> usize {
    SESSION.with_borrow(|k| k.output.len())
}
#[unsafe(no_mangle)]
pub extern "C" fn result_ptr() -> *const u8 {
    SESSION.with_borrow(|k| k.output.as_ptr())
}
/// 0 = success, 1 = a UTF-8 error. The caller knows the expected result type.
#[unsafe(no_mangle)]
pub extern "C" fn execute(binary: u32) -> u32 {
    SESSION.with_borrow_mut(|k| match k.command(binary != 0) {
        Ok(bytes) => {
            k.output = bytes;
            0
        }
        Err(err) => {
            k.output = format!("{err:#}").into_bytes();
            1
        }
    })
}
fn send(v: impl Serialize) -> Result<Vec<u8>> {
    Ok(serde_json::to_vec(&v)?)
}
#[derive(Serialize)]
struct Metadata<'a> {
    config: &'a Config,
    seed: String,
    model: &'static str,
    format: u32,
    summary: Summary,
}
impl Kernel {
    fn command(&mut self, binary: bool) -> Result<Vec<u8>> {
        if binary {
            ensure!(self.input.len() > 64, "Speicherstand unvollständig");
            let hash = std::str::from_utf8(&self.input[..64])?.to_owned();
            let bytes = self.input.split_off(64);
            self.state = Some(Packed { hash, bytes }.decode()?);
            self.runtime = Runtime::default();
            self.pending.clear();
            return send(true);
        }
        let mut v: Value = serde_json::from_slice(&self.input)?;
        let op = v["op"].as_str().context("Befehl fehlt")?.to_owned();
        match op.as_str() {
            "defaults" => return send(Config::default()),
            "preview" => {
                let size = serde_json::from_value(v["size"].take())?;
                ensure!(size <= 512, "Vorschau zu groß");
                let seed = v["seed"].as_str().context("Seed fehlt")?.parse()?;
                let cfg = Config {
                    size,
                    seed,
                    ..Config::default()
                }
                .normalized()?;
                return Ok(Terrain::generate(&cfg).raster());
            }
            "init" => {
                let c = view::parse_config(v["config"].take())?;
                let state = State::from_world(World::new(c)?);
                self.pending.clear();
                self.pending.points.push(state.summary());
                self.runtime = Runtime::default();
                self.state = Some(state);
            }
            _ => {}
        }
        let s = self.state.as_mut().context("Welt noch nicht geladen")?;
        match op.as_str() {
            "step" => {
                let n = v["n"].as_u64().unwrap_or(1);
                ensure!((1..=64).contains(&n), "Ungültige Schrittzahl");
                for _ in 0..n {
                    s.step(&mut self.runtime, &mut self.pending);
                }
                send(s.world.tick)
            }
            "init" | "meta" => send(Metadata {
                config: &s.world.config,
                seed: s.world.config.seed.to_string(),
                model: s.world.config.arithmetic.model(),
                format: s.world.config.arithmetic.format(),
                summary: s.summary(),
            }),
            "intervene" => {
                ensure!(
                    self.pending.events.is_empty() && self.pending.points.is_empty(),
                    "Abzweig benötigt einen gespeicherten Zustand"
                );
                self.pending = intervene(s, &v["changes"])?;
                send(true)
            }
            "pack" => {
                let packed = Packed::encode(s)?;
                let mut out = Vec::with_capacity(64 + packed.bytes.len());
                out.extend_from_slice(packed.hash.as_bytes());
                out.extend(packed.bytes);
                Ok(out)
            }
            "pending" => send((&self.pending.events, &self.pending.points)),
            "ack" => {
                self.pending.clear();
                send(true)
            }
            "frame" => send(view::frame(
                s,
                v["layer"].as_str().unwrap_or("land"),
                v["person"].as_u64(),
                serde_json::from_value(v["cell"].clone())?,
            )?),
            "fingerprint" => send(view::fingerprint(s)),
            "raster" => Ok(s.world.map.raster()),
            "analysis" => send(view::analysis(
                s,
                serde_json::from_value(v["sizes"].take())?,
            )),
            "bounds" => {
                let at = v["at"].as_u64().unwrap_or(s.world.tick);
                ensure!(at <= s.world.tick, "Zeitraum in der Zukunft");
                let (from, to) = period_bounds(
                    at,
                    v["period"].as_str().context("Zeitraum fehlt")?,
                    s.world.config.year(),
                )
                .context("Unbekannter Zeitraum")?;
                send(json!([from, to.min(s.world.tick)]))
            }
            "report" => {
                let first = serde_json::from_value(v["first"].take())?;
                let last = if v["last"].is_null() {
                    s.summary()
                } else {
                    serde_json::from_value(v["last"].take())?
                };
                send(s.narrative(
                    &first,
                    &last,
                    v["period"].as_str().context("Berichtstyp fehlt")?,
                ))
            }
            "export" => match v["format"].as_str() {
                Some("json") => send(research::results(s)),
                Some("csv") => research::life_csv(s),
                _ => bail!("Unbekanntes Format"),
            },
            _ => bail!("Unbekannter Befehl für Browserkern"),
        }
    }
}
