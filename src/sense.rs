//! One-way observation boundary. Neither candidate generation nor scoring gets the terrain.
use crate::{
    config::{Calendar, Config},
    person::{Action, Id, Person},
    rng::Rng,
    terrain::{Cell, Terrain, adjacent, distance, offset, xy},
};
use serde::Serialize;

const BLOCK: usize = 8;
#[derive(Clone, Copy, Debug, Serialize)]
pub struct Signal {
    pub id: Id,
    pub position: Cell,
    pub action: Action,
    pub hurt: bool,
    pub held: Option<crate::material::Material>,
    pub demonstrated: Option<u64>,
    pub tired: bool,
    pub child: bool,
    pub adult: bool,
    pub distress: bool,
}
impl Signal {
    pub fn from(p: &Person, c: &Config) -> Self {
        let age = p.body.age(c);
        Self {
            id: p.id,
            position: p.position,
            action: p.action,
            held: p.visibility(),
            demonstrated: p.decisions.back().filter(|d| d.success).map(|d| d.tick),
            hurt: p.body.injury > 0.1 || p.body.health < 0.58,
            tired: p.body.energy < 0.23,
            child: age < 5.,
            adult: age >= 16.,
            distress: p.body.hunger > 0.72 || p.body.thirst > 0.75 || p.body.health < 0.4,
        }
    }
}
#[derive(Default)]
pub struct Spatial {
    bins: Vec<Vec<Signal>>,
    across: usize,
    occupied: Vec<usize>,
}
impl Spatial {
    pub fn rebuild(&mut self, people: &[Person], c: &Config) {
        for i in self.occupied.drain(..) {
            self.bins[i].clear();
        }
        self.across = c.size.div_ceil(BLOCK);
        self.bins.resize_with(self.across * self.across, Vec::new);
        for p in people {
            if p.body.health <= 0. {
                continue;
            }
            let i = (p.position % c.size) / BLOCK + (p.position / c.size / BLOCK) * self.across;
            if self.bins[i].is_empty() {
                self.occupied.push(i);
            }
            self.bins[i].push(Signal::from(p, c));
        }
    }
    fn near(&self, pos: Cell, n: usize, r: usize, mut f: impl FnMut(Signal)) {
        let (x, y) = (pos % n, pos / n);
        for j in (y.saturating_sub(r) / BLOCK)..=((y + r) / BLOCK).min(self.across - 1) {
            for i in (x.saturating_sub(r) / BLOCK)..=((x + r) / BLOCK).min(self.across - 1) {
                for &s in &self.bins[j * self.across + i] {
                    f(s);
                }
            }
        }
    }
}
#[derive(Clone, Copy, Debug, Serialize)]
pub struct Seen {
    pub cell: Cell,
    pub passable: bool,
    pub water: bool,
    pub food: u8,
    pub wood: u8,
    pub stone: u8,
    pub temperature: f32,
}
#[derive(Default, Serialize, Debug)]
pub struct View {
    pub fields: Vec<Seen>,
    pub people: Vec<Signal>,
    pub sounds: Vec<(Cell, Action)>,
    pub radius: u16,
    pub loose: Option<crate::material::Material>,
    pub shelter: f32,
}
pub fn visible(a: Cell, b: Cell, map: &Terrain) -> bool {
    let (x, y) = xy(a, map.n);
    let (tx, ty) = xy(b, map.n);
    let steps = distance(a, b, map.n) as i32;
    for s in 1..steps {
        let col = (x * (steps - s) + tx * s + steps / 2) / steps;
        let row = (y * (steps - s) + ty * s + steps / 2) / steps;
        if map.tiles[row as usize * map.n + col as usize].opaque() {
            return false;
        }
    }
    true
}
impl View {
    fn record(&mut self, cell: Cell, map: &Terrain, cal: &Calendar, c: &Config, here: bool) {
        let t = map.tiles[cell];
        self.fields.push(Seen {
            cell,
            passable: t.walkable(),
            water: t.fresh() || (here && map.water(cell)),
            food: t.food,
            wood: t.wood,
            stone: t.stone,
            temperature: t.temperature(cal, c),
        });
    }
    pub fn sense(
        &mut self,
        p: &Person,
        map: &Terrain,
        index: &Spatial,
        cal: &Calendar,
        c: &Config,
        rng: &mut Rng,
    ) {
        self.fields.clear();
        self.loose = None;
        self.shelter = 0.;
        self.people.clear();
        self.sounds.clear();
        let pos = p.position;
        let attention = (0.50 + p.genome.curiosity * 0.24 + p.body.energy * 0.26).min(1.);
        self.radius = ((c.vision as f32 * (0.39 + 0.61 * cal.light)).ceil() as u16).min(c.vision);
        let r = self.radius as i32;
        self.record(pos, map, cal, c, true);
        if r > 0 {
            for i in adjacent(pos, c.size) {
                self.record(i, map, cal, c, false);
            }
        }
        // Sample distant cells with finite attention. A dense forest can hide a lake.
        if r > 1 {
            for _ in 0..(5. + attention * 16.) as usize {
                let w = (2 * r + 1) as usize;
                if let Some(i) = offset(
                    pos,
                    c.size,
                    rng.index(w) as i32 - r,
                    rng.index(w) as i32 - r,
                ) && distance(pos, i, c.size) > 1
                    && visible(pos, i, map)
                    && !self.fields.iter().any(|x| x.cell == i)
                {
                    self.record(i, map, cal, c, false);
                }
            }
        }
        let max = self.radius.max(c.hearing) as usize;
        index.near(pos, c.size, max, |s| {
            if s.id == p.id {
                return;
            }
            let d = distance(pos, s.position, c.size);
            if d <= self.radius as u32
                && (d <= 1 || rng.chance(attention))
                && visible(pos, s.position, map)
            {
                self.people.push(s);
            } else if d <= c.hearing as u32 && !matches!(s.action, Action::Rest | Action::Observe) {
                // Directional sound, no identity, inventory or remote view.
                let q = offset(
                    s.position,
                    c.size,
                    rng.index(3) as i32 - 1,
                    rng.index(3) as i32 - 1,
                )
                .unwrap_or(s.position);
                if self.sounds.len() < 4 {
                    self.sounds.push((q, s.action));
                }
            }
        });
        self.people
            .sort_unstable_by_key(|s| (distance(pos, s.position, c.size), s.id));
        self.people.truncate((3. + 6. * attention) as usize);
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    use crate::terrain::{Biome, Tile};
    #[test]
    fn occlusion_and_hearing_are_separate() {
        let mut c = Config {
            size: 32,
            ..Config::default()
        };
        let mut terrain = Terrain {
            n: 32,
            tiles: vec![
                Tile {
                    biome: Biome::Grass,
                    ..Tile::default()
                };
                1024
            ],
        };
        let p = Person::founder(1, 100, &c);
        let mut q = Person::founder(2, 103, &c);
        q.action = Action::Harvest;
        assert!(visible(100, 103, &terrain));
        terrain.tiles[101].height = 240;
        assert!(!visible(100, 103, &terrain));
        let mut s = Spatial::default();
        s.rebuild(&[p.clone(), q], &c);
        let mut view = View::default();
        let mut r = p.rng;
        view.sense(&p, &terrain, &s, &Calendar::at(12, &c), &c, &mut r);
        assert!(view.people.is_empty());
        assert_eq!(view.sounds.len(), 1);
        c.hearing = 0;
        c.vision = 0;
        view.sense(&p, &terrain, &s, &Calendar::at(12, &c), &c, &mut r);
        assert!(view.sounds.is_empty());
        assert_eq!(view.fields.len(), 1);
    }
}
