//! One worker per running world. Persisted, paused worlds may leave RAM.
use crate::{
    config::Config,
    observer::{Buffer, State},
    storage::{Catalog, Store, WorldId},
    world::Runtime,
};
use anyhow::{Context, Result, ensure};
use std::{
    collections::BTreeMap,
    sync::{
        Arc, Mutex, RwLock, RwLockReadGuard,
        atomic::{AtomicBool, Ordering},
    },
    thread,
    time::{Duration, Instant},
};
pub struct Live {
    pub state: State,
    pub buffer: Buffer,
    pub speed: i32,
    pub hz: f64,
    pub error: Option<String>,
    pub archived: bool,
    runtime: Runtime,
    dirty: bool,
    worker: bool,
    touched: Instant,
}
impl Live {
    fn new(state: State, archived: bool) -> Self {
        Self {
            state,
            buffer: Buffer::default(),
            speed: 0,
            hz: 0.,
            error: None,
            archived,
            dirty: false,
            worker: false,
            runtime: Runtime::default(),
            touched: Instant::now(),
        }
    }
    fn persist(&mut self, db: &Store, id: WorldId, kind: &str, label: &str) -> Result<i64> {
        let key = db.checkpoint(id, &self.state, &mut self.buffer, kind, label)?;
        self.dirty = false;
        self.error = None;
        Ok(key)
    }
    fn step(&mut self, db: &Store, id: WorldId) -> Result<()> {
        self.state.step(&mut self.runtime, &mut self.buffer);
        self.dirty = true;
        if self
            .state
            .world
            .tick
            .is_multiple_of(self.state.world.config.autosave)
        {
            self.persist(db, id, "auto", "Automatisch")?;
        }
        Ok(())
    }
    fn pause(&mut self, db: &Store, id: WorldId) -> Result<()> {
        self.speed = 0;
        self.hz = 0.;
        if self.dirty {
            self.persist(db, id, "resume", "Fortsetzen")?;
        }
        Ok(())
    }
}
type Session = Arc<Mutex<Live>>;
#[derive(Clone)]
pub struct Engine {
    pub db: Store,
    pool: Arc<Mutex<BTreeMap<WorldId, Session>>>,
    // Commands share this read lock. A shutdown excludes new mutations until
    // every dirty world has been checkpointed or a recoverable error is reported.
    commands: Arc<RwLock<()>>,
    pub closing: Arc<AtomicBool>,
}
fn poisoned<T>(_: std::sync::PoisonError<T>) -> anyhow::Error {
    anyhow::anyhow!("Interne Sperre nicht verfügbar")
}
impl Engine {
    pub fn new(db: Store) -> Self {
        Self {
            db,
            pool: Default::default(),
            commands: Default::default(),
            closing: Default::default(),
        }
    }
    fn command(&self) -> Result<RwLockReadGuard<'_, ()>> {
        let guard = self.commands.read().map_err(poisoned)?;
        ensure!(
            !self.closing.load(Ordering::Acquire),
            "GENESIS wird beendet"
        );
        Ok(guard)
    }
    fn attach(&self, id: WorldId) -> Result<Session> {
        let mut pool = self.pool.lock().map_err(poisoned)?;
        if let Some(live) = pool.get(&id) {
            return Ok(live.clone());
        }
        let (state, archived) = self.db.load(id, None)?;
        let live = Arc::new(Mutex::new(Live::new(state, archived)));
        pool.insert(id, live.clone());
        Ok(live)
    }
    pub fn access<T>(&self, id: WorldId, f: impl FnOnce(&Live) -> Result<T>) -> Result<T> {
        let s = self.attach(id)?;
        let mut live = s.lock().map_err(poisoned)?;
        live.touched = Instant::now();
        f(&live)
    }
    /// Compare archived or inactive histories without allocating their terrain and population.
    pub fn history(
        &self,
        id: WorldId,
        limit: usize,
        entire: bool,
    ) -> Result<Vec<crate::observer::Summary>> {
        let read = |b: &Buffer| {
            if entire {
                self.db.timeline(id, b, limit)
            } else {
                self.db.points(id, b, limit)
            }
        };
        let session = self.pool.lock().map_err(poisoned)?.get(&id).cloned();
        if let Some(s) = session {
            let live = s.lock().map_err(poisoned)?;
            read(&live.buffer)
        } else {
            read(&Buffer::default())
        }
    }
    pub fn prune(&self, idle: Duration) -> Result<()> {
        self.pool.lock().map_err(poisoned)?.retain(|_, s| {
            if Arc::strong_count(s) > 1 {
                return true;
            }
            let Ok(live) = s.try_lock() else {
                return true;
            };
            live.worker || live.dirty || live.speed != 0 || live.touched.elapsed() < idle
        });
        Ok(())
    }
    pub fn catalog(&self) -> Result<Vec<Catalog>> {
        let mut rows = self.db.catalog()?;
        let pool = self.pool.lock().map_err(poisoned)?.clone();
        for row in &mut rows {
            if let Some(s) = pool.get(&row.id) {
                let l = s.lock().map_err(poisoned)?;
                row.summary = l.state.summary();
                row.speed = l.speed;
                row.hz = l.hz;
                row.error = l.error.clone();
                row.archived = l.archived;
            }
        }
        Ok(rows)
    }
    pub fn create(&self, name: &str, c: Config) -> Result<WorldId> {
        let _command = self.command()?;
        let (id, _) = self.db.create(name, c)?;
        Ok(id)
    }
    pub fn rename(&self, id: WorldId, name: &str) -> Result<()> {
        let _command = self.command()?;
        self.db.rename(id, name)
    }
    pub fn branch(
        &self,
        id: WorldId,
        save: Option<i64>,
        name: &str,
        changes: &serde_json::Value,
    ) -> Result<WorldId> {
        let _command = self.command()?;
        // A historical checkpoint can be recovered independently of a damaged newest save.
        if save.is_some() {
            return self.db.branch(id, save, name, changes).map(|(new, _)| new);
        }
        let source = self.attach(id)?;
        let mut live = source.lock().map_err(poisoned)?;
        if live.dirty {
            live.persist(&self.db, id, "resume", "Fortsetzen")?;
        }
        let (new, _) = self.db.branch(id, save, name, changes)?;
        Ok(new)
    }
    pub fn save(&self, id: WorldId, label: &str) -> Result<i64> {
        let _command = self.command()?;
        let s = self.attach(id)?;
        let mut live = s.lock().map_err(poisoned)?;
        ensure!(!live.archived, "Archivierte Welt bitte zuerst reaktivieren");
        live.persist(&self.db, id, "manual", label)
    }
    pub fn step(&self, id: WorldId) -> Result<u64> {
        let _command = self.command()?;
        let s = self.attach(id)?;
        let mut live = s.lock().map_err(poisoned)?;
        ensure!(
            !live.archived && live.speed == 0,
            "Einzelschritt erfordert eine pausierte, aktive Welt"
        );
        live.touched = Instant::now();
        live.step(&self.db, id)?;
        live.pause(&self.db, id)?;
        Ok(live.state.world.tick)
    }
    /// Bounded chunks for a client-driven, cancelable reconstruction. A stale
    /// or retried command cannot advance the same segment a second time.
    pub fn advance(&self, id: WorldId, from: u64, hours: u32) -> Result<u64> {
        let _command = self.command()?;
        ensure!(
            (1..=128).contains(&hours),
            "Abschnitt muss 1 bis 128 Stunden lang sein"
        );
        let s = self.attach(id)?;
        let mut live = s.lock().map_err(poisoned)?;
        ensure!(
            !live.archived && live.speed == 0 && live.state.world.tick == from,
            "Stand der Welt hat sich geändert"
        );
        live.touched = Instant::now();
        for _ in 0..hours {
            if let Err(e) = live.step(&self.db, id) {
                live.error = Some(format!("Speichern fehlgeschlagen: {e}"));
                return Err(e);
            }
        }
        Ok(live.state.world.tick)
    }
    pub fn archive(&self, id: WorldId, value: bool) -> Result<()> {
        let _command = self.command()?;
        let s = self.attach(id)?;
        let mut live = s.lock().map_err(poisoned)?;
        live.pause(&self.db, id)?;
        self.db.archive(id, value)?;
        live.archived = value;
        Ok(())
    }
    pub fn speed(&self, id: WorldId, speed: i32) -> Result<()> {
        let _command = self.command()?;
        ensure!(
            matches!(speed, -1 | 0 | 1 | 5 | 20 | 100),
            "Geschwindigkeit muss −1, 0, 1, 5, 20 oder 100 sein"
        );
        let s = self.attach(id)?;
        let mut live = s.lock().map_err(poisoned)?;
        if speed == 0 {
            return live.pause(&self.db, id);
        }
        ensure!(
            !self.closing.load(Ordering::Acquire) && !live.archived,
            "Start gerade nicht möglich"
        );
        live.speed = speed;
        live.touched = Instant::now();
        if !live.worker {
            let engine = self.clone();
            let channel = s.clone();
            let spawn = thread::Builder::new()
                .name(format!("world-{id}"))
                .spawn(move || engine.run_worker(id, channel));
            if spawn.is_err() {
                live.speed = 0;
            }
            spawn.context("Simulations-Thread konnte nicht starten")?;
            live.worker = true;
        }
        Ok(())
    }
    fn run_worker(self, id: WorldId, s: Session) {
        let mut rate = Instant::now();
        let mut ticks = 0;
        let mut next = Instant::now();
        let mut previous = 0;
        loop {
            let Ok(mut live) = s.lock() else { return };
            let speed = live.speed;
            if speed == 0 || self.closing.load(Ordering::Acquire) {
                live.worker = false;
                return;
            }
            if previous != speed {
                next = Instant::now();
                previous = speed;
                rate = next;
                ticks = 0;
            }
            if speed > 0 && next > Instant::now() {
                let wait = next
                    .saturating_duration_since(Instant::now())
                    .min(Duration::from_millis(16));
                drop(live);
                thread::sleep(wait);
                continue;
            }
            let start = Instant::now();
            loop {
                if let Err(e) = live.step(&self.db, id) {
                    live.error = Some(format!("Automatisches Speichern fehlgeschlagen: {e}"));
                    live.speed = 0;
                    live.hz = 0.;
                    live.worker = false;
                    return;
                }
                ticks += 1;
                if speed > 0 || start.elapsed() >= Duration::from_millis(9) {
                    break;
                }
            }
            if speed > 0 {
                let interval = Duration::from_secs_f64(1. / speed as f64);
                next = (next + interval).max(Instant::now());
            }
            if rate.elapsed() >= Duration::from_secs(1) {
                live.hz = ticks as f64 / rate.elapsed().as_secs_f64();
                ticks = 0;
                rate = Instant::now();
            }
            drop(live);
            if speed < 0 {
                thread::yield_now();
            }
        }
    }
    pub fn shutdown(&self) -> Result<()> {
        let _exclusive = self.commands.write().map_err(poisoned)?;
        let all = self.pool.lock().map_err(poisoned)?.clone();
        let mut errors = Vec::new();
        for (id, s) in all {
            match s.lock() {
                Ok(mut live) => {
                    if let Err(e) = live.pause(&self.db, id) {
                        live.error = Some(format!("Speichern fehlgeschlagen: {e}"));
                        errors.push(format!("{id}: {e}"));
                    }
                }
                Err(_) => errors.push(format!("Welt {id} nicht verfügbar")),
            }
        }
        ensure!(
            errors.is_empty(),
            "Nicht gespeicherte Welten: {}",
            errors.join(", ")
        );
        self.closing.store(true, Ordering::Release);
        Ok(())
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn replay_chunks_reject_stale_requests_and_respect_archives() -> Result<()> {
        let engine = Engine::new(Store::open(":memory:")?);
        let id = engine.create(
            "Probe",
            Config {
                size: 32,
                population: 4,
                autosave: 12,
                ..Default::default()
            },
        )?;
        assert!(engine.advance(id, 0, 129).is_err());
        assert_eq!(engine.advance(id, 0, 25)?, 25);
        assert!(engine.advance(id, 0, 25).is_err());
        assert_eq!(engine.db.load(id, None)?.0.world.tick, 24);
        engine.archive(id, true)?;
        assert_eq!(engine.db.load(id, None)?.0.world.tick, 25);
        assert!(engine.advance(id, 25, 1).is_err());
        Ok(())
    }

    #[test]
    fn failed_shutdown_keeps_dirty_world_open_for_retry() -> Result<()> {
        let engine = Engine::new(Store::open(":memory:")?);
        let id = engine.create(
            "Probe",
            Config {
                size: 32,
                population: 5,
                ..Default::default()
            },
        )?;
        let session = engine.attach(id)?;
        session.lock().unwrap().step(&engine.db, id)?;
        // Model a rejected DB update without touching a real user database.
        engine.db.archive(id, true)?;
        assert!(engine.shutdown().is_err());
        assert!(!engine.closing.load(Ordering::Acquire));
        drop(session);
        engine.prune(Duration::ZERO)?;
        engine.access(id, |l| {
            assert!(l.dirty && l.error.is_some());
            assert_eq!(l.state.world.tick, 1);
            Ok(())
        })?;
        engine.db.archive(id, false)?;
        engine.shutdown()?;
        assert_eq!(engine.db.load(id, None)?.0.world.tick, 1);
        assert!(engine.step(id).is_err());
        Ok(())
    }

    #[test]
    fn history_reads_do_not_pin_dormant_worlds() {
        let engine = Engine::new(Store::open(":memory:").unwrap());
        for n in 0..16 {
            let id = engine
                .create(
                    &format!("Nr. {n}"),
                    Config {
                        size: 32,
                        population: 0,
                        ..Config::default()
                    },
                )
                .unwrap();
            assert_eq!(engine.history(id, 20, true).unwrap().len(), 1);
        }
        assert!(engine.pool.lock().unwrap().is_empty());
    }
    #[test]
    fn parallel_runs_pause_archive_evict_and_resume() {
        let engine = Engine::new(Store::open(":memory:").unwrap());
        let c = Config {
            size: 48,
            population: 15,
            autosave: 20,
            ..Config::default()
        };
        let a = engine.create("A", c.clone()).unwrap();
        let b = engine.create("B", c).unwrap();
        engine.speed(a, 100).unwrap();
        engine.speed(b, 100).unwrap();
        let until = Instant::now() + Duration::from_secs(5);
        let at = |id| engine.access(id, |l| Ok(l.state.world.tick)).unwrap();
        while at(a) < 22 || at(b) < 22 {
            assert!(Instant::now() < until);
            thread::sleep(Duration::from_millis(5));
        }
        engine.speed(a, 0).unwrap();
        let frozen = at(a);
        let old = at(b);
        while at(b) <= old + 2 {
            assert!(Instant::now() < until);
            thread::sleep(Duration::from_millis(6));
        }
        assert_eq!(frozen, at(a));
        assert!(engine.step(b).is_err());
        assert_eq!(engine.step(a).unwrap(), frozen + 1);
        assert!(
            engine
                .db
                .list_saves(a)
                .unwrap()
                .iter()
                .any(|s| s.kind == "auto")
        );
        engine.archive(b, true).unwrap();
        assert!(engine.speed(b, 5).is_err());
        engine.archive(b, false).unwrap();
        engine.prune(Duration::ZERO).unwrap();
        assert_eq!(at(a), frozen + 1);
        engine.shutdown().unwrap();
    }
}
