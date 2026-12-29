"""Verify E05 selection, all post-intervention hours and paired estimates.
Optional --binary independently runs each untouched control through 'run'.
"""
from argparse import ArgumentParser
from collections import Counter
import csv
import gzip
import json
import math
from pathlib import Path
import statistics
import subprocess
import tempfile

from audit import load, require

MASK = (1 << 64) - 1


def mix(x):
    x = ((x ^ (x >> 30)) * 0xbf58476d1ce4e5b9) & MASK
    x = ((x ^ (x >> 27)) * 0x94d049bb133111eb) & MASK
    return x ^ (x >> 31)


def choose(profiles, seed, selection_seed):
    def rank(p):
        return (-len(p["skills"]), -sum(p["skills"].values()), p["id"])
    p = min(profiles, key=rank)["id"]
    candidates = sorted(x["id"] for x in profiles if x["id"] != p)
    draw = mix((mix(seed ^ selection_seed) + 0x9e3779b97f4a7c15) & MASK)
    return [p, candidates[(draw * len(candidates)) >> 64]]


def lines(path):
    with gzip.open(path, "rt", encoding="utf-8") as file:
        for line in file:
            yield json.loads(line)


def events(path, seq, first, end, departure=None):
    counts = Counter()
    last = first
    for event in lines(path):
        seq += 1
        require(event["seq"] == seq and last <= event["tick"] <= end, "Zeit oder Reihenfolge")
        require(all(0 < prior < seq for prior in event["prior"]), "Vorverweise")
        last = event["tick"]
        counts[event["kind"]] += 1
        if event["kind"] == "Eingriff":
            require(event["tick"] == first and event["people"] == [departure], "Eingriff")
            require(event["fact"]["Death"]["cause"] == "ExperimentalLoss", "Auslöser")
    require(counts["Eingriff"] == int(departure is not None), "Eingriffszahl")
    return counts


def verify_control(binary, plan, seed, start, folder):
    with tempfile.TemporaryDirectory() as temp:
        config = Path(temp) / "config.json"
        config.write_text(json.dumps(plan["base"]), encoding="utf-8")
        end = plan["after"] + plan["hours"]
        out = Path(temp) / "run"
        args = [str(binary.resolve()), "run", "--config", str(config), "--seed", str(seed),
                "--hours", str(end), "--out", str(out)]
        if plan["after"]:
            args += ["--snapshots", str(plan["after"])]
        subprocess.run(args, check=True, stdout=subprocess.DEVNULL)
        if plan["after"]:
            before = load(out / f"snapshot-{plan['after']}.json")
            require(before["state_hash"] == start["hash"], "Abzweigzeitpunkt")
            for p, profile in zip(before["survivors"], start["profiles"], strict=True):
                require(p["id"] == profile["id"], "Person")
                skills = {s["action"]: s["practice"] for s in p["skills"] if s["level"] >= 0.20}
                require(skills == profile["skills"], "Ausgangswissen")
        require(load(out / "result.json") == load(folder / "Kontrolle" / "result.json"), "Kontrolllauf")


def branch(directory, plan, start, row):
    t = plan["after"]
    path = directory / row["group"]
    require(load(path / "summary.json") == row, "Zusammenfassung")
    result = load(path / "result.json")
    profiles = {p["id"]: p for p in start["profiles"]}
    original = {key for profile in profiles.values() for key in profile["skills"]}
    require(len(original) == row["start_skills"], "Anfangsmenge")
    target = row["removed"]
    rest = {k for i, p in profiles.items() if i != target for k in p["skills"]}
    require(len(original - rest) == row["exclusive"], "Ausschließlich vertretene Tätigkeiten")
    if target is not None:
        p = profiles[target]
        require(len(p["skills"]) == row["breadth"] and sum(p["skills"].values()) == row["practice"],
                "Geübte Tätigkeiten")
    missing = Counter()
    person_hours = 0
    count = 0
    by_hour = lines(path / "hours.jsonl.gz")
    for count, (now, alive, held) in enumerate(by_hour, 1):
        require(now == t + count and len(set(held)) == len(held), "Stunde oder Dopplung")
        person_hours += alive
        missing.update(original - set(held))
    require(count == plan["hours"] and result["summary"]["tick"] == t + count, "Messdauer")
    require(person_hours == row["person_hours"] == result["person_hours"] - start["person_hours"],
            "Personenstunden")
    require(sum(missing.values()) == row["missing_hours"], "Fehlende Fertigkeitsstunden")
    require(set(held) == set(result["current_skills"]) and alive == row["alive"], "Endmessung")
    require(len(profiles) + row["births"] == alive + row["natural_deaths"] + int(target is not None),
            "Bilanz")
    counts = events(path / "events.jsonl.gz", start["events"], t + 1, now, target)
    require(sum(counts.values()) == row["events"] == result["events"] - start["events"], "Ereigniszahl")
    require(counts["Geburt"] == row["births"] and counts["Tod"] == row["natural_deaths"], "Abgänge")
    require(counts["Lernen"] == row["learned"], "Lernimpulse")
    require(row["hash"] == result["state_hash"] and row["start_hash"] == start["hash"], "Abdruck")
    return {"seed": row["seed"], "group": row["group"], "missing": dict(sorted(missing.items())),
            "unique_lost": sorted(original - rest), "events": sum(counts.values()), "hours": count}


def estimates(study):
    for entry in study["estimates"]:
        var = entry["endpoint"]
        diffs = []
        for triple in study["triples"]:
            values = {row["group"]: row[var] for row in triple}
            diffs.append(values[entry["group"]] - values[entry["minus_group"]])
        e = entry["estimate"]
        require(e["n"] == len(diffs) and math.isclose(e["mean"], statistics.mean(diffs)), "Mittelwert")
        require(e["median"] == statistics.median(diffs) and e["min"] == min(diffs)
                and e["max"] == max(diffs), "Quantile")
        if len(diffs) > 1:
            require(math.isclose(e["sd"], statistics.stdev(diffs)), "Streuung")
        require(sum(x > 0 for x in diffs) == entry["positive"] and diffs.count(0) == entry["equal"]
                and sum(x < 0 for x in diffs) == entry["negative"], "Vorzeichen")
        if len(diffs) >= 4:
            rng = 0x47454e45534953
            sample = sorted(diffs)
            means = []
            for _ in range(5000):
                total = 0
                for _ in sample:
                    rng = (rng + 0x9e3779b97f4a7c15) & MASK
                    total += sample[(mix(rng) * len(sample)) >> 64]
                means.append(total / len(sample))
            means.sort()
            require([means[124], means[4874]] == e["bootstrap_95"], "Intervall")
        else:
            require(e["bootstrap_95"] is None, "Zu kleine Stichprobe")


def main():
    parser = ArgumentParser()
    parser.add_argument("directory", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--binary", type=Path)
    args = parser.parse_args()
    base = args.directory
    plan = load(base / "plan.json")
    study = load(base / "study.json")
    require(plan == study["plan"] and study["protocol"] == "loss-1", "Plan")
    included = {triple[0]["seed"]: triple for triple in study["triples"]}
    excluded = {x["seed"] for x in study["excluded"]}
    require(set(included).isdisjoint(excluded) and set(included) | excluded == set(plan["seeds"]),
            "Seed-Bilanz")
    require(len(plan["seeds"]) == len(study["triples"]) + len(study["excluded"]), "Duplikat")
    checked = []
    prefix_count = 0
    for seed in plan["seeds"]:
        folder = base / f"seed-{seed}"
        start = load(folder / "start.json")
        prefix = events(folder / "prefix.jsonl.gz", 0, 1, plan["after"])
        require(sum(prefix.values()) == start["events"], "Vorlauf")
        prefix_count += start["events"]
        profiles = start["profiles"]
        eligible = len(profiles) >= 2 and any(p["skills"] for p in profiles)
        require(eligible == (seed in included), "Ausschlussregel")
        if not eligible:
            continue
        selected = choose(profiles, seed, plan["selection_seed"])
        require(selected == start["chosen"], "Auswahlregel")
        for group, row, target in zip(["Kontrolle","Breite","Zufall"], included[seed],
                                      [None, *selected], strict=True):
            require(group == row["group"] and target == row["removed"] and row["seed"] == seed,
                    "Versuchsgruppe")
            checked.append(branch(folder, plan, start, row))
        if args.binary:
            verify_control(args.binary, plan, seed, start, folder)
        print(f"Seed {seed} · Auswahl und drei Verläufe geprüft", flush=True)
    estimates(study)
    with (base / "runs.csv").open(encoding="utf-8", newline="") as file:
        require(sum(1 for _ in csv.DictReader(file)) == len(checked), "CSV")
    data = {"replay_controls": bool(args.binary), "prefix_events": prefix_count, "checked": checked,
            "hours": sum(r["hours"] for r in checked), "events": sum(r["events"] for r in checked)}
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(data, indent=2, ensure_ascii=False)+"\n", encoding="utf-8")
    print(f"{data['hours']} Stunden, {data['events']} Ereignisse nach dem Eingriff, {prefix_count} zuvor.")


if __name__ == "__main__":
    main()
