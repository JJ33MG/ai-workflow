#!/usr/bin/env python3
"""Meteor Crater in Blender Cycles (bpy). python crater.py <data dir> <out dir> <scale%> <spp> <t0,t1,... | a-b/k,n>
Real: terrain (USGS 1 m lidar, 10 m DEM beyond), ground photo (NAIP). Modelled: light, haze, fine ground grain, the obelisk (scale only)."""
import bpy, sys, os, math, time, json
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
HERE = os.path.dirname(os.path.abspath(__file__)); D, OUT, SC, SPP, FR = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
FPS = 30; CFG = json.load(open(os.path.join(HERE, 'crater_cam.json')))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def nodes(m): m.use_nodes = True; return m.node_tree.nodes, m.node_tree.links
# ---- terrain
q = np.load(f'{D}/crater.npz'); X, Y, z = q['X'], q['Y'], q['z']; ny, nx = z.shape
xx, yy = np.meshgrid(X, Y); co = np.stack([xx, yy, z], -1).reshape(-1, 3).astype('f4')
i = np.arange(ny * nx, dtype='i4').reshape(ny, nx); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
me = bpy.data.meshes.new('t'); me.vertices.add(len(co)); me.vertices.foreach_set('co', co.ravel())
me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype='i4'))
me.update(calc_edges=True); me.shade_smooth(); ob = bpy.data.objects.new('t', me); sc.collection.objects.link(ob); del co, f, i, xx, yy
def haze(N, L, col, out, k, hz):
    """aerial perspective without volume noise: the surface fades to the horizon colour with distance"""
    cam = N.new('ShaderNodeCameraData'); m = N.new('ShaderNodeMath'); m.operation = 'MULTIPLY'; m.inputs[1].default_value = -1 / k; e = N.new('ShaderNodeMath'); e.operation = 'EXPONENT'
    s = N.new('ShaderNodeMath'); s.operation = 'SUBTRACT'; s.inputs[0].default_value = 1; em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (*hz, 1); mix = N.new('ShaderNodeMixShader')
    lp = N.new('ShaderNodeLightPath'); mm = N.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'
    L.new(cam.outputs['View Distance'], m.inputs[0]); L.new(m.outputs[0], e.inputs[0]); L.new(e.outputs[0], s.inputs[1]); L.new(s.outputs[0], mm.inputs[0]); L.new(lp.outputs['Is Camera Ray'], mm.inputs[1])
    L.new(mm.outputs[0], mix.inputs[0]); L.new(col, mix.inputs[1]); L.new(em.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], out.inputs[0])
HZ = CFG['haze']; HK = CFG['haze_km'] * 1000
m = bpy.data.materials.new('ground'); N, L = nodes(m); N.clear(); out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfDiffuse'); bs.inputs[1].default_value = .6
geo = N.new('ShaderNodeNewGeometry'); 
def tex(path, cx, cy, size):
    v = N.new('ShaderNodeMapping'); v.vector_type = 'POINT'; v.inputs['Scale'].default_value = (1 / size, 1 / size, 1); v.inputs['Location'].default_value = (.5 - cx / size, .5 - cy / size, 0)
    t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); t.extension = 'EXTEND'; t.interpolation = 'Cubic'; L.new(geo.outputs['Position'], v.inputs[0]); L.new(v.outputs[0], t.inputs[0]); return t
a = tex(f'{D}/mc_tex.jpg', 497900 - 497939, 3876100 - 3876109, 4000)
b = tex(f'{D}/mc_ftex.jpg', 497900 - 497939, 3876100 - 3876109, 24000)
d = N.new('ShaderNodeVectorMath'); d.operation = 'LENGTH'; L.new(geo.outputs['Position'], d.inputs[0])
def ramp(lo, hi):
    r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs['From Min'].default_value = lo; r.inputs['From Max'].default_value = hi; L.new(d.outputs['Value'], r.inputs[0]); return r
def mix(fac, c0, c1, mode='MIX'):
    x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode
    for s, v in ((0, fac), (6, c0), (7, c1)):
        if isinstance(v, (int, float)): x.inputs[s].default_value = v
        elif isinstance(v, tuple): x.inputs[s].default_value = v
        else: L.new(v, x.inputs[s])
    return x.outputs[2]
c = mix(ramp(1500, 1950).outputs[0], a.outputs[0], b.outputs[0]); c = mix(ramp(9000, 11900).outputs[0], c, (.21, .15, .105, 1))
hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = CFG['sat']; hs.inputs['Value'].default_value = CFG['val']; L.new(c, hs.inputs['Color']); c = hs.outputs[0]
c = mix(1., c, (*CFG['tint'], 1), 'MULTIPLY')
def noise(scale, det):
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = .65; L.new(geo.outputs['Position'], n.inputs['Vector']); return n.outputs[0]
n1 = noise(.35, 6); r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7; r.inputs['To Min'].default_value = .72; r.inputs['To Max'].default_value = 1.28; L.new(n1, r.inputs[0])
c = mix(1., c, r.outputs[0], 'MULTIPLY'); bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = .9; L.new(n1, bu.inputs['Height'])
L.new(bu.outputs[0], bs.inputs['Normal']); L.new(c, bs.inputs[0]); haze(N, L, bs.outputs[0], out, HK, HZ); me.materials.append(m)
# ---- the obelisk: Washington Monument, 55 ft 1 1/2 in at the base, 34 ft 5 1/2 in at 500 ft, 555 ft 5 1/8 in to the tip
FT = .3048; h1, H, b0, b1 = 500 * FT, 555.427 * FT, 55.125 * FT / 2, 34.458 * FT / 2
V = [(sx * r, sy * r, h) for r, h in ((b0, -30), (b0, 0), (b1, h1)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(0, 0, H)]
F = [(k + j, k + (j + 1) % 4, k + 4 + (j + 1) % 4, k + 4 + j) for k in (0, 4) for j in range(4)] + [(8 + j, 8 + (j + 1) % 4, 12) for j in range(4)]
mm = bpy.data.meshes.new('o'); mm.from_pydata(V, [], F); mo = bpy.data.objects.new('o', mm); sc.collection.objects.link(mo); mo.rotation_euler[2] = math.radians(20)
k = bpy.data.materials.new('marble'); N, L = nodes(k); N.clear(); o2 = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); bs.inputs['Roughness'].default_value = .55
tc = N.new('ShaderNodeTexCoord'); br = N.new('ShaderNodeTexBrick'); mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.radians(90), 0, 0); L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], br.inputs['Vector'])
br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = 2.4; br.inputs['Row Height'].default_value = .61; br.inputs['Mortar Size'].default_value = .02
br.inputs['Color1'].default_value = (.80, .76, .69, 1); br.inputs['Color2'].default_value = (.70, .665, .60, 1); br.inputs['Mortar'].default_value = (.5, .47, .42, 1)
L.new(br.outputs[0], bs.inputs['Base Color']); haze(N, L, bs.outputs[0], o2, HK, HZ); mm.materials.append(k)
# ---- light
az, el = CFG['sun']; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; sky = N.new('ShaderNodeTexSky'); sky.sky_type = 'MULTIPLE_SCATTERING'
sky.sun_elevation = math.radians(el); sky.sun_rotation = math.radians(az); sky.sun_disc = False; sky.altitude = 1700; sky.air_density = 1.; sky.aerosol_density = CFG.get('aero', 1.2); sky.ozone_density = 1.5
L.new(sky.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = CFG['sky']
su = bpy.data.lights.new('s', 'SUN'); su.energy = CFG['sun_e']; su.color = CFG['sun_c']; su.angle = math.radians(.6); so = bpy.data.objects.new('s', su); sc.collection.objects.link(so)
from mathutils import Vector
sd = Vector((math.sin(math.radians(az)) * math.cos(math.radians(el)), math.cos(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(el)))); so.rotation_euler = sd.to_track_quat('Z', 'Y').to_euler()
# ---- camera
K = CFG['keys']; T = [k[0] for k in K]; P = CubicSpline(T, [k[1] for k in K], bc_type='natural'); Q = CubicSpline(T, [k[2] for k in K], bc_type='natural'); FV = PchipInterpolator(T, [k[3] for k in K])
cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); sc.collection.objects.link(co); sc.camera = co; cd.sensor_fit = 'VERTICAL'; cd.clip_end = 2e5; cd.clip_start = 1
gx, gy = np.searchsorted, None
def ground(p): j = min(max(np.searchsorted(X, p[0]), 0), nx - 1); i = min(max(np.searchsorted(Y, p[1]), 0), ny - 1); return z[i, j]
def pose(t):
    p, q = Vector(P(t)), Vector(Q(t)); p.z = max(p.z, ground(p) + CFG['clear']); return p, q, float(FV(t))
def setcam(t, frame):
    p, q, fv = pose(t); co.location = p; co.rotation_euler = (q - p).to_track_quat('-Z', 'Y').to_euler(); cd.angle_y = math.radians(fv); co.keyframe_insert('location', frame=frame); co.keyframe_insert('rotation_euler', frame=frame); cd.keyframe_insert('lens', frame=frame)
    a, bb = CFG['rise']; u = min(max((t - a) / (bb - a), 0), 1); u = 1 - (1 - u)**3; mo.location.z = float(z[np.searchsorted(Y, 0), np.searchsorted(X, 0)]) - (H + 8) * (1 - u); mo.keyframe_insert('location', frame=frame)
# ---- render
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
cy.max_bounces = 3; cy.diffuse_bounces = 2; cy.use_light_tree = False; sc.render.use_persistent_data = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('THREADS', 4))
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, SC; sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 98
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = CFG['look']; sc.view_settings.exposure = CFG['exp']; sc.render.use_motion_blur = '/' in FR; sc.render.motion_blur_shutter = .5
if '/' in FR:
    r, k = FR.split('/'); a, b = map(int, r.split('-')); k, n = map(int, k.split(',')); jobs = [i for i in range(a, b) if i % n == k]
else: jobs = [round(float(t) * FPS) for t in FR.split(',')]
os.makedirs(OUT, exist_ok=True)
for i in jobs:
    o = f'{OUT}/f{i:04d}.jpg'
    if os.path.exists(o) and '/' in FR: continue
    for ob_ in (co, cd, mo): ob_.animation_data_clear()
    for e in (-1, 0, 1): setcam((i + e) / FPS, 10 + e)
    sc.frame_set(10); sc.render.filepath = o; t = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', i, round(time.time() - t, 1), flush=True)
