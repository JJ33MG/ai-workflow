import bpy,json,math,numpy as np,sys
C=json.load(open(sys.argv[1])); az,el=C['sun']
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; N,L=w.node_tree.nodes,w.node_tree.links
k=N.new('ShaderNodeTexSky'); k.sky_type='MULTIPLE_SCATTERING'; k.sun_elevation=math.radians(el); k.sun_rotation=math.radians(az); k.sun_disc=False; k.altitude=1700; k.aerosol_density=C['aero']; k.ozone_density=1.5; L.new(k.outputs[0],N['Background'].inputs[0])
c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o; c.type='PANO'; c.panorama_type='EQUIRECTANGULAR'; o.rotation_euler=(math.radians(90),0,0)
s.render.engine='CYCLES'; s.cycles.samples=4; s.cycles.use_denoising=False; s.render.resolution_x=1024; s.render.resolution_y=512; s.render.image_settings.file_format='OPEN_EXR'; s.render.filepath=sys.argv[2]; s.view_settings.view_transform='Raw'; bpy.ops.render.render(write_still=True)
i=bpy.data.images.load(sys.argv[2]); a=np.array(i.pixels[:],'f4').reshape(512,1024,4)[::-1,:,:3]; np.save(sys.argv[3],a); print('SKY',a[:256].mean((0,1)),a.max(), 'brightest az', (a[200:256].sum(2).max(0).argmax()/1024-.5)*360)
