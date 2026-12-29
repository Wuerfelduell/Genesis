use crate::{
    config::{Config, MODEL},
    engine::{Engine, Live},
    observer::State,
    person::Id,
    storage::WorldId,
};
use anyhow::{Context, Result, bail, ensure};
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::BTreeMap;

#[derive(Debug, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case", deny_unknown_fields)]
pub enum Request {
    Catalog,
    Preview {
        seed: String,
        size: usize,
    },
    Create {
        name: String,
        config: Value,
    },
    Rename {
        id: WorldId,
        name: String,
    },
    Archive {
        id: WorldId,
        archived: bool,
    },
    Speed {
        id: WorldId,
        speed: i32,
    },
    Step {
        id: WorldId,
    },
    Save {
        id: WorldId,
        label: String,
    },
    Saves {
        id: WorldId,
    },
    Branch {
        id: WorldId,
        save: Option<i64>,
        name: String,
        changes: Option<Value>,
    },
    Frame {
        id: WorldId,
        layer: Option<String>,
        person: Option<Id>,
        cell: Option<usize>,
    },
    Raster {
        id: WorldId,
    },
    Events {
        id: WorldId,
        before: Option<u64>,
        kind: Option<String>,
        limit: Option<usize>,
    },
    History {
        id: WorldId,
        limit: Option<usize>,
        #[serde(default)]
        entire: bool,
    },
    Report {
        id: WorldId,
        period: String,
        at: Option<u64>,
    },
    Analysis {
        id: WorldId,
    },
    Export {
        id: WorldId,
        format: String,
    },
    Stop,
}
pub struct Output {
    pub mime: &'static str,
    pub bytes: Vec<u8>,
}
impl Output {
    fn json(v: impl serde::Serialize) -> Result<Self> {
        Ok(Self {
            mime: "application/json; charset=utf-8",
            bytes: serde_json::to_vec(&v)?,
        })
    }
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
fn frame(l: &Live, kind: &str, id: Option<Id>, cell: Option<usize>) -> Result<Output> {
    let s = &l.state;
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
    Output::json(
        json!({"speed":l.speed,"error":l.error,"hz":l.hz,"archived":l.archived,"time":cal,"summary":s.summary(),
        "people":people,"ground":ground,"person":person,"life":life,"site":site,"layer":layer(s,kind)?,
        "extinct_at":w.extinct_at,"events":s.observer.next_event-1}),
    )
}
pub fn handle(engine: &Engine, req: Request) -> Result<Output> {
    #[derive(serde::Serialize)]
    struct CatalogResponse {
        model: &'static str,
        defaults: Config,
        worlds: Vec<crate::storage::Catalog>,
    }
    use Request::*;
    let db = &engine.db;
    match req {
        Preview{seed,size}=>{
            ensure!(size<=512,"Vorschau bis 512 Felder");
            let c=Config{size,seed:seed.parse()?,..Config::default()}.normalized()?;
            Ok(Output{mime:"application/octet-stream",bytes:crate::terrain::Terrain::generate(&c).raster()})
        }
        Catalog=>Output::json(CatalogResponse{model:MODEL,defaults:Config::default(),worlds:engine.catalog()?}),
        Create{name,config}=>Output::json(json!({"id":engine.create(&name,parse_config(config)?)?})),
        Rename{id,name}=>{db.rename(id,&name)?;Output::json(json!({"id":id}))}
        Archive{id,archived}=>{engine.archive(id,archived)?;Output::json(json!({"id":id}))}
        Speed{id,speed}=>{engine.speed(id,speed)?;Output::json(json!({"speed":speed}))}
        Step{id}=>Output::json(json!({"tick":engine.step(id)?})),
        Save{id,label}=>Output::json(json!({"save":engine.save(id,&label)?})),
        Saves{id}=>Output::json(db.list_saves(id)?),
        Branch{id,save,name,changes}=>Output::json(json!({"id":engine.branch(id,save,&name,&changes.unwrap_or_default())?})),
        Frame{id,layer,person,cell}=>engine.access(id,|l|frame(l,layer.as_deref().unwrap_or("land"),person,cell)),
        Raster{id}=>engine.access(id,|l|Ok(Output{mime:"application/octet-stream",bytes:l.state.world.map.raster()})),
        Events{id,before,kind,limit}=>engine.access(id,|l|Output::json(db.events(id,&l.buffer,before.unwrap_or(u64::MAX),kind.as_deref().unwrap_or(""),limit.unwrap_or(50).clamp(1,500))?)),
        History{id,limit,entire}=>Output::json(engine.history(id,limit.unwrap_or(240).clamp(1,50000),entire)?),
        Report{id,period,at}=>engine.access(id,|l|Output::json(db.report(id,&l.buffer,&l.state,&period,at.unwrap_or(l.state.world.tick))?)),
        Analysis{id}=>engine.access(id,|l|{
            let o=&l.state.observer;let a=&o.analysis;
            let mut pairs:Vec<_>=a.pairs.values().collect();
            pairs.sort_by_key(|p|std::cmp::Reverse(p.exchange.count+p.joint.count+p.aid.iter().map(|v|v.count).sum::<u64>()));
            pairs.truncate(20);
            Output::json(json!({"analysis":crate::analysis::ANALYSIS,"findings":a.first,"counts":o.counts,"causes":o.causes,"skills":a.current_skills,
                "losses":a.lost_globally,"pairs":pairs,"chain_count":a.chains.len(),"group_days":a.peak_group_days,"specialist_days":a.peak_specialist_days,
                "first":o.first,"peak":o.peak,"peak_generation":o.peak_generation,"person_hours":o.person_hours,"size":db.bytes(id)?}))
        }),
        Export{id,format}=>engine.access(id,|l|{
            let s=&l.state;
            match format.as_str(){
                "json"=>Output::json(crate::research::results(s)),
                "csv"=>Ok(Output{mime:"text/csv; charset=utf-8",bytes:crate::research::life_csv(s)?}),
                _=>bail!("Exportformat unbekannt"),
            }
        }),
        Stop=>{engine.shutdown()?;Output::json(json!({"stopped":true}))}
    }
}
