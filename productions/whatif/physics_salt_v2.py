"""What If 64 in the new style: the numbers the film adds to physics_ocean_salt.py, each two ways (ocean volume | mean depth).
- one person's share as one solid block of rock salt: the cube root of (share / density)
- how deep the torch of the Statue of Liberty (93 m above the ground, NPS) lies under the layer on the land
- the whole cube against the edge of space: 100 km, the line the FAI uses."""
from physics_ocean_salt import *
SHARE_M = (PER_PERSON / RHO_SALT) ** (1 / 3); SHARE2_M = (PER_PERSON2 / RHO_SALT) ** (1 / 3)
TORCH, TORCH2 = LAND_M - LIBERTY, LAND2_M - LIBERTY
SPACE_KM = 100.0
check()
assert round(SHARE_M) == round(SHARE2_M) == 139 and min(TORCH, TORCH2) > 50 and CUBE2_KM > 2.7 * SPACE_KM and VOL_SHARE < .02
if __name__ == "__main__": print(f"your block {SHARE_M:.1f} | {SHARE2_M:.1f} m; torch {TORCH:.1f} | {TORCH2:.1f} m under; cube {CUBE_KM / SPACE_KM:.2f} | {CUBE2_KM / SPACE_KM:.2f} x the edge of space")
