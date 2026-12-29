use crate::{
    config::{Calendar, Config},
    rng::{Rng, mix},
    terrain::{Cell, Terrain, offset},
};
use serde::{Deserialize, Serialize};
pub type Id = u64;
pub fn name(id: Id, seed: u64) -> String {
    const FIRST: [&str; 24] = [
        "Li", "Al", "Ne", "Sor", "Ma", "Te", "Kar", "Se", "No", "Fi", "El", "Ri", "Ar", "An", "Di",
        "Vi", "Tor", "Yl", "Sa", "Ro", "Ke", "Lu", "Fe", "Ari",
    ];
    const LAST: [&str; 24] = [
        "ra", "an", "sa", "en", "io", "ja", "ven", "vin", "lin", "ea", "el", "ris", "im", "lo",
        "lia", "da", "rian", "na", "va", "ti", "no", "ne", "in", "ya",
    ];
    let mut r = Rng(mix(seed ^ id ^ 0x3534));
    format!(
        "{}{}",
        FIRST[r.index(FIRST.len())],
        LAST[r.index(LAST.len())]
    )
}

macro_rules! genome{
    ($($field:ident),*)=>{
        #[derive(Clone,Copy,Debug,Serialize,Deserialize,PartialEq)]
        pub struct Genome{$(pub $field:f32),*}
        impl Genome {
            pub fn founder(c:&Config,r:&mut Rng)->Self{
                Self{ $($field:draw(c,r,stringify!($field))),* }
            }
            pub fn inherit(self,other:Self,c:&Config,r:&mut Rng)->Self{
                let base=Self::founder(c,r);
                let mut blend=|a:f32,b:f32,background:f32,key:&str|{
                    let [lo,hi]=c.ranges[key];
                    let mix=(a+b)*0.5*c.inheritance+background*(1.-c.inheritance);
                    (mix+(hi-lo)*r.range(-c.mutation,c.mutation)).clamp(lo,hi)
                };
                Self{$($field:blend(self.$field,other.$field,base.$field,stringify!($field))),*}
            }
        }
    };
}
genome!(
    speed,
    strength,
    endurance,
    lifespan,
    curiosity,
    patience,
    risk,
    impulse,
    learning,
    memory,
    empathy,
    aggression,
    autonomy,
    trust,
    uncertainty,
    loss
);
fn draw(c: &Config, r: &mut Rng, key: &str) -> f32 {
    let [a, b] = c.ranges[key];
    r.range(a, b)
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord)]
pub enum Cause {
    Neglect,
    Thirst,
    Hunger,
    Cold,
    Heat,
    Injury,
    Exhaustion,
    Age,
    Frailty,
    /// External research protocol only, never produced by metabolism.
    ExperimentalLoss,
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq)]
pub struct Body {
    pub age_hours: u64,
    pub health: f32,
    pub energy: f32,
    pub hunger: f32,
    pub thirst: f32,
    pub temperature: f32,
    pub injury: f32,
}
impl Body {
    pub fn age(&self, c: &Config) -> f32 {
        self.age_hours as f32 / c.year() as f32
    }
    pub fn founder(c: &Config, r: &mut Rng) -> Self {
        Self {
            age_hours: (draw(c, r, "age") * c.year() as f32).round() as u64,
            health: draw(c, r, "health"),
            energy: draw(c, r, "energy"),
            hunger: draw(c, r, "hunger"),
            thirst: draw(c, r, "thirst"),
            temperature: draw(c, r, "temperature"),
            injury: draw(c, r, "injury"),
        }
    }
    pub fn newborn() -> Self {
        Self {
            age_hours: 0,
            health: 0.91,
            energy: 0.85,
            hunger: 0.16,
            thirst: 0.16,
            temperature: 37.,
            injury: 0.,
        }
    }
    pub fn spend(&mut self, cost: f32, g: &Genome) {
        self.energy = (self.energy - cost * (1.16 - 0.42 * g.endurance)).max(0.);
        self.hunger = (self.hunger + cost * 0.15).min(1.6);
        self.thirst = (self.thirst + cost * 0.19).min(1.6);
    }
    pub fn advance(&mut self, g: &Genome, ambient: f32, c: &Config) -> Option<Cause> {
        if self.health <= 0. {
            return Some(if self.injury > 0. {
                Cause::Injury
            } else {
                Cause::Frailty
            });
        }
        self.age_hours += 1;
        let years = self.age(c);
        if years >= g.lifespan {
            return Some(Cause::Age);
        }
        let young = if years < 4. { 0.72 } else { 1. };
        self.hunger = (self.hunger + young * 0.022 + (9. - ambient).max(0.) * 0.00028).min(1.6);
        self.thirst = (self.thirst + young * 0.039 + (ambient - 21.).max(0.) * 0.0015).min(1.6);
        self.energy = (self.energy - 0.017).max(0.);
        let target = 37. - (9. - ambient).max(0.) * 0.084 + (ambient - 27.).max(0.) * 0.128;
        self.temperature += 0.19 * (target - self.temperature);
        let harms = [
            (Cause::Thirst, (self.thirst - 0.92).max(0.) * 0.125),
            (Cause::Hunger, (self.hunger - 0.96).max(0.) * 0.072),
            (Cause::Cold, (34.7 - self.temperature).max(0.) * 0.017),
            (Cause::Heat, (self.temperature - 39.4).max(0.) * 0.022),
            (Cause::Injury, self.injury * 0.031),
            (Cause::Exhaustion, (0.04 - self.energy).max(0.) * 0.16),
        ];
        let damage: f32 = harms.iter().map(|(_, x)| x).sum();
        let recovered = self.hunger < 0.7 && self.thirst < 0.66 && self.energy > 0.24;
        self.injury = (self.injury - if recovered { 0.009 } else { 0.002 }).max(0.);
        self.health = (self.health - damage + if recovered { 0.009 } else { 0. }).clamp(0., 1.);
        if self.health <= 0. {
            harms
                .into_iter()
                .max_by(|a, b| a.1.total_cmp(&b.1))
                .map(|h| h.0)
        } else {
            None
        }
    }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord, Default)]
pub enum Action {
    #[default]
    Observe,
    Explore,
    Approach,
    Follow,
    Avoid,
    TravelWater,
    TravelFood,
    Drink,
    Harvest,
    Eat,
    Rest,
    Gather,
    Drop,
    Split,
    Join,
    Stack,
    Heat,
    Shape,
    Work,
    Use,
    Ask,
    Help,
    Share,
    Give,
    Take,
    Offer,
    Exchange,
    Refuse,
    Warn,
    Threaten,
    Defend,
    Attack,
    Inform,
    Cooperate,
    Care,
    Reproduce,
}
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Person {
    pub id: Id,
    pub name: String,
    pub position: Cell,
    pub origin: Cell,
    pub previous: Cell,
    pub heading: usize,
    pub memory: crate::memory::Memory,
    pub inventory: Vec<crate::material::Item>,
    pub social: crate::social::Social,
    pub tools: crate::material::ToolMemory,
    pub decisions: std::collections::VecDeque<crate::decision::Decision>,
    pub genome: Genome,
    pub body: Body,
    pub rng: Rng,
    pub action: Action,
    pub next_tick: u64,
    pub parents: [Option<Id>; 2],
    pub generation: u32,
    pub gestation: Option<crate::generations::Gestation>,
    pub last_care: u64,
    pub recovery: u64,
}
impl Person {
    pub fn founder(id: Id, position: Cell, c: &Config) -> Self {
        let mut rng = Rng(mix(c.seed ^ id.wrapping_mul(0x81941519)));
        Self {
            id,
            name: name(id, c.seed),
            position,
            origin: position,
            previous: position,
            heading: rng.index(8),
            memory: Default::default(),
            inventory: Vec::new(),
            social: Default::default(),
            tools: Default::default(),
            decisions: Default::default(),
            genome: Genome::founder(c, &mut rng),
            body: Body::founder(c, &mut rng),
            rng,
            action: Action::Observe,
            next_tick: 1,
            parents: [None, None],
            generation: 0,
            gestation: None,
            last_care: 0,
            recovery: 0,
        }
    }
    pub fn metabolism(
        &mut self,
        map: &Terrain,
        cal: &Calendar,
        c: &Config,
        shelter: f32,
    ) -> Option<Cause> {
        let air = map.tiles[self.position].temperature(cal, c);
        let mut ambient = air + (20. - air) * shelter;
        for i in &mut self.inventory {
            let flux = (i.heat - air) * (0.08 + 0.21 * i.conductivity);
            i.heat -= flux;
            ambient += flux.max(0.) * 0.17;
        }
        if (cal.tick + self.id).is_multiple_of(24) {
            for w in &mut self.tools.weights {
                *w *= 1. - 0.02 / (0.20 + self.genome.memory * c.memory);
            }
        }
        self.body.advance(&self.genome, ambient, c)
    }
}
pub fn founders(c: &Config, map: &Terrain) -> Vec<Person> {
    let water: Vec<_> = map
        .tiles
        .iter()
        .enumerate()
        .filter(|(_, t)| t.fresh())
        .map(|(i, _)| i)
        .collect();
    let land: Vec<_> = map
        .tiles
        .iter()
        .enumerate()
        .filter(|(_, t)| t.walkable())
        .map(|(i, _)| i)
        .collect();
    let mut r = Rng(mix(c.seed ^ 0x982ea2));
    (1..=c.population as Id)
        .map(|id| {
            let mut p = land[r.index(land.len())];
            if r.chance(c.shore_bias) && !water.is_empty() {
                let shore = water[r.index(water.len())];
                for _ in 0..20 {
                    if let Some(q) =
                        offset(shore, map.n, r.index(17) as i32 - 8, r.index(17) as i32 - 8)
                        && map.tiles[q].walkable()
                    {
                        p = q;
                        break;
                    }
                }
            }
            Person::founder(id, p, c)
        })
        .collect()
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn unattended_can_die() {
        let c = Config::default();
        let mut p = Person::founder(1, 1, &c);
        let cause = (1..100).find_map(|_| p.body.advance(&p.genome, 18., &c));
        assert_eq!(cause, Some(Cause::Thirst));
    }
    #[test]
    fn founder_ranges_controlled() {
        let mut c = Config {
            size: 64,
            ..Config::default()
        };
        c.ranges.insert("risk".into(), [0.4, 0.4]);
        let m = Terrain::generate(&c);
        let v = founders(&c, &m);
        assert_eq!(v.len(), 100);
        assert!(
            v.iter()
                .all(|p| m.tiles[p.position].walkable() && p.genome.risk == 0.4)
        );
        assert_ne!(v[0].genome.strength, v[1].genome.strength);
    }
}
