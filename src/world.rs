use crate::{
    config::{Calendar, Config},
    decision::{self, Choice, Decision},
    facts::{Activity, Fact, Trace},
    person::{Action, Cause, Id, Person, founders},
    rng::{Rng, mix},
    sense::{Spatial, View},
    terrain::{Cell, Terrain},
};
use anyhow::{Result, ensure};
use serde::{Deserialize, Serialize};
use std::{
    collections::BTreeMap,
    time::{Duration, Instant},
};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct World {
    pub config: Config,
    pub tick: u64,
    pub map: Terrain,
    pub people: Vec<Person>,
    pub next_id: Id,
    pub births: u64,
    pub deaths: BTreeMap<Cause, u64>,
    pub extinct_at: Option<u64>,
    rng: Rng,
}
#[derive(Default, Debug)]
pub struct Timing {
    pub sense: Duration,
    pub decision: Duration,
    pub paths: Duration,
    pub social: Duration,
    pub path_count: u64,
    pub decisions: u64,
    pub social_count: u64,
}
#[derive(Default)]
pub struct Runtime {
    pub trace: Trace,
    pub measure: bool,
    pub timing: Timing,
    index: Spatial,
    view: View,
    options: Vec<Choice>,
    intents: Vec<(usize, Decision, Option<Cell>)>,
}
impl World {
    pub fn new(c: Config) -> Result<Self> {
        let c = c.normalized()?;
        let map = Terrain::generate(&c);
        ensure!(
            map.tiles.iter().any(|t| t.walkable()),
            "Die Karte enthält kein begehbares Land"
        );
        let people = founders(&c, &map);
        let next_id = people.len() as u64 + 1;
        let rng = Rng(mix(c.seed ^ 0xb1a156));
        Ok(Self {
            config: c,
            tick: 0,
            map,
            people,
            next_id,
            births: 0,
            deaths: BTreeMap::new(),
            extinct_at: if next_id == 1 { Some(0) } else { None },
            rng,
        })
    }
    pub fn calendar(&self) -> Calendar {
        Calendar::at(self.tick, &self.config)
    }
    pub fn digest(&self) -> String {
        let mut hasher = blake3::Hasher::new();
        bincode::serialize_into(&mut hasher, self).expect("serializable state");
        hasher.finalize().to_string()
    }
    pub fn person(&self, id: Id) -> Option<&Person> {
        self.people
            .binary_search_by_key(&id, |p| p.id)
            .ok()
            .map(|idx| &self.people[idx])
    }
    pub fn step(&mut self, rt: &mut Runtime) {
        rt.trace.clear();
        self.tick += 1;
        let cal = self.calendar();
        self.map.advance(&cal, &self.config);
        if self.people.is_empty() {
            return;
        }
        self.people.retain_mut(|p| {
            if let Some(cause) = p.metabolism(&self.map, &cal, &self.config) {
                rt.trace.record(
                    self.tick,
                    p.position,
                    p.id,
                    None,
                    Fact::Death {
                        cause,
                        age: p.body.age(&self.config),
                        generation: p.generation,
                    },
                );
                *self.deaths.entry(cause).or_default() += 1;
                false
            } else {
                true
            }
        });
        if self.people.is_empty() {
            self.extinct_at = Some(self.tick);
            return;
        }
        rt.index.rebuild(&self.people, &self.config);
        rt.intents.clear();
        for (i, p) in self.people.iter_mut().enumerate() {
            let ability = p.genome.memory * self.config.memory;
            if (self.tick + p.id).is_multiple_of(24) {
                let before: Vec<_> = p
                    .memory
                    .skills
                    .iter()
                    .filter(|s| s.level >= 0.2)
                    .map(|s| s.action)
                    .collect();
                p.memory.decay(ability, self.tick);
                for action in before {
                    if p.memory.skill(action).is_none_or(|s| s.level < 0.2) {
                        rt.trace.record(
                            self.tick,
                            p.position,
                            p.id,
                            None,
                            Fact::Forgotten { action },
                        );
                    }
                }
            }
            if self.tick < p.next_tick {
                continue;
            }
            let mut rng = p.rng;
            let start = rt.measure.then(Instant::now);
            rt.view
                .sense(p, &self.map, &rt.index, &cal, &self.config, &mut rng);
            if let Some(start) = start {
                rt.timing.sense += start.elapsed();
            }
            let start = rt.measure.then(Instant::now);
            p.memory
                .perceive(&rt.view, self.tick, &p.genome, &self.config, &mut rng);
            if ability > 0. {
                for s in &rt.view.people {
                    if s.demonstrated != Some(self.tick - 1)
                        || matches!(s.action, Action::Rest | Action::Observe)
                        || !rng.chance(0.14 + p.genome.curiosity * 0.55)
                    {
                        continue;
                    }
                    let rate = p.genome.learning
                        * self.config.learning
                        * if p.body.age(&self.config) < 12. {
                            1.5
                        } else {
                            1.
                        };
                    if p.memory.witness(s.action, s.id, self.tick, rate) {
                        rt.trace.record(
                            self.tick,
                            p.position,
                            p.id,
                            Some(s.id),
                            Fact::Learned {
                                action: s.action,
                                communicated: false,
                                level: p.memory.skill(s.action).unwrap().level,
                            },
                        );
                    }
                }
            }
            let d = decision::decide(p, &rt.view, &cal, &self.config, &mut rng, &mut rt.options);
            if let Some(start) = start {
                rt.timing.decision += start.elapsed();
                rt.timing.decisions += 1;
            }
            let step = if d.choice.movement() {
                let start = rt.measure.then(Instant::now);
                let next = decision::route(p, &d.choice, &rt.view, &self.config, &mut rng);
                if let Some(start) = start {
                    rt.timing.paths += start.elapsed();
                    rt.timing.path_count += 1;
                }
                next
            } else {
                None
            };
            p.rng = rng;
            rt.intents.push((i, d, step));
        }
        // Simultaneous observations, then seeded random resolution of contention.
        for i in (1..rt.intents.len()).rev() {
            let other = self.rng.index(i + 1);
            rt.intents.swap(i, other);
        }
        for (i, mut d, step) in rt.intents.drain(..) {
            let p = &mut self.people[i];
            let from = p.position;
            let a = d.choice.action;
            let mut amount = 0;
            let mut cost = 0.015;
            let mut duration = 1;
            let reward = match a {
                _ if d.choice.movement() => {
                    cost = 0.035;
                    if let Some(q) = step
                        && self.map.tiles[q].walkable()
                    {
                        p.heading = decision::heading(p.position, q, self.config.size);
                        p.previous = p.position;
                        p.position = q;
                        let terrain = if self.map.tiles[q].height > 178 {
                            0.5
                        } else {
                            0.
                        };
                        duration += p.rng.chance(
                            (1. / p.genome.speed - 0.85 + terrain + p.body.injury * 0.6)
                                .clamp(0., 1.),
                        ) as u64;
                        let closer = match a {
                            Action::TravelFood => self.map.tiles[q].food >= 8,
                            Action::TravelWater => self.map.water(q),
                            _ => false,
                        };
                        if closer { 0.75 } else { 0.07 }
                    } else {
                        -0.32
                    }
                }
                Action::Rest => {
                    p.body.energy = (p.body.energy + 0.29).min(1.);
                    cost = 0.;
                    duration = 2;
                    0.26
                }
                Action::Observe => {
                    cost = 0.004;
                    0.08
                }
                Action::Drink if self.map.water(p.position) => {
                    let gain = p.body.thirst.min(0.82);
                    p.body.thirst -= gain;
                    gain
                }
                Action::Harvest if p.food() < 4 => {
                    let tile = &mut self.map.tiles[p.position];
                    cost = 0.034;
                    if tile.food >= 8 {
                        amount = tile.harvest(32);
                        p.provisions.push(amount);
                        amount as f32 / 64.
                    } else {
                        -0.35
                    }
                }
                Action::Eat => {
                    if let Some(food) = p.provisions.pop() {
                        let gain = p.body.hunger.min(food as f32 / 64.);
                        p.body.hunger -= gain;
                        gain
                    } else {
                        -0.22
                    }
                }
                _ => -0.2,
            };
            p.body.spend(cost, &p.genome);
            p.next_tick = self.tick + duration;
            p.action = a;
            d.success = reward >= 0.;
            d.reward = reward - cost;
            p.memory.experience(&d, p.position, &p.genome, &self.config);
            rt.trace.actions.push(Activity {
                actor: p.id,
                from,
                to: p.position,
                action: a,
                success: d.success,
                amount,
            });
            if p.decisions.len() >= 5 {
                p.decisions.pop_front();
            }
            p.decisions.push_back(d);
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn repeatable_and_timing_read_only() {
        let c = Config {
            size: 64,
            population: 32,
            ..Config::default()
        };
        let mut a = World::new(c.clone()).unwrap();
        let mut b = World::new(c).unwrap();
        let mut ra = Runtime::default();
        let mut rb = Runtime {
            measure: true,
            ..Runtime::default()
        };
        for _ in 0..96 {
            a.step(&mut ra);
            b.step(&mut rb);
        }
        assert_eq!(a.digest(), b.digest());
        assert!(rb.timing.decisions > 0);
        assert!(
            a.people
                .iter()
                .any(|p| p.position != p.origin && !p.decisions.is_empty())
        );
    }
    #[test]
    fn extinction_without_rescue_and_environment_keeps_running() {
        let c = Config {
            size: 64,
            population: 8,
            resources: 0.,
            ..Config::default()
        };
        let mut w = World::new(c).unwrap();
        let mut r = Runtime::default();
        for _ in 0..180 {
            w.step(&mut r);
        }
        assert!(w.people.is_empty());
        assert_eq!(w.deaths.values().sum::<u64>(), 8);
        let t = w.extinct_at;
        w.step(&mut r);
        assert_eq!(w.extinct_at, t);
        assert_eq!(w.tick, 181);
    }
}
