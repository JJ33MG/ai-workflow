"""What If 11: standing at the bottom of the Mariana Trench (Challenger Deep). Every number two ways.
- depth: 10,935 m +/- 6 m below mean sea level (Greenaway, Sullivan et al. 2021, NOAA Office of Coast Survey);
  Everest 8,848.86 m (Nepal/China 2020 survey) fits upside down with the rest as water above its summit;
- pressure: (1) the hydrostatic equation dp/dz = rho(S, T, p) g(z) integrated down, with seawater density from the
  UNESCO EOS-80 equation of state (it squeezes: about 5% denser at the bottom), a simple tropical temperature profile
  and gravity at 11.37 N (WGS84 normal gravity, plus its small rise with depth);
  (2) the Saunders (1981) depth-to-pressure formula used by NOAA/UNESCO (Fofonoff & Millard 1983);
  (3) a measurement: NOAA PMEL's 2015 mooring logged 11,161.4 dbar at 10,829.7 m (Dziak et al. 2017, Oceanography
  30(2)); the last 105 m added with rho g;
- what that equals: the force on 1 cm^2 (a little fingernail) in kilograms of weight, and the number of 6-tonne
  elephants on a hand (palm ~ 8 x 10 cm);
- temperature: measured 2.45 C at the floor (Dziak et al. 2017); check: deep water with potential temperature ~1.0 C
  (Lower Circumpolar Water) warmed by squeezing on the way down (adiabatic heating dT/dp = T alpha / (rho cp),
  alpha from EOS-80);
- darkness: NOAA: no sunlight below ~1,000 m; check: Beer-Lambert with the clearest ocean's blue light (Kd 0.02/m,
  Smith & Baker 1981) from full sun (~100,000 lux) down to the dimmest light a dark-adapted eye sees (~1e-6 lux);
- descent: Trieste, 23 Jan 1960: 4 h 47 min to 10,916 m (US Navy history, H-gram 041); Vescovo, DSV Limiting Factor,
  28 Apr 2019: about 3.5 to 4 hours to 10,928 m (Caladan Oceanic); speed both ways (m/s and km/h vs walking 5 km/h);
- life: amphipods Hirondellea gigas (~5 cm) trapped at 10,897 m in the Challenger Deep (Kobayashi et al. 2012, PLoS
  ONE); Mariana snailfish filmed at 8,178 m (2017) and the deepest fish ever filmed, a snailfish at 8,336 m in the
  Izu-Ogasawara Trench (2022; UWA / Guinness World Records 2023); fish stop near 8,200-8,400 m (Yancey et al. 2014,
  PNAS: their cells' TMAO limit); the pressure at 8,336 m from method (1)."""
import math
DEPTH, DEPTH_ERR = 10935.0, 6.0
EVEREST = 8848.86
LAT = 11.37                      # Challenger Deep, 11.37 N 142.59 E
S = 34.65                        # salinity (psu), deep western Pacific
P_ATM = 1.01325                  # bar
TRIESTE = (10916.0, 4 * 3600 + 47 * 60)   # depth reached, descent time (s)
VESCOVO = (10928.0, 3.75 * 3600)          # "3.5 to 4 hours"
FISH_FILMED, FISH_MARIANA, AMPHIPOD = 8336.0, 8178.0, 10897.0

def g_surface(lat=LAT):
    """WGS84 normal gravity (Somigliana)."""
    s2 = math.sin(math.radians(lat)) ** 2
    return 9.7803253359 * (1 + 0.00193185265241 * s2) / math.sqrt(1 - 0.00669437999013 * s2)

def g_at(z): return g_surface() * (1 + 2.26e-7 * z)   # gravity rises slightly going down in the ocean (as in TEOS-10)

def temp(z):
    """Idealised in-situ temperature (C), tropical western Pacific: warm 29 C surface, 4 C at 1 km, ~1.5 C at 4-6 km, 2.45 C at the floor."""
    return 1.45 + 28.0 * math.exp(-z / 420.0) + 1.0 * (z / DEPTH) ** 2

def rho0(S, t):
    rw = 999.842594 + 6.793952e-2 * t - 9.095290e-3 * t ** 2 + 1.001685e-4 * t ** 3 - 1.120083e-6 * t ** 4 + 6.536332e-9 * t ** 5
    return (rw + S * (0.824493 - 4.0899e-3 * t + 7.6438e-5 * t ** 2 - 8.2467e-7 * t ** 3 + 5.3875e-9 * t ** 4)
            + S ** 1.5 * (-5.72466e-3 + 1.0227e-4 * t - 1.6546e-6 * t ** 2) + 4.8314e-4 * S ** 2)

def K(S, t, p):
    """EOS-80 secant bulk modulus (bar), p = sea pressure in bar."""
    Kw = 19652.21 + 148.4206 * t - 2.327105 * t ** 2 + 1.360477e-2 * t ** 3 - 5.155288e-5 * t ** 4
    K0 = Kw + S * (54.6746 - 0.603459 * t + 1.09987e-2 * t ** 2 - 6.1670e-5 * t ** 3) + S ** 1.5 * (7.944e-2 + 1.6483e-2 * t - 5.3009e-4 * t ** 2)
    Aw = 3.239908 + 1.43713e-3 * t + 1.16092e-4 * t ** 2 - 5.77905e-7 * t ** 3
    A = Aw + S * (2.2838e-3 - 1.0981e-5 * t - 1.6078e-6 * t ** 2) + 1.91075e-4 * S ** 1.5
    Bw = 8.50935e-5 - 6.12293e-6 * t + 5.2787e-8 * t ** 2
    B = Bw + S * (-9.9348e-7 + 2.0816e-8 * t + 9.1697e-10 * t ** 2)
    return K0 + A * p + B * p * p

def rho(S, t, p): return rho0(S, t) / (1 - p / K(S, t, p))

def pressure1(depth=DEPTH, n=20000, tfun=temp):
    """Sea pressure (bar) by integrating dp/dz = rho g with RK4. Also returns the density at the bottom."""
    dz = depth / n; p = 0.0
    f = lambda z, p: rho(S, tfun(z), p) * g_at(z) / 1e5
    for i in range(n):
        z = i * dz
        k1 = f(z, p); k2 = f(z + dz / 2, p + dz / 2 * k1); k3 = f(z + dz / 2, p + dz / 2 * k2); k4 = f(z + dz, p + dz * k3)
        p += dz / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return p, rho(S, tfun(depth), p)

def pressure2(depth=DEPTH, lat=LAT):
    """Saunders (1981): sea pressure in dbar from depth, returned in bar."""
    c1 = (5.92 + 5.25 * math.sin(math.radians(lat)) ** 2) * 1e-3
    return ((1 - c1) - math.sqrt((1 - c1) ** 2 - 8.84e-6 * depth)) / 4.42e-6 / 10

def pressure3(depth=DEPTH):
    """From NOAA PMEL's measured 11,161.4 dbar at 10,829.7 m, plus rho g for the rest."""
    p = 1116.14; r = rho(S, temp(depth), p)
    return p + r * g_at(depth) * (depth - 10829.7) / 1e5

def kg_per_cm2(p_bar): return p_bar * 1e5 * 1e-4 / 9.80665           # weight that presses the same on 1 cm^2
def kg_per_cm2_b(p_bar): return p_bar * 1.019716                      # 1 bar = 1.019716 kgf/cm^2 (NIST)

def adiabatic_T(theta=1.0, p_end=1130.0, n=4000, cp=3900.0):
    """In-situ temperature after squeezing water of potential temperature theta (C) from 0 to p_end bar."""
    t = theta; dp = p_end / n
    for i in range(n):
        p = (i + 0.5) * dp; h = 0.01
        alpha = -(rho(S, t + h, p) - rho(S, t - h, p)) / (2 * h) / rho(S, t, p)
        t += (t + 273.15) * alpha / (rho(S, t, p) * cp) * dp * 1e5
    return t

def dark_depth(kd=0.02, sun_lux=1e5, eye_lux=1e-6): return math.log(sun_lux / eye_lux) / kd

if __name__ == "__main__":
    print(f"EOS-80 check value rho(35,25,1000 bar) = {rho(35, 25, 1000):.5f} (UNESCO: 1062.53817), K = {K(35, 25, 1000):.2f} (27108.95)")
    print(f"g at 11.37 N: {g_surface():.5f} m/s2")
    p1, rb = pressure1(); p2 = pressure2(); p3 = pressure3()
    pc, _ = pressure1(tfun=lambda z: 2.0)
    print(f"pressure at {DEPTH:.0f} m (sea pressure): (1) {p1:.1f} bar  (2) Saunders {p2:.1f} bar  (3) NOAA logger + rest {p3:.1f} bar")
    print(f"   absolute {p1 + P_ATM:.1f} bar = {(p1 + P_ATM) / P_ATM:.0f} atm; constant 2 C instead of the profile: {pc:.1f}; +/-6 m: +/-{p1 / DEPTH * 6:.1f} bar")
    print(f"   density at the bottom {rb:.1f} kg/m3 vs {rho(S, temp(0), 0):.1f} at the surface ({100 * (rb / rho(S, 2.45, 0) - 1):.1f}% squeezed vs same water unsqueezed)")
    print(f"   naive rho g h with 1025 kg/m3, g 9.80665: {1025 * 9.80665 * DEPTH / 1e5:.0f} bar")
    pa = p1 + P_ATM
    print(f"per cm2: {kg_per_cm2(pa):.0f} kg ({kg_per_cm2_b(pa):.0f}); palm 80 cm2: {kg_per_cm2(pa) * 80 / 1000:.0f} t = {kg_per_cm2(pa) * 80 / 6000:.1f} elephants of 6 t")
    print(f"Everest {EVEREST} m upside down: {DEPTH - EVEREST:.0f} m of water above its summit")
    print(f"bottom temperature from theta 1.0 C: {adiabatic_T(1.0, p1):.2f} C (theta 1.1: {adiabatic_T(1.1, p1):.2f}); measured 2.45 C; model profile {temp(DEPTH):.2f}")
    print(f"darkness: eye limit reached at {dark_depth():.0f} m (Kd 0.025: {dark_depth(0.025):.0f}); dark share of the way {(DEPTH - 1000) / DEPTH * 100:.0f}%")
    for name, (d, t) in (("Trieste", TRIESTE), ("Vescovo", VESCOVO)):
        print(f"{name}: {d / t:.2f} m/s = {d / t * 3.6:.1f} km/h ({d / 1000 / (t / 3600):.1f})")
    pf, _ = pressure1(FISH_FILMED, 8000)
    print(f"pressure at {FISH_FILMED:.0f} m: {pf:.0f} bar; amphipods at {AMPHIPOD:.0f} m: {pressure1(AMPHIPOD, 8000)[0]:.0f} bar; "
          f"bottom {DEPTH - FISH_FILMED:.0f} m below the deepest fish")
