"""Terra Run settlement engine: people on the real map, simple honest rules, seeded, with an event log.

One step = one simulated year. Every number the video says or shows is read from `Run.log` / `Run.stats`.

RULES (also shown on screen and in the description; change them per episode, never silently):
  land      Each 20x20 km cell can feed at most K people (K_MAX at best, = 10 people per km2, a farming density).
            K shrinks with cold (NCEP mean temperature: nothing at -2 C or colder, full at 10 C or warmer), steep or high
            ground (ETOPO1), mapped deserts (Natural Earth) and distance from water (rivers, lakes, coast).
  growth    Every family grows by GROWTH a year (3%: a doubling every ~23 years).
  hunger    What a cell cannot feed (above K) must move on, over land, to the nearest free land within 1,200 km.
            The frontier can only take so many a year: who finds no room stays on the road (10% of them die each
            year). Full cells only keep growing as fast as the frontier takes their children; with no free land
            within reach they stop growing.
  moving    Every year some people move to the neighbouring cells with the most free room; more the fuller home is.
            Mountains make a move cost more, following a river makes it cheaper, nobody crosses open water.
  pioneers  From full cells, small parties (50-300 people) walk up to 300 km to the best empty land they can reach.
  towns     A town is founded on the best water site (river, river mouth, lake or sea shore) where 25,000+ farmers live
            within 100 km and no town stands within 160 km. Towns grow only by people moving in, up to what their
            hinterland can feed and trade.
  droughts  Random droughts (chance DROUGHT_P a year) cut K to 40% at the centre of a circle of 150-450 km for 2-7 years.
  plagues   Crowded towns can catch an epidemic; it kills 15-40% of the town and spreads along to nearby towns.
"""
import math
from dataclasses import dataclass, field

import numpy as np
from scipy.ndimage import binary_dilation, uniform_filter, maximum_filter, distance_transform_edt, gaussian_filter

K_MAX = 4000.0
GROWTH = 0.03
DROUGHT_P = 0.05
WALK_MAX = 60          # cells (1,200 km): how far people walk to find free land


@dataclass
class Params:
    start_people: int = 1000
    years: int = 600
    k_max: float = K_MAX
    growth: float = GROWTH
    drought_p: float = DROUGHT_P
    plague_base: float = 0.004
    town_hinterland: float = 25000.0
    town_spacing_cells: int = 8
    pioneer_rate: float = 0.04
    landing: tuple | None = None          # (row, col); None = the seed picks an Atlantic coast cell


@dataclass
class Town:
    id: int; i: int; j: int; pop: float; founded: int; site: float; name: str
    peak: float = 0.0; plague_until: int = -1


def disk(r):
    ys, xs = np.mgrid[-r:r + 1, -r:r + 1]
    return (ys ** 2 + xs ** 2) <= r * r


class Run:
    def __init__(self, world, seed, params=None):
        self.w, self.seed, self.p = world, seed, params or Params()
        self.rng = np.random.default_rng(seed)
        w = world; self.km = w.sim.km
        land = w.land
        # ---- carrying capacity from the real grids ------------------------------------------------------------------
        fT = np.clip((w.temp + 2.0) / 12.0, 0, 1) * np.where(w.temp > 24, np.clip(1 - (w.temp - 24) / 20, 0.6, 1), 1)
        fS = np.clip(1 - w.slope / 0.045, 0.12, 1) * np.where(w.elev > 2500, 0.35, 1)
        river_any = w.river_rank < 99
        river_big = w.river_rank <= 4
        near_river = binary_dilation(river_any, iterations=1) & land
        near_big = binary_dilation(river_big, iterations=1) & land
        ocean = binary_dilation(~land & ~w.lake, iterations=1) & land
        self.sea_coast = ocean
        shore = w.coast | w.lakeshore
        fW = np.where(near_big, 1.0, np.where(near_river | shore, 0.9, 0.45))
        fD = np.where(w.desert(), 0.12, 1.0)
        self.K0 = (self.p.k_max * fT * fS * fW * fD * land).astype(np.float64)
        self.fT, self.fS = fT, fS
        # ---- town site quality (water) -----------------------------------------------------------------------------
        conf = uniform_filter((w.river_rank <= 6).astype(float), 3) * 9 >= 4      # two rivers meeting
        site = np.where(river_big, 3.0, np.where(w.river_rank <= 6, 2.0, np.where(river_any, 1.5, 0.0)))
        site = np.where(shore, np.maximum(site, 2.0) + np.where(river_any, 1.5, 0), site)
        site = site + np.where(conf & river_any, 1.0, 0)
        self.site = site * np.clip(fT, 0.2, 1) * fS * land
        # ---- movement cost: per cell a factor >= 1 (mountains), rivers cheaper -----------------------------------------
        self.cost = (1 + 30 * w.slope + np.where(w.elev > 2000, 1.0, 0)) * np.where(near_river, 0.7, 1.0)
        self.cost[~land] = 1e9
        self.land = land
        # ---- state ---------------------------------------------------------------------------------------------------
        self.P = np.zeros_like(self.K0)
        self.pending = np.zeros_like(self.K0)
        self.towns: list[Town] = []
        self.droughts = []        # (i, j, radius_cells, until_year, id)
        self.year = 0
        self.log, self.stats, self.frames, self.town_frames = [], [], [], []
        self.reached = {}
        self.deaths = {"hunger": 0.0, "plague": 0.0}
        self._offs = [(dy, dx) for dy in range(-2, 3) for dx in range(-2, 3) if (dy, dx) != (0, 0) and dy * dy + dx * dx <= 5]
        self._last_leader = None
        self._milestones = [10_000, 100_000, 1_000_000, 10_000_000, 50_000_000, 100_000_000]
        self._town_ms = [10_000, 100_000, 500_000, 1_000_000]
        self.land_here()

    # ------------------------------------------------------------------------------------------------------------------
    def event(self, kind, text, cell=None, **nums):
        e = {"year": self.year, "kind": kind, "text": text, **nums}
        if cell is not None: e["cell"] = [int(cell[0]), int(cell[1])]; e["lonlat"] = self.lonlat(cell)
        self.log.append(e)

    def lonlat(self, cell):
        return [round(float(self.w.lon[cell]), 2), round(float(self.w.lat[cell]), 2)]

    def land_here(self):
        w = self.w
        if self.p.landing is None:
            cand = np.argwhere(self.sea_coast & (w.lon > -82) & (w.lat > 30) & (w.lat < 45) & (self.K0 > 0.6 * self.p.k_max))
            cell = tuple(cand[self.rng.integers(len(cand))])
        else:
            cell = self.p.landing
        self.landing = cell
        self.P[cell] = self.p.start_people
        self.event("landing", f"{self.p.start_people:,} people land on the coast", cell, people=self.p.start_people)

    # ------------------------------------------------------------------------------------------------------------------
    def K(self):
        K = self.K0.copy()
        if self.droughts:
            H, W = K.shape; yy, xx = np.mgrid[0:H, 0:W]
            for (i, j, r, until, _id) in self.droughts:
                d = np.hypot(yy - i, xx - j) / r
                K *= np.where(d < 1, 0.4 + 0.6 * d ** 2, 1.0)
        return K

    def step(self):
        p, rng = self.p, self.rng
        self.year += 1
        self.droughts = [d for d in self.droughts if d[3] >= self.year]
        if rng.random() < p.drought_p: self.start_drought()
        K = self.K(); P = self.P
        # growth (logistic)
        with np.errstate(divide="ignore", invalid="ignore"):
            fill = np.where(K > 1, P / np.maximum(K, 1), np.where(P > 0, 10.0, 0))
        # every family grows; what the land cannot feed must move on. Where no free land is within reach, full cells
        # stop growing (people marry later, have fewer children) instead of breeding into a famine.
        reach = self.free_dist(K) <= WALK_MAX
        # full cells only keep growing as fast as the frontier takes their children (last years' share placed)
        P += p.growth * P * np.where(fill < 1, np.where(reach, 1.0, np.clip(1 - fill, 0, 1)),
                                     np.where(reach, getattr(self, "absorb", 1.0), 0.0))
        # hunger
        over = np.maximum(P - K, 0)
        forced = over
        P -= over
        # moving: voluntary + forced
        mob = np.clip(0.02 + 0.10 * np.minimum(fill, 1.0) ** 2, 0, 0.12)
        movers = P * mob * (P > 0.5)
        must = forced + self.pending
        P -= movers; movers += must; self.pending = np.zeros_like(P)
        # pioneers leave from full cells
        pion = np.where((P > 150) & (fill > 0.3), P * p.pioneer_rate * np.clip(fill, 0, 1), 0.0)
        P -= pion
        # towns pull a share of nearby movers
        movers, must = self.town_pull(movers, must)
        # the rest spread to neighbours with room
        self.spread(movers, must, K)
        self.send_pioneers(pion, K)
        self.update_towns()
        self.found_towns()
        self.plagues()
        np.maximum(self.P, 0, out=self.P); self.P[self.P < 1e-3] = 0
        self.record()

    def spread(self, movers, must, K):
        """Movers go to the neighbouring cells (up to 2 cells, ~40 km) with the most free room, cheaper downhill and
        along rivers. No cell takes more than 90% of its free room. Who finds no place: by choice -> stays home;
        must move (hunger, the town had no room) -> walks on to the nearest free land."""
        P = self.P; room = np.maximum(K - P, 0) * self.land
        ws = []
        for dy, dx in self._offs:
            dist = math.hypot(dy, dx)
            tgt_room = np.roll(room, (-dy, -dx), (0, 1))
            tgt_cost = np.roll(self.cost, (-dy, -dx), (0, 1))
            ws.append(tgt_room / (K.max() + 1) * np.exp(-dist * 0.5 * (self.cost + tgt_cost)))
        tot = sum(ws); ok = tot > 1e-12; tot = np.where(ok, tot, 1)
        flows = [np.roll(movers * wgt / tot * ok, (dy, dx), (0, 1)) for (dy, dx), wgt in zip(self._offs, ws)]
        incoming = sum(flows)
        f = np.where(incoming > 0, np.minimum(1.0, 0.9 * room / np.maximum(incoming, 1e-12)), 1.0)
        P += incoming * f
        sent = sum(np.roll(fl * f, (-dy, -dx), (0, 1)) for (dy, dx), fl in zip(self._offs, flows))
        left = np.maximum(movers - sent, 0)
        share_must = np.where(movers > 0, np.minimum(must / np.maximum(movers, 1e-12), 1), 0)
        P += left * (1 - share_must)
        self.walk(left * share_must, K)

    def nearest_free(self, K):
        """For every land cell: steps (8-connected, over land only: nobody walks on water) to the nearest free cell
        (K > 300 and under half full), and that cell. Cached per year."""
        if getattr(self, "_nf_year", None) == self.year: return self._nf
        H, W = self.P.shape
        free = self.land & (K > 300) & (self.P < 0.5 * K)
        dist = np.full((H, W), 10 ** 6, np.int32); li = np.full((H, W), -1, np.int32); lj = np.full((H, W), -1, np.int32)
        fi, fj = np.nonzero(free); dist[fi, fj] = 0; li[fi, fj] = fi; lj[fi, fj] = fj
        front = free.copy()
        for step in range(1, WALK_MAX + 1):
            if not front.any(): break
            new = np.zeros_like(front)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if dy == 0 and dx == 0: continue
                    ys0, ys1 = max(0, dy), H + min(0, dy); xs0, xs1 = max(0, dx), W + min(0, dx)   # target slice
                    src = front[ys0 - dy:ys1 - dy, xs0 - dx:xs1 - dx]
                    tgt = (dist[ys0:ys1, xs0:xs1] > step) & self.land[ys0:ys1, xs0:xs1] & src
                    if not tgt.any(): continue
                    dist[ys0:ys1, xs0:xs1][tgt] = step
                    li[ys0:ys1, xs0:xs1][tgt] = li[ys0 - dy:ys1 - dy, xs0 - dx:xs1 - dx][tgt]
                    lj[ys0:ys1, xs0:xs1][tgt] = lj[ys0 - dy:ys1 - dy, xs0 - dx:xs1 - dx][tgt]
                    new[ys0:ys1, xs0:xs1] |= tgt
            front = new
        self._nf, self._nf_year = (dist, li, lj, free), self.year
        return self._nf

    def free_dist(self, K):
        return self.nearest_free(K)[0]

    def walk(self, over, K):
        """People with no room nearby walk over land to the nearest free land (up to WALK_MAX cells), spread around it."""
        if over.sum() < 1: self.P += over; return
        dist, ii, jj, free = self.nearest_free(K)
        go = (over > 0) & (dist <= WALK_MAX)
        arr = np.zeros_like(self.P)
        np.add.at(arr, (ii[go], jj[go]), over[go])
        self.walked = float(over[go].sum())
        room = np.maximum(K - self.P, 0) * self.land
        want = float(over[go].sum())
        spread = gaussian_filter(arr, 2.0) * room
        s = spread.sum()
        spread = spread * (want / s) if s > 0 else np.zeros_like(arr)
        placed = np.minimum(spread, 0.9 * room)       # the frontier can only take so many a year
        ratio = float(placed.sum()) / want if want > 0 else 1.0
        self.P += placed
        self.absorb = 0.7 * getattr(self, "absorb", 1.0) + 0.3 * ratio
        # who found no room stays on the road: 10% of them die each year, the rest try again next year
        road = over * go * (1 - ratio)
        self.pending += 0.9 * road
        self.on_road = float(road.sum())
        self.starve(0.1 * road + over * ~go)

    def starve(self, died):
        self.deaths["hunger"] += float(died.sum())
        self._drought_toll(died)

    def path_ok(self, a, b, n=12):
        """Straight walk a->b: never over open water. Returns the average cost factor along it (or None)."""
        ys = np.linspace(a[0], b[0], n).round().astype(int); xs = np.linspace(a[1], b[1], n).round().astype(int)
        if not self.land[ys, xs].all(): return None
        return float(self.cost[ys, xs].mean())

    def send_pioneers(self, pion, K):
        total = pion.sum()
        if total < 50: self.P += pion; return
        rng = self.rng
        n = int(min(400, max(1, total // 150)))
        flat = pion.ravel(); prob = flat / flat.sum()
        srcs = rng.choice(flat.size, size=n, p=prob)
        H, W = self.P.shape; R = 15
        budget = pion.copy()
        for s in srcs:
            si, sj = divmod(int(s), W)
            size = min(budget[si, sj], float(rng.integers(50, 301)))
            if size < 30: continue
            best, bw = None, 0.0
            for _ in range(30):
                di, dj = rng.integers(-R, R + 1, 2)
                if di * di + dj * dj > R * R or (di == 0 and dj == 0): continue
                ti, tj = si + di, sj + dj
                if not (0 <= ti < H and 0 <= tj < W) or not self.land[ti, tj]: continue
                if self.P[ti, tj] > 0.1 * K[ti, tj] or K[ti, tj] < 400 or self.P[ti, tj] + size > 0.9 * K[ti, tj]: continue
                c = self.path_ok((si, sj), (ti, tj))
                if c is None: continue
                d = math.hypot(di, dj) * self.km
                same_river = self.w.river_names.get((si, sj)) and self.w.river_names.get((si, sj)) == self.w.river_names.get((ti, tj))
                wgt = K[ti, tj] * math.exp(-d * c * (0.5 if same_river else 1) / 250.0)
                if wgt > bw: best, bw = (ti, tj, d, same_river), wgt
            if best is None: continue
            ti, tj, d, same_river = best
            budget[si, sj] -= size; self.P[ti, tj] += size
            self.check_reach((ti, tj), size, (si, sj), d)
        self.P += budget

    # ---- towns -------------------------------------------------------------------------------------------------------
    def town_pull(self, movers, must):
        if not self.towns: return movers, must
        H, W = movers.shape; R = 8; dk = disk(R)
        ys, xs = np.mgrid[-R:R + 1, -R:R + 1]; dist = np.hypot(ys, xs) + 1
        best = np.zeros_like(movers); who = np.full(movers.shape, -1)
        for k, t in enumerate(self.towns):
            i0, i1, j0, j1 = max(0, t.i - R), min(H, t.i + R + 1), max(0, t.j - R), min(W, t.j + R + 1)
            att = (t.pop * t.site / dist * dk)[i0 - t.i + R:i1 - t.i + R, j0 - t.j + R:j1 - t.j + R]
            sub = best[i0:i1, j0:j1]; m = att > sub
            sub[m] = att[m]; who[i0:i1, j0:j1][m] = k
        share = np.where(who >= 0, 0.20, 0.0)
        offer = movers * share
        caps = self.town_caps()
        taken = np.zeros_like(movers)
        for k, t in enumerate(self.towns):
            m = who == k
            o = float(offer[m].sum()); room = max(0.0, caps[k] - t.pop)
            if o <= 0 or room <= 0: continue
            f = min(1.0, room / o)
            t.pop += o * f; taken[m] = offer[m] * f
        frac = np.where(movers > 0, 1 - taken / np.maximum(movers, 1e-12), 1)
        return movers - taken, must * frac

    def town_caps(self):
        """What each town's hinterland can feed and trade: farmers within ~160 km, plus long-distance trade
        (farmers within ~500 km) for the best water sites."""
        h160 = self.hinterland(8); h500 = self.hinterland(25)
        return [0.06 * h160[t.i, t.j] * (t.site / 3.0) + 0.03 * h500[t.i, t.j] * (t.site / 4.0) ** 3 for t in self.towns]

    def hinterland(self, R):
        """Rural people within R cells of every cell (square-window sum, fast)."""
        return uniform_filter(self.P, 2 * R + 1, mode="constant") * (2 * R + 1) ** 2

    def update_towns(self):
        if not self.towns: return
        caps = self.town_caps()
        for t, cap in zip(self.towns, caps):
            if t.pop > cap:
                ex = t.pop - cap; t.pop = cap
                self.pending[t.i, t.j] += ex    # they leave the town next year like any other movers
            t.peak = max(t.peak, t.pop)
            for ms in self._town_ms:
                key = f"town{ms}"
                if t.pop >= ms and key not in self.reached:
                    self.reached[key] = self.year
                    self.event("town_size", f"{t.name} passes {ms:,} people", (t.i, t.j), town=t.id, people=round(t.pop))
        lead = max(self.towns, key=lambda t: t.pop)
        if lead.pop > 5000 and self._last_leader != lead.id:
            if self._last_leader is not None:
                self.event("new_leader", f"{lead.name} becomes the largest town", (lead.i, lead.j), town=lead.id, people=round(lead.pop))
            self._last_leader = lead.id

    def found_towns(self):
        if self.year % 3: return
        H, W = self.P.shape
        h100 = self.hinterland(5)
        ok = (h100 >= self.p.town_hinterland) & (self.site >= 2.0)
        if self.towns:
            near = np.zeros_like(ok); S = self.p.town_spacing_cells; dk = disk(S)
            for t in self.towns:
                i0, i1, j0, j1 = max(0, t.i - S), min(H, t.i + S + 1), max(0, t.j - S), min(W, t.j + S + 1)
                near[i0:i1, j0:j1] |= dk[i0 - t.i + S:i1 - t.i + S, j0 - t.j + S:j1 - t.j + S]
            ok &= ~near
        if not ok.any(): return
        score = np.where(ok, self.site * np.sqrt(np.maximum(h100, 0)), 0)
        # greedy: best sites first, keep the spacing
        for _ in range(12):
            k = int(score.argmax())
            if score.flat[k] <= 0: break
            i, j = divmod(k, W)
            tid = len(self.towns) + 1
            take = min(0.02 * h100[i, j], self.P[max(0, i - 2):i + 3, max(0, j - 2):j + 3].sum() * 0.3)
            # the founders come from the surrounding farms
            win = self.P[max(0, i - 2):i + 3, max(0, j - 2):j + 3]; win *= (1 - take / max(win.sum(), 1))
            t = Town(tid, i, j, take, self.year, float(self.site[i, j]), f"Town {tid}")
            self.towns.append(t)
            if tid == 1: self.event("first_town", f"The first town is founded", (i, j), town=tid, people=round(take))
            else: self.event("town", f"{t.name} is founded", (i, j), town=tid, people=round(take))
            S = self.p.town_spacing_cells; dk = disk(S)
            i0, i1, j0, j1 = max(0, i - S), min(H, i + S + 1), max(0, j - S), min(W, j + S + 1)
            score[i0:i1, j0:j1][dk[i0 - i + S:i1 - i + S, j0 - j + S:j1 - j + S]] = 0

    def plagues(self):
        rng = self.rng
        sick = [t for t in self.towns if t.plague_until == self.year - 1 and t.pop > 0]
        new = []
        for t in self.towns:
            if t.pop < 50_000 or t.plague_until >= self.year - 25: continue
            p = self.p.plague_base * math.sqrt(t.pop / 100_000)
            # spread from a town that was sick last year, within 400 km
            for s in sick:
                if s is not t and math.hypot(s.i - t.i, s.j - t.j) * self.km < 300: p = max(p, 0.20)
            if rng.random() < p: new.append(t)
        for t in new:
            frac = float(rng.uniform(0.15, 0.40)); dead = t.pop * frac
            t.pop -= dead; t.plague_until = self.year
            win = self.P[max(0, t.i - 3):t.i + 4, max(0, t.j - 3):t.j + 4]; rural = win.sum() * 0.08; win *= 0.92
            self.deaths["plague"] += dead + rural
            self.event("plague", f"Plague in {t.name}", (t.i, t.j), town=t.id, dead=round(dead + rural), share=round(frac * 100))

    def start_drought(self):
        rng = self.rng
        cand = np.argwhere(self.K0 > 500)
        i, j = cand[rng.integers(len(cand))]
        r_km = float(rng.uniform(150, 450)); dur = int(rng.integers(2, 8))
        did = len([e for e in self.log if e["kind"] == "drought"]) + 1
        self.droughts.append((int(i), int(j), r_km / self.km, self.year + dur - 1, did))
        people = float(self.P[max(0, int(i - r_km / self.km)):int(i + r_km / self.km) + 1, max(0, int(j - r_km / self.km)):int(j + r_km / self.km) + 1].sum())
        self.event("drought", f"Drought for {dur} years", (int(i), int(j)), id=did, radius_km=round(r_km), years=dur, people_in_area=round(people))

    def _drought_toll(self, died):
        for (i, j, r, until, did) in self.droughts:
            r = int(r) + 1
            d = float(died[max(0, i - r):i + r + 1, max(0, j - r):j + r + 1].sum())
            for e in reversed(self.log):
                if e["kind"] == "drought" and e["id"] == did: e["dead"] = e.get("dead", 0) + round(d); break

    # ---- milestones ----------------------------------------------------------------------------------------------------
    def check_reach(self, cell, size, src, d):
        w = self.w; i, j = cell
        checks = []
        rn = w.river_names.get((i, j))
        if rn in ("Mississippi", "Ohio", "Missouri", "St. Lawrence", "Rio Grande", "Colorado", "Columbia", "Tennessee", "Arkansas", "Sacramento"):
            checks.append((f"river:{rn}", f"Pioneers reach the {rn} River"))
        reg = w.region[i, j]
        if reg: nm = w.region_names[reg - 1]; checks.append((f"region:{nm}", f"Pioneers reach the {nm.title()}"))
        if self.sea_coast[i, j] and w.lon[i, j] < -114: checks.append(("pacific", "Pioneers reach the Pacific"))
        if self.sea_coast[i, j] and w.lat[i, j] < 31 and -98 < w.lon[i, j] < -82: checks.append(("gulf", "Pioneers reach the Gulf of Mexico"))
        if w.lakeshore[i, j] and -93 < w.lon[i, j] < -75 and w.lat[i, j] > 41: checks.append(("greatlakes", "Pioneers reach the Great Lakes"))
        for key, text in checks:
            if key not in self.reached:
                self.reached[key] = self.year
                self.event("reach", text, cell, key=key, party=round(size), walked_km=round(d))

    def record(self):
        P = self.P; tot_rural = float(P.sum()); urban = float(sum(t.pop for t in self.towns))
        total = tot_rural + urban
        for ms in self._milestones:
            if total >= ms and f"pop{ms}" not in self.reached:
                self.reached[f"pop{ms}"] = self.year
                self.event("population", f"{ms:,} people", people=round(total))
        settled = float((P >= 20).sum()) * self.km ** 2
        lead = max(self.towns, key=lambda t: t.pop) if self.towns else None
        drought_people = 0.0
        self.stats.append({"year": self.year, "total": round(total), "rural": round(tot_rural), "urban": round(urban),
                           "towns": sum(1 for t in self.towns if t.pop >= 1000), "cities": sum(1 for t in self.towns if t.pop >= 100_000),
                           "largest": round(lead.pop) if lead else 0, "largest_id": lead.id if lead else 0,
                           "settled_km2": round(settled), "dead_hunger": round(self.deaths["hunger"]), "dead_plague": round(self.deaths["plague"]),
                           "droughts": [[d[0], d[1], round(d[2], 1)] for d in self.droughts]})
        self.frames.append(P.astype(np.float32).copy())
        self.town_frames.append([(t.id, t.i, t.j, round(t.pop)) for t in self.towns])

    def run(self):
        self.record()
        while self.year < self.p.years: self.step()
        return self
