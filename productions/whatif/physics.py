"""Ball thrown at 45 deg from Earth's surface, no air, inverse-square gravity, round Earth. Range along the ground and top height."""
import math
GM = 3.986004418e14; R = 6371e3
def throw(kmh, ang=45):
    v = kmh / 3.6
    x, y = 0.0, R; vx, vy = v * math.cos(math.radians(ang)), v * math.sin(math.radians(ang))
    if v * v / 2 - GM / R >= 0: return None, None, "escapes"
    top = 0; dt = max(1e-3, min(1.0, 0.0005 * (R / max(v, 1)) / 50))
    t = 0
    while True:
        r = math.hypot(x, y); a = -GM / r**3
        vx += a * x * dt; vy += a * y * dt; x += vx * dt; y += vy * dt; t += dt
        r = math.hypot(x, y); top = max(top, r - R)
        if r < R and t > 0.01: break
        if t > 3e5: return None, top, "orbit"
    ang = math.atan2(x, y)
    if ang < 0: ang += 2 * math.pi
    return R * ang, top, "lands"
for k in [50, 100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200]:
    rng, top, what = throw(k)
    print(k, what, None if rng is None else round(rng), None if top is None else round(top), "flat", round((k/3.6)**2/9.81))
