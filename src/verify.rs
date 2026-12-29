//! Read-only archive audit. A branch is replayed from its own initial checkpoint.
//! The inherited prefix is checked structurally but is not simulated a second time.
use super::*;
use crate::{config::HOURS, world::Runtime};
use rusqlite::OpenFlags;
use std::io::{BufWriter, Write};

#[derive(Debug, Serialize)]
pub struct Verification {
    pub id: WorldId,
    pub name: String,
    pub start: u64,
    pub end: u64,
    pub checkpoints: usize,
    pub events: u64,
    pub daily_rows: u64,
    pub replayed_hours: Option<u64>,
    pub state_hash: String,
}

pub fn verify_database(
    path: &Path,
    filter: Option<WorldId>,
    replay: bool,
) -> Result<Vec<Verification>> {
    let conn = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)
        .context("Datenbank zum Lesen öffnen")?;
    conn.busy_timeout(Duration::from_secs(8))?;
    conn.execute_batch("PRAGMA query_only=ON; BEGIN DEFERRED;")?;
    let version: u32 = conn.query_row("PRAGMA user_version", [], |row| row.get(0))?;
    ensure!(version == 1, "Unbekannte Datenbankversion {version}");
    let status: String = conn.query_row("PRAGMA integrity_check", [], |row| row.get(0))?;
    ensure!(status == "ok", "SQLite meldet {status}");
    ensure!(
        !conn.prepare("PRAGMA foreign_key_check")?.exists([])?,
        "Verwaister Fremdschlüssel"
    );
    let store = Store(Arc::new(Mutex::new(conn)));
    let mut verified = Vec::new();
    for row in store.catalog()? {
        if filter.is_some_and(|id| id != row.id) {
            continue;
        }
        verified.push(
            check(&store, &row, replay)
                .with_context(|| format!("Welt {} ({})", row.id, row.name))?,
        );
    }
    ensure!(
        filter.is_none() || !verified.is_empty(),
        "Welt nicht gefunden"
    );
    Ok(verified)
}

fn check(store: &Store, row: &Catalog, replay: bool) -> Result<Verification> {
    let id = row.id;
    let start = row.fork_tick.unwrap_or(0);
    let mut saves = store.list_saves(id)?;
    saves.reverse();
    ensure!(
        saves
            .first()
            .is_some_and(|s| s.kind == "initial" && s.tick == start),
        "Ausgangsstand fehlt"
    );
    let end = row.summary.tick;
    let (events, daily_rows) = check_history(store, row)?;
    let mut rt = Runtime::default();
    let mut buffer = Buffer::default();
    let mut expected = None;
    let mut last = start;
    let mut state_hash = String::new();
    for (i, save) in saves.iter().enumerate() {
        let (state, _) = store
            .load(id, Some(save.id))
            .with_context(|| format!("Speicherstand {} bei h {}", save.id, save.tick))?;
        let w = &state.world;
        ensure!(
            w.tick == save.tick && w.tick >= last && w.config == row.config,
            "Abweichende Zeit oder Konfiguration in Speicherstand {}",
            save.id
        );
        ensure!(
            w.people.windows(2).all(|p| p[0].id < p[1].id)
                && w.people
                    .iter()
                    .all(|p| p.position < w.map.tiles.len()
                        && state.observer.lives.contains_key(&p.id)),
            "Ungültige Bewohner in Stunde {}",
            w.tick
        );
        let seq: u64 = store.conn()?.query_row(
            "SELECT coalesce(max(seq),0) FROM events WHERE world=?1 AND tick<=?2",
            params![id, w.tick],
            |r| r.get(0),
        )?;
        ensure!(
            state.observer.next_event == seq + 1,
            "Ereignisnummer bei h {} stimmt nicht",
            w.tick
        );
        if i + 1 == saves.len() {
            ensure!(
                w.tick == end
                    && serde_json::to_string(&state.summary())?
                        == serde_json::to_string(&row.summary)?,
                "Katalog und letzter Stand weichen ab"
            );
            state_hash = w.digest();
        }
        last = w.tick;
        if replay {
            if let Some(prediction) = &mut expected {
                advance_and_compare(store, id, prediction, w.tick, &mut rt, &mut buffer)?;
                ensure!(
                    digest(prediction)? == digest(&state)?,
                    "Abweichung im vollständigen Zustand bei h {}",
                    w.tick
                );
            } else {
                if row.parent.is_none() {
                    let initial = State::from_world(World::new(row.config.clone())?);
                    ensure!(
                        digest(&initial)? == digest(&state)?,
                        "Ausgangszustand passt nicht zum Seed"
                    );
                }
                if start.is_multiple_of(HOURS) {
                    check_day(&*store.conn()?, id, &state.summary())?;
                }
                expected = Some(state);
            }
        }
    }
    Ok(Verification {
        id,
        name: row.name.clone(),
        start,
        end,
        checkpoints: saves.len(),
        events,
        daily_rows,
        replayed_hours: replay.then_some(end - start),
        state_hash,
    })
}

fn digest(s: &State) -> Result<blake3::Hash> {
    let mut hasher = blake3::Hasher::new();
    let mut writer = BufWriter::with_capacity(128 * 1024, &mut hasher);
    bincode::serialize_into(&mut writer, s)?;
    writer.flush()?;
    drop(writer);
    Ok(hasher.finalize())
}

fn check_history(store: &Store, row: &Catalog) -> Result<(u64, u64)> {
    let db = store.conn()?;
    let mut q =
        db.prepare("SELECT seq,tick,cell,kind,payload FROM events WHERE world=?1 ORDER BY seq")?;
    let mut src = q.query([row.id])?;
    let (mut seq, mut tick) = (0, 0);
    while let Some(r) = src.next()? {
        seq += 1;
        let e: Entry = serde_json::from_str(r.get_ref(4)?.as_str()?)?;
        ensure!(
            e.seq == seq
                && r.get::<_, u64>(0)? == seq
                && e.tick >= tick
                && e.tick <= row.summary.tick
                && e.tick == r.get::<_, u64>(1)?
                && e.cell == r.get::<_, usize>(2)?
                && e.cell < row.config.size.pow(2)
                && e.kind == r.get_ref(3)?.as_str()?
                && e.prior.iter().all(|&p| p > 0 && p < seq),
            "Ungültiges Ereignis bei Nummer {seq}"
        );
        tick = e.tick;
    }
    let mut q = db.prepare("SELECT tick,summary FROM daily WHERE world=?1 ORDER BY tick")?;
    let mut src = q.query([row.id])?;
    let mut days = 0;
    while let Some(r) = src.next()? {
        let s: Summary = serde_json::from_str(r.get_ref(1)?.as_str()?)?;
        ensure!(
            s.tick == days * HOURS
                && s.tick == r.get::<_, u64>(0)?
                && s.alive as u64 + s.totals.deaths
                    == row.config.population as u64 + s.totals.births,
            "Tagesbilanz bei h {} ungültig",
            s.tick
        );
        days += 1;
    }
    ensure!(
        days == row.summary.tick / HOURS + 1,
        "Tagesreihe ist unvollständig"
    );
    Ok((seq, days))
}

fn check_day(db: &Connection, id: WorldId, point: &Summary) -> Result<()> {
    let mut q = db.prepare_cached("SELECT summary FROM daily WHERE world=?1 AND tick=?2")?;
    let data: String = q.query_row(params![id, point.tick], |r| r.get(0))?;
    ensure!(
        data == serde_json::to_string(point)?,
        "Abweichung im Tageswert bei h {}",
        point.tick
    );
    Ok(())
}

fn advance_and_compare(
    store: &Store,
    id: WorldId,
    state: &mut State,
    to: u64,
    rt: &mut Runtime,
    b: &mut Buffer,
) -> Result<()> {
    let db = store.conn()?;
    let mut q = db.prepare(
        "SELECT payload FROM events WHERE world=?1 AND seq>=?2 AND tick<=?3 ORDER BY seq",
    )?;
    let mut events = q.query(params![id, state.observer.next_event, to])?;
    while state.world.tick < to {
        state.step(rt, b);
        for e in &b.events {
            let r = events.next()?.context("Archiviertes Ereignis fehlt")?;
            ensure!(
                r.get_ref(0)?.as_str()? == serde_json::to_string(e)?,
                "Abweichung bei Ereignis {}",
                e.seq
            );
        }
        for day in &b.points {
            check_day(&db, id, day)?;
        }
        b.clear();
    }
    ensure!(
        events.next()?.is_none(),
        "Unvorhergesehenes Ereignis bis h {to}"
    );
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::engine::Engine;

    #[test]
    fn replay_including_a_branch_and_detect_history_damage() -> Result<()> {
        let dir = tempfile::tempdir()?;
        let path = dir.path().join("archive.sqlite");
        assert!(verify_database(&path, None, false).is_err());
        assert!(!path.exists());
        let store = Store::open(&path)?;
        let (id, mut state) = store.create(
            "Quelle",
            Config {
                size: 48,
                population: 60,
                ..Config::default()
            },
        )?;
        let (mut b, mut rt) = (Buffer::default(), Runtime::default());
        for _ in 0..47 {
            state.step(&mut rt, &mut b);
        }
        let good = store.checkpoint(id, &state, &mut b, "manual", "Früh")?;
        state.step(&mut rt, &mut b);
        let last = store.checkpoint(id, &state, &mut b, "manual", "Spät")?;
        let (fork, mut alt) = store.branch(
            id,
            Some(good),
            "Zweig",
            &serde_json::json!({"communication":false}),
        )?;
        for _ in 0..32 {
            alt.step(&mut rt, &mut b);
        }
        store.checkpoint(fork, &alt, &mut b, "manual", "Archiv")?;
        store.archive(fork, true)?;
        let checked = verify_database(&path, None, true)?;
        assert_eq!(checked.len(), 2);
        assert_eq!(checked[0].replayed_hours, Some(32));
        assert_eq!(checked[1].state_hash, state.world.digest());
        store.conn()?.execute("UPDATE events SET payload=json_set(payload,'$.text','verändert') WHERE world=?1 AND seq=1",[fork])?;
        assert!(verify_database(&path, Some(fork), false).is_ok());
        store.conn()?.execute("UPDATE events SET payload=json_set(payload,'$.text','verändert') WHERE world=?1 AND seq=1",[id])?;
        assert!(verify_database(&path, Some(id), true).is_err());
        store
            .conn()?
            .execute("UPDATE saves SET bytes=x'02' WHERE id=?1", [last])?;
        assert!(verify_database(&path, Some(id), false).is_err());
        assert!(store.load(id, None).is_err());
        let recovered = Engine::new(store.clone()).branch(
            id,
            Some(good),
            "Gerettet",
            &serde_json::Value::Null,
        )?;
        assert_eq!(store.load(recovered, None)?.0.world.tick, 47);
        Ok(())
    }
}
