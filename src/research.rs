//! Reusable scientific exports for CLI and interactive sessions.
use crate::{
    analysis::ANALYSIS,
    observer::State,
    person::{Action, name},
};
use anyhow::Result;
use serde_json::{Value, json};
use std::collections::BTreeMap;
pub fn results(s: &State) -> Value {
    let w = &s.world;
    let o = &s.observer;
    let a = &o.analysis;
    let survivors:Vec<_>=w.people.iter().map(|p|json!({
        "id":p.id,"name":p.name,"age":p.body.age(&w.config),"genome":p.genome,"body":p.body,"position":p.position,
        "generation":p.generation,"parents":p.parents,"skills":p.memory.skills,"ties":p.social.relations,
        "places":p.memory.places,"tools":p.tools,"decisions":p.decisions,"inventory":p.inventory
    })).collect();
    let pairs: Vec<_> = a.pairs.values().collect();
    let mutual = pairs
        .iter()
        .filter(|p| p.gifts.iter().all(|f| f.count > 0))
        .count();
    let repeated = pairs.iter().filter(|p| p.exchange.repeated(3)).count();
    let cooperation = pairs.iter().filter(|p| p.joint.repeated(5)).count();
    let mut existing = BTreeMap::<Action, u32>::new();
    for p in &w.people {
        for skill in &p.memory.skills {
            if skill.level >= 0.2 {
                *existing.entry(skill.action).or_default() += 1;
            }
        }
    }
    json!({"model":w.config.arithmetic.model(),"analysis_version":ANALYSIS,"state_hash":w.digest(),"config":w.config,"seed":w.config.seed.to_string(),
        "summary":s.summary(),"extinct_at":w.extinct_at,"peak":o.peak,"peak_generation":o.peak_generation,"person_hours":o.person_hours,
        "first":o.first,"events":o.next_event-1,"causes":o.causes,"counts":o.counts,"lives":o.lives.values().collect::<Vec<_>>(),
        "survivors":survivors,"findings":a.first,"pairs":pairs,"reciprocal_gifts":mutual,"repeated_exchange":repeated,"sustained_joint":cooperation,
        "transmission":a.chains,"indirect":a.indirect,"peak_group_days":a.peak_group_days,"peak_specialist_days":a.peak_specialist_days,
        "peak_followers":a.peak_followers,"multi_builder_sites":a.multi_builder_sites,"current_skills":existing,"lost_globally":a.lost_globally,
        "living_descendants":o.descendants})
}
pub fn life_csv(s: &State) -> Result<Vec<u8>> {
    let mut writer = csv::Writer::from_writer(Vec::new());
    let w = &s.world;
    writer.write_record([
        "seed",
        "id",
        "name",
        "generation",
        "parent_a",
        "parent_b",
        "born_tick",
        "died_tick",
        "age",
        "cause",
        "first_drink",
        "last_drink",
        "last_meal",
        "origin",
        "last_cell",
        "steps",
        "successes",
        "failures",
        "learned",
        "lost_at_death",
        "skills_alive",
    ])?;
    let fmt = |v: Option<u64>| v.map(|n| n.to_string()).unwrap_or_default();
    for l in s.observer.lives.values() {
        let p = w.person(l.id);
        let age = l
            .final_age
            .or_else(|| p.map(|p| p.body.age(&w.config)))
            .unwrap_or_default();
        writer.write_record([
            w.config.seed.to_string(),
            l.id.to_string(),
            name(l.id, w.config.seed),
            l.generation.to_string(),
            fmt(l.parents.map(|r| r[0])),
            fmt(l.parents.map(|r| r[1])),
            l.born.to_string(),
            fmt(l.died),
            age.to_string(),
            l.cause
                .map(|c| crate::language::cause(c).to_string())
                .unwrap_or_default(),
            fmt(l.first_drink),
            fmt(l.last_drink),
            fmt(l.last_meal),
            l.origin.to_string(),
            l.last_cell.to_string(),
            l.moves.to_string(),
            serde_json::to_string(&l.successes)?,
            serde_json::to_string(&l.failures)?,
            serde_json::to_string(&l.learned)?,
            serde_json::to_string(&l.lost)?,
            serde_json::to_string(&p.map(|x| &x.memory.skills))?,
        ])?;
    }
    Ok(writer.into_inner()?)
}
