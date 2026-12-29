//! Emit verified E01 replay receipts, never person data or executable state.
//! Run from the repository root with cargo run --release --example timeline -- <new.json>
use anyhow::{Context, Result, ensure};
use genesis::{
    config::{Config, HOURS, MODEL},
    observer::{Buffer, State},
    world::{Runtime, World},
};
use serde_json::{Value, json};
use std::io::Write;

fn main() -> Result<()> {
    let path = std::env::args_os().nth(1).context("Ausgabedatei fehlt")?;
    let reference: Value = serde_json::from_slice(&std::fs::read("docs/daten/studie.json")?)?;
    let study = &reference["first"];
    let config = Config::default().normalized()?;
    ensure!(
        MODEL == "genesis-0.1.1"
            && config.seed == 42
            && config.size == 512
            && config.population == 100,
        "Der E01-Prüflauf setzt das dokumentierte portable Modell voraus."
    );
    let mut state = State::from_world(World::new(config.clone())?);
    let mut rt = Runtime::default();
    let mut buffer = Buffer::default();
    let mut points = Vec::new();
    let end = study["summary"]["hours"]
        .as_u64()
        .context("E01-Laufzeit fehlt")?;
    ensure!(end == 115200 && study["days"].as_array().is_some_and(|d| d.len() == 4801));
    for hour in 0..=end {
        if hour != 0 {
            state.step(&mut rt, &mut buffer);
            buffer.clear();
        }
        if hour.is_multiple_of(HOURS) {
            let t = &state.observer.totals;
            let day = (hour / HOURS) as usize;
            ensure!(
                study["days"][day]
                    == json!([
                        state.world.people.len(),
                        t.births,
                        t.deaths,
                        t.joint,
                        t.trades
                    ]),
                "Abweichung vom E01-Bericht am Tag {day}"
            );
        }
        // The extra observation precedes the documented death of #18 by one hour.
        if hour.is_multiple_of(HOURS) || hour == 34 {
            points.push(json!([
                hour,
                state.world.people.len(),
                state.observer.next_event - 1,
                state.world.digest()
            ]));
        }
    }
    ensure!(state.observer.next_event - 1 == study["events"]);
    ensure!(
        state.world.digest() == "2f4f18df0e8ac1b2573cfca1c1b8368ab47b1c3e746ee3722c9a4e7815156013",
        "Endzustand weicht von der geprüften portablen Referenz ab"
    );
    let mut initial = serde_json::to_value(config)?;
    initial["seed"] = "42".into();
    let mut out = std::fs::File::create_new(path)?;
    writeln!(
        out,
        "{{\"model\":\"{MODEL}\",\"initial\":{initial},\"points\":["
    )?;
    for (i, p) in points.iter().enumerate() {
        let comma = if i + 1 == points.len() { "" } else { "," };
        writeln!(out, "{p}{comma}")?;
    }
    writeln!(out, "]}}")?;
    eprintln!("{} geprüfte Zeitpunkte bis Stunde {end}", points.len());
    Ok(())
}
