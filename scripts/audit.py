"""Independent, read-only cross-checks of the Rust exports. Python 3.10+ standard library."""
from argparse import ArgumentParser
import base64
import collections
import csv
import functools
import gzip
import json
import sqlite3
import tempfile
import subprocess
from pathlib import Path


def load(path):
    with path.open(encoding="utf-8") as file:
        return json.load(file)


def require(ok, label):
    if not ok:
        raise ValueError(label)


def water_steps(binary, config):
    """Shortest number of walkable 8-neighbor steps to drinking range. Observers only."""
    return atlas_steps(binary, config["size"], config["seed"])


@functools.lru_cache(maxsize=1)
def atlas_steps(binary, size, seed):
    """Atlas land/water classification depends only on size and seed."""
    with tempfile.TemporaryDirectory() as temp:
        atlas = Path(temp) / "atlas.html"
        subprocess.run([str(binary.resolve()), "atlas", "--seed", str(seed),
                        "--size", str(size), "--out", str(atlas)], check=True, stdout=subprocess.DEVNULL)
        html = atlas.read_text("utf-8")
        raw = base64.b64decode(html.split('id="map" type="application/octet-stream">', 1)[1].split("</script>", 1)[0])
    biome = raw[::8]
    require(len(biome) == size * size, "Atlasgröße")
    dist = [None] * len(biome)

    def near(p):
        col, row = p % size, p // size
        for y in range(max(0, row-1), min(size, row+2)):
            for x in range(max(0, col-1), min(size, col+2)):
                yield y*size+x

    q = collections.deque()
    for i, b in enumerate(biome):
        if b in (1, 2):
            for p in near(i):
                if biome[p] > 1 and dist[p] is None:
                    dist[p] = 0
                    q.append(p)
    while q:
        i = q.popleft()
        for p in near(i):
            if biome[p] > 1 and dist[p] is None:
                dist[p] = dist[i] + 1
                q.append(p)
    return dist


def audit_world(folder, binary, deep):
    data = load(folder / "result.json")
    config = load(folder / "config.json")
    stats = load(folder / "summary.json")
    people = {life["id"]: life for life in data["lives"]}
    living = {p["id"]: p for p in data["survivors"]}
    founders = config["population"]
    with (folder / "people.csv").open(encoding="utf-8", newline="") as file:
        rows = list(csv.DictReader(file))
    require(len(rows) == len(people) == founders + stats["births"], "Personenbilanz")
    require(set(living) == {i for i, v in people.items() if v["died"] is None}, "Lebende")
    require(len(living) == stats["alive"] == len(people)-stats["deaths"], "Todesbilanz")
    require(data["state_hash"] == stats["hash"], "Endzustand")
    require(collections.Counter(v["cause"] for v in people.values() if v["died"]) == data["causes"], "Todesursachen")
    for i, p in people.items():
        if p["parents"]:
            a, b = p["parents"]
            require(a != b and a < i and b < i, "Eltern")
            require(max(people[a]["generation"], people[b]["generation"])+1 == p["generation"], "Generation")
    with (folder / "days.csv").open(encoding="utf-8", newline="") as file:
        days = list(csv.DictReader(file))
    require(int(days[-1]["tick"]) == stats["hours"], "letzter Messpunkt")
    for i, d in enumerate(days):
        require(int(d["tick"]) == min(i*24, stats["hours"]), "Zeitachse")
        require(int(d["births"]) + founders - int(d["deaths"]) == int(d["alive"]), "Tagesbilanz")
    for field in ("alive", "births", "deaths", "trades", "attacks", "learned", "offers", "joint"):
        require(int(days[-1][field]) == stats[field], field)
    require(sum(v["exchange"]["count"] for v in data["pairs"]) == stats["trades"], "Tauschbilanz")
    require(sum(v["joint"]["count"] for v in data["pairs"]) == stats["joint"], "Kooperationsbilanz")
    require(all(0 < x["practiced"]-x["when"] <= 72 for x in data["transmission"]), "Lernfenster")
    for snap in sorted(folder.glob("snapshot-*.json")):
        s = load(snap)["summary"]
        require(s["tick"] == int(snap.stem.split("-")[1]), "Zeitstempel")
        require(s["alive"] == founders+s["totals"]["births"]-s["totals"]["deaths"], "Momentaufnahme")
    first = [l for l in people.values() if l["generation"] == 0]
    early = [l for l in first if (l["died"] or 10**18) <= 168]
    result = {
        "group": stats["group"], "seed": stats["seed"], "hours": stats["hours"],
        "persons": len(people), "alive": len(living), "days": len(days)-1, "events": data["events"],
        "causes": data["causes"], "first_week_deaths": len(early),
        "first_week_never_drank": sum(p["first_drink"] is None for p in early),
        "last_birth": max((p["born"] for p in people.values()), default=None),
        "last_death": max((p["died"] for p in people.values() if p["died"]), default=None),
        "survivors": sorted(living), "peak_generation": data["peak_generation"],
        "roots_alive": sum(v > 0 for v in data["living_descendants"].values()),
        "detectors": {k: v["tick"] for k, v in data["findings"].items()},
        "learned_followed_by_practice": dict(collections.Counter(x["action"] for x in data["transmission"])),
        "joint_best": max(data["pairs"], key=lambda pair: pair["joint"]["count"], default=None),
        "exchange_best": max(data["pairs"], key=lambda pair: pair["exchange"]["count"], default=None),
        "state_hash": stats["hash"]
    }
    if binary:
        dist = water_steps(binary, config)
        by_start = []
        for lo, hi in [(0, 0), (1, 3), (4, 7), (8, 99999)]:
            group = [p for p in first if dist[p["origin"]] is not None and lo <= dist[p["origin"]] <= hi]
            by_start.append({"min_steps": lo, "max_steps": hi, "founders": len(group),
                             "first_week_deaths": sum(p in early for p in group),
                             "never_drank": sum(p["first_drink"] is None for p in group)})
        result["initial_water"] = by_start
        result["water_unreachable"] = sum(dist[p["origin"]] is None for p in first)
        result["thirst_deaths_in_range"] = [p["id"] for p in people.values()
                                           if p["cause"] == "Thirst" and dist[p["last_cell"]] == 0]
        result["survived_week_far_from_water"] = [p["id"] for p in first if p not in early
                                                 and (dist[p["origin"]] or 0) >= 8]
    db = folder / "genesis.sqlite"
    if db.exists():
        con = sqlite3.connect(db.resolve().as_uri() + "?mode=ro", uri=True)
        require(con.execute("PRAGMA integrity_check").fetchone()[0] == "ok", "SQLite Integrität")
        require(con.execute("SELECT COUNT(*) FROM events").fetchone()[0] == data["events"], "SQLite Chronik")
        result["save_ticks"] = [row[0] for row in con.execute("SELECT tick FROM saves ORDER BY id")]
        require(result["save_ticks"][-1] == stats["hours"], "letzte Sicherung")
        con.close()
    if deep:
        counts = collections.Counter()
        marked = {v[0] for ids in data["indirect"].values() for v in ids}
        paths = collections.defaultdict(list)
        count = tick = 0
        with gzip.open(folder / "events.jsonl.gz", "rt", encoding="utf-8") as file:
            for count, line in enumerate(file, start=1):
                e = json.loads(line)
                require(e["seq"] == count and tick <= e["tick"] <= stats["hours"], "Reihenfolge der Ereignisse")
                require(all(0 < ref < count for ref in e["prior"]), "Ereignisreferenz")
                require(all(i in people for i in e["people"]), "Akteure")
                tick = e["tick"]
                counts[e["kind"]] += 1
                if e["kind"] == "Tausch":
                    f = e["fact"]["Interaction"]
                    for key, ids in [("sent", e["people"]), ("received", e["people"][::-1])]:
                        if f[key]["id"] in marked:
                            paths[f[key]["id"]].append([tick, *ids])
        require(count == data["events"], "Ereigniszahl")
        for key, field in [("Tausch","trades"),("Übergabe","gifts"),("Geburt","births"),
                           ("Tod","deaths"),("Kooperation","joint"),("Lernen","learned")]:
            require(counts[key] == stats[field], key)
        for items in data["indirect"].values():
            for obj, middle in items:
                steps = paths[obj]
                require(any(a[2] == b[1] == middle and a[1] != b[2] and 0 <= b[0]-a[0] <= 168
                            for a, b in zip(steps, steps[1:])), "Indirekte Kette")
        result["event_counts"] = dict(counts)
        result["indirect_paths"] = dict(paths)
    return result


def main():
    parser = ArgumentParser()
    parser.add_argument("directory", type=Path)
    parser.add_argument("--binary", type=Path, help="Optionale Atlas-Abstandsprüfung mit demselben GENESIS-Build")
    parser.add_argument("--deep", action="store_true", help="Alle archivierten Ereignisse prüfen")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    base = args.directory
    plan = load(base/"plan.json") if (base/"plan.json").exists() else None
    if plan:
        study = load(base/"study.json")
        directories = [base / ("seed-"+str(seed)) / g["name"] for seed in plan["seeds"] for g in plan["groups"]]
        require(len(study["runs"]) == len(directories), "Vollständigkeit")
    else:
        directories = [base]
    checks = []
    for i, folder in enumerate(directories):
        result = audit_world(folder, args.binary, args.deep)
        if plan:
            require(result["state_hash"] == study["runs"][i]["hash"], "Gesamtstudie")
        checks.append(result)
        print(f'{result["group"]} · Seed {result["seed"]} · {result["events"]} Ereignisse geprüft' if args.deep
              else f'{result["group"]} · Seed {result["seed"]} · Bilanzen geprüft', flush=True)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(checks, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")


if __name__ == "__main__":
    main()
