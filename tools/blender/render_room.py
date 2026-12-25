"""
The room as its camera sees it, twice as fine as the photo and with a margin all round, plus which thing is at each
pixel: texture_room.py lays both out as the picture of the 3D room.

  blender -b <folder>/room.blend -P tools/blender/render_room.py -- <camera.json> <folder> [samples]
"""
import bpy, json, sys

ARGS = sys.argv[sys.argv.index('--') + 1:]
CAM, OUT, SAMPLES = json.load(open(ARGS[0])), ARGS[1], int(ARGS[2]) if len(ARGS) > 2 else 32
W, H, SCALE = 868, 620, 2
s = bpy.context.scene
c = s.camera.data
c.lens = CAM['f'] / W * 36
c.shift_y = (CAM['cy'] - 274) / W
s.render.resolution_x, s.render.resolution_y = W * SCALE, H * SCALE
cp = bpy.context.preferences.addons['cycles'].preferences
cp.compute_device_type = 'OPTIX'
cp.get_devices()
for d in cp.devices:
    d.use = d.type == 'OPTIX'
s.cycles.device = 'GPU'
s.cycles.samples = SAMPLES
s.render.filepath = OUT + '/wide.png'
s.render.image_settings.color_mode = 'RGB'
s.render.image_settings.color_depth = '16'
bpy.ops.render.render(write_still=True)

m = bpy.data.materials.new('id')
t = m.node_tree
e, i = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeObjectInfo')
t.links.new(i.outputs['Color'], e.inputs[0])
t.links.new(e.outputs[0], next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])
names = [x.name for x in s.objects if x.type == 'MESH']
for k, n in enumerate(names):
    bpy.data.objects[n].color = (((k + 1) % 16 * 16 + 8) / 255, ((k + 1) // 16 * 16 + 8) / 255, 0, 1)
json.dump(names, open(OUT + '/names-wide.json', 'w'))
s.view_layers[0].material_override = m
s.cycles.samples, s.cycles.use_denoising, s.cycles.pixel_filter_type, s.cycles.filter_width = 1, False, 'BOX', 0.01
s.view_settings.view_transform = 'Raw'
s.render.dither_intensity = 0
s.render.image_settings.color_depth = '8'
s.render.filepath = OUT + '/ids-wide.png'
bpy.ops.render.render(write_still=True)
