"""Package a local Windows build and optionally an independently checked E01 archive."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import sqlite3
import subprocess
import zipfile


def run(*args):
    return subprocess.check_output(args, encoding="utf-8").strip()


def checksum(file):
    digest = hashlib.sha256()
    with file.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def launcher(path, open_study=False):
    lines = ["@echo off", "setlocal", 'cd /d "%~dp0" || exit /b 1',
             'set "GENESIS_OPEN="', 'if defined GENESIS_NO_OPEN set "GENESIS_OPEN=--no-open"']
    if open_study:
        lines += [
            'if not exist "data" mkdir "data"',
            'if not exist "data\\E01.sqlite" (',
            '  copy /B /-Y "Beispiele\\E01.sqlite" "data\\E01.sqlite" >nul',
            '  if errorlevel 1 (pause & exit /b 1)',
            ')',
        ]
    db = "E01.sqlite" if open_study else "genesis.sqlite"
    lines += [f'"%~dp0GENESIS.exe" serve --port 0 --db "data\\{db}" %GENESIS_OPEN%',
              "if errorlevel 1 (pause & exit /b 1)", "endlocal"]
    path.write_text("\n".join(lines)+"\n", encoding="ascii", newline="\r\n")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=Path("artifacts"))
    parser.add_argument("--study", type=Path, help="Optionales SQLite-Archiv der ersten Fallstudie")
    args = parser.parse_args()
    base = args.out.resolve()
    folder = base / "GENESIS-Windows"
    archive = folder.with_suffix(".zip")
    receipt = base / "GENESIS-Windows.zip.sha256"
    if any(p.exists() for p in (folder, archive, receipt)):
        raise FileExistsError("Bitte einen neuen Zielordner wählen. Dateien werden nicht ersetzt.")
    source = Path("target/release/genesis.exe")
    report = Path("artifacts/GENESIS-Forschungsbericht.html")
    for p in (source, report, Path("ARCHITEKTUR.md"), Path("README.md"), Path("docs/ERGEBNISSE.md")):
        if not p.is_file():
            raise FileNotFoundError(p)
    folder.mkdir(parents=True)
    program = folder / "GENESIS.exe"
    if strip := shutil.which("strip.exe"):
        run(strip, "--strip-all", "-o", str(program), str(source))
    else:
        shutil.copyfile(source, program)
    version = run(program, "--version")
    launch = folder / "Start.cmd"
    launcher(launch)
    for name in ("AGENTS.md", "ARCHITEKTUR.md", "README.md", report):
        shutil.copy2(name, folder)
    for tree in ("docs", "experiments"):
        for path in Path(tree).rglob("*"):
            if path.is_file() and path.suffix in {".png", ".md", ".csv", ".json"}:
                (folder / path).parent.mkdir(exist_ok=True, parents=True)
                shutil.copyfile(path, folder / path)
    run("node", "scripts/notices.mjs", run("rustc", "-vV").split("host: ")[1].splitlines()[0],
        folder / "LIZENZEN.txt")
    rust = Path(run("rustc", "--print", "sysroot")) / "share" / "doc" / "rust"
    if (rust / "COPYRIGHT-library.html").is_file():
        shutil.copyfile(rust / "COPYRIGHT-library.html", folder / "Rust-Copyright.html")
    study = None
    if args.study:
        backup = folder / "Beispiele" / "E01.sqlite"
        backup.parent.mkdir()
        # Copy a consistent view, even when the source has a write-ahead log.
        original = sqlite3.connect(args.study.resolve().as_uri() + "?mode=ro", uri=True)
        copy = sqlite3.connect(backup)
        try:
            original.backup(copy)
            # Keep the distribution independent of WAL sidecars. serve restores WAL
            # on the working copy only after it has opened it for writing.
            if copy.execute("PRAGMA journal_mode=DELETE").fetchone()[0] != "delete":
                raise ValueError("Das Archiv konnte nicht in eine Einzeldatei überführt werden.")
        finally:
            copy.close()
            original.close()
        study = json.loads(run(program, "verify", "--db", backup, "--replay"))
        expected = json.loads(Path("docs/daten/studie.json").read_text(encoding="utf-8"))["first"]
        if (len(study) != 1 or study[0]["state_hash"] != expected["summary"]["hash"]
                or study[0]["events"] != expected["events"] or study[0]["end"] != 115200):
            raise ValueError("Das Archiv stimmt nicht mit der Fallstudie überein.")
        launcher(folder / "Experiment-ansehen.cmd", True)
    readme = [
        f"GENESIS · The Emergence Project · {version}",
        "",
        "1. Den ZIP-Ordner vollständig in einen beschreibbaren Ordner entpacken.",
        "2. Start.cmd öffnet deine Welten im Standardbrowser. Es ist kein Internet nötig.",
        "3. Neue Welt wählen, einen Namen vergeben und mit dem Dreieck starten.",
        "4. Über Stände kannst du speichern, verzweigen oder einen Verlauf übertragen.",
        "5. Auf der Weltenübersicht über das Ein/Aus-Symbol speichern und beenden.",
        "   Das Schließen des Browsers allein lässt diese PC-Simulation weiterlaufen.",
        "",
        "Deine Welten liegen in data\\genesis.sqlite. Bei beendetem Programm kannst du",
        "den gesamten Ordner data als Sicherung kopieren. Der PC-Zugang ist lokal.",
        "Öffne nur eigene oder vertrauenswürdige Übertragungsdateien.",
        "",
        "GENESIS-Forschungsbericht.html zeigt E01 bis E04 auch offline.",
        "Der erste Tag steht in docs\\TAG_01.md, Versuch E05 in docs\\VERLUSTERGEBNISSE.md.",
    ]
    if study:
        readme += ["Experiment-ansehen.cmd öffnet beim ersten Start eine Arbeitskopie von E01.",
                   "Das Original bleibt in Beispiele\\E01.sqlite. Du kannst im Menü Stände",
                   "einen frühen Zeitpunkt auswählen und einen eigenen Verlauf starten."]
    readme += ["", "Details zu Befehlen, Grenzen und Messmethoden stehen in README.md und docs.",
               "Quellstand und Prüfsummen stehen in PAKET.json.",
               "Für den Start ohne Browser die Umgebungsvariable GENESIS_NO_OPEN setzen.", ""]
    (folder / "LIESMICH.txt").write_text("\n".join(readme), encoding="utf-8-sig", newline="\r\n")
    files = sorted(p for p in folder.rglob("*") if p.is_file())
    if any(p.name.endswith(("-shm", "-wal")) for p in files):
        raise ValueError("Das Archiv benötigt noch SQLite-Nebendateien.")
    manifest = {"version": version, "source": run("git", "rev-parse", "HEAD"), "experiment": study,
                "sha256": {p.relative_to(folder).as_posix(): checksum(p) for p in files}}
    contents = folder / "PAKET.json"
    contents.write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    with zipfile.ZipFile(archive, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for path in [*files, contents]:
            z.write(path, path.relative_to(base).as_posix())
    with zipfile.ZipFile(archive) as z:
        if bad := z.testzip():
            raise ValueError(bad)
    receipt.write_text(checksum(archive) + "  " + archive.name + "\n", encoding="ascii")
    print(archive, archive.stat().st_size, "Bytes", checksum(archive))


if __name__ == "__main__":
    main()
