use crate::{
    config::{Arithmetic, Config, FORMAT, LEGACY_MODEL, MODEL},
    observer::{Buffer, Entry, Report, State, Summary, period_bounds},
    world::World,
};
use anyhow::{Context, Result, bail, ensure};
use rusqlite::{Connection, OptionalExtension, Transaction, params};
use serde::Serialize;
use std::{
    path::Path,
    sync::{Arc, Mutex, MutexGuard},
    time::Duration,
};

#[path = "verify.rs"]
mod verify;
pub use verify::{Verification, verify_database};

pub type WorldId = i64;
#[derive(Default, Debug, serde::Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct EventFilter {
    pub from: u64,
    pub through: Option<u64>,
    pub person: Option<crate::person::Id>,
    pub after: u64,
    pub ascending: bool,
}
#[derive(Clone)]
pub struct Store(Arc<Mutex<Connection>>);
#[derive(Debug, Clone, Serialize)]
pub struct Catalog {
    pub id: WorldId,
    pub name: String,
    pub config: Config,
    pub summary: Summary,
    pub archived: bool,
    pub parent: Option<WorldId>,
    pub fork_tick: Option<u64>,
    pub created: String,
    pub changed: String,
    pub speed: i32,
    pub hz: f64,
    pub error: Option<String>,
    pub seed: String,
}
#[derive(Clone, Debug, Serialize)]
pub struct Save {
    pub id: i64,
    pub tick: u64,
    pub kind: String,
    pub label: String,
    pub created: String,
    pub size: u64,
    pub hash: String,
    pub model: String,
}
pub use crate::codec::{Packed, validate_name};
fn save_tx(
    tx: &Transaction<'_>,
    id: WorldId,
    state: &State,
    kind: &str,
    label: &str,
    p: &Packed,
) -> Result<i64> {
    tx.execute(
        "INSERT INTO saves(world,tick,kind,label,format,model,hash,bytes) VALUES(?,?,?,?,?,?,?,?)",
        params![
            id,
            state.world.tick,
            kind,
            label,
            state.world.config.arithmetic.format(),
            state.world.config.arithmetic.model(),
            p.hash,
            p.bytes
        ],
    )?;
    let key = tx.last_insert_rowid();
    if kind == "auto" || kind == "resume" {
        let keep = if kind == "auto" { 8 } else { 1 };
        tx.execute("DELETE FROM saves WHERE world=?1 AND kind=?2 AND id NOT IN (SELECT id FROM saves WHERE world=?1 AND kind=?2 ORDER BY id DESC LIMIT ?3)",params![id,kind,keep])?;
    }
    Ok(key)
}
fn flush(tx: &Transaction<'_>, id: WorldId, b: &Buffer) -> Result<()> {
    let mut add = tx.prepare_cached(
        "INSERT INTO events(world,seq,tick,cell,kind,payload) VALUES(?,?,?,?,?,?)",
    )?;
    for e in &b.events {
        add.execute(params![
            id,
            e.seq,
            e.tick,
            e.cell,
            e.kind,
            serde_json::to_string(e)?
        ])?;
    }
    let mut point =
        tx.prepare_cached("INSERT OR REPLACE INTO daily(world,tick,summary) VALUES(?,?,?)")?;
    for row in &b.points {
        point.execute(params![id, row.tick, serde_json::to_string(row)?])?;
    }
    Ok(())
}
impl Store {
    pub fn open(path: impl AsRef<Path>) -> Result<Self> {
        let path = path.as_ref();
        if let Some(dir) = path.parent().filter(|p| !p.as_os_str().is_empty()) {
            std::fs::create_dir_all(dir)?;
        }
        let db = Connection::open(path)?;
        db.busy_timeout(Duration::from_secs(8))?;
        let version: i64 = db.query_row("PRAGMA user_version", [], |row| row.get(0))?;
        ensure!(
            version == 0 || version == 1,
            "Unbekannte Datenbankversion {version}"
        );
        db.execute_batch(include_str!("schema.sql"))?;
        Ok(Self(Arc::new(Mutex::new(db))))
    }
    fn conn(&self) -> Result<MutexGuard<'_, Connection>> {
        self.0
            .lock()
            .map_err(|_| anyhow::anyhow!("Datenbanksperre beschädigt"))
    }
    pub fn catalog(&self) -> Result<Vec<Catalog>> {
        let db = self.conn()?;
        let mut q=db.prepare("SELECT id,name,config,summary,archived,parent,fork_tick,created,changed FROM worlds ORDER BY id DESC")?;
        let mut rows = q.query([])?;
        let mut list = Vec::new();
        while let Some(r) = rows.next()? {
            let raw: serde_json::Value = serde_json::from_str(r.get_ref(2)?.as_str()?)?;
            let legacy = raw.get("arithmetic").is_none();
            let mut config: Config = serde_json::from_value(raw)?;
            if legacy {
                config.arithmetic = Arithmetic::Native;
            }
            let seed = config.seed.to_string();
            list.push(Catalog {
                id: r.get(0)?,
                name: r.get(1)?,
                config,
                summary: serde_json::from_str(r.get_ref(3)?.as_str()?)?,
                archived: r.get(4)?,
                parent: r.get(5)?,
                fork_tick: r.get(6)?,
                created: r.get(7)?,
                changed: r.get(8)?,
                speed: 0,
                hz: 0.,
                error: None,
                seed,
            });
        }
        Ok(list)
    }
    pub fn create(&self, name: &str, c: Config) -> Result<(WorldId, State)> {
        validate_name(name)?;
        let s = State::from_world(World::new(c)?);
        let id = self.insert(name, &s, None, &Buffer::default())?;
        Ok((id, s))
    }
    fn insert(
        &self,
        name: &str,
        s: &State,
        parent: Option<WorldId>,
        changes: &Buffer,
    ) -> Result<WorldId> {
        let name = validate_name(name)?;
        let packed = Packed::encode(s)?;
        let summary = serde_json::to_string(&s.summary())?;
        let mut db = self.conn()?;
        let tx = db.transaction()?;
        let tick = s.world.tick;
        tx.execute(
            "INSERT INTO worlds(name,config,summary,parent,fork_tick) VALUES(?,?,?,?,?)",
            params![
                name,
                serde_json::to_string(&s.world.config)?,
                summary,
                parent,
                parent.map(|_| tick)
            ],
        )?;
        let id = tx.last_insert_rowid();
        if let Some(from) = parent {
            tx.execute("INSERT INTO events SELECT ?1,seq,tick,cell,kind,payload FROM events WHERE world=?2 AND tick<=?3",
                params![id,from,tick])?;
            tx.execute(
                "INSERT INTO daily SELECT ?1,tick,summary FROM daily WHERE world=?2 AND tick<=?3",
                params![id, from, tick],
            )?;
            flush(&tx, id, changes)?;
        } else {
            tx.execute("INSERT INTO daily VALUES(?,0,?)", params![id, summary])?;
        }
        save_tx(
            &tx,
            id,
            s,
            "initial",
            if parent.is_some() {
                "Abzweig"
            } else {
                "Ausgangszustand"
            },
            &packed,
        )?;
        tx.commit()?;
        Ok(id)
    }
    pub fn checkpoint(
        &self,
        id: WorldId,
        state: &State,
        b: &mut Buffer,
        kind: &str,
        label: &str,
    ) -> Result<i64> {
        let label = validate_name(label)?;
        let packed = Packed::encode(state)?;
        let mut db = self.conn()?;
        let tx = db.transaction()?;
        ensure!(
            tx.execute(
                "UPDATE worlds SET summary=?,changed=CURRENT_TIMESTAMP WHERE id=? AND archived=0",
                params![serde_json::to_string(&state.summary())?, id]
            )? == 1,
            "Welt fehlt oder ist archiviert"
        );
        flush(&tx, id, b)?;
        let key = save_tx(&tx, id, state, kind, label, &packed)?;
        tx.commit()?;
        b.clear();
        Ok(key)
    }
    pub fn list_saves(&self, id: WorldId) -> Result<Vec<Save>> {
        let db = self.conn()?;
        let mut q=db.prepare("SELECT id,tick,kind,label,created,length(bytes),hash,model FROM saves WHERE world=? ORDER BY id DESC")?;
        let rows = q.query_map([id], |r| {
            Ok(Save {
                id: r.get(0)?,
                tick: r.get(1)?,
                kind: r.get(2)?,
                label: r.get(3)?,
                created: r.get(4)?,
                size: r.get(5)?,
                hash: r.get(6)?,
                model: r.get(7)?,
            })
        })?;
        Ok(rows.collect::<rusqlite::Result<Vec<_>>>()?)
    }
    pub fn load(&self, id: WorldId, save: Option<i64>) -> Result<(State, bool)> {
        let row:Option<(u32,String,Vec<u8>,String,bool)>=self.conn()?.query_row(
            "SELECT s.format,s.model,s.bytes,s.hash,w.archived FROM saves s JOIN worlds w ON w.id=s.world WHERE s.world=?1 AND (?2 IS NULL OR s.id=?2) ORDER BY s.id DESC LIMIT 1",params![id,save],
            |r|Ok((r.get(0)?,r.get(1)?,r.get(2)?,r.get(3)?,r.get(4)?))).optional()?;
        let Some((format, model, bytes, hash, archived)) = row else {
            bail!("Welt oder Spielstand wurde nicht gefunden");
        };
        ensure!(
            (format == FORMAT && model == MODEL) || (format == 1 && model == LEGACY_MODEL),
            "Spielstand erfordert Modell {model}, Format {format}"
        );
        let state = Packed { bytes, hash }.decode()?;
        ensure!(
            state.world.config.arithmetic.model() == model,
            "Falsche Modellkennung"
        );
        Ok((state, archived))
    }
    pub fn branch(
        &self,
        source: WorldId,
        save: Option<i64>,
        name: &str,
        changes: &serde_json::Value,
    ) -> Result<(WorldId, State)> {
        let (mut state, _) = self.load(source, save)?;
        let b = crate::codec::intervene(&mut state, changes)?;
        let id = self.insert(name, &state, Some(source), &b)?;
        Ok((id, state))
    }
    pub fn rename(&self, id: WorldId, name: &str) -> Result<()> {
        ensure!(
            self.conn()?.execute(
                "UPDATE worlds SET name=?,changed=CURRENT_TIMESTAMP WHERE id=?",
                params![validate_name(name)?, id]
            )? == 1,
            "Welt fehlt"
        );
        Ok(())
    }
    pub fn archive(&self, id: WorldId, value: bool) -> Result<()> {
        ensure!(
            self.conn()?.execute(
                "UPDATE worlds SET archived=?,changed=CURRENT_TIMESTAMP WHERE id=?",
                params![value, id]
            )? == 1,
            "Welt fehlt"
        );
        Ok(())
    }
    pub fn events(
        &self,
        id: WorldId,
        b: &Buffer,
        before: u64,
        kind: &str,
        limit: usize,
    ) -> Result<Vec<Entry>> {
        self.filtered_events(id, b, before, kind, limit, &EventFilter::default())
    }
    /// Pending records follow the entire committed prefix. No overlap, no duplicate page edge.
    pub fn filtered_events(
        &self,
        id: WorldId,
        b: &Buffer,
        before: u64,
        kind: &str,
        limit: usize,
        query: &EventFilter,
    ) -> Result<Vec<Entry>> {
        let cap = i64::MAX as u64;
        let before = before.min(cap);
        let after = query.after.min(cap);
        let from = query.from.min(cap);
        let through = query.through.unwrap_or(cap).min(cap);
        ensure!(from <= through, "Ungültiger Chronikzeitraum");
        let matches = |e: &&Entry| {
            e.seq > after
                && e.seq < before
                && (from..=through).contains(&e.tick)
                && (kind.is_empty() || e.kind == kind)
                && query.person.is_none_or(|id| e.people.contains(&id))
        };
        let mut list = Vec::new();
        if !query.ascending {
            list.extend(b.events.iter().rev().filter(matches).take(limit).cloned());
        }
        if list.len() < limit {
            let db = self.conn()?;
            // Only fixed clauses are substituted. Data values stay bound parameters.
            let order = if query.ascending { "ASC" } else { "DESC" };
            let kind_match = if kind.is_empty() { "?3=''" } else { "kind=?3" };
            let sql=format!("SELECT payload FROM events WHERE world=?1 AND seq<?2 AND {kind_match}
                AND seq>?4 AND tick BETWEEN ?5 AND ?6
                AND (?7 IS NULL OR EXISTS (SELECT 1 FROM json_each(events.payload, '$.people') WHERE value=?7))
                ORDER BY tick {order}, seq {order} LIMIT ?8");
            let mut q = db.prepare_cached(&sql)?;
            let mut rows = q.query(params![
                id,
                before,
                kind,
                after,
                from,
                through,
                query.person,
                limit - list.len()
            ])?;
            while let Some(r) = rows.next()? {
                list.push(serde_json::from_str(r.get_ref(0)?.as_str()?)?);
            }
        }
        if query.ascending {
            list.extend(
                b.events
                    .iter()
                    .filter(matches)
                    .take(limit - list.len())
                    .cloned(),
            );
        }
        Ok(list)
    }
    pub fn points(&self, id: WorldId, b: &Buffer, limit: usize) -> Result<Vec<Summary>> {
        let db = self.conn()?;
        let mut q = db.prepare_cached(
            "SELECT summary FROM daily WHERE world=?1 ORDER BY tick DESC LIMIT ?2",
        )?;
        let mut rows = q.query(params![id, limit.saturating_sub(b.points.len())])?;
        let mut out = Vec::new();
        while let Some(r) = rows.next()? {
            out.push(serde_json::from_str(r.get_ref(0)?.as_str()?)?);
        }
        out.reverse();
        out.extend_from_slice(&b.points[b.points.len().saturating_sub(limit)..]);
        Ok(out)
    }
    /// Cover the entire timeline with at most limit measured days, preserving the
    /// first week at daily resolution for early attrition when space permits.
    pub fn timeline(&self, id: WorldId, b: &Buffer, limit: usize) -> Result<Vec<Summary>> {
        ensure!(limit > 0, "Mindestens ein Messpunkt erforderlich");
        let db = self.conn()?;
        let end: u64 = match b.points.last() {
            Some(pt) => pt.tick,
            None => db.query_row(
                "SELECT tick FROM daily WHERE world=?1 ORDER BY tick DESC LIMIT 1",
                [id],
                |r| r.get(0),
            )?,
        };
        let last = end / crate::config::HOURS;
        if last < limit as u64 || limit == 1 {
            drop(db);
            return self.points(id, b, limit);
        }
        let mut query =
            db.prepare_cached("SELECT summary FROM daily WHERE world=?1 AND tick=?2")?;
        let mut out = Vec::with_capacity(limit);
        let full = limit as u64 - 1;
        let head = if limit >= 12 { 7 } else { 0 };
        for i in 0..=full {
            let day = if i < head {
                i
            } else {
                head + ((i - head) as u128 * (last - head) as u128 / (full - head) as u128) as u64
            };
            let tick = day * crate::config::HOURS;
            if let Ok(index) = b.points.binary_search_by_key(&tick, |p| p.tick) {
                out.push(b.points[index].clone());
            } else {
                let value: String = query.query_row(params![id, tick], |r| r.get(0))?;
                out.push(serde_json::from_str(&value)?);
            }
        }
        Ok(out)
    }
    pub fn report(
        &self,
        id: WorldId,
        b: &Buffer,
        s: &State,
        period: &str,
        at: u64,
    ) -> Result<Report> {
        ensure!(at <= s.world.tick, "Zeitraum liegt in der Zukunft");
        let c = &s.world.config;
        let (from, to) = period_bounds(at, period, c.year())
            .context("Zeitraum muss day, year oder century sein")?;
        let read = |tick: u64| -> Result<Summary> {
            if tick == s.world.tick {
                return Ok(s.summary());
            }
            if let Some(pt) = b.points.iter().find(|pt| pt.tick == tick) {
                return Ok(pt.clone());
            }
            let raw: String = self.conn()?.query_row(
                "SELECT summary FROM daily WHERE world=? AND tick=?",
                params![id, tick],
                |r| r.get(0),
            )?;
            Ok(serde_json::from_str(&raw)?)
        };
        Ok(s.narrative(&read(from)?, &read(to.min(s.world.tick))?, period))
    }
    pub fn bytes(&self, id: WorldId) -> Result<(u64, u64, u64)> {
        Ok(self.conn()?.query_row("SELECT (SELECT coalesce(sum(length(bytes)),0) FROM saves WHERE world=?1),(SELECT coalesce(sum(length(CAST(payload AS BLOB))),0) FROM events WHERE world=?1),(SELECT coalesce(sum(length(CAST(summary AS BLOB))),0) FROM daily WHERE world=?1)",[id],|r|Ok((r.get(0)?,r.get(1)?,r.get(2)?)))?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::world::Runtime;
    fn small() -> Config {
        Config {
            size: 64,
            population: 40,
            ..Config::default()
        }
    }
    #[test]
    fn chronicle_filters_cross_the_committed_boundary_in_both_directions() -> Result<()> {
        let db = Store::open(":memory:")?;
        let (id, mut state) = db.create("Fenster", small())?;
        let mut b = Buffer::default();
        let mut rt = Runtime::default();
        for _ in 0..48 {
            state.step(&mut rt, &mut b);
        }
        let mut source = b.events.clone();
        let pivot = source.last().unwrap().seq;
        db.checkpoint(id, &state, &mut b, "manual", "Grenze")?;
        for _ in 0..48 {
            state.step(&mut rt, &mut b);
        }
        source.extend_from_slice(&b.events);
        assert!(source.last().unwrap().seq > pivot + 2);
        let mut query = EventFilter {
            ascending: true,
            after: pivot - 2,
            ..EventFilter::default()
        };
        let ids = |q: &EventFilter, before: u64, kind: &str, limit: usize| {
            db.filtered_events(id, &b, before, kind, limit, q)
                .unwrap()
                .iter()
                .map(|e| e.seq)
                .collect::<Vec<_>>()
        };
        assert_eq!(
            ids(&query, pivot + 3, "", 8),
            [pivot - 1, pivot, pivot + 1, pivot + 2]
        );
        query.ascending = false;
        assert_eq!(ids(&query, pivot + 3, "", 3), [pivot + 2, pivot + 1, pivot]);
        let event = source
            .iter()
            .find(|e| e.tick > 5 && e.tick < 46 && !e.people.is_empty())
            .unwrap();
        let person = event.people[0];
        let query = EventFilter {
            from: event.tick,
            through: Some(88),
            person: Some(person),
            ascending: true,
            ..Default::default()
        };
        for kind in ["", event.kind.as_str()] {
            let expected: Vec<_> = source
                .iter()
                .filter(|e| {
                    (event.tick..=88).contains(&e.tick)
                        && e.people.contains(&person)
                        && (kind.is_empty() || kind == e.kind)
                })
                .map(|e| e.seq)
                .collect();
            assert!(!expected.is_empty());
            assert_eq!(ids(&query, u64::MAX, kind, 500), expected);
        }
        Ok(())
    }

    #[test]
    fn full_timeline_preserves_early_days_and_unflushed_points() -> Result<()> {
        let store = Store::open(":memory:")?;
        let (id, mut state) = store.create(
            "Verlauf",
            Config {
                size: 32,
                population: 0,
                ..small()
            },
        )?;
        let mut b = Buffer::default();
        let mut rt = Runtime::default();
        for hour in 1..=2401 {
            state.step(&mut rt, &mut b);
            if hour == 1700 {
                store.checkpoint(id, &state, &mut b, "manual", "Mitte")?;
            }
        }
        let ticks = |n| {
            store
                .timeline(id, &b, n)
                .unwrap()
                .into_iter()
                .map(|p| p.tick)
                .collect::<Vec<_>>()
        };
        assert_eq!(ticks(1), [2400]);
        assert_eq!(ticks(2), [0, 2400]);
        assert_eq!(
            ticks(12),
            [0, 24, 48, 72, 96, 120, 144, 168, 720, 1272, 1824, 2400]
        );
        assert_eq!(ticks(102).len(), 101);
        assert!(ticks(101).windows(2).all(|pair| pair[1] - pair[0] == 24));
        let report = store.report(id, &b, &state, "day", 2400)?;
        assert_eq!(
            (report.from, report.to, report.incomplete),
            (2376, 2400, false)
        );
        let report = store.report(id, &b, &state, "year", 2401)?;
        assert_eq!(
            (report.from, report.to, report.incomplete),
            (2304, 2401, true)
        );
        Ok(())
    }
    #[test]
    fn sqlite_resume_and_past_branch() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("genesis.db");
        let db = Store::open(&path).unwrap();
        let (id, mut state) = db.create("Hain", small()).unwrap();
        let mut b = Buffer::default();
        let mut rt = Runtime::default();
        for _ in 0..55 {
            state.step(&mut rt, &mut b);
        }
        let key = db
            .checkpoint(id, &state, &mut b, "manual", "Tag 3")
            .unwrap();
        assert!(b.events.is_empty());
        let first = state.world.digest();
        for _ in 0..41 {
            state.step(&mut rt, &mut b);
        }
        db.checkpoint(id, &state, &mut b, "auto", "Automatik")
            .unwrap();
        drop(db);
        let db = Store::open(path).unwrap();
        let (copy, mut alt) = db
            .branch(id, Some(key), "Farn", &serde_json::Value::Null)
            .unwrap();
        assert_eq!(alt.world.digest(), first);
        assert!(
            db.events(copy, &b, u64::MAX, "", 1000)
                .unwrap()
                .iter()
                .all(|e| e.tick <= 55)
        );
        assert_eq!(db.report(id, &b, &state, "day", 30).unwrap().to, 48);
        assert!(!db.report(id, &b, &state, "day", 96).unwrap().incomplete);
        assert!(db.report(id, &b, &state, "century", 96).unwrap().incomplete);
        for _ in 0..41 {
            alt.step(&mut rt, &mut b);
        }
        assert_eq!(alt.world.digest(), state.world.digest());
        assert_eq!(
            bincode::serialize(&alt.observer).unwrap(),
            bincode::serialize(&state.observer).unwrap()
        );
        db.checkpoint(copy, &alt, &mut b, "resume", "Pause")
            .unwrap();
        db.archive(id, true).unwrap();
        let (source, archived) = db.load(id, None).unwrap();
        assert!(archived);
        assert_eq!(state.world.digest(), source.world.digest());
        let (mutated, state2) = db
            .branch(
                id,
                None,
                "Ohne Sprache",
                &serde_json::json!({"communication":false}),
            )
            .unwrap();
        assert!(!state2.world.config.communication);
        assert_eq!(
            db.events(mutated, &b, u64::MAX, "Eingriff", 1)
                .unwrap()
                .len(),
            1
        );
        assert_eq!(db.catalog().unwrap().len(), 3);
        assert!(!db.load(copy, None).unwrap().1);
        assert!(
            db.branch(id, None, "Falsch", &serde_json::json!({"seed":17}))
                .is_err()
        );
    }
    #[test]
    fn reject_corruption_and_preserve_pending_on_failure() {
        let db = Store::open(":memory:").unwrap();
        let (id, mut s) = db.create("Test", small()).unwrap();
        let mut blob = Packed::encode(&s).unwrap();
        blob.bytes[4] ^= 1;
        assert!(blob.decode().is_err());
        let mut b = Buffer::default();
        let mut rt = Runtime::default();
        for _ in 0..48 {
            s.step(&mut rt, &mut b);
        }
        db.archive(id, true).unwrap();
        assert!(db.checkpoint(id, &s, &mut b, "auto", "Test").is_err());
        assert_eq!(b.points.len(), 2);
        db.archive(id, false).unwrap();
        db.checkpoint(id, &s, &mut b, "auto", "Test").unwrap();
        assert_eq!(db.points(id, &b, 10).unwrap().len(), 3);
    }
}
