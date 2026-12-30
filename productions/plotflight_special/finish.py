#!/usr/bin/env python3
"""Titles, captions, measuring lines, sound and encode. python finish.py crater|farnsworth <base dir> <out.mp4> [t,t,.. -> stills only, in <base>/chk_<kind>]
<base> holds data/, vo/, frames_c/ (30 fps) or frames_f/ (24 fps). Every position on screen comes from the same camera as the picture."""
import sys, os, json, subprocess, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.interpolate import CubicSpline, PchipInterpolator
HERE = os.path.dirname(os.path.abspath(__file__)); KIND, BASE, OUT = sys.argv[1:4]; STILL = sys.argv[4] if len(sys.argv) > 4 else None; W, H = 1080, 1920
sys.path.insert(0, os.path.join(HERE, '..', 'plotflight_youtube')); from branding import GOLD, NIGHT, SAND, sans; from short import balanced
WG = {'Medium': 500, 'SemiBold': 600, 'Bold': 700, 'ExtraBold': 800, 'Black': 850}; F = lambda s, w='ExtraBold': sans(s, WG[w]); AMB, WH = GOLD, SAND    # the look of plotflight_youtube/short.py
VO = json.load(open(f'{BASE}/vo/{KIND}.json')); FPS, DIR = (30, 'frames_c') if KIND == 'crater' else (24, 'frames_f'); TOT = VO['total'] + (.25 if KIND == 'crater' else .55); N = int(TOT * FPS)
Q = {'crater': 'Who?', 'farnsworth': 'Why?'}[KIND]; NOTE = 'A real place. Not for sale.'
CAP = [(0 if i == 0 else l['start'] - .08, VO['lines'][i + 1]['start'] - .08, l['text'].replace('nineteen ninety-six', '1996').replace('two thousand eight', '2008')) for i, l in enumerate(VO['lines'][:-1])]
ez = lambda u: float(np.clip(u, 0, 1)**2 * (3 - 2 * np.clip(u, 0, 1)))
def fade(t, a, b, i=.25, o=.25): return ez((t - a) / i) * ez((b - t) / o)
class L:                                                                # one layer with soft shadow
    def __init__(s): s.im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def put(s, img, al=1., sh=14, k=.75):
        if al <= 0: return img
        a = s.im.getchannel('A'); q = a.resize((W // 4, H // 4)).filter(ImageFilter.GaussianBlur(sh / 4)).resize((W, H)); q2 = a.filter(ImageFilter.GaussianBlur(3)); x = np.asarray(img, 'f4'); m = np.clip(np.asarray(q, 'f4') / 255 * 1.6 * k + np.asarray(q2, 'f4') / 255 * .5, 0, .85)[..., None] * al; x = x * (1 - m); A = np.asarray(a, 'f4')[..., None] / 255 * al; return Image.fromarray(np.clip(x * (1 - A) + np.asarray(s.im.convert('RGB'), 'f4') * A, 0, 255).astype('u1'))
def center(d, y, parts, f, x=W / 2):
    w = sum(d.textlength(p, font=f) for p, _ in parts); x -= w / 2
    for p, c in parts: d.text((x, y), p, font=f, fill=c, anchor='ls'); x += d.textlength(p, font=f)
CARDS = {}
def card(x, first):
    if x not in CARDS:
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); f = sans(104 if first else 84, 800); step = 116 if first else 98; ls = [(l, SAND) for l in balanced(d, x, f)] + ([(Q, GOLD)] if first else []); y = 1215 + (-60 if first else 85 if KIND == 'crater' else 0)
        wash = Image.new('L', (W, H), 0); ImageDraw.Draw(wash).rectangle((40, y - 20, W - 40, y + step * len(ls) + 90), fill=150); im.paste(Image.new('RGBA', (W, H), (*NIGHT, 255)), (0, 0), wash.filter(ImageFilter.GaussianBlur(60))); d = ImageDraw.Draw(im)
        for i, (l, c) in enumerate(ls): d.text(((W - d.textlength(l, font=f)) / 2, y + i * step), l, font=f, fill=c)
        if first: n = sans(34, 600); d.text(((W - d.textlength(NOTE, font=n)) / 2, y + step * len(ls) + 24), NOTE, font=n, fill=SAND)
        CARDS[x] = im
    return CARDS[x]
def caption(img, t):
    for i, (a, b, x) in enumerate(CAP):
        if a <= t < b: img = img.convert('RGBA'); img.alpha_composite(card(x, i == 0)); return img.convert('RGB')
    return img
def tag(img, txt, al, y=250):
    if al <= 0: return img
    l = L(); f = F(31, 'SemiBold'); w = l.d.textlength(txt, font=f); l.d.text((W / 2 - w / 2, y), txt, font=f, fill=(255, 255, 255, 235), anchor='ls'); return l.put(img, al * .92, 10, .7)
def end(img, t, a, credit):
    u = ez((t - a) / .4)
    if u <= 0: return img
    img = Image.fromarray((np.asarray(img, 'f4') * (1 - .38 * u)).astype('u1')); l = L(); center(l.d, 960 + (1 - u) * 20, [('plotflight', WH), ('.com', AMB)], F(120, 'Black')); center(l.d, 1035 + (1 - u) * 20, [('Real land, seen from above', WH)], F(44, 'SemiBold'))
    for i, c in enumerate(credit): center(l.d, 1330 + 38 * i, [(c, (232, 232, 232))], F(26, 'Medium'))
    return l.put(img, u)
if KIND == 'crater':
    sys.argv = ['terrain.py', f'{BASE}/data', f'{BASE}/tmp_none', '10', '1', '0-0/0,1']; sys.path.insert(0, HERE); import terrain as T
    def pj(p, t):
        c = T.cam(t); d = np.asarray(p, float) - c[:3]; z = d @ c[9:12]
        if z < 5: return None
        k = H / 2 / (c[12] * z); return (W / 2 + d @ c[3:6] * k, H / 2 - d @ c[6:9] * k)
    def rim(az):
        a = np.radians(az); r = np.arange(420, 760, 2.); z = [T.gz((np.sin(a) * q, np.cos(a) * q)) for q in r]; i = int(np.argmax(z)); return np.array([np.sin(a) * r[i], np.cos(a) * r[i], z[i]])
    def ok(a):                                                          # a true rim-to-rim diameter that stays in the picture
        p, q = rim(a + 180), rim(a); n = 0
        for t in (2.8, 3.4, 4.0, 4.5): u, v = pj(p, t), pj(q, t); n += not (u and v and 70 < u[0] < 1010 and 70 < v[0] < 1010 and u[1] < 1290)
        return n * 1000 - math.hypot(*np.subtract(pj(p, 3.4) or (0, 0), pj(q, 3.4) or (0, 0))) + (1e5 if abs(np.linalg.norm(p - q) - 1207) > 45 else 0)
    AZ = min(range(270, 366, 1), key=ok); print('off-screen score', ok(AZ)); R1, R2 = rim(AZ + 180), rim(AZ); print('measured rim to rim', AZ, round(float(np.linalg.norm(R1 - R2))), 'm =', round(float(np.linalg.norm(R1 - R2)) / 1609.34, 3), 'mile')
    def draw(img, t):
        al = fade(t, 2.7, 4.65)
        if al > 0:
            u = ez((t - 2.7) / .7); a, b = pj(R1, t), pj(R1 + (R2 - R1) * u, t); l = L()
            if a and b:
                l.d.line([a, b], fill=AMB, width=7)
                for p in (a, b): l.d.ellipse([p[0] - 12, p[1] - 12, p[0] + 12, p[1] + 12], fill=AMB)
                if u > .5: m = pj((R1 + R2) / 2, t); l.d.text((m[0] - 50, m[1]), '¾ mile', font=F(110, 'Black'), fill=WH, anchor='rm')
                img = l.put(img, al)
        al = fade(t, 6.75, 10.5)
        if al > 0:
            q = pj((0, 0, T.rise(t) + 169.3), t); l = L()
            if q: x, y = q; y = max(y - 40, 330); l.d.line([(x, y + 6), (x, q[1] - 10)], fill=AMB, width=4); center(l.d, y - 54, [('555 ft', WH)], F(84, 'Black'), min(max(x, 260), W - 260)); center(l.d, y - 12, [('Washington Monument, to scale', WH)], F(34, 'SemiBold'), min(max(x, 290), W - 290)); img = l.put(img, al)
        if 11.42 < t < 13.2:                                            # the impact, as an illustration
            u = (t - 11.42) / .43; x = np.asarray(img, 'f4'); c = T.cam(11.6); q = H / 2 / c[12]; S, E = c[:3] + 1500 * (c[9:12] + c[3:6] * 400 / q + c[6:9] * 900 / q), np.array([0., 0, 0]); hit = pj(E, max(t, 11.85)) or (W / 2, H / 2)
            if u < 1.02:
                g = Image.new('L', (W, H)); d = ImageDraw.Draw(g); p1 = E + (S - E) * (1 - min(u, 1)**1.2)
                for k in range(26, 0, -1):
                    q0, q1 = pj(p1 + (S - E) * .022 * k, t), pj(p1 + (S - E) * .022 * (k - 1), t)
                    if q0 and q1: d.line([q0, q1], fill=int(255 * (1 - k / 27)**1.6), width=int(4 + 13 * (1 - k / 27)))
                q0 = pj(p1, t)
                if q0: d.ellipse([q0[0] - 11, q0[1] - 11, q0[0] + 11, q0[1] + 11], fill=255)
                g0 = np.asarray(g.filter(ImageFilter.GaussianBlur(2)), 'f4')[..., None] / 255; g1 = np.asarray(g.resize((W // 4, H // 4)).filter(ImageFilter.GaussianBlur(9)).resize((W, H)), 'f4')[..., None] / 255; x = x + g0 * [255, 240, 205] + g1 * [330, 170, 70]
            if t >= 11.85:
                k = math.exp(-(t - 11.85) / .24); yy, xx = np.mgrid[0:H, 0:W]; r = np.hypot(xx - hit[0], yy - hit[1])[..., None]; x = x + k * np.exp(-(r / (300 + 1100 * (t - 11.85)))**1.5) * [250, 205, 150] + k * np.array([62, 40, 22])
                s = 16 * math.exp(-(t - 11.85) / .3); dx, dy = int(s * math.sin(t * 91)), int(s * math.sin(t * 77 + 1)); m = 24; x = np.asarray(Image.fromarray(np.clip(x, 0, 255).astype('u1')).crop((m + dx, m + dy, W - m + dx, H - m + dy)).resize((W, H), Image.BICUBIC), 'f4') if s > .6 else x
            img = Image.fromarray(np.clip(x, 0, 255).astype('u1'))
        img = tag(img, 'Meteor Crater, Arizona  ·  3D from public elevation data', fade(t, -1, 2.45)); img = tag(img, 'Impact: illustration', fade(t, 11.3, 13.6)); return end(caption(img, t), t, 22.2, ['Data: USGS 3D Elevation Program, USDA/USGS aerial imagery', 'Monument, light and impact are computer-made'])
else:
    C = json.load(open(f'{HERE}/farnsworth_cam.json')); FL = 2 + 4 / 12; ED = [(58 / 24, 'A'), (157 / 24, 'B'), (231 / 24, 'C'), (333 / 24, 'D'), (410 / 24, 'E')]
    def shot(t): return next((s for e, s in ED if t < e - 1e-6), None)
    def fn(s, i): K = C['shots'][s]['cam']; q = [k[0] for k in K]; return lambda t: CubicSpline(q, [k[i] for k in K], bc_type='natural')(t) if len(K) > 2 else np.array(K[0][i], float) + (np.array(K[1][i], float) - np.array(K[0][i], float)) * (t - q[0]) / (q[1] - q[0])
    def lvl(s, t): K = C['shots'][s]['water']; return float(PchipInterpolator([k[0] for k in K], [k[1] for k in K])(t))
    def pj(p, s, t): a, q = fn(s, 1)(t), fn(s, 2)(t); f = q - a; f = f / np.linalg.norm(f); r = np.cross(f, [0, 0, 1]); r /= np.linalg.norm(r); u = np.cross(r, f); d = np.asarray(p, float) - a; k = H / 2 / math.tan(math.radians(float(fn(s, 3)(t))) / 2) / (d @ f); return (W / 2 + d @ r * k, H / 2 - d @ u * k)
    HE, HN = 372088.5, 4610392.; sys.path.insert(0, HERE); import cam_land
    def year(img, y, sub, al):
        if al <= 0: return img
        l = L(); center(l.d, 415, [(y, WH)], F(170, 'Black')); center(l.d, 478, [(sub, AMB)], F(46, 'Bold')); return l.put(img, al, 16, .6)
    def draw(img, t):
        s = shot(t)
        if s == 'D':
            ft = round(lvl(s, t) - FL)
            if ft >= 3: l = L(); p = pj((38.67, 0, lvl(s, t)), s, t); l.d.line([(p[0] + 14, p[1]), (p[0] + 270, p[1])], fill=AMB, width=7); l.d.text((p[0] + 34, p[1] - 22), f'{ft} ft', font=F(96, 'Black'), fill=WH, anchor='ls'); img = l.put(img, fade(t, 10.0, 13.9, .3, .1), 10, .7)
        img = year(img, '1954', 'three years after it was built', fade(t, 6.75, 9.6)); img = year(img, '1996', 'about 5 feet of water inside', fade(t, 9.85, 13.85)); img = year(img, '2008', 'more than a foot inside', fade(t, 14.0, 16.95))
        img = tag(img, 'Farnsworth House, Illinois  ·  computer reconstruction', fade(t, -1, 2.35)); img = tag(img, 'Rebuilt in 3D from the 2009 survey drawings', fade(t, 2.7, 6.4))
        if t > 17.1:
            p = cam_land.pj((HE, HN, 0), t, 17.1, TOT); al = fade(t, 17.3, 21.2)
            if al > 0: l = L(); r = 74 - 22 * ez((t - 17.3) / 2); l.d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], outline=AMB, width=6); center(l.d, p[1] - r - 22, [('the house', WH)], F(44, 'Bold'), p[0]); img = l.put(img, al, 10)
            al = fade(t, 19.25, 21.25)
            if al > 0: l = L(); center(l.d, 330, [('High-risk flood zone', WH)], F(80, 'Black')); center(l.d, 388, [("FEMA flood map, zone AE", AMB)], F(42, 'Bold')); img = l.put(img, al)
        return end(caption(img, t), t, 21.05, ['Drawings and history: Historic American Buildings Survey', 'Land: USGS elevation, USDA/USGS aerial imagery, FEMA flood map', 'Water, light, trees and furniture are computer-made'])
def frame(i): return draw(Image.open(f'{BASE}/{DIR}/f{i:04d}.jpg').convert('RGB').resize((W, H), Image.LANCZOS) if KIND == 'crater' else sharp(i), i / FPS)
LIFT = [(58, .75), (157, .85), (231, .75), (333, .6), (410, .8), (9999, .35)]      # per shot (last frame, strength)
def sharp(i):
    m = Image.open(f'{BASE}/{DIR}/f{i:04d}.jpg').convert('RGB')
    g = next((g for e, g in LIFT if i < e), 1); m = m.point([round(255 * (g * (v / 255)**.62 + (1 - g) * v / 255)) for v in range(256)] * 3)    # shadows up, highlights kept: readable on a phone in daylight
    if m.size == (W, H): return m
    m = m.resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 60, 0)); return Image.fromarray(np.clip(np.asarray(m, 'f4') + np.random.default_rng(i).normal(0, 1.7, (H, W, 1)), 0, 255).astype('u1'))
if STILL:
    os.makedirs(f'{BASE}/chk_{KIND}', exist_ok=True)
    for t in STILL.split(','): i = round(float(t) * FPS); frame(i).save(f'{BASE}/chk_{KIND}/f{i:04d}.jpg', quality=95)
else:
    wav = f'{BASE}/mix_{KIND}.wav'; subprocess.run([sys.executable, f'{HERE}/sound.py', KIND, f'{BASE}/vo/{KIND}.wav', str(N / FPS), wav], check=True)
    p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-maxrate', '11M', '-bufsize', '18M', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
    for i in range(N): p.stdin.write(frame(i).tobytes())
    p.stdin.close(); p.wait(); subprocess.run([sys.executable, f'{HERE}/../master.py', OUT], check=True); print('DONE', N, N / FPS)
