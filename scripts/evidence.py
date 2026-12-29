"""Curate audited research outputs into the offline report and public CSVs.

Call from the project directory after running audit.py for each study.
The scripts deliberately refuse missing groups and inconsistent artifacts.
"""
import argparse
import collections
import csv
import json
from pathlib import Path
import shutil
import statistics
from audit import load, require

PLAN_NAMES = ["01-first", "02-paired", "03-sight", "04-replication"]


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path, rows):
    with path.open("w", encoding="utf-8", newline="") as f:
        out = csv.DictWriter(f, fieldnames=rows[0], lineterminator="\n")
        out.writeheader()
        out.writerows(rows)


def select(values, keys):
    return {key: values[key] for key in keys.split()}


def load_study(no, base, audit_dir, folder):
    name = f"e{no:02}"
    path = base / name
    study = load(path / "study.json")
    plan = study["plan"]
    expected = load(Path("experiments") / f"{PLAN_NAMES[no - 1]}.json")
    require(expected["seeds"] == plan["seeds"] and expected["hours"] == plan["hours"], name)
    require(expected["groups"] == load(path / "plan.json")["groups"] or
            all(x.get("parameters", {}) == y.get("parameters", {}) and x["name"] == y["name"]
                for x, y in zip(expected["groups"], plan["groups"], strict=True)), name)
    audits = load(audit_dir / f"audit-{name}.json")
    require(len(audits) == len(study["runs"]) == len(plan["seeds"])*len(plan["groups"]), name)
    for r, check in zip(study["runs"], audits, strict=True):
        require((r["hash"], r["seed"], r["group"]) ==
                (check["state_hash"], check["seed"], check["group"]), "Falsche Prüfreihe")
        require("event_counts" in check, "Vollprüfung mit --deep fehlt")
        require(sum(check["event_counts"].values()) == check["events"], "Chronik")
    for src in ("runs", "estimates"):
        shutil.copyfile(path / f"{src}.csv", folder / f"{name}-{src}.csv")
    return study, audits


def first_world(base, study, audit):
    folder = base / "e01" / "seed-42" / "Referenz"
    result = load(folder / "result.json")
    summary = study["runs"][0]
    require(summary["hash"] == result["state_hash"] ==
            "891fe99e34b8666d3b5e787f212cbae2c4f3c56149ff74f657685d1de251e208",
            "Auswertung ist speziell für den veröffentlichten E01-Zustand geschrieben")
    identity = {int(r["id"]): r for r in read_csv(folder / "people.csv")}
    survivors = {p["id"]: p for p in result["survivors"]}
    people = []
    for life in result["lives"]:
        p = identity[life["id"]]
        living = survivors.get(life["id"], {})
        people.append({
            **select(life, "id generation born died cause parents origin last_cell moves first_drink last_drink"),
            "name": p["name"], "age": round(float(p["age"]), 3),
            "attempts": sum(life["successes"].values()) + sum(life["failures"].values()),
            "top": sorted(life["successes"].items(), key=lambda item: (-item[1], item[0]))[:5],
            "skills": [s["action"] for s in living.get("skills", []) if s["level"] >= 0.2] or life["lost"],
            "learned": sum(life["learned"].values()),
        })
    require(sum(p["attempts"] for p in people) == result["summary"]["totals"]["decisions"], "Entscheidungen")
    days = [[int(r[f]) for f in ("alive", "births", "deaths", "joint", "trades")]
            for r in read_csv(folder / "days.csv")]
    require(len(days) == 4801 and len(people) == 179, "E01 Umfang")
    return {
        "summary": summary, "people": people, "days": days, "totals": result["summary"]["totals"],
        **select(result, "events causes counts findings first current_skills lost_globally"),
        **select(audit, "initial_water first_week_never_drank roots_alive learned_followed_by_practice"),
        "best_pair": {k: audit["joint_best"][k] for k in ["low", "high", "exchange", "joint"]},
        "learned_parent": sum(t["parent"] for t in result["transmission"]),
    }


def comparisons(base, no, study, audits, folder):
    name = f"e{no:02}"
    rows, diagnostics = [], []
    for r, a in zip(study["runs"], audits, strict=True):
        own = base / name / ("seed-" + str(r["seed"])) / r["group"]
        day_values = read_csv(own / "days.csv")
        result = load(own / "result.json")
        founders = load(own / "founders.json")
        matching = load(own.parent / "Referenz" / "founders.json")
        require(founders == matching, f'Gründer weichen ab {name} {r["seed"]}')
        sample = select(r, "group seed alive person_hours restricted_hours births deaths extinct_at joint trades learned")
        sample["annual"] = [int(d["alive"]) for d in day_values[::48]]
        sample["causes"] = a["causes"]
        sample["week"] = int(day_values[7]["alive"])
        sample["founder_lines"] = a["roots_alive"]
        rows.append(sample)
        life = {p["id"]: p for p in result["lives"]}
        parent_pairs = sum(
            i in (life[j]["parents"] or []) or j in (life[i]["parents"] or [])
            for person in life.values() if person["parents"] for i, j in [person["parents"]])
        totals = result["summary"]["totals"]
        diagnostics.append({
            "seed": r["seed"], "group": r["group"], "first_week_alive": sample["week"],
            **select(a, "first_week_deaths first_week_never_drank last_birth last_death roots_alive events"),
            **{k: a["causes"].get(k, 0) for k in ["Thirst", "Hunger", "Age", "Injury", "Neglect", "Cold", "Heat", "Exhaustion", "Frailty"]},
            **select(totals, "decisions failed messages believed care uses attempts moves"),
            "parent_child_births": parent_pairs,
            "peak_specialist_days": result["peak_specialist_days"],
            "detectors": " | ".join(sorted(a["detectors"])),
        })
    write_csv(folder / f"{name}-diagnose.csv", diagnostics)
    endpoints = {"person_hours", "alive", "restricted_hours"}
    estimates = [x for x in study["estimates"] if x["endpoint"] in endpoints and x["reference"]]
    return {"runs": rows, "estimates": estimates, "seeds": study["plan"]["seeds"],
            "groups": [g["name"] for g in study["plan"]["groups"]]}


def sight(study, audits, folder):
    measures = read_csv(folder / "e03-sicht.csv")
    require(len(measures) == len(audits) * 2, "Sichtsonden fehlen")
    output, weeks = [], []
    for seed in study["plan"]["seeds"]:
        entries = [r for r in study["runs"] if r["seed"] == seed]
        require(len(entries) == 6 and all(not row["births"] for row in entries), "E03")
        cells = [r["alive"] for r in entries]
        delta = (cells[1] - cells[0]) - (cells[4] - cells[3])
        output.append({"seed": seed, "values": cells, "difference": delta})
        for i, r in enumerate(entries):
            group = r["group"]
            check = next(a for a in audits if a["seed"] == seed and a["group"] == group)
            weeks.append({
                "seed": seed, "original": int(seed < 110001), "group": group,
                "alive": cells[i], "thirst_deaths": check["causes"].get("Thirst", 0),
                "never_drank_among_dead": check["first_week_never_drank"],
                "difference_of_differences": delta,
            })
    write_csv(folder / "e03-woche.csv", weeks)
    probes = []
    for old in [True, False]:
        for group in [row["name"] for row in study["plan"]["groups"]]:
            rows = [r for r in measures if r["group"] == group and (int(r["seed"]) < 110001) == old]
            night = [r for r in rows if r["light_hour"] == "0"]
            noon = [r for r in rows if r["light_hour"] == "12"]
            require(len(night) == len(noon) == 8, "Sichtkontrollen")
            probes.append({"original": old, "group": group,
                           "start": sum(int(r["accessible_now"]) for r in night),
                           "night": sum(int(r["any_water_hint"]) for r in night),
                           "noon": sum(int(r["any_water_hint"]) for r in noon),
                           "opaque": statistics.mean(int(r["opaque_forest"]) for r in night)})
    return {"weekly": output, "exposure": probes}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", type=Path, default=Path("runs"))
    parser.add_argument("--audit", type=Path, default=Path("artifacts"))
    parser.add_argument("--out", type=Path, default=Path("docs/daten"))
    parser.add_argument("--without-replication", action="store_true")
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    data = {}
    counts = collections.Counter()
    for no in range(1, 4 if args.without_replication else 5):
        study, audits = load_study(no, args.base, args.audit, args.out)
        counts["runs"] += len(audits)
        for k in ("persons", "events", "days"):
            counts[k] += sum(a[k] for a in audits)
        if no == 1:
            data["first"] = first_world(args.base, study, audits[0])
        if no == 3:
            data["sight"] = sight(study, audits, args.out)
        else:
            report = comparisons(args.base, no, study, audits, args.out)
            if no == 2:
                data["paired"] = report
            if no == 4:
                data["replication"] = report
    data["checks"] = dict(counts)
    target = args.out / "studie.json"
    target.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)+"\n",
                      encoding="utf-8")
    print(target, dict(counts))


if __name__ == "__main__":
    main()
