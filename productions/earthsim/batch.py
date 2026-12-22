"""Run many seeds of an episode's rules and keep a compact summary per run (for "in N of M runs ..." lines).

    python3 batch.py north_america 50 out/batch_na.json [years]
"""
import json, sys, os
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world import World
from sim import Run, Params


def one(args):
    region, seed, years = args
    w = World.build(region)
    r = Run(w, seed, Params(years=years)).run()
    top = sorted(r.towns, key=lambda t: -t.pop)[:15]
    return {"seed": seed, "landing": r.lonlat(r.landing), "final": r.stats[-1] | {"droughts": None},
            "reached": r.reached, "top": [{"id": t.id, "lonlat": r.lonlat((t.i, t.j)), "pop": round(t.pop), "founded": t.founded} for t in top],
            "plagues": sum(1 for e in r.log if e["kind"] == "plague")}


if __name__ == "__main__":
    region, n, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    years = int(sys.argv[4]) if len(sys.argv) > 4 else 500
    World.build(region)
    with Pool(4) as p: res = p.map(one, [(region, s, years) for s in range(1, n + 1)])
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    json.dump(res, open(out, "w"), indent=1)
    print("wrote", out, len(res))
