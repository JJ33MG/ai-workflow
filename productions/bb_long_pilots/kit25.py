"""2.5D cinematic kit for the long-form proofs: Skia (skia-python) scenes with moving water, light, layers and jointed
cut-out figures. Everything is drawn by this code; no photos, no AI pictures. 1920x1080, one accent colour (AMBER)."""
import math, functools
import numpy as np, skia
W, H, FPS = 1920, 1080, 30
AMBER, CREAM, INK, NIGHT = 0xFFFFA22E, 0xFFF1E7D0, 0xFF05080C, 0xFF0A1622
INTER = "/usr/share/fonts/opentype/inter/Inter-{}.otf"; TYPE = "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf"
BEBAS = __import__("glob").glob("/usr/share/fonts/opentype/bebas-neue/*egular*.otf") or __import__("glob").glob("/usr/share/fonts/opentype/bebas-neue/*.otf")
SERIF = "/home/user/ai-workflow/productions/bb_pilots/fonts/Fraunces-600.ttf"
def cl(x, a=0., b=1.): return a if x < a else b if x > b else x
def ease(x): x = cl(x); return x * x * (3 - 2 * x)
def out(x): x = cl(x); return 1 - (1 - x) ** 3
def back(x, s=1.4): x = cl(x) - 1; return 1 + (s + 1) * x ** 3 + s * x * x
def seg(t, a, b): return cl((t - a) / (b - a))
def lerp(a, b, u): return a + (b - a) * u
def mixc(a, b, u):
    f = lambda s: round(lerp((a >> s) & 255, (b >> s) & 255, u)); return f(24) << 24 | f(16) << 16 | f(8) << 8 | f(0)
def al(c, a): return (c & 0xFFFFFF) | (int(cl(a) * 255) << 24)
def paint(c=0xFFFFFFFF, stroke=0, blur=0, blend=None, shader=None, cap=True):
    p = skia.Paint(AntiAlias=True, Color=c)
    if stroke: p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(stroke)
    if stroke and cap: p.setStrokeCap(skia.Paint.kRound_Cap); p.setStrokeJoin(skia.Paint.kRound_Join)
    if blur: p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    if blend: p.setBlendMode(blend)
    if shader: p.setShader(shader)
    return p
ADD, MUL, SCR = skia.BlendMode.kPlus, skia.BlendMode.kMultiply, skia.BlendMode.kScreen
def lin(p0, p1, cols, pos=None): return skia.GradientShader.MakeLinear([skia.Point(*p0), skia.Point(*p1)], cols, pos)
def rad(c, r, cols, pos=None): return skia.GradientShader.MakeRadial(skia.Point(*c), r, cols, pos)
def glow(c, xy, r, col=AMBER, a=.6): c.drawCircle(*xy, r, paint(shader=rad(xy, r, [al(col, a), al(col, a * .35), al(col, 0)], [0, .35, 1]), blend=SCR))
def poly(pts, close=True):
    p = skia.PathBuilder(); p.moveTo(*pts[0]); [p.lineTo(*q) for q in pts[1:]]; close and p.close(); return p.detach()
def smooth(pts, close=True):
    """Closed (or open) Catmull-Rom curve through the points."""
    n = len(pts); p = skia.PathBuilder(); p.moveTo(*pts[0]); g = (lambda i: pts[i % n]) if close else (lambda i: pts[cl(i, 0, n - 1)])
    for i in range(n if close else n - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        p.cubicTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, *c)
    close and p.close(); return p.detach()
def svg(s): return skia.ParsePath.FromSVGString(s) if hasattr(skia.ParsePath, "FromSVGString") else skia.Path()
def limb(a, b, wa, wb):
    """Tapered limb from a to b with round ends (radii wa, wb)."""
    ang = math.atan2(b[1] - a[1], b[0] - a[0]); nx, ny = -math.sin(ang), math.cos(ang)
    p = poly([(a[0] + nx * wa, a[1] + ny * wa), (b[0] + nx * wb, b[1] + ny * wb), (b[0] - nx * wb, b[1] - ny * wb), (a[0] - nx * wa, a[1] - ny * wa)])
    for q, r in ((a, wa), (b, wb)): p = skia.Op(p, skia.Path.Circle(*q, r), skia.kUnion_PathOp)
    return p
def union(*ps):
    r = ps[0]
    for q in ps[1:]: r = skia.Op(r, q, skia.kUnion_PathOp) or r
    return r
def ik(s, h, l1, l2, flip=1):
    """Elbow for a shoulder s and hand h with bone lengths l1, l2; the hand is pulled in when out of reach."""
    dx, dy = h[0] - s[0], h[1] - s[1]; d = math.hypot(dx, dy) or 1e-6; m = min(d, (l1 + l2) * .995); h = (s[0] + dx / d * m, s[1] + dy / d * m)
    a = math.acos(cl((l1 * l1 + m * m - l2 * l2) / (2 * l1 * m), -1, 1)) * flip; b = math.atan2(dy, dx) + a
    return (s[0] + math.cos(b) * l1, s[1] + math.sin(b) * l1), h
def arm(s, h, l1, l2, w=(26, 20, 15), flip=1, hand=17):
    e, h = ik(s, h, l1, l2, flip); return union(limb(s, e, w[0], w[1]), limb(e, h, w[1], w[2]), skia.Path.Circle(*h, hand)), e, h
def body(c, path, base=0xFF070C12, rim=None, dirv=(-1, -.6), wid=10, blur=5, a=.9):
    """Dark cut-out with a soft rim of light on the side the light comes from."""
    c.drawPath(path, paint(base))
    if not rim: return
    r = path.getBounds(); cx, cy = r.centerX(), r.centerY(); R = max(r.width(), r.height()) / 2; n = math.hypot(*dirv); dx, dy = dirv[0] / n, dirv[1] / n
    c.save(); c.clipPath(path, doAntiAlias=True); c.saveLayer(r, None); c.drawPath(path, paint(al(rim, a)))
    q = paint(0xFF000000, blur=blur); q.setBlendMode(skia.BlendMode.kDstOut); c.save(); c.translate(-dx * wid, -dy * wid); c.drawPath(path, q); c.restore(); c.restore(); c.restore()
@functools.lru_cache(None)
def font(p, s): return skia.Font(skia.Typeface.MakeFromFile(p), s)
def fnt(name, s):
    f = {"big": BEBAS[0], "serif": SERIF, "type": TYPE}.get(name) or INTER.format(name); f = font(f, s); f.setEdging(skia.Font.Edging.kAntiAlias); f.setSubpixel(True); return f
def tw(s, name, size, track=0): return fnt(name, size).measureText(s) + track * max(0, len(s) - 1)
def text(c, s, x, y, name="big", size=100, col=CREAM, anchor="l", track=0, a=1., p=None):
    f = fnt(name, size); w = tw(s, name, size, track); x -= {"l": 0, "m": w / 2, "r": w}[anchor]; p = p or paint(al(col, a))
    if not track: c.drawString(s, x, y, f, p); return w
    for ch in s: c.drawString(ch, x, y, f, p); x += f.measureText(ch) + track
    return w
def title(c, s, x, y, t, size=150, col=CREAM, anchor="l", hold=99, name="big", track=3):
    """Big title: letters settle one after the other over a soft dark ground."""
    w = tw(s, name, size, track); x0 = x - {"l": 0, "m": w / 2, "r": w}[anchor]; o = 1 - ease((t - hold) / .25)
    if t <= 0 or o <= 0: return
    c.drawRect(skia.Rect(x0 - 40, y - size * .95, x0 + w + 40, y + size * .22), paint(al(0xFF000000, .5 * ease(t / .3) * o), blur=50)); f = fnt(name, size)
    for i, ch in enumerate(s):
        k = out((t - i * .022) / .28); k > 0 and c.drawString(ch, x0, y + (1 - k) * 26, f, paint(al(col, k * o))); x0 += f.measureText(ch) + track
# ---------- noise and shaders
def _noise(n, octs, seed, fall=.55):
    rng = np.random.default_rng(seed); r = np.zeros((n, n)); amp = 1
    for o in octs:
        g = rng.random((o, o)); x = np.arange(n) * o / n; i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); j = (i + 1) % o
        a = g[i][:, i] * (1 - f) + g[i][:, j] * f; b = g[j][:, i] * (1 - f) + g[j][:, j] * f; r += amp * (a * (1 - f[:, None]) + b * f[:, None]); amp *= fall
    r -= r.min(); return r / r.max()
@functools.lru_cache(None)
def noise():
    a = np.stack([_noise(512, (4, 8, 16, 32, 64, 128), 3), _noise(512, (8, 16, 32, 64), 5), _noise(512, (4, 8, 16), 9), np.ones((512, 512))], 2)
    im = skia.Image.fromarray((a * 255).astype("u1").copy(), colorType=skia.kRGBA_8888_ColorType)
    return im.makeShader(skia.TileMode.kRepeat, skia.TileMode.kRepeat, skia.SamplingOptions(skia.FilterMode.kLinear))
SK = {}
def shade(key, src, scale=2, **u):
    """Runs an SkSL shader (with the noise as child) at 1/scale size and returns an image."""
    if key not in SK:
        e = skia.RuntimeEffect.MakeForShader("uniform shader N; uniform float t;" + src); e = e.effect if hasattr(e, "effect") else e; SK[key] = e
    b = skia.RuntimeShaderBuilder(SK[key]); b.setChild("N", noise())
    for k, v in u.items(): b.setUniform(k, [float(q) for q in v] if isinstance(v, (tuple, list)) else float(v))
    s = skia.Surface(W // scale, H // scale); s.getCanvas().scale(1 / scale, 1 / scale); s.getCanvas().drawPaint(skia.Paint(Shader=b.makeShader())); return s.makeImageSnapshot()
CUB = skia.SamplingOptions(skia.CubicResampler.Mitchell())
def full(c, im, p=None): c.drawImageRect(im, skia.Rect(0, 0, W, H), CUB, p)
SEA = """uniform float hz; uniform float lx; uniform float ly; uniform float3 sky0; uniform float3 sky1; uniform float3 lite; uniform float3 deep; uniform float chop; uniform float cam;
half4 main(float2 p){
  float2 L=float2(lx,ly); float d=length((p-L)*float2(.7,1.));
  if(p.y<hz){ float k=clamp(p.y/hz,0.,1.); float3 c=mix(sky0,sky1,k*k); float2 q=float2(p.x*.55+t*6.,p.y*1.9);
    float n=N.eval(q*.42).r*.65+N.eval(q*1.1+float2(t*3.,40.)).g*.35; float cl=smoothstep(.45,.8,n);
    c+=lite*(.75*exp(-d/150.)+.28*exp(-d/520.)); c=mix(c,c*.45+lite*.20*exp(-d/600.),cl*.75); return half4(half3(c),1.); }
  float y=(p.y-hz)+1.5; float z=230./(y+26.); float2 w=float2((p.x-960.)*z*.9+cam,z*330.);
  float a=N.eval(w*float2(.55,2.6)+float2(t*22.,t*34.)).r; float b=N.eval(w*float2(1.5,6.4)+float2(-t*46.,t*58.)).g; float e=N.eval(w*float2(4.4,15.)+float2(t*90.,-t*70.)).r;
  float h=(a-.5)*1.1+(b-.5)*.7+(e-.5)*.42; h*=chop; float f=clamp(y/(1080.-hz),0.,1.);
  float3 c=mix(sky1*.62,deep,smoothstep(0.,.55,f)); c*=1.+h*1.5;
  float gx=abs(p.x-lx)/(60.+y*.75); float g=exp(-gx*gx*1.1); float s=smoothstep(.10,.42,h+.22*(1.-f)); c+=lite*g*s*(1.15-.5*f);
  c+=lite*.10*smoothstep(.28,.6,h)*exp(-gx*.35); return half4(half3(c),1.); }"""
def sea(c, t, hz=470, light=(1250, 330), sky0=(.012, .03, .055), sky1=(.05, .11, .16), lite=(.75, .85, .95), deep=(.01, .035, .055), chop=1., cam=0., scale=2):
    full(c, shade("sea", SEA, scale, t=t, hz=hz, lx=light[0], ly=light[1], sky0=sky0, sky1=sky1, lite=lite, deep=deep, chop=chop, cam=cam))
UNDER = """uniform float lx; uniform float top; uniform float3 lite; uniform float3 deep;
half4 main(float2 p){ float2 q=float2(p.x-lx,p.y-top+260.); float an=q.x/q.y; float r=length(q);
  float s=N.eval(float2(an*230.+t*5.,t*11.)).r*.6+N.eval(float2(an*520.-t*9.,90.+t*8.)).g*.4; s=smoothstep(.42,.86,s);
  float f=exp(-r/620.); float side=exp(-abs(q.x)/760.); float3 c=deep*(1.-.55*p.y/1080.); c+=lite*(.62*f*side+.62*s*f*side);
  float y=p.y-top; float w=N.eval(float2(p.x*.5+t*30.,(p.y)*2.2-t*20.)).r*.6+N.eval(float2(p.x*1.4-t*50.,p.y*5.)).g*.4;
  float sf=exp(-max(y,0.)/60.); c+=lite*sf*side*(.35+1.1*smoothstep(.45,.75,w));
  return half4(half3(c),1.); }"""
def under(c, t, lx=1000, top=0, lite=(.55, .85, .95), deep=(.012, .06, .09)): full(c, shade("under", UNDER, 2, t=t, lx=lx, top=top, lite=lite, deep=deep))
FOG = """uniform float3 col; uniform float den; uniform float y0; uniform float y1; uniform float sp;
half4 main(float2 p){ float n=N.eval(p*float2(.32,.7)+float2(t*sp,t*4.)).r*.6+N.eval(p*float2(.7,1.5)+float2(-t*sp*.6,60.)).g*.4;
  float m=smoothstep(y0,(y0+y1)*.5,p.y)*(1.-smoothstep((y0+y1)*.5,y1,p.y)); float a=smoothstep(.35,.85,n)*den*m; return half4(half3(col*a),a); }"""
def fog(c, t, col=(.3, .42, .5), den=.6, y=(300, 800), sp=20): full(c, shade("fog", FOG, 4, t=t, col=col, den=den, y0=y[0], y1=y[1], sp=sp))
def dust(c, t, n=60, col=0xFFFFFFFF, a=.35, v=(6, -9), r=(1, 3.2), seed=1, box=(0, 0, W, H)):
    g = np.random.default_rng(seed).random((n, 5)); bw, bh = box[2] - box[0], box[3] - box[1]
    for x, y, s, q, w in g:
        X = box[0] + (x * bw + t * v[0] * (.4 + s) + 22 * math.sin(t * .7 + q * 9)) % bw; Y = box[1] + (y * bh + t * v[1] * (.4 + s)) % bh; c.drawCircle(X, Y, lerp(*r, s * s), paint(al(col, a * (.3 + .7 * q) * (.6 + .4 * math.sin(t * 2 + w * 20))), blur=.6 + 1.6 * s))
@functools.lru_cache(None)
def _vig():
    y, x = np.mgrid[0:270, 0:480]; r = np.sqrt(((x - 240) / 240) ** 2 + ((y - 135) / 135) ** 2); a = np.clip((r - .55) / .95, 0, 1) ** 1.5 * .72
    z = np.zeros((270, 480, 4), "u1"); z[..., 3] = (a * 255); return skia.Image.fromarray(z.copy(), colorType=skia.kRGBA_8888_ColorType)
@functools.lru_cache(None)
def _grain():
    g = np.random.default_rng(8).normal(0, 1, (6, 540, 960)); o = []
    for k in g: k = np.clip(128 + k * 6.5, 0, 255).astype("u1"); o.append(skia.Image.fromarray(np.dstack([k, k, k, np.full_like(k, 255)]).copy(), colorType=skia.kRGBA_8888_ColorType))
    return o
def finish(c, i): full(c, _vig()); p = paint(blend=skia.BlendMode.kOverlay); c.drawImageRect(_grain()[i // 2 % 6], skia.Rect(0, 0, W, H), skia.SamplingOptions(skia.FilterMode.kLinear), p)
def cam(c, x=960, y=540, z=1., rot=0.):
    """Camera: (x, y) comes to the middle of the screen at zoom z."""
    c.translate(W / 2, H / 2); c.rotate(rot); c.scale(z, z); c.translate(-x, -y)
def shake(t, a): return a * math.sin(t * 9.1) + a * .5 * math.sin(t * 17.3 + 1), a * math.sin(t * 11.7 + 2)
