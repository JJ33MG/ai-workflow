#!/usr/bin/env python3
"""Farnsworth House, a reconstruction from the HABS IL-1105 measured drawings (sheets 3-8), in Blender Cycles (bpy).
python farnsworth.py <data dir> <out dir> <scale%> <spp> <shot:t,t,.. | shot:a-b/k,n>     THREADS=4
Real: sizes of the house, ground (USGS lidar), trunk positions (HABS sheet 1), woods beyond (NAIP). Modelled: tree shapes, furniture, light, water surface."""
import bpy, sys, os, math, json, time, random
import numpy as np
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
D, OUT, SC, SPP, JOB = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
CFG = json.load(open(f'{HERE}/farnsworth_cam.json')); FPS = CFG['fps']; SHOT, FR = JOB.split(':'); SH = CFG['shots'][SHOT]; FT = .3048
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; rng = np.random.default_rng(5); random.seed(5)
# ---------------------------------------------------------------- materials
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); return m, N, L, o
def pr(name, col, rough=.5, metal=0., spec=.5):
    m, N, L, o = mat(name); b = N.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec; L.new(b.outputs[0], o.inputs[0]); return m, N, L, b
def noise(N, L, vec, scale, det=4, rough=.55):
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = rough; L.new(vec, n.inputs['Vector']); return n.outputs[0]
def ramp(N, L, fac, stops):
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for k, (p, c) in zip(e, stops): k.position = p; k.color = (*c, 1)
    L.new(fac, r.inputs[0]); return r.outputs[0]
def mapping(N, L, scale=(1, 1, 1), rot=(0, 0, 0)):
    g = N.new('ShaderNodeNewGeometry'); m = N.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = scale; m.inputs['Rotation'].default_value = rot; L.new(g.outputs['Position'], m.inputs[0]); return m.outputs[0]
M = {}
M['steel'], *_ = pr('steel', (.80, .795, .77), .38)
M['ceil'], *_ = pr('ceil', (.80, .79, .76), .8)
M['black'], *_ = pr('black', (.02, .02, .022), .45)
M['dark'], *_ = pr('dark', (.05, .05, .05), .9)
M['chrome'], *_ = pr('chrome', (.75, .75, .75), .18, 1.)
M['alu'], *_ = pr('alu', (.62, .62, .61), .32, 1.)
M['rug'], *_ = pr('rug', (.62, .58, .50), .95)
M['linen'], *_ = pr('linen', (.75, .72, .66), .9)
m, N, L, b = pr('gravel', (.30, .29, .27), .95); v = mapping(N, L); n = noise(N, L, v, 26, 3); L.new(ramp(N, L, n, [(.3, (.12, .12, .115)), (.7, (.42, .41, .385))]), b.inputs['Base Color']); M['gravel'] = m
def travertine(name, dx, dy, ox, oy, wet=0.):
    m, N, L, b = pr(name, (.6, .55, .47), .30 - .16 * wet); v = mapping(N, L, (.55, 3.2, 3)); n = noise(N, L, v, 1.6, 9, .68); c = ramp(N, L, n, [(.28, (.40, .345, .27)), (.5, (.62, .56, .465)), (.75, (.74, .69, .60))])
    v2 = mapping(N, L, (1, 5, 4)); p = noise(N, L, v2, 9, 4, .7); pit = ramp(N, L, p, [(.30, (.55, .5, .42)), (.38, (1, 1, 1))])
    g = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], sp.inputs[0]); fac = []
    def mth(op, a, bb=None):
        q = N.new('ShaderNodeMath'); q.operation = op
        for i, w in enumerate((a, bb)):
            if w is None: continue
            if isinstance(w, (int, float)): q.inputs[i].default_value = w
            else: L.new(w, q.inputs[i])
        return q.outputs[0]
    cell = []
    for s, d_, o_ in ((sp.outputs[0], dx, ox), (sp.outputs[1], dy, oy)):
        u = mth('DIVIDE', mth('SUBTRACT', s, o_), d_); cell.append(mth('FLOOR', u)); f = mth('FRACT', u); e = mth('MULTIPLY', mth('MINIMUM', f, mth('SUBTRACT', 1, f)), d_); fac.append(mth('LESS_THAN', e, .0028))
    j = mth('MAXIMUM', *fac); cx = N.new('ShaderNodeCombineXYZ'); L.new(cell[0], cx.inputs[0]); L.new(cell[1], cx.inputs[1]); wn = N.new('ShaderNodeTexWhiteNoise'); L.new(cx.outputs[0], wn.inputs['Vector']); var = mth('ADD', mth('MULTIPLY', wn.outputs['Value'], .22), .84)
    def mx(a, bb, f=1., mode='MULTIPLY'):
        q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = mode
        for i, w in ((0, f), (6, a), (7, bb)):
            if isinstance(w, tuple): q.inputs[i].default_value = w
            elif isinstance(w, (int, float)): q.inputs[i].default_value = w
            else: L.new(w, q.inputs[i])
        return q.outputs[2]
    c = mx(mx(c, pit), var); c = mx(c, (.13, .11, .09, 1), j, 'MIX'); L.new(c, b.inputs['Base Color'])
    if wet: L.new(ramp(N, L, noise(N, L, mapping(N, L), .8, 3), [(.4, (.10, .10, .10)), (.62, (.42, .42, .42))]), b.inputs['Roughness'])
    return m
def wood(name, dark, lite, sc_, rough=.42):
    m, N, L, b = pr(name, lite, rough); n = noise(N, L, mapping(N, L, sc_), 2.2, 7, .62); L.new(ramp(N, L, n, [(.3, dark), (.7, lite)]), b.inputs['Base Color']); return m
M['prima'] = wood('prima', (.40, .245, .125), (.60, .405, .225), (3.2, 3.2, .35)); M['teak'] = wood('teak', (.13, .062, .028), (.24, .125, .06), (3.6, 3.6, .35))
m, N, L, b = pr('curtain', (.78, .74, .66), .9); t = N.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (.80, .74, .62, 1); q = N.new('ShaderNodeMixShader'); q.inputs[0].default_value = .45; L.new(b.outputs[0], q.inputs[1]); L.new(t.outputs[0], q.inputs[2]); L.new(q.outputs[0], N['Material Output'].inputs[0]); M['curtain'] = m
m, N, L, o = mat('glass'); t = N.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.93, .95, .94, 1); g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = 0; g.inputs[0].default_value = (1, 1, 1, 1); f = N.new('ShaderNodeFresnel'); f.inputs[0].default_value = 1.52
lp = N.new('ShaderNodeLightPath'); mm = N.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; sb = N.new('ShaderNodeMath'); sb.operation = 'SUBTRACT'; sb.inputs[0].default_value = 1; L.new(lp.outputs['Is Diffuse Ray'], sb.inputs[1]); dbl = N.new('ShaderNodeMath'); dbl.operation = 'MULTIPLY'; dbl.inputs[1].default_value = 1.7; dbl.use_clamp = True; L.new(f.outputs[0], dbl.inputs[0]); L.new(dbl.outputs[0], mm.inputs[0]); L.new(sb.outputs[0], mm.inputs[1]); q = N.new('ShaderNodeMixShader'); L.new(mm.outputs[0], q.inputs[0]); L.new(t.outputs[0], q.inputs[1]); L.new(g.outputs[0], q.inputs[2]); L.new(q.outputs[0], o.inputs[0]); M['glass'] = m
# ---------------------------------------------------------------- mesh helpers (feet in, metres out)
class B:
    def __init__(s): s.v = {}; s.f = {}
    def box(s, x0, y0, z0, x1, y1, z1, m, R=None):
        V, F = s.v.setdefault(m, []), s.f.setdefault(m, []); k = len(V); P = [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
        if R: P = [tuple(R @ Vector(p)) for p in P]
        V += [(p[0] * FT, p[1] * FT, p[2] * FT) for p in P]; F += [tuple(k + i for i in q) for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]
    def quad(s, P, m): V, F = s.v.setdefault(m, []), s.f.setdefault(m, []); k = len(V); V += [(p[0] * FT, p[1] * FT, p[2] * FT) for p in P]; F.append(tuple(range(k, k + len(P))))
    def cyl(s, x, y, z0, z1, r, m, n=24):
        for i in range(n): a, b_ = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; s.quad([(x + r * math.cos(a), y + r * math.sin(a), z0), (x + r * math.cos(b_), y + r * math.sin(b_), z0), (x + r * math.cos(b_), y + r * math.sin(b_), z1), (x + r * math.cos(a), y + r * math.sin(a), z1)], m)
    def done(s, bevel=()):
        for m in s.v:
            me = bpy.data.meshes.new(m); me.from_pydata(s.v[m], [], s.f[m]); o = bpy.data.objects.new(m, me); sc.collection.objects.link(o); me.materials.append(M[m])
            if m in bevel: q = o.modifiers.new('b', 'BEVEL'); q.width = .004; q.segments = 1; q.limit_method = 'ANGLE'
h = B(); Fl, Ce, Co = 2 + 4 / 12, 11.75, 13.5; LX, LY = 77.344, 28.667; T1x, T1y = -21.92, -23.354; T1X = T1x + 55.25; T1Y = -.708; COL = (5.656, 27.656, 49.693, 71.714)
def wf(x, y, z0, z1, d=8 / 12, w=8 / 12, tf=.036, tw=.024):            # 8 in wide-flange column, web along y
    h.box(x - w / 2, y, z0, x + w / 2, y + tf, z1, 'steel'); h.box(x - w / 2, y + d - tf, z0, x + w / 2, y + d, z1, 'steel'); h.box(x - tw / 2, y + tf, z0, x + tw / 2, y + d - tf, z1, 'steel')
def ring(x0, y0, x1, y1, z0, z1, m, t=.30):                            # girder round a deck: channel with its lips
    for a in ((x0, y0, x1, y0 + .04), (x0, y1 - .04, x1, y1), (x0, y0, x0 + .04, y1), (x1 - .04, y0, x1, y1)): h.box(a[0], a[1], z0, a[2], a[3], z1, m)
    h.box(x0, y0, z0, x1, y0 + t, z0 + .05, m); h.box(x0, y1 - t, z0, x1, y1, z0 + .05, m); h.box(x0, y0, z0, x0 + t, y1, z0 + .05, m); h.box(x1 - t, y0, z0, x1, y1, z0 + .05, m)
ring(0, 0, LX, LY, Fl - 1.27, Fl + .0, 'steel'); h.box(.25, .25, Fl - 1.0, LX - .25, LY - .25, Fl - .9, 'dark')
M['trav_u'] = travertine('trav_u', 2.75 * FT, 2.0 * FT, .33 * FT, .33 * FT); M['trav_l'] = travertine('trav_l', 2.75 * FT, 2.0 * FT, (T1x + .15) * FT, (T1y + .33) * FT, 1.)
h.box(.045, .045, Fl - .1, LX - .045, LY - .045, Fl + .004, 'trav_u')
ring(T1x, T1y, T1X, T1Y, -1.27, 0, 'steel'); h.box(T1x + .25, T1y + .25, -1.0, T1X - .25, T1Y - .25, -.9, 'dark'); h.box(T1x + .045, T1y + .045, -.1, T1X - .045, T1Y - .045, .004, 'trav_l')
ring(0, 0, LX, LY, Ce, Co - .42, 'steel'); h.box(-.14, -.14, Co - .42, LX + .14, LY + .14, Co, 'steel'); h.box(.05, .05, Ce + .04, LX - .05, LY - .05, Ce + .10, 'ceil'); h.box(.2, .2, Co, LX - .2, LY - .2, Co + .02, 'gravel')
for x in COL: wf(x, -8 / 12, -7, Ce + 1.05); wf(x, LY, -7, Ce + 1.05)
for x in (T1x + 5.625, 5.73, 27.73): wf(x, T1y - 8 / 12, -7, -.17)
wf(T1x + 5.625, T1Y, -7, -.17)
h.cyl(52.4, 17.2, -6, Fl - 1, 1.2, 'black')                            # utility shaft
h.box(45.7, 12.5, Co, 58.6, 20.5, Co + .95, 'steel'); h.box(50.6, 14, Co + .95, 53.2, 17, Co + 1.35, 'alu')
# stairs: travertine treads on steel bars
sx0, sx1 = 10.78, 22.8
for k in range(5): z = Fl - .389 * (k + 1); y = -.30 - 1.37 * k; h.box(sx0, y - 1.32, z - .22, sx1, y, z, 'trav_l')
for k in range(4): z = -.433 * (k + 1); y = T1y - .02 - 1.17 * k; h.box(sx0, y - 1.22, z - .22, sx1, y, z, 'trav_l')
def bar(x, y0, z0, y1, z1, t=.42):
    for dx in (0,): h.quad([(x, y0, z0), (x, y1, z1), (x, y1, z1 - t), (x, y0, z0 - t)], 'steel'); h.quad([(x + .06, y0, z0), (x + .06, y1, z1), (x + .06, y1, z1 - t), (x + .06, y0, z0 - t)], 'steel'); h.quad([(x, y0, z0), (x + .06, y0, z0), (x + .06, y1, z1), (x, y1, z1)], 'steel'); h.quad([(x, y0, z0 - t), (x + .06, y0, z0 - t), (x + .06, y1, z1 - t), (x, y1, z1 - t)], 'steel')
for x in (sx0 + 2.2, sx1 - 2.2): bar(x, 0, Fl - .65, -7.0, .02); bar(x, T1y, -.66, T1y - 4.65, -2.0)
# glazing: steel bars and plate glass
GX = 22.042; bw = .105; bd = .25; zb, zt = Fl + .004, Ce
def pane(p, a, b_, axis, z0=zb, z1=zt, fr='steel', w=bw):
    """frame and glass between a and b on a wall at p (axis x: wall runs along x)"""
    s = 1 if p < 14 or (axis == 'y' and p > 50) else -1; q0, q1 = p - bd / 2, p + bd / 2
    for u0, u1, w0, w1 in ((a, b_, z0, z0 + w), (a, b_, z1 - w, z1), (a, a + w, z0, z1), (b_ - w, b_, z0, z1)): h.box(*((u0, q0, w0, u1, q1, w1) if axis == 'x' else (q0, u0, w0, q1, u1, w1)), fr)
    h.quad([(a, p, z0), (b_, p, z0), (b_, p, z1), (a, p, z1)] if axis == 'x' else [(p, a, z0), (p, b_, z0), (p, b_, z1), (p, a, z1)], 'glass')
xs = [GX, COL[1], (COL[1] + COL[2]) / 2, COL[2], (COL[2] + COL[3]) / 2, COL[3], LX - .14]
for a, b_ in zip(xs[:-1], xs[1:]): pane(.14, a, b_, 'x'); pane(LY - .14, a, b_, 'x')
for a, b_ in ((.14, 10.35), (17.3, LY - .14)): pane(GX, a, b_, 'y')
for a, b_ in ((10.35, 13.82), (13.82, 17.3)): pane(GX, a, b_, 'y', fr='alu', w=.13)
h.box(GX - .35, 13.98, Fl + 3.1, GX - .28, 14.05, Fl + 3.75, 'alu'); EX = LX - .14
pane(EX, .14, 9.62, 'y'); pane(EX, 19.05, LY - .14, 'y'); pane(EX, 9.62, 19.05, 'y', zb + 2.5, zt); pane(EX, 9.62, 14.33, 'y', zb, zb + 2.5); pane(EX, 14.33, 19.05, 'y', zb, zb + 2.5)
# core (sheet 6), wardrobe (sheet 7)
cx0, cx1, cy0, cy1 = 40.16, 64.79, 12.0, 24.52; top = Fl + 8
for x in (cx0, cx1 - .27): h.box(x, cy0, Fl, x + .27, cy1, top, 'prima')
pw = (cx1 - cx0 - .54) / 8
for k in range(8): h.box(cx0 + .27 + k * pw + .012, cy0 + 1.12, Fl + 2.71, cx0 + .27 + (k + 1) * pw - .012, cy0 + 1.2, top - .3, 'prima')
h.box(cx0 + .27, cy0 + 1.2, top - .3, cx1 - .27, cy1 - 1.4, top, 'prima'); h.box(cx0 + .27, cy0 + 1.2, Fl + 2.66, cx1 - .27, cy0 + 3.0, Fl + 2.71, 'trav_u'); h.box(cx0 + .27, cy0 + 2.95, Fl, cx1 - .27, cy0 + 3.05, Fl + 2.71, 'trav_u')
h.box(49.6, cy0 + 2.9, Fl, 55.3, cy0 + 2.96, Fl + 2.3, 'alu'); h.box(49.5, cy0 + 1.0, Fl, 55.4, cy0 + 2.9, Fl + .28, 'trav_u')
h.box(cx0 + .27, cy1 - 3.2, Fl, cx1 - .27, cy1 - 3.1, top, 'prima'); h.box(cx0 + 4.4, cy1 - 3.1, Fl, cx1 - 4.3, cy1 - .9, Fl + 2.95, 'steel'); h.box(cx0 + 4.4, cy1 - 3.1, Fl + 2.95, cx1 - 4.3, cy1 - .85, Fl + 3.05, 'alu'); h.box(cx0 + .27, cy1 - 3.1, Fl + 5.3, cx1 - .27, cy1 - 1.4, top - .3, 'prima'); h.box(cx0 + .27, cy1 - 3.1, Fl, cx0 + 4.4, cy1 - 1.4, top, 'prima'); h.box(cx1 - 4.3, cy1 - 3.1, Fl, cx1 - .27, cy1 - .9, top, 'prima')
h.box(46.0, 14.4, top, 58.96, 22.4, Ce, 'prima'); h.box(43.0, 16.6, top, 46.0, 20.0, top + .53, 'prima'); h.box(58.96, 16.6, top, 62.0, 20.0, top + .53, 'prima')
for k in range(3): h.box(67.9, 2.4 + 4 * k + .01, Fl + .12, 70.1, 6.4 + 4 * k - .01, Fl + 6, 'teak')
# furniture: simple pieces where the HABS photos of 2009 show them
def at(x, y, a=0): return Matrix.Translation((x, y, Fl)) @ Matrix.Rotation(math.radians(a), 4, 'Z')
def chair(x, y, a, lounge=False):
    R = at(x, y, a); w, s, b_ = (1.25, 1.35, 2.7) if lounge else (.85, 1.45, 2.6); h.box(-w, -.9, s - .28, w, .9, s, 'black', R); T = R @ Matrix.Translation((0, .9, s - .2)) @ Matrix.Rotation(math.radians(-14), 4, 'X'); h.box(-w, 0, 0, w, .2, b_ - s + .5, 'black', T)
    for q in (-w, w - .06): h.box(q, -.9, 0, q + .06, -.84, s - .28, 'chrome', R); h.box(q, -.9, 0, q + .06, .9, .06, 'chrome', R)
def table(x, y, a, l, w, z, m, leg='chrome'):
    R = at(x, y, a); h.box(-l / 2, -w / 2, z - .12, l / 2, w / 2, z, m, R)
    for u in (-l / 2 + .2, l / 2 - .3):
        for v in (-w / 2 + .15, w / 2 - .25): h.box(u, v, 0, u + .1, v + .1, z - .12, leg, R)
h.box(36, 2.2, Fl, 58, 10.6, Fl + .05, 'rug'); R = at(47.5, 9.2); h.box(-3.2, -1.6, .95, 3.2, 1.6, 1.35, 'black', R); h.box(-3.0, -1.5, .75, 3.0, 1.5, .95, 'teak', R)
for u in (-2.7, 2.6):
    for v in (-1.3, 1.2): h.box(u, v, 0, u + .1, v + .1, .75, 'chrome', R)
T = R @ Matrix.Translation((2.7, 0, 1.62)); h.box(-.32, -1.5, -.25, .32, 1.5, .3, 'black', T)
chair(40, 6.8, 80, True); chair(40, 3.6, 100, True); chair(55, 4.0, 180 + 25, True); table(47.5, 4.2, 0, 3.4, 3.4, 1.45, 'glass'); table(28.5, 23.4, 0, 8, 3.6, 2.4, 'black')
for k in range(4): chair(25.4 + 2.05 * k, 26.2, 0); chair(25.4 + 2.05 * k, 20.6, 180)
table(28.5, 5.6, 0, 6.5, 2.8, 2.35, 'teak'); chair(28.5, 3.2, 180); R = at(70.6, 20.5); h.box(-2.2, -3.2, .3, 4.2, 3.2, 1.0, 'black', R); h.box(-2.2, -3.2, 1.0, 4.2, 3.2, 1.75, 'linen', R)
h.done(bevel=('steel', 'prima', 'teak', 'trav_l'))
def curtain(pts, fold=.42, amp=.17):
    V, F = [], []; L_ = 0; prev = None
    for (xa, ya), (xb, yb) in zip(pts[:-1], pts[1:]):
        l = math.hypot(xb - xa, yb - ya); n = int(l / .07); tx, ty = (xb - xa) / l, (yb - ya) / l
        for i in range(n + 1):
            u = l * i / n; a = amp * math.sin(2 * math.pi * (L_ + u) / fold) + .04 * math.sin(3.1 * (L_ + u)); V += [((xa + tx * u - ty * a) * FT, (ya + ty * u + tx * a) * FT, z * FT) for z in (Fl + .06, Ce - .02)]
            if i: k = len(V); F.append((k - 4, k - 2, k - 1, k - 3))
        L_ += l
    me = bpy.data.meshes.new('cu'); me.from_pydata(V, [], F); me.shade_smooth(); o = bpy.data.objects.new('cu', me); sc.collection.objects.link(o); me.materials.append(M['curtain'])
curtain([(GX + .6, 3.6), (GX + .6, .7), (26.6, .7)]); curtain([(GX + .6, 23.4), (GX + .6, LY - .7), (25.2, LY - .7)]); curtain([(EX - .5, 4.4), (EX - .5, .7), (74.2, .7)]); curtain([(EX - .5, 24.5), (EX - .5, LY - .7), (73, LY - .7)]); curtain([(48.4, LY - .7), (51.2, LY - .7)])
# ---------------------------------------------------------------- ground
S = np.load(f'{D}/fw_site.npz'); X, Y, Z = S['X'], S['Y'], S['z']
def gz(x, y): i = np.clip(np.searchsorted(X, x) - 1, 0, len(X) - 2); j = np.clip(np.searchsorted(Y, y) - 1, 0, len(Y) - 2); u = np.clip((x - X[i]) / (X[i + 1] - X[i]), 0, 1); v = np.clip((y - Y[j]) / (Y[j + 1] - Y[j]), 0, 1); return (Z[j, i] * (1 - u) + Z[j, i + 1] * u) * (1 - v) + (Z[j + 1, i] * (1 - u) + Z[j + 1, i + 1] * u) * v
xx, yy = np.meshgrid(X, Y); co = np.stack([xx, yy, Z], -1).reshape(-1, 3); i = np.arange(len(co)).reshape(Z.shape); me = bpy.data.meshes.new('g'); me.from_pydata(co.tolist(), [], np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4).tolist()); me.shade_smooth(); go = bpy.data.objects.new('g', me); sc.collection.objects.link(go)
m, N, L, b = pr('lawn', (.05, .06, .025), .95, spec=.15); v = mapping(N, L); a = noise(N, L, v, .55, 6, .6); c = ramp(N, L, a, [(.32, (.05, .066, .024)), (.55, (.09, .105, .038)), (.75, (.14, .12, .055))]); d = noise(N, L, v, 14, 5, .7); q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = 'MULTIPLY'; q.inputs[0].default_value = 1; L.new(c, q.inputs[6]); L.new(ramp(N, L, d, [(.3, (.45, .45, .45)), (.7, (1.35, 1.3, 1.2))]), q.inputs[7]); L.new(q.outputs[2], b.inputs['Base Color']); bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .8; bu.inputs['Distance'].default_value = .05; L.new(d, bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal']); me.materials.append(m)
def inst(me, pos, rot, scl):
    for p, r, s_ in zip(pos, rot, scl): o = bpy.data.objects.new('i', me); o.location = p; o.rotation_euler = (0, 0, r); o.scale = (s_, s_, s_); sc.collection.objects.link(o)
if SH.get('grass'):
    def leafm(name, col):
        m, N, L, b = pr(name, col, .7, spec=.25); oi = N.new('ShaderNodeObjectInfo'); g = N.new('ShaderNodeNewGeometry'); r = N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = .55; r.inputs['To Max'].default_value = 1.45; L.new(g.outputs['Random Per Island'], r.inputs[0]); q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = 'MULTIPLY'; q.inputs[0].default_value = 1; q.inputs[6].default_value = (*col, 1); L.new(r.outputs[0], q.inputs[7]); L.new(q.outputs[2], b.inputs['Base Color']); return m
    gm, lm = leafm('blade', (.13, .165, .05)), leafm('leaf', (.22, .105, .035)); P = 1.5; vs = []
    for k in range(4):
        n = 5200; x, y = rng.uniform(-P / 2, P / 2, (2, n)); a = rng.uniform(0, 2 * np.pi, n); hh = rng.gamma(6, .0085, n) + .012; w = rng.uniform(.0016, .003, n); lean = rng.normal(0, .5, (2, n)) * hh; V = np.stack([np.c_[x - np.cos(a) * w, y - np.sin(a) * w, np.zeros(n)], np.c_[x + np.cos(a) * w, y + np.sin(a) * w, np.zeros(n)], np.c_[x + lean[0], y + lean[1], hh]], 1).reshape(-1, 3); F = np.arange(3 * n).reshape(-1, 3)
        nl = 46; x, y = rng.uniform(-P / 2, P / 2, (2, nl)); a = rng.uniform(0, 6.28, nl); s_ = rng.uniform(.02, .042, nl); t = rng.normal(0, .25, (2, nl)); z0 = rng.uniform(.012, .045, nl); C = [(1, 0), (.35, .55), (-.7, .35), (-.8, -.3), (.3, -.55)]; W = np.stack([np.c_[x + s_ * (u * np.cos(a) - w_ * np.sin(a)), y + s_ * (u * np.sin(a) + w_ * np.cos(a)), z0 + s_ * (u * t[0] + w_ * t[1])] for u, w_ in C], 1).reshape(-1, 3)
        me = bpy.data.meshes.new('gr'); me.from_pydata(np.r_[V, W].tolist(), [], F.tolist() + (np.arange(5 * nl).reshape(-1, 5) + 3 * n).tolist()); me.materials.append(gm); me.materials.append(lm); mi = np.zeros(n + nl, 'i4'); mi[n:] = 1; me.polygons.foreach_set('material_index', mi); vs.append(me)
    x0, y0, x1, y1 = SH['grass']; gx, gy = np.meshgrid(np.arange(x0, x1, 1.32), np.arange(y0, y1, 1.32)); gx = gx.ravel() + rng.uniform(-.1, .1, gx.size); gy = gy.ravel() + rng.uniform(-.1, .1, gy.size)
    for k in range(4): q = np.arange(len(gx)) % 4 == k; inst(vs[k], np.c_[gx[q], gy[q], gz(gx[q], gy[q]) - .004], rng.uniform(0, 6.28, q.sum()), np.full(q.sum(), 1.))
# ---------------------------------------------------------------- trees (shape modelled, places surveyed or read from the aerial photo)
def tree(seed, H=17., lev=6, big=False):
    r = random.Random(seed); V, F, LV = [], [], []
    def tube(p, q, a, b_, n):
        d = (q - p).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); k = len(V)
        for c, rr in ((p, a), (q, b_)): V.extend(tuple(c + (u * math.cos(2 * math.pi * i / n) + w * math.sin(2 * math.pi * i / n)) * rr) for i in range(n))
        F.extend((k + i, k + (i + 1) % n, k + n + (i + 1) % n, k + n + i) for i in range(n))
    def grow(p, d, l, rad, lv):
        seg = 4 if lv > 2 else 3 if lv > 0 else 2; n = 8 if lv >= lev - 1 else 5 if lv > 2 else 3; q = p
        for i in range(seg):
            d = (d + Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1) + (.35 if lv < lev else 0))) * (.05 if lv == lev else .13)).normalized(); e = q + d * (l / seg); r1 = rad * (1 - .32 * (i + 1) / seg); tube(q, e, rad * (1 - .32 * i / seg), r1, n)
            if lv < lev and lv > 0 and i < seg - 1 and r.random() < .75: s_ = side(d, r.uniform(35, 65)); grow(e, s_, l * r.uniform(.45, .68), r1 * .5, lv - 1)
            if lv <= 1: LV.append(e)
            q = e
        if lv > 0:
            for _ in range(2 if lv < lev else r.choice((3, 4, 4))): grow(q, side(d, r.uniform(16, 38) if lv < lev else r.uniform(18, 50)), l * r.uniform(.62, .84), rad * .68 * r.uniform(.72, .95), lv - 1)
    def side(d, a):
        u = d.orthogonal().normalized(); u.rotate(Matrix.Rotation(r.uniform(0, 6.283), 3, d)); return (d * math.cos(math.radians(a)) + u * math.sin(math.radians(a))).normalized()
    grow(Vector((0, 0, -.4)), Vector((r.gauss(0, .04), r.gauss(0, .04), 1)).normalized(), H * (.19 if big else .27), H * (.036 if big else .0175), lev); me = bpy.data.meshes.new('t'); nb = len(F); g = np.random.default_rng(seed)
    if CFG['leaves'] > 0:
        LP = np.array(LV); n = int(len(LP) * CFG['leaves']); LP = LP[g.integers(0, len(LP), n)] + g.normal(0, .16, (n, 3)); s_ = g.uniform(.022, .05, n); A = g.normal(size=(n, 3)); A /= np.linalg.norm(A, axis=1)[:, None]; C = np.cross(A, g.normal(size=(n, 3))); C /= np.linalg.norm(C, axis=1)[:, None]; W = np.stack([LP + A * s_[:, None], LP + C * s_[:, None] * .6, LP - A * s_[:, None], LP - C * s_[:, None] * .6], 1).reshape(-1, 3); k = len(V); V += W.tolist(); F += (np.arange(4 * n).reshape(-1, 4) + k).tolist()
    me.from_pydata(V, [], F); me.materials.append(M['bark']); me.materials.append(M['foli']); mi = np.zeros(len(F), 'i4'); mi[nb:] = 1; me.polygons.foreach_set('material_index', mi); return me
m, N, L, b = pr('bark', (.07, .055, .045), .95, spec=.2); n = noise(N, L, mapping(N, L, (9, 9, 1.6)), 2, 5); L.new(ramp(N, L, n, [(.3, (.028, .022, .018)), (.7, (.115, .095, .078))]), b.inputs['Base Color']); M['bark'] = m
m, N, L, o = mat('foli'); d = N.new('ShaderNodeBsdfDiffuse'); t = N.new('ShaderNodeBsdfTranslucent'); q = N.new('ShaderNodeMixShader'); q.inputs[0].default_value = .4; g = N.new('ShaderNodeNewGeometry'); c = ramp(N, L, g.outputs['Random Per Island'], [(0, (.10, .055, .012)), (.5, (.20, .095, .018)), (1, (.26, .15, .03))]); [L.new(c, z_.inputs[0]) for z_ in (d, t)]; L.new(d.outputs[0], q.inputs[1]); L.new(t.outputs[0], q.inputs[2]); L.new(q.outputs[0], o.inputs[0]); M['foli'] = m
TR = [tree(11 + k, 17, 6) for k in range(6)]; BIG = tree(77, 17, 6, True); tx, ty = S['tx'], S['ty']; hx, hy = LX * FT, LY * FT
k = ~((tx > -9) & (tx < hx + 1.5) & (ty > -9) & (ty < hy + 1.5)) & (np.abs(tx) < 260) & (np.abs(ty) < 160); tx, ty = tx[k], ty[k]
from PIL import Image
from scipy.ndimage import gaussian_filter
import prep_farnsworth as pf
im = np.asarray(Image.open(f'{D}/fw_near.png').convert('RGB'), 'f4'); can = gaussian_filter((im.mean(2) < 105).astype('f4') * (im[:, :, 1] > im[:, :, 0] * 1.02), 10) > .5
fx, fy = rng.uniform(-260, 260, 9000), rng.uniform(-300, 230, 9000); E, Nn = pf.utm(fx, fy); c_, r_ = (E - 371788) / .25, (4610700 - Nn) / .25; ok = (c_ > 0) & (c_ < 2399) & (r_ > 0) & (r_ < 2399); ok[ok] &= can[r_[ok].astype(int), c_[ok].astype(int)]; ok &= (np.hypot(fx - 11, fy - 4) > 46) & (gz(fx, fy) > -2.6); fx, fy = fx[ok], fy[ok]; keep = []
for i in range(len(fx)):
    if all((fx[i] - fx[j])**2 + (fy[i] - fy[j])**2 > 20 for j in keep) and ((fx[i] - tx)**2 + (fy[i] - ty)**2).min() > 16: keep.append(i)
AX, AY = np.r_[tx, fx[keep]], np.r_[ty, fy[keep]]
cl = CFG.get('clear', []); q = np.ones(len(AX), bool)
for x_, y_, r_ in cl + SH.get('clear', []): q &= np.hypot(AX - x_, AY - y_) > r_
AX, AY = AX[q], AY[q]; print('trees', len(AX), 'faces', [len(t.polygons) for t in TR])
s_ = rng.uniform(.75, 1.3, len(AX)) * CFG['tree']; w = rng.integers(0, 6, len(AX))
for k in range(6): q = w == k; inst(TR[k], np.c_[AX[q], AY[q], gz(AX[q], AY[q])], rng.uniform(0, 6.28, q.sum()), s_[q])
mx, my = 15.9, -5.9                                                    # the old black maple south of the house (HABS photos 13, 14, 17)
inst(BIG, [(mx, my, float(gz(np.array(mx), np.array(my))))], [CFG.get('maple_rot', 1.)], [1.])
# ---------------------------------------------------------------- water
me = bpy.data.meshes.new('w'); R_ = 700; me.from_pydata([(-R_, -R_, 0), (R_, -R_, 0), (R_, R_, 0), (-R_, R_, 0)], [], [(0, 1, 2, 3)]); wo = bpy.data.objects.new('w', me); sc.collection.objects.link(wo)
m, N, L, o = mat('water'); d = N.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*CFG['mud'], 1); gl = N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .03; f = N.new('ShaderNodeFresnel'); f.inputs[0].default_value = 1.34; q = N.new('ShaderNodeMixShader'); tc = N.new('ShaderNodeNewGeometry'); hsum = None; WT = []
def wave(scale, stretch, amp, sp):
    global hsum
    n = N.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 3; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; mp.inputs['Rotation'].default_value = (0, 0, .3); L.new(tc.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); WT.append((n, mp, sp)); k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = amp; L.new(n.outputs[0], k.inputs[0])
    if hsum is None: hsum = k.outputs[0]
    else: a = N.new('ShaderNodeMath'); L.new(hsum, a.inputs[0]); L.new(k.outputs[0], a.inputs[1]); hsum = a.outputs[0]
W_ = CFG['waves']; wave(.35, (1, 1.8, 1), .05 * W_, .25); wave(1.7, (1, 2.2, 1), .012 * W_, .6); wave(6., (1, 1.6, 1), .0022 * W_, 1.3)
bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 1; bu.inputs['Distance'].default_value = 1; L.new(hsum, bu.inputs['Height'])
for z_ in (d, gl, f): L.new(bu.outputs[0], z_.inputs['Normal'])
L.new(f.outputs[0], q.inputs[0]); L.new(d.outputs[0], q.inputs[1]); L.new(gl.outputs[0], q.inputs[2]); L.new(q.outputs[0], o.inputs[0]); me.materials.append(m)
# ---------------------------------------------------------------- light: dusk sky, warm rooms
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; bg = N['Background']; tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sp.inputs[0])
SK = CFG['sky']; up = ramp(N, L, sp.outputs[2], [(p, c) for p, c in SK['up']]); wa = ramp(N, L, sp.outputs[2], [(p, c) for p, c in SK['west']]); dv = N.new('ShaderNodeVectorMath'); dv.operation = 'DOT_PRODUCT'; a = math.radians(SK['az'] - 9.5 + 9.5); dv.inputs[1].default_value = (math.sin(a), math.cos(a), 0); L.new(tc.outputs['Generated'], dv.inputs[0]); r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs['From Min'].default_value = -.35; r.inputs['From Max'].default_value = .95; L.new(dv.outputs['Value'], r.inputs[0]); q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; L.new(r.outputs[0], q.inputs[0]); L.new(up, q.inputs[6]); L.new(wa, q.inputs[7])
mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.1, 2.6, 9); L.new(tc.outputs['Generated'], mp.inputs[0]); n = noise(N, L, mp.outputs[0], 1.5, 8, .6); cr = ramp(N, L, n, [(.46, (0, 0, 0)), (.72, (1, 1, 1))]); q2 = N.new('ShaderNodeMix'); q2.data_type = 'RGBA'; k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = SK['cloud']; L.new(cr, k.inputs[0]); L.new(k.outputs[0], q2.inputs[0]); L.new(q.outputs[2], q2.inputs[6]); cc = N.new('ShaderNodeMix'); cc.data_type = 'RGBA'; L.new(r.outputs[0], cc.inputs[0]); cc.inputs[6].default_value = (*SK['cloud_cool'], 1); cc.inputs[7].default_value = (*SK['cloud_warm'], 1); L.new(cc.outputs[2], q2.inputs[7]); L.new(q2.outputs[2], bg.inputs[0]); lp = N.new('ShaderNodeLightPath'); k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY_ADD'; k.inputs[1].default_value = SK['e'] * SK['fill']; k.inputs[2].default_value = SK['e']; L.new(lp.outputs['Is Diffuse Ray'], k.inputs[0]); L.new(k.outputs[0], bg.inputs[1])
def area(x, y, z, sx, sy, e, col, down=False):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = sx * FT; l.size_y = sy * FT; l.energy = e; l.color = col; o = bpy.data.objects.new('a', l); o.location = (x * FT, y * FT, z * FT); o.rotation_euler = (0 if down else math.pi, 0, 0); sc.collection.objects.link(o); o.visible_camera = False; o.visible_glossy = False; return l
Wm = CFG['warm']; e = CFG['room']
area(52.4, 14.0, top + .8, 22, 1.2, e * 1.3, Wm); area(52.4, 23.0, top + .8, 22, 1.2, e * .8, Wm); area(31, 14, Ce - .12, 13, 22, e * .9, Wm, True); area(52, 6, Ce - .12, 24, 8, e * .9, Wm, True); area(71, 15, Ce - .12, 8, 22, e * .55, Wm, True); area(11, 14, Ce - .12, 14, 20, e * .32, Wm, True)
s = bpy.data.lights.new('s', 'SUN'); s.energy = CFG['key'][0]; s.color = CFG['key'][1]; s.angle = math.radians(12); so = bpy.data.objects.new('s', s); a, el = map(math.radians, CFG['key'][2]); so.rotation_euler = Vector((math.sin(a) * math.cos(el), math.cos(a) * math.cos(el), math.sin(el))).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(so); so.visible_glossy = False
# ---------------------------------------------------------------- camera and motion (feet)
from scipy.interpolate import PchipInterpolator, CubicSpline
K = SH['cam']; T = [k[0] for k in K]; fn = lambda i: CubicSpline(T, [k[i] for k in K], bc_type='natural') if len(K) > 2 else (lambda t, a=np.array(K[0][i], float), b_=np.array(K[-1][i], float): a + (b_ - a) * (t - T[0]) / (T[-1] - T[0]))
P, Q, FV = fn(1), fn(2), fn(3); WK = SH['water']; WL = PchipInterpolator([k[0] for k in WK], [k[1] for k in WK])
cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); sc.collection.objects.link(co); sc.camera = co; cd.sensor_fit = 'VERTICAL'; cd.clip_start = .05; cd.clip_end = 2000
def pose(t, fr):
    p, q = Vector(P(t)) * FT, Vector(Q(t)) * FT; co.location = p; co.rotation_euler = (q - p).to_track_quat('-Z', 'Y').to_euler(); cd.angle_y = math.radians(float(FV(t))); co.keyframe_insert('location', frame=fr); co.keyframe_insert('rotation_euler', frame=fr)
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_adaptive_sampling = False; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; cy.denoising_prefilter = 'FAST'; cy.denoising_quality = os.environ.get('DQ', 'BALANCED')
cy.max_bounces = 6; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.transmission_bounces = 2; cy.transparent_max_bounces = 10; cy.caustics_reflective = False; cy.caustics_refractive = False; cy.sample_clamp_indirect = 3; cy.sample_clamp_direct = 12; cy.use_light_tree = True; sc.render.use_persistent_data = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('THREADS', 4))
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, SC; sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 98; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = CFG['look']; sc.view_settings.exposure = CFG['exp'] + SH.get('exp', 0)
if '/' in FR: r, k = FR.split('/'); a, b_ = map(int, r.split('-')); k, n = map(int, k.split(',')); jobs = [i for i in range(a, b_) if i % n == k]
else: jobs = [round(float(t) * FPS) for t in FR.split(',')]
os.makedirs(OUT, exist_ok=True)
for i in jobs:
    o = f'{OUT}/f{i:04d}.jpg'
    if '/' in FR and os.path.exists(o): continue
    t = i / FPS; co.animation_data_clear(); [pose(t + e / FPS, 10 + e) for e in (-1, 0, 1)]; sc.render.use_motion_blur = '/' in FR; sc.render.motion_blur_shutter = .5; wo.location.z = float(WL(t)) * FT
    for n, mp, sp_ in WT: n.inputs['W'].default_value = t * sp_; mp.inputs['Location'].default_value = (t * sp_ * .12, t * sp_ * .3, 0)
    sc.frame_set(10); sc.render.filepath = o + '.tmp.jpg'; s = time.time(); bpy.ops.render.render(write_still=True); os.replace(o + '.tmp.jpg', o); print('FRAME', i, round(time.time() - s, 1), flush=True)
