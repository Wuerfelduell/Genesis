//! Reproducible, serializable randomness. No global mutable state.
use serde::{Deserialize, Serialize};

pub fn mix(mut v: u64) -> u64 {
    v = (v ^ (v >> 30)).wrapping_mul(0xbf58476d1ce4e5b9);
    v = (v ^ (v >> 27)).wrapping_mul(0x94d049bb133111eb);
    v ^ (v >> 31)
}
pub fn unit(bits: u64) -> f32 {
    ((bits >> 40) as u32) as f32 * (1.0 / 16_777_216.0)
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug)]
pub struct Rng(pub u64);
impl Rng {
    pub fn raw(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9e3779b97f4a7c15);
        mix(self.0)
    }
    pub fn sample(&mut self) -> f32 {
        unit(self.raw())
    }
    pub fn range(&mut self, lower: f32, upper: f32) -> f32 {
        lower + self.sample() * (upper - lower)
    }
    pub fn chance(&mut self, p: f32) -> bool {
        self.sample() < p
    }
    pub fn index(&mut self, n: usize) -> usize {
        debug_assert!(n > 0);
        ((u128::from(self.raw()) * n as u128) >> 64) as usize
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn repeatable() {
        let mut r = Rng(0);
        assert_eq!(r.raw(), 0xe220a8397b1dcdaf);
        let mut copy = r;
        for _ in 0..2048 {
            assert_eq!(r.sample(), copy.sample());
            assert!(r.index(7) < 7);
            copy.index(7);
        }
    }
}
