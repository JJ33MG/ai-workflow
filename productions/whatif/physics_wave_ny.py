"""What If 72: the highest wave ever measured (Lituya Bay, Alaska, 9 July 1958: water up to 1,720 ft = 524 m on the opposite slope) in New York.
Sources: USGS Professional Paper 354-C (Miller 1960), USGS "Lituya Bay 1958", NASA Earth Observatory 147557; about 30 m where the boat Edrie lay (AGU Landslide Blog; the
paper says about 100 ft or less at sight); Empire State Building 1,454 ft with antenna (its own fact sheet), One World Trade Center 1,776 ft (CTBUH); shipping channels 50 ft
(US Army Corps of Engineers); a single wave breaks at 0.78 x the depth (McCowan 1894, used in the Shore Protection Manual); African elephant about 6 t (average adult male African bush elephant 6.0 t (Larramendi 2016, range 5.2-6.9 t)).
524 m is a run-up on a slope, not a free wave: in the film we ask what THAT HEIGHT of water is in New York, and then say why it cannot come there."""
import math
G, RHO, FT = 9.80665, 1025.0, .3048; RUNUP, ESB, WTC, CHANNEL, ELE = 1720 * FT, 1454 * FT, 1776 * FT, 50 * FT, 6000.0
OVER = RUNUP - ESB; TIP = WTC - RUNUP; LOAD = RHO * RUNUP / 1000; HERD = LOAD * 1000 / ELE; SPEED = math.sqrt(G * RUNUP); KMH = SPEED * 3.6
def load2(n=5000): dz = RUNUP / n; return sum(RHO * G * dz for _ in range(n)) / G / 1000          # stacking layers of water
def speed2(L=200e3): k = 2 * math.pi / L; return math.sqrt(G / k * math.tanh(k * RUNUP))            # full dispersion relation, a very long wave
def dist(a, b, R=6371008.8): (p, l), (q, m) = [(math.radians(x), math.radians(y)) for x, y in (a, b)]; return 2 * R * math.asin(math.sqrt(math.sin((q - p) / 2) ** 2 + math.cos(p) * math.cos(q) * math.sin((m - l) / 2) ** 2))
def dist2(a, b, R=6371008.8): y = math.radians(b[0] - a[0]) * R; x = math.radians(b[1] - a[1]) * R * math.cos(math.radians((a[0] + b[0]) / 2)); return math.hypot(x, y)
BATTERY, PARK = (40.7033, -74.0170), (40.7680, -73.9819); WAY = dist(BATTERY, PARK); RUN = WAY / SPEED; BREAK = .78 * CHANNEL; BREAK2 = .82 * CHANNEL
def check():
    assert abs(load2() / LOAD - 1) < 1e-6 and abs(speed2() / SPEED - 1) < .001 and abs(dist2(BATTERY, PARK) / WAY - 1) < 1e-3
    assert 523 < RUNUP < 525 and OVER > 60 + 16 and 0 < TIP < 20 and 500 < LOAD < 560 and 250 < KMH < 262 and 90 < RUN < 120 and 11 < BREAK < BREAK2 < 13
if __name__ == "__main__":
    check(); print(f"run-up {RUNUP:.1f} m | over ESB {OVER:.1f} | WTC sticks out {TIP:.1f} | {LOAD:.0f} t/m2 = {HERD:.0f} elephants | {KMH:.0f} km/h ({speed2() * 3.6:.0f}) | {WAY / 1000:.2f} km ({dist2(BATTERY, PARK) / 1000:.2f}) in {RUN:.0f} s | breaks at {BREAK:.1f}-{BREAK2:.1f} m")
