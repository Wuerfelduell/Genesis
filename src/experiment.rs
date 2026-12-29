//! Headless studies. Independent streams, paired seeds, identical core and observers.
use crate::{
    analysis::ANALYSIS,
    config::Config,
    observer::{Buffer, State, Summary},
    research::{life_csv, results},
    statistics::{Estimate, estimate},
    storage::Store,
    world::{Runtime, World},
};
use anyhow::{Context, Result, ensure};
use flate2::{Compression, write::GzEncoder};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::{
    collections::{BTreeMap, BTreeSet},
    fs::{self, File},
    io::{BufWriter, Write},
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
    thread,
    time::Instant,
};

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct Variant {
    pub name: String,
    #[serde(default = "empty")]
    pub parameters: Value,
}
fn empty() -> Value {
    json!({})
}
#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct Plan {
    pub title: String,
    pub hours: u64,
    pub seeds: Vec<u64>,
    pub groups: Vec<Variant>,
    #[serde(default)]
    pub base: Config,
    #[serde(default)]
    pub snapshots: Vec<u64>,
    #[serde(default)]
    pub archive_first: bool,
}
impl Plan {
    pub fn config(&self, group: &Variant, seed: u64) -> Result<Config> {
        let mut cfg = serde_json::to_value(&self.base)?;
        for (key, v) in group
            .parameters
            .as_object()
            .context("Gruppenparameter als Objekt angeben")?
        {
            ensure!(
                key != "seed" && key != "arithmetic",
                "Seeds und Rechenmodell außerhalb der Varianten festlegen"
            );
            if key == "ranges" {
                for (field, range) in v.as_object().context("ranges muss ein Objekt sein")? {
                    cfg[key][field] = range.clone();
                }
            } else {
                cfg[key] = v.clone();
            }
        }
        cfg["seed"] = seed.into();
        serde_json::from_value::<Config>(cfg)?.normalized()
    }
    pub fn validate(&self) -> Result<()> {
        ensure!(
            !self.seeds.is_empty() && !self.groups.is_empty() && self.hours > 0,
            "Mindestens ein Seed, eine Gruppe und eine Stunde erforderlich"
        );
        ensure!(
            self.seeds.iter().collect::<BTreeSet<_>>().len() == self.seeds.len(),
            "Doppelte Seeds sind keine unabhängigen Wiederholungen"
        );
        let mut names = BTreeSet::new();
        self.base.validate()?;
        for g in &self.groups {
            ensure!(
                !g.name.is_empty()
                    && g.name.len() <= 60
                    && g.name
                        .bytes()
                        .all(|c| c.is_ascii_alphanumeric() || c == b'-' || c == b'_')
                    && names.insert(g.name.to_lowercase()),
                "Eindeutiger Gruppenname aus ASCII-Buchstaben, Ziffern, _ oder - erforderlich"
            );
            self.config(g, self.seeds[0])?;
        }
        ensure!(
            self.snapshots.iter().all(|&t| t <= self.hours && t > 0),
            "Momentaufnahme außerhalb des Zeitfensters"
        );
        Ok(())
    }
}
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct RunRow {
    pub group: String,
    pub seed: u64,
    pub size: usize,
    pub population: usize,
    pub hours: u64,
    pub alive: usize,
    pub peak: usize,
    pub extinct_at: Option<u64>,
    pub restricted_hours: u64,
    pub person_hours: u64,
    pub births: u64,
    pub deaths: u64,
    pub highest_generation: u32,
    pub trades: u64,
    pub offers: u64,
    pub gifts: u64,
    pub repeated_trade_pairs: usize,
    pub joint: u64,
    pub durable_joint_pairs: usize,
    pub attacks: u64,
    pub thefts: u64,
    pub learned: u64,
    pub communicated: u64,
    pub later_practiced: usize,
    pub lost_at_death: u64,
    pub forgotten: u64,
    pub group_days: u32,
    pub indirect_objects: usize,
    pub joint_per_1000h: Option<f64>,
    pub attacks_per_1000h: Option<f64>,
    pub hash: String,
}
impl RunRow {
    pub fn capture(s: &State, group: &str) -> Self {
        let o = &s.observer;
        let w = &s.world;
        let t = &o.totals;
        let a = &o.analysis;
        let rate = |x: u64| {
            if o.person_hours > 0 {
                Some(x as f64 * 1000. / o.person_hours as f64)
            } else {
                None
            }
        };
        Self {
            group: group.into(),
            seed: w.config.seed,
            size: w.config.size,
            population: w.config.population,
            hours: w.tick,
            alive: w.people.len(),
            peak: o.peak,
            extinct_at: w.extinct_at,
            restricted_hours: w.extinct_at.unwrap_or(w.tick),
            person_hours: o.person_hours,
            births: t.births,
            deaths: t.deaths,
            highest_generation: o.peak_generation,
            trades: t.trades,
            offers: t.offers,
            gifts: t.gifts,
            repeated_trade_pairs: a.pairs.values().filter(|p| p.exchange.repeated(3)).count(),
            joint: t.joint,
            durable_joint_pairs: a.pairs.values().filter(|p| p.joint.repeated(5)).count(),
            attacks: t.attacks,
            thefts: t.thefts,
            learned: t.learned,
            communicated: t.taught,
            later_practiced: a.chains.len(),
            lost_at_death: t.lost_at_death,
            forgotten: t.forgotten,
            group_days: a.peak_group_days,
            indirect_objects: a
                .indirect
                .values()
                .map(|v| v.iter().map(|p| p.0).collect::<BTreeSet<_>>().len())
                .sum(),
            joint_per_1000h: rate(t.joint),
            attacks_per_1000h: rate(t.attacks),
            hash: w.digest(),
        }
    }
    fn endpoints(&self) -> BTreeMap<&'static str, Option<f64>> {
        let mut data = BTreeMap::new();
        macro_rules! variables {($($f:ident),*)=>{$(data.insert(stringify!($f),Some(self.$f as f64));)*}}
        variables!(
            alive,
            restricted_hours,
            person_hours,
            births,
            deaths,
            highest_generation,
            trades,
            repeated_trade_pairs,
            joint,
            durable_joint_pairs,
            attacks,
            learned,
            communicated,
            later_practiced
        );
        data.insert("extinct", Some(self.extinct_at.is_some() as u8 as f64));
        data.insert("joint_per_1000h", self.joint_per_1000h);
        data.insert("attacks_per_1000h", self.attacks_per_1000h);
        data
    }
}
pub fn clean_output(path: &Path) -> Result<()> {
    if path.exists() {
        ensure!(
            path.read_dir()?.next().is_none(),
            "Ausgabeordner ist nicht leer: {}",
            path.display()
        );
    }
    fs::create_dir_all(path)?;
    Ok(())
}
pub fn write_json(file: impl AsRef<Path>, v: &impl Serialize) -> Result<()> {
    let mut out = BufWriter::new(File::create(file)?);
    serde_json::to_writer_pretty(&mut out, v)?;
    out.write_all(b"\n")?;
    out.flush()?;
    Ok(())
}
fn write_measurement<W: Write>(output: &mut csv::Writer<W>, point: &Summary) -> Result<()> {
    let totals = &point.totals;
    output.write_record([
        point.tick.to_string(),
        point.alive.to_string(),
        point.generation.to_string(),
        point.health.to_string(),
        point.hunger.to_string(),
        point.thirst.to_string(),
        point.energy.to_string(),
        point.critical.to_string(),
        point.knowledge.to_string(),
        point.ties.to_string(),
        point.trust.to_string(),
        totals.births.to_string(),
        totals.deaths.to_string(),
        totals.trades.to_string(),
        totals.gifts.to_string(),
        totals.joint.to_string(),
        totals.attacks.to_string(),
        totals.learned.to_string(),
        totals.forgotten.to_string(),
        totals.messages.to_string(),
        totals.offers.to_string(),
        totals.thefts.to_string(),
    ])?;
    Ok(())
}
pub struct Job<'a> {
    pub name: &'a str,
    pub hours: u64,
    pub snapshots: &'a [u64],
    pub out: Option<&'a Path>,
    pub sqlite: bool,
}
pub fn run(c: Config, job: Job<'_>) -> Result<State> {
    let mut csv = None;
    let mut history = None;
    let mut store = None;
    if let Some(dir) = job.out {
        clean_output(dir)?;
        write_json(dir.join("config.json"), &c)?;
        let mut writer = csv::Writer::from_path(dir.join("days.csv"))?;
        writer.write_record([
            "tick",
            "alive",
            "generation",
            "health",
            "hunger",
            "thirst",
            "energy",
            "critical",
            "skills",
            "ties",
            "trust",
            "births",
            "deaths",
            "trades",
            "gifts",
            "joint",
            "attacks",
            "learned",
            "forgotten",
            "messages",
            "offers",
            "thefts",
        ])?;
        csv = Some(writer);
        history = Some(GzEncoder::new(
            BufWriter::new(File::create(dir.join("events.jsonl.gz"))?),
            Compression::fast(),
        ));
        if job.sqlite {
            store = Some(Store::open(dir.join("genesis.sqlite"))?);
        }
    }
    let (id, mut state) = if let Some(db) = &store {
        db.create(job.name, c)?
    } else {
        (0, State::from_world(World::new(c)?))
    };
    let mut rt = Runtime::default();
    let mut b = Buffer::default();
    let mut written = 0u64;
    let mut last = Instant::now();
    if let Some(writer) = &mut csv {
        write_measurement(writer, &state.summary())?;
    }
    if let Some(out) = job.out {
        write_json(out.join("founders.json"), &state.world.people)?;
    }
    for tick in 1..=job.hours {
        let start = b.events.len();
        state.step(&mut rt, &mut b);
        if let Some(writer) = &mut history {
            for event in &b.events[start..] {
                serde_json::to_writer(&mut *writer, event)?;
                writer.write_all(b"\n")?;
                written += 1;
            }
        }
        if tick.is_multiple_of(24)
            && let (Some(writer), Some(point)) = (&mut csv, b.points.last())
        {
            write_measurement(writer, point)?;
        }
        let snapshot = job.snapshots.contains(&tick);
        if snapshot && let Some(dir) = job.out {
            write_json(dir.join(format!("snapshot-{tick}.json")), &results(&state))?;
        }
        if let Some(db) = &store {
            if tick == job.hours || snapshot {
                db.checkpoint(
                    id,
                    &state,
                    &mut b,
                    "manual",
                    &format!("Forschungsstand h {tick}"),
                )?;
            } else if tick.is_multiple_of(state.world.config.autosave) {
                db.checkpoint(id, &state, &mut b, "auto", "Automatisch")?;
            }
        } else {
            b.clear();
        }
        if last.elapsed().as_secs() >= 20 {
            eprintln!(
                "{} · Seed {} · h {tick}/{} · {} lebend",
                job.name,
                state.world.config.seed,
                job.hours,
                state.world.people.len()
            );
            last = Instant::now();
        }
    }
    if let Some(mut writer) = csv {
        if !job.hours.is_multiple_of(24) {
            write_measurement(&mut writer, &state.summary())?;
        }
        writer.flush()?;
    }
    if let Some(writer) = history {
        writer.finish()?.flush()?;
        ensure!(
            written + 1 == state.observer.next_event,
            "Ereignisexport unvollständig"
        );
    }
    if let Some(dir) = job.out {
        fs::write(dir.join("people.csv"), life_csv(&state)?)?;
        write_json(dir.join("result.json"), &results(&state))?;
        write_json(dir.join("summary.json"), &RunRow::capture(&state, job.name))?;
    }
    Ok(state)
}
#[derive(Debug, Serialize, Deserialize)]
pub struct Comparison {
    pub group: String,
    pub endpoint: String,
    pub reference: Option<String>,
    pub summary: Estimate,
}
pub fn compare(plan: &Plan, rows: &[RunRow]) -> Vec<Comparison> {
    let mut table = Vec::new();
    let baseline = &plan.groups[0].name;
    for group in &plan.groups {
        for endpoint in rows[0].endpoints().keys() {
            let mut raw = Vec::new();
            let mut paired = Vec::new();
            for seed in &plan.seeds {
                let get = |label: &str| {
                    rows.iter()
                        .find(|r| r.seed == *seed && r.group == label)
                        .and_then(|r| r.endpoints()[endpoint])
                };
                if let Some(x) = get(&group.name) {
                    raw.push(x);
                    if group.name != *baseline
                        && let Some(base) = get(baseline)
                    {
                        paired.push(x - base);
                    }
                }
            }
            for (sample, reference) in [(raw, None), (paired, Some(baseline.clone()))] {
                if let Some(summary) = estimate(&sample) {
                    table.push(Comparison {
                        group: group.name.clone(),
                        endpoint: endpoint.to_string(),
                        reference,
                        summary,
                    });
                }
            }
        }
    }
    table
}
pub fn batch(path: &Path, out: &Path, jobs: usize) -> Result<()> {
    ensure!(jobs > 0, "Mindestens ein Worker erforderlich");
    let plan: Plan = serde_json::from_reader(File::open(path)?)?;
    plan.validate()?;
    clean_output(out)?;
    write_json(out.join("plan.json"), &plan)?;
    let mut tasks = Vec::new();
    for (i, &seed) in plan.seeds.iter().enumerate() {
        for (j, group) in plan.groups.iter().enumerate() {
            tasks.push((
                plan.config(group, seed)?,
                group.name.clone(),
                i == 0 && j == 0 && plan.archive_first,
            ));
        }
    }
    // Preserve declaration order when merging independently computed trials.
    let total = tasks.len();
    tasks.reverse();
    let queue = Arc::new(Mutex::new(tasks));
    let mut rows = Vec::new();
    thread::scope(|scope| -> Result<()> {
        let mut workers = Vec::new();
        for _ in 0..jobs.min(total) {
            let q = queue.clone();
            let plan = &plan;
            workers.push(scope.spawn(move || -> Result<Vec<RunRow>> {
                let mut local = Vec::new();
                loop {
                    let Some((c, label, archive)) = q.lock().unwrap().pop() else {
                        break;
                    };
                    let path: PathBuf = out.join(format!("seed-{}", c.seed)).join(&label);
                    let state = run(
                        c,
                        Job {
                            name: &label,
                            hours: plan.hours,
                            snapshots: &plan.snapshots,
                            out: Some(&path),
                            sqlite: archive,
                        },
                    )?;
                    let summary = RunRow::capture(&state, &label);
                    eprintln!(
                        "{} · Seed {} · {} Überlebende, {} Geburten, {} Todesfälle",
                        label, summary.seed, summary.alive, summary.births, summary.deaths
                    );
                    local.push(summary);
                }
                Ok(local)
            }));
        }
        for h in workers {
            rows.extend(
                h.join()
                    .map_err(|_| anyhow::anyhow!("Experiment abgebrochen"))??,
            );
        }
        Ok(())
    })?;
    rows.sort_by_key(|r| {
        (
            plan.seeds.iter().position(|v| *v == r.seed),
            plan.groups.iter().position(|g| g.name == r.group),
        )
    });
    let mut writer = csv::Writer::from_path(out.join("runs.csv"))?;
    for row in &rows {
        writer.serialize(row)?;
    }
    writer.flush()?;
    let estimates = compare(&plan, &rows);
    let mut stats = csv::Writer::from_path(out.join("estimates.csv"))?;
    stats.write_record([
        "group",
        "endpoint",
        "minus_group",
        "n",
        "mean",
        "median",
        "sd",
        "min",
        "max",
        "bootstrap_lower",
        "bootstrap_upper",
    ])?;
    for item in &estimates {
        let e = &item.summary;
        stats.serialize((
            &item.group,
            &item.endpoint,
            &item.reference,
            e.n,
            e.mean,
            e.median,
            e.sd,
            e.min,
            e.max,
            e.bootstrap_95.map(|v| v[0]),
            e.bootstrap_95.map(|v| v[1]),
        ))?;
    }
    stats.flush()?;
    #[derive(Serialize)]
    struct Study<'a> {
        model: &'static str,
        analysis: &'static str,
        plan: &'a Plan,
        runs: &'a [RunRow],
        estimates: &'a [Comparison],
    }
    write_json(
        out.join("study.json"),
        &Study {
            model: plan.base.arithmetic.model(),
            analysis: ANALYSIS,
            plan: &plan,
            runs: &rows,
            estimates: &estimates,
        },
    )?;
    println!(
        "{} Läufe und {} Auswertungen in {}",
        total,
        estimates.len(),
        out.display()
    );
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn pairing_and_parallel_order() {
        let root = tempfile::tempdir().unwrap();
        let config = root.path().join("test.json");
        let out = root.path().join("a");
        let again = root.path().join("b");
        write_json(&config,&json!({"title":"Wiederholung","hours":72,"base":{"size":32,"population":10},"seeds":[55,3],
            "groups":[{"name":"base"},{"name":"same"},{"name":"mute","parameters":{"communication":false}}],
            "snapshots":[24,60],"archive_first":true})).unwrap();
        batch(&config, &out, 2).unwrap();
        batch(&config, &again, 1).unwrap();
        for file in [
            "runs.csv",
            "estimates.csv",
            "study.json",
            "seed-55/base/events.jsonl.gz",
            "seed-55/base/people.csv",
        ] {
            assert_eq!(
                fs::read(out.join(file)).unwrap(),
                fs::read(again.join(file)).unwrap()
            );
        }
        let study: Value =
            serde_json::from_slice(&fs::read(out.join("study.json")).unwrap()).unwrap();
        let plan: Value =
            serde_json::from_slice(&fs::read(out.join("plan.json")).unwrap()).unwrap();
        assert_eq!(plan, study["plan"]);
        assert_eq!(study["runs"][0]["hash"], study["runs"][1]["hash"]);
        assert!(
            study["estimates"]
                .as_array()
                .unwrap()
                .iter()
                .filter(|v| v["reference"] == "base" && v["group"] == "same")
                .all(|v| v["summary"]["mean"] == 0.)
        );
        assert!(batch(&config, &out, 1).is_err());
        let db = Store::open(out.join("seed-55/base/genesis.sqlite")).unwrap();
        let (s, _) = db.load(1, None).unwrap();
        assert_eq!(s.world.digest(), study["runs"][0]["hash"]);
    }
    #[test]
    fn detect_duplicate_seeds_and_unsafe_labels() {
        let mut p: Plan = serde_json::from_value(
            json!({"title":"X","hours":1,"groups":[{"name":"a"}],"seeds":[2,2]}),
        )
        .unwrap();
        assert!(p.validate().is_err());
        p.seeds.pop();
        assert!(p.validate().is_ok());
        p.groups[0].name = "../a".into();
        assert!(p.validate().is_err());
    }
}
