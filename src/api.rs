use crate::{
    config::{Config, MODEL},
    engine::{Engine, Live},
    person::Id,
    storage::WorldId,
};
use anyhow::{Result, bail, ensure};
use serde::Deserialize;
use serde_json::{Value, json};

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
    Advance {
        id: WorldId,
        from: u64,
        hours: u32,
    },
    Fingerprint {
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
        filter: Option<crate::storage::EventFilter>,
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
    pub(crate) fn json(v: impl serde::Serialize) -> Result<Self> {
        Ok(Self {
            mime: "application/json; charset=utf-8",
            bytes: serde_json::to_vec(&v)?,
        })
    }
}
pub use crate::view::parse_config;
pub(crate) fn frame(
    l: &Live,
    kind: &str,
    id: Option<Id>,
    cell: Option<usize>,
    guest: bool,
) -> Result<Output> {
    let mut data = crate::view::frame(&l.state, kind, id, cell)?;
    data["speed"] = l.speed.into();
    data["hz"] = l.hz.into();
    data["archived"] = l.archived.into();
    data["error"] = json!(l.error.as_deref().map(|message| if guest {
        "Anwendung am Computer prüfen"
    } else {
        message
    }));
    Output::json(data)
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
        Preview { seed, size } => {
            ensure!(size <= 512, "Vorschau bis 512 Felder");
            let c = Config {
                size,
                seed: seed.parse()?,
                ..Config::default()
            }
            .normalized()?;
            Ok(Output {
                mime: "application/octet-stream",
                bytes: crate::terrain::Terrain::generate(&c).raster(),
            })
        }
        Catalog => Output::json(CatalogResponse {
            model: MODEL,
            defaults: Config::default(),
            worlds: engine.catalog()?,
        }),
        Create { name, config } => {
            Output::json(json!({"id":engine.create(&name,parse_config(config)?)?}))
        }
        Rename { id, name } => {
            engine.rename(id, &name)?;
            Output::json(json!({"id":id}))
        }
        Archive { id, archived } => {
            engine.archive(id, archived)?;
            Output::json(json!({"id":id}))
        }
        Speed { id, speed } => {
            engine.speed(id, speed)?;
            Output::json(json!({"speed":speed}))
        }
        Step { id } => Output::json(json!({"tick":engine.step(id)?})),
        Advance { id, from, hours } => Output::json(json!({"tick":engine.advance(id,from,hours)?})),
        Fingerprint { id } => {
            engine.access(id, |l| Output::json(crate::view::fingerprint(&l.state)))
        }
        Save { id, label } => Output::json(json!({"save":engine.save(id,&label)?})),
        Saves { id } => Output::json(db.list_saves(id)?),
        Branch {
            id,
            save,
            name,
            changes,
        } => Output::json(json!({"id":engine.branch(id,save,&name,&changes.unwrap_or_default())?})),
        Frame {
            id,
            layer,
            person,
            cell,
        } => engine.access(id, |l| {
            frame(l, layer.as_deref().unwrap_or("land"), person, cell, false)
        }),
        Raster { id } => engine.access(id, |l| {
            Ok(Output {
                mime: "application/octet-stream",
                bytes: l.state.world.map.raster(),
            })
        }),
        Events {
            id,
            before,
            kind,
            limit,
            filter,
        } => engine.access(id, |l| {
            let mut query = filter.unwrap_or_default();
            if let Some(person) = query.person {
                let Some(life) = l.state.observer.lives.get(&person) else {
                    return Output::json(Vec::<crate::observer::Entry>::new());
                };
                query.from = query.from.max(life.born);
                // Prior participants can occur in retrospective findings after death.
                if query.through.is_some_and(|v| v < query.from) {
                    return Output::json(Vec::<crate::observer::Entry>::new());
                }
            }
            Output::json(db.filtered_events(
                id,
                &l.buffer,
                before.unwrap_or(u64::MAX),
                kind.as_deref().unwrap_or(""),
                limit.unwrap_or(50).clamp(1, 500),
                &query,
            )?)
        }),
        History { id, limit, entire } => {
            Output::json(engine.history(id, limit.unwrap_or(240).clamp(1, 50000), entire)?)
        }
        Report { id, period, at } => engine.access(id, |l| {
            Output::json(db.report(
                id,
                &l.buffer,
                &l.state,
                &period,
                at.unwrap_or(l.state.world.tick),
            )?)
        }),
        Analysis { id } => engine.access(id, |l| {
            Output::json(crate::view::analysis(&l.state, db.bytes(id)?))
        }),
        Export { id, format } => engine.access(id, |l| {
            let s = &l.state;
            match format.as_str() {
                "json" => Output::json(crate::research::results(s)),
                "csv" => Ok(Output {
                    mime: "text/csv; charset=utf-8",
                    bytes: crate::research::life_csv(s)?,
                }),
                _ => bail!("Exportformat unbekannt"),
            }
        }),
        Stop => {
            engine.shutdown()?;
            Output::json(json!({"stopped":true}))
        }
    }
}
