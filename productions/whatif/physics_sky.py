"""What If 37: all the water in the sky falling at once. Every number two ways (two independent data sets, and a second
way of computing).
Sky water: NASA Earth Observatory, "The Water Cycle" (science.nasa.gov/earth/earth-observatory/the-water-cycle): "The amount
of water in the atmosphere at any moment in time is only 12,900 cubic kilometers ... if it were to completely rain out,
atmospheric moisture would cover the Earth's surface to a depth of only 2.5 centimeters. However ... some 495,000 cubic
kilometers of it are cycled through the atmosphere every year. It is as if the entire amount of water in the air were
removed and replenished nearly 40 times a year." (USGS Water Science School gives the same 12,900 km^3, after Gleick 1996.)
Second data set: Trenberth, Smith, Qian, Dai & Fasullo 2007, "Estimates of the global water budget and its annual cycle
using observational and model data", J. Hydrometeorology 8: 758-769 (NCAR/NSF): atmosphere 12.7 x 10^3 km^3; precipitation
373 x 10^3 km^3/yr over the ocean + 113 x 10^3 over land. Trenberth & Smith 2005 (J. Climate 18: 864): total mass of the
atmosphere 5.148 x 10^18 kg, of water vapour 1.27 x 10^16 kg.
Earth: NASA Earth Fact Sheet, volumetric mean radius 6,371.0 km. Ocean area 361 million km^2 (NOAA). Sea-level rise now
0.44 cm a year (NASA Sea Level Change portal, Vital Signs, 2024 rate). Lake Superior 2,900 cubic miles (NOAA, Great Lakes
profile) = 12,100 km^3; area 82,100 km^2 (U.S. EPA). Rain records: WMO Weather and Climate Extremes table (31 Jul 2025):
greatest 1-minute rainfall 31.2 mm (Unionville, Maryland, USA, 4 Jul 1956); greatest 24-hour rainfall 1,825 mm (Foc-Foc,
La Reunion, 7-8 Jan 1966). US quarter 0.955 in = 24.26 mm across (U.S. Mint). Mount Everest 8,848.86 m (Nepal-China 2020).
Standard sea-level pressure 101,325 Pa and g 9.80665 m/s^2 (NIST). Fresh water 1,000 kg/m^3; 1 cubic mile 4.168182 km^3."""
import math

SKY_KM3 = 12_900.0              # NASA Earth Observatory / USGS
SKY_KM3_T = 12_700.0            # Trenberth et al. 2007
VAPOUR_KG_TS = 1.27e16          # Trenberth & Smith 2005
CYCLED_KM3_Y = 495_000.0        # NASA: cycled through the atmosphere every year
PRECIP_KM3_Y_T = 373_000.0 + 113_000.0   # Trenberth et al. 2007: ocean + land
NASA_DEPTH_CM = 2.5             # NASA's own statement
R_KM = 6_371.0                  # NASA Earth fact sheet
OCEAN_KM2 = 361e6               # NOAA
SLR_MM_Y = 4.4                  # NASA, 0.44 cm/yr
SUPERIOR_MI3 = 2_900.0
MI3_KM3 = 4.168182
SUPERIOR_KM2 = 82_100.0
REC_1MIN_MM, REC_24H_MM = 31.2, 1_825.0  # WMO
QUARTER_MM = 24.26
EVEREST_KM = 8.84886
P0, G = 101_325.0, 9.80665
AIR_KG_TS = 5.148e18
RHO_W = 1000.0
YEAR_D = 365.25

def earth_km2(): return 4 * math.pi * R_KM ** 2
def superior_km3(): return SUPERIOR_MI3 * MI3_KM3
# 1. depth if spread over the whole Earth
def depth_mm(v_km3=SKY_KM3): return v_km3 / earth_km2() * 1e6            # km -> mm
def depth_mm_mass(): return VAPOUR_KG_TS / RHO_W / (earth_km2() * 1e6) * 1e3   # kg -> m^3 over m^2 -> mm
# 2. as one cube / compared with Lake Superior
def cube_km(v=SKY_KM3): return v ** (1 / 3)
def cube_km_mass(): return (VAPOUR_KG_TS / RHO_W) ** (1 / 3) / 1e3
def tonnes(): return SKY_KM3 * 1e9 * RHO_W / 1e3
# 3. one minute against the record minute
def minute_ratio(d=None): return (d or depth_mm()) / REC_1MIN_MM
# 4. sea level, if it all ends up in the sea
def sea_mm(v=SKY_KM3): return v / OCEAN_KM2 * 1e6
def sea_mm_scaled(): return depth_mm() * earth_km2() / OCEAN_KM2      # same depth, crowded onto the ocean only
def sea_years(mm=None): return (mm or sea_mm()) / SLR_MM_Y
# 5. the twist: how fast the sky refills
def refill_days(): return SKY_KM3 / CYCLED_KM3_Y * YEAR_D
def refill_days_t(): return SKY_KM3_T / PRECIP_KM3_Y_T * YEAR_D
def times_year(): return CYCLED_KM3_Y / SKY_KM3
def times_year_t(): return PRECIP_KM3_Y_T / SKY_KM3_T
def rain_mm_year(): return CYCLED_KM3_Y / earth_km2() * 1e6
# extra (card/description): share of the air above a square metre that is water
def air_kg_m2(): return P0 / G
def air_kg_m2_mass(): return AIR_KG_TS / (earth_km2() * 1e6)
def water_kg_m2(): return depth_mm()                                       # 1 mm of water on 1 m^2 = 1 kg

if __name__ == "__main__":
    print(f"Earth surface {earth_km2() / 1e6:.2f} million km^2")
    print(f"1. depth: NASA volume {depth_mm():.2f} mm | Trenberth volume {depth_mm(SKY_KM3_T):.2f} mm | Trenberth-Smith mass "
          f"{depth_mm_mass():.2f} mm | NASA says {NASA_DEPTH_CM * 10:.0f} mm; a US quarter {QUARTER_MM} mm across")
    print(f"2. {tonnes() / 1e12:.1f} trillion tonnes; as a cube {cube_km():.2f} km a side (from the mass {cube_km_mass():.2f} km), "
          f"{cube_km() / EVEREST_KM:.2f} Everests; check {cube_km() ** 3:,.0f} km^3. Lake Superior {superior_km3():,.0f} km^3: "
          f"sky = {SKY_KM3 / superior_km3():.2f} Lake Superiors (Trenberth {SKY_KM3_T / superior_km3():.2f}); Superior spread over "
          f"Earth {depth_mm(superior_km3()):.1f} mm")
    print(f"3. in one minute: {depth_mm():.1f} mm/min = {minute_ratio():.0%} of the record minute 31.2 mm (Trenberth "
          f"{minute_ratio(depth_mm(SKY_KM3_T)):.0%}); record 24 h {REC_24H_MM:,.0f} mm = {REC_24H_MM / depth_mm():.0f}x the whole sky")
    print(f"4. sea: {sea_mm():.1f} mm (depth x Earth/ocean {sea_mm_scaled():.1f} mm; Trenberth {sea_mm(SKY_KM3_T):.1f} mm) = "
          f"{sea_years():.1f} years of rise at {SLR_MM_Y} mm/yr (Trenberth {sea_years(sea_mm(SKY_KM3_T)):.1f})")
    print(f"5. refill: NASA {refill_days():.2f} days, {times_year():.1f} times a year | Trenberth {refill_days_t():.2f} days, "
          f"{times_year_t():.1f} times a year; mean rain {rain_mm_year():.0f} mm a year (Trenberth "
          f"{PRECIP_KM3_Y_T / earth_km2() * 1e6:.0f})")
    print(f"air above 1 m^2: {air_kg_m2():,.0f} kg (sea-level pressure) | {air_kg_m2_mass():,.0f} kg (mass of the atmosphere); "
          f"water {water_kg_m2():.1f} kg = {water_kg_m2() / air_kg_m2_mass():.2%} | {water_kg_m2() / air_kg_m2():.2%}")
