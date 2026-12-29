use crate::{
    config::Config,
    decision::{Choice, Goal},
    person::{Action, Body, Cause, Genome, Id, Person},
    sense::View,
    terrain::distance,
};
use serde::{Deserialize, Serialize};
#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
pub struct Gestation {
    pub due: u64,
    pub parent: Id,
    pub genome: Genome,
    pub generation: u32,
}
impl Person {
    pub fn ready(&self, tick: u64, c: &Config) -> bool {
        (16.0..46.0).contains(&self.body.age(c))
            && self.body.health > 0.62
            && self.body.energy > 0.35
            && self.body.hunger < 0.6
            && self.body.thirst < 0.65
            && self.gestation.is_none()
            && tick >= self.recovery
    }
    pub fn conceive(&mut self, partner: &mut Self, tick: u64, c: &Config) -> bool {
        if !self.ready(tick, c) || !partner.ready(tick, c) || self.id == partner.id {
            return false;
        }
        let consent = (0.12
            + 0.24 * partner.genome.trust
            + 0.13 * partner.genome.risk
            + 0.31 * partner.social.trust(self.id)
            - 0.25 * partner.body.thirst)
            .clamp(0., 0.87);
        if !partner.rng.chance(consent) {
            return false;
        }
        let genome = self.genome.inherit(partner.genome, c, &mut self.rng);
        let due = tick + 3 * c.year() / 4;
        self.gestation = Some(Gestation {
            due,
            parent: partner.id,
            genome,
            generation: 1 + self.generation.max(partner.generation),
        });
        self.recovery = due + c.year() / 2;
        partner.recovery = tick + c.year() / 4;
        partner.body.spend(0.08, &partner.genome);
        partner.next_tick = partner.next_tick.max(tick + 2);
        true
    }
    pub fn deliver(&mut self, id: Id, tick: u64, c: &Config) -> Option<Self> {
        let pregnancy = self.gestation.filter(|v| tick >= v.due)?;
        self.gestation = None;
        self.body.spend(0.28, &self.genome);
        self.body.injury = (self.body.injury + 0.09).min(1.);
        let mut baby = Self::founder(id, self.position, c);
        baby.genome = pregnancy.genome;
        baby.body = Body::newborn();
        baby.parents = [Some(self.id), Some(pregnancy.parent)];
        baby.generation = pregnancy.generation;
        baby.last_care = tick;
        baby.next_tick = tick + 1;
        Some(baby)
    }
    pub fn dependent_cost(&mut self, tick: u64, c: &Config) -> Option<Cause> {
        if self.gestation.is_some() {
            self.body.spend(0.007, &self.genome);
        }
        if self.body.age(c) < 2. && tick.saturating_sub(self.last_care) > 36 {
            self.body.health = (self.body.health - 0.034).max(0.);
            if self.body.health <= 0. {
                return Some(Cause::Neglect);
            }
        }
        None
    }
    pub fn care(&mut self, child: &mut Self, tick: u64, c: &Config) -> Option<f32> {
        if child.body.age(c) >= 5. || self.body.age(c) < 12. || self.body.energy < 0.08 {
            return None;
        }
        let hunger = child.body.hunger.min(0.48);
        let drink = child.body.thirst.min(0.61);
        if let Some(i) = self.food_index().filter(|_| hunger > 0.18) {
            let offered = self.inventory[i].nutrition.min(hunger);
            self.inventory[i].nutrition -= offered;
            if self.inventory[i].nutrition < 0.01 {
                self.inventory.remove(i);
            }
            self.body.hunger += (hunger - offered) * 0.54;
        } else {
            self.body.hunger += hunger * 0.54;
        }
        self.body.thirst += drink * 0.48;
        self.body.spend(0.043, &self.genome);
        child.body.hunger -= hunger;
        child.body.thirst -= drink;
        child.body.temperature += (37. - child.body.temperature) * 0.18;
        child.last_care = tick;
        Some(drink + hunger)
    }
}
pub fn options(p: &Person, v: &View, tick: u64, c: &Config, out: &mut Vec<Choice>) {
    let age = p.body.age(c);
    if age < 2. {
        out.retain(|o| {
            matches!(
                o.action,
                Action::Eat
                    | Action::Rest
                    | Action::Observe
                    | Action::Ask
                    | Action::Drink
                    | Action::Avoid
            )
        });
    } else if age < 12. {
        out.retain(|o| {
            !matches!(
                o.action,
                Action::Heat | Action::Attack | Action::Threaten | Action::Take
            )
        });
    }
    for s in &v.people {
        let d = distance(s.position, p.position, c.size);
        let trust = p.social.trust(s.id);
        if age < 5. && s.adult && d > 1 {
            out.push(
                Choice::new(
                    Action::Follow,
                    Goal::Support,
                    0.54 + 0.29 * trust + 0.18 * p.body.thirst,
                    0.02,
                )
                .person(s.id)
                .to(s.position),
            );
        }
        if age >= 12. && s.child {
            let time = p
                .social
                .relation(s.id)
                .is_none_or(|r| tick.saturating_sub(r.last) >= 8);
            if time || s.distress {
                let need = 0.16
                    + p.genome.empathy * 0.49
                    + trust * 0.18
                    + if s.distress { 0.52 } else { 0. };
                out.push(
                    Choice::new(
                        if d <= 1 {
                            Action::Care
                        } else {
                            Action::Approach
                        },
                        Goal::Support,
                        need,
                        0.06 + 0.14 * p.body.hunger,
                    )
                    .person(s.id)
                    .to(s.position),
                );
            }
        }
        if s.adult && d <= 1 && p.ready(tick, c) {
            let drive = 0.14
                + 0.12 * p.genome.risk
                + 0.14 * p.genome.trust
                + 0.22 * trust
                + 0.1 * p.body.energy;
            out.push(
                Choice::new(
                    Action::Reproduce,
                    Goal::Offspring,
                    drive,
                    0.10 + 0.14 * p.genome.loss,
                )
                .person(s.id),
            );
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn no_memory_inheritance_and_no_early_birth() {
        let c = Config {
            inheritance: 1.,
            mutation: 0.,
            ..Config::default()
        };
        let mut a = Person::founder(1, 151, &c);
        let mut b = Person::founder(2, 151, &c);
        a.memory.witness(Action::Heat, 2, 1, 1.);
        assert!((1..100).any(|tick| a.conceive(&mut b, tick, &c)));
        let due = a.gestation.unwrap().due;
        assert!(a.deliver(3, due - 1, &c).is_none());
        let baby = a.deliver(3, due, &c).unwrap();
        assert_eq!(baby.genome.memory, (a.genome.memory + b.genome.memory) / 2.);
        assert!(baby.memory.skills.is_empty() && baby.social.relations.is_empty());
        assert_eq!(baby.parents, [Some(1), Some(2)]);
        assert_eq!(baby.generation, 1);
        assert!(a.deliver(4, due + 1, &c).is_none());
    }
    #[test]
    fn care_has_a_cost_and_no_automatic_provider() {
        let c = Config::default();
        let mut adult = Person::founder(1, 8, &c);
        let mut infant = Person::founder(2, 8, &c);
        infant.body = Body::newborn();
        let initial = adult.body.thirst;
        assert!(adult.care(&mut infant, 6, &c).is_some());
        assert_eq!(infant.body.thirst, 0.);
        assert!(adult.body.thirst > initial);
        assert_eq!(
            (7..150).find_map(|t| infant.dependent_cost(t, &c)),
            Some(Cause::Neglect)
        );
    }
}
