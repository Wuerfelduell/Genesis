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
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
    },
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
#[derive(Clone, Copy)]
pub(crate) enum Scope<'a> {
    Host(&'a crate::phone::Registry),
    Guest(&'a crate::phone::Grant),
}
pub(crate) fn respond(mut r: Request, engine: &Engine, host: &str, scope: Scope<'_>) {
    let mut route = || -> Result<Output> {
        let value = |k: &'static str| {
            r.headers()
                .iter()
                .find(|h| h.field.equiv(k))
                .map(|h| h.value.as_str())
                .unwrap_or("")
        };
        if let Scope::Guest(grant) = scope {
            ensure!(grant.peer(r.remote_addr()), "Nicht im selben Netz");
        }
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
                bytes: if matches!(scope, Scope::Guest(_)) && mime.starts_with("text/html") {
                    std::str::from_utf8(bytes)?
                        .replace("<body>", r#"<body class="guest">"#)
                        .into_bytes()
                } else {
                    bytes.to_vec()
                },
            });
        }
        let control = r.url() == "/phone" && matches!(scope, Scope::Host(_));
        if let Scope::Guest(grant) = scope {
            grant.authorize(value("X-Genesis-Key"))?;
        }
        ensure!(
            r.method() == &Method::Post && (r.url() == "/api" || control),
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
        if control && let Scope::Host(registry) = scope {
            return registry.control(engine, &bytes);
        }
        let req = serde_json::from_slice(&bytes)
            .map_err(|e| anyhow::anyhow!("Ungültiger Befehl ({e})"))?;
        match scope {
            Scope::Host(_) => handle(engine, req),
            Scope::Guest(grant) => grant.view(engine, req),
        }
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
        .with_header(header("Referrer-Policy","no-referrer"))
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
pub(crate) fn require_client() -> Result<()> {
    ensure!(
        !INDEX.is_empty() && !STYLE.is_empty() && !SCRIPT.is_empty(),
        "Oberfläche fehlt. npm ci und npm run build vor cargo build ausführen."
    );
    Ok(())
}
pub(crate) fn lock_database(db: &Path) -> Result<std::fs::File> {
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
    Ok(lock)
}
pub fn serve(db: &Path, port: u16, open: bool) -> Result<()> {
    require_client()?;
    let _guard = lock_database(db)?;
    let registry = Arc::new(crate::phone::Registry::default());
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
    let requested = Arc::new(AtomicBool::new(false));
    let stop = requested.clone();
    ctrlc::set_handler(move || stop.store(true, Ordering::Release))?;
    let mut workers = Vec::new();
    for _ in 0..4 {
        let engine = engine.clone();
        let server = server.clone();
        let registry = registry.clone();
        let host = host.clone();
        workers.push(thread::spawn(move || {
            while !engine.closing.load(Ordering::Acquire) {
                match server.recv_timeout(Duration::from_millis(150)) {
                    Ok(Some(r)) => respond(r, &engine, &host, Scope::Host(&registry)),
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
        if requested.swap(false, Ordering::AcqRel)
            && let Err(error) = engine.shutdown()
        {
            eprintln!(
                "{error}\nGENESIS bleibt geöffnet. Speicher prüfen und Strg+C erneut drücken."
            );
        }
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
