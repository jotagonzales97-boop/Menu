"""
Light of the room baked into one picture, and the room as a light mesh for the page.

  blender -b <folder>/room.blend -P tools/blender/bake_room.py -- <camera.json> <folder> [samples] [side of the picture]

Each thing gets its own piece of the picture, laid out as the camera sees it. Leaves bake.exr (linear) and
layout.json, for grade_room.py, and room.bin: counts, box, positions and picture places as 16 bit, then indices.
"""
import bpy, bmesh, json, math, struct, sys, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index('--') + 1:]
CAM, OUT = json.load(open(ARGS[0])), ARGS[1]
SAMPLES, SIDE = int(ARGS[2]) if len(ARGS) > 2 else 64, int(ARGS[3]) if len(ARGS) > 3 else 2048
scene = bpy.context.scene
cam = scene.camera
m = np.array(cam.matrix_world)
C, R, U, F = m[:3, 3], m[:3, 0], m[:3, 1], -m[:3, 2]


def project(P):
    d = np.asarray(P, float) - C
    z = np.maximum(d @ F, 0.08)
    return np.stack([384 + CAM['f'] * (d @ R) / z, CAM['cy'] - CAM['f'] * (d @ U) / z], -1)


# ---- what can be seen from anywhere the page's camera goes
EYES = [C + R * x + U * y + F * z for x, y, z in ((0, 0, 0), (-0.1, 0, 0), (0.1, 0, 0), (0, 0.08, 0), (0.08, 0.05, 0.3), (-0.08, 0.05, 0.3), (0, 0.1, 0.6))]
dg = bpy.context.evaluated_depsgraph_get()
things = {}
for o in scene.objects:
    if o.type != 'MESH':
        continue
    bm = bmesh.new()
    bm.from_object(o, dg)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    things[o.name] = (o, bm)
allv, allf, n = [], [], 0
for o, bm in things.values():
    bm.verts.index_update()
    allv += [v.co.copy() for v in bm.verts]
    allf += [tuple(v.index + n for v in f.verts) for f in bm.faces]
    n += len(bm.verts)
tree = BVHTree.FromPolygons(allv, allf)
LO, HI = (-50, -36), (818, 584)
FLAT = ('floor', 'door wall', 'window', 'recess', 'door')
t0 = time.time()
rects = {}
for name, (o, bm) in list(things.items()):
    keep = set()
    for f in bm.faces:
        p = f.calc_center_median()
        for e in EYES:
            d = p - Vector(e)
            far = d.length
            hit = tree.ray_cast(Vector(e), d / far, far - 0.006)
            if hit[0] is None:
                keep.add(f)
                break
    for _ in range(2):
        keep |= {g for f in keep for v in f.verts for g in v.link_faces}
    # out of the picture altogether
    px = {v: project(v.co) for v in bm.verts}
    keep = {f for f in keep if any(LO[0] < px[v][0] < HI[0] and LO[1] < px[v][1] < HI[1] for v in f.verts)}
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context='FACES')
    if not bm.faces:
        del things[name]
        continue
    q = np.array([project(v.co) for v in bm.verts])
    a, b = np.maximum(q.min(0), LO) - 1, np.minimum(q.max(0), HI) + 1
    rects[name] = [float(v) for v in (*a, *b)]
print('visible', round(time.time() - t0), 's', len(things), 'things', sum(len(bm.faces) for _, bm in things.values()), 'faces')


def fine(name):
    """How detailed the piece is, next to the rest."""
    for key, much in (('window side', 0.12), ('window foot', 0.15), ('under', 0.15), ('spine', 0.35), ('welt', 0.5), ('puff', 0.6), ('floor', 0.9), ('sheer', 0.85), ('door wall', 0.7), ('recess', 0.6), ('window wall', 0.8), ('door', 0.8), ('jamb', 0.8)):
        if key in name:
            return much
    return 1


# ---- the pieces side by side: the tallest first, on shelves
def pack(k, gap=10):
    at, x, y, row = {}, gap, gap, 0
    skyline = [0] * SIDE
    for name in sorted(rects, key=lambda n: -(rects[n][3] - rects[n][1])):
        a = rects[name]
        w, h = int(math.ceil((a[2] - a[0]) * k * fine(name))) + gap, int(math.ceil((a[3] - a[1]) * k * fine(name))) + gap
        if w >= SIDE:
            return None
        sky = np.array(skyline)
        best = None
        for x in range(0, SIDE - w, 4):
            y = sky[x:x + w].max()
            if best is None or y < best[0]:
                best = (y, x)
        y, x = best
        if y + h > SIDE:
            return None
        skyline[x:x + w] = [y + h] * w
        at[name] = (int(x + gap // 2), int(y + gap // 2))
    return at


k = 4.0
while (at := pack(k)) is None:
    k *= 0.97
print('scale', round(k, 2), 'texels for each pixel of the photo')
json.dump({'side': SIDE, 'k': k, 'at': at, 'rects': rects, 'fine': {n: fine(n) for n in rects}}, open(OUT + '/layout.json', 'w'))

for o in list(scene.objects):
    if o.type == 'MESH':
        o.hide_render = o.name not in things
coll = scene.collection
baked = []
shapes = {}
for name, (o, bm) in things.items():
    a, (ax, ay) = rects[name], at[name]
    uv = bm.loops.layers.uv.get('bake') or bm.loops.layers.uv.new('bake')
    for f in bm.faces:
        for l in f.loops:
            u, v = np.clip(project(l.vert.co), a[:2], a[2:])
            l[uv].uv = ((ax + (u - a[0]) * k * fine(name)) / SIDE, 1 - (ay + (v - a[1]) * k * fine(name)) / SIDE)
    shapes[name] = bm.copy()
    # only what faces the camera is painted: the rest borrows its neighbour's colour
    eye = Vector(C)
    away = [f for f in bm.faces if f.normal.dot(eye - f.calc_center_median()) <= 0]
    two = name in ('sheer', 'drape') or name.startswith(FLAT)
    if away and not two:
        bmesh.ops.delete(bm, geom=away, context='FACES')
    if not bm.faces:
        continue
    me = bpy.data.meshes.new(name + ' baked')
    bm.to_mesh(me)
    for mat in o.data.materials:
        me.materials.append(mat)
    x = bpy.data.objects.new(name + ' baked', me)
    coll.objects.link(x)
    baked.append(x)

img = bpy.data.images.new('bake', SIDE, SIDE, float_buffer=True, alpha=True)
img.colorspace_settings.name = 'Linear Rec.709'
for mat in bpy.data.materials:
    if mat.node_tree:
        nd = mat.node_tree.nodes.new('ShaderNodeTexImage')
        nd.image = img
        mat.node_tree.nodes.active = nd
# the painted copies take part in the light instead of the originals' visible sides
bpy.ops.object.select_all(action='DESELECT')
for x in baked:
    x.select_set(True)
bpy.context.view_layer.objects.active = baked[0]
bpy.ops.object.join()
one = bpy.context.view_layer.objects.active
one.data.uv_layers.active = one.data.uv_layers['bake']
one.visible_diffuse = one.visible_glossy = one.visible_shadow = one.visible_transmission = one.visible_camera = False
scene.cycles.samples = SAMPLES
scene.render.bake.view_from = 'ACTIVE_CAMERA'
scene.render.bake.margin = 6
scene.render.bake.margin_type = 'EXTEND'
scene.render.bake.use_clear = True
t0 = time.time()


# ---- the mesh for the page
def budget(name, n):
    if name.startswith(FLAT) or name == 'floor':
        return n
    for key, most in (('pillow', 1500), ('sheer', 1500), ('drape', 1500), ('seat', 900), ('back', 600), ('arm', 700), ('panel', 420), ('welt', 420), ('puff', 900), ('leg', 260), ('mid', 260), ('globe', 200), ('lamp', 90), ('cable', 80), ('rod', 60), ('knob', 80)):
        if key in name:
            return min(n, most)
    return min(n, 120)


V, T, I = [], [], []
seen = {}
for name, bm in shapes.items():
    if name == 'floor':
        # flat: a coarse net is enough
        bm.free()
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new('bake')
        nx, ny = 42, 46
        g = [[bm.verts.new((-4.2 + 4.3 * i / nx, -4.35 + 4.4 * j / ny, 0)) for i in range(nx + 1)] for j in range(ny + 1)]
        a, (ax, ay) = rects[name], at[name]
        for j in range(ny):
            for i in range(nx):
                q = [g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]]
                p = project([v.co for v in q])
                if (np.array([Vector(v.co) - Vector(C) for v in q]) @ F).min() < 0.15 or p[:, 0].max() < a[0] or p[:, 0].min() > a[2] or p[:, 1].min() > a[3]:
                    continue
                f = bm.faces.new(q)
                for l, (u, v) in zip(f.loops, p):
                    u, v = np.clip((u, v), a[:2], a[2:])
                    l[uv].uv = ((ax + (u - a[0]) * k * fine(name)) / SIDE, 1 - (ay + (v - a[1]) * k * fine(name)) / SIDE)
        bmesh.ops.triangulate(bm, faces=bm.faces)
    elif name.startswith(FLAT) and len(bm.faces) < 20:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=9, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        uv = bm.loops.layers.uv['bake']
        a, (ax, ay) = rects[name], at[name]
        for f in bm.faces:
            for l in f.loops:
                u, v = np.clip(project(l.vert.co), a[:2], a[2:])
                l[uv].uv = ((ax + (u - a[0]) * k * fine(name)) / SIDE, 1 - (ay + (v - a[1]) * k * fine(name)) / SIDE)
    me = bpy.data.meshes.new('light')
    bm.to_mesh(me)
    n, want = len(me.polygons), budget(name, len(me.polygons))
    if want < n:
        x = bpy.data.objects.new('light', me)
        coll.objects.link(x)
        d = x.modifiers.new('d', 'DECIMATE')
        d.ratio = want / n
        d.use_collapse_triangulate = True
        bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(x.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(x)
    a, (ax, ay) = rects[name], at[name]
    base = len(V)
    for v in me.vertices:
        u, w = np.clip(project(v.co), a[:2], a[2:])
        V.append(tuple(v.co))
        T.append(((ax + (u - a[0]) * k * fine(name)) / SIDE, 1 - (ay + (w - a[1]) * k * fine(name)) / SIDE))
    me.calc_loop_triangles()
    I += [base + i for t in me.loop_triangles for i in t.vertices]
    seen[name] = len(me.loop_triangles)
V, T = np.array(V), np.array(T)
lo, hi = V.min(0), V.max(0)
# to the page's axes: Y up, Z towards the viewer
q = np.round((V - lo) / (hi - lo) * 65535).astype('<u2')
with open(OUT + '/room.bin', 'wb') as f:
    f.write(struct.pack('<2I6f', len(V), len(I), *lo, *hi))
    f.write(q.tobytes())
    f.write(np.round(np.clip(T, 0, 1) * 65535).astype('<u2').tobytes())
    f.write(np.array(I, dtype='<u2' if len(V) < 65536 else '<u4').tobytes())
print('mesh', len(V), 'points', len(I) // 3, 'faces', sorted(seen.items(), key=lambda s: -s[1])[:8])

if SAMPLES:
    bpy.ops.object.select_all(action='DESELECT')
    one.select_set(True)
    bpy.context.view_layer.objects.active = one
    bpy.ops.object.bake(type='COMBINED')
    print('baked', round(time.time() - t0), 's')
    img.filepath_raw = OUT + '/bake.exr'
    img.file_format = 'OPEN_EXR'
    img.save()
    p = np.empty(SIDE * SIDE * 4, dtype=np.float32)
    img.pixels.foreach_get(p)
    np.save(OUT + '/bake.npy', p.reshape(SIDE, SIDE, 4)[::-1, :, :3].astype(np.float16))
