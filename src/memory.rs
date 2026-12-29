use crate::{
    config::Config,
    decision::{Choice, Decision, Goal},
    person::{Action, Genome, Id, Person},
    rng::Rng,
    sense::View,
    terrain::{Cell, distance, offset},
};
use serde::{Deserialize, Serialize};
use std::collections::VecDeque;
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub enum Resource {
    Food,
    Water,
    Wood,
    Stone,
    Danger,
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq)]
pub struct Place {
    pub cell: Cell,
    pub resource: Resource,
    pub tick: u64,
    pub confidence: f32,
    pub repeats: u16,
    pub reported_by: Option<Id>,
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
pub struct Episode {
    pub tick: u64,
    pub action: Action,
    pub cell: Cell,
    pub with: Option<Id>,
    pub feeling: f32,
    pub weight: f32,
    pub repeats: u16,
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
pub struct Skill {
    pub action: Action,
    pub practice: u32,
    pub level: f32,
    pub expected: f32,
    pub last: u64,
    pub witnessed: u32,
    pub source: Option<Id>,
}
#[derive(Clone, Debug, Serialize, Deserialize, Default)]
pub struct Memory {
    pub short: VecDeque<Episode>,
    pub long: Vec<Episode>,
    pub places: Vec<Place>,
    pub skills: Vec<Skill>,
}
fn replace_weakest<T>(items: &mut Vec<T>, v: T, limit: usize, weight: impl Fn(&T) -> f32) {
    if items.len() < limit {
        items.push(v);
        return;
    }
    if let Some((i, weak)) = items
        .iter()
        .enumerate()
        .min_by(|a, b| weight(a.1).total_cmp(&weight(b.1)))
        && weight(&v) >= weight(weak)
    {
        items[i] = v;
    }
}
impl Memory {
    pub fn location(&mut self, mut place: Place, ability: f32) {
        if ability <= 0. {
            return;
        }
        if let Some(old) = self
            .places
            .iter_mut()
            .find(|p| p.cell == place.cell && p.resource == place.resource)
        {
            if place.reported_by.is_none() || old.confidence < place.confidence {
                place.repeats = old.repeats.saturating_add(1);
                *old = place;
            }
        } else {
            // A share of the spatial budget per resource prevents common plants crowding out water.
            let cap = 2 + (ability * 6.).min(14.) as usize;
            if self
                .places
                .iter()
                .filter(|p| p.resource == place.resource)
                .count()
                < cap
            {
                self.places.push(place);
            } else if let Some(old) = self
                .places
                .iter_mut()
                .filter(|p| p.resource == place.resource)
                .min_by(|a, b| {
                    (a.confidence + 0.02 * a.repeats.min(8) as f32)
                        .total_cmp(&(b.confidence + 0.02 * b.repeats.min(8) as f32))
                        .then(a.tick.cmp(&b.tick))
                })
                && (old.confidence <= place.confidence || old.tick + 12 < place.tick)
            {
                *old = place;
            }
        }
    }
    pub fn perceive(&mut self, v: &View, tick: u64, g: &Genome, c: &Config, rng: &mut Rng) {
        let ability = g.memory * c.memory;
        if ability <= 0. {
            return;
        }
        self.places.retain(|p| {
            if let Some(f) = v.fields.iter().find(|s| s.cell == p.cell) {
                match p.resource {
                    Resource::Water => f.water,
                    Resource::Food => f.food >= 8,
                    Resource::Wood => f.wood >= 8,
                    Resource::Stone => f.stone >= 8,
                    Resource::Danger => true,
                }
            } else {
                true
            }
        });
        for resource in [
            Resource::Water,
            Resource::Food,
            Resource::Wood,
            Resource::Stone,
        ] {
            let seen = v.fields.iter().find(|s| match resource {
                Resource::Water => s.water,
                Resource::Food => s.food >= 8,
                Resource::Wood => s.wood >= 8,
                Resource::Stone => s.stone >= 8,
                _ => false,
            });
            if let Some(f) = seen {
                let mut cell = f.cell;
                if cell != v.fields[0].cell && rng.chance(0.06 * (1. - ability).max(0.)) {
                    cell = offset(
                        cell,
                        c.size,
                        rng.index(5) as i32 - 2,
                        rng.index(5) as i32 - 2,
                    )
                    .unwrap_or(cell);
                }
                self.location(
                    Place {
                        cell,
                        resource,
                        tick,
                        confidence: 1.,
                        repeats: 1,
                        reported_by: None,
                    },
                    ability,
                );
            }
        }
    }
    pub fn episode(&mut self, e: Episode, ability: f32) {
        if ability <= 0. {
            return;
        }
        if self.short.len() >= 4 + (ability * 5.).min(10.) as usize {
            self.short.pop_front();
        }
        self.short.push_back(e);
        if let Some(old) = self.long.iter_mut().find(|s| {
            s.action == e.action
                && s.with == e.with
                && s.feeling.is_sign_positive() == e.feeling.is_sign_positive()
        }) {
            old.weight = (old.weight * 0.82 + e.weight * 0.48).min(1.5);
            old.cell = e.cell;
            old.tick = e.tick;
            old.repeats = old.repeats.saturating_add(1);
            old.feeling = 0.65 * old.feeling + 0.35 * e.feeling;
        } else if e.weight > 0.38 || self.short.iter().filter(|x| x.action == e.action).count() >= 3
        {
            replace_weakest(
                &mut self.long,
                e,
                5 + (ability * 14.).min(28.) as usize,
                |s| s.weight,
            );
        }
    }
    pub fn skill(&self, a: Action) -> Option<&Skill> {
        self.skills.iter().find(|s| s.action == a)
    }
    fn skill_mut(&mut self, a: Action) -> &mut Skill {
        if let Some(i) = self.skills.iter().position(|s| s.action == a) {
            return &mut self.skills[i];
        }
        self.skills.push(Skill {
            action: a,
            practice: 0,
            level: 0.,
            expected: 0.,
            last: 0,
            witnessed: 0,
            source: None,
        });
        self.skills.last_mut().unwrap()
    }
    pub fn experience(&mut self, d: &Decision, pos: Cell, g: &Genome, c: &Config) {
        let ability = c.memory * g.memory;
        self.episode(
            Episode {
                tick: d.tick,
                action: d.choice.action,
                cell: pos,
                with: d.choice.with,
                feeling: d.reward,
                weight: (d.reward.abs() + if d.choice.with.is_some() { 0.21 } else { 0. }).min(1.2),
                repeats: 1,
            },
            ability,
        );
        let rate = (g.learning * c.learning).min(1.5);
        if rate <= 0. || ability <= 0. {
            return;
        }
        let s = self.skill_mut(d.choice.action);
        s.last = d.tick;
        s.practice = s.practice.saturating_add(1);
        let delta = d.reward - s.expected;
        s.expected += (0.12 + 0.28 * g.impulse) * rate * delta;
        let change = if d.success { 0.085 } else { 0.019 };
        s.level += (1. - s.level) * rate * change;
    }
    /// Returns true only for the first upward crossing of the observation threshold since decay.
    pub fn witness(&mut self, action: Action, source: Id, tick: u64, rate: f32) -> bool {
        if rate <= 0. {
            return false;
        }
        let s = self.skill_mut(action);
        let prior = s.level;
        s.witnessed = s.witnessed.saturating_add(1);
        s.last = tick;
        s.level += (0.6 - s.level).max(0.) * rate.min(1.5) * 0.079;
        s.expected += 0.08 * rate * (0.19 - s.expected);
        if s.level > prior {
            s.source = Some(source);
        }
        prior < 0.20 && s.level >= 0.20
    }
    pub fn decay(&mut self, ability: f32, tick: u64) {
        let fade = 0.15 / (0.30 + ability);
        self.short.retain(|e| tick - e.tick <= 24);
        self.places.retain_mut(|p| {
            p.confidence *= 1. - fade / (1. + 0.18 * p.repeats.min(15) as f32);
            p.confidence >= 0.15
        });
        self.long.retain_mut(|e| {
            e.weight *= 1. - fade / (1. + e.feeling.abs() + 0.12 * e.repeats.min(30) as f32);
            e.weight > 0.09
        });
        self.skills.retain_mut(|s| {
            if tick - s.last >= 24 {
                let f = 1. - fade / (1.6 + 0.11 * s.practice.min(45) as f32);
                s.level *= f;
                s.expected *= f;
            }
            s.level >= 0.008 || tick - s.last <= 48
        });
    }
}
pub fn remembered(p: &Person, view: &View, c: &Config, options: &mut Vec<Choice>) {
    let here = view.fields[0];
    for (resource, action, goal, need) in [
        (
            Resource::Water,
            Action::TravelWater,
            Goal::Water,
            p.body.thirst,
        ),
        (
            Resource::Food,
            Action::TravelFood,
            Goal::Food,
            p.body.hunger,
        ),
    ] {
        if c.planning == 0
            || (resource == Resource::Water && here.water)
            || (resource == Resource::Food && (here.food >= 8 || p.food() > 0))
            || options.iter().any(|o| o.action == action)
        {
            continue;
        }
        let mut best = None;
        let mut best_score = f32::NEG_INFINITY;
        for place in p
            .memory
            .places
            .iter()
            .filter(|l| l.resource == resource && l.cell != p.position)
        {
            let d = distance(place.cell, p.position, c.size) as f32;
            if d > c.planning as f32 * p.genome.speed + 1. {
                continue;
            }
            let confidence = c
                .arithmetic
                .power(place.confidence, 0.5 + p.genome.uncertainty);
            let drive = (need + 0.1 * p.genome.patience + 0.012 * d) * 1.48 * confidence;
            let cost = d * (0.016 + 0.009 * (1. - p.genome.risk));
            if drive - cost > best_score {
                best_score = drive - cost;
                best = Some(Choice::new(action, goal, drive, cost).to(place.cell));
            }
        }
        if let Some(o) = best {
            options.push(o);
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn false_claim_is_corrected() {
        let c = Config {
            size: 32,
            ..Config::default()
        };
        let mut p = Person::founder(1, 1, &c);
        p.memory.location(
            Place {
                cell: 1,
                resource: Resource::Food,
                tick: 1,
                confidence: 0.9,
                repeats: 1,
                reported_by: Some(2),
            },
            1.,
        );
        let mut v = View::default();
        v.fields.push(crate::sense::Seen {
            cell: 1,
            passable: true,
            water: false,
            food: 0,
            wood: 0,
            stone: 0,
            temperature: 10.,
        });
        p.memory.perceive(&v, 2, &p.genome, &c, &mut p.rng);
        assert!(p.memory.places.is_empty());
    }
    #[test]
    fn learning_and_loss() {
        let mut m = Memory::default();
        for t in 0..10 {
            m.witness(Action::Work, 2, t, 1.);
        }
        assert!(m.skill(Action::Work).unwrap().level > 0.2);
        for day in 1..200 {
            m.decay(0.5, day * 24);
        }
        assert!(m.skills.is_empty());
    }
}
