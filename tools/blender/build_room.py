"""
The lodging living room of the home page, modelled after its photo (src/assets/site/room.webp).

  blender -b -P tools/blender/build_room.py -- <camera.json> <pillows.json> <out folder> [render|save] [samples]

The camera and every place were solved from the photo. Metres: X along the window wall, Y away from the viewer
(window wall at 0), Z up; the wall with the door is x = 0.
"""
import bpy, bmesh, json, math, os, random, sys
import numpy as np
from mathutils import Matrix, Vector, noise

ARGS = sys.argv[sys.argv.index('--') + 1:]
CAM, PILLOWS, OUT = json.load(open(ARGS[0])), json.load(open(ARGS[1])), ARGS[2]
MODE, SAMPLES = (ARGS[3] if len(ARGS) > 3 else 'render'), int(ARGS[4]) if len(ARGS) > 4 else 48
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def lin(rgb):
    return tuple(((c / 255) / 12.92 if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4) for c in rgb) + (1,)


# ---------------------------------------------------------------- materials
class Mat:
    """A principled material with a little noise in its colour, roughness and relief."""

    def __init__(self, name, rgb, rough=0.6, metal=0.0, coat=0.0, sheen=0.0, vary=0.0, vary_scale=3.0, bump=0.0, bump_scale=40.0, bump_dist=0.002, emit=None, stretch=(1, 1, 1), attr=False):
        m = self.m = bpy.data.materials.new(name)
        m.use_nodes = True
        t = m.node_tree
        p = t.nodes['Principled BSDF']
        for k, v in {'Roughness': rough, 'Metallic': metal, 'Coat Weight': coat, 'Coat Roughness': 0.12, 'Sheen Weight': sheen, 'Sheen Roughness': 0.35}.items():
            p.inputs[k].default_value = v
        geo = t.nodes.new('ShaderNodeTexCoord')
        maps = t.nodes.new('ShaderNodeMapping')
        maps.inputs['Scale'].default_value = stretch
        t.links.new(geo.outputs['Object'], maps.inputs['Vector'])
        base = t.nodes.new('ShaderNodeRGB')
        base.outputs[0].default_value = lin(rgb)
        colour = base.outputs[0]
        if attr:
            a = t.nodes.new('ShaderNodeVertexColor')
            a.layer_name = 'tone'
            colour = self.mix(t, 'MULTIPLY', 1, colour, a.outputs['Color'])
        if vary:
            n = t.nodes.new('ShaderNodeTexNoise')
            n.inputs['Scale'].default_value = vary_scale
            n.inputs['Detail'].default_value = 5
            t.links.new(maps.outputs[0], n.inputs['Vector'])
            r = t.nodes.new('ShaderNodeMapRange')
            r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = 0.3, 0.7
            r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = 1 - vary, 1 + vary
            t.links.new(n.outputs[0], r.inputs['Value'])
            colour = self.mix(t, 'MULTIPLY', 1, colour, r.outputs[0])
        t.links.new(colour, p.inputs['Base Color'])
        if emit:
            t.links.new(colour, p.inputs['Emission Color'])
            p.inputs['Emission Strength'].default_value = emit
        if bump:
            n = t.nodes.new('ShaderNodeTexNoise')
            n.inputs['Scale'].default_value = bump_scale
            n.inputs['Detail'].default_value = 4
            t.links.new(maps.outputs[0], n.inputs['Vector'])
            b = t.nodes.new('ShaderNodeBump')
            b.inputs['Strength'].default_value = bump
            b.inputs['Distance'].default_value = bump_dist
            t.links.new(n.outputs[0], b.inputs['Height'])
            t.links.new(b.outputs[0], p.inputs['Normal'])
        self.t, self.p = t, p

    @staticmethod
    def mix(t, how, f, a, b):
        x = t.nodes.new('ShaderNodeMix')
        x.data_type = 'RGBA'
        x.blend_type = how
        x.inputs[0].default_value = f
        t.links.new(a, x.inputs[6])
        t.links.new(b, x.inputs[7])
        return x.outputs[2]


M = {
    'wall': Mat('wall', (234, 233, 230), 0.9, vary=0.015, vary_scale=1.2, bump=0.12, bump_scale=60),
    'shade': Mat('shade', (206, 206, 205), 0.9, vary=0.015, vary_scale=1.2, bump=0.12, bump_scale=60),
    'floor': Mat('floor', (190, 184, 170), 0.32, vary=0.05, vary_scale=2.2, stretch=(6, 0.8, 1), attr=True),
    'leather': Mat('leather', (136, 129, 125), 0.4, vary=0.06, vary_scale=5, bump=0.35, bump_scale=95, bump_dist=0.0012, attr=True),
    'panel': Mat('panel', (104, 94, 89), 0.42, vary=0.08, vary_scale=6, bump=0.35, bump_scale=95, bump_dist=0.0012, attr=True),
    'dark': Mat('dark', (28, 25, 24), 0.8),
    'wood': Mat('wood', (44, 28, 19), 0.25, coat=0.5, vary=0.25, vary_scale=14, stretch=(1, 1, 0.3)),
    'teal': Mat('teal', (92, 168, 178), 0.26, sheen=0.4, vary=0.05, vary_scale=8, bump=0.1, bump_scale=300),
    'silver': Mat('silver', (196, 204, 208), 0.36, sheen=0.4, vary=0.04, vary_scale=8, bump=0.12, bump_scale=300),
    'drape': Mat('drape', (62, 160, 176), 0.42, sheen=0.3, attr=True, bump=0.08, bump_scale=260),
    'sheer': Mat('sheer', (246, 249, 250), 1, attr=True, emit=0.97),
    'door': Mat('door', (176, 175, 173), 0.45, vary=0.02, vary_scale=2),
    'frame': Mat('frame', (168, 166, 162), 0.5),
    'white': Mat('white', (232, 232, 228), 0.35),
    'metal': Mat('metal', (196, 194, 188), 0.25, metal=0.9),
    'bronze': Mat('bronze', (104, 98, 84), 0.4, metal=0.7),
    'glass': Mat('glass', (250, 214, 184), 0.25, emit=0.55),
    'base': Mat('base', (150, 134, 116), 0.5, vary=0.08, vary_scale=9),
    'sign': Mat('sign', (188, 178, 164), 0.5),
    'ink': Mat('ink', (112, 102, 92), 0.6),
    'puff': Mat('puff', (186, 184, 180), 0.55, vary=0.03, vary_scale=5, bump=0.25, bump_scale=95, bump_dist=0.0012),
}
M['sheer'].p.inputs['Base Color'].default_value = (0, 0, 0, 1)
for l in list(M['sheer'].p.inputs['Base Color'].links):
    M['sheer'].t.links.remove(l)


# ---------------------------------------------------------------- shapes
def add(name, verts, faces, mat, smooth=True, tone=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], faces)
    me.materials.append(M[mat].m)
    c = me.color_attributes.new('tone', 'FLOAT_COLOR', 'POINT')
    t = np.ones((len(verts), 4), dtype=np.float32)
    if tone is not None:
        t[:, :3] = np.asarray(tone, dtype=np.float32).reshape(len(verts), -1)
    c.data.foreach_set('color', t.ravel())
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def grid(nu, nv, closed_u=False):
    n = nu if closed_u else nu - 1
    return [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv - 1) for i in range(n)]


def outward(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    return ob


def block(name, lo, hi, mat, r=0.0, seg=3, place=None, smooth=True):
    """A box from corner to corner with rounded edges; `place` moves it."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    s = [hi[i] - lo[i] for i in range(3)]
    for v in bm.verts:
        v.co = Vector([lo[i] + (v.co[i] + 0.5) * s[i] for i in range(3)])
    if r:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=r, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(M[mat].m)
    c = me.color_attributes.new('tone', 'FLOAT_COLOR', 'POINT')
    c.data.foreach_set('color', np.ones(len(me.vertices) * 4, dtype=np.float32))
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    if smooth and r:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        w = ob.modifiers.new('n', 'WEIGHTED_NORMAL')
        w.keep_sharp = False
    if place is not None:
        me.transform(place)
    return ob


def cushion(name, lo, hi, mat, place, puff=0.02, wrinkle=0.0, seed=0, n=(34, 26, 9), pucker=None, arch=0.0, r=0.035):
    """An upholstered cushion: a box with soft corners that swells in the middle, with piping round the top and folds in the cloth."""
    c = [(lo[i] + hi[i]) / 2 for i in range(3)]
    h = [(hi[i] - lo[i]) / 2 for i in range(3)]
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) > 1], cuts=n[0], use_grid_fill=True)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) > 1], cuts=n[1], use_grid_fill=True)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1], cuts=n[2], use_grid_fill=True)
    for v in bm.verts:
        q = v.co.copy()
        # more points near the edges, where the shape turns
        q = Vector([math.copysign(1 - (1 - abs(a)) ** 1.35, a) for a in q])
        world = Vector([q[i] * h[i] for i in range(3)])
        e = min(r, min(h) * 0.7)
        inner = Vector([max(-h[i] + e, min(h[i] - e, world[i])) for i in range(3)])
        d = world - inner
        if d.length > 1e-6:
            world = inner + d.normalized() * e
        sx, sy, sz = (1 - abs(q.x) ** 3), (1 - abs(q.y) ** 3), (1 - abs(q.z) ** 2)
        world.z += puff * sx * sy * q.z + arch * (1 - q.x * q.x) * max(0, q.z)
        world.y += puff * 0.9 * sx * sz * q.y
        world.x += puff * 0.25 * sy * sz * q.x
        if wrinkle:
            s = Vector((world.x * 5 + seed * 9.1, world.y * 11, world.z * 13 + seed))
            f = noise.fractal(s, 0.9, 2.1, 4, noise_basis='PERLIN_ORIGINAL')
            k = noise.noise(Vector((world.x * 14 + seed, world.y * 3, world.z * 30)))
            world += Vector((0, q.y, q.z)).normalized() * (f * wrinkle + (abs(k) - 0.2) * wrinkle * 0.6)
        if pucker:
            # gathers along the front top edge, pulled by the seam
            g = math.exp(-((q.z - 0.55) / 0.35) ** 2) * (1 if q.y < -0.6 else math.exp(-((q.y + 1) / 0.35) ** 2))
            world.z += pucker * g * math.sin(world.x * 95 + 2.4 * noise.noise(Vector((world.x * 9, seed, 0)))) * (0.6 + 0.4 * noise.noise(Vector((world.x * 6, seed, 3))))
        v.co = Vector(c) + world
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(M[mat].m)
    t = me.color_attributes.new('tone', 'FLOAT_COLOR', 'POINT')
    t.data.foreach_set('color', np.ones(len(me.vertices) * 4, dtype=np.float32))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    me.transform(place)
    return outward(ob)


def tube(name, path, radii, mat, sides=12, place=None, squash=None):
    path = [Vector(p) for p in path]
    verts = []
    up = Vector((0, 0, 1))
    side = None
    for i, p in enumerate(path):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        a = d.cross(up) if abs(d.dot(up)) < 0.95 else d.cross(Vector((0, 1, 0)))
        a = a.normalized() if side is None else (side - d * side.dot(d)).normalized()
        side = a
        b = d.cross(a)
        r = radii[i] if hasattr(radii, '__len__') else radii
        for k in range(sides):
            w = 2 * math.pi * k / sides
            verts.append(p + (a * math.cos(w) + b * math.sin(w) * (squash or 1)) * r)
    faces = grid(sides, len(path), True) + [tuple(range(sides))[::-1], tuple(range((len(path) - 1) * sides, len(path) * sides))]
    ob = add(name, verts, faces, mat)
    if place is not None:
        ob.data.transform(place)
    return outward(ob)


def smoothline(points, n):
    """A Catmull-Rom line through the points."""
    p = [Vector(q) for q in points]
    p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p[i]) + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    return out + [p[-2]]


# ---------------------------------------------------------------- a sofa
ZB, ZT, ZS = 0.152, 0.312, 0.468


def arm_outline(n=7):
    """The front of an arm, seen from the front: (outwards, up). A straight post that opens into a scroll."""
    pts = [(0.0, ZB), (0.0, 0.4), (0.0, 0.56), (0.008, 0.66), (0.045, 0.742), (0.115, 0.776), (0.195, 0.756), (0.244, 0.695), (0.24, 0.625), (0.192, 0.578), (0.158, 0.54), (0.144, 0.47), (0.14, 0.36), (0.14, ZB)]
    return [(p.x, p.y) for p in smoothline([Vector((a, b, 0)) for a, b in pts], n)]


def sofa(name, place, seats, w, depth, wrinkles, arch, foot):
    """Its front runs along x from 0 to seats*w, facing -y; the arms stand outside that length."""
    long = seats * w
    back = depth
    block(f'{name} rail', (0.006, 0.004, ZB), (long - 0.012, 0.07, ZT), 'leather', 0.012, place=place)
    block(f'{name} under', (0.02, 0.05, ZB + 0.03), (long - 0.02, back - 0.04, ZT + 0.01), 'dark', place=place)
    for i in range(seats):
        a = wrinkles[i]
        cushion(f'{name} seat{i}', (i * w + 0.003, 0.0, ZT + 0.018), ((i + 1) * w - 0.003, back - 0.2, ZS), 'leather', place, puff=0.008, wrinkle=a[0], pucker=a[1], seed=i + len(name) * 3, r=0.016)
        lean = Matrix.Translation((0, back - 0.17, ZS - 0.02)) @ Matrix.Rotation(-0.17, 4, 'X')
        cushion(f'{name} back{i}', (i * w - 0.002, -0.085, 0), ((i + 1) * w + 0.002, 0.075, 0.362 - arch * 0.5), 'leather', place @ lean, puff=0.03, wrinkle=0.008, seed=i + 5, n=(26, 7, 20), arch=arch)
    block(f'{name} spine', (-0.04, back - 0.12, ZB), (long + 0.04, back, 0.76), 'leather', 0.04, place=place)
    line = arm_outline()
    n = len(line)
    q = [Vector(v) for v in line]
    # the front has a thick padded border that follows the inner side and the scroll, and thins out on the outer one
    much = [1 - 0.72 * max(0, min(1, (i / (n - 1) - 0.52) / 0.16)) for i in range(n)]

    def ring(k):
        out = []
        for i in range(n):
            d = (q[min(i + 1, n - 1)] - q[max(i - 1, 0)]).normalized()
            v = q[i] + Vector((d.y, -d.x)) * k * much[i]
            out.append(Vector((v.x, max(ZB + k * 0.5, v.y))))
        return out
    for side in (-1, 1):
        def at(o, y, z):
            return (o * side + (0 if side < 0 else long), y, z)
        # the roll, from the front to the back: fuller in the middle, with the leather gathered a little where it meets the back
        ys = [0.0, 0.006, 0.03, 0.12, 0.24, 0.36, 0.48, back - 0.2, back - 0.15, back]
        verts = []
        cx, cz = 0.12, 0.655
        for k, y in enumerate(ys):
            full = 1 + 0.07 * math.sin(math.pi * min(1, y / (back - 0.17))) - (0.05 if k == len(ys) - 2 else 0)
            for o, z in line:
                roll = max(0, min(1, (z - 0.5) / 0.1))
                f = 1 + (full - 1) * roll
                wob = 0.005 * noise.noise(Vector((o * 14, y * 9 + side, z * 9))) * (1 if 0 < k else 0)
                verts.append(at(cx + (o - cx) * f + wob, y, cz + (z - cz) * f + wob if roll else z))
        arm = outward(add(f'{name} arm{side}', verts, grid(n, len(ys), True), 'leather'))
        arm.data.transform(place)
        u = arm.modifiers.new('s', 'SUBSURF')
        u.levels = u.render_levels = 1
        B = 0.052
        rings = [(0.0, 0.002)] + [(B * t, -0.004 - 0.03 * math.sin(math.pi * (0.12 + 0.88 * t)) ** 0.8) for t in (0.06, 0.18, 0.34, 0.5, 0.66, 0.82, 0.94)] + [(B, 0.004), (B + 0.004, 0.006), (B + 0.008, -0.002), (B + 0.016, -0.008), (B + 0.024, -0.01)]
        verts = [at(v.x, y, v.y) for k, y in rings for v in ring(k)]
        last = (len(rings) - 1) * n
        outward(add(f'{name} panel{side}', verts, grid(n, len(rings), True) + [tuple(range(last, last + n))], 'panel')).data.transform(place)
        leg(f'{name} leg{side}', at(foot, 0.045, 0), side, place)
        # the back legs are plain posts
        tube(f'{name} post{side}', [at(0.06, back - 0.12, ZB + 0.02), at(0.06, back - 0.12, 0.0)], [0.02, 0.014], 'wood', 10, place)
    if seats == 3:
        leg(f'{name} mid', (2 * w - 0.24, 0.05, 0), -1, place)


def leg(name, foot, side, place, slim=1.0):
    """A carved leg: out at the knee, in at the ankle and a scroll for a foot."""
    x, y, _ = foot
    s = side
    pts = smoothline([(x, y + 0.012, ZB + 0.012), (x + 0.012 * s, y - 0.004, 0.125), (x + 0.006 * s, y - 0.008, 0.09), (x - 0.014 * s, y + 0.002, 0.056), (x - 0.006 * s, y - 0.006, 0.03), (x + 0.014 * s, y - 0.02, 0.017)], 5)
    m = len(pts) - 1
    tube(name, pts, [slim * (0.031 - 0.018 * min(1, 1.6 * i / m) + 0.008 * max(0, (i / m - 0.72) / 0.28)) for i in range(m + 1)], 'wood', 12, place)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=0.02 * slim)
    me = bpy.data.meshes.new(name + ' foot')
    bm.to_mesh(me)
    bm.free()
    me.materials.append(M['wood'].m)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    t = me.color_attributes.new('tone', 'FLOAT_COLOR', 'POINT')
    t.data.foreach_set('color', np.ones(len(me.vertices) * 4, dtype=np.float32))
    me.transform(place @ Matrix.Translation((x + 0.012 * s, y - 0.02, 0.018)))
    scene.collection.objects.link(bpy.data.objects.new(name + ' foot', me))


# the one by the wall with the door: its front looks at -x and its length runs towards the viewer
RIGHT = Matrix(((0, 1, 0, -1.543), (-1, 0, 0, -1.245), (0, 0, 1, 0), (0, 0, 0, 1)))
sofa('right', RIGHT, 3, 0.632, 0.93, [(0.006, 0.002), (0.01, 0.005), (0.009, 0.011)], 0.012, 0.07)
sofa('left', Matrix.Translation((-1.952 - 2 * 0.6, -0.72, 0)), 2, 0.6, 0.72, [(0.005, 0), (0.005, 0.001)], 0.03, 0.1)


# ---------------------------------------------------------------- pillows: two cloths sewn together and blown up
def pillow(name, pose, mat, seed, n=56, shrink=-0.1):
    cx, cy, cz, a, b, c, w, h = pose[:8]
    kept = f'{OUT}/{name} {shrink} {n}.npz'
    if os.path.exists(kept):
        z = np.load(kept)
        me = add(name, z['v'], [tuple(f) for f in z['f']], mat).data
        lay(me, pose)
        return
    verts, faces = [], []
    rnd = random.Random(seed)
    for s in (-1, 1):
        for j in range(n):
            for i in range(n):
                x, y = i / (n - 1) * 2 - 1, j / (n - 1) * 2 - 1
                z = s * 0.02 * (1 - x ** 6) * (1 - y ** 6)
                k = noise.noise(Vector((x * 3 + seed, y * 3, s))) * 0.012 * (1 - x * x) * (1 - y * y)
                verts.append((x * w / 2, z + k, y * h / 2))
    def border(s, i, j):
        return (0 if s < 0 or i in (0, n - 1) or j in (0, n - 1) else n * n) + j * n + i
    for s in (-1, 1):
        for j in range(n - 1):
            for i in range(n - 1):
                f = [border(s, i, j), border(s, i + 1, j), border(s, i + 1, j + 1), border(s, i, j + 1)]
                faces.append(tuple(f if s < 0 else f[::-1]))
    ob = add(name, verts, faces, mat)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    m = ob.modifiers.new('cloth', 'CLOTH')
    st = m.settings
    st.quality = 6
    st.mass = 0.2
    st.tension_stiffness = st.compression_stiffness = 14
    st.shear_stiffness = 6
    st.bending_stiffness = 0.03
    st.use_pressure = True
    st.uniform_pressure_force = 5.5
    st.shrink_min = shrink
    st.effector_weights.gravity = 0
    # the seam holds and the cloth is longer than it: that is what gathers it
    v = ob.vertex_groups.new(name='pin')
    edge = [i for i, p in enumerate(ob.data.vertices) if abs(abs(p.co.x) - w / 2) < 1e-4 or abs(abs(p.co.z) - h / 2) < 1e-4]
    v.add(edge, 1, 'REPLACE')
    st.vertex_group_mass = 'pin'
    m.collision_settings.use_collision = False
    scene.frame_start, scene.frame_end = 1, 45
    m.point_cache.frame_end = 45
    for f in range(1, 46):
        scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = me
    scene.frame_set(1)
    v = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', v)
    np.savez(kept, v=v.reshape(-1, 3), f=np.array([list(p.vertices) for p in me.polygons]))
    lay(me, pose)


def lay(me, pose):
    cx, cy, cz, a, b, c, w, h, *quad = pose
    quad = [Vector(quad[i:i + 3]) for i in range(0, 12, 3)]
    normal = (quad[1] - quad[0]).cross(quad[3] - quad[0]).normalized()
    if normal.dot(Vector((CAM['cx_'], CAM['cy_'], CAM['cz_'])) - quad[0]) < 0:
        normal = -normal
    front = -1 if (Matrix.Rotation(c, 4, 'Z') @ Matrix.Rotation(b, 4, 'Y') @ Matrix.Rotation(a, 4, 'X') @ Vector((0, 1, 0))).dot(normal) < 0 else 1
    big = 0.965
    for p in me.vertices:
        # sides hollowed between the four corners, as a real pillow has them
        x, z = p.co.x / (w / 2) / big, p.co.z / (h / 2) / big
        x, z = x * (1 - 0.06 * (1 - min(1, z * z))), z * (1 - 0.06 * (1 - min(1, x * x)))
        u, v = (x + 1) / 2, (1 - z) / 2
        mid = max(0, 1 - x ** 4) * max(0, 1 - z ** 4)
        # loose satin: a few long folds, bent, that start at the seams
        t = z * 7.5 + 1.8 * noise.noise(Vector((x * 1.1 + cx * 7, z * 0.9, cz))) + x * math.sin(cx * 9) * 2.2
        fold = (abs(math.sin(t)) ** 0.7 - 0.6) * (0.35 + 0.65 * max(0, noise.noise(Vector((x * 1.3 + cy * 5, z * 1.7, 3))) + 0.45))
        y = p.co.y * 0.82 * front + (0.011 if w < 0.5 else 0.005) * fold * mid
        at = (quad[0] * (1 - u) + quad[1] * u) * (1 - v) + (quad[3] * (1 - u) + quad[2] * u) * v
        p.co = at + normal * (y + 0.006)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))


for i, (k, v) in enumerate(PILLOWS.items()):
    pillow('pillow ' + k, v, 'silver' if k == 'P4' else 'teal', i + 3, shrink=-0.12 if k == 'P4' else -0.26)


# ---------------------------------------------------------------- cloth at the window
def hanging(name, x0, x1, y, z0, z1, folds, deep, mat, nx, nz, seed, tone, even=0.5, widths=None):
    rnd = random.Random(seed)
    at = sorted(rnd.random() for _ in range(folds - 1))
    # folds of different widths: the phase does not advance evenly
    knots = widths or [0] + [(1 - even) * a + even * (i + 1) / folds for i, a in enumerate(at)] + [1]
    depth = [deep * rnd.uniform(0.55, 1.15) for _ in range(folds + 1)]
    verts, tones = [], []
    for j in range(nz):
        v = j / (nz - 1)
        for i in range(nx):
            u = i / (nx - 1)
            uu = u + 0.012 * noise.noise(Vector((u * 5, v * 1.6, seed)))
            uu = min(1, max(0, uu))
            k = max(0, next((q for q in range(folds) if uu <= knots[q + 1]), folds - 1))
            f = (uu - knots[k]) / (knots[k + 1] - knots[k])
            ph = f * 2 * math.pi
            d = depth[k] * (1 - math.cos(ph)) / 2 * (0.75 + 0.25 * v)
            d += (0.03 if widths else 0.12) * deep * math.sin(3 * ph + 4 * noise.noise(Vector((k, v * 2, seed))))
            x = x0 + (x1 - x0) * u + 0.35 * deep * math.sin(ph) * 0.4
            verts.append((x, y - d, z0 + (z1 - z0) * v))
            tones.append(tone(u, v, d / deep, ph, k))
    return add(name, verts, grid(nx, nz), mat, tone=tones)


def drape_tone(u, v, d, ph, k):
    # light comes through where it is nearest to the glass
    g = 0.4 + 0.95 * min(1, d) + (0.75 * math.exp(-((u - 0.17) / 0.12) ** 2))
    k = math.exp(-((u - 0.17) / 0.12) ** 2)
    return (g * (1 + 1.1 * k), g * (1 + 0.1 * k), g * (1 + 0.12 * k))


def outside(x, z):
    """What is seen blurred through the net: a pane of sky, the posts of the window and roofs low down."""
    sky = 0.94 + 0.05 * noise.noise(Vector((x * 1.3, z * 0.8, 2)))
    c = np.array([sky, sky * 1.005, sky * 1.0])
    blue = math.exp(-((x + 2.78) / 0.09) ** 2) * (0.5 + 0.5 * min(1, max(0, (z - 0.9) / 0.8)))
    c = c * (1 - blue * np.array([0.32, 0.12, 0.0]))
    for px, w, k in ((-2.93, 0.035, 0.22), (-2.66, 0.02, 0.18), (-2.3, 0.03, 0.12), (-1.86, 0.02, 0.10)):
        c = c * (1 - k * math.exp(-((x - px) / w) ** 2))
    low = min(1, max(0, (1.75 - z) / 1.0)) * max(0, noise.noise(Vector((x * 3.1, z * 2.3, 5))) + 0.15)
    return c * (1 - 0.32 * low)


def sheer_tone(u, v, d, ph, k):
    x = -3.7 + 2.2 * u
    fold = 0.87 + 0.13 * math.cos(ph) - (0.1 + 0.2 * abs(math.sin(k * 5.3))) * max(0, math.sin(ph * 0.5 + 0.4 * math.sin(k * 2.1))) ** 14 - 0.12 * max(0, math.sin(ph * 2 + k)) ** 4
    fold += 0.05 * noise.noise(Vector((x * 26, v * 1.5, 8)))
    return tuple(outside(x, 0.3 + 2.75 * v) * fold)


hanging('sheer', -3.7, -1.5, -0.03, 0.3, 3.05, 24, 0.045, 'sheer', 620, 14, 3, sheer_tone, 0.35)
hanging('drape', -1.665, -1.135, -0.1, 0.055, 2.86, 6, 0.085, 'drape', 240, 30, 11, drape_tone, widths=[0, 0.4, 0.53, 0.66, 0.8, 0.9, 1])
tube('rod', [(-3.7, -0.13, 2.755), (-1.14, -0.13, 2.755)], 0.012, 'bronze', 10)
for x, r in ((-1.135, 0.03), (-1.64, 0.028)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=r)
    me = bpy.data.meshes.new('knob')
    bm.to_mesh(me)
    bm.free()
    me.materials.append(M['bronze'].m)
    me.transform(Matrix.Translation((x, -0.13, 2.755)))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    scene.collection.objects.link(bpy.data.objects.new('knob', me))


# ---------------------------------------------------------------- walls and floor
def quad(name, a, b, c, d, mat, nu=2, nv=2, tone=None):
    a, b, c, d = map(Vector, (a, b, c, d))
    verts = [(a.lerp(b, i / (nu - 1))).lerp(d.lerp(c, i / (nu - 1)), j / (nv - 1)) for j in range(nv) for i in range(nu)]
    return add(name, verts, grid(nu, nv), mat, False, tone=[tone(p) for p in verts] if tone else None)


H = 3.3
quad('window wall', (-1.62, 0, 0), (-0.1, 0, 0), (-0.1, 0, H), (-1.62, 0, H), 'wall')
quad('window side', (-3.9, 0, 0), (-1.62, 0, 0), (-1.62, 0, H), (-3.9, 0, H), 'puff')
quad('window foot', (-3.9, -0.02, 0), (-1.66, -0.02, 0), (-1.66, -0.02, 0.34), (-3.9, -0.02, 0.34), 'panel')
quad('recess', (0.0, 0.0, 0), (0.0, -0.451, 0), (0.0, -0.451, H), (0.0, 0.0, H), 'shade')
quad('recess end', (-0.1, 0, 0), (0.0, -0.0001, 0), (0.0, -0.0001, H), (-0.1, 0, H), 'shade')
# the wall goes round the door
D0, D1, DH = -1.843, -2.615, 2.072
quad('door wall a', (0, -0.451, 0), (0, D0, 0), (0, D0, H), (0, -0.451, H), 'wall')
quad('door wall b', (0, D1, 0), (0, -4.6, 0), (0, -4.6, H), (0, D1, H), 'wall')
quad('door wall c', (0, D0, DH), (0, D1, DH), (0, D1, H), (0, D0, H), 'wall')
quad('door', (0.05, D0 - 0.05, 0.01), (0.05, D1 + 0.02, 0.01), (0.05, D1 + 0.02, DH - 0.05), (0.05, D0 - 0.05, DH - 0.05), 'door')
block('jamb l', (-0.012, D0 - 0.055, 0), (0.06, D0, DH), 'frame', 0.004)
block('jamb r', (-0.012, D1, 0), (0.06, D1 + 0.03, DH), 'frame', 0.004)
block('jamb t', (-0.012, D1, DH - 0.055), (0.06, D0, DH), 'frame', 0.004)
block('lock plate', (0.036, -1.955, 0.9), (0.052, -1.915, 1.12), 'white', 0.006)
tube('handle', [(0.04, -1.935, 1.04), (-0.012, -1.935, 1.04), (-0.02, -1.95, 1.04), (-0.02, -2.055, 1.035)], [0.011, 0.01, 0.01, 0.008], 'metal', 10)
block('switch', (-0.012, -1.505, 1.21), (0.001, -1.435, 1.33), 'white', 0.004)
block('switch key', (-0.018, -1.485, 1.24), (-0.01, -1.455, 1.3), 'frame', 0.003)
block('sign', (-0.012, -2.312, 2.076), (0, -2.128, 2.166), 'sign', 0.004)
for i, y in enumerate((-2.158, -2.205, -2.252)):
    block(f'sign mark{i}', (-0.018, y - 0.032, 2.092), (-0.01, y, 2.15), 'ink', 0.003)
    block(f'sign hole{i}', (-0.021, y - 0.022, 2.106 + 0.012 * (i % 2)), (-0.0175, y - 0.01, 2.136), 'sign', 0.002)
block('skirting', (-1.6, -0.014, 0), (-0.1, 0, 0.075), 'base', 0.004)
block('skirting b', (-0.014, -1.84, 0), (0, -0.451, 0.075), 'base', 0.004)

# the lamp on the window wall: a peach globe on a bent bronze arm, with its cable down the wall
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=0.075)
me = bpy.data.meshes.new('globe')
bm.to_mesh(me)
bm.free()
me.materials.append(M['glass'].m)
me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
me.transform(Matrix.Translation((-0.715, -0.12, 2.56)))
scene.collection.objects.link(bpy.data.objects.new('globe', me))
block('lamp plate', (-0.565, -0.025, 2.54), (-0.53, 0, 2.725), 'bronze', 0.006)
tube('lamp arm', smoothline([(-0.548, -0.02, 2.56), (-0.58, -0.09, 2.5), (-0.65, -0.12, 2.47), (-0.715, -0.12, 2.5)], 6), 0.009, 'bronze', 9)
tube('lamp stem', [(-0.62, -0.11, 2.48), (-0.7, -0.1, 2.405), (-0.785, -0.09, 2.33)], [0.012, 0.009, 0.005], 'bronze', 8)
tube('cable', smoothline([(-0.7, -0.01, 2.42), (-0.69, -0.006, 2.2), (-0.7, -0.006, 1.8), (-0.695, -0.006, 1.38)], 6), 0.0028, 'sign', 6)
for x, z, s in ((-0.8, 2.93, 0.028), (-0.79, 2.87, 0.016), (-0.665, 3.06, 0.04)):
    block('drop', (x - s, -0.05, z - s * 1.4), (x + s, -0.02, z + s * 1.4), 'frame', s * 0.45)


SUN = [  # patches of sun on the floor: outline, how strong
    ([(-3.0, -1.05), (-2.6, -1.075), (-2.1, -1.13), (-1.69, -1.15), (-1.35, -1.2), (-1.35, -1.32), (-1.74, -1.29), (-2.1, -1.27), (-2.6, -1.23), (-3.0, -1.23)], 1.0),
    ([(-1.45, -0.12), (-1.0, -0.1), (-0.95, -0.9), (-1.12, -1.5), (-1.32, -1.35), (-1.42, -0.86), (-1.52, -0.5)], 0.62),
    ([(-1.1, -1.66), (-0.95, -1.7), (-1.0, -2.36), (-1.32, -2.52), (-1.5, -2.3), (-1.3, -2.0)], 0.35),
]


def inside(p, poly):
    d = min((p - Vector(a).lerp(Vector(b), max(0, min(1, (p - Vector(a)).dot(Vector(b) - Vector(a)) / max(1e-9, (Vector(b) - Vector(a)).length_squared))))).length for a, b in zip(poly, poly[1:] + poly[:1]))
    c = False
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        if (y0 > p.y) != (y1 > p.y) and p.x < (x1 - x0) * (p.y - y0) / (y1 - y0) + x0:
            c = not c
    return d if c else -d


def floor_tone(p):
    k = 0
    for n, (poly, much) in enumerate(SUN):
        q = Vector((p.x + 0.02 * noise.noise(Vector((p.x * 9, p.y * 9, 1))), p.y + 0.02 * noise.noise(Vector((p.x * 7, p.y * 7, 4)))))
        e = max(0, min(1, inside(q, poly) / 0.035 + 0.35))
        if n == 0:
            # the scallops of the net's hem
            e *= 0.62 + 0.38 * math.sin(p.x * 21 + p.y * 9 + noise.noise(Vector((p.x * 3, 0, 0))) * 2)
        k += e * much
    return k


# tiles as long boards with thin joints
verts, tones = [], []
nx, ny = 300, 340
for j in range(ny):
    for i in range(nx):
        x, y = -4.2 + 4.3 * i / (nx - 1), -4.7 + 4.75 * j / (ny - 1)
        verts.append((x, y, 0))
        tones.append((floor_tone(Vector((x, y))),) * 3)
fl = add('floor', verts, grid(nx, ny), 'floor', False, tone=tones)
t, p = M['floor'].t, M['floor'].p
for l in list(p.inputs['Base Color'].links):
    t.links.remove(l)
co = t.nodes.new('ShaderNodeTexCoord')
br = t.nodes.new('ShaderNodeTexBrick')
br.offset = 0.5
br.inputs['Color1'].default_value = lin((192, 186, 173))
br.inputs['Color2'].default_value = lin((184, 178, 164))
br.inputs['Mortar'].default_value = lin((176, 170, 157))
br.inputs['Scale'].default_value = 1
br.inputs['Mortar Size'].default_value = 0.0022
br.inputs['Mortar Smooth'].default_value = 0.4
br.inputs['Brick Width'].default_value = 1.2
br.inputs['Row Height'].default_value = 0.2
mp = t.nodes.new('ShaderNodeMapping')
mp.inputs['Rotation'].default_value = (0, 0, math.pi / 2)
t.links.new(co.outputs['Object'], mp.inputs['Vector'])
t.links.new(mp.outputs[0], br.inputs['Vector'])
gr = t.nodes.new('ShaderNodeTexNoise')
gr.inputs['Scale'].default_value = 3
gr.inputs['Detail'].default_value = 6
mg = t.nodes.new('ShaderNodeMapping')
mg.inputs['Scale'].default_value = (9, 0.9, 1)
t.links.new(co.outputs['Object'], mg.inputs['Vector'])
t.links.new(mg.outputs[0], gr.inputs['Vector'])
rg = t.nodes.new('ShaderNodeMapRange')
rg.inputs['From Min'].default_value, rg.inputs['From Max'].default_value = 0.3, 0.7
rg.inputs['To Min'].default_value, rg.inputs['To Max'].default_value = 0.93, 1.06
t.links.new(gr.outputs[0], rg.inputs[0])
t.links.new(Mat.mix(t, 'MULTIPLY', 1, br.outputs[0], rg.outputs[0]), p.inputs['Base Color'])
sun = t.nodes.new('ShaderNodeVertexColor')
sun.layer_name = 'tone'
ms = t.nodes.new('ShaderNodeRGB')
ms.outputs[0].default_value = lin((255, 236, 208))
t.links.new(Mat.mix(t, 'MULTIPLY', 1, ms.outputs[0], sun.outputs[0]), p.inputs['Emission Color'])
p.inputs['Emission Strength'].default_value = 0.6

# the footstool in the foreground, only its far corner is seen
cushion('puff', (-3.5, -4.6, 0.02), (-1.9, -3.42, 0.335), 'puff', Matrix(), puff=0.01, wrinkle=0.004, seed=2, n=(40, 40, 8))

# ---------------------------------------------------------------- light
def area(name, at, to, size, energy, rgb):
    l = bpy.data.lights.new(name, 'AREA')
    l.shape = 'RECTANGLE'
    l.size, l.size_y = size
    l.energy = energy
    l.color = lin(rgb)[:3]
    o = bpy.data.objects.new(name, l)
    o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    scene.collection.objects.link(o)


area('window', (-2.7, -0.22, 1.7), (-2.5, -3, 0.6), (2.0, 2.4), 74, (244, 250, 255))
area('room', (-2.6, -4.5, 2.7), (-1.4, -1, 0.7), (3.0, 1.6), 22, (255, 247, 238))
area('right', (-1.2, -4.4, 1.9), (-0.9, -2.8, 0.6), (1.4, 1.4), 26, (255, 252, 248))
w = bpy.data.worlds.new('w')
scene.world = w
w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (1, 0.985, 0.965, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 0.5

# ---------------------------------------------------------------- the photo's camera
W, HH = 768, 548
c = bpy.data.cameras.new('cam')
o = bpy.data.objects.new('cam', c)
scene.collection.objects.link(o)
scene.camera = o
c.sensor_width = 36
c.lens = CAM['f'] / W * 36
c.shift_y = (CAM['cy'] - HH / 2) / W
c.clip_start = 0.05
cy, sy = math.cos(CAM['yaw']), math.sin(CAM['yaw'])
F, R, U = Vector((sy, cy, 0)), Vector((cy, -sy, 0)), Vector((0, 0, 1))
a, b = math.cos(CAM['pitch']), math.sin(CAM['pitch'])
F, U = F * a + U * b, U * a - F * b
a, b = math.cos(CAM['roll']), math.sin(CAM['roll'])
R, U = R * a + U * b, U * a - R * b
o.matrix_world = Matrix(((R.x, U.x, -F.x, CAM['cx_']), (R.y, U.y, -F.y, CAM['cy_']), (R.z, U.z, -F.z, CAM['cz_']), (0, 0, 0, 1)))

scene.render.engine = 'CYCLES'
cp = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try:
        cp.compute_device_type = kind
        cp.get_devices()
        use = [d for d in cp.devices if d.type == kind]
        if use:
            for d in cp.devices:
                d.use = d.type == kind
            scene.cycles.device = 'GPU'
            print('device', kind, [d.name for d in use])
            break
    except TypeError:
        pass
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x, scene.render.resolution_y = W, HH
print('faces', sum(len(o.data.polygons) for o in scene.objects if o.type == 'MESH'))
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/room.blend')
if MODE == 'render':
    scene.render.filepath = OUT + '/render.png'
    bpy.ops.render.render(write_still=True)
if MODE in ('render', 'ids'):
    m = bpy.data.materials.new('id')
    m.use_nodes = True
    t = m.node_tree
    e, i = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeObjectInfo')
    t.links.new(i.outputs['Color'], e.inputs[0])
    t.links.new(e.outputs[0], t.nodes['Material Output'].inputs[0])
    names = [x.name for x in scene.objects if x.type == 'MESH']
    for k, n in enumerate(names):
        bpy.data.objects[n].color = (((k + 1) % 16 * 16 + 8) / 255, ((k + 1) // 16 * 16 + 8) / 255, 0, 1)
    json.dump(names, open(OUT + '/names.json', 'w'))
    scene.view_layers[0].material_override = m
    scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.pixel_filter_type = 1, False, 'BOX'
    scene.cycles.filter_width = 0.01
    scene.view_settings.view_transform = 'Raw'
    scene.render.dither_intensity = 0
    scene.render.filepath = OUT + '/ids.png'
    scene.render.image_settings.color_mode = 'RGB'
    bpy.ops.render.render(write_still=True)
