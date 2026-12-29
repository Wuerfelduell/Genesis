use crate::{
    config::{Calendar, Config},
    decision::{Choice, Goal},
    facts::{Fact, Trace},
    material::{Item, Material, Stamp},
    memory::{Episode, Place, Resource},
    person::{Action, Id, Person},
    sense::View,
    terrain::{Cell, Terrain, distance, offset},
};
use serde::{Deserialize, Serialize};
use std::collections::VecDeque;
#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
pub struct Relation {
    pub peer: Id,
    pub trust: f32,
    pub fear: f32,
    pub encounters: u32,
    pub aid: u32,
    pub harm: u32,
    pub last: u64,
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub enum Topic {
    Location,
    Need,
    Offer,
    Danger,
    Person,
    Observation,
    Past,
    Intent,
    Technique,
    Threat,
    Refusal,
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq)]
pub enum Content {
    Location(Place),
    Need(Resource),
    Offer {
        item: Stamp,
        wants: Material,
    },
    Danger {
        cell: Cell,
        about: Option<Id>,
    },
    Person {
        about: Id,
        opinion: f32,
    },
    Observation {
        action: Action,
        cell: Cell,
    },
    Past {
        action: Action,
        when: u64,
        cell: Cell,
    },
    Intent {
        action: Action,
        cell: Cell,
    },
    Technique(Action),
    Threat,
    Refusal,
}
impl Content {
    pub fn topic(self) -> Topic {
        match self {
            Self::Location(_) => Topic::Location,
            Self::Need(_) => Topic::Need,
            Self::Offer { .. } => Topic::Offer,
            Self::Danger { .. } => Topic::Danger,
            Self::Person { .. } => Topic::Person,
            Self::Observation { .. } => Topic::Observation,
            Self::Past { .. } => Topic::Past,
            Self::Intent { .. } => Topic::Intent,
            Self::Technique(_) => Topic::Technique,
            Self::Threat => Topic::Threat,
            Self::Refusal => Topic::Refusal,
        }
    }
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
pub struct Message {
    pub from: Id,
    pub tick: u64,
    pub content: Content,
    pub accepted: bool,
}
#[derive(Clone, Debug, Serialize, Deserialize, Default)]
pub struct Social {
    pub relations: Vec<Relation>,
    pub inbox: VecDeque<Message>,
    pub guard_until: u64,
}
impl Social {
    pub fn relation(&self, id: Id) -> Option<&Relation> {
        self.relations.iter().find(|r| r.peer == id)
    }
    pub fn trust(&self, id: Id) -> f32 {
        self.relation(id).map(|r| r.trust).unwrap_or(0.)
    }
    pub fn update(&mut self, peer: Id, tick: u64, change: f32, fear: f32) {
        let i = if let Some(i) = self.relations.iter().position(|r| r.peer == peer) {
            i
        } else {
            if self.relations.len() >= 32 {
                let key = |r: &Relation| {
                    ((r.trust.abs() + r.fear + 0.2 * r.encounters.min(6) as f32) * 100.) as u64
                        + 240u64.saturating_sub(tick - r.last)
                };
                let idx = self
                    .relations
                    .iter()
                    .enumerate()
                    .min_by_key(|(_, r)| key(r))
                    .unwrap()
                    .0;
                self.relations.swap_remove(idx);
            }
            self.relations.push(Relation {
                peer,
                trust: 0.,
                fear: 0.,
                encounters: 0,
                aid: 0,
                harm: 0,
                last: tick,
            });
            self.relations.len() - 1
        };
        let r = &mut self.relations[i];
        r.last = tick;
        r.encounters = r.encounters.saturating_add(1);
        r.trust = (r.trust + change * (1. - r.trust * change.signum())).clamp(-1., 1.);
        r.fear = (r.fear + fear).clamp(0., 1.);
        if change >= 0.15 {
            r.aid = r.aid.saturating_add(1);
        }
        if change <= -0.18 {
            r.harm = r.harm.saturating_add(1);
        }
    }
    pub fn fade(&mut self, tick: u64, ability: f32) {
        self.inbox.retain(|m| tick - m.tick <= 48);
        self.relations.retain_mut(|r| {
            let decay = 1. - 0.08 / (0.18 + ability + 0.02 * r.encounters.min(50) as f32);
            r.trust *= decay;
            r.fear *= decay;
            ability > 0. && (tick - r.last < 72 || r.trust.abs() + r.fear > 0.035)
        });
    }
    pub fn recent(&self, peer: Id, tick: u64) -> Option<Content> {
        self.inbox
            .iter()
            .rev()
            .find(|m| m.from == peer && m.accepted && tick - m.tick < 10)
            .map(|m| m.content)
    }
}
pub fn options(p: &Person, view: &View, cal: &Calendar, c: &Config, out: &mut Vec<Choice>) {
    let g = p.genome;
    let b = p.body;
    let urgent = b.hunger.max(b.thirst);
    for s in view.people.iter().take(4) {
        let id = s.id;
        let d = distance(p.position, s.position, c.size);
        let near = d <= 1;
        let talk = c.communication && d <= c.hearing as u32;
        let rel = p.social.relation(id);
        let trust = p.social.trust(id);
        let fear = rel.map_or(0., |r| r.fear);
        let familiarity = rel.map_or(0., |r| (r.encounters.min(8) as f32) * 0.025);
        let interest = (1. - g.autonomy) * 0.15 + g.curiosity * 0.14 + g.trust * 0.08;
        let message = if c.communication {
            p.social.recent(id, cal.tick)
        } else {
            None
        };
        let asked = matches!(message, Some(Content::Need(_)));
        let threatening = matches!(message, Some(Content::Threat)) || s.action == Action::Attack;
        let strain = if threatening { 0.48 } else { 0. } + fear + (-trust).max(0.) * 0.55;
        let cooldown = rel.is_some_and(|r| cal.tick - r.last < 4);
        let add = |out: &mut Vec<Choice>, a, goal, v, cost| {
            out.push(Choice::new(a, goal, v, cost).person(id).to(s.position))
        };
        if !near {
            add(
                out,
                Action::Approach,
                Goal::Contact,
                interest + 0.14 * g.empathy * s.distress as u8 as f32 + 0.25 * trust,
                0.03 * d as f32,
            );
            if matches!(
                s.action,
                Action::Explore | Action::TravelFood | Action::TravelWater | Action::Follow
            ) {
                add(
                    out,
                    Action::Follow,
                    Goal::Contact,
                    0.32 * (1. - g.autonomy) + 0.26 * trust + 0.17 * urgent + familiarity,
                    0.04,
                );
            }
        }
        let danger =
            if p.memory.places.iter().any(|q| {
                q.resource == Resource::Danger && distance(s.position, q.cell, c.size) <= 2
            }) {
                0.22
            } else {
                0.
            };
        if strain + danger > 0.04 {
            add(
                out,
                Action::Avoid,
                Goal::Safety,
                strain + danger + 0.18 * (1. - g.risk),
                0.03,
            );
        }
        if talk && (!cooldown || asked) {
            if (b.hunger > 0.43 && p.food() == 0) || (b.thirst > 0.48 && !view.fields[0].water) {
                add(
                    out,
                    Action::Ask,
                    Goal::Support,
                    urgent * (0.62 + g.trust * 0.53 + 0.24 * trust),
                    0.06,
                );
            }
            if !p.inventory.is_empty()
                && let Some(h) = s.held
                && p.inventory.iter().any(|i| i.stamp.kind != h)
            {
                let cost = p
                    .inventory
                    .iter()
                    .map(|i| p.valuation(i.stamp.kind))
                    .fold(f32::INFINITY, f32::min);
                add(
                    out,
                    Action::Offer,
                    Goal::Material,
                    p.valuation(h) + 0.12 * trust + 0.1 * interest,
                    cost * 0.55 + 0.018,
                );
            }
            if !p.memory.places.is_empty() || !p.memory.skills.is_empty() {
                add(
                    out,
                    Action::Inform,
                    Goal::Contact,
                    0.06 + interest
                        + 0.16 * g.empathy
                        + 0.13 * trust
                        + if asked { 0.29 } else { 0. },
                    0.055,
                );
            }
            if danger > 0. || p.social.relations.iter().any(|r| r.fear > 0.24) {
                add(
                    out,
                    Action::Warn,
                    Goal::Safety,
                    0.15 + 0.4 * g.empathy + danger,
                    0.04,
                );
            }
            if asked || matches!(message, Some(Content::Offer { .. })) {
                add(
                    out,
                    Action::Refuse,
                    Goal::Safety,
                    0.17 + g.loss * 0.21 + 0.18 * urgent - 0.15 * trust,
                    0.013,
                );
            }
        }
        if !near {
            continue;
        }
        if let Some(Content::Offer { item, wants }) = message
            && p.inventory.iter().any(|i| i.stamp.kind == wants)
        {
            add(
                out,
                Action::Exchange,
                Goal::Material,
                0.12 + p.valuation(item.kind) + 0.18 * trust + g.curiosity * 0.11,
                0.68 * p.valuation(wants),
            );
        }
        if s.hurt || s.tired {
            add(
                out,
                Action::Help,
                Goal::Support,
                0.17 + 0.54 * g.empathy + 0.19 * trust,
                0.1 + 0.06 * urgent,
            );
        }
        if p.food() > 0 && (asked || s.distress || s.child) {
            add(
                out,
                Action::Share,
                Goal::Support,
                0.2 + 0.53 * g.empathy + 0.25 * trust + if asked { 0.1 } else { 0. },
                0.17 * b.hunger + 0.04,
            );
        }
        if !p.inventory.is_empty() && (asked || s.distress || (!cooldown && p.inventory.len() >= 2))
        {
            add(
                out,
                Action::Give,
                Goal::Support,
                0.08 + 0.29 * g.empathy + 0.25 * trust + if asked { 0.30 } else { 0. },
                0.06 + 0.1 * g.loss,
            );
        }
        if let Some(m) = s.held {
            let desire = p.valuation(m);
            add(
                out,
                Action::Take,
                Goal::Material,
                desire * (0.55 + g.aggression * 0.47) + g.risk * 0.11,
                0.14 + 0.28 * g.empathy + 0.25 * trust.max(0.),
            );
            if talk && !cooldown {
                add(
                    out,
                    Action::Threaten,
                    Goal::Material,
                    0.22 * g.aggression + 0.68 * desire + strain * 0.26,
                    0.12 + 0.19 * g.empathy,
                );
            }
        }
        if strain > 0.03 || (urgent > 0.58 && s.held.is_some()) {
            add(
                out,
                Action::Attack,
                Goal::Safety,
                (strain + 0.17 + urgent * 0.28) * (0.4 + g.aggression),
                0.21 + 0.15 * (1. - g.risk) + 0.2 * g.empathy,
            );
            if strain > 0.03 {
                add(
                    out,
                    Action::Defend,
                    Goal::Safety,
                    0.38 + strain * 0.64 + 0.12 * g.uncertainty,
                    0.1,
                );
            }
        }
        if view.fields[0].food >= 32 && p.food() < 3 && !cooldown {
            add(
                out,
                Action::Cooperate,
                Goal::Food,
                0.23 + 0.65 * b.hunger + 0.21 * trust + 0.16 * (1. - g.autonomy),
                0.06,
            );
        }
    }
}

fn compose(p: &mut Person, q: &Person, action: Action, tick: u64, c: &Config) -> Option<Content> {
    match action {
        Action::Threaten => Some(Content::Threat),
        Action::Refuse => Some(Content::Refusal),
        Action::Ask => Some(Content::Need(if p.body.hunger > p.body.thirst {
            Resource::Food
        } else {
            Resource::Water
        })),
        Action::Offer => {
            let wants = q.visibility()?;
            let item = p
                .inventory
                .iter()
                .filter(|i| i.stamp.kind != wants)
                .min_by(|a, b| {
                    p.valuation(a.stamp.kind)
                        .total_cmp(&p.valuation(b.stamp.kind))
                })?
                .stamp;
            Some(Content::Offer { item, wants })
        }
        Action::Warn => {
            let danger = p
                .memory
                .places
                .iter()
                .find(|f| f.resource == Resource::Danger);
            let about = p
                .social
                .relations
                .iter()
                .find(|r| r.fear > 0.24)
                .map(|r| r.peer);
            if danger.is_none() && about.is_none() {
                return None;
            }
            Some(Content::Danger {
                cell: danger.map_or(p.position, |f| f.cell),
                about,
            })
        }
        Action::Inform => {
            if let Some(Content::Need(resource)) = p.social.recent(q.id, tick)
                && let Some(place) = p.memory.places.iter().find(|l| l.resource == resource)
            {
                return Some(Content::Location(*place));
            }
            let mut candidates = Vec::new();
            if !p.memory.places.is_empty() {
                let mut place = p.memory.places[p.rng.index(p.memory.places.len())];
                if p.rng
                    .chance((0.18 - p.genome.memory * 0.12) * p.genome.uncertainty)
                {
                    place.cell = offset(
                        place.cell,
                        c.size,
                        p.rng.index(7) as i32 - 3,
                        p.rng.index(7) as i32 - 3,
                    )
                    .unwrap_or(place.cell);
                }
                candidates.push(Content::Location(place));
            }
            if let Some(s) = p
                .memory
                .skills
                .iter()
                .filter(|s| s.level > 0.28)
                .max_by(|a, b| a.level.total_cmp(&b.level))
            {
                candidates.push(Content::Technique(s.action));
            }
            if let Some(r) = p
                .social
                .relations
                .iter()
                .find(|r| r.peer != q.id && r.trust.abs() > 0.12)
            {
                candidates.push(Content::Person {
                    about: r.peer,
                    opinion: r.trust,
                });
            }
            if let Some(e) = p.memory.long.last() {
                candidates.push(Content::Past {
                    action: e.action,
                    when: e.tick,
                    cell: e.cell,
                });
            }
            if let Some(e) = p.memory.short.back() {
                candidates.push(Content::Observation {
                    action: e.action,
                    cell: e.cell,
                });
            }
            if let Some(d) = p.decisions.back() {
                candidates.push(Content::Intent {
                    action: d.choice.action,
                    cell: d.choice.at.unwrap_or(p.position),
                });
            }
            if candidates.is_empty() {
                None
            } else {
                Some(candidates[p.rng.index(candidates.len())])
            }
        }
        _ => None,
    }
}

fn receive(
    p: &Person,
    q: &mut Person,
    content: Content,
    tick: u64,
    c: &Config,
    trace: &mut Trace,
) -> bool {
    let trust = (0.23 + q.genome.trust * 0.62 + q.social.trust(p.id) * 0.45).clamp(0.02, 0.99);
    let accepted = q.rng.chance(trust) || matches!(content, Content::Threat | Content::Refusal);
    let ability = q.genome.memory * c.memory;
    if q.social.inbox.len() >= 10 {
        q.social.inbox.pop_front();
    }
    q.social.inbox.push_back(Message {
        from: p.id,
        tick,
        content,
        accepted,
    });
    if accepted {
        match content {
            Content::Location(mut l) => {
                l.confidence *= trust;
                l.reported_by = Some(p.id);
                l.repeats = 1;
                q.memory.location(l, ability);
            }
            Content::Technique(action) if ability > 0. => {
                if q.memory
                    .witness(action, p.id, tick, q.genome.learning * c.learning * trust)
                {
                    trace.record(
                        tick,
                        q.position,
                        q.id,
                        Some(p.id),
                        Fact::Learned {
                            action,
                            communicated: true,
                            level: q.memory.skill(action).unwrap().level,
                        },
                    );
                }
            }
            Content::Danger { cell, .. } => {
                q.memory.location(
                    Place {
                        cell,
                        resource: Resource::Danger,
                        tick,
                        confidence: trust,
                        repeats: 1,
                        reported_by: Some(p.id),
                    },
                    ability,
                );
            }
            Content::Past { action, cell, .. } | Content::Observation { action, cell } => {
                if matches!(action, Action::Attack | Action::Take) {
                    q.memory.location(
                        Place {
                            cell,
                            resource: Resource::Danger,
                            tick,
                            confidence: trust * 0.8,
                            repeats: 1,
                            reported_by: Some(p.id),
                        },
                        ability,
                    );
                }
            }
            _ => {}
        }
    }
    accepted
}

pub struct Encounter<'a> {
    pub map: &'a mut Terrain,
    pub config: &'a Config,
    pub tick: u64,
    pub trace: &'a mut Trace,
    pub next_item: &'a mut u64,
}
impl Encounter<'_> {
    pub fn act(&mut self, p: &mut Person, q: &mut Person, a: Action) -> f32 {
        let d = distance(p.position, q.position, self.config.size);
        let c = self.config;
        let tick = self.tick;
        if p.body.health <= 0. || q.body.health <= 0. {
            return -0.3;
        }
        if matches!(
            a,
            Action::Ask
                | Action::Offer
                | Action::Refuse
                | Action::Threaten
                | Action::Warn
                | Action::Inform
        ) {
            if !c.communication || d > c.hearing as u32 {
                return -0.12;
            }
            let Some(content) = compose(p, q, a, tick, c) else {
                return -0.11;
            };
            let accepted = receive(p, q, content, tick, c, self.trace);
            let threat = matches!(content, Content::Threat);
            if a == Action::Refuse {
                p.social.inbox.retain(|m| m.from != q.id);
            }
            p.social.update(q.id, tick, 0., 0.);
            q.social.update(
                p.id,
                tick,
                if threat { -0.31 } else { 0. },
                if threat { 0.36 } else { 0. },
            );
            self.trace.record(
                tick,
                p.position,
                p.id,
                Some(q.id),
                Fact::Message { content, accepted },
            );
            return if accepted { 0.06 } else { 0. };
        }
        if d > 1 {
            return -0.14;
        }
        let (mut sent, mut received): (Option<Stamp>, Option<Stamp>) = (None, None);
        let (mut gain_p, mut gain_q, mut fear, mut amount) = (0., 0., 0., 0.);
        let value = match a {
            Action::Care => {
                let Some(relief) = p.care(q, tick, c) else {
                    return -0.17;
                };
                gain_p = 0.07;
                gain_q = 0.16;
                amount = relief;
                relief * p.genome.empathy * 0.28
            }
            Action::Reproduce => {
                if !p.conceive(q, tick, c) {
                    return -0.13;
                }
                gain_p = 0.08;
                gain_q = 0.08;
                0.12
            }
            Action::Help => {
                let before = q.body.injury;
                q.body.injury = (q.body.injury - 0.09).max(0.);
                let energy = (1. - q.body.energy).min(0.07);
                q.body.energy += energy;
                p.body.spend(energy + 0.02, &p.genome);
                amount = before - q.body.injury + energy;
                if amount <= 0. {
                    return -0.08;
                }
                gain_p = 0.032;
                gain_q = 0.19;
                amount * p.genome.empathy
            }
            Action::Give | Action::Share => {
                let index = if a == Action::Share {
                    p.food_index()
                } else {
                    p.inventory.len().checked_sub(1)
                };
                let Some(i) = index else { return -0.21 };
                let item = p.inventory[i];
                if !q.can_carry(&item) {
                    return -0.15;
                }
                sent = Some(item.stamp);
                q.inventory.push(p.inventory.remove(i));
                gain_p = 0.04;
                gain_q = 0.24;
                p.social.inbox.retain(|m| m.from != q.id);
                p.genome.empathy * 0.15
            }
            Action::Take => {
                let Some(item) = q.inventory.last().copied() else {
                    return -0.27;
                };
                let success = p.can_carry(&item)
                    && p.rng.chance(
                        (0.52 + 0.37 * (p.genome.strength - q.genome.strength)
                            - if q.social.guard_until >= tick {
                                0.36
                            } else {
                                0.
                            })
                        .clamp(0.02, 0.96),
                    );
                gain_p = -0.08;
                gain_q = -0.48;
                fear = 0.33;
                if success {
                    let val = p.valuation(item.stamp.kind);
                    received = Some(item.stamp);
                    p.inventory.push(q.inventory.pop().unwrap());
                    val
                } else {
                    -0.28
                }
            }
            Action::Exchange => {
                if !c.communication {
                    return -0.1;
                }
                let Some(Content::Offer { item, wants }) = p.social.recent(q.id, tick) else {
                    return -0.1;
                };
                let Some(i) = p.inventory.iter().position(|v| v.stamp.kind == wants) else {
                    return -0.1;
                };
                let Some(j) = q.inventory.iter().position(|v| v.stamp == item) else {
                    return -0.1;
                };
                let (x, y) = (p.inventory[i], q.inventory[j]);
                if p.load() - x.mass + y.mass > p.limit() || q.load() - y.mass + x.mass > q.limit()
                {
                    return -0.13;
                }
                let benefit = p.valuation(y.stamp.kind) - p.valuation(x.stamp.kind);
                sent = Some(x.stamp);
                received = Some(y.stamp);
                p.inventory[i] = y;
                q.inventory[j] = x;
                p.social.inbox.retain(|m| m.from != q.id);
                gain_p = 0.13;
                gain_q = 0.12;
                benefit
            }
            Action::Attack => {
                let shield = if q.social.guard_until >= tick {
                    0.26
                } else {
                    1.
                };
                amount = (0.045 + p.genome.strength * 0.19) * shield * p.rng.range(0.7, 1.3);
                q.body.injury = (q.body.injury + amount).min(1.);
                q.body.health = (q.body.health - amount * 0.47).max(0.);
                gain_p = -0.15;
                gain_q = -0.55;
                fear = 0.48;
                amount - 0.14
            }
            Action::Defend => {
                p.social.guard_until = tick + 3;
                0.04
            }
            Action::Cooperate => {
                // The second actor can decline. A joint effort costs both time and energy.
                let consent = (0.16
                    + q.body.hunger * 0.69
                    + q.genome.trust * 0.26
                    + q.social.trust(p.id) * 0.27)
                    .clamp(0., 1.);
                let t = &mut self.map.tiles[p.position];
                if t.food < 32 || !q.rng.chance(consent) || q.body.energy < 0.12 {
                    return -0.09;
                }
                let per = (t.food / 2).min(32);
                let x = Item::raw(self.next_item, Material::Plant, per);
                let y = Item::raw(self.next_item, Material::Plant, per);
                if !p.can_carry(&x) || !q.can_carry(&y) {
                    return -0.09;
                }
                amount = t.harvest(per * 2) as f32;
                p.inventory.push(x);
                q.inventory.push(y);
                q.body.spend(0.038, &q.genome);
                q.next_tick = q.next_tick.max(tick + 1) + 1;
                gain_p = 0.15;
                gain_q = 0.16;
                per as f32 / 64.
            }
            _ => return -0.12,
        };
        p.social.update(q.id, tick, gain_p, 0.);
        q.social.update(p.id, tick, gain_q, fear);
        q.memory.episode(
            Episode {
                tick,
                action: a,
                cell: q.position,
                with: Some(p.id),
                feeling: gain_q,
                weight: 0.36 + gain_q.abs(),
                repeats: 1,
            },
            q.genome.memory * c.memory,
        );
        if fear > 0. {
            q.memory.location(
                Place {
                    cell: p.position,
                    resource: Resource::Danger,
                    tick,
                    confidence: 1.,
                    repeats: 1,
                    reported_by: None,
                },
                q.genome.memory * c.memory,
            );
        }
        self.trace.record(
            tick,
            p.position,
            p.id,
            Some(q.id),
            Fact::Interaction {
                action: a,
                sent,
                received,
                amount,
            },
        );
        value
    }
}
pub fn pair(people: &mut [Person], i: usize, id: Id) -> Option<(&mut Person, &mut Person)> {
    let j = people.binary_search_by_key(&id, |x| x.id).ok()?;
    if i == j {
        return None;
    }
    if i < j {
        let (left, right) = people.split_at_mut(j);
        Some((&mut left[i], &mut right[0]))
    } else {
        let (left, right) = people.split_at_mut(i);
        Some((&mut right[0], &mut left[j]))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn exchange_needs_accepted_offer_and_unique_goods() {
        let c = Config {
            size: 32,
            ..Config::default()
        };
        let mut map = Terrain::generate(&c);
        let (mut p, mut q) = (Person::founder(1, 151, &c), Person::founder(2, 151, &c));
        let mut next = 1;
        p.inventory.push(Item::raw(&mut next, Material::Plant, 32));
        q.inventory.push(Item::raw(&mut next, Material::Wood, 32));
        let mut trace = Trace::default();
        let mut e = Encounter {
            config: &c,
            tick: 24,
            map: &mut map,
            trace: &mut trace,
            next_item: &mut next,
        };
        assert!(e.act(&mut p, &mut q, Action::Exchange) < 0.);
        assert_eq!(p.inventory[0].stamp.id, 1);
        p.social.inbox.push_back(Message {
            tick: 23,
            from: 2,
            accepted: true,
            content: Content::Offer {
                item: q.inventory[0].stamp,
                wants: Material::Plant,
            },
        });
        e.act(&mut p, &mut q, Action::Exchange);
        assert_eq!((p.inventory[0].stamp.id, q.inventory[0].stamp.id), (2, 1));
        assert!(e.act(&mut p, &mut q, Action::Exchange) < 0.);
        assert_eq!(trace.events.len(), 1);
    }
    #[test]
    fn aid_is_directional_and_talking_can_be_disabled() {
        let c = Config {
            size: 32,
            communication: false,
            ..Config::default()
        };
        let mut map = Terrain::generate(&c);
        let (mut p, mut q) = (Person::founder(1, 20, &c), Person::founder(2, 20, &c));
        q.body.injury = 0.3;
        let mut next = 1;
        let mut trace = Trace::default();
        let mut e = Encounter {
            config: &c,
            tick: 5,
            map: &mut map,
            trace: &mut trace,
            next_item: &mut next,
        };
        assert!(e.act(&mut p, &mut q, Action::Ask) < 0.);
        assert!(q.social.inbox.is_empty());
        e.act(&mut p, &mut q, Action::Help);
        assert!(q.body.injury < 0.3);
        assert!(q.social.trust(p.id) > p.social.trust(q.id));
        p.position = 535;
        assert!(e.act(&mut p, &mut q, Action::Attack) < 0.);
        assert_eq!(trace.events.len(), 1);
    }
    #[test]
    fn bounded_contacts() {
        let mut s = Social::default();
        for id in 1..=1000 {
            s.update(id, id, 0.05, 0.);
        }
        assert_eq!(s.relations.len(), 32);
        s.fade(1040, 0.);
        assert!(s.relations.is_empty());
    }
}
