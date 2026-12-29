//! Transport-independent observation functions for the native and WebAssembly clients.
use crate::{config::Config, observer::State, person::Id};
use anyhow::{Context, Result, bail, ensure};
use serde_json::{Value, json};
use std::collections::BTreeMap;
/// A small, verifiable receipt. No arbitrary binary state is accepted through HTTP.
pub fn fingerprint(state: &State) -> Value {
    json!({"model":state.world.config.arithmetic.model(),"tick":state.world.tick,
            "events":state.observer.next_event-1,"hash":state.world.digest()})
}
pub fn parse_config(mut raw: Value) -> Result<Config> {
    if let Some(seed) = raw.get("seed").and_then(Value::as_str) {
        let number = seed
            .parse::<u64>()
            .context("Der Seed muss eine ganze Zahl von 0 bis 18446744073709551615 sein")?;
        raw["seed"] = number.into();
    }
    let c: Config = serde_json::from_value(raw)?;
    c.normalized()
}
fn layer(s: &State, kind: &str) -> Result<Value> {
    let w = &s.world;
    match kind {
        "land" | "food" | "water" => Ok(Value::Null),
        "density" | "knowledge" => {
            let mut cells = BTreeMap::<usize, f32>::new();
            for p in &w.people {
                let value = if kind == "knowledge" {
                    p.memory.skills.iter().filter(|s| s.level >= 0.2).count() as f32
                } else {
                    1.
                };
                *cells.entry(p.position).or_default() += value;
            }
            Ok(json!(cells.into_iter().collect::<Vec<_>>()))
        }
        "ties" | "trust" => {
            let rows: Vec<_> = w
                .people
                .iter()
                .flat_map(|p| {
                    p.social.relations.iter().filter_map(move |r| {
                        w.person(r.peer)
                            .map(|peer| (p.position, peer.position, r.trust, r.encounters))
                    })
                })
                .collect();
            Ok(json!(rows))
        }
        "migration" | "usage" | "conflicts" | "mortality" => {
            let rows: Vec<_> = s
                .observer
                .heat
                .iter()
                .filter_map(|(&k, h)| {
                    let value = match kind {
                        "migration" => h.moves,
                        "usage" => h.extracted,
                        "conflicts" => h.conflicts,
                        _ => h.deaths,
                    };
                    (value > 0).then_some((k, value))
                })
                .collect();
            Ok(json!(rows))
        }
        _ => bail!("Unbekannte Kartenansicht"),
    }
}
pub fn frame(s: &State, kind: &str, id: Option<Id>, cell: Option<usize>) -> Result<Value> {
    let w = &s.world;
    let cal = w.calendar();
    let people: Vec<_> = w
        .people
        .iter()
        .map(|p| {
            (
                p.id,
                p.position,
                p.action,
                &p.name,
                p.body.age(&w.config),
                p.body.health,
                p.previous,
                p.generation,
            )
        })
        .collect();
    let person = id.and_then(|id| w.person(id));
    let site = if let Some(index) = cell {
        ensure!(index < w.map.tiles.len(), "Feld außerhalb der Karte");
        let tile = &w.map.tiles[index];
        json!({"tile":tile,"cell":index,"air":tile.temperature(&cal,&w.config),"rain":w.map.rain(index,&cal,&w.config),
            "water":w.map.water(index),"site":w.ground.get(&index),"heat":s.observer.heat.get(&index)})
    } else {
        Value::Null
    };
    let ground: Vec<_> = w
        .ground
        .iter()
        .map(|(i, g)| (i, g.loose.len(), g.shelter()))
        .collect();
    let life = id.and_then(|x| s.observer.lives.get(&x));
    let person_name = life.map(|x| crate::person::name(x.id, w.config.seed));
    let children = life
        .map(|x| {
            s.observer
                .lives
                .values()
                .filter(|child| child.parents.is_some_and(|ids| ids.contains(&x.id)))
                .map(|child| child.id)
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();
    let messages = person
        .map(|p| {
            p.social
                .inbox
                .iter()
                .map(|message| crate::language::message(&message.content, w.config.size))
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();
    Ok(json!({"time":cal,"summary":s.summary(),
        "people":people,"ground":ground,"person":person,"person_name":person_name,"children":children,"messages":messages,"life":life,"site":site,"layer":layer(s,kind)?,
        "extinct_at":w.extinct_at,"events":s.observer.next_event-1}))
}
pub fn analysis(s: &State, sizes: (u64, u64, u64)) -> Value {
    let o = &s.observer;
    let a = &o.analysis;
    let mut pairs: Vec<_> = a.pairs.values().collect();
    pairs.sort_by_key(|p| {
        std::cmp::Reverse(
            p.exchange.count + p.joint.count + p.aid.iter().map(|v| v.count).sum::<u64>(),
        )
    });
    pairs.truncate(20);
    json!({"analysis":crate::analysis::ANALYSIS,"findings":a.first,"counts":o.counts,"causes":o.causes,"skills":a.current_skills,
                "losses":a.lost_globally,"pairs":pairs,"chain_count":a.chains.len(),"group_days":a.peak_group_days,"specialist_days":a.peak_specialist_days,
                "first":o.first,"peak":o.peak,"peak_generation":o.peak_generation,"person_hours":o.person_hours,"size":sizes})
}
