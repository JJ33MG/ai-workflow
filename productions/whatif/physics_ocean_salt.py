"""What If 64: "What if the oceans vanished and left only their salt?" Every number two ways.
Values (sources):
  OCEAN_VOL   1.335e9 km^3      volume of the ocean (NOAA National Geophysical Data Center, ETOPO1; Eakins & Sharman 2010)
  OCEAN_AREA  361 million km^2  area of the ocean (NOAA; NASA Earth fact sheet: 70.8% of 510.1 million km^2)
  LAND_AREA   149 million km^2  land area (NASA Earth fact sheet: 148.9 million km^2 = 510.1 - 361.1)
  OCEAN_DEPTH 3,682 m           mean depth of the ocean (NOAA Ocean Service; Charette & Smith 2010)
  RHO_SW      1,025 kg/m^3      mean density of surface seawater (NOAA) -> ocean mass about 1.4e21 kg
  SALINITY    35 g per kg       "The average salinity is about 35 parts per thousand ... about 3.5 percent of the
                                weight of seawater comes from the dissolved salts" (NOAA Ocean Service, Why is the
                                ocean salty?)
  RHO_SALT    2,165 kg/m^3      solid sodium chloride (halite), CRC Handbook of Chemistry and Physics (2.165 g/cm^3)
  PEOPLE      8.2 billion       UN DESA, World Population Prospects 2024 ("8.2 billion in 2024")
  EVEREST     8,848.86 m        China-Nepal survey 2020
  LIBERTY     93 m              Statue of Liberty, ground to torch: 305 ft 1 in (US National Park Service)
  ISS         about 400 km      altitude of the International Space Station's orbit (NASA: about 250 miles)
  BURJ        828 m             Burj Khalifa (CTBUH)
  STOREY      about 3 m         one storey of an apartment block (a convention, as in What If 52)
  USGS        "if the salt in the ocean could be removed and spread evenly over the Earth's land surface it would
              form a layer more than 500 feet (166 meters) thick, about the height of a 40-story office building"
              (USGS FAQ, Why is the ocean salty?, usgs.gov/faqs/why-ocean-salty; older NOAA pages carried the same
              sentence, today's NOAA page no longer does). 500 ft is 152 m (1 ft = 0.3048 m, NIST), so the "166 m"
              in that sentence does not match its own feet; our 148 m agrees with the 500 feet within 3%.
Method 1 (volume): salt mass = volume x seawater density x salinity; salt volume = mass / halite density; layer =
          volume / area.
Method 2 (column): above each square metre of mean-depth sea floor stands depth x density x salinity kg of salt:
          layer on the sea floor = depth x RHO_SW x S / RHO_SALT, with no ocean volume in it; on land = that x
          ocean area / land area. The mass again as depth x area x density x salinity.
Both: about 4.8e19 kg of salt, 22 million km^3, a layer of about 61 m on the dry sea floor or about 148 m on all the
land, one cube about 280 km on a side, about 5.8 billion kg for each person.
Assumptions: every dissolved salt stays behind as solid rock salt with no pores (sea salt is about 85% sodium and
chloride, NOAA; loose or porous salt would pile higher); spread perfectly evenly; salt already in the sea-floor
sediments and salt domes is not counted.
"""
OCEAN_VOL = 1.335e18            # m^3
OCEAN_AREA, LAND_AREA = 361e12, 149e12   # m^2
OCEAN_DEPTH = 3682.0
RHO_SW, SALINITY, RHO_SALT = 1025.0, 0.035, 2165.0
PEOPLE = 8.2e9
EVEREST, LIBERTY, STOREY, BURJ = 8848.86, (305 + 1 / 12) * 0.3048, 3.0, 828.0
ISS_KM = 400.0
USGS_FT = 500.0
USGS_M = USGS_FT * 0.3048

# method 1: from the ocean's volume
OCEAN_MASS = OCEAN_VOL * RHO_SW
SALT_KG = OCEAN_MASS * SALINITY
SALT_M3 = SALT_KG / RHO_SALT
FLOOR_M = SALT_M3 / OCEAN_AREA
LAND_M = SALT_M3 / LAND_AREA
CUBE_KM = SALT_M3 ** (1 / 3) / 1000
PER_PERSON = SALT_KG / PEOPLE
VOL_SHARE = SALT_M3 / OCEAN_VOL

# method 2: from the mean depth, column by column
COLUMN_KG = OCEAN_DEPTH * RHO_SW * SALINITY          # kg of salt above 1 m^2 of sea floor
FLOOR2_M = COLUMN_KG / RHO_SALT
LAND2_M = FLOOR2_M * OCEAN_AREA / LAND_AREA
SALT2_KG = COLUMN_KG * OCEAN_AREA
OCEAN2_MASS = OCEAN_DEPTH * OCEAN_AREA * RHO_SW
CUBE2_KM = (SALT2_KG / RHO_SALT) ** (1 / 3) / 1000
PER_PERSON2 = SALT2_KG / PEOPLE


def close(a, b, tol=0.02): return abs(a - b) / max(abs(a), abs(b)) <= tol


def check():
    assert close(OCEAN_MASS, OCEAN2_MASS) and close(OCEAN_MASS, 1.4e21, 0.03)
    assert close(SALT_KG, SALT2_KG) and 4.7e19 <= SALT2_KG <= SALT_KG <= 5e19
    assert close(FLOOR_M, FLOOR2_M) and round(FLOOR_M) == round(FLOOR2_M) == 61
    assert close(LAND_M, LAND2_M) and round(LAND_M) == round(LAND2_M) == 148
    assert close(CUBE_KM, CUBE2_KM, 0.005) and round(CUBE_KM, -1) == round(CUBE2_KM, -1) == 280
    assert close(PER_PERSON, PER_PERSON2) and 5.7e9 < PER_PERSON2 <= PER_PERSON < 5.9e9
    assert close(LAND_M, USGS_M, 0.03)                      # the USGS "more than 500 feet"
    assert round(FLOOR_M / STOREY) == 20 and LAND_M > LIBERTY


if __name__ == "__main__":
    check()
    print(f"ocean mass {OCEAN_MASS:.3e} | {OCEAN2_MASS:.3e} kg")
    print(f"salt {SALT_KG:.3e} | {SALT2_KG:.3e} kg; volume {SALT_M3 / 1e9:.3e} km3 ({VOL_SHARE:.2%} of the ocean)")
    print(f"sea floor layer {FLOOR_M:.1f} | {FLOOR2_M:.1f} m = {FLOOR_M / STOREY:.1f} storeys; column {COLUMN_KG:,.0f} kg/m2")
    print(f"land layer {LAND_M:.1f} | {LAND2_M:.1f} m; USGS 500 ft = {USGS_M:.1f} m; Liberty {LIBERTY:.1f} m ({LAND_M / LIBERTY:.2f}x)")
    print(f"cube {CUBE_KM:.1f} | {CUBE2_KM:.1f} km = {CUBE_KM * 1000 / EVEREST:.1f} Everests")
    print(f"per person {PER_PERSON:.3e} | {PER_PERSON2:.3e} kg; depth {OCEAN_DEPTH / BURJ:.2f} Burj; area ratio {OCEAN_AREA / LAND_AREA:.2f}")
