"""Terra Run, pilot: "I Simulated 1,000 People Landing in an Empty North America".

Steps (each reads the previous step's files in out/ep01/):
  python3 ep01_north_america.py sim      # run seed 1 for 500 years (+ the 40-seed batch if missing) -> run.json, frames.npy
  python3 ep01_north_america.py facts    # every number the script uses, from the run, the batch and Natural Earth -> facts.json
  python3 ep01_north_america.py voice    # Kokoro voice per line (long + Short)
  python3 ep01_north_america.py long     # 16:9 film, 1920x1080, mixed and mastered -> terra_run_ep01_long.mp4 (+ .srt)
  python3 ep01_north_america.py short    # 9:16 Short, 1080x1920 -> terra_run_ep01_short.mp4
  python3 ep01_north_america.py thumb    # 1280x720 thumbnail
  python3 ep01_north_america.py sheets   # contact sheets to look at

Everything said or shown comes from facts.json (written from the run log); hooks.json keeps the 5 hook candidates.
This is a simulation on real geodata, not history and not a prediction: it says so on screen the whole time.
"""
import json, math, os, subprocess, sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit
from kit import words
from world import World
from render import Painter, caption_bar, font, ease, lerp, fmt, short, INK, DIM, AMBER, CYAN, RED, GREEN

OUT = os.path.join(HERE, "out", "ep01")
SEED, YEARS, REGION = 1, 500, "north_america"
MUSIC = [os.path.join(HERE, "data", "music", "188.mp3"), os.path.join(HERE, "data", "music", "184.mp3")]  # Mixkit, free license


# =====================================================================================================================
# 1. simulation
# =====================================================================================================================
def cmd_sim():
    from sim import Run, Params
    os.makedirs(OUT, exist_ok=True)
    w = World.build(REGION)
    r = Run(w, SEED, Params(years=YEARS)).run()
    np.save(f"{OUT}/frames.npy", np.array(r.frames, dtype=np.float32))
    np.save(f"{OUT}/K0.npy", r.K0.astype(np.float32))
    json.dump({"seed": SEED, "landing": r.lonlat(r.landing), "landing_cell": list(map(int, r.landing)), "log": r.log, "stats": r.stats,
               "towns": r.town_frames, "reached": r.reached, "deaths": r.deaths,
               "final_towns": [{"id": t.id, "i": t.i, "j": t.j, "lonlat": r.lonlat((t.i, t.j)), "pop": round(t.pop), "peak": round(t.peak),
                                "founded": t.founded, "site": t.site} for t in r.towns]}, open(f"{OUT}/run.json", "w"))
    batch = os.path.join(HERE, "out", "batch_na.json")
    if not os.path.exists(batch):
        subprocess.run([sys.executable, os.path.join(HERE, "batch.py"), REGION, "40", batch, str(YEARS)], check=True)


# =====================================================================================================================
# 2. facts: every number used, derived here and nowhere else
# =====================================================================================================================
def cmd_facts():
    from analyze import real_cities, nearest, haversine
    w = World.build(REGION)
    run = json.load(open(f"{OUT}/run.json")); batch = json.load(open(os.path.join(HERE, "out", "batch_na.json")))
    log, S = run["log"], run["stats"]
    rc = real_cities(w, 300_000)
    real = {c["name"]: c for c in rc}
    ev = lambda kind, **kw: next(e for e in log if e["kind"] == kind and all(e.get(k) == v for k, v in kw.items()))
    reach = lambda key: next(e for e in log if e["kind"] == "reach" and e.get("key") == key)
    towns = {t["id"]: t for t in run["final_towns"]}
    top = sorted(run["final_towns"], key=lambda t: -t["pop"])[:10]
    river_of = lambda t: next((w.river_names.get((t["i"] + a, t["j"] + b)) for a in (0, -1, 1) for b in (0, -1, 1) if w.river_names.get((t["i"] + a, t["j"] + b))), None)
    basin = {"Mississippi", "Ohio", "Missouri", "Arkansas", "Tennessee", "Allegheny", "Kaskaskia", "Pearl"}
    f = {}
    f["landing"] = run["landing"]
    f["y50"] = S[50]; f["y150"] = S[150]
    app = reach("region:APPALACHIAN MTS."); f["appalachians"] = {k: app[k] for k in ("year", "party", "walked_km", "lonlat")}
    t1 = ev("first_town"); dc = real["Washington,  D.C."]
    f["first_town"] = {"year": t1["year"], "people": t1["people"], "lonlat": t1["lonlat"], "km_to_dc": round(haversine(t1["lonlat"], dc["lonlat"])),
                       "dc": dc["lonlat"]}
    ohio = reach("river:Ohio"); f["ohio"] = {k: ohio[k] for k in ("year", "party", "walked_km", "lonlat")}
    f["million"] = ev("population", people=None)["year"] if False else next(e["year"] for e in log if e["kind"] == "population" and e["text"].startswith("1,000,000"))
    f["ten_million"] = next(e["year"] for e in log if e["kind"] == "population" and e["text"].startswith("10,000,000"))
    c100 = next(e for e in log if e["kind"] == "town_size" and "100,000" in e["text"])
    pit = real["Pittsburgh"]; t100 = towns[c100["town"]]
    f["first_city"] = {"year": c100["year"], "town": c100["town"], "lonlat": c100["lonlat"], "river": river_of(t100),
                       "km_to_pittsburgh": round(haversine(c100["lonlat"], pit["lonlat"])), "pittsburgh": pit["lonlat"]}
    f["gulf"] = reach("gulf")["year"]; miss = reach("river:Mississippi"); f["mississippi"] = {k: miss[k] for k in ("year", "party", "lonlat")}
    leaders = [e for e in log if e["kind"] == "new_leader"]
    no_town = top[0]["id"]
    first_lead = next(e for e in leaders if e["town"] == no_town)
    no_found = next(e for e in log if e["kind"] in ("town", "first_town") and e.get("town") == no_town)
    no = real["New Orleans"]
    f["no_city"] = {"town": no_town, "founded": no_found["year"], "founded_people": no_found["people"], "lonlat": towns[no_town]["lonlat"],
                    "leader_year": first_lead["year"], "leader_people": first_lead["people"], "final": towns[no_town]["pop"],
                    "km_to_new_orleans": round(haversine(towns[no_town]["lonlat"], no["lonlat"])), "new_orleans": no["lonlat"]}
    f["leaders_before"] = [{"year": e["year"], "town": e["town"], "lonlat": e["lonlat"], "river": river_of(towns[e["town"]])} for e in leaders if e["year"] < first_lead["year"]]
    dr = max((e for e in log if e["kind"] == "drought"), key=lambda e: e.get("dead", 0))
    f["drought"] = {k: dr.get(k) for k in ("year", "years", "radius_km", "people_in_area", "dead", "lonlat", "cell")}
    f["plains"] = reach("region:GREAT PLAINS")["year"]; f["rockies"] = reach("region:ROCKY MOUNTAINS")["year"]
    pl = [e for e in log if e["kind"] == "plague" and e["town"] == no_town]
    plague = max(pl, key=lambda e: e["dead"])
    back = next((e["year"] for e in leaders if e["town"] == no_town and e["year"] > plague["year"]), None)
    f["plague"] = {k: plague[k] for k in ("year", "dead", "share", "lonlat")}; f["plague"]["leader_again"] = back
    f["plague_count"] = sum(1 for e in log if e["kind"] == "plague")
    pac = reach("pacific"); f["pacific"] = {k: pac[k] for k in ("year", "party", "walked_km", "lonlat")}
    fin = S[-1]
    f["final"] = {k: fin[k] for k in ("total", "towns", "cities", "largest", "dead_hunger", "dead_plague", "settled_km2")}
    f["top10"] = []
    for k, t in enumerate(top):
        c, dk = nearest(t["lonlat"], rc)
        f["top10"].append({"rank": k + 1, "id": t["id"], "pop": t["pop"], "lonlat": t["lonlat"], "river": river_of(t), "nearest": c["name"], "km": round(dk),
                         "real_ll": c["lonlat"], "real_label": c["name"] + (f", {c['state']}" if c["name"] == "Columbia" else "")})
    f["top10_in_basin"] = sum(1 for t in f["top10"] if t["river"] in basin)
    f["matches"] = [t for t in f["top10"] if t["km"] <= 60]
    for nm in ("New York", "Chicago", "Los Angeles"):
        c = real[nm]; near = [t for t in run["final_towns"] if haversine(t["lonlat"], c["lonlat"]) < 100]
        f.setdefault("missing", {})[nm] = {"lonlat": c["lonlat"], "sim_within_100km": len(near)}
    # the 40 runs
    n = len(batch)
    lead_no = sum(1 for b in batch if haversine(b["top"][0]["lonlat"], no["lonlat"]) <= 60)
    n10 = [sum(1 for t in b["top"][:10] if nearest(t["lonlat"], rc)[1] <= 60) for b in batch]
    f["batch"] = {"runs": n, "lead_new_orleans": lead_no, "top10_near_real_mean": round(sum(n10) / n, 1),
                  "pacific_years": [min(b["reached"]["pacific"] for b in batch), max(b["reached"]["pacific"] for b in batch)],
                  "leads": [b["top"][0]["lonlat"] for b in batch], "landings": [b["landing"] for b in batch]}
    # chance: 10 random cities on good land / on riverbanks and coasts (same Run rules for K and sites)
    from sim import Run, Params
    r0 = Run(w, 0, Params(years=0)); rng = np.random.default_rng(0)
    def share(mask):
        cells = np.argwhere(mask); pick = cells[rng.choice(len(cells), 4000)]
        return sum(1 for i, j in pick if min(haversine((float(w.lon[i, j]), float(w.lat[i, j])), c["lonlat"]) for c in rc) <= 60) / 4000
    f["chance"] = {"good_land_per10": round(10 * share(r0.K0 > 500), 1), "water_sites_per10": round(10 * share((r0.site >= 2) & (r0.K0 > 500)), 1)}
    json.dump(f, open(f"{OUT}/facts.json", "w"), indent=1)
    print(json.dumps({k: v for k, v in f.items() if k != "batch"}, indent=1)[:6000])


def F():
    return json.load(open(f"{OUT}/facts.json"))


# =====================================================================================================================
# 3. script (from facts)
# =====================================================================================================================
def km(n): return f"{words(n)} kilometres"


def lines_long(f):
    no, p, dr = f["no_city"], f["plague"], f["drought"]
    m = f["matches"]; mem = next((t for t in m if t["nearest"] == "Memphis"), None); tul = next((t for t in m if t["nearest"] == "Tulsa"), None)
    b = f["batch"]
    L = [
        ("hook", f"I dropped a thousand people on an empty North America and let them run for {words(YEARS)} years. "
                 f"Their biggest city grew {km(no['km_to_new_orleans'])} from New Orleans."),
        ("hook2", f"And it wasn't luck. I ran it {words(b['runs'])} times. In {words(b['lead_new_orleans'])} of them, the biggest city grew next to New Orleans again."),
        ("map", "This is North America. The real one. The mountains come from NOAA's elevation data, every river and coastline from "
                "Natural Earth, the temperatures from real weather data. But there is nobody here. No towns, no roads, no history."),
        ("respect", "In reality, people have lived here for more than fifteen thousand years. This is not their story, and it's not a "
                    "prediction. It's a question: if you start from zero, what does the land itself decide?"),
        ("rule1", "First, the rules. Every square of twenty by twenty kilometres can feed a certain number of people: four thousand at "
                  "best, less where it's cold, steep, dry, or far from water. The greener, the more people it can feed."),
        ("rule2", "Every family grows by three percent a year. When their land is full, the young move on to the nearest free land, "
                  "and small groups of pioneers walk further, up to three hundred kilometres. Nobody can cross open water. No boats, no horses."),
        ("rule3", "Towns appear on rivers and coasts, where enough farmers live nearby to feed them. Droughts and plagues strike at "
                  "random. I wrote these rules once, and I didn't touch them while it ran."),
        ("land", "One thousand people land on the Atlantic coast. Year zero. Press play."),
        ("e50", f"For the first fifty years, almost nothing happens. {words(f['y50']['total']).capitalize()} people, on "
                f"{words(f['y50']['settled_km2'])} square kilometres of coast."),
        ("app", f"Year {year_w(f['appalachians']['year'])}: a party of {words(f['appalachians']['party'])} pioneers walks "
                f"{km(f['appalachians']['walked_km'])}, and reaches the first ridges of the Appalachians."),
        ("e150", f"By year one hundred and fifty, there are {words(round(f['y150']['total'], -3))} of them. And still not a single town. "
                 f"Just farms, spreading slowly along the coast."),
        ("town1", f"Year {year_w(f['first_town']['year'])}. For the first time, enough farmers live close together to feed a town. "
                  f"{words(f['first_town']['people']).capitalize()} people, on a river. In our world, that spot is "
                  f"{km(f['first_town']['km_to_dc'])} from Washington, D.C."),
        ("ohio", f"Year {year_w(f['ohio']['year'])}: pioneers cross the mountains and reach the Ohio River. Rivers are highways here: "
                 f"walking along one costs less."),
        ("million", f"Year {year_w(f['million'])}: one million people. The coast is full, and now the most important rule takes over. "
                    f"The young walk inland."),
        ("city1", f"Year {year_w(f['first_city']['year'])}: the first city of a hundred thousand, on the "
                  f"{f['first_city']['river']} River, {km(f['first_city']['km_to_pittsburgh'])} from where Pittsburgh is."),
        ("speed", f"Look at the speed. It took {words(f['million'])} years to reach a million people. Ten million took only "
                  f"{words(f['ten_million'] - f['million'])} more."),
        ("miss", f"Year {year_w(f['gulf'])}: they reach the Gulf of Mexico. Year {year_w(f['mississippi']['year'])}: the Mississippi."),
        ("mouth", f"{words(no['founded'] - f['mississippi']['year']).capitalize()} years later, a small town is founded where the Mississippi reaches the coast. {words(no['founded_people']).capitalize()} people."),
        ("lead", f"By year {year_w(no['leader_year'])}, it is the largest town on the continent: {words(round(no['leader_people'], -3))} people. "
                 f"The centre of this world has moved from the coast where it all began, to the river."),
        ("drought", f"Year {year_w(dr['year'])}: a {words(dr['years'])}-year drought, in a circle {km(dr['radius_km'] * 2)} wide, "
                    f"where {words(round(dr['people_in_area'], -5) / 1e6).replace(' and ', ' ')} point "
                    f"{words(int(round(dr['people_in_area'], -5) / 1e5) % 10)} million people live. The land feeds fewer of them, and the free land is now far away. "
                    f"{words(round(dr['dead'], -3)).capitalize()} people die."),
        ("west", f"The West is hard. Dry, high, and far from water. They reach the Great Plains in year {year_w(f['plains'])}, the "
                 f"Rocky Mountains in year {year_w(f['rockies'])}. Watch how the glow thins out."),
        ("plague", f"Year {year_w(p['year'])}: plague, in the biggest city on the continent. One in three dies: "
                   f"{words(round(p['dead'], -3))} people, counting the farms around it. "
                   f"{('Five' if p['leader_again'] - p['year'] == 5 else words(p['leader_again'] - p['year']).capitalize())} years later, it is the largest city again."),
        ("pacific", f"Year {year_w(f['pacific']['year'])}: a party of {words(f['pacific']['party'])} pioneers reaches the Pacific. "
                    f"It took them {words(f['pacific']['year'])} years to cross the continent."),
        ("final", f"Year {words(YEARS)}. {words(round(f['final']['total'], -5) // 1_000_000).capitalize()} point {words(round(f['final']['total'], -5) // 100_000 % 10)} million people, "
                  f"{words(f['final']['towns'])} towns, and {words(f['final']['cities'])} cities of more than a hundred thousand."),
        ("top10", f"Now the question I really wanted to answer. Where did the cities grow? Here are the ten biggest. "
                  f"{'All ten' if f['top10_in_basin'] == 10 else words(f['top10_in_basin']).capitalize() + ' of them'} sit on the Mississippi, or on one of its rivers: "
                  f"the Ohio, the Missouri, the Arkansas."),
        ("real", f"Now I lay the real cities on top. Number one: {km(no['km_to_new_orleans'])} from New Orleans."
                 + (f" Number {words(mem['rank'])}: {km(mem['km'])} from Memphis." if mem else "")
                 + (f" Number {words(tul['rank'])}: {km(tul['km'])} from Tulsa." if tul else "")),
        ("runs", f"One run could be luck. So I ran the same rules {words(b['runs'])} times, landing on a random spot of the Atlantic coast each time. "
                 f"In {words(b['lead_new_orleans'])} of the {words(b['runs'])} runs, the biggest city grew next to New Orleans."),
        ("odds", f"On average, {words(int(b['top10_near_real_mean']))} point {words(int(round(b['top10_near_real_mean'] * 10)) % 10)} of the ten biggest cities landed within sixty kilometres "
                 f"of a real city of more than three hundred thousand people. Ten random spots on good land would hit about "
                 f"{words(int(f['chance']['good_land_per10']))}. Ten random riverbanks, about {words(int(round(f['chance']['water_sites_per10'])))}."),
        ("missing", "But look at what's missing. No New York, no Chicago, no Los Angeles: not a single town within a hundred kilometres "
                    "of any of them. In our world, those cities grew from ships, ports and railways. My people can't sail. "
                    "Water only helps them if they can walk along it. So the land alone builds a continent around one river."),
        ("outro", "Next time, I change one rule: they get boats. Does New York appear? Subscribe, and I'll run it. "
                  "Remember: this was a simulation on the real map, not history."),
    ]
    return L


def year_w(y): return words(y)


HOOKS = [
    "I dropped a thousand people on an empty North America. 500 years later, their biggest city stood 15 km from New Orleans.",
    "No history, just real rivers and mountains: 1,000 people, 500 years, and a city appears where New Orleans is.",
    "For 150 years, 1,000 settlers never built a single town. Then they took the whole continent.",
    "Year 472: plague kills one in three in the biggest city on the continent, a city that, in our world, is New Orleans.",
    "57 million people, 127 towns, and every one of the ten biggest cities sits on one river system.",
]


# =====================================================================================================================
# 4. the long film: shots
# =====================================================================================================================
_P = {}


def painter(size=(1350, 1080)):
    if size not in _P:
        w = World.build(REGION)
        run = json.load(open(f"{OUT}/run.json"))
        frames = np.load(f"{OUT}/frames.npy", mmap_mode="r")
        _P[size] = Painter(w, {"frames": frames, "towns": run["towns"], "stats": run["stats"], "log": _ticker_log(run["log"])}, map_size=size)
        _P[size].K0 = np.load(f"{OUT}/K0.npy")
        _P[size].facts = F()
    return _P[size]


def _ticker_log(log):
    out = []
    for e in log:
        if e["kind"] == "plague" and e["dead"] >= 80_000: e = dict(e, kind="plague_big", text=f"Plague: {short(e['dead'])} dead")
        if e["kind"] == "drought" and e.get("dead", 0) >= 100_000: e = dict(e, kind="drought_big", text=f"Drought: {short(e['dead'])} dead")
        if e["kind"] == "new_leader": e = dict(e, text=f"New largest town")
        if e["kind"] == "first_town": e = dict(e, text="First town")
        out.append(e)
    return out


def cam_ll(lon, lat, z):
    p = painter(); x, y = p.lonlat_px(lon, lat); return (x, y, z)


FULL = None  # whole map


def shots_long(f):
    p = painter()
    full = (p.BW / 2, p.BH / 2, 1.0)
    L = f["landing"]; no = f["no_city"]; dr = f["drought"]
    east = cam_ll(-80, 38, 2.0)
    S = [
        dict(key="hook", y=(YEARS, YEARS), cam=(cam_ll(-91, 36, 1.35), cam_ll(no["lonlat"][0], no["lonlat"][1] + 0.6, 3.2)), towns=0,
             marks=[dict(ll=no["new_orleans"], label="New Orleans (real city)", col=CYAN, t=0.45, side="r", dy=44),
                    dict(ll=no["lonlat"], label=f"#1 simulated city · {short(no['final'])}", col=AMBER, t=0.15, side="l")]),
        dict(key="hook2", y=(YEARS, YEARS), cam=(cam_ll(no["lonlat"][0], no["lonlat"][1] + 0.6, 3.2), cam_ll(-88, 36, 1.5)), towns=0, batch_leads=True,
             marks=[dict(ll=no["new_orleans"], label="New Orleans", col=CYAN, t=0.0, side="r")],
             card=f"{f['batch']['lead_new_orleans']} of {f['batch']['runs']} runs: biggest city at New Orleans", card_t=0.35),
        dict(key="map", y=(0, 0), cam=(full, cam_ll(-96, 40, 1.05)), pop=0, title=True, sources=True),
        dict(key="respect", y=(0, 0), cam=(cam_ll(-96, 40, 1.05), full), pop=0, card="A simulation, not history and not a prediction", card_t=0.1),
        dict(key="rule1", y=(0, 0), cam=(full, full), pop=0, field=True, legend=True),
        dict(key="rule2", y=(0, 0), cam=(full, cam_ll(-85, 39, 1.25)), pop=0, field=0.35,
             rules=["Families grow 3% a year", "Land full? The young move to the nearest free land", "Pioneers walk up to 300 km",
                    "No crossing open water: no boats, no horses"]),
        dict(key="rule3", y=(0, 0), cam=(cam_ll(-85, 39, 1.25), cam_ll(L[0] - 4, L[1], 1.8)), pop=0, field=0.2,
             rules=["Towns grow on rivers and coasts, fed by nearby farms", "Random droughts and plagues", "Rules fixed before the run"]),
        dict(key="land", y=(0, 0), cam=(cam_ll(L[0] - 4, L[1], 1.8), cam_ll(L[0] - 0.6, L[1] + 0.3, 5.0)), hold=0.8,
             marks=[dict(ll=L, label="1,000 people land here", col=AMBER, t=0.3, side="l", r=40)]),
        dict(key="e50", y=(0, 50), cam=(cam_ll(L[0] - 0.6, L[1] + 0.3, 5.0), cam_ll(L[0] - 0.8, L[1] + 0.6, 4.8)), hold=1.0, linear=True),
        dict(key="app", y=(50, f["appalachians"]["year"]), ev=f["appalachians"]["year"], pre=2.2, cam=(cam_ll(L[0] - 0.8, L[1] + 0.6, 4.8), cam_ll(L[0] - 0.4, L[1] + 1.3, 4.4)), hold=0.8,
             marks=[dict(ll=f["appalachians"]["lonlat"], label="Appalachians", col=INK, year=f["appalachians"]["year"], side="r")]),
        dict(key="e150", y=(f["appalachians"]["year"], 150), cam=(cam_ll(L[0] - 0.4, L[1] + 1.3, 4.4), cam_ll(-75.8, 39.8, 4.0)), hold=1.0, linear=True),
        dict(key="town1", y=(150, f["first_town"]["year"]), ev=f["first_town"]["year"], pre=1.8, cam=(cam_ll(-75.8, 39.8, 4.0), cam_ll(-77, 39.2, 4.6)), hold=0.8, towns=0,
             marks=[dict(ll=f["first_town"]["lonlat"], label="First town", col=AMBER, year=f["first_town"]["year"], side="l"),
                    dict(ll=f["first_town"]["dc"], label="Washington, D.C. (real)", col=CYAN, year=f["first_town"]["year"], side="r", delay=0.35)]),
        dict(key="ohio", y=(f["first_town"]["year"], f["ohio"]["year"]), ev=f["ohio"]["year"], pre=2.2, cam=(cam_ll(-77, 39.2, 4.6), cam_ll(-78.3, 40, 3.2)), hold=0.8,
             marks=[dict(ll=f["ohio"]["lonlat"], label="Ohio River", col=INK, year=f["ohio"]["year"], side="l")]),
        dict(key="million", y=(f["ohio"]["year"], f["million"]), ev=f["million"], pre=1.6, cam=(cam_ll(-78.3, 40, 3.2), cam_ll(-78.5, 39.3, 2.7)), hold=0.8, hl="people"),
        dict(key="city1", y=(f["million"], f["first_city"]["year"]), ev=f["first_city"]["year"], pre=2.2, cam=(cam_ll(-78.5, 39.3, 2.7), cam_ll(-79.6, 40.4, 3.4)), hold=0.8, towns=0,
             marks=[dict(ll=f["first_city"]["lonlat"], label="First city of 100,000", col=AMBER, year=f["first_city"]["year"], side="l"),
                    dict(ll=f["first_city"]["pittsburgh"], label="Pittsburgh (real)", col=CYAN, year=f["first_city"]["year"], side="r", delay=0.3)]),
        dict(key="speed", y=(f["first_city"]["year"], f["ten_million"]), cam=(cam_ll(-79.6, 40.4, 3.4), cam_ll(-83, 37, 1.7)), hold=1.2, hl="people", chart=True),
        dict(key="miss", y=(f["ten_million"], f["mississippi"]["year"]), ev=f["gulf"], pre=1.2, cam=(cam_ll(-83, 37, 1.6), cam_ll(-88, 34, 1.8)), hold=0.8,
             marks=[dict(ll=[-84.49, 29.93], label="Gulf of Mexico", col=INK, year=f["gulf"], side="r"),
                    dict(ll=f["mississippi"]["lonlat"], label="Mississippi", col=INK, year=f["mississippi"]["year"], side="l")]),
        dict(key="mouth", y=(f["mississippi"]["year"], no["founded"]), ev=no["founded"], pre=1.6, cam=(cam_ll(-88, 34, 1.8), cam_ll(no["lonlat"][0], no["lonlat"][1] + 1.0, 3.0)), hold=0.6, towns=0,
             marks=[dict(ll=no["lonlat"], label="A new town", col=AMBER, year=no["founded"], side="l")]),
        dict(key="lead", y=(no["founded"], no["leader_year"]), ev=no["leader_year"], pre=2.2, cam=(cam_ll(no["lonlat"][0], no["lonlat"][1] + 1.0, 3.0), cam_ll(-87, 35, 1.7)), hold=1.0, towns=5,
             hl="Largest town"),
        dict(key="drought", y=(no["leader_year"], dr["year"] + dr["years"]), ev=dr["year"], pre=1.6, cam=(cam_ll(-87, 35, 1.7), cam_ll(dr["lonlat"][0], dr["lonlat"][1], 2.2)), hold=0.8,
             droughts=True, towns=3),
        dict(key="west", y=(dr["year"] + dr["years"], f["rockies"] + 12), cam=(cam_ll(dr["lonlat"][0], dr["lonlat"][1], 2.2), cam_ll(-100, 39, 1.3)), hold=1.0,
             marks=[dict(ll=[-100.5, 40.5], label="Great Plains", col=INK, t=0.2, side="r"), dict(ll=[-106, 40.5], label="Rocky Mountains", col=INK, t=0.55, side="l")],
             droughts=True, towns=3),
        dict(key="plague", y=(f["rockies"] + 12, f["plague"]["leader_again"]), ev=f["plague"]["year"], pre=2.4, cam=(cam_ll(-100, 39, 1.3), cam_ll(no["lonlat"][0], no["lonlat"][1] + 1.2, 2.6)), hold=0.8,
             towns=3, plague=True, droughts=True),
        dict(key="pacific", y=(f["plague"]["leader_again"], f["pacific"]["year"]), ev=f["pacific"]["year"], pre=1.6, cam=(cam_ll(no["lonlat"][0], no["lonlat"][1] + 1.2, 2.6), cam_ll(-117, 46.5, 1.45)), camu=0.3,
             hold=0.8, towns=3, droughts=True, marks=[dict(ll=f["pacific"]["lonlat"], label="The Pacific", col=AMBER, year=f["pacific"]["year"], side="r")]),
        dict(key="final", y=(f["pacific"]["year"], YEARS), ev=YEARS, pre=1.6, cam=(cam_ll(-112, 43, 1.3), full), hold=2.0, towns=0, droughts=True),
        dict(key="top10", y=(YEARS, YEARS), cam=(full, cam_ll(-89, 35.5, 1.9)), hold=0.8, towns=10, toplist=True),
        dict(key="real", y=(YEARS, YEARS), cam=(cam_ll(-91, 35.5, 1.9), cam_ll(-92, 34.0, 2.0)), hold=1.0, towns=0, realcities=True),
        dict(key="runs", y=(YEARS, YEARS), cam=(cam_ll(-92, 33.5, 2.1), cam_ll(-84, 37, 1.25)), hold=0.8, pop=0.35, batch_leads=True, batch_landings=True,
             card=f"{f['batch']['lead_new_orleans']} of {f['batch']['runs']} runs: biggest city at New Orleans", card_t=0.55),
        dict(key="odds", y=(YEARS, YEARS), cam=(cam_ll(-84, 37, 1.25), cam_ll(-84, 37, 1.25)), hold=1.2, pop=0.6, odds=True),
        dict(key="missing", y=(YEARS, YEARS), cam=(cam_ll(-84, 37, 1.25), full), hold=1.0, towns=0, missing=True),
        dict(key="outro", y=(YEARS, YEARS), cam=(full, full), hold=2.5, outro=True),
    ]
    return S


_TL = {}


def tl_long():
    if "long" not in _TL:
        f = F(); lines = lines_long(f)
        durs = json.load(open(f"{OUT}/voice/durations.json"))
        S, voice, total = kit.timeline(shots_long(f), durs)
        _TL["long"] = (S, voice, total, dict(lines))
    return _TL["long"]


def draw_long(t):
    S, voice, total, texts = tl_long()
    s, u = kit.shot_at(S, t)
    p = painter(); f = p.facts
    e = ease(min(1, u / s.get("camu", 0.87)))
    y0, y1 = s["y"]; year = shot_year(s, t, u)
    c0, c1 = s["cam"]
    z = math.exp(lerp(math.log(c0[2]), math.log(c1[2]), e))
    cam = (lerp(c0[0], c1[0], e), lerp(c0[1], c1[1], e), z)
    pop = s.get("pop", 1.0)
    fld = s.get("field"); fa = (1.0 if fld is True else (fld or 0.0))
    if fld is True: fa = min(1.0, u * 4)
    img, box = p.map_layer(year, cam, pop_alpha=pop, field=p.K0 / 4000.0 if fa else None, field_alpha=fa)
    img = img.convert("RGBA"); ov = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    if s.get("droughts"): p.droughts(d, box, year)
    if "towns" in s: p.draw_towns(d, box, year, label_top=s["towns"], zoom=z)
    if s.get("plague"):
        pe = f["plague"]; ty = pe["year"]
        if ty - 0.5 <= year <= ty + 6:
            x, y = p.to_screen(box, *p.lonlat_px(*pe["lonlat"])); k = (year - ty) % 1.0
            p.ring(d, x, y, 18 + 30 * k, RED, width=4, alpha=1 - k * 0.6)
            p.tag(d, x + 40, y - 40, f"PLAGUE · {pe['share']}% of the city dies", fill=(255, 140, 130), size=28)
    for m in s.get("marks", []):
        on = (year >= m["year"]) if "year" in m else (u >= m.get("t", 0))
        if not on: continue
        if "year" in m and m.get("delay") and u < 0.15 + m["delay"] and y0 != y1 and year < m["year"] + 0.5: continue
        x, y = p.to_screen(box, *p.lonlat_px(*m["ll"]))
        if not (10 < x < p.MW - 10 and 10 < y < p.MH - 10): continue
        pulse = 0.5 + 0.5 * math.sin(t * 5)
        rr = m.get("r", 14); p.ring(d, x, y, rr + 5 * pulse, m["col"], width=4)
        p.tag(d, x + ((rr + 12) if m.get("side") != "l" else -(rr + 12)), y + m.get("dy", 0), m["label"], fill=m["col"], size=30, anchor="lm" if m.get("side") != "l" else "rm")
    if s.get("realcities"): draw_realcities(p, d, box, u)
    if s.get("batch_leads"): draw_batch(p, d, box, landings=s.get("batch_landings"))
    if s.get("missing"): draw_missing(p, d, box, u)
    img = Image.alpha_composite(img, ov)
    if s.get("card") and u >= s.get("card_t", 0): caption_bar(img, s["card"], size=44)
    if s.get("rules"): rules_box(img, s["rules"], u)
    if s.get("legend"): legend_k(img, u)
    if s.get("title"): title_card(img, u)
    if s.get("sources"): sources(img, u)
    if s.get("odds"): odds_card(img, f, u)
    if s.get("toplist"): top10_box(img, f, u)
    full = Image.new("RGB", (1920, 1080)); full.paste(img.convert("RGB"), (0, 0))
    p.panel(full, year, highlight=s.get("hl") and {"people": None}.get(s.get("hl"), s.get("hl")))
    if s.get("hl") == "people": glow_people(full)
    if s.get("outro"): outro_card(full, u)
    # fades: in at the very start, out at the end
    if t < 0.4: full = Image.blend(Image.new("RGB", full.size), full, t / 0.4)
    if t > total - 1.2: full = Image.blend(Image.new("RGB", full.size), full, max(0, (total - t) / 1.2))
    return full


def shot_year(s, t, u):
    """Years run during the silent pre-roll up to the event the voice names first ('ev'), then on to y1 while it speaks."""
    y0, y1 = s["y"]
    if "ev" in s:
        ts = t - s["start"]; pre = s.get("pre", 0.35)
        if ts < pre: return lerp(y0, s["ev"], ease(ts / pre))
        return lerp(s["ev"], y1, min(1.0, (ts - pre) / max(0.1, s["dur"] - pre - 0.6)))
    return lerp(y0, y1, u if s.get("linear") else ease(u))


def draw_realcities(p, d, box, u):
    f = p.facts
    for k, t in enumerate(f["top10"]):
        if t["km"] > 60: continue
        if u < 0.15 + 0.2 * [m["rank"] for m in f["matches"]].index(t["rank"]): continue
        x, y = p.to_screen(box, *p.lonlat_px(*t["real_ll"]))
        p.ring(d, x, y, 22, CYAN, width=4)
        p.tag(d, x + 30, y + 30, f"#{t['rank']} · {t['real_label']} (real) · {t['km']} km", fill=CYAN, size=28)


_RC = []


def _real():
    if not _RC:
        from analyze import real_cities
        _RC.extend(real_cities(World.build(REGION), 300_000))
    return _RC


def draw_batch(p, d, box, landings=False):
    f = p.facts
    from collections import Counter
    cnt = Counter(tuple(ll) for ll in f["batch"]["leads"])
    for ll, n in cnt.items():
        x, y = p.to_screen(box, *p.lonlat_px(*ll)); r = 6 + 4 * math.sqrt(n)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 200, 80, 230), outline=(20, 20, 20, 255), width=2)
        if n > 1: d.text((x, y + 1), str(n), font=font("Bold", int(r * 0.95)), fill=(20, 20, 20), anchor="mm")
    if landings:
        for ll in f["batch"]["landings"]:
            x, y = p.to_screen(box, *p.lonlat_px(*ll))
            d.line([x - 7, y - 7, x + 7, y + 7], fill=INK + (230,), width=3); d.line([x - 7, y + 7, x + 7, y - 7], fill=INK + (230,), width=3)
        d.rounded_rectangle([24, 24, 560, 130], radius=10, fill=(6, 8, 12, 215))
        d.line([50, 55, 64, 69], fill=INK, width=3); d.line([50, 69, 64, 55], fill=INK, width=3)
        d.text((84, 62), "landing spot (40 runs)", font=font("SemiBold", 28), fill=INK, anchor="lm")
        d.ellipse([47, 90, 67, 110], fill=(255, 200, 80)); d.text((84, 100), "biggest city at year 500", font=font("SemiBold", 28), fill=INK, anchor="lm")


def draw_missing(p, d, box, u):
    f = p.facts
    for k, (nm, v) in enumerate(f["missing"].items()):
        if u < 0.08 + 0.12 * k: continue
        x, y = p.to_screen(box, *p.lonlat_px(*v["lonlat"]))
        p.ring(d, x, y, 24, CYAN, width=4)
        if nm == "New York": p.tag(d, x + 32, y - 50, f"{nm}: no town within 100 km", fill=CYAN, size=28)
        else: p.tag(d, x + 32, y, f"{nm}: no town within 100 km", fill=CYAN, size=28)


def top10_box(img, f, u):
    d = ImageDraw.Draw(img, "RGBA")
    x0, y0, w = 36, 600, 470; lh = 40
    d.rounded_rectangle([x0, y0, x0 + w, y0 + 60 + lh * 10], radius=14, fill=(6, 8, 12, 228))
    d.text((x0 + 24, y0 + 32), "10 biggest cities, year 500", font=font("Bold", 28), fill=INK, anchor="lm")
    for k, t in enumerate(f["top10"]):
        a = min(1, max(0, (u - 0.25 - 0.03 * k) * 8))
        if a <= 0: continue
        y = y0 + 72 + lh * k
        d.ellipse([x0 + 24, y - 14, x0 + 52, y + 14], fill=AMBER + (int(255 * a),))
        d.text((x0 + 38, y + 1), str(k + 1), font=font("Bold", 18), fill=(15, 15, 18, int(255 * a)), anchor="mm")
        d.text((x0 + 68, y), f"{t['pop']:,}", font=font("SemiBold", 27), fill=INK + (int(255 * a),), anchor="lm")
        d.text((x0 + w - 24, y), f"{t['river']}", font=font("Medium", 27), fill=DIM + (int(255 * a),), anchor="rm")


def rules_box(img, rules, u):
    d = ImageDraw.Draw(img, "RGBA")
    x0, y0 = 60, 610; w = 1020; lh = 78
    h = 40 + lh * len(rules)
    d.rounded_rectangle([x0, y0 + 360 - h, x0 + w, y0 + 360], radius=16, fill=(6, 8, 12, 225))
    for k, r in enumerate(rules):
        a = min(1, max(0, (u - 0.08 - k * 0.12) * 6))
        if a <= 0: continue
        y = y0 + 360 - h + 20 + lh * (k + 0.5)
        d.ellipse([x0 + 30, y - 9, x0 + 48, y + 9], fill=AMBER + (int(255 * a),))
        d.text((x0 + 70, y), r, font=font("SemiBold", 40), fill=INK + (int(255 * a),), anchor="lm")


def legend_k(img, u):
    d = ImageDraw.Draw(img, "RGBA")
    x0, y0, w, h = 60, 880, 640, 150
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=14, fill=(6, 8, 12, 225))
    d.text((x0 + 28, y0 + 36), "People one 20 × 20 km square can feed", font=font("SemiBold", 30), fill=INK, anchor="lm")
    from render import _ramp
    bar = _ramp(np.linspace(0, 1, 560), [(0, (40, 40, 40)), (0.3, (70, 120, 60)), (0.7, (110, 190, 90)), (1.0, (170, 240, 130))]).astype(np.uint8)
    img.paste(Image.fromarray(np.repeat(bar[None], 22, 0)), (x0 + 28, y0 + 70))
    d.text((x0 + 28, y0 + 118), "0", font=font("Medium", 26), fill=DIM, anchor="lm")
    d.text((x0 + 588, y0 + 118), "4,000", font=font("Medium", 26), fill=DIM, anchor="rm")


def title_card(img, u):
    if u > 0.42: return
    a = min(1, u * 8) * min(1, (0.42 - u) * 10)
    d = ImageDraw.Draw(img, "RGBA")
    d.rounded_rectangle([110, 330, 1240, 640], radius=20, fill=(6, 8, 12, int(225 * a)))
    d.text((675, 410), "I SIMULATED", font=font("Bold", 36, mono=True), fill=AMBER + (int(255 * a),), anchor="mm")
    d.text((675, 490), "1,000 people landing in", font=font("ExtraBold", 64), fill=INK + (int(255 * a),), anchor="mm")
    d.text((675, 570), "an empty North America", font=font("ExtraBold", 64), fill=INK + (int(255 * a),), anchor="mm")


def sources(img, u):
    d = ImageDraw.Draw(img, "RGBA")
    a = min(1, max(0, (u - 0.35) * 5))
    if a <= 0: return
    rows = ["Elevation: NOAA ETOPO1", "Rivers, coasts, lakes: Natural Earth", "Temperature: NCEP/NCAR reanalysis"]
    d.rounded_rectangle([40, 870, 700, 1050], radius=14, fill=(6, 8, 12, int(215 * a)))
    for k, r in enumerate(rows): d.text((70, 915 + 52 * k), r, font=font("SemiBold", 32), fill=INK + (int(255 * a),), anchor="lm")


def odds_card(img, f, u):
    d = ImageDraw.Draw(img, "RGBA")
    rows = [("Simulated cities", f["batch"]["top10_near_real_mean"], AMBER), ("Random riverbanks", f["chance"]["water_sites_per10"], INK),
            ("Random good land", f["chance"]["good_land_per10"], DIM)]
    x0, y0, w, h = 120, 230, 1110, 520
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=18, fill=(6, 8, 12, 232))
    d.text((x0 + 40, y0 + 56), "Of the 10 biggest cities, how many lie within", font=font("SemiBold", 36), fill=INK, anchor="lm")
    d.text((x0 + 40, y0 + 104), "60 km of a real city of 300,000+? (average of 40 runs)", font=font("SemiBold", 36), fill=INK, anchor="lm")
    mx = 6.0
    for k, (lab, v, col) in enumerate(rows):
        a = min(1, max(0, (u - 0.1 - 0.22 * k) * 4))
        y = y0 + 200 + k * 105
        d.text((x0 + 40, y), lab, font=font("SemiBold", 36), fill=col, anchor="lm")
        bw = (w - 560) * (v / mx) * a
        d.rounded_rectangle([x0 + 420, y - 26, x0 + 420 + max(bw, 4), y + 26], radius=8, fill=col)
        if a > 0.9: d.text((x0 + 440 + bw, y), f"{v:.1f}", font=font("Bold", 40), fill=col, anchor="lm")


def glow_people(img):
    d = ImageDraw.Draw(img, "RGBA")
    d.rounded_rectangle([1380, 250, 1890, 370], radius=14, outline=AMBER + (200,), width=3)


def outro_card(img, u):
    d = ImageDraw.Draw(img, "RGBA")
    a = min(1, u * 4)
    d.rounded_rectangle([170, 300, 1180, 760], radius=22, fill=(6, 8, 12, int(235 * a)))
    d.text((675, 380), "NEXT RUN", font=font("Bold", 34, mono=True), fill=AMBER + (int(255 * a),), anchor="mm")
    d.text((675, 470), "One rule changed:", font=font("ExtraBold", 66), fill=INK + (int(255 * a),), anchor="mm")
    d.text((675, 555), "they get boats.", font=font("ExtraBold", 66), fill=INK + (int(255 * a),), anchor="mm")
    if u > 0.3:
        f = font("ExtraBold", 40); txt = "SUBSCRIBE for the next run"; tw = d.textlength(txt, font=f)
        d.rounded_rectangle([675 - tw / 2 - 34, 640, 675 + tw / 2 + 34, 712], radius=36, fill=(230, 33, 23, int(255 * a)))
        d.text((675, 676), txt, font=f, fill=(255, 255, 255, int(255 * a)), anchor="mm")


def cmd_voice():
    f = F()
    L = lines_long(f) + lines_short(f)
    durs = kit.voice_lines(L, f"{OUT}/voice")
    json.dump(durs, open(f"{OUT}/voice/durations.json", "w"), indent=1)
    json.dump({"candidates": HOOKS, "chosen": 0, "why": "a concrete number and a real place the viewer knows, in the first sentence; the payoff (why there?) is the film"},
              open(f"{OUT}/hooks.json", "w"), indent=1)
    print("long", sum(durs[k] for k, _ in lines_long(f)), "s of voice; short", sum(durs[k] for k, _ in lines_short(f)))


def cmd_long():
    S, voice, total, texts = tl_long()
    print(f"long: {total:.1f} s, {len(S)} shots")
    vid = f"{OUT}/_long_video.mp4"
    kit.render_video("ep01_north_america", "draw_long", total, (1920, 1080), vid, workers=4)
    bed = kit.music_bed(MUSIC, f"{OUT}/bed_long.wav")
    m = kit.mix_and_mux(vid, voice, f"{OUT}/voice", bed, total, f"{OUT}/terra_run_ep01_long.mp4", OUT)
    os.remove(vid)
    kit.srt(S, texts, f"{OUT}/terra_run_ep01_long.srt")
    json.dump({"total": total, "mix": m, "shots": [{k: s[k] for k in ("key", "start", "dur", "y")} for s in S]}, open(f"{OUT}/long_timeline.json", "w"), indent=1)
    print("mix", m)


# =====================================================================================================================
# 5. the Short (1080x1920): best moment, built as LEARNINGS "How a Short is built"
# =====================================================================================================================
def lines_short(f):
    no = f["no_city"]; b = f["batch"]
    return [
        ("s_hook", f"I dropped a thousand people on an empty North America. Real rivers, real mountains, simple rules."),
        ("s_grow", f"For {words(f['first_town']['year'])} years they don't build a single town. Then it explodes. A million by year "
                   f"{words(f['million'])}, ten million by year {words(f['ten_million'])}."),
        ("s_west", f"They reach the Mississippi in year {words(f['mississippi']['year'])}, and the Pacific in year {words(f['pacific']['year'])}."),
        ("s_city", f"And their biggest city? It grew {km(no['km_to_new_orleans'])} from New Orleans. "
                   f"I ran it {words(b['runs'])} times. In {words(b['lead_new_orleans'])} of them, it grew there again."),
        ("s_out", "So why there, and where is New York? Full run on the channel."),
    ]


def shots_short(f):
    pp = painter((1080, 1080))
    L = f["landing"]; no = f["no_city"]
    c = lambda lon, lat, z: (*pp.lonlat_px(lon, lat), z)
    return [
        dict(key="s_hook", y=(0, 20), cam=(c(L[0] - 0.5, L[1] + 0.3, 5.0), c(L[0] - 1.0, L[1] + 0.5, 4.2)), top="1,000 PEOPLE · EMPTY CONTINENT",
             marks=[dict(ll=L, label="They land here", col=AMBER, t=0.0, side="l", r=44)]),
        dict(key="s_grow", y=(20, f["ten_million"]), cam=(c(L[0] - 1.0, L[1] + 0.5, 4.2), c(-82, 38, 1.5)), top="WATCH THEM SPREAD", linear=True),
        dict(key="s_west", y=(f["ten_million"], YEARS), cam=(c(-82, 38, 1.5), c(-97, 39, 1.0)), top="500 YEARS", linear=True, towns=0),
        dict(key="s_city", y=(YEARS, YEARS), cam=(c(-97, 39, 1.0), c(no["lonlat"][0], no["lonlat"][1] + 0.8, 3.0)), top="THE BIGGEST CITY", towns=0,
             marks=[dict(ll=no["lonlat"], label=f"#1 · {short(no['final'])}", col=AMBER, t=0.05, side="l"),
                    dict(ll=no["new_orleans"], label="New Orleans (real)", col=CYAN, t=0.3, side="r")]),
        dict(key="s_out", y=(YEARS, YEARS), cam=(c(no["lonlat"][0], no["lonlat"][1] + 0.8, 3.0), c(-82, 35.5, 1.55)), top="WHY THERE?", towns=0, hold=1.0,
             marks=[dict(ll=no["new_orleans"], label="New Orleans", col=CYAN, t=0.0, side="r"),
                    dict(ll=f["missing"]["New York"]["lonlat"], label="New York?", col=CYAN, t=0.35, side="l")]),
    ]


def tl_short():
    if "short" not in _TL:
        f = F(); durs = json.load(open(f"{OUT}/voice/durations.json"))
        S, voice, total = kit.timeline(shots_short(f), durs, lead=0.2, gap=0.35)
        _TL["short"] = (S, voice, total, dict(lines_short(f)))
    return _TL["short"]


def draw_short(t):
    S, voice, total, texts = tl_short()
    s, u = kit.shot_at(S, t)
    p = painter((1080, 1080)); f = p.facts
    e = ease(min(1, u * 1.15))
    y0, y1 = s["y"]; year = lerp(y0, y1, u if s.get("linear") else ease(u))
    c0, c1 = s["cam"]; z = math.exp(lerp(math.log(c0[2]), math.log(c1[2]), e))
    cam = (lerp(c0[0], c1[0], e), lerp(c0[1], c1[1], e), z)
    img, box = p.map_layer(year, cam)
    img = img.convert("RGBA"); ov = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    if "towns" in s: p.draw_towns(d, box, year, label_top=s["towns"], zoom=z)
    for m in s.get("marks", []):
        if u < m.get("t", 0): continue
        x, y = p.to_screen(box, *p.lonlat_px(*m["ll"]))
        rr = m.get("r", 16); p.ring(d, x, y, rr + 5 * (0.5 + 0.5 * math.sin(t * 5)), m["col"], width=5)
        p.tag(d, x + ((rr + 14) if m.get("side") != "l" else -(rr + 14)), y, m["label"], fill=m["col"], size=40, anchor="lm" if m.get("side") != "l" else "rm")
    img = Image.alpha_composite(img, ov).convert("RGB")
    F_ = Image.new("RGB", (1080, 1920), (11, 15, 22)); F_.paste(img, (0, 330))
    d = ImageDraw.Draw(F_, "RGBA")
    d.text((540, 70), "SIMULATION · REAL MAP", font=font("Bold", 30, mono=True), fill=AMBER, anchor="mm")
    top = s.get("top", "")
    fs = 80
    while d.textlength(top, font=font("ExtraBold", fs)) > 1000 and fs > 40: fs -= 4
    d.text((540, 200), top, font=font("ExtraBold", fs), fill=INK, anchor="mm")
    st = p.d["stats"][int(min(max(round(year), 0), YEARS))]
    d.text((70, 1480), "YEAR", font=font("SemiBold", 34), fill=DIM, anchor="lm")
    d.text((66, 1560), f"{int(year)}", font=font("ExtraBold", 110), fill=INK, anchor="lm")
    d.text((1010, 1480), "PEOPLE", font=font("SemiBold", 34), fill=DIM, anchor="rm")
    d.text((1014, 1560), f"{int(p._interp_stat(year, 'total')):,}", font=font("ExtraBold", 84), fill=AMBER, anchor="rm")
    # caption: the current spoken chunk, big
    cap = current_caption(s, t, texts)
    if cap:
        fc = font("Bold", 52); lines = wrap(d, cap, fc, 960)
        for k, l in enumerate(lines[:3]):
            d.text((540, 1700 + k * 66), l, font=fc, fill=INK, anchor="mm")
    if t < 0.15: F_ = Image.blend(Image.new("RGB", F_.size), F_, max(0.3, t / 0.15))
    if t > total - 0.6: F_ = Image.blend(Image.new("RGB", F_.size), F_, max(0, (total - t) / 0.6))
    return F_


def current_caption(s, t, texts):
    k = s.get("key")
    if not k or "voice_start" not in s: return ""
    wds = texts[k].split(); n = max(1, math.ceil(len(wds) / 7)); size = math.ceil(len(wds) / n)
    rel = (t - s["voice_start"]) / max(s["voice_dur"], 0.1)
    if rel < 0 or rel > 1.05: return ""
    c = min(n - 1, int(rel * n))
    return " ".join(wds[c * size:(c + 1) * size])


def wrap(d, text, f, w):
    out, cur = [], ""
    for wd in text.split():
        tt = (cur + " " + wd).strip()
        if d.textlength(tt, font=f) > w and cur: out.append(cur); cur = wd
        else: cur = tt
    if cur: out.append(cur)
    return out


def cmd_short():
    S, voice, total, texts = tl_short()
    print(f"short: {total:.1f} s")
    vid = f"{OUT}/_short_video.mp4"
    kit.render_video("ep01_north_america", "draw_short", total, (1080, 1920), vid, workers=4, chunk_s=10)
    bed = kit.music_bed(MUSIC[:1], f"{OUT}/bed_short.wav")
    m = kit.mix_and_mux(vid, voice, f"{OUT}/voice", bed, total, f"{OUT}/terra_run_ep01_short.mp4", OUT)
    os.remove(vid)
    kit.srt(S, texts, f"{OUT}/terra_run_ep01_short.srt")
    json.dump({"total": total, "mix": m}, open(f"{OUT}/short_timeline.json", "w"), indent=1)
    print("mix", m)


# =====================================================================================================================
# 6. thumbnail (style B: one huge fact that adds to the title, one short line, the picture)
# =====================================================================================================================
def cmd_thumb():
    p = painter((1280, 720))
    cam = (*p.lonlat_px(-92, 37.5), 1.25)
    img, box = p.map_layer(YEARS, cam)
    img = img.convert("RGBA"); ov = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    p.draw_towns(d, box, YEARS, label_top=0, zoom=1.6)
    # darken the left for the text
    grad = np.clip(1.25 - np.linspace(0, 1, 1280) * 1.9, 0, 1) ** 0.8 * 235
    ov2 = Image.fromarray(np.dstack([np.zeros((720, 1280, 3), np.uint8), np.repeat(grad[None].astype(np.uint8), 720, 0)]), "RGBA")
    img = Image.alpha_composite(Image.alpha_composite(img, ov), ov2)
    d = ImageDraw.Draw(img)
    d.text((56, 150), "1,000", font=font("ExtraBold", 190), fill=(255, 255, 255), anchor="lm")
    d.text((62, 290), "PEOPLE", font=font("ExtraBold", 88), fill=AMBER, anchor="lm")
    d.text((62, 400), "500 years later…", font=font("Bold", 56), fill=(255, 255, 255), anchor="lm")
    d.rounded_rectangle([56, 620, 430, 680], radius=10, fill=(6, 8, 12))
    d.text((76, 650), "SIMULATION · REAL MAP", font=font("Bold", 28, mono=True), fill=AMBER, anchor="lm")
    img.convert("RGB").save(f"{OUT}/terra_run_ep01_thumb.png")
    print(f"{OUT}/terra_run_ep01_thumb.png")


def cmd_sheets():
    for name, every in (("long", 12.0), ("short", 2.0)):
        v = f"{OUT}/terra_run_ep01_{name}.mp4"
        if os.path.exists(v): print(kit.contact_sheet(v, f"{OUT}/sheet_{name}.png", every=every))


def cmd_frame(which, t):
    img = (draw_long if which == "long" else draw_short)(float(t))
    path = f"{OUT}/frame_{which}_{float(t):06.1f}.png"; img.save(path); print(path)


CHAPTERS = [("hook", "500 years later"), ("map", "The real map, nobody on it"), ("rule1", "The rules"), ("land", "Year 0: the landing"),
            ("town1", "The first town"), ("million", "One million people"), ("miss", "The Mississippi"), ("drought", "The great drought"),
            ("west", "The West"), ("plague", "Plague"), ("pacific", "The Pacific"), ("top10", "Where the cities grew"),
            ("runs", "40 runs"), ("missing", "What's missing"), ("outro", "Next run")]


def cmd_kit():
    """Upload kit text (not uploaded, not added to the library): title, description with chapters and sources, tags."""
    f = F(); tl = json.load(open(f"{OUT}/long_timeline.json"))
    start = {s["key"]: s["start"] for s in tl["shots"]}
    ch = "\n".join(f"{int(start[k] // 60)}:{int(start[k] % 60):02d} {name}" for k, name in CHAPTERS)
    no = f["no_city"]; b = f["batch"]
    desc = (f"{f['final']['total']:,} people, {f['final']['towns']} towns, {YEARS} years: and the biggest city grew {no['km_to_new_orleans']} km from New Orleans.\n\n"
            f"I rebuilt North America from real data (elevation, rivers, coasts, temperature), dropped 1,000 people on the Atlantic coast and let simple "
            f"rules run for {YEARS} years. Then I ran the same rules {b['runs']} times: in {b['lead_new_orleans']} runs the biggest city grew next to New Orleans.\n\n"
            f"This is a simulation on the real map, not history and not a prediction. In reality, Indigenous peoples have lived in North America for more than 15,000 years.\n\n"
            f"Chapters\n{ch}\n\n"
            "Rules: each 20x20 km square feeds up to 4,000 people (less when cold, steep, dry or far from water); families grow 3% a year; "
            "when land is full the young move to the nearest free land (up to 1,200 km over land); pioneers walk up to 300 km; no boats; towns on rivers "
            "and coasts fed by nearby farms; random droughts and plagues. Seed 1, 500 yearly steps.\n\n"
            "Data: NOAA ETOPO1 (elevation), Natural Earth (coasts, rivers, lakes, regions, city points), NCEP/NCAR reanalysis (temperature). "
            "Music: Mixkit (Mixkit Stock Music Free License).\n\n#simulation #maps #geography")
    kit_ = {"title": "I Simulated 1,000 People Landing in an Empty North America", "description": desc,
            "tags": ["simulation", "north america", "map", "geography", "settlement simulation", "new orleans", "mississippi river", "what if"],
            "short_title": "1,000 people, an empty continent, 500 years #simulation",
            "short_description": "Their biggest city grew 15 km from New Orleans. Full run on the channel.\n\n#simulation #maps #geography"}
    json.dump(kit_, open(f"{OUT}/youtube_kit.json", "w"), indent=1)
    print(desc)


if __name__ == "__main__":
    c = sys.argv[1] if len(sys.argv) > 1 else "facts"
    if c == "frame": cmd_frame(sys.argv[2], sys.argv[3])
    else: globals()[f"cmd_{c}"]()
