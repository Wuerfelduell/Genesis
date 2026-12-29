//! E05. A separate, explicitly requested intervention experiment.
//! Only the researcher selects a person. Neither the selection nor a detector
//! result is ever an input to the ordinary step or the residents' utilities.
use crate::{
    config::{Arithmetic, Config, MODEL},
    experiment::{clean_output, write_json},
    facts::{Event, Fact},
    observer::{Buffer, State},
    person::{Action, Cause, Id, Person},
    research::results,
    rng::{Rng, mix},
    statistics::{Estimate, estimate},
    world::{Runtime, World},
};
use anyhow::{Context, Result, ensure};
use flate2::{Compression, write::GzEncoder};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::{
    collections::{BTreeMap, BTreeSet},
    fs::{self, File},
    io::{BufWriter, Write},
    path::Path,
};

const CONDITIONS: [&str; 3] = ["Kontrolle", "Breite", "Zufall"];
const PROTOCOL: &str = "loss-1";
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Plan {
    title: String,
    #[serde(default)]
    base: Config,
    seeds: Vec<u64>,
    selection_seed: u64,
    after: u64,
    hours: u64,
}
impl Plan {
    fn validate(&self) -> Result<()> {
        self.base.validate()?;
        ensure!(
            self.base.arithmetic == Arithmetic::Portable,
            "Der Verlustversuch erfordert das portable Profil"
        );
        ensure!(
            !self.seeds.is_empty()
                && self.seeds.iter().collect::<BTreeSet<_>>().len() == self.seeds.len(),
            "Eindeutige Seeds erforderlich"
        );
        ensure!(
            self.hours > 0 && self.hours.checked_add(self.after).is_some(),
            "Ungültige Laufzeit"
        );
        Ok(())
    }
}
#[derive(Debug, Serialize)]
struct Profile {
    id: Id,
    age: f32,
    skills: BTreeMap<Action, u32>,
    practice: u64,
    cell: usize,
}
impl Profile {
    fn new(p: &Person, c: &Config) -> Self {
        let skills: BTreeMap<_, _> = p
            .memory
            .skills
            .iter()
            .filter(|s| s.level >= 0.2)
            .map(|s| (s.action, s.practice))
            .collect();
        Self {
            id: p.id,
            age: p.body.age(c),
            cell: p.position,
            practice: skills.values().map(|n| u64::from(*n)).sum(),
            skills,
        }
    }
}
fn selection(profiles: &[Profile], seed: u64, selection_seed: u64) -> Result<[Id; 2]> {
    ensure!(profiles.len() >= 2, "Weniger als zwei Lebende");
    let best = profiles
        .iter()
        .max_by_key(|p| (p.skills.len(), p.practice, std::cmp::Reverse(p.id)))
        .unwrap();
    ensure!(!best.skills.is_empty(), "Keine Fertigkeit ab 0,20");
    let mut draw = Rng(mix(seed ^ selection_seed));
    let index = draw.index(profiles.len() - 1);
    let alternative = profiles
        .iter()
        .filter(|p| p.id != best.id)
        .nth(index)
        .unwrap();
    Ok([best.id, alternative.id])
}
fn held(world: &World) -> BTreeSet<Action> {
    world
        .people
        .iter()
        .flat_map(|p| {
            p.memory
                .skills
                .iter()
                .filter(|s| s.level >= 0.2)
                .map(|s| s.action)
        })
        .collect()
}

// The departure belongs to the first post-fork hour. Use the same inventory
// and knowledge accounting as an ordinary loss, with its own cause. Run the
// unmodified physical step, then deliver exactly one trace to the observer.
fn withdraw(s: &mut State, id: Id, rt: &mut Runtime, b: &mut Buffer) -> Result<()> {
    let w = &mut s.world;
    ensure!(w.people.len() >= 2, "Unzureichende Bevölkerung");
    let index = w
        .people
        .binary_search_by_key(&id, |p| p.id)
        .ok()
        .context("Ausgewählte Person fehlt")?;
    let mut p = w.people.remove(index);
    if !p.inventory.is_empty() {
        w.ground
            .entry(p.position)
            .or_default()
            .loose
            .append(&mut p.inventory);
    }
    let cause = Cause::ExperimentalLoss;
    let event = Event {
        tick: w.tick + 1,
        cell: p.position,
        actor: p.id,
        other: None,
        fact: Fact::Death {
            cause,
            skills: p
                .memory
                .skills
                .iter()
                .filter(|s| s.level >= 0.2)
                .map(|s| s.action)
                .collect(),
            body: p.body,
            age: p.body.age(&w.config),
            generation: p.generation,
        },
    };
    *w.deaths.entry(cause).or_default() += 1;
    w.step(rt);
    rt.trace.events.insert(0, event);
    s.observer.consume(w, &rt.trace, b);
    Ok(())
}

#[derive(Debug, Serialize)]
struct Outcome {
    seed: u64,
    group: String,
    start_hash: String,
    start_alive: usize,
    start_skills: usize,
    removed: Option<Id>,
    breadth: Option<usize>,
    practice: Option<u64>,
    exclusive: usize,
    missing_hours: u64,
    person_hours: u64,
    alive: usize,
    births: u64,
    natural_deaths: u64,
    learned: u64,
    extinct_at: Option<u64>,
    events: u64,
    hash: String,
}
impl Outcome {
    fn measurements(&self) -> [(&'static str, f64); 7] {
        [
            ("missing_hours", self.missing_hours as f64),
            ("person_hours", self.person_hours as f64),
            ("alive", self.alive as f64),
            ("exclusive", self.exclusive as f64),
            ("births", self.births as f64),
            ("natural_deaths", self.natural_deaths as f64),
            ("learned", self.learned as f64),
        ]
    }
}
type Stream = GzEncoder<BufWriter<File>>;
fn stream(path: impl AsRef<Path>) -> Result<Stream> {
    Ok(GzEncoder::new(
        BufWriter::new(File::create_new(path)?),
        Compression::fast(),
    ))
}
fn record(buffer: &mut Buffer, events: &mut Stream) -> Result<()> {
    for event in &buffer.events {
        serde_json::to_writer(&mut *events, event)?;
        events.write_all(b"\n")?;
    }
    buffer.clear();
    Ok(())
}
fn branch(
    source: &State,
    profiles: &[Profile],
    group: &str,
    removed: Option<Id>,
    hours: u64,
    dir: &Path,
) -> Result<Outcome> {
    let out = dir.join(group);
    fs::create_dir(&out)?;
    let mut s = source.clone();
    let mut runtime = Runtime::default();
    let mut b = Buffer::default();
    let initial = held(&s.world);
    let target = removed
        .map(|id| {
            profiles
                .iter()
                .find(|p| p.id == id)
                .context("Falsche Kennung")
        })
        .transpose()?;
    let remaining: BTreeSet<_> = profiles
        .iter()
        .filter(|p| Some(p.id) != removed)
        .flat_map(|p| p.skills.keys().copied())
        .collect();
    let exclusive = initial.difference(&remaining).count();
    let mut missing_hours = 0;
    let mut events = stream(out.join("events.jsonl.gz"))?;
    let mut history = stream(out.join("hours.jsonl.gz"))?;
    for delta in 1..=hours {
        if let Some(id) = removed.filter(|_| delta == 1) {
            withdraw(&mut s, id, &mut runtime, &mut b)?;
        } else {
            s.step(&mut runtime, &mut b);
        }
        let current = held(&s.world);
        missing_hours += initial.difference(&current).count() as u64;
        serde_json::to_writer(&mut history, &(s.world.tick, s.world.people.len(), current))?;
        history.write_all(b"\n")?;
        record(&mut b, &mut events)?;
    }
    history.finish()?.flush()?;
    events.finish()?.flush()?;
    let change = s.observer.totals.difference(&source.observer.totals);
    let external = u64::from(removed.is_some());
    ensure!(
        s.world
            .deaths
            .get(&Cause::ExperimentalLoss)
            .copied()
            .unwrap_or_default()
            == external,
        "Eingriffsbilanz"
    );
    ensure!(
        source.world.people.len() as u64 + change.births
            == s.world.people.len() as u64 + change.deaths,
        "Ungültige Bevölkerungsbilanz"
    );
    let row = Outcome {
        seed: source.world.config.seed,
        group: group.into(),
        start_hash: source.world.digest(),
        start_alive: source.world.people.len(),
        start_skills: initial.len(),
        removed,
        breadth: target.map(|p| p.skills.len()),
        practice: target.map(|p| p.practice),
        exclusive,
        missing_hours,
        person_hours: s.observer.person_hours - source.observer.person_hours,
        alive: s.world.people.len(),
        births: change.births,
        natural_deaths: change.deaths - external,
        learned: change.learned,
        extinct_at: s.world.extinct_at,
        events: s.observer.next_event - source.observer.next_event,
        hash: s.world.digest(),
    };
    write_json(out.join("result.json"), &results(&s))?;
    write_json(out.join("summary.json"), &row)?;
    Ok(row)
}

#[derive(Serialize)]
struct Comparison {
    group: &'static str,
    minus_group: &'static str,
    endpoint: &'static str,
    positive: usize,
    equal: usize,
    negative: usize,
    estimate: Estimate,
}
fn comparisons(rows: &[[Outcome; 3]]) -> Vec<Comparison> {
    let mut table = Vec::new();
    if rows.is_empty() {
        return table;
    }
    for (a, b) in [(1, 2), (1, 0), (2, 0)] {
        for (i, (endpoint, _)) in rows[0][0].measurements().into_iter().enumerate() {
            let diffs: Vec<f64> = rows
                .iter()
                .map(|r| r[a].measurements()[i].1 - r[b].measurements()[i].1)
                .collect();
            table.push(Comparison {
                group: CONDITIONS[a],
                minus_group: CONDITIONS[b],
                endpoint,
                positive: diffs.iter().filter(|x| **x > 0.).count(),
                equal: diffs.iter().filter(|x| **x == 0.).count(),
                negative: diffs.iter().filter(|x| **x < 0.).count(),
                estimate: estimate(&diffs).unwrap(),
            });
        }
    }
    table
}
pub fn study(plan: &Path, out: &Path) -> Result<()> {
    let mut plan: Plan = serde_json::from_reader(File::open(plan)?)?;
    plan.validate()?;
    plan.base = plan.base.normalized()?;
    clean_output(out)?;
    write_json(out.join("plan.json"), &plan)?;
    let mut rows = Vec::new();
    let mut excluded = Vec::new();
    let mut csv = csv::Writer::from_path(out.join("runs.csv"))?;
    for &seed in &plan.seeds {
        let dir = out.join(format!("seed-{seed}"));
        fs::create_dir(&dir)?;
        let mut source = State::from_world(World::new(Config {
            seed,
            ..plan.base.clone()
        })?);
        let mut rt = Runtime::default();
        let mut buffer = Buffer::default();
        let mut prefix = stream(dir.join("prefix.jsonl.gz"))?;
        for _ in 0..plan.after {
            source.step(&mut rt, &mut buffer);
            record(&mut buffer, &mut prefix)?;
        }
        prefix.finish()?.flush()?;
        let profiles: Vec<_> = source
            .world
            .people
            .iter()
            .map(|p| Profile::new(p, &source.world.config))
            .collect();
        let chosen = selection(&profiles, seed, plan.selection_seed);
        write_json(
            dir.join("start.json"),
            &json!({"model":MODEL,"seed":seed,"at":source.world.tick,
            "hash":source.world.digest(),"profiles":profiles,"chosen":chosen.as_ref().ok(),
            "events":source.observer.next_event-1,"person_hours":source.observer.person_hours,
            "totals":source.observer.totals}),
        )?;
        let [best, other] = match chosen {
            Ok(ids) => ids,
            Err(e) => {
                excluded.push(json!({"seed":seed,"reason":e.to_string()}));
                println!("Seed {seed} · Ausschluss · {e}");
                continue;
            }
        };
        let run = |i: usize, id| branch(&source, &profiles, CONDITIONS[i], id, plan.hours, &dir);
        let group = [run(0, None)?, run(1, Some(best))?, run(2, Some(other))?];
        for row in &group {
            csv.serialize(row)?;
        }
        csv.flush()?;
        println!(
            "Seed {seed} · fehlende Fertigkeitsstunden · Kontrolle {} · Breite {} · Zufall {}",
            group[0].missing_hours, group[1].missing_hours, group[2].missing_hours
        );
        rows.push(group);
    }
    csv.flush()?;
    let table = comparisons(&rows);
    let mut summary = csv::Writer::from_path(out.join("estimates.csv"))?;
    summary.write_record([
        "group",
        "minus_group",
        "endpoint",
        "n",
        "positive",
        "equal",
        "negative",
        "mean",
        "median",
        "sd",
        "min",
        "max",
        "bootstrap_lower",
        "bootstrap_upper",
    ])?;
    for item in &table {
        let e = &item.estimate;
        summary.serialize((
            item.group,
            item.minus_group,
            item.endpoint,
            e.n,
            item.positive,
            item.equal,
            item.negative,
            e.mean,
            e.median,
            e.sd,
            e.min,
            e.max,
            e.bootstrap_95.map(|v| v[0]),
            e.bootstrap_95.map(|v| v[1]),
        ))?;
    }
    summary.flush()?;
    // Serialize the same typed plan in both files. Going through a generic
    // JSON number would expand f32 coefficients to their f64 representations.
    #[derive(Serialize)]
    struct Report<'a> {
        protocol: &'static str,
        model: &'static str,
        plan: &'a Plan,
        groups: [&'static str; 3],
        triples: &'a [[Outcome; 3]],
        excluded: &'a [serde_json::Value],
        estimates: &'a [Comparison],
    }
    write_json(
        out.join("study.json"),
        &Report {
            protocol: PROTOCOL,
            model: MODEL,
            plan: &plan,
            groups: CONDITIONS,
            triples: &rows,
            excluded: &excluded,
            estimates: &table,
        },
    )?;
    println!(
        "{} auswertbar, {} ausgeschlossen.",
        rows.len(),
        excluded.len()
    );
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn report_retains_plan_and_excluded_seeds() -> Result<()> {
        let dir = tempfile::tempdir()?;
        let file = dir.path().join("input.json");
        let out = dir.path().join("out");
        write_json(
            &file,
            &json!({"title":"Leer","base":{"population":0,"size":32},"seeds":[7,11],"selection_seed":3,"after":3,"hours":5}),
        )?;
        study(&file, &out)?;
        let plan: serde_json::Value = serde_json::from_reader(File::open(out.join("plan.json"))?)?;
        let data: serde_json::Value = serde_json::from_reader(File::open(out.join("study.json"))?)?;
        assert_eq!(data["plan"], plan);
        assert_eq!(data["excluded"].as_array().unwrap().len(), 2);
        assert_eq!(data["triples"], json!([]));
        assert_eq!(data["estimates"], json!([]));
        assert!(study(&file, &out).is_err());
        Ok(())
    }
    #[test]
    fn ranking_requires_evidence_and_resolves_ties() {
        let mut people: Vec<_> = (1..=4)
            .map(|id| Profile {
                id,
                age: 30.,
                cell: 1,
                skills: BTreeMap::new(),
                practice: 0,
            })
            .collect();
        assert!(selection(&people, 10, 8).is_err());
        for p in &mut people {
            p.skills.insert(Action::Drink, 100);
            p.practice = 100;
        }
        assert_eq!(selection(&people, 10, 8).unwrap()[0], 1);
        people[2].practice = 101;
        assert_eq!(selection(&people, 10, 8).unwrap()[0], 3);
        people[1].skills.insert(Action::Harvest, 0);
        let ids = selection(&people, 10, 8).unwrap();
        assert_eq!(ids[0], 2);
        assert_ne!(ids[0], ids[1]);
        assert_eq!(ids, selection(&people, 10, 8).unwrap());
        assert!(selection(&people[..1], 10, 8).is_err());
    }
    #[test]
    fn independent_control_and_explicit_external_cause() -> Result<()> {
        let c = Config {
            size: 64,
            population: 32,
            seed: 550,
            ..Config::default()
        };
        let mut source = State::from_world(World::new(c)?);
        let (mut rt, mut b) = (Runtime::default(), Buffer::default());
        for _ in 0..12 {
            source.step(&mut rt, &mut b);
        }
        let profiles: Vec<_> = source
            .world
            .people
            .iter()
            .map(|p| Profile::new(p, &source.world.config))
            .collect();
        let selected = selection(&profiles, 550, 33)?;
        let before = source.world.digest();
        let mut test = source.clone();
        let mut evidence = Buffer::default();
        withdraw(
            &mut test,
            selected[0],
            &mut Runtime::default(),
            &mut evidence,
        )?;
        assert_eq!(evidence.events[0].kind, "Eingriff");
        assert_eq!(evidence.events[0].people, vec![selected[0]]);
        assert_eq!(
            test.observer.lives[&selected[0]].cause,
            Some(Cause::ExperimentalLoss)
        );
        assert!(test.world.person(selected[0]).is_none());
        assert_eq!(test.world.tick, 13);
        assert_eq!(source.world.digest(), before);
        let tmp = tempfile::tempdir()?;
        let control = branch(&source, &profiles, "Kontrolle", None, 72, tmp.path())?;
        let loss = branch(
            &source,
            &profiles,
            "Breite",
            Some(selected[0]),
            72,
            tmp.path(),
        )?;
        assert_eq!(control.start_hash, loss.start_hash);
        assert_eq!(
            control.start_alive as u64 + loss.births,
            loss.alive as u64 + loss.natural_deaths + 1
        );
        for _ in 0..72 {
            source.step(&mut rt, &mut b);
        }
        assert_eq!(control.hash, source.world.digest());
        assert!(!source.world.deaths.contains_key(&Cause::ExperimentalLoss));
        Ok(())
    }
}
