"""What If 26: the Earth squeezed into a black hole. Every number two ways.
Values:
- G = 6.67430e-11 m3 kg-1 s-2 (CODATA 2018, NIST; unchanged in CODATA 2022); c = 299,792,458 m/s (exact, SI).
- Earth: mass 5.9722e24 kg, GM 3.986004418e14 m3/s2 (IERS / WGS84; NASA Earth fact sheet 0.39860e6 km3/s2), mean
  radius 6,371.0 km, mean density 5,513 kg/m3, escape speed 11.186 km/s, solar irradiance 1,361.0 W/m2, sidereal year
  365.256 days, mean orbital speed 29.78 km/s (NASA Earth fact sheet).
- Moon: semi-major axis 384,400 km, sidereal month 27.3217 days, mass 7.346e22 kg (NASA Moon fact sheet).
- Sun: GM 1.32712440018e20 m3/s2 (IAU 2015 B3 nominal 1.3271244e20), mass 1.9885e30 kg (NASA Sun fact sheet),
  luminosity 3.828e26 W (IAU 2015 B3 nominal); 1 au = 149,597,870,700 m (IAU 2012 B2).
- Neutron star: about 4e17 kg/m3 (as in What If 20, physics_neutron.py: NASA Imagine the Universe and NICER).
  Water 1,000 kg/m3.
- Earth's spin: moment of inertia 0.3308 M R^2 (NASA fact sheet), sidereal day 86,164.1 s.
Assumptions: a thought experiment; we ignore how it could happen (nothing we know could squeeze Earth this far); a
non-rotating (Schwarzschild) black hole; the size is the event-horizon radius r = 2GM/c^2 (the 'size' a black hole has);
the density is the mass divided by the volume of a ball of that radius (a mean, nothing is really spread inside).
Honest extra: the real Earth spins far too much: its angular momentum is ~736x the most a black hole of its mass can hold
(J_max = G M^2 / c), so it would have to lose almost all its spin first. Ignored, like the rest of 'how'."""
import math

G = 6.67430e-11
C = 299_792_458.0
M_E = 5.9722e24
GM_E = 3.986004418e14
R_E = 6.371e6
RHO_E = 5513.0
M_MOON = 7.346e22
A_MOON = 3.844e8
T_MOON_D = 27.3217
GM_SUN = 1.32712440018e20
M_SUN = 1.9885e30
L_SUN = 3.828e26
AU = 149_597_870_700.0
YEAR_D = 365.256
RHO_NS = 4.0e17
RHO_W = 1000.0
DAY_S = 86_164.1
I_FAC = 0.3308


def r_s(m=M_E): return 2 * G * m / C ** 2                       # Schwarzschild radius, m
def density(m=M_E): return m / (4 / 3 * math.pi * r_s(m) ** 3)   # mean density inside the horizon, kg/m3
def v_esc(r, gm=GM_E): return math.sqrt(2 * gm / r)              # m/s
def kepler_days(a, gm): return 2 * math.pi * math.sqrt(a ** 3 / gm) / 86400
def irradiance(): return L_SUN / (4 * math.pi * AU ** 2)          # W/m2 at 1 au


def sphere_pull(a, R, M, n=400):
    """Pull of a uniform ball (mass M, radius R) on a point at distance a > R, by direct 2-D quadrature over the ball
    (r, theta; phi done analytically), not by the shell theorem. Returns m/s2."""
    rho = M / (4 / 3 * math.pi * R ** 3); tot = 0.0
    for i in range(n):
        r = R * (i + 0.5) / n; dr = R / n
        for j in range(n):
            th = math.pi * (j + 0.5) / n; dth = math.pi / n
            dist2 = a * a + r * r - 2 * a * r * math.cos(th)
            tot += rho * 2 * math.pi * r * r * math.sin(th) * dr * dth * (a - r * math.cos(th)) / dist2 ** 1.5
    return G * tot


if __name__ == "__main__":
    rs = r_s()
    # 1. size: 2GM/c^2 with CODATA G x NASA mass, and with the measured GM (no G needed); 3rd: scaled from the Sun
    rs_gm = 2 * GM_E / C ** 2
    rs_sun = 2 * GM_SUN / C ** 2
    print(f"r_s Earth {rs * 1e3:.3f} mm (G x M) | {rs_gm * 1e3:.3f} mm (GM) | Sun-scaled {rs_sun * GM_E / GM_SUN * 1e3:.3f} mm;"
          f" diameter {2 * rs * 1e3:.2f} mm; standard marble 16 mm (5/8 in)")
    print(f"r_s Sun {rs_sun / 1e3:.3f} km (GM) | {r_s(M_SUN) / 1e3:.3f} km (G x M); mass ratio Sun/Earth {GM_SUN / GM_E:,.0f}"
          f" = size ratio {rs_sun / rs_gm:,.0f}; Sun's radius 695,700 km / r_s = {695_700e3 / rs_sun:,.0f}x squeeze")
    print(f"squeeze: Earth radius / r_s = {R_E / rs:,.0f}x (volume {((R_E / rs) ** 3):.3e}x)")
    # 2. density: m / volume, and the closed form 3 c^6 / (32 pi G^3 M^2), and scaled from the Sun (rho ~ 1/M^2)
    rho = density(); rho_cf = 3 * C ** 6 / (32 * math.pi * G ** 3 * M_E ** 2)
    rho_sun = density(M_SUN)
    print(f"density {rho:.3e} | closed form {rho_cf:.3e} | Sun-scaled {rho_sun * (M_SUN / M_E) ** 2:.3e} kg/m3 (Sun BH {rho_sun:.3e})")
    print(f"  x water {rho / RHO_W:.3e} | x neutron star (4e17) {rho / RHO_NS:.3e} | x Earth now {rho / RHO_E:.3e}"
          f" (= (R/r_s)^3 {((R_E / rs) ** 3):.3e})")
    print(f"  neutron-star range 3.5-4.7e17: x {rho / 4.7e17:.2e} - {rho / 3.5e17:.2e}")
    # 3. escape speed: sqrt(2GM/r) at 6,371 km and at r_s; second way: scaling v ~ 1/sqrt(r) from the surface value
    v0 = v_esc(R_E); vh = v_esc(rs_gm)
    print(f"escape at 6,371 km {v0 / 1e3:.3f} km/s (NASA 11.186) | at r_s {vh / 1e3:,.1f} km/s = c {C / 1e3:,.1f}"
          f" | scaled {v0 * math.sqrt(R_E / rs_gm) / 1e3:,.1f} km/s; ratio {vh / v0:,.0f}")
    print(f"  gravity at 6,371 km: {GM_E / R_E ** 2:.3f} m/s2 before and after (depends only on GM and distance)")
    # 4. the Moon: Kepler with G(M_E + M_Moon), before = after; second way: the pull of a 6,371 km ball by quadrature
    #    vs a point mass (the black hole) at 384,400 km
    gm2 = GM_E + G * M_MOON
    print(f"Moon period Kepler {kepler_days(A_MOON, gm2):.3f} d (measured sidereal {T_MOON_D}); speed {math.sqrt(gm2 / A_MOON):.1f} m/s"
          f" vs 2 pi a / T {2 * math.pi * A_MOON / (T_MOON_D * 86400):.1f} m/s")
    g_ball = sphere_pull(A_MOON, R_E, M_E); g_pt = G * M_E / A_MOON ** 2
    print(f"  pull on the Moon: Earth as a 6,371 km ball (quadrature) {g_ball:.6e} | black hole (point) {g_pt:.6e} m/s2;"
          f" difference {abs(g_ball / g_pt - 1) * 100:.4f}%")
    g_near = sphere_pull(2 * R_E, R_E, M_E, 300)
    print(f"  check closer in, at 12,742 km: ball {g_near:.5f} | point {G * M_E / (2 * R_E) ** 2:.5f} m/s2")
    # 5. the day: sunlight at 1 au, L / (4 pi au^2) vs measured TSI 1,361; the year, Kepler vs sidereal year
    print(f"sunlight {irradiance():.1f} W/m2 (L/4 pi au^2) | NASA/SORCE measured 1,361.0 (Kopp & Lean 2011: 1,360.8)")
    print(f"year Kepler {kepler_days(AU, GM_SUN + GM_E):.2f} d | sidereal {YEAR_D} d; speed {2 * math.pi * AU / (YEAR_D * 86400) / 1e3:.2f}"
          f" km/s | sqrt(GM/a) {math.sqrt((GM_SUN + GM_E) / AU) / 1e3:.2f} km/s")
    # 6. honest extra: spin
    J = I_FAC * M_E * R_E ** 2 * 2 * math.pi / DAY_S; Jmax = G * M_E ** 2 / C
    print(f"Earth's spin J {J:.3e} kg m2/s vs Kerr max G M^2/c {Jmax:.3e}: {J / Jmax:,.0f}x too much")
    # 7. density comparisons in words
    print(f"teaspoon (5 mL) of it {rho * 5e-6:.2e} kg (more than the Earth: a mean only; the whole Earth is inside the ball)")
