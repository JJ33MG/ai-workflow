"""What If 16: you shrink to the size of an ant. Every number two ways.
The person: 1.75 m, 70 kg, body density 985 kg/m3 (so 71.1 litres), shrunk evenly to 5 mm: k = 350 in every length.
Same body, same tissue, same air. Square-cube law: lengths / k, areas / k^2, volumes and masses / k^3.
Values:
- Air at 20 C, sea level: 1.204 kg/m3 (ISA/CRC table value), viscosity 1.81e-5 Pa s. g = 9.80665 m/s2 (standard).
- Drag: Cd 1.0 on a frontal area of 0.38 m2 (belly-down). Check: it gives 54.8 m/s = 197 km/h for full-size you, the
  usual ~200 km/h (120 mph) of a belly-to-earth skydiver. Tiny you: Reynolds number ~1,000, still the regime where drag
  grows with v^2, so the same formula holds (sphere Cd at Re 1,000 is ~0.47; a sprawled body ~1).
- Strength: muscle force grows with cross-section (area). Assumption: full-size you can lift your own weight.
- Rice: 1,000 grains weigh about 25 g (long-grain rice, 20-30 g; IRRI), a grain is ~7 mm long.
- Elephant: an adult male African elephant ~6 t.
- Food: 2,000 kcal a day (the reference adult intake on food labels, EU/US). Sugar 4 kcal/g (Atwater). Sucrose density
  1.59 g/cm3; a granulated sugar crystal is ~0.5 mm across. Heat loss scales with skin area (a lower bound: the convective
  heat transfer coefficient grows as things get smaller, so the real loss is even higher). Skin area: DuBois formula.
- Walking: step length 0.415 x height (a standard gait rule of thumb), 1.4 m/s (typical adult walking speed), leg (hip
  height) 0.53 x height. Small walkers move at the same Froude number v^2/(g L) (Alexander 1989, dynamic similarity).
- Raindrops: fall speeds measured by Gunn & Kinzer 1949 (2 mm: 6.49 m/s, 5 mm: 9.09 m/s), checked with the fit of Atlas
  et al. 1973 (physics_rain.py). Water 1,000 kg/m3.
- Burj Khalifa 828 m; Eiffel Tower 330 m (with antennas). A chair seat ~45 cm (EN 1729 / office chairs 42-48 cm).
- Voice: mean male speaking pitch ~120 Hz, female ~210 Hz (Titze 1994, Principles of Voice Production). Vocal folds
  vibrate like strings: f = (1/2L) sqrt(stress/density), same tissue so f grows as 1/L. Vocal tract ~17 cm (quarter-wave
  tube, first resonance c/4L). Speed of sound 343 m/s (20 C).
- Hearing: humans 20 Hz-20 kHz; dog 67 Hz-45 kHz (Heffner 1983); cat 48 Hz-85 kHz (Heffner & Heffner 1985, Hearing
  Research 19:85). Mice sing at 30-110 kHz (Holy & Guo 2005, PLoS Biology), so tiny animals really are ultrasonic."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from physics_rain import gk, atlas

H = 1.75; MASS = 70.0; RHO_BODY = 985.0; TINY = 0.005
K = H / TINY                                   # 350
G = 9.80665; RHO_AIR = 1.204; MU = 1.81e-5; CD = 1.0; AREA = 0.38
RICE_KG = 25e-6                                # 25 g per 1,000 grains
ELEPHANT_KG = 6000.0
KCAL_DAY = 2000.0; SUGAR_KCAL_G = 4.0; SUGAR_RHO = 1.59; CRYSTAL_MM = 0.5
STEP = 0.415 * H; WALK_V = 1.4; LEG = 0.53 * H; ROOM = 5.0
BURJ = 828.0; EIFFEL = 330.0; CHAIR = 0.45
F0_MALE, F0_FEMALE = 120.0, 210.0; TRACT = 0.17; C_SOUND = 343.0
HUMAN_MAX, DOG_MAX, CAT_MAX = 20e3, 45e3, 85e3
RHO_W = 1000.0

def tiny_mass(): return MASS / K ** 3                                   # kg
def rice_per_grain(): return RICE_KG / tiny_mass()                      # how many of you per grain
def lift_kg(): return tiny_mass() * K                                   # strength/weight up by K
def lift_rice(): return lift_kg() / RICE_KG
def lift_full_equiv(): return MASS * K                                  # kg, normal you lifting K x your weight
def vt(m, a, rho=RHO_AIR, cd=CD): return math.sqrt(2 * m * G / (rho * cd * a))
def v_big(): return vt(MASS, AREA)
def v_tiny(): return vt(tiny_mass(), AREA / K ** 2)
def chair_h(v=None): v = v or v_tiny(); return v * v / (2 * G)          # same bone stress as a full-size drop from here
def fall_time(h, v):                                                   # closed form, quadratic drag, from rest
    x = G * h / (v * v); return v / G * (x + math.log(1 + math.sqrt(1 - math.exp(-2 * x))))   # = acosh(e^x), stable
def drop_mass(d): return RHO_W * math.pi / 6 * d ** 3
def sugar_mg_day(): return KCAL_DAY / K ** 2 / SUGAR_KCAL_G * 1000      # mg of sugar a day (heat loss ~ skin area)
def sugar_crystals(): return sugar_mg_day() / 1000 / (SUGAR_RHO * (CRYSTAL_MM / 10) ** 3)
def steps(): return ROOM / (STEP / K)
def walk_v(): Fr = WALK_V ** 2 / (G * LEG); return math.sqrt(Fr * G * LEG / K)
def cadence(): return walk_v() / (STEP / K)
def voice(f=F0_MALE): return f * K
def dubois(kg, m): return 0.007184 * kg ** 0.425 * (m * 100) ** 0.725   # m2

def rk4_fall(h, m, a, dt):
    f = lambda v: G - 0.5 * RHO_AIR * CD * a * v * v / m
    z, v, t = h, 0.0, 0.0
    while z > 0:
        k1 = f(v); k2 = f(v + dt / 2 * k1); k3 = f(v + dt / 2 * k2); k4 = f(v + dt * k3)
        dv = dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4); z -= (v + dv / 2) * dt; v += dv; t += dt
    return v, t

if __name__ == "__main__":
    m = tiny_mass()
    # 1. size and mass: 70/K^3, and a second way: the body's volume (70/985 L) scaled, times its density
    vol = MASS / RHO_BODY / K ** 3
    print(f"k = {K:.0f}; tiny mass {m * 1e6:.3f} mg | volume {vol * 1e9:.4f} mm3 x 985 = {vol * RHO_BODY * 1e6:.3f} mg;"
          f" rice grain {RICE_KG * 1e6:.0f} mg = {rice_per_grain():.1f} of you")
    # 2. strength: ratio K; a second way in newtons: muscle force / K^2 against weight / K^3
    F = MASS * G / K ** 2; W = m * G
    print(f"strength: lift {lift_kg() * 1e3:.3f} g = {lift_rice():.1f} rice grains | force {F * 1e3:.2f} mN vs weight"
          f" {W * 1e6:.2f} uN = {F / W:.0f}x; full-size equivalent {lift_full_equiv() / 1e3:.1f} t = {lift_full_equiv() / ELEPHANT_KG:.1f} elephants")
    # 3. raindrops: mass ratio, speeds Gunn-Kinzer and Atlas
    for d in (2, 5):
        dm = drop_mass(d / 1000)
        big = drop_mass(d / 1000 * K)                                   # second way: grow the drop with you
        print(f"{d} mm drop: {dm * 1e6:.2f} mg = {dm / m:.2f}x you -> {dm / m * MASS:.0f} kg | grown {K:.0f}x: a {d * K / 1000:.2f} m"
              f" water ball of {big:.0f} kg = {big / MASS:.2f}x; speed {gk(d):.2f} m/s = {gk(d) * 3.6:.1f} km/h (Atlas {atlas(d):.2f})")
    # 4. heat: food a day scales with skin area (K^2); second way: skin area per kg from DuBois, scaled shape
    s_big = dubois(MASS, H); s_tiny = s_big / K ** 2
    flux = KCAL_DAY / s_big                                            # kcal per m2 of skin per day
    mg2 = flux * s_tiny / SUGAR_KCAL_G * 1000
    print(f"heat: skin {s_big:.2f} m2 -> {s_tiny * 1e6:.2f} mm2; skin per kg up {(s_tiny / m) / (s_big / MASS):.0f}x;"
          f" sugar {sugar_mg_day():.2f} mg/day | via flux {mg2:.2f} mg = {sugar_mg_day() / (m * 1e6):.2f}x your weight"
          f" (full-size: {KCAL_DAY / SUGAR_KCAL_G:.0f} g = {KCAL_DAY / SUGAR_KCAL_G / 1000 / MASS:.1%}); ~{sugar_crystals():.0f} crystals of 0.5 mm")
    # 5. walking: steps = room / (step / K), second way: the scaled room for full-size you; time two ways
    print(f"room {ROOM} m: {steps():,.0f} steps | full-size: {ROOM * K / 1000:.2f} km / {STEP:.3f} m = {ROOM * K / STEP:,.0f};"
          f" full-size you: {ROOM / STEP:.1f} steps")
    t1 = ROOM / walk_v(); f_big = WALK_V / STEP; t2 = steps() / (f_big * math.sqrt(K))
    print(f"  speed {walk_v() * 100:.2f} cm/s, {cadence():.0f} steps/s; crossing {t1:.0f} s | cadence route {t2:.0f} s;"
          f" football pitches (105 m) {ROOM * K / 105:.1f}")
    # 6. falling: terminal speed formula, and RK4 from the Burj Khalifa (speed at the ground and time) vs closed form
    vb, vtn = v_big(), v_tiny()
    Re = RHO_AIR * vtn * TINY / MU
    print(f"terminal: full-size {vb:.1f} m/s = {vb * 3.6:.0f} km/h; tiny {vtn:.2f} m/s = {vtn * 3.6:.1f} km/h"
          f" (= {vb / math.sqrt(K) * 3.6:.1f} via v/sqrt(K)); Re {Re:.0f}")
    for lab, mm, a, dt in (("full", MASS, AREA, 1e-3), ("tiny", m, AREA / K ** 2, 1e-4)):
        v, t = rk4_fall(BURJ, mm, a, dt); vv = vt(mm, a)
        print(f"  {lab} from Burj {BURJ:.0f} m: RK4 {v * 3.6:.1f} km/h in {t:.1f} s | closed form {fall_time(BURJ, vv):.1f} s;"
              f" from 10 km {fall_time(10000, vv) / 60:.1f} min (sea-level air)")
    # landing: stress ~ m v^2 / (d A) ~ K^3 v^2 / (K K^2) = v^2, so the same as a full-size drop of v^2/2g;
    # second way: explicit force/area with knees bending 0.3 m (full) or 0.3/K (tiny)
    d0 = 0.3; a_t = vtn ** 2 / (2 * d0 / K); s_t = m * a_t / (0.03 / K ** 2)
    h_eq = chair_h(); a_c = 2 * G * h_eq / (2 * d0); s_c = MASS * a_c / 0.03    # 0.03 m2: bone/leg cross-section (cancels)
    print(f"landing: like a full-size drop of {h_eq * 100:.0f} cm (chair {CHAIR * 100:.0f} cm) | stress tiny {s_t:.0f} Pa vs"
          f" full-size from {h_eq * 100:.0f} cm {s_c:.0f} Pa; tiny deceleration {a_t / G:.0f} g")
    # 7. voice: string law f ~ 1/L, second way: vocal tract resonance c/4L
    f1 = C_SOUND / (4 * TRACT)
    print(f"voice: male {voice():,.0f} Hz, female {voice(F0_FEMALE):,.0f} Hz | tract F1 {f1:.0f} Hz -> {C_SOUND / (4 * TRACT / K) / 1000:.0f} kHz;"
          f" human top {HUMAN_MAX / 1e3:.0f} kHz ({voice() / HUMAN_MAX:.1f}x), dog {DOG_MAX / 1e3:.0f}, cat {CAT_MAX / 1e3:.0f} kHz")
