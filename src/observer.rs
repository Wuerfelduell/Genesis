//! Monitors receive immutable snapshots and transient facts. Nothing flows back to the world.
use crate::{
    config::{Calendar, HOURS},
    facts::{Event, Fact, Trace},
    language,
    person::{Action, Cause, Id},
    terrain::{Cell, distance},
    world::{Runtime, World},
};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Totals {
    pub births: u64,
    pub deaths: u64,
    pub gifts: u64,
    pub trades: u64,
    pub joint: u64,
    pub aid: u64,
    pub care: u64,
    pub attacks: u64,
    pub thefts: u64,
    pub threats: u64,
    pub messages: u64,
    pub believed: u64,
    pub learned: u64,
    pub taught: u64,
    pub forgotten: u64,
    pub lost_at_death: u64,
    pub moves: u64,
    pub harvested: u64,
    pub uses: u64,
    pub offers: u64,
    pub attempts: u64,
    pub decisions: u64,
    pub failed: u64,
}
impl Totals {
    pub fn difference(&self, before: &Self) -> Self {
        macro_rules! diff{($($field:ident),*)=>{Self{$($field:self.$field.saturating_sub(before.$field)),*}}}
        diff!(
            births,
            deaths,
            gifts,
            trades,
            joint,
            aid,
            care,
            attacks,
            thefts,
            threats,
            messages,
            believed,
            learned,
            taught,
            forgotten,
            lost_at_death,
            moves,
            harvested,
            uses,
            offers,
            attempts,
            decisions,
            failed
        )
    }
}
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Summary {
    pub tick: u64,
    pub alive: usize,
    pub generation: u32,
    pub health: f32,
    pub hunger: f32,
    pub thirst: f32,
    pub energy: f32,
    pub knowledge: f32,
    pub ties: usize,
    pub trust: f32,
    pub critical: usize,
    pub max_distance: u32,
    pub totals: Totals,
}
impl Summary {
    pub fn capture(w: &World, totals: &Totals) -> Self {
        let mut v = Self {
            tick: w.tick,
            alive: w.people.len(),
            totals: totals.clone(),
            ..Self::default()
        };
        for p in &w.people {
            v.generation = v.generation.max(p.generation);
            v.health += p.body.health;
            v.hunger += p.body.hunger;
            v.thirst += p.body.thirst;
            v.energy += p.body.energy;
            v.knowledge += p.memory.skills.iter().filter(|s| s.level >= 0.2).count() as f32;
            v.max_distance = v
                .max_distance
                .max(distance(p.position, p.origin, w.config.size));
            if p.body.thirst > 0.92 || p.body.hunger > 0.96 {
                v.critical += 1;
            }
            for r in &p.social.relations {
                if w.person(r.peer).is_some() {
                    v.trust += r.trust;
                    v.ties += 1;
                }
            }
        }
        let count = v.alive.max(1) as f32;
        v.health /= count;
        v.hunger /= count;
        v.thirst /= count;
        v.energy /= count;
        v.knowledge /= count;
        v.trust /= v.ties.max(1) as f32;
        v
    }
}
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Life {
    pub id: Id,
    pub born: u64,
    pub parents: Option<[Id; 2]>,
    pub generation: u32,
    pub origin: Cell,
    pub died: Option<u64>,
    pub cause: Option<Cause>,
    pub final_age: Option<f32>,
    pub last_cell: Cell,
    pub moves: u64,
    pub successes: BTreeMap<Action, u64>,
    pub failures: BTreeMap<Action, u64>,
    pub first_drink: Option<u64>,
    pub last_drink: Option<u64>,
    pub last_meal: Option<u64>,
    pub learned: BTreeMap<Action, u64>,
    pub lost: Vec<Action>,
    pub distance_to_water: Option<u32>,
}
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Heat {
    pub moves: u64,
    pub extracted: u64,
    pub conflicts: u64,
    pub deaths: u64,
}
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Entry {
    pub seq: u64,
    pub tick: u64,
    pub cell: Cell,
    pub people: Vec<Id>,
    pub kind: String,
    pub text: String,
    pub uncertainty: Option<String>,
    pub prior: Vec<u64>,
    pub fact: Option<Fact>,
}
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Observer {
    pub totals: Totals,
    pub lives: BTreeMap<Id, Life>,
    pub heat: BTreeMap<Cell, Heat>,
    pub counts: BTreeMap<Action, u64>,
    pub causes: BTreeMap<Cause, u64>,
    pub next_event: u64,
    pub peak: usize,
    pub peak_generation: u32,
    pub active_hours: u64,
    pub person_hours: u64,
    pub peak_ties: usize,
    last: BTreeMap<Id, u64>,
    samples: BTreeMap<String, u64>,
    pub first: BTreeMap<String, u64>,
    pub ancestors: BTreeMap<Id, BTreeSet<Id>>,
    pub descendants: BTreeMap<Id, u64>,
    pub analysis: crate::analysis::Analysis,
}
#[derive(Default)]
pub struct Buffer {
    pub events: Vec<Entry>,
    pub points: Vec<Summary>,
}
impl Buffer {
    pub fn clear(&mut self) {
        self.events.clear();
        self.points.clear();
    }
}
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct State {
    pub world: World,
    pub observer: Observer,
}
impl State {
    pub fn from_world(w: World) -> Self {
        let mut o = Observer {
            peak: w.people.len(),
            next_event: 1,
            ..Observer::default()
        };
        for p in &w.people {
            o.lives.insert(
                p.id,
                Life {
                    id: p.id,
                    origin: p.origin,
                    last_cell: p.position,
                    ..Life::default()
                },
            );
            o.ancestors.insert(p.id, BTreeSet::from([p.id]));
            o.descendants.insert(p.id, 1);
        }
        Self {
            world: w,
            observer: o,
        }
    }
    pub fn step(&mut self, rt: &mut Runtime, buffer: &mut Buffer) {
        self.world.step(rt);
        self.observer.consume(&self.world, &rt.trace, buffer);
    }
    pub fn summary(&self) -> Summary {
        Summary::capture(&self.world, &self.observer.totals)
    }
}

impl Observer {
    pub fn entry(&mut self, b: &mut Buffer, mut e: Entry) {
        e.seq = self.next_event;
        self.next_event += 1;
        e.people.retain(|&id| id != 0);
        let mut links = BTreeSet::new();
        for &id in &e.people {
            if let Some(seq) = self.last.insert(id, e.seq) {
                links.insert(seq);
            }
        }
        e.prior = links.into_iter().collect();
        b.events.push(e);
    }
    fn sample(&mut self, label: String, tick: u64) -> bool {
        if self
            .samples
            .get(&label)
            .is_some_and(|prev| tick - prev < 24)
        {
            return false;
        }
        self.samples.insert(label, tick);
        true
    }
    pub(crate) fn consume(&mut self, w: &World, t: &Trace, b: &mut Buffer) {
        if !w.people.is_empty() {
            self.active_hours += 1;
        }
        self.person_hours += w.people.len() as u64;
        self.peak = self.peak.max(w.people.len());
        for a in &t.actions {
            self.totals.decisions += 1;
            *self.counts.entry(a.action).or_default() += 1;
            let life = self.lives.get_mut(&a.actor).expect("known actor");
            life.last_cell = a.to;
            if a.from != a.to {
                life.moves += 1;
                self.totals.moves += 1;
                self.heat.entry(a.to).or_default().moves += 1;
            }
            if a.action == Action::Exchange {
                self.totals.attempts += 1;
            }
            if a.success {
                *life.successes.entry(a.action).or_default() += 1;
                if a.action == Action::Drink {
                    life.first_drink.get_or_insert(w.tick);
                    life.last_drink = Some(w.tick);
                }
                if a.action == Action::Eat {
                    life.last_meal = Some(w.tick);
                }
                if a.amount != 0 {
                    self.heat.entry(a.to).or_default().extracted += a.amount as u64;
                    if matches!(a.action, Action::Harvest | Action::Use) {
                        self.totals.harvested += a.amount as u64;
                    }
                }
            } else {
                self.totals.failed += 1;
                *life.failures.entry(a.action).or_default() += 1;
            }
        }
        for e in &t.events {
            self.observe_event(w, e, b);
        }
        let findings = self.analysis.observe(w, t);
        for f in findings {
            self.entry(
                b,
                Entry {
                    seq: 0,
                    tick: w.tick,
                    cell: f.cell,
                    people: f.people,
                    kind: "Muster".into(),
                    text: f.evidence,
                    uncertainty: Some(f.limit),
                    prior: Vec::new(),
                    fact: None,
                },
            );
        }
        if w.tick.is_multiple_of(HOURS) {
            let point = Summary::capture(w, &self.totals);
            self.peak_ties = self.peak_ties.max(point.ties);
            if point.alive >= 4
                && point.critical * 2 >= point.alive
                && self.sample("Kritisch".into(), w.tick)
            {
                let all: Vec<_> = w
                    .people
                    .iter()
                    .filter(|p| p.body.thirst > 0.92 || p.body.hunger > 0.96)
                    .collect();
                self.entry(b,Entry{seq:0,tick:w.tick,cell:all[0].position,people:all.iter().take(6).map(|p|p.id).collect(),
                    kind:"Versorgung".into(),text:format!("{} von {} Lebenden lagen über der Hunger- oder Durstschwelle.",point.critical,point.alive),
                    uncertainty:Some("Tagesmessung. Ursachen sind offen. Ort und Liste zeigen eine Stichprobe.".into()),prior:Vec::new(),fact:None});
            }
            b.points.push(point);
        }
    }
    fn observe_event(&mut self, w: &World, e: &Event, b: &mut Buffer) {
        let mut people = vec![e.actor];
        if let Some(id) = e.other {
            people.push(id);
        }
        let mut vanishing = Vec::new();
        let mut keep = true;
        match &e.fact {
            Fact::Birth {
                parents,
                generation,
            } => {
                self.totals.births += 1;
                self.peak_generation = self.peak_generation.max(*generation);
                self.lives.insert(
                    e.actor,
                    Life {
                        id: e.actor,
                        born: e.tick,
                        parents: Some(*parents),
                        generation: *generation,
                        origin: e.cell,
                        last_cell: e.cell,
                        ..Life::default()
                    },
                );
                let mut roots = BTreeSet::new();
                for id in parents {
                    if !people.contains(id) {
                        people.push(*id);
                    }
                    if let Some(v) = self.ancestors.get(id) {
                        roots.extend(v);
                    }
                }
                for &id in &roots {
                    *self.descendants.entry(id).or_default() += 1;
                }
                self.ancestors.insert(e.actor, roots);
            }
            Fact::Death {
                cause, age, skills, ..
            } => {
                self.totals.deaths += 1;
                *self.causes.entry(*cause).or_default() += 1;
                self.heat.entry(e.cell).or_default().deaths += 1;
                if let Some(life) = self.lives.get_mut(&e.actor) {
                    life.died = Some(e.tick);
                    life.cause = Some(*cause);
                    life.final_age = Some(*age);
                    life.last_cell = e.cell;
                    life.lost = skills.clone();
                    self.totals.lost_at_death += skills.len() as u64;
                }
                if let Some(roots) = self.ancestors.get(&e.actor) {
                    for id in roots {
                        let count = self.descendants.get_mut(id).unwrap();
                        *count -= 1;
                        if *count == 0 {
                            vanishing.push(*id);
                        }
                    }
                }
            }
            Fact::MaterialChange { action: a, .. } => {
                if *a == Action::Use {
                    self.totals.uses += 1;
                }
                keep = self.sample(format!("Material-{a:?}"), e.tick) || e.other.is_some();
            }
            Fact::Interaction {
                action: a,
                received,
                amount,
                ..
            } => {
                use Action::*;
                match a {
                    Exchange => self.totals.trades += 1,
                    Give | Share => self.totals.gifts += 1,
                    Cooperate => {
                        self.totals.joint += 1;
                        self.totals.harvested += *amount as u64;
                        self.heat.entry(e.cell).or_default().extracted += *amount as u64;
                    }
                    Attack | Take => {
                        if *a == Attack {
                            self.totals.attacks += 1;
                        } else if received.is_some() {
                            self.totals.thefts += 1;
                        }
                        self.heat.entry(e.cell).or_default().conflicts += 1;
                    }
                    Help => self.totals.aid += 1,
                    Care => {
                        self.totals.care += 1;
                        keep = self.sample(format!("Care-{}", e.other.unwrap_or(0)), e.tick);
                    }
                    Defend => keep = self.sample("Defend".into(), e.tick),
                    _ => {}
                }
            }
            Fact::Message { content, accepted } => {
                self.totals.messages += 1;
                if *accepted {
                    self.totals.believed += 1;
                }
                use crate::social::Content;
                match content {
                    Content::Threat => {
                        self.totals.threats += 1;
                        self.heat.entry(e.cell).or_default().conflicts += 1;
                    }
                    Content::Offer { .. } => self.totals.offers += 1,
                    _ => keep = self.sample(format!("Nachricht-{:?}", content.topic()), e.tick),
                }
            }
            Fact::Followed => keep = self.sample("Folgen".into(), e.tick),
            Fact::Learned {
                action,
                communicated,
                ..
            } => {
                self.totals.learned += 1;
                if *communicated {
                    self.totals.taught += 1;
                }
                if let Some(life) = self.lives.get_mut(&e.actor) {
                    *life.learned.entry(*action).or_default() += 1;
                }
            }
            Fact::Forgotten { action } => {
                self.totals.forgotten += 1;
                keep = self.sample(format!("Vergessen-{action:?}"), e.tick);
            }
        }
        if keep {
            let (kind, mut text, uncertainty) = language::describe(e, w.config.seed, w.config.size);
            if !self.first.contains_key(kind) {
                self.first.insert(kind.into(), e.tick);
                if matches!(
                    kind,
                    "Tausch" | "Übergabe" | "Lernen" | "Kooperation" | "Geburt"
                ) {
                    text = format!("Erstmals dokumentiert. {text}");
                }
            }
            self.entry(
                b,
                Entry {
                    seq: 0,
                    tick: e.tick,
                    cell: e.cell,
                    people,
                    kind: kind.into(),
                    text,
                    uncertainty,
                    prior: Vec::new(),
                    fact: Some(e.fact.clone()),
                },
            );
        }
        for root in vanishing {
            let people = if root == e.actor {
                vec![root]
            } else {
                vec![e.actor, root]
            };
            self.entry(
                b,
                Entry {
                    seq: 0,
                    tick: e.tick,
                    cell: e.cell,
                    people,
                    kind: "Abstammung".into(),
                    text: format!(
                        "Von der Gründungslinie #{root} lebte zu diesem Zeitpunkt niemand mehr."
                    ),
                    uncertainty: Some(
                        "Ungeborene Nachkommen werden erst bei Geburt gezählt.".into(),
                    ),
                    prior: Vec::new(),
                    fact: None,
                },
            );
        }
    }
}
pub fn period_bounds(tick: u64, period: &str, year: u64) -> Option<(u64, u64)> {
    let span = match period {
        "day" => 24,
        "year" => year,
        "century" => year * 100,
        _ => return None,
    };
    let from = tick.saturating_sub(1) / span * span;
    Some((from, from + span))
}
#[derive(Debug, Serialize, Deserialize)]
pub struct Report {
    pub causes: BTreeMap<Cause, u64>,
    pub first: Vec<(String, u64)>,
    pub from: u64,
    pub to: u64,
    pub incomplete: bool,
    pub text: String,
    pub change: Totals,
    pub start: usize,
    pub end: usize,
    pub start_date: Calendar,
    pub end_date: Calendar,
}
pub fn report(
    initial: &Summary,
    last: &Summary,
    period: &str,
    c: &crate::config::Config,
) -> Report {
    let dt = last.totals.difference(&initial.totals);
    let name = match period {
        "year" => "Jahresbericht",
        "century" => "Jahrhundertbericht",
        _ => "Tagesbericht",
    };
    let incomplete =
        period_bounds(last.tick, period, c.year()).is_none_or(|(_, end)| end != last.tick);
    let text = format!(
        "{name}{} für Stunde {} bis {}. Die Zahl der Lebenden änderte sich von {} auf {}. Registriert wurden {} Geburten und {} Todesfälle. Die Beteiligten übergaben {} Gegenstände freiwillig, schlossen {} direkte Tauschvorgänge ab und ernteten {} Mal gemeinsam. Es gab {} Angriffe und {} erfolgreiche Wegnahmen. {} Lernimpulse durch Beobachtung oder Mitteilung erreichten die Schwelle von 0,20. Die Zählung erlaubt keine Aussage über Absichten oder Ursachen.",
        if incomplete {
            " (laufender Zeitraum)"
        } else {
            ""
        },
        initial.tick,
        last.tick,
        initial.alive,
        last.alive,
        dt.births,
        dt.deaths,
        dt.gifts,
        dt.trades,
        dt.joint,
        dt.attacks,
        dt.thefts,
        dt.learned
    );
    Report {
        causes: BTreeMap::new(),
        first: Vec::new(),
        from: initial.tick,
        to: last.tick,
        incomplete,
        text,
        change: dt,
        start: initial.alive,
        end: last.alive,
        start_date: Calendar::at(initial.tick, c),
        end_date: Calendar::at(last.tick, c),
    }
}

impl State {
    pub fn narrative(&self, first: &Summary, last: &Summary, period: &str) -> Report {
        let mut result = report(first, last, period, &self.world.config);

        let in_period = |hour: u64| hour > result.from && hour <= result.to;
        if result.change.deaths > 0 {
            for life in self.observer.lives.values() {
                if life.died.is_some_and(in_period)
                    && let Some(cause) = life.cause
                {
                    *result.causes.entry(cause).or_default() += 1;
                }
            }
            let causes = result
                .causes
                .iter()
                .map(|(key, count)| format!("{} ({count})", crate::language::cause(*key)))
                .collect::<Vec<_>>()
                .join(", ");
            result
                .text
                .push_str(&format!(" Die verzeichneten Todesursachen waren {causes}."));
        }
        result.first = self
            .observer
            .first
            .iter()
            .filter(|(_, t)| in_period(**t))
            .map(|(kind, t)| (kind.clone(), *t))
            .collect();
        result.first.sort_by_key(|(_, t)| *t);
        if !result.first.is_empty() {
            let entries = result
                .first
                .iter()
                .map(|(kind, t)| format!("{kind} (h {t})"))
                .collect::<Vec<_>>()
                .join(", ");
            result.text.push_str(&format!(
                " In diesem Zeitraum erstmals dokumentiert waren {entries}."
            ));
        }
        result
    }
}
