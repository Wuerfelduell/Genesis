use anyhow::{Result, ensure};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

pub const HOURS: u64 = 24;
pub const FORMAT: u32 = 2;
pub const MODEL: &str = "genesis-0.1.1";
pub const LEGACY_MODEL: &str = "genesis-0.1.0";

/// Numeric behavior is part of the model. Old worlds always retain the original
/// platform-specific operations, even when branched on a newer installation.
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "snake_case")]
pub enum Arithmetic {
    Native,
    #[default]
    Portable,
}
impl Arithmetic {
    pub fn model(self) -> &'static str {
        match self {
            Self::Native => LEGACY_MODEL,
            Self::Portable => MODEL,
        }
    }
    pub fn format(self) -> u32 {
        match self {
            Self::Native => 1,
            Self::Portable => FORMAT,
        }
    }
    fn sine(self, x: f32) -> f32 {
        match self {
            Self::Native => x.sin(),
            Self::Portable => libm::sinf(x),
        }
    }
    pub fn power(self, base: f32, exponent: f32) -> f32 {
        match self {
            Self::Native => base.powf(exponent),
            Self::Portable => libm::powf(base, exponent),
        }
    }
}

// Binary format 1 had no leading arithmetic tag. Retain its exact byte stream
// for existing digests. Packed::decode injects the absent variant before reading.
// JSON always names the arithmetic explicitly, including for historic experiments.
fn encode_arithmetic<S: serde::Serializer>(a: &Arithmetic, s: S) -> Result<S::Ok, S::Error> {
    if !s.is_human_readable() && *a == Arithmetic::Native {
        s.serialize_unit()
    } else {
        a.serialize(s)
    }
}

/// Bounds for founders. Descendants inherit dispositions, never memories.
pub fn defaults() -> BTreeMap<String, [f32; 2]> {
    [
        ("age", [16., 40.]),
        ("health", [0.84, 1.]),
        ("energy", [0.65, 1.]),
        ("hunger", [0.08, 0.42]),
        ("thirst", [0.05, 0.35]),
        ("temperature", [36.5, 37.3]),
        ("injury", [0., 0.]),
        ("speed", [0.75, 1.25]),
        ("strength", [0.3, 1.]),
        ("endurance", [0.3, 1.]),
        ("lifespan", [52., 87.]),
        ("curiosity", [0.05, 0.95]),
        ("patience", [0.05, 0.95]),
        ("risk", [0.05, 0.95]),
        ("impulse", [0.05, 0.95]),
        ("learning", [0.15, 1.]),
        ("memory", [0.15, 1.]),
        ("empathy", [0.05, 0.95]),
        ("aggression", [0.02, 0.9]),
        ("autonomy", [0.05, 0.95]),
        ("trust", [0.05, 0.95]),
        ("uncertainty", [0.05, 0.95]),
        ("loss", [0.05, 0.95]),
    ]
    .into_iter()
    .map(|(k, r)| (k.into(), r))
    .collect()
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
#[serde(default, deny_unknown_fields)]
pub struct Config {
    #[serde(serialize_with = "encode_arithmetic")]
    pub arithmetic: Arithmetic,
    pub seed: u64,
    pub size: usize,
    pub population: usize,
    pub shore_bias: f32,
    pub resources: f32,
    pub climate: f32,
    pub rainfall: f32,
    pub memory: f32,
    pub communication: bool,
    pub learning: f32,
    pub inheritance: f32,
    pub mutation: f32,
    pub vision: u16,
    pub hearing: u16,
    pub planning: u16,
    pub days_per_year: u64,
    pub autosave: u64,
    pub ranges: BTreeMap<String, [f32; 2]>,
}
impl Default for Config {
    fn default() -> Self {
        Self {
            arithmetic: Arithmetic::Portable,
            seed: 42,
            size: 512,
            population: 100,
            shore_bias: 0.8,
            resources: 1.,
            climate: 0.,
            rainfall: 1.,
            memory: 1.,
            communication: true,
            learning: 1.,
            inheritance: 0.75,
            mutation: 0.06,
            vision: 9,
            hearing: 6,
            planning: 12,
            days_per_year: 48,
            autosave: 168,
            ranges: defaults(),
        }
    }
}
impl Config {
    pub fn year(&self) -> u64 {
        HOURS * self.days_per_year
    }
    pub fn validate(&self) -> Result<()> {
        ensure!(
            (32..=2048).contains(&self.size),
            "Kantenlänge muss zwischen 32 und 2048 liegen"
        );
        ensure!(
            self.population <= self.size * self.size * 2,
            "Zu viele Bewohner für die gewählte Fläche (maximal zwei pro Rasterfeld im Startmittel)"
        );
        for (name, value, min, max) in [
            ("Ufernähe", self.shore_bias, 0., 1.),
            ("Ressourcen", self.resources, 0., 4.),
            ("Temperaturverschiebung", self.climate, -45., 45.),
            ("Niederschlag", self.rainfall, 0., 4.),
            ("Gedächtnis", self.memory, 0., 3.),
            ("Lernen", self.learning, 0., 3.),
            ("Vererbung", self.inheritance, 0., 1.),
            ("Variation", self.mutation, 0., 0.5),
        ] {
            ensure!(
                (min..=max).contains(&value),
                "{name} muss zwischen {min} und {max} liegen"
            );
        }
        ensure!(
            self.vision <= 40 && self.hearing <= 40 && self.planning <= 96,
            "Sicht/Gehör 0–40, Planung 0–96"
        );
        ensure!(
            (4..=366).contains(&self.days_per_year),
            "4–366 Tage pro Jahr"
        );
        ensure!(
            (1..=1_000_000).contains(&self.autosave),
            "Ungültiges Speicherintervall"
        );
        let known = defaults();
        for (name, [lo, hi]) in &self.ranges {
            ensure!(known.contains_key(name), "Unbekannte Eigenschaft {name}");
            let (min, max) = match name.as_str() {
                "speed" => (0.1, 3.),
                "age" => (0., 120.),
                "lifespan" => (1., 150.),
                "temperature" => (30., 43.),
                _ => (0., 1.),
            };
            ensure!(
                min <= *lo && lo <= hi && *hi <= max,
                "Ungültiges Intervall für {name} ({min}–{max})"
            );
        }
        Ok(())
    }
    pub fn normalized(mut self) -> Result<Self> {
        self.validate()?;
        for (key, value) in defaults() {
            self.ranges.entry(key).or_insert(value);
        }
        Ok(self)
    }
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
pub struct Calendar {
    pub tick: u64,
    pub year: u64,
    pub day: u64,
    pub hour: u64,
    pub season: usize,
    pub light: f32,
    pub seasonal: f32,
}
impl Calendar {
    pub fn at(tick: u64, c: &Config) -> Self {
        let hour = tick % HOURS;
        let phase = (tick % c.year()) as f32 / c.year() as f32;
        let sunlight = c
            .arithmetic
            .sine((hour as f32 - 6.) * std::f32::consts::TAU / 24.);
        Self {
            tick,
            year: tick / c.year() + 1,
            day: (tick / HOURS) % c.days_per_year + 1,
            hour,
            season: (phase * 4.) as usize,
            light: (sunlight + 0.18).clamp(0., 1.),
            seasonal: c.arithmetic.sine((phase - 0.125) * std::f32::consts::TAU),
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn calendar_boundaries() {
        let c = Config::default();
        assert_eq!(Calendar::at(c.year() - 1, &c).season, 3);
        assert_eq!(Calendar::at(c.year(), &c).year, 2);
        assert_eq!(Calendar::at(12, &c).light, 1.);
    }
    #[test]
    fn reject_bad_inputs() {
        let mut c = Config {
            size: 0,
            ..Config::default()
        };
        assert!(c.validate().is_err());
        c.size = 64;
        c.ranges.insert("trust".into(), [0.9, 0.1]);
        assert!(c.validate().is_err());
    }
}
