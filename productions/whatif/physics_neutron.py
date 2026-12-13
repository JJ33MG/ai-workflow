"""What If 20: a teaspoon of neutron star lands on Earth. Every number two ways.
Values:
- Neutron-star density: 4 x 10^17 kg/m3, a round mean value. Checks: (a) a typical neutron star, 1.4 solar masses in
  a 12 km radius (NASA NICER: the radius of a 1.4-solar-mass neutron star is about 12.4 km, Miller et al. 2021, ApJL
  918, L28) -> 3.85e17; (b) NASA Imagine the Universe: "the mass of a sun squished down to ... about 20 kilometers
  across" -> 4.7e17, and "one sugar cube ... about 1 trillion kilograms" (a 2.5 cm3 sugar cube -> 4e17); (c) nuclear
  saturation density 0.16 neutrons per fm3 -> 2.7e17: a neutron star is on average about 1.5 times denser than an
  atomic nucleus. Sun 1.98841e30 kg (IAU nominal GM_sun / G).
- Teaspoon: 5 mL (the standard measuring teaspoon; US FDA labelling teaspoon is 5 mL).
- Car: 1.5 tonnes (a typical mid-size car). Empire State Building: 365,000 short tons (official ESB facts) = 331,122 t.
- People: 8.3 billion x 62 kg (UN WPP 2024 for 2026; Walpole et al. 2012), as in What If 13.
- Rock: granite 2,700 kg/m3 (typical 2,630-2,750). Burj Khalifa 828 m, Empire State Building 443 m to the tip.
- Earth: GM 3.986004418e14, R 6,371 km (NASA Earth fact sheet); G = 6.67430e-11 (CODATA 2018);
  pressure at the centre 364 GPa (PREM, Dziewonski & Anderson 1981), checked here by integrating PREM.
- The fall through the Earth: physics_tunnel.py (What If 4): PREM gravity, energy integral and velocity Verlet.
Honest framing (assumptions): the spoonful stays packed as tight as inside the star. In reality, without the star's
gravity holding it together, it would blow apart at once in an enormous explosion. Also: shaped as a ball (2.1 cm
wide); the rock offers no resistance (checked below: drag is a few millionths of its weight); Earth's spin ignored;
no heat, no friction, so it swings through the Earth forever."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

G = 6.67430e-11
M_SUN = 1.98841e30
RHO = 4.0e17                    # kg/m3
SPOON = 5e-6                    # m3
CAR = 1500.0                    # kg
ESB = 365_000 * 907.18474       # kg
PEOPLE, PERSON = 8.3e9, 62.0
ROCK = 2700.0
BURJ, ESB_H = 828.0, 443.0
GM_E, R_E = 3.986004418e14, 6.371e6
M_E = GM_E / G
G0 = GM_E / R_E ** 2
P_CORE = 364e9

def mass(): return RHO * SPOON                                   # kg
def cars(): return mass() / CAR
def esbs(): return mass() / ESB
def humans(): return mass() / (PEOPLE * PERSON)
def cube(): return (mass() / ROCK) ** (1 / 3)                    # m, side of a rock cube of the same mass
def radius(): return (3 * SPOON / (4 * math.pi)) ** (1 / 3)       # m, the spoonful as a ball
def pull(d=1.0): return G * mass() / d ** 2                       # m/s2 at distance d from its centre
def equal_d(): return math.sqrt(G * mass() / G0)                  # where it pulls as hard as the Earth
def pressure(): return mass() * G0 / (math.pi * radius() ** 2)    # Pa, its weight on its own cross-section

if __name__ == "__main__":
    m = mass()
    # 0. density, three ways
    for lab, M, R in (("1.4 Msun, 12 km", 1.4 * M_SUN, 12e3), ("1.4 Msun, 12.4 km", 1.4 * M_SUN, 12.4e3), ("1 Msun, 20 km across", M_SUN, 10e3)):
        print(f"density {lab}: {M / (4 / 3 * math.pi * R ** 3):.3e} kg/m3")
    print(f"density from NASA sugar cube 1e12 kg / 2.5 cm3: {1e12 / 2.5e-6:.2e}; nuclear 0.16/fm3 x m_n {0.16e45 * 1.67492750e-27:.3e}")
    # 1. mass: rho x V, and as a fraction of a whole 1.4 Msun, 12 km star
    star_v = 4 / 3 * math.pi * 12e3 ** 3
    print(f"teaspoon mass {m:.3e} kg = {m / 1e3 / 1e9:.2f} billion t | star share {1.4 * M_SUN * SPOON / star_v:.3e} kg (at 12 km)")
    print(f"  range for 3.5-4.7e17: {3.5e17 * SPOON / 1e12:.2f}-{4.7e17 * SPOON / 1e12:.2f} billion t; vs NASA cube 1e12 kg x 5/2.5 = {1e12 * 2:.1e}")
    # 2. cars, ESB, people: in kg and a second way in other units
    print(f"cars {cars():.4g} | in tonnes {m / 1e3 / 1.5:.4g}")
    print(f"ESB {esbs():,.0f} (ESB {ESB / 1e3:,.0f} t) | short tons {m / 907.18474 / 365_000:,.0f}")
    print(f"people mass {PEOPLE * PERSON:.3e} kg; teaspoon = {humans():.2f}x | per person {m / PEOPLE:,.0f} kg each")
    # 3. rock cube: cube root, and Newton iterations
    s = 1000.0
    for _ in range(40): s -= (s ** 3 - m / ROCK) / (3 * s * s)
    print(f"rock cube side {cube():.1f} m | Newton {s:.1f} m; vs Burj {cube() / BURJ:.3f}, ESB {cube() / ESB_H:.2f}; volume {m / ROCK / 1e9:.3f} km3")
    # 4. its pull: G m / d^2, and as ratio (m/M_E)(R_E/d)^2 x g0
    print(f"ball radius {radius() * 100:.3f} cm (diameter {2 * radius() * 100:.2f} cm; 1 euro coin 2.325 cm)")
    print(f"pull at 1 m {pull():.2f} m/s2 = {pull() / G0:.2f} g | ratio {m / M_E * (R_E / 1.0) ** 2:.2f}")
    print(f"  equal to Earth's at {equal_d():.3f} m | {R_E * math.sqrt(m / M_E):.3f} m; at its surface {pull(radius()) / G0:.3e} g")
    # 5. pressure: weight / area, and rho g (4/3) r (same thing written for a ball)
    print(f"pressure {pressure():.3e} Pa | {RHO * G0 * 4 / 3 * radius():.3e} Pa; x granite 200 MPa {pressure() / 200e6:.3g};"
          f" x Earth centre 364 GPa {pressure() / P_CORE:,.0f}")
    from physics_tunnel import rho as prem_rho, g_prem, steps, R as RT, N
    # Earth's centre pressure, second way: integrate rho g dr through PREM
    P = 0.0; n = 20000
    for k in range(n):
        r = RT * (k + 0.5) / n; P += prem_rho(r) * g_prem(r) * RT / n
    print(f"  PREM centre pressure integrated: {P / 1e9:.1f} GPa (quoted 364); x {pressure() / P:,.0f}")
    # 6. the fall: does the rock slow it? dynamic pressure 1/2 rho v^2 at top speed (densest rock, 13,000 kg/m3) vs its own
    st = steps()
    vmax = st["v_max_prem"]
    drag = 0.5 * 13000 * vmax ** 2 * math.pi * radius() ** 2
    print(f"fall: centre {st['t_through_prem'] / 2 / 60:.2f} min, other side {st['t_through_prem'] / 60:.2f} min, there and back"
          f" {2 * st['t_through_prem'] / 60:.1f} min, top speed {vmax * 3.6:,.0f} km/h; uniform {st['t_through_uniform'] / 60:.2f} min")
    print(f"  drag at top speed in core-density rock {drag:.3e} N vs weight {m * G0:.3e} N: {drag / (m * G0) * 100:.5f}%;"
          f" rock strength 1 GPa x area {1e9 * math.pi * radius() ** 2:.2e} N")
