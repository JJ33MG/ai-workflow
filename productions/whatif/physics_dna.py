"""What If 27: all the DNA in your body in one line. Every number two ways.
DNA per cell: "Each human cell contains approximately 2 meters of DNA if stretched end-to-end; yet the nucleus of a human
cell ... is only about 6 um in diameter" (Alberts et al., Molecular Biology of the Cell, 4th ed., 2002, ch. 4 "Chromosomal
DNA and Its Packaging in the Chromatin Fiber", NCBI Bookshelf NBK26834). The human genome is about 3.2 x 10^9 nucleotide
pairs (same book), so a diploid cell holds 2 x 3.2 = 6.4 x 10^9 base pairs. B-DNA rises 0.34 nm per base pair
(3.4 nm per turn of 10 pairs; Watson & Crick 1953; Alberts, "The Structure and Function of DNA", NBK26821).
Second way per cell: the complete telomere-to-telomere genome T2T-CHM13v2.0 (Nurk et al. 2022, Science 376:44; NCBI
GCF_009914755.1): chromosomes 1-22 + X = 3,054,815,472 bp, X = 154,259,566 bp, Y (from HG002) = 62,460,029 bp.
Cells: Sender, Fuchs & Milo 2016, PLoS Biol 14(8):e1002533: 3.0 x 10^13 human cells in the 70 kg reference man, red blood
cells 84% (2.5 x 10^13); "almost 90% of the cells are estimated to be enucleated cells (26 x 10^12 cells), mostly red blood
cells and platelets, while the other ~10% consist of ~3 x 10^12 nucleated cells". Bianconi et al. 2013, Ann Hum Biol
40(6):463: 3.72 x 10^13 cells. Shown: 3 x 10^12 cells with a nucleus.
Second way for the total: by mass. One base pair (sodium salt) weighs ~650 g/mol (Thermo Fisher / NEB conversion
constant), Avogadro 6.02214076e23 /mol (SI, exact).
Distances: Earth's equatorial circumference 40,075 km (NASA Earth fact sheet: radius 6,378.137 km); Earth-Moon mean
384,400 km (NASA); 1 au = 149,597,870.7 km (IAU 2012, exact); Pluto's mean distance from the Sun 39.5 au = 5.9 billion km
(NASA Science, Pluto facts; 39.48 au semi-major axis, JPL); speed of light 299,792,458 m/s (SI, exact)."""
import math

BP_HAPLOID = 3.2e9        # Alberts: human genome ~3.2 x 10^9 nucleotide pairs
BP_CELL = 2 * BP_HAPLOID  # diploid: 6.4 x 10^9
RISE_NM = 0.34            # nm per base pair (B-DNA)
TURN_NM, BP_TURN = 3.4, 10.0
T2T_AUTO_X = 3_054_815_472; T2T_X = 154_259_566; T2T_Y = 62_460_029
CELLS_ALL = 3.0e13        # Sender et al. 2016
CELLS_RBC = 2.5e13        # 84%
CELLS_ENUC = 2.6e13       # enucleated: red blood cells + platelets
CELLS_DNA = 3.0e12        # nucleated
CELLS_BIANCONI = 3.72e13
BP_G_MOL = 650.0; AVOGADRO = 6.02214076e23
EARTH_KM = 40_075.0; MOON_KM = 384_400.0; AU_KM = 149_597_870.7; PLUTO_AU = 39.5; PLUTO_KM = 5.9e9
C_KMS = 299_792.458
NUCLEUS_UM = 6.0; PERSON_M = 1.75

def per_cell_m(): return BP_CELL * RISE_NM * 1e-9
def total_m(): return per_cell_m() * CELLS_DNA
def total_km(): return total_m() / 1000
def earths(): return total_km() / EARTH_KM
def moons(): return total_km() / MOON_KM
def au(): return total_km() / AU_KM
def sun_round(): return au() / 2
def pluto_ratio(): return au() / PLUTO_AU
def light_s(): return total_km() / C_KMS
def light_h(): return light_s() / 3600

if __name__ == "__main__":
    # 1. one cell: 6.4e9 bp x 0.34 nm | turns of 10 bp x 3.4 nm; check with the complete T2T genome (female XX, male XY)
    t2t_f = 2 * T2T_AUTO_X; t2t_m = 2 * (T2T_AUTO_X - T2T_X) + T2T_X + T2T_Y
    print(f"one cell: {per_cell_m():.3f} m | {BP_CELL / BP_TURN * TURN_NM * 1e-9:.3f} m; T2T XX {t2t_f / 1e9:.3f} Gbp = {t2t_f * 0.34e-9:.3f} m,"
          f" XY {t2t_m / 1e9:.3f} Gbp = {t2t_m * 0.34e-9:.3f} m; Alberts 'about 2 m'; {per_cell_m() / PERSON_M:.2f} x a 1.75 m person;"
          f" {per_cell_m() / (NUCLEUS_UM * 1e-6):,.0f} x the nucleus width")
    # 2. cells: all minus enucleated | 10% of all
    print(f"cells: {CELLS_ALL:.1e} all, RBC {CELLS_RBC / CELLS_ALL:.0%}, enucleated {CELLS_ENUC:.1e} -> nucleated {CELLS_ALL - CELLS_ENUC:.1e}"
          f" | 10% x {CELLS_ALL:.1e} = {0.1 * CELLS_ALL:.1e}; shown {CELLS_DNA:.1e}")
    # 3. total: per cell x cells | by mass: grams of DNA / (g per bp) x 0.34 nm
    pg = BP_CELL * BP_G_MOL / AVOGADRO * 1e12; grams = pg * 1e-12 * CELLS_DNA
    bp_from_mass = grams / BP_G_MOL * AVOGADRO
    print(f"total: {total_km() / 1e9:.3f} billion km | via mass {pg:.2f} pg/cell x cells = {grams:.1f} g -> {bp_from_mass * 0.34e-9 / 1000 / 1e9:.3f} billion km")
    print(f"  range: T2T XX {t2t_f * 0.34e-9 * CELLS_DNA / 1e12:.2f}e9 km; all {CELLS_ALL:.0e} cells {per_cell_m() * CELLS_ALL / 1e12:.1f}e9 km"
          f" = {per_cell_m() * CELLS_ALL / 1000 / AU_KM:.0f} au; Bianconi {per_cell_m() * CELLS_BIANCONI / 1e12:.1f}e9 km")
    # 4. around the Earth: km / 40,075 | m / (2 pi R)
    print(f"Earth wraps: {earths():,.0f} | {total_m() / (2 * math.pi * 6_378_137):,.0f}")
    # 5. Moon: km / 384,400 | light time ratio (Moon 1.282 light-s)
    print(f"Moon: {moons():,.0f} times | {light_s() / (MOON_KM / C_KMS):,.0f}; round trips {moons() / 2:,.0f}")
    # 6. Sun: km / au | light-time / 499.005 s
    print(f"Sun: {au():.2f} au | {light_s() / (AU_KM / C_KMS):.2f}; round trips {sun_round():.2f}")
    # 7. Pluto: au / 39.5 | km / 5.9e9
    print(f"Pluto: {pluto_ratio():.3f} x | {total_km() / PLUTO_KM:.3f} x; beyond Pluto by {total_km() - PLUTO_KM:,.0f} km"
          f" ({(au() - PLUTO_AU):.1f} au); T2T XX still {t2t_f * 0.34e-9 * CELLS_DNA / 1000 / AU_KM:.1f} au")
    # 8. light: km / c | au x 499.005 s
    s2 = au() * AU_KM / C_KMS
    print(f"light: {light_s():,.0f} s = {light_h():.2f} h = {int(light_h())} h {int(light_s() % 3600 / 60)} min | {s2 / 3600:.2f} h;"
          f" Moon {MOON_KM / C_KMS:.2f} s, Sun {AU_KM / C_KMS / 60:.2f} min, Pluto {PLUTO_AU * AU_KM / C_KMS / 3600:.2f} h;"
          f" all 30 trillion cells {per_cell_m() * CELLS_ALL / 1000 / C_KMS / 3600:.0f} h")
