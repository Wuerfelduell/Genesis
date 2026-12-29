use crate::{
    config::{Calendar, Config, HOURS},
    rng::{mix, unit},
};
use serde::{Deserialize, Serialize};
use std::cmp::Reverse;
use std::collections::{BinaryHeap, VecDeque};

pub type Cell = usize;
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, Default)]
#[repr(u8)]
pub enum Biome {
    #[default]
    Ocean,
    Lake,
    River,
    Coast,
    Grass,
    Forest,
    Mountain,
    Steppe,
    Alpine,
}
#[derive(Clone, Copy, Debug, Default, Serialize, Deserialize, PartialEq)]
pub struct Tile {
    pub biome: Biome,
    pub height: u8,
    pub fertility: u8,
    pub moisture: u8,
    pub base_temp: i8,
    pub food: u8,
    pub wood: u8,
    pub stone: u8,
    pub wear: u8,
}
impl Tile {
    pub fn fresh(&self) -> bool {
        matches!(self.biome, Biome::River | Biome::Lake)
    }
    pub fn walkable(&self) -> bool {
        !matches!(self.biome, Biome::Ocean | Biome::Lake)
    }
    pub fn opaque(&self) -> bool {
        self.height > 202 || (self.biome == Biome::Forest && self.wood >= 100)
    }
    pub fn temperature(&self, cal: &Calendar, c: &Config) -> f32 {
        self.base_temp as f32 + c.climate + cal.seasonal * 10. + (cal.light - 0.44) * 9.
    }
    pub fn capacity(&self, c: &Config) -> u8 {
        if !self.walkable() || self.fresh() {
            return 0;
        }
        (self.fertility as f32 * 0.68 * c.resources * (1. - self.wear as f32 / 320.)) as u8
    }
    pub fn harvest(&mut self, amount: u8) -> u8 {
        let n = self.food.min(amount);
        self.food -= n;
        self.wear = self.wear.saturating_add(n / 3);
        n
    }
    fn grow(&mut self, cal: &Calendar, c: &Config, rain: f32) {
        if !self.walkable() || self.fresh() {
            return;
        }
        let warmth = (1.
            - ((self.base_temp as f32 + c.climate + 10. * cal.seasonal) - 21.).abs() / 26.)
            .max(0.);
        let water = (self.moisture as f32 / 255. * 0.4 + rain * 0.72).min(1.);
        let recovery = (1. + 3. * water * warmth) as u8;
        self.wear = self.wear.saturating_sub(recovery);
        let capacity = self.capacity(c);
        let gain = (capacity as f32 * 0.19 * water * warmth).round() as u8;
        self.food = if self.food > capacity || warmth < 0.08 || rain < 0.025 {
            self.food.saturating_sub(2)
        } else {
            self.food.saturating_add(gain).min(capacity)
        };
        if self.biome == Biome::Forest && warmth * water > 0.15 && c.resources > 0. {
            self.wood = self.wood.saturating_add(2).min((150. * c.resources) as u8);
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Terrain {
    pub n: usize,
    pub tiles: Vec<Tile>,
}
pub fn xy(p: Cell, n: usize) -> (i32, i32) {
    ((p % n) as i32, (p / n) as i32)
}
pub fn offset(p: Cell, n: usize, dx: i32, dy: i32) -> Option<Cell> {
    let (x, y) = xy(p, n);
    let (x, y) = (x + dx, y + dy);
    if x >= 0 && x < n as i32 && y >= 0 && y < n as i32 {
        Some(y as usize * n + x as usize)
    } else {
        None
    }
}
pub fn distance(a: Cell, b: Cell, n: usize) -> u32 {
    let (x, y) = xy(a, n);
    let (xx, yy) = xy(b, n);
    x.abs_diff(xx).max(y.abs_diff(yy))
}
pub const DIRS: [(i32, i32); 8] = [
    (1, 0),
    (0, 1),
    (-1, 0),
    (0, -1),
    (1, 1),
    (-1, 1),
    (-1, -1),
    (1, -1),
];
pub fn adjacent(p: Cell, n: usize) -> impl Iterator<Item = Cell> {
    DIRS.into_iter()
        .filter_map(move |(dx, dy)| offset(p, n, dx, dy))
}
fn sides(p: Cell, n: usize) -> impl Iterator<Item = Cell> {
    DIRS[..4]
        .iter()
        .filter_map(move |&(dx, dy)| offset(p, n, dx, dy))
}
fn noise(seed: u64, x: f32, y: f32) -> f32 {
    let ix = x.floor() as u64;
    let iy = y.floor() as u64;
    let (x, y) = (x.fract(), y.fract());
    let (u, v) = (x * x * (3. - 2. * x), y * y * (3. - 2. * y));
    let f = |i: u64, j: u64| unit(mix(seed ^ ((ix + i) << 32) ^ (iy + j)));
    (f(0, 0) * (1. - u) + f(1, 0) * u) * (1. - v) + (f(0, 1) * (1. - u) + f(1, 1) * u) * v
}
fn fractal(seed: u64, x: f32, y: f32) -> f32 {
    [
        (1., 0.48),
        (2.1, 0.25),
        (4.2, 0.14),
        (8.6, 0.08),
        (18., 0.05),
    ]
    .iter()
    .enumerate()
    .map(|(i, (f, w))| noise(seed.wrapping_add(i as u64), x * f, y * f) * w)
    .sum()
}
impl Terrain {
    pub fn generate(c: &Config) -> Self {
        let n = c.size;
        let mut tiles = Vec::with_capacity(n * n);
        for p in 0..n * n {
            let x = (p % n) as f32 / (n - 1) as f32;
            let y = (p / n) as f32 / (n - 1) as f32;
            let r = ((2. * x - 1.).powi(2) + (2. * y - 1.).powi(2)).sqrt();
            let continent = fractal(c.seed, x * 4., y * 4.);
            let ridges = fractal(c.seed ^ 0x9c01, x * 8., y * 8.);
            let m = fractal(c.seed ^ 0x59e4, x * 6., y * 6.);
            let h = (0.50 + 1.23 * (continent - 0.5) + 0.4 * (ridges - 0.5) + 0.21 * (1. - r)
                - 0.66 * r.powi(3))
            .min(0.19 + ((1. - x).min(x).min(y).min(1. - y) * 6.));
            let height = (h * 255.) as u8;
            let base_temp = (30. - (y - 0.55).abs() * 39. - (h - 0.23).max(0.) * 22.) as i8;
            tiles.push(Tile {
                height,
                moisture: (m * 255.) as u8,
                base_temp,
                biome: if height < 57 {
                    Biome::Ocean
                } else {
                    Biome::Grass
                },
                ..Tile::default()
            });
        }
        let mut world = Self { n, tiles };
        world.connect();
        world.drain(c.seed);
        world.plant(c);
        world
    }

    /// Retain the largest four-connected land mass, flood enclosed water as freshwater.
    fn connect(&mut self) {
        let n = self.n;
        let mut seen = vec![false; n * n];
        let mut main = Vec::new();
        let mut q = VecDeque::new();
        for p in 0..n * n {
            if seen[p] || !self.tiles[p].walkable() {
                continue;
            }
            let mut land = Vec::new();
            q.push_back(p);
            seen[p] = true;
            while let Some(k) = q.pop_front() {
                land.push(k);
                for i in sides(k, n) {
                    if !seen[i] && self.tiles[i].walkable() {
                        seen[i] = true;
                        q.push_back(i);
                    }
                }
            }
            if land.len() > main.len() {
                main = land;
            }
        }
        for t in &mut self.tiles {
            t.biome = Biome::Lake;
        }
        for p in main {
            self.tiles[p].biome = Biome::Grass;
        }
        self.tiles[0].biome = Biome::Ocean;
        q.push_back(0);
        while let Some(p) = q.pop_front() {
            for i in sides(p, n) {
                if self.tiles[i].biome == Biome::Lake {
                    self.tiles[i].biome = Biome::Ocean;
                    q.push_back(i);
                }
            }
        }
        for t in &mut self.tiles {
            if !t.walkable() {
                t.height = t.height.min(56);
            }
        }
    }

    /// A spill elevation priority flood gives each river a finite route to the ocean.
    fn drain(&mut self, seed: u64) {
        let n = self.n;
        let mut queue = BinaryHeap::new();
        let mut out = vec![usize::MAX; n * n];
        let mut candidates = Vec::new();
        for (i, t) in self.tiles.iter().enumerate() {
            if t.biome == Biome::Ocean {
                out[i] = i;
                if sides(i, n).any(|p| self.tiles[p].biome != Biome::Ocean) {
                    queue.push(Reverse((56u8, 0u32, i)));
                }
            } else if t.walkable() {
                candidates.push((
                    t.height.saturating_add((mix(i as u64 ^ seed) % 32) as u8),
                    i,
                ));
            }
        }
        while let Some(Reverse((level, length, i))) = queue.pop() {
            for p in sides(i, n) {
                if out[p] != usize::MAX {
                    continue;
                }
                out[p] = i;
                let t = &mut self.tiles[p];
                let surface = t.height.max(level);
                if surface.saturating_sub(t.height) > 9 {
                    t.biome = Biome::Lake;
                }
                t.height = surface;
                queue.push(Reverse((surface, length + 1, p)));
            }
        }
        candidates.sort_unstable_by(|a, b| b.cmp(a));
        let mut sources = Vec::new();
        let spacing = (n / 7).max(5) as u32;
        for (_, mut p) in candidates {
            if sources.iter().any(|&s| distance(s, p, n) < spacing) || self.tiles[p].fresh() {
                continue;
            }
            sources.push(p);
            while !matches!(self.tiles[p].biome, Biome::Ocean | Biome::River) {
                if !self.tiles[p].fresh() {
                    self.tiles[p].biome = Biome::River;
                }
                p = out[p];
            }
            if sources.len() >= (n / 32).clamp(3, 36) {
                break;
            }
        }
        // Small coarse maps sometimes have no natural basin. Broaden a river bend.
        if !self.tiles.iter().any(|t| t.biome == Biome::Lake)
            && let Some(p) = (0..n * n).find(|&p| {
                self.tiles[p].biome == Biome::River
                    && adjacent(p, n).all(|i| self.tiles[i].walkable())
            })
        {
            for i in sides(p, n) {
                if self.tiles[i].biome == Biome::Grass {
                    self.tiles[i].biome = Biome::Lake;
                    break;
                }
            }
        }
    }

    fn plant(&mut self, c: &Config) {
        let n = self.n;
        for p in 0..n * n {
            if !self.tiles[p].walkable() || self.tiles[p].fresh() {
                continue;
            }
            let near = adjacent(p, n).any(|i| self.tiles[i].fresh());
            let coast = adjacent(p, n).any(|i| self.tiles[i].biome == Biome::Ocean);
            let t = &mut self.tiles[p];
            let local = unit(mix(c.seed ^ p as u64));
            if near {
                t.moisture = t.moisture.saturating_add(55);
            }
            let wet = t.moisture as f32 / 255.;
            let rock = ((t.height as f32 - 145.) / 95.).clamp(0., 1.);
            let soil = ((wet * 1.35 - 0.13 + 0.28 * local) * (1. - rock * 0.92)).clamp(0., 1.);
            t.fertility = (soil * 255.) as u8;
            t.biome = if coast {
                Biome::Coast
            } else if t.height > 211 {
                Biome::Alpine
            } else if t.height > 179 {
                Biome::Mountain
            } else if wet + 0.05 * local > 0.565 {
                Biome::Forest
            } else if wet < 0.39 {
                Biome::Steppe
            } else {
                Biome::Grass
            };
            let cap = t.capacity(c) as f32;
            t.food = (cap * (0.34 + 0.66 * local)) as u8;
            t.stone = ((10. + 130. * rock) * local * c.resources) as u8;
            t.wood = (if t.biome == Biome::Forest {
                85. + 65. * local
            } else {
                12. * local
            } * c.resources) as u8;
        }
    }
    pub fn water(&self, p: Cell) -> bool {
        self.tiles[p].fresh() || adjacent(p, self.n).any(|x| self.tiles[x].fresh())
    }
    pub fn rain(&self, p: Cell, cal: &Calendar, c: &Config) -> f32 {
        let zone = ((p % self.n) / 32) as u64 + 64 * ((p / self.n) / 32) as u64;
        let weather = unit(mix(c.seed ^ zone ^ ((cal.tick / HOURS) << 12)));
        self.tiles[p].moisture as f32 / 255.
            * c.rainfall
            * (0.24 + weather * 1.5 + cal.seasonal * 0.12)
    }
    pub fn advance(&mut self, cal: &Calendar, c: &Config) {
        // Update each cell once per day; contiguous stripes keep the cache hot.
        let len = self.tiles.len();
        let from = len * cal.hour as usize / 24;
        let to = len * (cal.hour as usize + 1) / 24;
        for p in from..to {
            let rain = self.rain(p, cal, c);
            self.tiles[p].grow(cal, c, rain);
        }
    }
    pub fn raster(&self) -> Vec<u8> {
        let mut map = Vec::with_capacity(self.tiles.len() * 8);
        for t in &self.tiles {
            map.extend_from_slice(&[
                t.biome as u8,
                t.height,
                t.fertility,
                t.moisture,
                t.base_temp as u8,
                t.food,
                t.wood,
                t.stone,
            ]);
        }
        map
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn island_and_drainage() {
        for seed in [0, 42, 99, 128, 871, u64::MAX] {
            let c = Config {
                size: 128,
                seed,
                ..Config::default()
            };
            let a = Terrain::generate(&c);
            assert_eq!(a.raster(), Terrain::generate(&c).raster());
            let mut seen = vec![false; a.tiles.len()];
            let mut q = VecDeque::from([0]);
            seen[0] = true;
            while let Some(p) = q.pop_front() {
                for i in sides(p, a.n) {
                    if !seen[i]
                        && (a.tiles[i].fresh() || a.tiles[i].biome == Biome::Ocean)
                        // Ocean heights encode the sea floor. Water level there is 56.
                        && (a.tiles[i].biome == Biome::Ocean || a.tiles[p].height <= a.tiles[i].height)
                    {
                        q.push_back(i);
                        seen[i] = true;
                    }
                }
            }
            for (p, t) in a.tiles.iter().enumerate() {
                if t.biome == Biome::River {
                    assert!(seen[p]);
                }
            }
            for b in [
                Biome::River,
                Biome::Grass,
                Biome::Lake,
                Biome::Forest,
                Biome::Coast,
            ] {
                assert!(a.tiles.iter().any(|t| t.biome == b), "{seed} {b:?}");
            }
            assert!(a.tiles.iter().filter(|t| t.walkable()).count() > a.n * a.n / 8);
        }
    }
    #[test]
    fn overuse_and_regrowth() {
        let c = Config::default();
        let cal = Calendar::at(12, &c);
        let mut t = Tile {
            biome: Biome::Grass,
            fertility: 201,
            food: 120,
            base_temp: 25,
            moisture: 203,
            ..Tile::default()
        };
        let baseline = t.capacity(&c);
        assert_eq!(t.harvest(200), 120);
        assert_eq!(t.harvest(100), 0);
        assert!(t.capacity(&c) < baseline);
        t.grow(&cal, &c, 1.);
        assert!(t.food > 0);
        assert_eq!(t.capacity(&Config { resources: 0., ..c }), 0);
    }
}
