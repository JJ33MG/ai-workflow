"""What If 75 (2 Jan 2027), proof of "It never stops": "What if a snowball never stopped rolling?"   World: full 3D winter (never3d/scene.js).
Numbers and sources: physics_snowball.py. Houses, ship, blocks, what sticks to the ball and the weather are a drawing; sizes are true to scale.
Order: say -> times (writes times.json) -> node never3d/render.cjs (the 3D frames) -> stills | render | check. See NIEUWE_STIJL.md."""
import json, sys
from episode import *
import physics_snowball as P
NAME = "snowball"; F = f"{WORK}/{NAME}/f"; INK = (40, 62, 150); BLOOM = .22; VIG = .30
N = dict(hand="10 cm", m100=f"{P.D[100.0]:.1f} m", km1=f"{P.D[1e3]:.1f} m", km100=f"{P.D[1e5]:.0f} m", eiffel="330 m", lap=f"{P.DAYS:.0f} days", end=f"{P.D[P.LAP]:.0f} m", mt=f"{P.MASS / 1e9:.0f} million tonnes", mm=f"{P.LAST * 1000:.1f} mm")
assert N["m100"] == "2.6 m" and N["km1"] == "6.6 m" and N["km100"] == "42 m" and N["lap"] == "33 days" and N["end"] == "465 m" and N["mm"] == "4.6 mm" and 2.5 < P.PYRAMIDS < 2.8 and 14 < P.TO_EIFFEL / 1.2e6 < 15
LINES = [("hook", "What if a snowball never stopped rolling?", .15),
         ("s1", "It starts in your hand. Ten centimetres.", .1),
         ("s2", "Every turn, it takes all the snow in its path. After a hundred metres, it's taller than you.", .15),
         ("s3", "After one kilometre, it's as big as a house.", .15),
         ("s4", "After a hundred, it's a thirteen-storey building.", .15),
         ("s5", "And it just keeps rolling. Day and night. Over the frozen sea.", .15),
         ("s6", "After two weeks, it's as tall as the Eiffel Tower.", .2),
         ("s7a", "After thirty-three days, it has rolled around the whole world.", .1),
         ("s7b", "It weighs more than two Great Pyramids.", .2),
         ("s8", "But here's the strange part. It has almost stopped growing. The last kilometre added less than five millimetres.", .25),
         ("s9", "And it still hasn't stopped. So... look behind you.", .5),
         ("outro", "What should never stop next? Subscribe, and tell me.", .5)]
def ASSETS(): pass
def pic(c, name, t):
    i = int(round(t * FPS)); im = skia.Image.open(f"{F}/{name}_{i:04d}.jpg"); c.drawImageRect(im, skia.Rect.MakeWH(W, H), MIP, skia.Paint())
def hook(c, t, T): pic(c, "hook", t); solid_text(c, "IT NEVER STOPS", 540, 340, 150, CORAL, fit=900, sy=1 + .1 * jolt(t + .02))
def hand(c, t, T): pic(c, "hand", t); num(c, N["hand"], "one snowball", t - T * .55, 400, CREAM, 230)
def grow(c, t, T):
    pic(c, "grow", t); k = clamp((t - .3) / (T - 1.3)); x = 100 * ease(k); d = P.roll([max(.01, x)])[0]
    num(c, f"{d:.1f} m", f"after {x:.0f} metres", t - .25, 400, CREAM, 230); small(c, "if 30 cm of fresh snow lies everywhere", 540, 1500, 50, a=ease((t - .6) / .3), fit=900)
def house(c, t, T): pic(c, "house", t); num(c, N["km1"], "after 1 kilometre", t - .9, 400, SUNNY, 230)
def tower(c, t, T): pic(c, "tower", t); num(c, N["km100"], "after 100 kilometres", t - .9, 400, CREAM, 240)
def sea(c, t, T):
    pic(c, "sea", t); u = clamp(t / T); km = lerp(1000, 9000, u); num(c, f"day {1 + int(km / 50 / 24)}", f"{round(km / 100) * 100:,} kilometres", t - .2, 400, CREAM, 220)
def eiffel(c, t, T): pic(c, "eiffel", t); num(c, N["eiffel"], f"after {round(P.TO_EIFFEL / 1e6) * 1000:,} kilometres", t - 1.3, 400, SUNNY, 240)
def globe_(c, t, T): pic(c, "globe_", t); num(c, N["lap"], "once around the world", t - .9, 1290, CREAM, 210); small(c, "line and ball drawn much too big", 540, 1500, 46, a=.9 * ease(t / .3))
def pyramids(c, t, T): pic(c, "pyramids", t); num(c, N["end"], N["mt"], t - .6, 400, SUNNY, 230)
def last(c, t, T):
    pic(c, "last", t)
    if t < T * .55: num(c, N["km1"], "after the first kilometre", t - 1.2, 400, INK, 230)
    else: num(c, N["mm"], "what the last one added", t - T * .62, 400, CORAL, 230)
def behind(c, t, T): pic(c, "behind", t)
def outro(c, t, T):
    pic(c, "outro", t); solid_text(c, "What should", 540, 330, 150, INK, fit=900); solid_text(c, "never stop next?", 540, 480, 160, CORAL, fit=900, sy=1 + .1 * jolt(t - .3))
    pill(c, "SUBSCRIBE and tell me", 540, 605, 50, s=spring(t - 1.5, 2.4, .5) if t > 1.5 else .001)
SHOTS = dict(hook=hook, s1=hand, s2=grow, s3=house, s4=tower, s5=sea, s6=eiffel, s7a=globe_, s7b=pyramids, s8=last, s9=behind, outro=outro)
def shots(at, total): return [(at[k][0], f) for k, f in SHOTS.items()]
FX = [("wind", "hook", 0, .9, 2.6), ("hit", "hook", 0, .7, 1.8), ("hit", "grow", "h", .4, 1.2), ("wind", "grow", 0, .6, 3.0), ("hit", "house", .9, .6, 1.4), ("wind", "tower", 0, .7, 2.5), ("hit", "tower", .9, .7, 1.6), ("wind", "sea", 0, .6, 3.0), ("hit", "eiffel", 1.3, .8, 1.8),
      ("wind", "globe_", 0, .4, 2.6), ("hit", "pyramids", .6, .8, 1.8), ("hit", "last", 1.2, .4, 1.2), ("wind", "behind", .8, .8, 3.0), ("hit", "behind", "h", .8, 2.0), ("wind", "outro", 0, .8, 2.8)]
if __name__ == "__main__":
    if sys.argv[1] == "times":
        at, total = plan(LINES, folder(NAME)); sh = shots(at, total); a = [x[0] for x in sh] + [total]
        json.dump([[f.__name__, a[i + 1] - a[i]] for i, (_, f) in enumerate(sh)], open(f"{WORK}/{NAME}/times.json", "w")); print(total, [(f.__name__, round(a[i + 1] - a[i], 2)) for i, (_, f) in enumerate(sh)])
    else: P.check(); main(sys.modules[__name__])
