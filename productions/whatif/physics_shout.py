"""What If 40: shouting across the Atlantic, New York to Lisbon. Every number two ways.

Values (official / known sources):
- Places: New York City Hall 40.7128 N, 74.0060 W; Lisbon (city centre) 38.7223 N, 9.1393 W (GeoNames). Krakatau
  6.102 S, 105.423 E (Smithsonian Global Volcanism Program); Rodrigues, Port Mathurin 19.683 S, 63.417 E (GeoNames).
- Earth: WGS84 ellipsoid a = 6,378,137 m, f = 1/298.257223563 (NGA, WGS84 standard); mean radius R1 = 6,371,008.8 m
  (IUGG, Moritz 2000, Geodetic Reference System 1980).
- Air: ratio of specific heats 1.4, universal gas constant 8.31446 J/(mol K), molar mass of air 0.0289644 kg/mol
  (ISO 2533:1975 Standard Atmosphere / U.S. Standard Atmosphere 1976); sea-level pressure 101,325 Pa (ISO 2533); speed of
  sound in dry air at 0 degC 331.29 m/s (Wong 1986, J Acoust Soc Am 79:1359); 11 km cruise height: 216.65 K (ISO 2533).
- A jet: Boeing 787 cruise speed Mach 0.85 (Boeing 787 airport planning document / Boeing fact sheet).
- A shout: 82.3 dB SPL at 1 m in front of the talker, the "shout" vocal effort of ANSI/ASA S3.5-1997 (Speech
  Intelligibility Index, overall speech levels 62.35 normal, 68.34 raised, 74.85 loud, 82.30 shout).
- Hearing: 0 dB SPL = 20 micropascal, the reference pressure (ISO 1683), about the quietest 1 kHz tone a young ear hears
  (ISO 226:2003 gives 2.4 dB at 1 kHz, so 0 dB is generous to the shout).
- Spreading: a point source in open air loses 20*log10(r / 1 m) dB (spherical spreading, ISO 9613-2 eq. 7: Adiv).
- Air absorption: ISO 9613-1:1993 (pure-tone absorption by the atmosphere, oxygen and nitrogen relaxation + classical);
  the same standard's numbers tabulated in ISO 9613-2:1996 Table 2: at 20 degC, 70 % relative humidity, 1 kHz: 5.0 dB/km
  (63 Hz 0.1, 125 Hz 0.3, 250 Hz 1.1, 500 Hz 2.8, 2 kHz 9.0, 4 kHz 22.9 dB/km).
- Loudest undistorted sound in air: a wave whose low pressure reaches vacuum, amplitude = 1 atmosphere:
  20*log10(101,325 Pa / 20 uPa) = 194 dB.
- Krakatoa, 27 Aug 1883: heard as "the distant roar of heavy guns" on Rodrigues, nearly 3,000 miles away (Symons GJ
  (ed.) 1888, "The Eruption of Krakatoa and Subsequent Phenomena", Report of the Krakatoa Committee of the Royal
  Society, Part III, Judd/Strachey: list of places where the sounds were heard); the distance is computed here.

Model: still air at 20 degC, 70 % humidity, sea level; the shout as its 1 kHz part (the middle of speech; a shout's
strongest band is 1-2 kHz, where the air absorbs even more); you shout from New York, a listener stands in Lisbon;
no wind, no ground, no wave guide (a thought experiment).

Method 1: distance on a sphere (haversine, IUGG mean radius); speed of sound from the ideal gas, c = sqrt(gamma R T / M);
absorption from the ISO 9613-1 formula; the hearing distance solved exactly (bisection on L(r) = 0).
Method 2: distance on the WGS84 ellipsoid (Vincenty's inverse formula); speed of sound from Wong's measured 331.29 m/s at
0 degC scaled by sqrt(T / 273.15 K); absorption from ISO 9613-2 Table 2; the hearing distance by marching outward metre
by metre, removing the spreading and absorption of each metre. The two must agree within 1 %.
"""
import math

NYC, LISBON = (40.7128, -74.0060), (38.7223, -9.1393)
KRAKATAU, RODRIGUES = (-6.102, 105.423), (-19.683, 63.417)
WGS_A, WGS_F = 6378137.0, 1 / 298.257223563
R_MEAN = 6371008.8
GAMMA, R_GAS, M_AIR = 1.4, 8.31446, 0.0289644
C0_WONG = 331.29                     # m/s, dry air 0 degC
T_C, RH, P_ATM = 20.0, 70.0, 101325.0
T_CRUISE = 216.65                    # K at 11 km (ISO 2533)
JET_MACH = 0.85                      # Boeing 787
SHOUT_DB = 82.3                      # ANSI S3.5-1997, at 1 m
P_REF = 20e-6
FREQ = 1000.0
ALPHA_TABLE = 5.0                    # dB/km, ISO 9613-2 Table 2, 20 degC 70 % 1 kHz
ALPHA_TABLE_63 = 0.1                 # dB/km at 63 Hz, same table


def haversine_km(p, q, R=R_MEAN):
    (la1, lo1), (la2, lo2) = [(math.radians(a), math.radians(b)) for a, b in (p, q)]
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h)) / 1000


def vincenty_km(p, q, a=WGS_A, f=WGS_F):
    b = a * (1 - f)
    L = math.radians(q[1] - p[1])
    U1, U2 = math.atan((1 - f) * math.tan(math.radians(p[0]))), math.atan((1 - f) * math.tan(math.radians(q[0])))
    sU1, cU1, sU2, cU2 = math.sin(U1), math.cos(U1), math.sin(U2), math.cos(U2)
    lam = L
    for _ in range(200):
        sl, cl = math.sin(lam), math.cos(lam)
        ss = math.hypot(cU2 * sl, cU1 * sU2 - sU1 * cU2 * cl)
        cs = sU1 * sU2 + cU1 * cU2 * cl
        sig = math.atan2(ss, cs)
        sa = cU1 * cU2 * sl / ss
        c2a = 1 - sa * sa
        c2sm = cs - 2 * sU1 * sU2 / c2a if c2a else 0.0
        C = f / 16 * c2a * (4 + f * (4 - 3 * c2a))
        prev = lam
        lam = L + (1 - C) * f * sa * (sig + C * ss * (c2sm + C * cs * (-1 + 2 * c2sm * c2sm)))
        if abs(lam - prev) < 1e-12: break
    u2 = c2a * (a * a - b * b) / (b * b)
    A = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)))
    B = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)))
    ds = B * ss * (c2sm + B / 4 * (cs * (-1 + 2 * c2sm ** 2) - B / 6 * c2sm * (-3 + 4 * ss ** 2) * (-3 + 4 * c2sm ** 2)))
    return b * A * (sig - ds) / 1000


def c_ideal(T_k): return math.sqrt(GAMMA * R_GAS * T_k / M_AIR)
def c_wong(T_k): return C0_WONG * math.sqrt(T_k / 273.15)


def alpha_iso(f=FREQ, T_c=T_C, rh=RH, p=P_ATM):
    """ISO 9613-1:1993 eq. (3)-(5): pure-tone absorption, dB per km."""
    T, T0, T01, pr = T_c + 273.15, 293.15, 273.16, 101.325
    pa = p / 1000
    C = -6.8346 * (T01 / T) ** 1.261 + 4.6151
    h = rh * 10 ** C * (pr / pa)
    frO = (pa / pr) * (24 + 4.04e4 * h * (0.02 + h) / (0.391 + h))
    frN = (pa / pr) * (T / T0) ** -0.5 * (9 + 280 * h * math.exp(-4.170 * ((T / T0) ** (-1 / 3) - 1)))
    a = 8.686 * f * f * (1.84e-11 * (pr / pa) * (T / T0) ** 0.5 + (T / T0) ** -2.5 * (
        0.01275 * math.exp(-2239.1 / T) / (frO + f * f / frO) + 0.1068 * math.exp(-3352.0 / T) / (frN + f * f / frN)))
    return a * 1000


def level(r_m, alpha_db_km, L1=SHOUT_DB): return L1 - 20 * math.log10(max(r_m, 1)) - alpha_db_km * (r_m - 1) / 1000


def heard_bisect(alpha, L1=SHOUT_DB):
    lo, hi = 1.0, 1e8
    for _ in range(200):
        mid = math.sqrt(lo * hi)
        if level(mid, alpha, L1) > 0: lo = mid
        else: hi = mid
    return lo


def heard_march(alpha, L1=SHOUT_DB, step=1.0):
    """Outward metre by metre: each step removes its own spreading and absorption."""
    r, L = 1.0, L1
    while L > 0:
        L -= 20 * math.log10((r + step) / r) + alpha * step / 1000
        r += step
    return r


def max_db(): return 20 * math.log10(P_ATM / P_REF)


def method(n):
    hav = n == 1
    d = haversine_km if hav else vincenty_km
    c = c_ideal(T_C + 273.15) if hav else c_wong(T_C + 273.15)
    c_hi = c_ideal(T_CRUISE) if hav else c_wong(T_CRUISE)
    a = alpha_iso() if hav else ALPHA_TABLE
    heard = heard_bisect if hav else heard_march
    m = {}
    m["dist_km"] = d(NYC, LISBON)
    m["c"] = c
    m["hours"] = m["dist_km"] * 1000 / c / 3600
    m["jet_kmh"] = JET_MACH * c_hi * 3.6
    m["jet_hours"] = m["dist_km"] / m["jet_kmh"]
    m["alpha"] = a
    m["alpha63"] = alpha_iso(63.0) if hav else ALPHA_TABLE_63
    m["heard_spread_km"] = heard(0.0) / 1000
    m["heard_km"] = heard(a) / 1000
    m["heard_share"] = m["heard_km"] / m["dist_km"]
    m["spread_loss_db"] = 20 * math.log10(m["dist_km"] * 1000)
    m["absorb_loss_db"] = a * m["dist_km"]
    m["need_db"] = m["spread_loss_db"] + m["absorb_loss_db"]
    m["need_db_no_air"] = m["spread_loss_db"]
    m["max_db"] = max_db() if hav else 20 * math.log10(1.0 / (P_REF / P_ATM))
    m["krak_km"] = d(KRAKATAU, RODRIGUES)
    m["krak_hours"] = m["krak_km"] * 1000 / c / 3600
    m["krak_share"] = m["krak_km"] / m["dist_km"]
    m["level_1km"] = level(1000, a)
    return m


method1 = lambda: method(1)
method2 = lambda: method(2)

if __name__ == "__main__":
    m1, m2 = method1(), method2()
    for k in m1:
        a, b = m1[k], m2[k]
        print(f"{k:>16}: {a:12,.4f} (method 1) | {b:12,.4f} (method 2)  diff {b / a - 1:+.2%}")
        if k == "alpha63": assert round(a, 1) == b, k      # the table gives one decimal
        else: assert abs(b / a - 1) < 0.01, k
    print(f"travel {m1['hours']:.2f} h = {int(m1['hours'])} h {round(m1['hours'] % 1 * 60)} min; jet at Mach {JET_MACH}"
          f" ({m1['jet_kmh']:.0f} km/h) {m1['jet_hours']:.2f} h")
    print(f"shout {SHOUT_DB} dB at 1 m; 1 km away {m1['level_1km']:.1f} dB; gone (spreading only) {m1['heard_spread_km']:.1f} km;"
          f" with air {m1['heard_km']:.2f} km = {m1['heard_share']:.3%} of the way")
    print(f"to be heard in Lisbon at 1 kHz: {m1['need_db']:,.0f} dB at 1 m ({m1['spread_loss_db']:.1f} spreading +"
          f" {m1['absorb_loss_db']:,.0f} air); without air {m1['need_db_no_air']:.1f}; loudest possible {m1['max_db']:.1f} dB")
    print(f"Krakatoa -> Rodrigues {m1['krak_km']:,.0f} | {m2['krak_km']:,.0f} km = {m1['krak_share']:.0%} of NY-Lisbon,"
          f" {m1['krak_hours']:.1f} h at the speed of sound")
    print(f"63 Hz absorption {m1['alpha63']:.3f} | {m2['alpha63']:.2f} dB/km vs 1 kHz {m1['alpha']:.2f} | {m2['alpha']:.1f}")
