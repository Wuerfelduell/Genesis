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
