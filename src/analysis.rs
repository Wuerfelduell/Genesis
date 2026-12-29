//! Explicit detection criteria. Only immutable world access is available here.
use crate::{
    facts::{Fact, Trace},
    material::{Material, Stamp},
    person::{Action, Id},
    terrain::Cell,
    world::World,
};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
pub const ANALYSIS: &str = "detectors-1";
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Finding {
    pub rule: String,
    pub tick: u64,
    pub cell: Cell,
    pub people: Vec<Id>,
    pub evidence: String,
    pub limit: String,
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize, Default)]
pub struct Frequency {
    pub count: u64,
    pub first: u64,
    pub last: u64,
    pub days: u64,
}
impl Frequency {
    pub fn hit(&mut self, tick: u64) {
        if self.count == 0 {
            self.first = tick;
        }
        if self.count == 0 || (tick - 1) / 24 != (self.last - 1) / 24 {
            self.days += 1;
        }
        self.count += 1;
        self.last = tick;
    }
    pub fn repeated(&self, n: u64) -> bool {
        self.days >= n && self.last - self.first >= (n - 1) * 24
    }
}
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Dyad {
    pub low: Id,
    pub high: Id,
    pub exchange: Frequency,
    pub joint: Frequency,
    pub gifts: [Frequency; 2],
    pub aid: [Frequency; 2],
    pub harm: [Frequency; 2],
    pub follows: [Frequency; 2],
}
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
struct Productive {
    today: BTreeMap<Action, u32>,
    leading: Option<Action>,
    streak: u32,
}
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Chain {
    pub source: Id,
    pub student: Id,
    pub action: Action,
    pub when: u64,
    pub practiced: u64,
    pub parent: bool,
}
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Analysis {
    pub pairs: BTreeMap<(Id, Id), Dyad>,
    pub first: BTreeMap<String, Finding>,
    pub chains: Vec<Chain>,
    pub lost_globally: BTreeMap<Action, u64>,
    pub current_skills: BTreeMap<Action, u32>,
    pub indirect: BTreeMap<Material, BTreeSet<(u64, Id)>>,
    pub peak_group_days: u32,
    pub peak_specialist_days: u32,
    pub peak_followers: usize,
    pub multi_builder_sites: BTreeSet<Cell>,
    recent_goods: BTreeMap<u64, (Id, Id, u64)>,
    pending: BTreeMap<(Id, Action), (Id, u64)>,
    confirmed: BTreeMap<(Id, Action), usize>,
    production: BTreeMap<Id, Productive>,
    active_groups: BTreeMap<Vec<Id>, u32>,
    demonstrated: BTreeMap<(Id, Action), Frequency>,
}
fn sorted(a: Id, b: Id) -> (Id, Id) {
    (a.min(b), a.max(b))
}
fn productive(a: Action) -> bool {
    matches!(
        a,
        Action::Harvest
            | Action::Gather
            | Action::Use
            | Action::Join
            | Action::Shape
            | Action::Work
            | Action::Stack
            | Action::Heat
            | Action::Split
            | Action::Cooperate
            | Action::Help
            | Action::Care
    )
}
fn record(
    w: &World,
    rule: &str,
    people: Vec<Id>,
    cell: Cell,
    evidence: String,
    limit: &str,
) -> Finding {
    Finding {
        rule: rule.into(),
        tick: w.tick,
        cell,
        people,
        evidence,
        limit: limit.into(),
    }
}
impl Analysis {
    fn accepted(&mut self, f: Finding, new: &mut Vec<Finding>) {
        if !self.first.contains_key(&f.rule) {
            self.first.insert(f.rule.clone(), f.clone());
            new.push(f);
        }
    }
    fn exchange_path(
        &mut self,
        w: &World,
        from: Id,
        to: Id,
        item: Stamp,
        cell: Cell,
        new: &mut Vec<Finding>,
    ) {
        let Some((before, holder, tick)) = self.recent_goods.insert(item.id, (from, to, w.tick))
        else {
            return;
        };
        if holder != from || before == to || w.tick - tick > 168 {
            return;
        }
        let group = self.indirect.entry(item.kind).or_default();
        group.insert((item.id, from));
        if group.len() >= 3 && !self.first.contains_key("Tauschmedium") {
            let objects: BTreeSet<_> = group.iter().map(|(i, _)| i).collect();
            let middle: BTreeSet<_> = group.iter().map(|(_, m)| *m).collect();
            if objects.len() >= 3 && middle.len() >= 3 {
                let desc = format!(
                    "{} unterschiedliche Stücke der Art {} gelangten in zwei Tauschvorgängen innerhalb von 168 Stunden über mindestens drei verschiedene Zwischenpersonen zu Dritten.",
                    objects.len(),
                    crate::language::material(item.kind)
                );
                self.accepted(record(w,"Tauschmedium",vec![before,from,to],cell,desc,
                    "Indirekte Ketten sind mit direktem Gebrauchswert vereinbar. Kein Nachweis einer Währung."),new);
            }
        }
    }
    fn pair(&mut self, a: Id, b: Id) -> (&mut Dyad, usize) {
        let (low, high) = sorted(a, b);
        let edge = self.pairs.entry((low, high)).or_insert_with(|| Dyad {
            low,
            high,
            ..Dyad::default()
        });
        (edge, (a == high) as usize)
    }
    pub fn observe(&mut self, w: &World, trace: &Trace) -> Vec<Finding> {
        let mut new = Vec::new();
        for e in &trace.events {
            let a = e.actor;
            let b = e.other.unwrap_or(0);
            match &e.fact {
                Fact::Interaction {
                    action,
                    sent,
                    received,
                    ..
                } => {
                    let (edge, k) = self.pair(a, b);
                    match action {
                        Action::Exchange => {
                            edge.exchange.hit(w.tick);
                            if edge.exchange.repeated(3)
                                && !self.first.contains_key("Wiederholter Tausch")
                            {
                                self.accepted(record(w,"Wiederholter Tausch",vec![a,b],e.cell,
                                    format!("#{a} und #{b} tauschten an mindestens drei Tagen über mindestens 48 Stunden."),
                                    "Diese Paarbeziehung belegt weder einen Markt noch eine Wirtschaft."),&mut new);
                            }
                            if let Some(item) = sent {
                                self.exchange_path(w, a, b, *item, e.cell, &mut new);
                            }
                            if let Some(item) = received {
                                self.exchange_path(w, b, a, *item, e.cell, &mut new);
                            }
                        }
                        Action::Give | Action::Share => edge.gifts[k].hit(w.tick),
                        Action::Help | Action::Care => edge.aid[k].hit(w.tick),
                        Action::Attack | Action::Take => edge.harm[k].hit(w.tick),
                        Action::Cooperate => {
                            edge.joint.hit(w.tick);
                            if edge.joint.repeated(5)
                                && !self.first.contains_key("Dauerhafte Kooperation")
                            {
                                self.accepted(record(w,"Dauerhafte Kooperation",vec![a,b],e.cell,
                                    format!("#{a} und #{b} ernteten an mindestens fünf Tagen über mindestens 96 Stunden gemeinsam."),
                                    "Wiederholte Nähe an derselben Ressource kann das Muster erklären."),&mut new);
                            }
                        }
                        _ => {}
                    }
                    if *action != Action::Exchange {
                        for i in [*sent, *received].into_iter().flatten() {
                            self.recent_goods.remove(&i.id);
                        }
                    }
                }
                Fact::Followed => {
                    let (edge, k) = self.pair(a, b);
                    edge.follows[k].hit(w.tick);
                }
                Fact::Learned { action, .. } => {
                    self.pending.insert((a, *action), (b, w.tick));
                }
                Fact::MaterialChange { action, item, .. } => {
                    self.recent_goods.remove(&item.id);
                    if *action == Action::Stack && b != 0 {
                        self.multi_builder_sites.insert(e.cell);
                        if !self.first.contains_key("Mehrere Bauende") {
                            self.accepted(record(w,"Mehrere Bauende",vec![a,b],e.cell,
                                format!("#{a} ergänzte einen Stapel, an dem zuletzt #{b} Material abgelegt hatte."),
                                "Gemeinsame Absicht oder Absprache ist nicht belegt."),&mut new);
                        }
                    }
                }
                _ => {}
            }
        }
        for a in trace.actions.iter().filter(|v| v.success) {
            let key = (a.actor, a.action);
            if productive(a.action) {
                *self
                    .production
                    .entry(a.actor)
                    .or_default()
                    .today
                    .entry(a.action)
                    .or_default() += 1;
                self.demonstrated.entry(key).or_default().hit(w.tick);
            }
            if let Some(&(source, when)) = self.pending.get(&key)
                && w.tick > when
                && w.tick - when <= 72
            {
                self.pending.remove(&key);
                let parent = w
                    .person(a.actor)
                    .is_some_and(|p| p.parents.contains(&Some(source)));
                let link = Chain {
                    source,
                    student: a.actor,
                    action: a.action,
                    when,
                    practiced: w.tick,
                    parent,
                };
                if let Some(&j) = self.confirmed.get(&(source, a.action)) {
                    let earlier = self.chains[j].clone();
                    if earlier.source != a.actor
                        && earlier.practiced < when
                        && !self.first.contains_key("Lernkette")
                    {
                        self.accepted(record(w,"Lernkette",vec![earlier.source,source,a.actor],a.to,
                            format!("Zwei aufeinanderfolgende Lernimpulse zu „{}“ wurden jeweils binnen 72 Stunden von eigener erfolgreicher Ausführung gefolgt.",crate::language::action(a.action)),
                            "Beobachtete Reihenfolge, kein kausaler Nachweis. Eigenständiges Lernen bleibt möglich."),&mut new);
                    }
                }
                self.confirmed.insert(key, self.chains.len());
                self.chains.push(link);
            }
        }
        if w.tick.is_multiple_of(24) {
            self.daily(w, &mut new);
        }
        new
    }
    fn daily(&mut self, w: &World, new: &mut Vec<Finding>) {
        self.pending.retain(|_, (_, t)| w.tick - *t <= 72);
        self.recent_goods.retain(|_, (_, _, t)| w.tick - *t <= 168);
        let mut skills = BTreeMap::new();
        let mut specialists = BTreeMap::new();
        let mut adj: BTreeMap<Id, Vec<Id>> = BTreeMap::new();
        for p in &w.people {
            for s in &p.memory.skills {
                if s.level >= 0.2 {
                    *skills.entry(s.action).or_default() += 1;
                }
            }
            if let Some(prod) = self.production.get_mut(&p.id) {
                let total: u32 = prod.today.values().sum();
                let top = prod
                    .today
                    .iter()
                    .filter(|(_, count)| total >= 8 && **count * 10 >= total * 6)
                    .map(|(a, _)| *a)
                    .next();
                prod.streak = if top.is_none() {
                    0
                } else if top == prod.leading {
                    prod.streak + 1
                } else {
                    1
                };
                prod.leading = top;
                self.peak_specialist_days = self.peak_specialist_days.max(prod.streak);
                if prod.streak >= 5
                    && let Some(a) = top
                {
                    specialists.insert(a, p.id);
                }
                prod.today.clear();
            }
            for r in &p.social.relations {
                if r.peer > p.id
                    && r.trust >= 0.30
                    && let Some(other) = w.person(r.peer)
                    && other.social.trust(p.id) >= 0.30
                {
                    adj.entry(p.id).or_default().push(r.peer);
                    adj.entry(r.peer).or_default().push(p.id);
                }
            }
        }
        for k in self.current_skills.keys() {
            if !skills.contains_key(k) {
                *self.lost_globally.entry(*k).or_default() += 1;
            }
        }
        self.current_skills = skills;
        if specialists.len() >= 2 && !self.first.contains_key("Tätigkeitsverteilung") {
            let ids: Vec<_> = specialists.values().copied().collect();
            let pos = w.person(ids[0]).unwrap().position;
            self.accepted(record(w,"Tätigkeitsverteilung",ids,pos,
                format!("Über fünf Tage entfielen je Person mindestens 60 % von täglich ≥ 8 produktiven Ausführungen auf unterschiedliche Schwerpunkte. {} Schwerpunkte am Stichtag.",specialists.len()),
                "Unterschiedliche Umweltbedingungen genügen als mögliche Erklärung. Keine festen Berufe abgeleitet."),new);
        }
        let mut groups = BTreeMap::new();
        let mut seen = BTreeSet::new();
        for &start in adj.keys() {
            if seen.contains(&start) {
                continue;
            }
            let mut ids = Vec::new();
            let mut edges = 0;
            let mut stack = vec![start];
            while let Some(id) = stack.pop() {
                if !seen.insert(id) {
                    continue;
                }
                ids.push(id);
                edges += adj[&id].len();
                stack.extend(adj[&id].iter().copied());
            }
            if ids.len() < 3 || edges < ids.len() * 2 {
                continue;
            }
            ids.sort_unstable();
            let streak = self.active_groups.get(&ids).copied().unwrap_or_default() + 1;
            self.peak_group_days = self.peak_group_days.max(streak);
            if streak >= 7 && !self.first.contains_key("Stabiles Netz") {
                self.accepted(record(w,"Stabiles Netz",ids.clone(),w.person(start).unwrap().position,
                    format!("Dieselben {} Personen bildeten an sieben aufeinanderfolgenden Tagesenden ein Netz mit beidseitigem Vertrauen ≥ 0,30 und mindestens einer Kante je Mitglied im Mittel.",ids.len()),
                    "Diese Netzwerkstruktur belegt keine kollektive Identität."),new);
            }
            groups.insert(ids, streak);
        }
        self.active_groups = groups;
        if !self.first.contains_key("Asymmetrisches Folgen") {
            let mut fans: BTreeMap<Id, Vec<Id>> = BTreeMap::new();
            for pair in self.pairs.values() {
                for dir in 0..2 {
                    let count = pair.follows[dir];
                    let rev = pair.follows[1 - dir].count;
                    if count.count >= 5 && count.days >= 3 && rev * 5 <= count.count {
                        let ids = [pair.low, pair.high];
                        if w.person(ids[0]).is_some() && w.person(ids[1]).is_some() {
                            fans.entry(ids[1 - dir]).or_default().push(ids[dir]);
                        }
                    }
                }
            }
            self.peak_followers = self
                .peak_followers
                .max(fans.values().map(Vec::len).max().unwrap_or(0));
            if let Some((&target, others)) = fans.iter().find(|(_, v)| v.len() >= 3) {
                let mut ids = vec![target];
                ids.extend(others);
                self.accepted(record(w,"Asymmetrisches Folgen",ids,w.person(target).unwrap().position,
                    format!("Mindestens drei Personen folgten #{target} jeweils mindestens fünfmal an mindestens drei Tagen. Die Gegenrichtung erreichte höchstens ein Fünftel."),
                    "Ein gemeinsames Ziel oder Zufall können Folgen erklären. Kein Beleg für Autorität."),new);
            }
        }
        if !self.first.contains_key("Generationenmuster") {
            for second in self
                .chains
                .iter()
                .filter(|x| x.parent && productive(x.action))
            {
                let Some(&j) = self.confirmed.get(&(second.source, second.action)) else {
                    continue;
                };
                let first = &self.chains[j];
                if !first.parent || first.practiced >= second.when {
                    continue;
                }
                let ids = vec![first.source, second.source, second.student];
                if ids.iter().all(|id| {
                    self.demonstrated
                        .get(&(*id, second.action))
                        .is_some_and(|f| f.count >= 20 && f.days >= 5)
                }) {
                    let cell = w.person(second.student).map(|p| p.position);
                    if let Some(cell) = cell {
                        self.accepted(record(w,"Generationenmuster",ids,cell,format!("Drei aufeinanderfolgende Generationen übten „{}“ je mindestens 20-mal an fünf Tagen aus. Zwei Lernimpulse lagen auf der Elternlinie.",crate::language::action(second.action)),
                            "Ein tradiertes Verhalten ist eine mögliche Deutung. Gemeinsame Umwelt oder Lernregeln sind Alternativen."),new);
                        break;
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        config::Config,
        observer::{Buffer, State},
        world::Runtime,
    };
    fn setup() -> World {
        World::new(Config {
            size: 48,
            population: 8,
            ..Config::default()
        })
        .unwrap()
    }
    fn trade(t: &mut Trace, tick: u64, from: Id, to: Id, object: u64) {
        t.record(
            tick,
            10,
            from,
            Some(to),
            Fact::Interaction {
                action: Action::Exchange,
                sent: Some(Stamp {
                    id: object,
                    kind: Material::Stone,
                }),
                received: Some(Stamp {
                    id: 100 + tick,
                    kind: Material::Wood,
                }),
                amount: 0.,
            },
        );
    }
    #[test]
    fn no_effect_on_physics_or_choice() {
        let mut a = setup();
        let mut b = State::from_world(a.clone());
        let mut ra = Runtime::default();
        let mut rb = Runtime::default();
        let mut pending = Buffer::default();
        for _ in 0..250 {
            a.step(&mut ra);
            b.step(&mut rb, &mut pending);
        }
        assert_eq!(a.digest(), b.world.digest());
        assert_eq!(pending.points.len(), 10);
        assert!(
            pending
                .events
                .iter()
                .all(|e| e.prior.iter().all(|p| *p > 0 && *p < e.seq))
        );
    }
    #[test]
    fn exchange_needs_separate_days_and_span() {
        let mut w = setup();
        let mut a = Analysis::default();
        let mut t = Trace::default();
        for tick in [1, 2, 3, 25, 48, 49] {
            w.tick = tick;
            t.clear();
            trade(&mut t, tick, 1, 2, tick);
            a.observe(&w, &t);
            assert_eq!(a.first.contains_key("Wiederholter Tausch"), tick == 49);
        }
        assert!(!a.first.contains_key("Tauschmedium"));
    }
    #[test]
    fn no_money_from_a_single_pass_through() {
        let mut w = setup();
        let mut a = Analysis::default();
        let mut t = Trace::default();
        for i in 1..=3 {
            let tick = 2 * i;
            t.clear();
            w.tick = tick;
            trade(&mut t, tick, 1, 2 + i, i);
            a.observe(&w, &t);
            w.tick += 1;
            t.clear();
            trade(&mut t, tick + 1, 2 + i, 2, i);
            a.observe(&w, &t);
            assert_eq!(a.first.contains_key("Tauschmedium"), i == 3);
        }
    }
    #[test]
    fn proximity_and_a_single_contact_are_insufficient() {
        let mut w = setup();
        let mut a = Analysis::default();
        let t = Trace::default();
        for p in &mut w.people {
            p.position = 510;
            p.social.update(8, 1, 0.28, 0.);
        }
        for day in 1..=8 {
            w.tick = day * 24;
            a.observe(&w, &t);
        }
        assert!(a.first.is_empty());
        for (i, person) in w.people.iter_mut().take(3).enumerate() {
            for j in 0..3 {
                if i != j {
                    person.social.update(j as u64 + 1, 195, 0.6, 0.);
                }
            }
        }
        for day in 9..=15 {
            w.tick = day * 24;
            a.observe(&w, &t);
            assert_eq!(a.first.contains_key("Stabiles Netz"), day == 15);
        }
        assert!(!a.first.contains_key("Asymmetrisches Folgen"));
    }
}
