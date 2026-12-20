"""What If 42: a coin dropped from the top of the Burj Khalifa. Every number two ways.

Values (official or measured sources):
- Height: Burj Khalifa, 828 m to the architectural top (CTBUH, Council on Tall Buildings and Urban Habitat, Skyscraper
  Center). Eiffel Tower 330 m (SETE, the tower's operator, since the 2022 antenna).
- Gravity: standard acceleration of gravity g = 9.80665 m/s2 (NIST, CODATA "standard acceleration of gravity").
- Coin: a US quarter, 5.670 g, 24.26 mm across, 1.75 mm thick; a US cent (penny) 2.500 g, 19.05 mm (United States Mint,
  Coin Specifications).
- Air: 1.225 kg/m3 at sea level, 15 C (ISO 2533:1975 Standard Atmosphere = ICAO/US Standard Atmosphere 1976); for the
  sensitivity the ISA troposphere: T = 288.15 K - 6.5 K/km, p = p0 (T/T0)^5.2559.
- Drag: a flat disk broadside to the flow has Cd = 1.17 (Hoerner 1965, Fluid-Dynamic Drag, ch. 3). A falling coin does not
  stay broadside: it flutters and tumbles (Andersen, Pesavento & Wang 2005, J Fluid Mech 541:65-90), so 1.17 on the full
  face is the slow end; the measured range is what counts.
- Measured: pennies dropped from a helium balloon and tested in a wind tunnel fall at 25 to 50 mph (11 to 22 m/s) and stop
  speeding up after about 50 feet (15 m); without air a penny from the Empire State Building would hit at about 208 mph
  (Louis Bloomfield, University of Virginia, in Scientific American / Live Science 2011, "Could a penny dropped off a
  skyscraper actually kill you?").
- Comparisons: fastest Formula 1 speed in a Grand Prix weekend 372.5 km/h (Valtteri Bottas, Mexico 2016, Guinness World
  Records / Williams); Usain Bolt's top speed 12.42 m/s = 44.7 km/h (60-80 m split, Berlin 2009 world record, IAAF
  biomechanics; Stuhec 2023, PMC10669785); a 1 kg bag of sugar (energy = m g h).

Method 1 (closed form): no air v = sqrt(2 g h), t = sqrt(2 h / g); with quadratic drag F = 1/2 rho Cd A v^2:
v_t = sqrt(2 m g / (rho Cd A)), v(h) = v_t sqrt(1 - exp(-2 g h / v_t^2)), t(h) = (v_t / g) arccosh(exp(g h / v_t^2)).
Method 2 (numeric): the same fall integrated step by step (RK4, 1 ms), with and without air; plus a sensitivity run with
the air thinning with height (ISA) and a hot Dubai day (40 C at the ground). The two methods must agree within 0.5%.
"""
import math

H = 828.0                              # m, CTBUH
G = 9.80665                            # m/s2, NIST
RHO = 1.225                            # kg/m3, ISO 2533 sea level
CD = 1.17                              # flat disk broadside, Hoerner 1965
COINS = {"quarter": (5.670e-3, 24.26e-3), "penny": (2.500e-3, 19.05e-3)}   # kg, m (US Mint)
COIN = "quarter"
MEASURED_MS = (25 * 0.44704, 50 * 0.44704)  # Bloomfield: 25-50 mph
EIFFEL = 330.0
F1_KMH = 372.5
BOLT_MS = 12.42
SUGAR_KG = 1.0


def area(d): return math.pi * d * d / 4


def vt(coin=COIN, rho=RHO, cd=CD):
    m, d = COINS[coin]
    return math.sqrt(2 * m * G / (rho * cd * area(d)))


def method1(coin=COIN):
    m, d = COINS[coin]
    v_t = vt(coin)
    r = {"v_vac": math.sqrt(2 * G * H), "t_vac": math.sqrt(2 * H / G), "v_t": v_t}
    r["v_air"] = v_t * math.sqrt(1 - math.exp(-2 * G * H / v_t ** 2))
    r["t_air"] = v_t / G * math.acosh(math.exp(G * H / v_t ** 2))
    r["x95"] = v_t ** 2 / (2 * G) * math.log(1 / (1 - 0.95 ** 2))      # metres fallen to reach 95% of v_t
    r["e_vac"] = 0.5 * m * r["v_vac"] ** 2
    r["e_air"] = 0.5 * m * r["v_air"] ** 2
    r["e_vac_alt"] = m * G * H                                          # energy check: m g h
    return r


def isa_rho(z, t0=288.15):
    T = t0 - 0.0065 * z
    p = 101325 * (T / 288.15) ** 5.2559 if t0 == 288.15 else 101325 * (T / t0) ** 5.2559
    return p / (287.05 * T)


def fall(coin=COIN, drag=True, rho_fn=None, dt=1e-3):
    """RK4 on (height, speed) from H to 0; returns impact speed, time and the height where 95% of v_t was reached."""
    m, d = COINS[coin]
    k = 0.5 * CD * area(d) / m
    def acc(z, v): return G - (k * (rho_fn(z) if rho_fn else RHO) * v * v if drag else 0.0)
    z, v, t, x95 = H, 0.0, 0.0, None
    v_t = vt(coin)
    while z > 0:
        def f(z_, v_): return (-v_, acc(z_, v_))
        k1 = f(z, v); k2 = f(z + dt / 2 * k1[0], v + dt / 2 * k1[1])
        k3 = f(z + dt / 2 * k2[0], v + dt / 2 * k2[1]); k4 = f(z + dt * k3[0], v + dt * k3[1])
        dz = dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); dv = dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])
        if z + dz <= 0:                                   # last partial step, linear to the ground
            u = z / -dz; t += dt * u; v += dv * u; z = 0; break
        z += dz; v += dv; t += dt
        if x95 is None and drag and v >= 0.95 * v_t: x95 = H - z
    return v, t, x95


def method2(coin=COIN):
    m, _ = COINS[coin]
    v_vac, t_vac, _ = fall(coin, drag=False)
    v_air, t_air, x95 = fall(coin, drag=True)
    return {"v_vac": v_vac, "t_vac": t_vac, "v_air": v_air, "t_air": t_air, "x95": x95, "v_t": v_air,
            "e_vac": 0.5 * m * v_vac ** 2, "e_air": 0.5 * m * v_air ** 2, "e_vac_alt": 0.5 * m * v_vac ** 2}


def sugar_h(e): return e / (SUGAR_KG * G)        # height a 1 kg bag must fall to carry e joules


if __name__ == "__main__":
    m1, m2 = method1(), method2()
    for k, unit in (("v_vac", "m/s"), ("t_vac", "s"), ("v_t", "m/s"), ("v_air", "m/s"), ("t_air", "s"), ("x95", "m"),
                    ("e_vac", "J"), ("e_air", "J")):
        a, b = m1[k], m2[k]
        print(f"{k:>6}: {a:,.3f} {unit} (method 1) | {b:,.3f} {unit} (method 2)  diff {b / a - 1:+.2%}")
        assert abs(b / a - 1) < 0.005 or k == "x95" and abs(b / a - 1) < 0.01, k
    print(f"energy check: 1/2 m v^2 {m1['e_vac']:.2f} J = m g h {m1['e_vac_alt']:.2f} J")
    print(f"no air: {m1['v_vac'] * 3.6:.0f} km/h vs F1 {F1_KMH} km/h ({m1['v_vac'] * 3.6 / F1_KMH:.2f}x); {H / EIFFEL:.1f} Eiffel Towers")
    print(f"air: v_t {m1['v_t']:.1f} m/s = {m1['v_t'] * 3.6:.0f} km/h vs Bolt {BOLT_MS} m/s ({BOLT_MS * 3.6:.1f} km/h);"
          f" 95% of top speed after {m1['x95']:.0f} m ({m1['x95'] / H:.1%} of the way)")
    print(f"fall time {m1['t_air']:.0f} s vs {m1['t_vac']:.1f} s ({m1['t_air'] / m1['t_vac']:.1f}x)")
    print(f"energy: {m1['e_vac']:.1f} J (1 kg from {sugar_h(m1['e_vac']):.2f} m) vs {m1['e_air']:.2f} J (1 kg from"
          f" {sugar_h(m1['e_air']) * 100:.1f} cm): {m1['e_vac'] / m1['e_air']:.0f}x less")
    pv = vt("penny")
    print(f"penny: v_t {pv:.1f} m/s = {pv / 0.44704:.0f} mph (measured {MEASURED_MS[0]:.1f}-{MEASURED_MS[1]:.1f} m/s);"
          f" no air from the Empire State Building's tip, 443 m: {math.sqrt(2 * G * 443) / 0.44704:.0f} mph (Bloomfield: 208)")
    hi = m1["v_t"] * MEASURED_MS[1] / MEASURED_MS[0]          # the measured fast end, scaled to the quarter
    mq = COINS[COIN][0]
    print(f"quarter at the measured fast end (x{MEASURED_MS[1] / MEASURED_MS[0]:.0f}): {hi:.0f} m/s, {0.5 * mq * hi ** 2:.1f} J"
          f" (1 kg from {sugar_h(0.5 * mq * hi ** 2) * 100:.0f} cm)")
    for nm, fn in (("ISA, thinning with height", lambda z: isa_rho(z)), ("hot day 40 C", lambda z: isa_rho(z, 313.15))):
        v, t, _ = fall(drag=True, rho_fn=fn)
        print(f"sensitivity {nm}: impact {v:.2f} m/s, {t:.1f} s")
