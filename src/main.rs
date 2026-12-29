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
    command: Command,
}
#[derive(Subcommand)]
enum Command {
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
    match Cli::parse().command {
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
