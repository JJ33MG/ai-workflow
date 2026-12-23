"""What If 55: all your blood vessels in one line. Every number two ways.

The famous answer, 100,000 km, is August Krogh's (The Anatomy and Physiology of Capillaries, 1922, p. 10), as retold by
Poole, Kano, Koga & Musch 2020, "August Krogh: Muscle capillary function and oxygen delivery", Comp Biochem Physiol A
253:110852 (PMC7867635): "he arrived at a total length of 100,000 km ... His calculation used a capillary density of
2,000 mm^-2, a value several-fold higher than human muscle, and also considered an individual with 50 kg of skeletal
muscle"; "for muscle to constitute ~35% of this body mass, this was an extraordinarily large person (143 kg, 315 lb)".
It counts capillaries in skeletal muscle only; we count capillaries too (like Krogh), not arteries and veins.

Inputs:
- muscle density 1.06 g/cm3 (Mendez & Keys 1960, Metabolism 9:184, "Density and composition of mammalian muscle").
- skeletal muscle mass, whole-body MRI of 468 adults: men 33.0 kg, women 21.0 kg (Janssen, Heymsfield, Wang & Ross 2000,
  J Appl Physiol 89:81).
- human muscle capillary density (vastus lateralis): 245 /mm2 untrained men (Zoladz et al. 2005, Folia Histochem Cytobiol
  43:11); 418 /mm2 healthy subjects, average of electron-microscopy studies (McGuire & Secomb 2003, Am J Physiol Heart
  285:H2382). Capillaries are taken parallel to the fibres, so length per volume = count per area (Krogh's assumption too).
- lungs, morphometry: capillary surface 126 m2 and volume 213 ml (Gehr, Bachofen & Weibel 1978, Respir Physiol 32:121).
  A tube of diameter d has volume/surface = d/4, so the mean lung capillary is d = 4V/S = 6.8 um wide.
- systemic blood: 7% of the blood is in the systemic arterioles and capillaries (Guyton & Hall, Textbook of Medical
  Physiology, ch. 14); blood volume 5 L (same book). Because arterioles are included, it is an upper bound for capillaries.
- red blood cell: average diameter 7.8 um (Guyton & Hall, ch. 33): wider than the capillary, it squeezes through.
- distances: haversine on the IUGG mean radius 6,371.0088 km | Vincenty on WGS-84. New York City Hall (40.7128, -74.0060),
  Los Angeles City Hall (34.0537, -118.2428), Tokyo Station (35.6812, 139.7671). Earth's equatorial circumference
  40,075 km (NASA Earth fact sheet, radius 6,378.137 km); Earth-Moon mean distance 384,400 km (NASA).

Method 1 (count): muscle volume x capillary density, plus the lungs (S / (pi d)).
Method 2 (volume): blood inside the capillaries / the area of one capillary's opening, systemic + lungs.
"""
import math

KROGH_KM = 100_000          # the famous figure (Krogh 1922)
KROGH_DENS = 2000           # capillaries per mm2 (Krogh)
KROGH_MUSCLE = 50.0         # kg of skeletal muscle (Krogh)
KROGH_BODY = 143            # kg body (Poole et al. 2020)
RHO = 1.06                  # g/cm3 muscle
SM_MEN, SM_WOMEN = 33.0, 21.0      # kg (Janssen 2000)
DENS_LO, DENS_HI = 245, 418        # capillaries per mm2 (Zoladz 2005 | McGuire & Secomb 2003)
LUNG_S, LUNG_V = 126.0, 213e-6     # m2, m3 (Gehr 1978)
BLOOD_L, SYS_SHARE = 5.0, 0.07     # Guyton & Hall
RBC_UM = 7.8
EARTH_KM, MOON_KM = 40_075.0, 384_400.0
NYC, LA, TOKYO = (40.7128, -74.0060), (34.0537, -118.2428), (35.6812, 139.7671)


def muscle_km(kg, dens):
    """kg of muscle -> mm3 -> mm of capillary (dens per mm2 = mm of capillary per mm3) -> km."""
    mm3 = kg * 1000 / RHO * 1000
    return mm3 * dens / 1e6

def lung_d_um(): return 4 * LUNG_V / LUNG_S * 1e6
def lung_km(): return LUNG_S / (math.pi * lung_d_um() * 1e-6) / 1000
def lung_km_vol(): return LUNG_V / (math.pi * (lung_d_um() * 1e-6 / 2) ** 2) / 1000
def tube_km(volume_m3, d_um): return volume_m3 / (math.pi * (d_um * 1e-6 / 2) ** 2) / 1000
def sys_volume_m3(): return BLOOD_L * SYS_SHARE / 1000

def method1():
    """(low, high) km: women at the low density .. men at the high density, plus the lungs."""
    return muscle_km(SM_WOMEN, DENS_LO) + lung_km(), muscle_km(SM_MEN, DENS_HI) + lung_km()

def method2():
    """(low, high) km: 350 ml systemic in 8 um tubes (RBC-wide) .. in 6.8 um tubes (the measured lung mean), plus lungs."""
    return tube_km(sys_volume_m3(), 8.0) + lung_km_vol(), tube_km(sys_volume_m3(), lung_d_um()) + lung_km_vol()

def haversine(a, b, R=6371.0088):
    p1, p2 = math.radians(a[0]), math.radians(b[0]); dp = p2 - p1; dl = math.radians(b[1] - a[1])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))

def vincenty(a, b):
    A, f = 6378.137, 1 / 298.257223563; B = A * (1 - f)
    L = math.radians(b[1] - a[1]); U1 = math.atan((1 - f) * math.tan(math.radians(a[0]))); U2 = math.atan((1 - f) * math.tan(math.radians(b[0])))
    sU1, cU1, sU2, cU2 = math.sin(U1), math.cos(U1), math.sin(U2), math.cos(U2); lam = L
    for _ in range(200):
        sl, cl = math.sin(lam), math.cos(lam)
        ss = math.hypot(cU2 * sl, cU1 * sU2 - sU1 * cU2 * cl); cs = sU1 * sU2 + cU1 * cU2 * cl; sig = math.atan2(ss, cs)
        sa = cU1 * cU2 * sl / ss; c2a = 1 - sa * sa; c2m = cs - 2 * sU1 * sU2 / c2a if c2a else 0
        C = f / 16 * c2a * (4 + f * (4 - 3 * c2a)); lp = lam
        lam = L + (1 - C) * f * sa * (sig + C * ss * (c2m + C * cs * (-1 + 2 * c2m * c2m)))
        if abs(lam - lp) < 1e-12: break
    u2 = c2a * (A * A - B * B) / (B * B)
    Ak = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2))); Bk = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)))
    ds = Bk * ss * (c2m + Bk / 4 * (cs * (-1 + 2 * c2m * c2m) - Bk / 6 * c2m * (-3 + 4 * ss * ss) * (-3 + 4 * c2m * c2m)))
    return B * Ak * (sig - ds)

D_LA = vincenty(NYC, LA); D_TOKYO = vincenty(NYC, TOKYO)
HALF_EARTH = EARTH_KM / 2
KROGH_CALC = muscle_km(KROGH_MUSCLE, KROGH_DENS)
LO = round(min(method1()[0], method2()[0]), -3); HI = round(max(method1()[1], method2()[1]), -3)
LUNG_D = lung_d_um()


def check():
    m1, m2 = method1(), method2()
    assert abs(lung_km() - lung_km_vol()) < 1                       # lung length from surface == from volume
    assert abs(haversine(NYC, LA) - D_LA) / D_LA < 0.005 and abs(haversine(NYC, TOKYO) - D_TOKYO) / D_TOKYO < 0.005
    assert 90_000 < KROGH_CALC < 100_000                            # Krogh's recipe gives his 100,000 km (rounded)
    assert abs(KROGH_KM / EARTH_KM - 2.5) < 0.05 and abs(KROGH_KM / MOON_KM - 0.26) < 0.01
    assert m1[0] < m2[0] < m2[1] < m1[1]                            # the volume range lies inside the count range
    assert 10_000 < m1[0] < 12_000 and 18_000 < m1[1] < 20_000
    return m1, m2


if __name__ == "__main__":
    m1, m2 = check()
    print(f"Krogh: 50 kg / 1.06 = {50 / RHO:.1f} L x 2,000 /mm2 = {KROGH_CALC:,.0f} km (he wrote 100,000); body {KROGH_BODY} kg;"
          f" {KROGH_DENS / DENS_HI:.1f}x-{KROGH_DENS / DENS_LO:.1f}x denser than measured human muscle")
    print(f"  100,000 km: {KROGH_KM / D_LA:.1f} x NY-LA ({D_LA:,.0f} km | haversine {haversine(NYC, LA):,.0f}), {KROGH_KM / EARTH_KM:.2f} x Earth"
          f" (| {KROGH_KM / (2 * math.pi * 6378.137):.2f}), {KROGH_KM / MOON_KM:.1%} of the way to the Moon")
    print(f"lungs: d = 4V/S = {LUNG_D:.2f} um; length S/(pi d) = {lung_km():,.0f} km | V/(pi d^2/4) = {lung_km_vol():,.0f} km")
    print(f"method 1 muscle: women@245 {muscle_km(SM_WOMEN, DENS_LO):,.0f}, men@245 {muscle_km(SM_MEN, DENS_LO):,.0f},"
          f" women@418 {muscle_km(SM_WOMEN, DENS_HI):,.0f}, men@418 {muscle_km(SM_MEN, DENS_HI):,.0f} km")
    print(f"method 1 total (+lungs): {m1[0]:,.0f} - {m1[1]:,.0f} km")
    print(f"method 2: systemic {sys_volume_m3() * 1e6:.0f} ml: @8 um {tube_km(sys_volume_m3(), 8):,.0f}, @{LUNG_D:.1f} um"
          f" {tube_km(sys_volume_m3(), LUNG_D):,.0f} km; total {m2[0]:,.0f} - {m2[1]:,.0f} km")
    print(f"range shown: {LO:,.0f} - {HI:,.0f} km = {KROGH_KM / HI:.1f}x - {KROGH_KM / LO:.1f}x less than 100,000;"
          f" NY-Tokyo {D_TOKYO:,.0f} km (| haversine {haversine(NYC, TOKYO):,.0f}); half the Earth {HALF_EARTH:,.0f} km;"
          f" {HI / HALF_EARTH:.0%} of half; Moon {LO / MOON_KM:.1%}-{HI / MOON_KM:.1%}; RBC {RBC_UM} um vs capillary {LUNG_D:.1f} um")
