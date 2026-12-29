"""Small tileable materials for house3d (no downloads): each returns an sRGB uint8 picture and its size in feet."""
import numpy as np, cv2

N = 1024
def rng(s): return np.random.default_rng(s)
def noise(seed, beta=1.8, sx=1.0, sy=1.0, n=N):
    """tileable cloud noise, mean 0, std 1; sx, sy > 1 stretches it along x or y"""
    f = rng(seed).standard_normal((n, n)); F = np.fft.fft2(f)
    ky = np.fft.fftfreq(n)[:, None] * n * sy; kx = np.fft.fftfreq(n)[None] * n * sx
    k = np.sqrt(kx**2 + ky**2); k[0, 0] = 1; F = F / k**(beta / 1.0); F[0, 0] = 0
    o = np.real(np.fft.ifft2(F)); return ((o - o.mean()) / o.std()).astype(np.float32)
def rgb(c, m): return np.clip(np.array(c, np.float32)[None, None] * m[..., None], 0, 255).astype(np.uint8)

def boards(c, count, gap=.045, dark=.62, bevel=.05, seed=1, horizontal=True, tone=.02, grain=.02, bead=False, ends=0):
    """count boards per tile; painted joints with a soft lit and shaded lip"""
    y = (np.arange(N) + .5) / N * count; i = np.floor(y).astype(int); f = y - i
    m = np.ones(N, np.float32)
    m -= (1 - dark) * np.exp(-(np.minimum(f, 1 - f) / gap)**2)
    m += .035 * np.exp(-((f - gap * 2.6) / bevel)**2) - .03 * np.exp(-((1 - f - gap * 2.6) / bevel)**2)
    if bead: m -= .16 * np.exp(-((f - .5) / .03)**2)
    t = rng(seed).normal(0, tone, count + 1)[i] if tone else 0
    M = np.repeat((m + t)[:, None], N, 1)
    M = M * (1 + grain * noise(seed + 5, 1.1, 1, 14)) if grain else M
    if ends:
        r = rng(seed + 9)
        for b in range(count):
            for x in r.choice(ends * 2, ends, replace=False) / (ends * 2) + r.uniform(0, .3 / ends):
                x0 = int((x % 1) * N); a, z = int(b / count * N) + 2, int((b + 1) / count * N) - 2
                M[a:z, max(x0 - 1, 0):x0 + 1] *= .62
    return rgb(c, M if horizontal else M.T)

def brick(c, mortar, seed=3, rows=12, cols=4, painted=False, basket=False):
    r = rng(seed); out = np.zeros((N, N, 3), np.float32); out[:] = mortar
    h = N // rows; w = N / cols; g = 5
    for j in range(rows + 1):
        for i in range(-1, cols + 1):
            x0 = (i + (.5 if j % 2 else 0)) * w; a, b = int(x0 + g), int(x0 + w - g)
            col = np.array(c, float) * (1 + r.normal(0, .025 if painted else .11)) + (0 if painted else r.normal(0, 6, 3) * [1, .6, .5])
            for s in (-N, 0, N):
                aa, bb = max(a + s, 0), min(b + s, N)
                if bb > aa: out[j * h + g // 2 + 1:(j + 1) * h - g // 2 - 1, aa:bb] = col
    out = cv2.GaussianBlur(out, (0, 0), 1.6)
    return np.clip(out * (1 + (.02 if painted else .07) * noise(seed, .9))[..., None], 0, 255).astype(np.uint8)

def basket(c, mortar, seed=4, n=8):
    r = rng(seed); out = np.zeros((N, N, 3), np.float32); out[:] = mortar; s = N // n; g = 3
    for j in range(n):
        for i in range(n):
            for k in (0, 1):
                col = np.array(c, float) * (1 + r.normal(0, .1)) + r.normal(0, 5, 3)
                a = [j * s + g, (j + 1) * s - g, i * s + k * s // 2 + g, i * s + (k + 1) * s // 2 - g]
                if (i + j) % 2: a = [j * s + k * s // 2 + g, j * s + (k + 1) * s // 2 - g, i * s + g, (i + 1) * s - g]
                out[a[0]:a[1], a[2]:a[3]] = col
    return np.clip(cv2.GaussianBlur(out, (0, 0), 1.2) * (1 + .06 * noise(seed, .9))[..., None], 0, 255).astype(np.uint8)

def vcrimp(c, ribs=4, seed=6):
    x = (np.arange(N) + .5) / N * ribs; f = x - np.floor(x); m = np.ones(N, np.float32)
    for d in (.42, .58): m += .13 * np.exp(-((f - d + .018) / .016)**2) - .3 * np.exp(-((f - d - .018) / .02)**2)
    M = np.repeat(m[None], N, 0) * (1 + .035 * noise(seed, 1.5, 1, .25))
    return rgb(c, M)

def plain(c, seed=7, a=.03, beta=1.2): return rgb(c, 1 + a * noise(seed, beta))
def wood(c, seed=8, a=.13): return rgb(c, 1 + a * noise(seed, 1.25, 1, 11) * .8 + .03 * noise(seed + 1, .7, 1, 30))
def velvet(c, seed=9): return rgb(c, 1 + .07 * noise(seed, 1.5) + .05 * noise(seed + 1, .5))

def library(m):
    """name -> (picture, feet per tile across, feet per tile up)"""
    g = lambda k, d: m.get(k, d)
    return dict(
        wall=(boards(g('wall', [236, 232, 222]), 16, gap=.07, dark=.86, bevel=.06, tone=.006, grain=.004), 4, 16 * .135),
        ceil=(boards(g('ceiling', [206, 205, 198]), 16, gap=.08, dark=.8, bevel=.06, tone=.008, grain=.004), 4, 16 * .135),
        floor=(boards(g('floor', [112, 86, 66]), 12, gap=.035, dark=.6, tone=.045, grain=.05, ends=2, seed=21), 9, 12 * .27),
        siding=(boards(g('siding', [240, 239, 234]), 8, gap=.05, dark=.6, bevel=.09, tone=.008, grain=.008, seed=31), 9, 8 * .46),
        trim=(plain(g('trim', [238, 236, 230]), a=.008), 4, 4), cap=(plain(g('cap', [244, 241, 234]), a=.006), 4, 4),
        casing=(wood(g('casing', [84, 58, 41])), 2, 2), extcasing=(wood(g('extcasing', [66, 58, 50]), a=.05), 3, 3), door=(wood(g('door', [92, 64, 45]), 18), 3, 3),
        roof=(vcrimp(g('roof', [186, 190, 194])), 8, 8), brick=(brick(g('brick', [128, 70, 54]), [150, 140, 128]), 2.7, 2.7),
        whitebrick=(brick([232, 229, 221], [206, 202, 193], painted=True, seed=13), 2.7, 2.7), concrete=(plain([176, 172, 164], a=.05), 4, 4),
        wood=(wood([112, 72, 46], 41), 2.4, 2.4), darkwood=(wood([62, 40, 28], 43), 2, 2), oak=(wood([158, 118, 78], 45), 3, 3), velvet=(velvet([112, 104, 84]), 2, 2),
        enamel=(plain([232, 230, 222], a=.01), 4, 4), iron=(plain([38, 38, 40], a=.05), 2, 2), linen=(plain([186, 182, 172], 51, .02, .6), 2, 2), mirror=(plain([196, 202, 204], a=.02), 3, 3),
        shade=(plain([240, 238, 230], a=.01), 3, 3), screen=(plain([52, 55, 54], a=.02), 2, 2), deck=(boards([150, 144, 134], 10, gap=.05, dark=.45, tone=.04, grain=.05, ends=1, seed=61), 8, 4.5),
        cabinet=(boards([236, 233, 224], 12, gap=.07, dark=.72, tone=.006, grain=.004, horizontal=False), 3, 3), glass=(plain([150, 168, 178], a=.02), 3, 3), brass=(plain([176, 146, 92], a=.05), 1, 1))
