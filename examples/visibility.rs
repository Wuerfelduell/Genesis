//! Matched sensory probes for E03. No world step and no change to any agent.
use anyhow::{Context, Result, ensure};
use genesis::{
    config::Calendar,
    experiment::Plan,
    sense::{Spatial, View},
    terrain::Biome,
    world::World,
};
use serde::Serialize;

#[derive(Serialize)]
struct Exposure<'a> {
    seed: u64,
    group: &'a str,
    light_hour: u64,
    radius: u16,
    opaque_forest: usize,
    population: usize,
    accessible_now: usize,
    any_water_hint: usize,
    sampled_cells: usize,
    observed_people: usize,
}

fn main() -> Result<()> {
    let path = std::env::args_os()
        .nth(1)
        .context("Pfad zum Versuchsplan E03 fehlt")?;
    let plan: Plan = serde_json::from_slice(&std::fs::read(path)?)?;
    plan.validate()?;
    let mut csv = csv::Writer::from_writer(std::io::stdout());
    for (number, &seed) in plan.seeds.iter().enumerate() {
        let mut first = None;
        for group in &plan.groups {
            let config = plan.config(group, seed)?;
            let w = World::new(config)?;
            let founders = bincode::serialize(&w.people)?;
            let previous = first.get_or_insert_with(|| founders.clone());
            ensure!(
                *previous == founders,
                "Unterschiedliche Gründer in Paar {}",
                number + 1
            );
            let mut index = Spatial::default();
            let c = &w.config;
            index.rebuild(&w.people, c);
            let opaque = w
                .map
                .tiles
                .iter()
                .filter(|t| t.biome == Biome::Forest && t.opaque())
                .count();
            for hour in [0, 12] {
                let mut view = View::default();
                let mut count = Exposure {
                    seed,
                    group: &group.name,
                    light_hour: hour,
                    radius: 0,
                    opaque_forest: opaque,
                    population: w.people.len(),
                    accessible_now: 0,
                    any_water_hint: 0,
                    sampled_cells: 0,
                    observed_people: 0,
                };
                for p in &w.people {
                    let mut r = p.rng;
                    view.sense(p, &w.map, &index, &Calendar::at(hour, c), c, &mut r);
                    count.radius = view.radius;
                    count.accessible_now += view.fields[0].water as usize;
                    count.any_water_hint += view.fields.iter().any(|f| f.water) as usize;
                    count.sampled_cells += view.fields.len();
                    count.observed_people += view.people.len();
                }
                csv.serialize(count)?;
            }
        }
    }
    csv.flush()?;
    Ok(())
}
