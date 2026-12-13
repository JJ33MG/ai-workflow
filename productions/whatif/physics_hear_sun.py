"""What If 21: "What if sound could travel through space: how loud would the Sun be?" Every number computed two ways.
Values:
  L_SUN   3.828e26 W        IAU 2015 Resolution B3 nominal solar luminosity (NASA Sun fact sheet: 382.8e24 W)
  R_SUN   695,700 km        IAU 2015 B3 nominal solar radius (NASA Sun fact sheet: volumetric mean radius 695,700 km)
  AU      149,597,870.7 km  IAU 2012 Resolution B2
  S_EARTH 1361 W/m2         NASA Sun fact sheet, solar irradiance at Earth (Kopp & Lean 2011: 1360.8 +- 0.5)
  F_AC    6,400 W/m2        acoustic energy flux in the low solar atmosphere (~250 km), Sunrise/IMaX:
                            Bello Gonzalez et al. 2010, ApJ 723, L134 ("6400-7700 W m-2", 5.2-10 mHz); lower end used.
                            Kneer & Bello Gonzalez 2011 (A&A 532, A111) find ~3400 W/m2: shown as the low case.
  I0      1e-12 W/m2        reference intensity of the decibel scale (threshold of hearing)
  C_AIR   343 m/s           speed of sound in dry air at 20 C
  C       299,792,458 m/s   speed of light (SI)
  NIOSH   85 dBA for 8 hours, 3 dB exchange rate (NIOSH 1998, Criteria for a Recommended Standard, Occupational Noise)
  Chart   conversation 60, lawnmower 90, concert 110, jet take-off 120 dB (American Academy of Audiology noise chart, 2023)
"""
import math

L_SUN, R_SUN, AU, S_EARTH = 3.828e26, 695_700e3, 149_597_870_700.0, 1361.0
F_AC, F_AC_LOW, F_AC_HIGH = 6400.0, 3400.0, 7700.0
I0, C_AIR, C = 1e-12, 343.0, 299_792_458.0
R_EARTH = 6371e3
JY = 365.25 * 86400
NOW = 2026 + (347 - 0.5) / 365            # 13 Dec 2026
CHART = (("a conversation", 60), ("a lawnmower", 90), ("a concert", 110), ("a jet taking off", 120))


def surface_flux(): return L_SUN / (4 * math.pi * R_SUN ** 2)                 # W/m2 of light at the surface
def fraction(): return F_AC / surface_flux()                                      # share of the Sun's power that is sound
def sound_power(): return F_AC * 4 * math.pi * R_SUN ** 2                         # W of sound leaving the Sun
def sphere_ratio(): return (AU / R_EARTH) ** 2                                     # the 1 au sphere vs Earth's surface
def intensity(f=F_AC): return f * 4 * math.pi * R_SUN ** 2 / (4 * math.pi * AU ** 2)   # W/m2 at Earth
def db(i): return 10 * math.log10(i / I0)
def niosh_s(level): return 8 * 3600 / 2 ** ((level - 85) / 3)                      # safe seconds a day
def sound_years(): return AU / C_AIR / JY
def light_s(): return AU / C
def left(): return NOW - sound_years()


if __name__ == "__main__":
    # 1. surface flux: L / area | second way: irradiance at Earth scaled back by (au / R_sun)^2
    print(f"surface light flux {surface_flux():.4e} W/m2 | {S_EARTH * (AU / R_SUN) ** 2:.4e}")
    # 2. sound share: flux ratio | power ratio
    print(f"sound share {fraction():.3e} = 1 in {1 / fraction():,.0f} | {sound_power() / L_SUN:.3e}")
    # 3. sound power: flux x surface | share x luminosity
    print(f"sound power {sound_power():.4e} W | {fraction() * L_SUN:.4e} W")
    # 4. intensity at Earth: power / 4 pi au^2 | flux x (R_sun / au)^2 | share x solar constant (independent value)
    i1 = sound_power() / (4 * math.pi * AU ** 2); i2 = F_AC * (R_SUN / AU) ** 2; i3 = fraction() * S_EARTH
    print(f"intensity {i1:.4f} | {i2:.4f} | {i3:.4f} W/m2 (solar-constant route)")
    print(f"sphere at 1 au = {sphere_ratio() / 1e6:.0f} million x Earth's surface | {(4 * math.pi * AU ** 2) / (4 * math.pi * R_EARTH ** 2) / 1e6:.0f}")
    # 5. decibels: 10 log10(I/I0) | 120 dB is 1 W/m2, so 120 + 10 log10(I)
    print(f"level {db(i1):.2f} dB | {120 + 10 * math.log10(i1):.2f} dB; range {db(intensity(F_AC_LOW)):.1f}-{db(intensity(F_AC_HIGH)):.1f} dB"
          f" (flux {F_AC_LOW:.0f}-{F_AC_HIGH:.0f})")
    for name, lv in CHART: print(f"  vs {name} {lv} dB: Sun is {10 ** ((db(i1) - lv) / 10):,.1f} x the intensity")
    # 6. safe time a day (NIOSH): 8 h / 2^((L-85)/3) | equal energy: 85 dB for 8 h = the same dose as I x t,
    #    so t = 8 h x I(85 dB) / I (a 3 dB rate is almost exactly an equal-energy rule: 10^0.3 = 1.995)
    L = db(i1); t1 = niosh_s(L); t2 = 8 * 3600 * (I0 * 10 ** 8.5) / i1
    print(f"NIOSH safe time at {L:.1f} dB: {t1:.0f} s | {t2:.0f} s; at 111.0 dB {niosh_s(111):.0f} s")
    # 7. travel time: au / 343 m/s | in km/h: 149.6 million km / 1234.8 km/h / 24 / 365.25
    print(f"sound trip {sound_years():.3f} years | {AU / 1000 / (C_AIR * 3.6) / 24 / 365.25:.3f}; left the Sun {left():.2f}"
          f" (month {int((left() % 1) * 12) + 1}); light {light_s():.1f} s = {int(light_s() // 60)} min {light_s() % 60:.0f} s;"
          f" sound {C / C_AIR:,.0f} x slower | {sound_years() * JY / light_s():,.0f}")
