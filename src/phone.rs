//! Explicit, short-lived, read-only view of a single simulation on one selected interface.
use crate::{
    api::{Output, Request, handle},
    config::{Config, MODEL},
    engine::Engine,
    storage::{Store, WorldId},
};
use anyhow::{Context, Result, bail, ensure};
use qrcode::{Color, QrCode};
use serde::Deserialize;
use std::{
    collections::BTreeMap,
    net::{Ipv4Addr, SocketAddr},
    path::Path,
    sync::{
        Arc, Mutex,
        atomic::{AtomicBool, Ordering},
    },
    thread,
    time::{Duration, Instant},
};
use tiny_http::Server;
const TTL: Duration = Duration::from_secs(2 * 60 * 60);

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case", deny_unknown_fields)]
enum Control {
    Status { id: WorldId },
    Start { id: WorldId, address: Ipv4Addr },
    Stop { id: WorldId },
}

fn interfaces() -> Result<BTreeMap<Ipv4Addr, Ipv4Addr>> {
    let mut list = BTreeMap::new();
    for nic in if_addrs::get_if_addrs()? {
        if let if_addrs::IfAddr::V4(v) = nic.addr
            && v.ip.is_private()
            && v.prefixlen > 0
        {
            list.insert(v.ip, v.netmask);
        }
    }
    // Local preview, also used to exercise this pathway without exposing a network listener.
    list.insert(Ipv4Addr::LOCALHOST, Ipv4Addr::BROADCAST);
    Ok(list)
}

pub(crate) struct Grant {
    address: Ipv4Addr,
    mask: Ipv4Addr,
    key: String,
    id: WorldId,
    end: Instant,
    revoked: AtomicBool,
}
impl Grant {
    fn alive(&self) -> bool {
        !self.revoked.load(Ordering::Acquire) && self.end > Instant::now()
    }
    pub fn peer(&self, remote: Option<&SocketAddr>) -> bool {
        let Some(SocketAddr::V4(remote)) = remote else {
            return false;
        };
        let address = *remote.ip();
        self.alive()
            && (address.is_private() || address.is_loopback())
            && (address & self.mask) == (self.address & self.mask)
    }
    pub fn authorize(&self, key: &str) -> Result<()> {
        ensure!(
            self.alive() && key == self.key,
            "Ungültiger oder abgelaufener Leselink"
        );
        Ok(())
    }
    pub fn view(&self, engine: &Engine, req: Request) -> Result<Output> {
        use Request::*;
        ensure!(self.alive(), "Freigabe ist beendet");
        match &req {
            Catalog => {
                let mut world = engine
                    .catalog()?
                    .into_iter()
                    .find(|r| r.id == self.id)
                    .context("Welt fehlt")?;
                world.parent = None;
                world.fork_tick = None;
                if world.error.is_some() {
                    world.error = Some("Anwendung am Computer prüfen".into());
                }
                Ok(Output::json(
                    serde_json::json!({"model":MODEL,"defaults":Config::default(),"worlds":[world]}),
                )?)
            }
            Frame {
                id,
                layer,
                person,
                cell,
            } if *id == self.id => engine
                .access(*id, |l| {
                    crate::api::frame(l, layer.as_deref().unwrap_or("land"), *person, *cell, true)
                })
                .map_err(|_| anyhow::anyhow!("Lesen fehlgeschlagen")),
            Raster { id }
            | History { id, .. }
            | Report { id, .. }
            | Events { id, .. }
            | Analysis { id }
                if *id == self.id =>
            {
                handle(engine, req).map_err(|_| anyhow::anyhow!("Lesen fehlgeschlagen"))
            }
            _ => bail!("Nur Leserechte für die freigegebene Welt"),
        }
    }
}

struct Link {
    grant: Arc<Grant>,
    host: String,
}
impl Link {
    fn url(&self) -> String {
        format!(
            "http://{}/#world/{}/{}",
            self.host, self.grant.id, self.grant.key
        )
    }
    fn start(engine: Engine, id: WorldId, address: Ipv4Addr, duration: Duration) -> Result<Self> {
        engine.access(id, |_| Ok(()))?;
        let mask = *interfaces()?
            .get(&address)
            .context("Bitte eine lokale IPv4-Adresse aus der Liste wählen")?;
        let server = Server::http((address, 0))
            .map_err(|e| anyhow::anyhow!("Zugriff im lokalen Netz nicht möglich ({e})"))?;
        let host = server.server_addr().to_string();
        let mut bytes = [0u8; 24];
        getrandom::fill(&mut bytes).map_err(|_| anyhow::anyhow!("Systemzufall fehlt"))?;
        let key = bytes.iter().map(|b| format!("{b:02x}")).collect();
        let grant = Arc::new(Grant {
            address,
            mask,
            key,
            id,
            end: Instant::now() + duration,
            revoked: AtomicBool::new(false),
        });
        let link = Self {
            grant: grant.clone(),
            host: host.clone(),
        };
        thread::Builder::new()
            .name(format!("lesezugang-{id}"))
            .spawn(move || {
                while grant.alive() && !engine.closing.load(Ordering::Acquire) {
                    match server.recv_timeout(Duration::from_millis(150)) {
                        Ok(Some(r)) => crate::server::respond(
                            r,
                            &engine,
                            &host,
                            crate::server::Scope::Guest(&grant),
                        ),
                        Ok(None) => {}
                        Err(_) => break,
                    }
                }
                grant.revoked.store(true, Ordering::Release);
            })?;
        Ok(link)
    }
    fn qr(&self) -> Result<Vec<String>> {
        let qr = QrCode::new(self.url()).context("QR-Code konnte nicht erstellt werden")?;
        let n = qr.width();
        Ok(qr
            .into_colors()
            .chunks_exact(n)
            .map(|r| {
                r.iter()
                    .map(|&v| if v == Color::Dark { '1' } else { '0' })
                    .collect()
            })
            .collect())
    }
}
impl Drop for Link {
    fn drop(&mut self) {
        self.grant.revoked.store(true, Ordering::Release);
    }
}

#[derive(Default)]
pub(crate) struct Registry(Mutex<BTreeMap<WorldId, Link>>);
impl Registry {
    pub fn control(&self, engine: &Engine, body: &[u8]) -> Result<Output> {
        use Control::*;
        let command: Control = serde_json::from_slice(body)?;
        let mut links = self
            .0
            .lock()
            .map_err(|_| anyhow::anyhow!("Freigaben nicht verfügbar"))?;
        links.retain(|_, link| link.grant.alive());
        let id = match command {
            Start { id, address } => {
                let link = Link::start(engine.clone(), id, address, TTL)?;
                links.insert(id, link);
                id
            }
            Stop { id } => {
                links.remove(&id);
                id
            }
            Status { id } => id,
        };
        let current = links
            .get(&id)
            .map(|l| -> Result<_> {
                Ok(
                    serde_json::json!({"address":l.grant.address,"url":l.url(),"code":l.qr()?,
                "seconds":l.grant.end.saturating_duration_since(Instant::now()).as_secs()}),
                )
            })
            .transpose()?;
        Output::json(
            serde_json::json!({"addresses":interfaces()?.keys().collect::<Vec<_>>(),"current":current}),
        )
    }
}

/// Standalone demonstration. No writable HTTP surface or other database is opened.
pub fn demonstration(path: &Path, address: Ipv4Addr, seed: u64, minutes: u64) -> Result<()> {
    ensure!(
        (1..=120).contains(&minutes),
        "Laufzeit muss 1 bis 120 Minuten sein"
    );
    ensure!(
        interfaces()?.contains_key(&address),
        "Keine passende lokale Adresse"
    );
    crate::server::require_client()?;
    if let Some(dir) = path.parent().filter(|v| !v.as_os_str().is_empty()) {
        std::fs::create_dir_all(dir)?
    }
    std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(path)
        .context("Für die Beispielwelt bitte eine neue Datei wählen")?;
    let _guard = crate::server::lock_database(path)?;
    let engine = Engine::new(Store::open(path)?);
    let id = engine.create(
        "Morgenrot",
        Config {
            seed,
            ..Config::default()
        },
    )?;
    let stop = engine.closing.clone();
    ctrlc::set_handler(move || stop.store(true, Ordering::Release))?;
    let link = Link::start(
        engine.clone(),
        id,
        address,
        Duration::from_secs(minutes * 60),
    )?;
    engine.speed(id, 1)?;
    println!(
        "GENESIS · {}\nLesezugang für {minutes} Minuten. Mit Strg+C beenden.",
        link.url()
    );
    while link.grant.alive() && !engine.closing.load(Ordering::Acquire) {
        thread::sleep(Duration::from_millis(200));
    }
    drop(link);
    engine.shutdown()?;
    println!("Zugang geschlossen und Beispielwelt gespeichert.");
    Ok(())
}
