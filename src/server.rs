use crate::{
    api::{Output, handle},
    engine::Engine,
    storage::Store,
};
use anyhow::{Context, Result, bail, ensure};
use std::{
    fs::OpenOptions,
    path::Path,
    process::Command,
    sync::{Arc, atomic::Ordering},
    thread,
    time::{Duration, Instant},
};
use tiny_http::{Header, Method, Request, Response, Server};

static INDEX: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/index.html"));
static STYLE: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/app.css"));
static SCRIPT: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/app.js"));
fn header(name: &str, value: &str) -> Header {
    Header::from_bytes(name.as_bytes(), value.as_bytes()).expect("static header")
}
fn respond(mut r: Request, engine: &Engine, host: &str) {
    let mut route = || -> Result<Output> {
        let value = |k: &'static str| {
            r.headers()
                .iter()
                .find(|h| h.field.equiv(k))
                .map(|h| h.value.as_str())
                .unwrap_or("")
        };
        ensure!(value("Host") == host, "Lokaler Host erforderlich");
        let origin = value("Origin");
        ensure!(
            origin.is_empty() || origin == format!("http://{host}"),
            "Fremder Ursprung"
        );
        if r.method() == &Method::Get {
            let (mime, bytes) = match r.url().split('?').next().unwrap_or("") {
                "/" => ("text/html; charset=utf-8", INDEX),
                "/app.js" => ("text/javascript; charset=utf-8", SCRIPT),
                "/app.css" => ("text/css; charset=utf-8", STYLE),
                _ => bail!("Unbekannte Adresse"),
            };
            return Ok(Output {
                mime,
                bytes: bytes.to_vec(),
            });
        }
        ensure!(
            r.method() == &Method::Post && r.url() == "/api",
            "POST /api erwartet"
        );
        ensure!(
            value("Content-Type").split(';').next() == Some("application/json")
                && value("X-Genesis") == "1",
            "JSON-Anfrage mit X-Genesis erforderlich"
        );
        let mut bytes = Vec::new();
        use std::io::Read;
        r.as_reader().take(262_145).read_to_end(&mut bytes)?;
        ensure!(bytes.len() <= 262_144, "Anfrage zu groß");
        let req = serde_json::from_slice(&bytes)
            .map_err(|e| anyhow::anyhow!("Ungültiger Befehl ({e})"))?;
        handle(engine, req)
    };
    let (status, out) = match route() {
        Ok(v) => (200, v),
        Err(e) => (
            400,
            Output {
                mime: "application/json; charset=utf-8",
                bytes: serde_json::json!({"error":format!("{e:#}")})
                    .to_string()
                    .into_bytes(),
            },
        ),
    };
    let response=Response::from_data(out.bytes).with_status_code(status)
        .with_header(header("Content-Type",out.mime)).with_header(header("Cache-Control","no-store"))
        .with_header(header("X-Content-Type-Options","nosniff"))
        .with_header(header("Content-Security-Policy","default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"));
    let _ = r.respond(response);
}
fn browser(url: &str) {
    let tool = if cfg!(target_os = "windows") {
        "explorer.exe"
    } else if cfg!(target_os = "macos") {
        "open"
    } else {
        "xdg-open"
    };
    if let Err(e) = Command::new(tool).arg(url).spawn() {
        eprintln!("Adresse bitte im Browser öffnen: {url} ({e})");
    }
}
pub fn serve(db: &Path, port: u16, open: bool) -> Result<()> {
    ensure!(
        !INDEX.is_empty() && !STYLE.is_empty() && !SCRIPT.is_empty(),
        "Oberfläche fehlt. npm ci und npm run build vor cargo build ausführen."
    );
    if let Some(dir) = db.parent().filter(|p| !p.as_os_str().is_empty()) {
        std::fs::create_dir_all(dir)?;
    }
    let lock = OpenOptions::new()
        .create(true)
        .truncate(false)
        .write(true)
        .open(db.with_extension("genesis.lock"))?;
    lock.try_lock()
        .context("Die Datenbank ist bereits in einem anderen GENESIS-Prozess geöffnet")?;
    let engine = Engine::new(Store::open(db)?);
    let server = Arc::new(
        Server::http(("127.0.0.1", port))
            .map_err(|e| anyhow::anyhow!("Lokaler Port nicht verfügbar: {e}"))?,
    );
    let host = server.server_addr().to_string();
    let url = format!("http://{host}/");
    println!(
        "GENESIS · {url}\nDatenbank: {}\nZum Speichern und Beenden Strg+C drücken.",
        db.display()
    );
    let stop = engine.closing.clone();
    ctrlc::set_handler(move || stop.store(true, Ordering::Release))?;
    let mut workers = Vec::new();
    for _ in 0..4 {
        let engine = engine.clone();
        let server = server.clone();
        let host = host.clone();
        workers.push(thread::spawn(move || {
            while !engine.closing.load(Ordering::Acquire) {
                match server.recv_timeout(Duration::from_millis(150)) {
                    Ok(Some(r)) => respond(r, &engine, &host),
                    Ok(None) => {}
                    Err(e) => {
                        eprintln!("HTTP: {e}");
                        engine.closing.store(true, Ordering::Release);
                    }
                }
            }
        }));
    }
    if open {
        browser(&url);
    }
    let mut last = Instant::now();
    while !engine.closing.load(Ordering::Acquire) {
        thread::sleep(Duration::from_millis(125));
        if last.elapsed() >= Duration::from_secs(10) {
            engine.prune(Duration::from_secs(45))?;
            last = Instant::now();
        }
    }
    for worker in workers {
        let _ = worker.join();
    }
    engine.shutdown()?;
    println!("Alle Welten gespeichert.");
    Ok(())
}
