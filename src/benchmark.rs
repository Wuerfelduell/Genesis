//! Each benchmark sample runs in a fresh OS process. No changes to behavioral rules.
use crate::{
    config::{Config, MODEL},
    experiment::{clean_output, write_json},
    observer::{Buffer, State},
    statistics::estimate,
    storage::Packed,
    world::{Runtime, World},
};
use anyhow::{Context, Result, ensure};
use cpu_time::ProcessTime;
use serde::{Deserialize, Serialize};
use std::{
    io::Write,
    path::Path,
    process::Command,
    time::{Duration, Instant},
};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Measurement {
    pub population: usize,
    pub seed: u64,
    pub size: usize,
    pub hours: u64,
    pub repetition: usize,
    pub alive: usize,
    pub person_hours: u64,
    pub generate_ms: f64,
    pub wall_ms: f64,
    pub cpu_ms: f64,
    pub hours_per_second: f64,
    pub initial_rss: Option<usize>,
    pub peak_rss: Option<usize>,
    pub rss_after_save: Option<usize>,
    pub save_bytes: usize,
    pub save_ms: f64,
    pub load_ms: f64,
    pub sense_ms: f64,
    pub decision_ms: f64,
    pub path_ms: f64,
    pub social_ms: f64,
    pub decisions: u64,
    pub paths: u64,
    pub social_attempts: u64,
    pub decision_us: f64,
    pub path_us: Option<f64>,
    pub social_us: Option<f64>,
    pub events: u64,
    pub event_bytes: u64,
    pub day_bytes: u64,
    pub history_per_day: f64,
    pub hash: String,
}
fn ms(t: Duration) -> f64 {
    t.as_secs_f64() * 1000.
}
fn unit(t: Duration, count: u64) -> Option<f64> {
    if count > 0 {
        Some(t.as_secs_f64() * 1_000_000. / count as f64)
    } else {
        None
    }
}
fn rss() -> Option<usize> {
    memory_stats::memory_stats().map(|m| m.physical_mem)
}
pub fn measure(c: Config, hours: u64, rep: usize) -> Result<Measurement> {
    ensure!(hours > 0, "Mindestens eine Stunde messen");
    let (size, seed, population) = (c.size, c.seed, c.population);
    let at = Instant::now();
    let mut state = State::from_world(World::new(c)?);
    let generate_ms = ms(at.elapsed());
    let initial_rss = rss();
    let mut peak_rss = initial_rss;
    let mut rt = Runtime::default();
    rt.measure = true;
    let mut buf = Buffer::default();
    let mut events = 0;
    let mut event_bytes = 0;
    let mut day_bytes = 0;
    let mut wall = Duration::ZERO;
    let mut cpu = Duration::ZERO;
    let mut start = Instant::now();
    let mut busy = ProcessTime::try_now()?;
    for tick in 1..=hours {
        state.step(&mut rt, &mut buf);
        if tick.is_multiple_of(12) || tick == hours {
            cpu += busy.try_elapsed()?;
            wall += start.elapsed();
            peak_rss = peak_rss.max(rss());
            for e in &buf.events {
                event_bytes += serde_json::to_vec(e)?.len() as u64;
                events += 1;
            }
            for p in &buf.points {
                day_bytes += serde_json::to_vec(p)?.len() as u64;
            }
            buf.clear();
            start = Instant::now();
            busy = ProcessTime::try_now()?;
        }
    }
    let at = Instant::now();
    let saved = Packed::encode(&state)?;
    let save_ms = ms(at.elapsed());
    let save_bytes = saved.bytes.len();
    let rss_after_save = rss();
    let hash = state.world.digest();
    let alive = state.world.people.len();
    let person_hours = state.observer.person_hours;
    drop(state);
    drop(buf);
    let at = Instant::now();
    let loaded = saved.decode()?;
    let load_ms = ms(at.elapsed());
    ensure!(
        loaded.world.digest() == hash,
        "Zustand nach Laden verändert"
    );
    let tm = rt.timing;
    Ok(Measurement {
        population,
        seed,
        size,
        hours,
        repetition: rep,
        alive,
        person_hours,
        generate_ms,
        wall_ms: ms(wall),
        cpu_ms: ms(cpu),
        hours_per_second: hours as f64 / wall.as_secs_f64(),
        initial_rss,
        peak_rss,
        rss_after_save,
        save_bytes,
        save_ms,
        load_ms,
        sense_ms: ms(tm.sense),
        decision_ms: ms(tm.decision),
        path_ms: ms(tm.paths),
        social_ms: ms(tm.social),
        decisions: tm.decisions,
        paths: tm.path_count,
        social_attempts: tm.social_count,
        decision_us: unit(tm.decision, tm.decisions).unwrap_or_default(),
        path_us: unit(tm.paths, tm.path_count),
        social_us: unit(tm.social, tm.social_count),
        events,
        event_bytes,
        day_bytes,
        history_per_day: (event_bytes + day_bytes) as f64 * 24. / hours as f64,
        hash,
    })
}
pub fn benchmark(
    populations: &[usize],
    seed: u64,
    size: usize,
    hours: u64,
    repeats: usize,
    out: &Path,
) -> Result<()> {
    ensure!(
        !populations.is_empty() && repeats > 0 && hours > 0,
        "Leere Messreihe"
    );
    clean_output(out)?;
    let mut csv = csv::Writer::from_path(out.join("bench.csv"))?;
    let mut samples = Vec::new();
    let mut report = Vec::new();
    for &pop in populations {
        let mut group: Vec<Measurement> = Vec::new();
        for r in 1..=repeats {
            let mut child = Command::new(std::env::current_exe()?);
            #[cfg(windows)]
            {
                use std::os::windows::process::CommandExt;
                child.creation_flags(0x08000000);
            }
            let result = child
                .arg("measure")
                .args([
                    pop.to_string(),
                    seed.to_string(),
                    size.to_string(),
                    hours.to_string(),
                    r.to_string(),
                ])
                .output()?;
            ensure!(
                result.status.success(),
                "Messlauf {pop} fehlgeschlagen: {}",
                String::from_utf8_lossy(&result.stderr)
            );
            let m: Measurement =
                serde_json::from_slice(&result.stdout).context("Ungültiges Messprotokoll")?;
            if let Some(first) = group.first() {
                ensure!(
                    m.hash == first.hash,
                    "Verhalten weicht zwischen Wiederholungen ab"
                );
            }
            println!(
                "N={pop:5} · {r}/{repeats} · {:.2} h/s · {:.1} MiB · {:.1} ms CPU · {} Ereignisse",
                m.hours_per_second,
                m.peak_rss.unwrap_or_default() as f64 / 1048576.,
                m.cpu_ms,
                m.events
            );
            std::io::stdout().flush()?;
            csv.serialize(&m)?;
            csv.flush()?;
            group.push(m);
        }
        let hz = estimate(&group.iter().map(|m| m.hours_per_second).collect::<Vec<_>>());
        let rss = estimate(
            &group
                .iter()
                .filter_map(|m| m.peak_rss.map(|v| v as f64))
                .collect::<Vec<_>>(),
        );
        report.push(serde_json::json!({"population":pop,"hours_per_second":hz,"working_set":rss}));
        samples.extend(group);
    }
    write_json(
        out.join("bench.json"),
        &serde_json::json!({"model":MODEL,"os":std::env::consts::OS,"arch":std::env::consts::ARCH,"summary":report,"samples":samples}),
    )?;
    Ok(())
}
