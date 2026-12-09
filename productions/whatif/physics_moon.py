"""What If 3: the Moon moved twice as close, again and again, on a circular orbit (nothing else changes, no Sun).
Every number two ways:
- month: Kepler's third law in closed form, and a two-body orbit integrated step by step (velocity Verlet), timed
  until it has gone once round;
- tide (open-ocean equilibrium tide, high minus low, rigid Earth): the quadrupole formula (3/2)(m/M)R^4/d^3, and the
  exact tidal potential of a point-mass Moon on Earth's surface (closed form, and summed as a Legendre series); the
  exact value is the one shown (the textbook formula is only its first term and falls behind as the Moon gets close);
- size in the sky (Moon overhead): 2*asin(r/(d-R)), and the same from the tangent line, 2*atan(r/sqrt(D^2-r^2));
- moonrise period from the ground: 1/|1/T_rot - 1/T_month|;
- Roche limit (Moon held together by its own gravity, i.e. as a fluid): 2.44 R (rho_E/rho_M)^(1/3) from the
  densities, and 2.44 r (M/m)^(1/3) from masses and radii.
Values: NASA Earth and Moon fact sheets (GM, masses, mean radii, densities, mean distance 384,400 km, sidereal day
23.9345 h); G from CODATA 2018 (NIST)."""
import math
G = 6.67430e-11
GM = 3.986004418e14; ME = 5.9722e24; MM = 0.07346e24; R = 6.371e6; RM = 1.7374e6
RHO_E, RHO_M = 5514, 3344; D0 = 3.844e8; T_ROT = 23.9345 * 3600
G_SURF = GM / R ** 2

def month(d): return 2 * math.pi * math.sqrt(d ** 3 / (G * (ME + MM)))

def month_numeric(d):
    """Earth and Moon around their common centre; relative orbit integrated until the angle has gone 2*pi."""
    mu = G * (ME + MM); x, y = d, 0.0; vx, vy = 0.0, math.sqrt(mu / d)
    dt = month(d) / 200000; t = 0.0; ang = 0.0
    ax, ay = -mu * x / d ** 3, -mu * y / d ** 3
    while ang < 2 * math.pi:
        px, py = x, y
        x += vx * dt + 0.5 * ax * dt * dt; y += vy * dt + 0.5 * ay * dt * dt
        r = math.hypot(x, y); nax, nay = -mu * x / r ** 3, -mu * y / r ** 3
        vx += 0.5 * (ax + nax) * dt; vy += 0.5 * (ay + nay) * dt; ax, ay = nax, nay; t += dt
        ang += math.atan2(px * y - py * x, px * x + py * y)
    return t - (ang - 2 * math.pi) / (2 * math.pi / month(d))

def tide(d): return 1.5 * (MM / ME) * R ** 4 / d ** 3

def tide_exact(d):
    """Height = -(tidal potential)/g. Tidal potential at angle th from the sub-Moon point: Moon's potential minus the
    part that only accelerates the Earth as a whole. High tide (th=0) minus low tide (th=90)."""
    def U(th):
        x, y = R * math.cos(th), R * math.sin(th)
        return -G * MM / math.hypot(d - x, y) + G * MM / d + G * MM * x / d ** 2
    return (U(math.pi / 2) - U(0)) / G_SURF

def tide_series(d, n_max=80):
    """The same exact tide from the multipole series: sum over n>=2 of (GM_moon/d)(R/d)^n (P_n(1) - P_n(0)) / g."""
    def P(n, x):
        a, b = 1.0, x
        for k in range(1, n): a, b = b, ((2 * k + 1) * x * b - k * a) / (k + 1)
        return a if n == 0 else b
    return sum(G * MM / d * (R / d) ** n * (P(n, 1.0) - P(n, 0.0)) for n in range(2, n_max)) / G_SURF

def size_deg(d):
    """Moon overhead: its centre is d - R away; angular diameter of a sphere 2*asin(r/D)."""
    return math.degrees(2 * math.asin(RM / (d - R)))

def size_deg2(d):
    """Same, from the tangent line: the edge is seen along a line of length sqrt(D^2 - r^2), so 2*atan(r/that)."""
    D = d - R; return math.degrees(2 * math.atan2(RM, math.sqrt(D * D - RM * RM)))

def moonrise_h(d):
    T = month(d); return 1 / abs(1 / T_ROT - 1 / T) / 3600, ("west" if T < T_ROT else "east")

def roche(): return 2.44 * R * (RHO_E / RHO_M) ** (1 / 3), 2.44 * RM * (ME / MM) ** (1 / 3)

if __name__ == "__main__":
    for k in range(6):
        d = D0 / 2 ** k
        print(f"{d / 1e3:>9,.0f} km  month {month(d) / 86400:7.3f} d ({month_numeric(d) / 86400:7.3f})"
              f"  tide {tide_exact(d):8.2f} m ({tide_series(d):8.2f}; first term {tide(d):8.2f})  size {size_deg(d):6.2f} deg ({size_deg2(d):6.2f})"
              f"  moonrise every {moonrise_h(d)[0]:7.1f} h, rises in the {moonrise_h(d)[1]}")
    print("Roche limit (fluid): %.0f km from densities, %.0f km from masses" % tuple(x / 1e3 for x in roche()))
    print("geostationary radius: %.0f km" % ((GM * (T_ROT / (2 * math.pi)) ** 2) ** (1 / 3) / 1e3))
