use anyhow::{Result, ensure};
use base64::{Engine, engine::general_purpose::STANDARD};
use clap::{Parser, Subcommand};
use genesis::{
    config::{Calendar, Config},
    terrain::Terrain,
};
use std::path::PathBuf;
#[derive(Parser)]
#[command(version, about = "GENESIS – The Emergence Project")]
struct Cli {
    #[command(subcommand)]
    command: Option<Command>,
}
#[derive(Subcommand)]
enum Command {
    /// Getrennte Beispielwelt mit befristetem Lesezugang im eigenen Netz
    Demo {
        #[arg(long)]
        address: std::net::Ipv4Addr,
        #[arg(long)]
        db: PathBuf,
        #[arg(long, default_value_t = 2027)]
        seed: u64,
        #[arg(long, default_value_t = 120)]
        minutes: u64,
    },
    /// Datenbank nur lesend prüfen, auf Wunsch jeden gespeicherten Zustand nachrechnen
    Verify {
        #[arg(long, default_value = "data/genesis.sqlite")]
        db: PathBuf,
        #[arg(long)]
        world: Option<i64>,
        #[arg(long)]
        replay: bool,
    },
    /// Hardwaremessung, je Probe in einem eigenen Prozess
    Bench {
        #[arg(long, default_value = "100,500,1000,5000,10000", value_delimiter = ',')]
        populations: Vec<usize>,
        #[arg(long, default_value_t = 42)]
        seed: u64,
        #[arg(long, default_value_t = 512)]
        size: usize,
        #[arg(long, default_value_t = 72)]
        hours: u64,
        #[arg(long, default_value_t = 3)]
        repeats: usize,
        #[arg(long)]
        out: PathBuf,
    },
    #[command(hide = true)]
    Measure {
        population: usize,
        seed: u64,
        size: usize,
        hours: u64,
        repetition: usize,
    },
    /// Lokales Observatorium im Browser bereitstellen
    Serve {
        #[arg(long, default_value = "data/genesis.sqlite")]
        db: PathBuf,
        #[arg(long, default_value_t = 8731)]
        port: u16,
        #[arg(long)]
        no_open: bool,
    },
    /// Einen reproduzierbaren Lauf ohne Oberfläche starten
    Run {
        #[arg(long)]
        config: Option<PathBuf>,
        #[arg(long)]
        seed: Option<u64>,
        #[arg(long)]
        size: Option<usize>,
        #[arg(long)]
        population: Option<usize>,
        #[arg(long, default_value_t = 168)]
        hours: u64,
        #[arg(long)]
        inspect: Option<u64>,
        /// Weitere JSON-Parameter, z. B. --set communication=false --set vision=6
        #[arg(long = "set", value_name = "SCHLÜSSEL=WERT")]
        overrides: Vec<String>,
        #[arg(long)]
        out: Option<PathBuf>,
        /// Zusätzlich eine im Dashboard fortsetzbare Datenbank erzeugen
        #[arg(long, requires = "out")]
        sqlite: bool,
        #[arg(long, value_delimiter = ',', requires = "out")]
        snapshots: Vec<u64>,
        /// Plattformrechnung der ursprünglichen E01–E04-Reihe für alte Vergleichsläufe
        #[arg(long)]
        legacy_math: bool,
    },
    /// Getrennter Verlustversuch mit unveränderter Kontrolle und zwei Eingriffsgruppen
    Loss {
        #[arg(long)]
        plan: PathBuf,
        #[arg(long)]
        out: PathBuf,
    },
    /// Gepaarte Versuche aus einem JSON-Plan
    Experiment {
        #[arg(long)]
        plan: PathBuf,
        #[arg(long)]
        out: PathBuf,
        #[arg(long, default_value_t = 1)]
        jobs: usize,
    },
    /// Eine subjektive Wahrnehmung vor dem ersten Schritt exportieren
    Probe {
        #[arg(long, default_value_t = 42)]
        seed: u64,
        #[arg(long, default_value_t = 1)]
        id: u64,
        #[arg(long, default_value_t = 512)]
        size: usize,
        #[arg(long, default_value_t = 100)]
        population: usize,
    },
    /// Eine interaktive, vollständig lokale Geländekarte als HTML exportieren
    Atlas {
        #[arg(long, default_value_t = 42)]
        seed: u64,
        #[arg(long, default_value_t = 512)]
        size: usize,
        #[arg(long, default_value_t = 0)]
        hours: u64,
        #[arg(long, default_value = "atlas.html")]
        out: PathBuf,
    },
}
fn main() -> Result<()> {
    match Cli::parse().command.unwrap_or_else(|| Command::Serve {
        db: "data/genesis.sqlite".into(),
        port: 8731,
        no_open: false,
    }) {
        Command::Demo {
            address,
            db,
            seed,
            minutes,
        } => genesis::phone::demonstration(&db, address, seed, minutes)?,
        Command::Verify { db, world, replay } => {
            let checked = genesis::storage::verify_database(&db, world, replay)?;
            println!("{}", serde_json::to_string_pretty(&checked)?);
        }
        Command::Bench {
            populations,
            seed,
            size,
            hours,
            repeats,
            out,
        } => genesis::benchmark::benchmark(&populations, seed, size, hours, repeats, &out)?,
        Command::Measure {
            population,
            seed,
            size,
            hours,
            repetition,
        } => {
            let m = genesis::benchmark::measure(
                Config {
                    population,
                    seed,
                    size,
                    ..Config::default()
                },
                hours,
                repetition,
            )?;
            println!("{}", serde_json::to_string(&m)?);
        }
        Command::Serve { db, port, no_open } => genesis::server::serve(&db, port, !no_open)?,
        Command::Run {
            config,
            seed,
            size,
            population,
            hours,
            inspect,
            overrides,
            out,
            sqlite,
            snapshots,
            legacy_math,
        } => {
            use genesis::experiment::{Job, RunRow, run};
            let mut cfg = if let Some(path) = config {
                serde_json::from_slice::<serde_json::Value>(&std::fs::read(path)?)?
            } else {
                serde_json::json!({})
            };
            ensure!(cfg.is_object(), "Konfiguration als JSON-Objekt angeben");
            for entry in overrides {
                let Some((key, value)) = entry.split_once('=') else {
                    anyhow::bail!("Parameter als Schlüssel=Wert angeben");
                };
                cfg[key] = serde_json::from_str(value)?;
            }
            if let Some(seed) = seed {
                cfg["seed"] = seed.into();
            }
            if let Some(size) = size {
                cfg["size"] = size.into();
            }
            if legacy_math {
                cfg["arithmetic"] = "native".into();
            }
            if let Some(population) = population {
                cfg["population"] = population.into();
            }
            ensure!(
                snapshots.iter().all(|&h| h <= hours && h > 0),
                "Momentaufnahme außerhalb der Laufzeit"
            );
            let c = genesis::api::parse_config(cfg)?;
            let s = run(
                c,
                Job {
                    name: "Einzellauf",
                    hours,
                    snapshots: &snapshots,
                    out: out.as_deref(),
                    sqlite,
                },
            )?;
            println!(
                "{}",
                serde_json::to_string_pretty(
                    &serde_json::json!({"summary":RunRow::capture(&s,"Einzellauf"),
                "time":s.world.calendar(),"deaths":s.world.deaths,"person":inspect.and_then(|id|s.world.person(id)),"findings":s.observer.analysis.first})
                )?
            );
        }
        Command::Loss { plan, out } => genesis::loss::study(&plan, &out)?,
        Command::Experiment { plan, out, jobs } => genesis::experiment::batch(&plan, &out, jobs)?,
        Command::Probe {
            seed,
            id,
            size,
            population,
        } => {
            use genesis::{
                person::founders,
                sense::{Spatial, View},
            };
            let c = Config {
                seed,
                size,
                population,
                ..Config::default()
            }
            .normalized()?;
            let map = Terrain::generate(&c);
            let people = founders(&c, &map);
            let p = people
                .iter()
                .find(|p| p.id == id)
                .ok_or_else(|| anyhow::anyhow!("Unbekannte Person"))?;
            let mut s = Spatial::default();
            s.rebuild(&people, &c);
            let mut view = View::default();
            let mut rng = p.rng;
            view.sense(p, &map, &s, &Calendar::at(0, &c), &c, &mut rng);
            println!(
                "{}",
                serde_json::to_string_pretty(&serde_json::json!({"person":p,"view":view}))?
            );
        }
        Command::Atlas {
            seed,
            size,
            hours,
            out,
        } => {
            let js = include_str!(concat!(env!("OUT_DIR"), "/atlas.js"));
            ensure!(
                !js.is_empty(),
                "Bitte zuerst npm ci und npm run build ausführen und neu kompilieren"
            );
            let c = Config {
                seed,
                size,
                ..Config::default()
            }
            .normalized()?;
            let mut world = Terrain::generate(&c);
            for tick in 1..=hours {
                world.advance(&Calendar::at(tick, &c), &c);
            }
            let map = STANDARD.encode(world.raster());
            let html = format!(
                r#"<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>GENESIS · Atlas {seed}</title>
<style>body{{margin:0;background:#103245;color:#effaf4;font:14px system-ui}}canvas{{display:block;width:100vw;height:100dvh;cursor:grab}}header,aside{{position:absolute;left:2vw;right:2vw;padding:15px 20px;display:flex;flex-wrap:wrap;gap:14px;align-items:center;background:#081e27e0;border:1px solid #ffffff27;border-radius:12px}}header{{top:2vh}}aside{{bottom:2vh}}span{{padding-left:6px;border-left:5px solid}}button{{background:#b4edcb;color:#10242c;border:0;border-radius:6px;padding:8px 12px;cursor:pointer;margin-left:auto}}strong{{letter-spacing:4px}}</style>
<canvas tabindex="0" aria-label="Geländekarte"></canvas><header><strong>GENESIS</strong> Atlas · Seed {seed} · {size} × {size} · {hours} h <output>Klicken zum Erkunden · Ziehen und Zoomen</output><button>Gesamtansicht</button></header><aside></aside><script id="map" type="application/octet-stream">{map}</script><script>{js}</script></html>"#
            );
            std::fs::write(&out, html)?;
            println!("Atlas: {}", out.display());
        }
    }
    Ok(())
}
