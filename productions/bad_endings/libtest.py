"""Library test: a scene that was never painted, built only from the cast sheet + an empty set that already existed ($0)."""
import sys, math, subprocess, cv2, numpy as np
import film as F, puppet as P, film2 as N
from puppet import cut, put, mat, chain, eye, mouth, hfill, union
osc, ease, seg, back, bump = N.osc, N.ease, N.seg, N.back, N.bump
D = 4.6
def cast():
    c = P.cut("cast", [(515, 75), (590, 72), (600, 130), (612, 200), (655, 300), (668, 450), (640, 560), (668, 672), (455, 674), (480, 560), (442, 450), (470, 270), (512, 190)], 12)
    e = P.cut("cast", [(785, 222), (845, 218), (872, 280), (865, 340), (905, 380), (930, 480), (890, 590), (915, 672), (705, 674), (722, 590), (680, 490), (715, 380), (752, 345), (752, 300)], 12)
    ch = P.pmask([(500, 60), (612, 60), (612, 205), (592, 222), (582, 300), (558, 312), (540, 285), (528, 222), (500, 205)], blur=1)[..., None] / 255.; eh = P.pmask([(738, 205), (880, 205), (880, 330), (846, 350), (800, 362), (760, 348), (738, 320)], blur=1)[..., None] / 255.
    im = F.img("cast"); blue = P.draw(im, (490, 180, 625, 330), lambda d, q: d.polygon(q([(512, 226), (540, 205), (575, 205), (603, 226), (590, 320), (520, 320)]), fill=(38, 62, 108))); pur = P.draw(im, (740, 325, 870, 400), lambda d, q: d.polygon(q([(752, 372), (770, 344), (830, 344), (850, 372), (840, 395), (760, 395)]), fill=(92, 50, 100)))
    def body(L, base, h): a = L[..., 3:] / 255.; h = np.clip(cv2.GaussianBlur(h.astype(np.float32), (0, 0), 1.5)[..., None] * 1.3, 0, 1); return np.dstack([(base * h + im * (1 - h)) * a, L[..., 3]]).astype(np.float32)
    return body(c, blue, ch), c * ch, body(e, pur, eh), e * eh
def street():
    s = N.supper()[0].copy(); m = P.pmask([(870, 200), (1175, 200), (1175, 760), (870, 760)], blur=7)[..., None] / 255.; r = s[:, 1185:1275]; r = np.hstack([r[:, ::-1], r, r[:, ::-1], r])[:, -330:]; g = s.copy(); g[:, 855:1185] = r; s = (s * (1 - m) + g * m).astype(np.uint8)
    q = P.pmask([(780, 60), (1200, 60), (1200, 560), (780, 560)], blur=9)[..., None] / 255.; w = s.astype(np.float32); med = np.median(w[60:540, 1180:1275].reshape(-1, 3), 0); hot = np.clip((w[..., 2:] - med[2] - 6) / 14, 0, 1) * q * (F.YY < 556)[..., None]; return (w * (1 - hot) + med * hot).astype(np.uint8)
C = {}
def scene(t, d=D):
    if not C: C["k"] = cast(); C["s"] = street()
    cb, ch, eb, eh = C["k"]; im = C["s"]; jerk = bump(t, 2.95, .07); w = 7 * math.sin(t * 26) * math.exp(-max(0, t - 2.9) * 5) * (t > 2.9)
    im = P.cloth(im, ((292, 0), (718 + w, 0), (718 - w, 424), (300, 424)), .92)
    im = P.draw(im, (690, 0, 745, 440), lambda dd, q: dd.line(q([(718 + w, 0), (718 - w, 424)]), fill=P.INK, width=5 * dd.S))
    def who(im, body, head, foot, neck, k, x0, x1, t0, t1, side, talk, face):
        u = seg(t, t0, t1); walk = 1 - ease(seg(t, t1 - .15, t1)); st = abs(math.sin(u * math.pi * 5)) * walk * (t > t0); x = x0 + (x1 - x0) * u; fr = seg(t, 2.9, 3.02); lean = side * 5 * ease(seg(t, t1, t1 + .3)) * (1 - fr) - 4 * back(seg(t, 2.92, 3.15))
        A = mat(foot, lean + 2.5 * math.sin(u * math.pi * 5) * walk, k, k * (1 + .015 * osc(t, .8) + .05 * bump(t, 3.0, .09)), dx=x - foot[0], dy=650 - foot[1] - 12 * st)
        sh = P.ell(x, 650, 78 * k * 1.25, 11); im = P.draw(im, (x - 130, 630, x + 130, 668), lambda dd, q: dd.polygon(q(sh), fill=(10, 6, 16, 120)), 2, 2); im = put(im, body, A)
        return put(im, N.recolour(head, face), chain(A, mat(neck, side * 7 * ease(seg(t, t1, t1 + .3)) * (1 - fr) - 5 * fr + 1.5 * osc(t, 2.6) * talk, dy=-3 * talk - 5 * back(fr))))
    fr = seg(t, 2.9, 3.0); tc = (abs(osc(t, 3.2)) * .6 + .4) * (1.45 < t < 2.05); te = (abs(osc(t, 2.9)) * .6 + .4) * (2.2 < t < 2.85); b1 = max(bump(t, 1.2, .05), bump(t, 3.7, .05)); b2 = max(bump(t, 1.7, .05), bump(t, 3.95, .05)); lk = -.85 if t < .9 or t > 2.9 else 0
    def cf(q):
        px = lk or .8
        for x in (540, 571): q = eye(q, x, 154, 9.5 * (1 + .25 * fr), 9 * (1 + .4 * fr), px, .1, .42 - .1 * fr, b1, skin=(150, 178, 214), lw=1.8)
        return mouth(q, 556, 197, 13, 4 + 12 * tc + 5 * fr, lw=2, teeth=False)
    def ef(q):
        px = lk or -.8; q = P.skin(q, [P.ell(797, 324, 28, 9)], (112, 160, 222))
        for x in (779, 815): q = eye(q, x, 296, 10, 5 + 6 * fr, px, 0, .5 - .1 * fr, max(b2, .25 * (1 - fr)), skin=(112, 160, 222), lw=1.8)
        return mouth(q, 797, 326, 22 - 8 * fr, 2 + 16 * te + 9 * fr, sad=-1, lw=2.2, teeth=te > 0)
    im = who(im, cb, ch, (560, 672), (558, 225), .80, 1400, 905, .0, 1.05, 1, tc, cf); im = who(im, eb, eh, (806, 672), (800, 350), .80, 1560, 1105, .15, 1.3, -1, te, ef)
    k = ease(seg(t, 1.3, 2.4)); z = 1.02 + .34 * k + .10 * back(seg(t, 2.92, 3.2)); return N.cam(im, z, 640 + 250 * k - 40 * ease(seg(t, 2.95, 3.4)), 360 + 40 * k)
if __name__ == "__main__":
    if sys.argv[1] == "t":
        o = [cv2.resize(scene(x), (640, 360), interpolation=cv2.INTER_AREA) for x in np.linspace(.35, D - .1, 9)]; cv2.imwrite("/tmp/claude-0/be2/t_lib.jpg", np.vstack([np.hstack(o[j:j + 3]) for j in (0, 3, 6)]))
    else:
        p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{F.W}x{F.H}", "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "20", "-threads", "2", "-pix_fmt", "yuv420p", sys.argv[1]], stdin=subprocess.PIPE); v, g = F.look()
        for i in range(int(D * 30)): p.stdin.write(np.clip(scene(i / 30).astype(np.float32) * v + g[i // 2 % 5], 0, 255).astype(np.uint8).tobytes())
        p.stdin.close(); p.wait()
