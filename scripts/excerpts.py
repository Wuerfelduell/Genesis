"""Curate reproducible, directly inspectable evidence for the written E01–E04 report."""
import argparse
import collections
import gzip
import json
from pathlib import Path
import shutil
from evidence import load, read_csv, require, select, write_csv


def excerpts(base: Path, folder: Path):
    home = base / "e01" / "seed-42" / "Referenz"
    first = load(home / "result.json")
    verified = load(folder / "studie.json")
    require(verified["first"]["summary"]["hash"] == first["state_hash"], "E01-Endzustand")
    for stem in ["people", "days"]:
        shutil.copyfile(home / (stem + ".csv"), folder / ("e01-" + stem + ".csv"))
    write_csv(folder / "e01-lernen.csv", first["transmission"])
    write_csv(folder / "e01-vertrauen.csv", [
        {"person": p["id"], **rel} for p in first["survivors"] for rel in p["ties"]
    ])
    sorio = next(p for p in first["survivors"] if p["id"] == 169)
    decision = sorio["decisions"][-1]
    require(decision["tick"] == 115200, "Entscheidungsbeispiel")
    for action in [decision["choice"], *decision["alternatives"]]:
        value = (action["need"] + action["learned"] + action["variation"]
                 - action["cost"] * (1 + 0.5 * sorio["genome"]["loss"]))
        require(abs(value - action["score"]) < 1e-6, "Nutzenrechnung")
    selected = {}
    first_day = []
    seen = set()
    with gzip.open(home / "events.jsonl.gz", "rt", encoding="utf-8") as file:
        for line in file:
            event = json.loads(line)
            k, tick = event["kind"], event["tick"]
            if tick <= 24:
                first_day.append(event)
            if (k not in seen or k in {"Muster", "Konflikt"} or
                (tick == 958 and k == "Lernen" and 102 in event["people"]) or
                (tick == 35 and k == "Tod" and 18 in event["people"]) or
                (k == "Tausch" and tick in {18010, 18032, 114959}) or
                (k in {"Geburt", "Tod"} and tick >= 111504)):
                selected[event["seq"]] = event
            seen.add(k)
    first_snapshot = load(home / "snapshot-24.json")
    require(first_snapshot["events"] == len(first_day), "Erster Tag")
    day = select(first_snapshot, "model state_hash seed summary current_skills events")
    day["chronicle"] = first_day
    lives = {p["id"]: p for p in first["lives"]}
    day["people_at_24"] = [dict(id=p["id"], name=p["name"],
                                 health=p["body"]["health"], hunger=p["body"]["hunger"],
                                 thirst=p["body"]["thirst"]) for p in first_snapshot["survivors"]]
    thirsty = [p["id"] for p in day["people_at_24"] if p["thirst"] > 0.92]
    day["follow_up_at_48"] = [dict(id=i, first_drink=lives[i]["first_drink"]
                                    if (lives[i]["first_drink"] or 49) <= 48 else None,
                                    dead=lives[i]["died"] is not None and lives[i]["died"] <= 48)
                               for i in thirsty]
    require(len(thirsty) == day["summary"]["critical"] == 52, "Durstschwelle Tag 1")
    require([p["id"] for p in day["follow_up_at_48"] if not p["dead"]] == [98],
            "Gegenbeispiel Tag 2")
    (folder / "e01-tag1.json").write_text(json.dumps(day, ensure_ascii=False, indent=2) + "\n",
                                          encoding="utf-8")
    output = {"state_hash": first["state_hash"], "decision_person": 169, "decision": decision,
              "loss": sorio["genome"]["loss"],
              "counts": first["counts"], "losses": first["lost_globally"],
              "current_skills": first["current_skills"], "chronicle": list(selected.values())}
    (folder / "e01-belege.json").write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n",
                                           encoding="utf-8")
    visits = []
    for no in [2, 4]:
        series = f"e{no:02}"
        for row in read_csv(folder / (series + "-runs.csv")):
            if not row["extinct_at"]:
                continue
            path = base / series / ("seed-" + row["seed"]) / row["group"]
            records = read_csv(path / "people.csv")
            last = max(records, key=lambda a: int(a["died_tick"]))
            require(row["extinct_at"] == last["died_tick"], "Letzte Person")
            child = max(records, key=lambda a: int(a["born_tick"]))
            births = [a for a in records if int(a["born_tick"])]
            causes = collections.Counter(p["cause"] for p in records)
            visits.append({"study": series, **select(row, "seed group births deaths extinct_at"),
                           "last_person": last["id"], "name": last["name"], "cause": last["cause"],
                           "last_birth": child["born_tick"] if births else "",
                           "last_child": child["id"] if births else "",
                           "last_child_died": child["died_tick"] if births else "",
                           "last_child_cause": child["cause"] if births else "",
                           "hours_since_last_birth": int(row["extinct_at"]) - int(child["born_tick"]) if births else "",
                           "causes": json.dumps(causes, sort_keys=True, ensure_ascii=False)})
    write_csv(folder / "aussterben.csv", visits)
    print(f'{len(selected)} Chronikbelege, {len(visits)} ausgestorbene Langzeitläufe')


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", type=Path, default=Path("runs"))
    parser.add_argument("--out", type=Path, default=Path("docs/daten"))
    args = parser.parse_args()
    excerpts(args.base, args.out)
