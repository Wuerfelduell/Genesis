//! Identifiable physical objects, independently of any interpretation of their value.
use crate::person::Person;
use serde::{Deserialize, Serialize};
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord)]
pub enum Material {
    Plant,
    Wood,
    Stone,
    Composite,
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub struct Stamp {
    pub id: u64,
    pub kind: Material,
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq)]
pub struct Item {
    pub stamp: Stamp,
    pub mass: f32,
    pub hardness: f32,
    pub length: f32,
    pub width: f32,
    pub sharpness: f32,
    pub stability: f32,
    pub flammability: f32,
    pub conductivity: f32,
    pub durability: f32,
    pub nutrition: f32,
    pub capacity: f32,
    pub heat: f32,
}
impl Item {
    pub fn raw(next: &mut u64, kind: Material, units: u8) -> Self {
        let id = *next;
        *next += 1;
        let (
            mass,
            hardness,
            length,
            width,
            sharpness,
            stability,
            flammability,
            conductivity,
            durability,
            nutrition,
            capacity,
        ) = match kind {
            Material::Plant => (
                0.32,
                0.07,
                0.18,
                0.1,
                0.,
                0.06,
                0.35,
                0.15,
                0.12,
                units as f32 / 64.,
                0.,
            ),
            Material::Wood => (
                0.84, 0.48, 0.93, 0.08, 0.04, 0.68, 0.88, 0.17, 0.67, 0., 0.65,
            ),
            Material::Stone => (1.44, 0.89, 0.28, 0.15, 0.22, 0.89, 0., 0.62, 0.91, 0., 0.26),
            Material::Composite => unreachable!("no composite occurs in the field"),
        };
        let ratio = units as f32 / 32.;
        Self {
            stamp: Stamp { id, kind },
            mass: mass * ratio,
            hardness,
            length: length * ratio.sqrt(),
            width,
            sharpness,
            stability,
            flammability,
            conductivity,
            durability,
            nutrition,
            capacity,
            heat: 18.,
        }
    }
}
impl Person {
    pub fn food(&self) -> usize {
        self.inventory.iter().filter(|i| i.nutrition > 0.).count()
    }
    pub fn food_index(&self) -> Option<usize> {
        self.inventory.iter().position(|i| i.nutrition > 0.)
    }
    pub fn load(&self) -> f32 {
        self.inventory.iter().map(|i| i.mass).sum()
    }
    pub fn limit(&self) -> f32 {
        2.4 + 5.4 * self.genome.strength
    }
    pub fn can_carry(&self, i: &Item) -> bool {
        self.inventory.len() < 10 && self.load() + i.mass <= self.limit()
    }
    pub fn visibility(&self) -> Option<Material> {
        self.inventory.last().map(|i| i.stamp.kind)
    }
    pub fn valuation(&self, m: Material) -> f32 {
        let own = self.inventory.iter().filter(|i| i.stamp.kind == m).count() as f32;
        let intrinsic = match m {
            Material::Plant => 0.20 + 1.15 * self.body.hunger,
            Material::Wood => {
                0.08 + self.genome.curiosity * 0.24 + (36. - self.body.temperature).max(0.) * 0.18
            }
            Material::Stone => 0.13 + 0.28 * self.genome.curiosity,
            Material::Composite => 0.12 + 0.4 * self.genome.curiosity,
        };
        intrinsic / (1. + own * 0.78)
    }
}

use crate::{
    config::Config,
    decision::{Choice, Goal},
    facts::{Fact, Trace},
    person::{Action, Id},
    sense::View,
    terrain::{Cell, Terrain},
};
use std::collections::BTreeMap;

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
pub struct Site {
    pub loose: Vec<Item>,
    pub pile: Option<Item>,
    pub last_builder: Option<Id>,
}
impl Site {
    pub fn shelter(&self) -> f32 {
        self.pile.map_or(0., |i| {
            (i.stability * i.capacity * (1. - 0.5 * i.conductivity) * 0.25).clamp(0., 0.74)
        })
    }
}
pub type Ground = BTreeMap<Cell, Site>;

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
pub struct ToolMemory {
    pub weights: [f32; 4],
    pub samples: u32,
}
impl ToolMemory {
    fn features(tool: &Item) -> [f32; 4] {
        [
            tool.hardness,
            tool.length.min(1.),
            tool.sharpness,
            tool.stability,
        ]
    }
    pub fn predict(&self, item: &Item) -> f32 {
        Self::features(item)
            .iter()
            .zip(self.weights)
            .map(|(x, w)| x * w)
            .sum::<f32>()
            .clamp(-1., 1.)
    }
    fn update(&mut self, tool: &Item, observed: f32, rate: f32) {
        if rate <= 0. {
            return;
        }
        let error = observed - self.predict(tool);
        for (w, x) in self.weights.iter_mut().zip(Self::features(tool)) {
            *w = (*w + 0.12 * rate * error * x).clamp(-1., 1.);
        }
        self.samples = self.samples.saturating_add(1);
    }
}
impl Item {
    /// Mass-weighted materials. Joining and stacking are mechanically distinct.
    pub fn combine(self, b: Self, id: u64, stack: bool, skill: f32) -> Self {
        let mass = self.mass + b.mass;
        let f = self.mass / mass;
        let avg = |x: f32, y: f32| f * x + (1. - f) * y;
        let coupling =
            (0.49 + 0.29 * skill + 0.18 * (1. - (self.hardness - b.hardness).abs())).clamp(0., 1.);
        let width = if stack {
            self.width + b.width * 0.85
        } else {
            self.width.max(b.width)
        };
        let length = if stack {
            self.length.max(b.length)
        } else {
            self.length + b.length * 0.75
        };
        Self {
            stamp: Stamp {
                id,
                kind: Material::Composite,
            },
            mass,
            hardness: avg(self.hardness, b.hardness),
            length,
            width,
            sharpness: self.sharpness.max(b.sharpness) * coupling,
            stability: if stack {
                (avg(self.stability, b.stability) + width * 0.08).min(1.)
            } else {
                avg(self.stability, b.stability) * coupling
            },
            flammability: avg(self.flammability, b.flammability),
            conductivity: avg(self.conductivity, b.conductivity),
            durability: avg(self.durability, b.durability) * coupling,
            nutrition: 0.,
            capacity: (self.capacity + b.capacity) * if stack { 0.94 } else { coupling },
            heat: avg(self.heat, b.heat),
        }
    }
    pub fn halve(&mut self, id: u64) -> Self {
        self.mass *= 0.5;
        self.length *= 0.5;
        self.capacity *= 0.5;
        self.nutrition *= 0.5;
        self.sharpness = (self.sharpness + 0.12 * self.hardness).min(1.);
        let mut b = *self;
        b.stamp.id = id;
        b
    }
    pub fn efficiency(&self) -> f32 {
        (self.hardness * self.sharpness * 0.8 + self.length.min(2.) * self.stability * 0.5)
            * self.durability.sqrt()
            - 0.05 * self.mass
    }
}
pub fn options(p: &Person, v: &View, out: &mut Vec<Choice>) {
    let cell = v.fields[0];
    let g = p.genome;
    let interest = 0.09 + 0.32 * g.curiosity + 0.05 * g.risk;
    let mut add = |a, need, cost| out.push(Choice::new(a, Goal::Experiment, need, cost));
    let burden = p.load() / p.limit();
    if v.loose.is_some() || cell.wood >= 8 || cell.stone >= 8 {
        add(
            Action::Gather,
            interest + if v.loose.is_some() { 0.06 } else { 0. },
            0.03 + burden * 0.26,
        );
    }
    if !p.inventory.is_empty() {
        add(Action::Drop, burden * 0.52, 0.12 * g.loss);
    }
    let mut tools = p.inventory.iter().filter(|i| i.nutrition == 0.);
    if let Some(t) = tools.next() {
        if t.mass > 0.20 && p.inventory.len() < 10 {
            add(Action::Split, interest, 0.07);
        }
        if tools.next().is_some() {
            add(Action::Join, interest + 0.09 * g.patience, 0.075);
            add(Action::Work, interest + 0.03, 0.09);
            if p.inventory
                .iter()
                .any(|i| i.flammability >= 0.5 && i.nutrition == 0.)
            {
                add(
                    Action::Heat,
                    interest + (36.7 - p.body.temperature).max(0.) * 0.15,
                    0.10,
                );
            }
        }
        add(Action::Shape, interest, 0.09);
        add(
            Action::Stack,
            interest + 0.09 * (36.5 - p.body.temperature).max(0.),
            0.07 + v.shelter * 0.15,
        );
        if cell.food >= 8 && p.food() < 4 {
            let expected = p
                .inventory
                .iter()
                .filter(|i| i.nutrition == 0.)
                .map(|i| p.tools.predict(i))
                .fold(-1., f32::max);
            add(
                Action::Use,
                0.17 + 1.35 * p.body.hunger + 0.15 * expected + g.curiosity * 0.12,
                0.08,
            );
        }
    }
}
pub fn handles(a: Action) -> bool {
    matches!(
        a,
        Action::Gather
            | Action::Drop
            | Action::Join
            | Action::Stack
            | Action::Split
            | Action::Shape
            | Action::Work
            | Action::Heat
            | Action::Use
    )
}
pub struct Workshop<'a> {
    pub map: &'a mut Terrain,
    pub ground: &'a mut Ground,
    pub next: &'a mut u64,
    pub config: &'a Config,
    pub tick: u64,
    pub trace: &'a mut Trace,
}
impl Workshop<'_> {
    fn id(&mut self) -> u64 {
        let id = *self.next;
        *self.next += 1;
        id
    }
    pub fn act(&mut self, p: &mut Person, a: Action) -> Option<(f32, u8)> {
        let pos = p.position;
        let mut units = 0;
        let mut other = None;
        let proficiency = p.memory.skill(a).map_or(0., |s| s.level);
        let mut indices = p
            .inventory
            .iter()
            .enumerate()
            .filter(|(_, i)| i.nutrition == 0.)
            .map(|(i, _)| i);
        let one = indices.next();
        let two = indices.next();
        drop(indices);
        let (item, reward) = match a {
            Action::Gather => {
                if let Some(site) = self.ground.get_mut(&pos)
                    && let Some(&v) = site.loose.last()
                    && p.can_carry(&v)
                {
                    site.loose.pop();
                    p.inventory.push(v);
                    if site.pile.is_none() && site.loose.is_empty() {
                        self.ground.remove(&pos);
                    }
                    (v, 0.07)
                } else {
                    let t = &mut self.map.tiles[pos];
                    let (kind, store) = if t.wood >= 8 && (t.stone < 8 || p.rng.chance(0.5)) {
                        (Material::Wood, &mut t.wood)
                    } else {
                        (Material::Stone, &mut t.stone)
                    };
                    if *store < 8 {
                        return None;
                    }
                    units = (*store).min(32);
                    let v = Item::raw(self.next, kind, units);
                    if !p.can_carry(&v) {
                        return None;
                    }
                    *store -= units;
                    t.wear = t.wear.saturating_add(units / 4);
                    p.inventory.push(v);
                    (v, 0.13)
                }
            }
            Action::Drop => {
                let v = p.inventory.pop()?;
                self.ground.entry(pos).or_default().loose.push(v);
                (v, (v.mass / p.limit()).min(0.25))
            }
            Action::Split => {
                let i = one?;
                if p.inventory.len() >= 10 || p.inventory[i].mass <= 0.2 {
                    return None;
                }
                let b = p.inventory[i].halve(self.id());
                p.inventory.push(b);
                (b, 0.04)
            }
            Action::Join => {
                let (i, j) = (one?, two?);
                let b = p.inventory.remove(j);
                let result = p.inventory[i].combine(b, self.id(), false, proficiency);
                p.inventory[i] = result;
                (result, result.efficiency().clamp(-0.2, 0.4))
            }
            Action::Stack => {
                let value = p.inventory.remove(one?);
                let site = self.ground.entry(pos).or_default();
                let before = site.shelter();
                let combined = if let Some(prev) = site.pile {
                    other = site.last_builder.filter(|&id| id != p.id);
                    let result = prev.combine(value, *self.next, true, proficiency);
                    *self.next += 1;
                    result
                } else {
                    value
                };
                site.pile = Some(combined);
                site.last_builder = Some(p.id);
                (combined, site.shelter() - before)
            }
            Action::Heat => {
                let i = p
                    .inventory
                    .iter()
                    .position(|v| v.flammability >= 0.5 && v.nutrition == 0.)?;
                let j = if one? == i { two? } else { one? };
                let fuel = p.inventory[i];
                let target = &mut p.inventory[j];
                let heat = (fuel.flammability * fuel.mass * 65. / target.mass.max(0.1)).min(90.);
                target.heat = (target.heat + heat).min(160.);
                target.durability = (target.durability - 0.045 * target.flammability).max(0.);
                let result = *target;
                p.inventory.remove(i);
                p.body.temperature += (heat * 0.009).min(0.6);
                (result, heat / 300.)
            }
            Action::Shape | Action::Work => {
                let i = one?;
                let force = if a == Action::Work {
                    let tool = &mut p.inventory[two?];
                    tool.durability = (tool.durability - 0.03).max(0.);
                    tool.hardness * (0.6 + tool.durability)
                } else {
                    p.genome.strength * 0.58
                };
                let target = &mut p.inventory[i];
                let before = target.efficiency();
                let soft = (target.heat - 25.).max(0.) / 165.;
                let effect = (force + soft + proficiency * 0.3 - target.hardness * 0.32).max(0.);
                target.sharpness = (target.sharpness + 0.14 * effect).min(1.);
                target.width = (target.width * (1. - 0.04 * effect)).max(0.016);
                target.durability = (target.durability - 0.028 * force).max(0.);
                (*target, target.efficiency() - before)
            }
            Action::Use => {
                let i = p
                    .inventory
                    .iter()
                    .enumerate()
                    .filter(|(_, i)| i.nutrition == 0.)
                    .max_by(|a, b| p.tools.predict(a.1).total_cmp(&p.tools.predict(b.1)))?
                    .0;
                let tool = p.inventory[i];
                let t = &mut self.map.tiles[pos];
                if t.food < 8 || tool.durability <= 0. {
                    return None;
                }
                let predicted =
                    (25. + tool.efficiency() * 28. + proficiency * 8.).clamp(8., 64.) as u8;
                units = predicted.min(t.food);
                let v = Item::raw(self.next, Material::Plant, units);
                if !p.can_carry(&v) {
                    return None;
                }
                t.harvest(units);
                p.inventory.push(v);
                p.inventory[i].durability = (tool.durability - 0.05).max(0.);
                if p.inventory[i].durability == 0. {
                    p.inventory.remove(i);
                }
                if p.genome.memory * self.config.memory > 0. {
                    p.tools.update(
                        &tool,
                        (units as f32 - 32.) / 32.,
                        p.genome.learning * self.config.learning,
                    );
                }
                (tool, units as f32 / 64.)
            }
            _ => return None,
        };
        self.trace.record(
            self.tick,
            pos,
            p.id,
            other,
            Fact::MaterialChange {
                action: a,
                item: item.stamp,
                effect: reward,
                units,
            },
        );
        Some((reward, units))
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn no_mass_or_calorie_creation() {
        let mut id = 1;
        let mut f = Item::raw(&mut id, Material::Plant, 32);
        let half = f.halve(8);
        assert_eq!(f.nutrition + half.nutrition, 0.5);
        assert_ne!(half.stamp, f.stamp);
        let wood = Item::raw(&mut id, Material::Wood, 32);
        let rock = Item::raw(&mut id, Material::Stone, 32);
        let combined = wood.combine(rock, 4, false, 0.5);
        assert_eq!(combined.mass, wood.mass + rock.mass);
        assert!(combined.hardness > wood.hardness && combined.hardness < rock.hardness);
        assert_ne!(combined, rock.combine(wood, 4, true, 0.5));
    }
    #[test]
    fn stack_changes_exposure_and_tool_changes_food() {
        let c = Config {
            size: 32,
            ..Config::default()
        };
        let mut map = Terrain::generate(&c);
        let mut p = Person::founder(1, 528, &c);
        map.tiles[528].food = 150;
        let mut next = 1;
        let mut trace = Trace::default();
        let mut ground = Ground::new();
        for kind in [Material::Wood, Material::Wood, Material::Stone] {
            p.inventory.push(Item::raw(&mut next, kind, 32));
        }
        let mut w = Workshop {
            map: &mut map,
            ground: &mut ground,
            next: &mut next,
            config: &c,
            tick: 1,
            trace: &mut trace,
        };
        w.act(&mut p, Action::Stack).unwrap();
        assert!(w.ground[&528].shelter() > 0.);
        w.act(&mut p, Action::Heat).unwrap();
        assert!(p.inventory[0].heat > 20.);
        let (_, v) = w.act(&mut p, Action::Use).unwrap();
        assert_eq!(w.map.tiles[528].food, 150 - v);
        assert_eq!(p.food(), 1);
        assert_eq!(p.tools.samples, 1);
    }
}
