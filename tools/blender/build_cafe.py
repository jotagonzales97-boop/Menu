import bpy, bmesh, math, random, os, sys
from math import radians, pi, sin, cos, tan, atan2, log
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT_DIR = argv[0] if argv else "."
MODE = argv[1] if len(argv) > 1 else "draft"
random.seed(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
COL = scene.collection

# ------------------------------------------------------------------ helpers
def MX(v):
    return (-v[0], v[1], v[2])

def link(ob):
    COL.objects.link(ob)
    return ob

def setin(node, name, val):
    try:
        node.inputs[name].default_value = val
    except Exception:
        pass

def base_mat(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m, nt, bsdf, out

def simple_mat(name, color, rough=0.5, metal=0.0, **kw):
    m, nt, b, o = base_mat(name)
    setin(b, "Base Color", (*color, 1))
    setin(b, "Roughness", rough)
    setin(b, "Metallic", metal)
    for k, v in kw.items():
        setin(b, k.replace("_", " "), v)
    return m

def emit_mat(name, color, strength):
    m, nt, b, o = base_mat(name)
    nt.nodes.remove(b)
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    e.inputs["Strength"].default_value = strength
    nt.links.new(e.outputs["Emission"], o.inputs["Surface"])
    return m

# ---- Poly Haven (CC0) PBR textures, fetched by tools/blender/fetch_assets.py
try:
    _HERE = os.path.dirname(os.path.abspath(__file__))
except NameError:
    _HERE = os.path.join(os.getcwd(), "tools", "blender")
PH_DIR = os.environ.get("CAFE_ASSETS") or os.path.join(_HERE, "assets", "polyhaven")

def ph_find(aid, suffix, exts=("jpg", "png")):
    for res in ("2k", "1k", "4k"):
        for ext in exts:
            p = os.path.join(PH_DIR, aid, "%s_%s_%s.%s" % (aid, suffix, res, ext))
            if os.path.exists(p):
                return p
    return None

def mix_rgba(nt, blend, fac, a, b):
    """Mix node in RGBA mode. a / b are output sockets or (r, g, b) tuples. Returns the colour output."""
    n = nt.nodes.new("ShaderNodeMix")
    n.data_type = "RGBA"
    n.blend_type = blend
    n.inputs[0].default_value = fac
    for idx, v in ((6, a), (7, b)):          # RGBA A / B sockets
        if isinstance(v, bpy.types.NodeSocket):
            nt.links.new(v, n.inputs[idx])
        else:
            n.inputs[idx].default_value = (*v, 1.0)
    return n.outputs[2]

def ph_mat(name, aid, size=1.0, coord="OBJECT", uv_scale=(1.0, 1.0), rot_z=0.0, offset=(0, 0, 0),
           tint=None, recolor=None, ref_lum=0.11, rough=None, rough_gain=1.0, normal=0.6, ao=0.6,
           coat=0.0, coat_rough=0.1, sheen=0.0, sheen_tint=None, emit=None, emit_strength=0.0, pile=None):
    """Principled material from a Poly Haven texture set (diff / arm / nor_gl).

    coord OBJECT: box projection in object space, `size` = metres per texture tile (no UVs needed).
    coord UV:     flat mapping, uv_scale = tiles across the UV square.
    tint:         multiplied over the albedo.   recolor: keep only the albedo luminance, repaint it.
    emit:         glow colour, brightest where the albedo is dark (light leaking through a weave).
    """
    m, nt, b, o = base_mat(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    if coord == "UV":
        mp.inputs["Scale"].default_value = (uv_scale[0], uv_scale[1], 1.0)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    else:
        mp.inputs["Scale"].default_value = (1.0 / size,) * 3
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    mp.inputs["Rotation"].default_value = (0.0, 0.0, rot_z)
    mp.inputs["Location"].default_value = offset

    def img(suffix, srgb):
        p = ph_find(aid, suffix)
        if p is None:
            print("WARNING missing texture", aid, suffix)
            return None
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(p, check_existing=True)
        n.image.colorspace_settings.name = "sRGB" if srgb else "Non-Color"
        if coord != "UV":
            n.projection = "BOX"
            n.projection_blend = 0.2
        nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
        return n

    dif, arm, nor = img("diff", True), img("arm", False), img("nor_gl", False)
    col = dif.outputs["Color"]
    lum = None
    if recolor or emit:
        bw = nt.nodes.new("ShaderNodeRGBToBW")
        nt.links.new(col, bw.inputs["Color"])
        lum = bw.outputs["Val"]
    if recolor:
        k = nt.nodes.new("ShaderNodeMath")
        k.operation = "MULTIPLY"
        k.inputs[1].default_value = 1.0 / ref_lum
        nt.links.new(lum, k.inputs[0])
        vm = nt.nodes.new("ShaderNodeVectorMath")
        vm.operation = "SCALE"
        vm.inputs[0].default_value = recolor
        nt.links.new(k.outputs[0], vm.inputs["Scale"])
        col = vm.outputs["Vector"]
    if tint:
        col = mix_rgba(nt, "MULTIPLY", 1.0, col, tint)
    sep = None
    if arm:
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(arm.outputs["Color"], sep.inputs["Color"])
        if ao > 0:
            col = mix_rgba(nt, "MULTIPLY", ao, col, sep.outputs["Red"])
    nt.links.new(col, b.inputs["Base Color"])
    if rough is not None or sep is None:
        setin(b, "Roughness", 0.5 if rough is None else rough)
    else:
        g = nt.nodes.new("ShaderNodeMath")
        g.operation = "MULTIPLY"
        g.use_clamp = True
        g.inputs[1].default_value = rough_gain
        nt.links.new(sep.outputs["Green"], g.inputs[0])
        nt.links.new(g.outputs[0], b.inputs["Roughness"])
    if nor and normal > 0:
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = normal
        nt.links.new(nor.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    if pile:   # (noise scale, strength): fine fuzzy grain on top of the scanned normal
        oc = nt.nodes.new("ShaderNodeTexCoord")
        nz = nt.nodes.new("ShaderNodeTexNoise")
        setin(nz, "Scale", pile[0])
        setin(nz, "Detail", 8.0)
        setin(nz, "Roughness", 0.7)
        nt.links.new(oc.outputs["Object"], nz.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump")
        setin(bp, "Strength", pile[1])
        setin(bp, "Distance", 0.002)
        nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
        if nor and normal > 0:
            nt.links.new(nm.outputs["Normal"], bp.inputs["Normal"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    setin(b, "Coat Weight", coat)
    setin(b, "Coat Roughness", coat_rough)
    if sheen:
        setin(b, "Sheen Weight", sheen)
        setin(b, "Sheen Roughness", 0.35)
        setin(b, "Sheen Tint", (*(sheen_tint or (1, 1, 1)), 1))
    if emit:
        setin(b, "Emission Color", (*emit, 1))
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.clamp = True
        mr.inputs["From Min"].default_value = 0.05
        mr.inputs["From Max"].default_value = 0.55
        mr.inputs["To Min"].default_value = 1.0
        mr.inputs["To Max"].default_value = 0.1
        nt.links.new(lum, mr.inputs["Value"])
        st = nt.nodes.new("ShaderNodeMath")
        st.operation = "MULTIPLY"
        st.inputs[1].default_value = emit_strength
        nt.links.new(mr.outputs["Result"], st.inputs[0])
        nt.links.new(st.outputs[0], b.inputs["Emission Strength"])
    return m

def smooth(ob):
    try:
        ob.data.shade_smooth()
    except Exception:
        for p in ob.data.polygons:
            p.use_smooth = True

def rbox(name, loc, dim, mat, bevel=0.008, seg=3, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=MX(loc))
    o = bpy.context.object
    o.name = name
    o.scale = dim
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.rotation_euler = rot
    if bevel > 0:
        md = o.modifiers.new("Bevel", "BEVEL")
        md.width = bevel
        md.segments = seg
        md.harden_normals = True
    smooth(o)
    o.data.materials.append(mat)
    return o

def cyl(name, loc, r, h, mat, verts=48, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=MX(loc), vertices=verts)
    o = bpy.context.object
    o.name = name
    o.rotation_euler = rot
    if bevel > 0:
        md = o.modifiers.new("Bevel", "BEVEL")
        md.width = bevel
        md.segments = 3
        md.harden_normals = True
    smooth(o)
    o.data.materials.append(mat)
    return o

def sphere(name, loc, r, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=MX(loc), segments=48, ring_count=24)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    smooth(o)
    o.data.materials.append(mat)
    return o

def lathe(name, prof, loc, mat, n=56, rot=(0, 0, 0)):
    """Solid of revolution. prof = closed outline [(radius, z), ...] that starts and ends on the axis:
    outside going up, then the inside going down, so every normal points away from the material."""
    bm = bmesh.new()
    rings = [[bm.verts.new((r * cos(2 * pi * k / n), r * sin(2 * pi * k / n), z)) for k in range(n)]
             for (r, z) in prof]
    for i in range(len(prof) - 1):
        for k in range(n):
            k2 = (k + 1) % n
            try:
                bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    link(ob)
    ob.location = MX(loc)
    ob.rotation_euler = rot
    smooth(ob)
    ob.data.materials.append(mat)
    return ob

def point_at(ob, target):
    d = Vector(target) - Vector(ob.location)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

def add_light(name, kind, loc, energy, color=(1, 1, 1), size=1.0, size_y=None, target=None, spot=None):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = color
    if kind == "AREA":
        if size_y:
            ld.shape = "RECTANGLE"
            ld.size = size
            ld.size_y = size_y
        else:
            ld.shape = "SQUARE"
            ld.size = size
    elif kind in ("POINT", "SPOT"):
        ld.shadow_soft_size = size
    if kind == "SPOT" and spot:
        ld.spot_size = radians(spot)
        ld.spot_blend = 0.8
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.location = MX(loc)
    if target:
        point_at(ob, MX(target))
    return ob

def parent_to(child, parent):
    child.parent = parent

# ------------------------------------------------------------------ dimensions
WALL_H = 3.6
TZ = 0.77                # table top height
TABLE_C = (0.00, 0.52)  # table centre (x, y)

# ------------------------------------------------------------------ materials
# Poly Haven ids used (all CC0): white_stucco, dark_wooden_planks, velour_velvet, leather_white,
# smoked_walnut_veneer, natural_walnut_veneer, hessian_230 + HDRI comfy_cafe.
TILE = 1.2   # metres per stucco tile
STUCCO_TINT = (1.12, 1.15, 1.22)   # cool white, as in the photo
M_wall = ph_mat("MAT_Pared", "white_stucco", coord="UV", uv_scale=(7 / TILE, WALL_H / TILE),
                tint=STUCCO_TINT, normal=0.45, ao=0.0)
M_wall_side = ph_mat("MAT_ParedLateral", "white_stucco", coord="UV", uv_scale=(4.2 / TILE, WALL_H / TILE),
                     tint=STUCCO_TINT, normal=0.45, ao=0.0)
M_ceil = ph_mat("MAT_Techo", "white_stucco", coord="UV", uv_scale=(7 / TILE, 4.2 / TILE),
                tint=(1.1, 1.1, 1.15), normal=0.3, ao=0.0)
M_floor = ph_mat("MAT_Piso", "dark_wooden_planks", coord="UV", uv_scale=(7 / 1.4, 4.2 / 1.4),
                 tint=(2.3, 1.7, 1.15), rough_gain=0.6, normal=0.8, coat=0.25, coat_rough=0.2)
M_black = simple_mat("MAT_NegroMate", (0.025, 0.025, 0.028), 0.38, 0.0)
M_pillarL = simple_mat("MAT_PilarMarco", (0.03, 0.03, 0.032), 0.3, Coat_Weight=0.3)
M_pillarR = simple_mat("MAT_PilarVerde", (0.012, 0.05, 0.025), 0.3, Coat_Weight=0.3)
M_ledY = emit_mat("MAT_LEDcalido", (1.0, 0.62, 0.12), 30)
M_ledG = emit_mat("MAT_LEDverde", (0.35, 1.0, 0.25), 10)
# green channel-tufted velvet: Poly Haven velour pile, repainted green keeping its luminance
M_velvet = ph_mat("MAT_Terciopelo", "velour_velvet", size=0.2, recolor=(0.075, 0.15, 0.04), rough=0.9,
                  normal=1.6, ao=0.8, sheen=1.0, sheen_tint=(0.42, 0.62, 0.22), pile=(1200, 0.9))
M_darkfab = ph_mat("MAT_BaseVerde", "velour_velvet", size=0.45, recolor=(0.03, 0.065, 0.02),
                   normal=0.7, ao=0.5, sheen=0.6, sheen_tint=(0.2, 0.4, 0.15))
M_cream = ph_mat("MAT_CojinCrema", "leather_white", size=0.5, tint=(1.25, 1.2, 0.95),
                 rough_gain=0.9, normal=0.8, ao=0.5, coat=0.08)
M_tableWood = ph_mat("MAT_MesaMadera", "smoked_walnut_veneer", size=1.0, rot_z=pi / 2,   # grain along the table
                     tint=(0.50, 0.28, 0.14), rough_gain=0.8, normal=0.5, ao=0.4, coat=0.45, coat_rough=0.16)
M_shelf = ph_mat("MAT_Repisa", "smoked_walnut_veneer", size=0.8, tint=(0.5, 0.32, 0.19),
                 rough_gain=0.8, normal=0.5, ao=0.4, coat=0.3, coat_rough=0.1)
# glossy black calligraphy (reads black, not brown, in the photo)
M_text = simple_mat("MAT_TextoNegro", (0.018, 0.018, 0.02), 0.42, 0.0, Coat_Weight=0.12)
M_soil = simple_mat("MAT_Tierra", (0.02, 0.014, 0.01), 0.95)
M_stem = simple_mat("MAT_Tallo", (0.13, 0.17, 0.05), 0.5)
M_pot = simple_mat("MAT_MacetaNegra", (0.03, 0.03, 0.033), 0.32, 0.0, Coat_Weight=0.4)
M_glass = simple_mat("MAT_Vidrio", (0.93, 0.98, 0.95), 0.03, 0.0, Transmission_Weight=1.0, IOR=1.5)
M_chrome = simple_mat("MAT_Cromo", (0.85, 0.85, 0.87), 0.12, 1.0)
M_porcelain = simple_mat("MAT_Porcelana", (0.80, 0.79, 0.76), 0.12, 0.0, Coat_Weight=0.5, Coat_Roughness=0.03)
M_coffee = simple_mat("MAT_Cafe", (0.12, 0.06, 0.03), 0.25)
M_card = simple_mat("MAT_Carta", (0.82, 0.8, 0.74), 0.8)
M_paper = simple_mat("MAT_Papel", (0.88, 0.82, 0.66), 0.92)
M_cover = simple_mat("MAT_TapaLibro", (0.10, 0.045, 0.03), 0.55, 0.0, Coat_Weight=0.2)
M_ink = simple_mat("MAT_Tinta", (0.02, 0.02, 0.025), 0.6)
M_bulb = emit_mat("MAT_Foco", (1.0, 0.72, 0.38), 120)
M_wire = simple_mat("MAT_Cable", (0.015, 0.015, 0.015), 0.5)

def noise_bump(m, scale, strength, distance=0.001, detail=4.0):
    """Adds a fine procedural bump to an existing simple material (grain, soil, paper fibres)."""
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    setin(nz, "Scale", scale)
    setin(nz, "Detail", detail)
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    bp = nt.nodes.new("ShaderNodeBump")
    setin(bp, "Strength", strength)
    setin(bp, "Distance", distance)
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])

M_salt = simple_mat("MAT_Sal", (0.86, 0.86, 0.84), 0.85)
noise_bump(M_salt, 1400, 1.0, 0.0006, 3.0)          # grainy crystals
noise_bump(M_soil, 700, 1.0, 0.002, 6.0)
M_napkin = simple_mat("MAT_Servilleta", (0.84, 0.82, 0.78), 0.92, 0.0, Subsurface_Weight=0.08)
noise_bump(M_napkin, 260, 0.35, 0.0008, 5.0)        # paper fibres

def leaf_mat():
    """Slender leaf: darker base to lighter tip along the leaf (UV v), slight translucency."""
    m, nt, b, o = base_mat("MAT_Hoja")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sp = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["UV"], sp.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.035, 0.14, 0.02, 1)
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = (0.10, 0.31, 0.045, 1)
    nt.links.new(sp.outputs["Y"], ramp.inputs["Fac"])
    oc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    setin(nz, "Scale", 28)
    nt.links.new(oc.outputs["Object"], nz.inputs["Vector"])
    var = nt.nodes.new("ShaderNodeMath")
    var.operation = "MULTIPLY_ADD"
    var.inputs[1].default_value = 0.45
    var.inputs[2].default_value = 0.8
    nt.links.new(nz.outputs["Fac"], var.inputs[0])
    mx = nt.nodes.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    mx.blend_type = "MULTIPLY"
    mx.inputs[0].default_value = 1.0
    nt.links.new(ramp.outputs["Color"], mx.inputs[6])
    nt.links.new(var.outputs[0], mx.inputs[7])
    nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    setin(b, "Roughness", 0.42)
    setin(b, "Subsurface Weight", 0.2)
    setin(b, "Subsurface Scale", 0.004)
    return m
M_leaf = leaf_mat()

# ------------------------------------------------------------------ room shell
# wall (y = 0, facing +Y)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, WALL_H / 2))
wall = bpy.context.object
wall.name = "Pared"
wall.scale = (7, WALL_H, 1)
wall.rotation_euler = (pi / 2, 0, 0)
wall.data.materials.append(M_wall)
# wall normal must face +Y: plane normal +Z rotated +90 about X -> -Y, so flip
wall.rotation_euler = (-pi / 2, 0, 0)

# floor
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 1.8, 0))
fl = bpy.context.object
fl.name = "Piso"
fl.scale = (7, 4.2, 1)
fl.data.materials.append(M_floor)

# ceiling
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 1.8, WALL_H))
ce = bpy.context.object
ce.name = "Techo"
ce.scale = (7, 4.2, 1)
ce.rotation_euler = (pi, 0, 0)
ce.data.materials.append(M_ceil)

# ceiling beam (white)
rbox("Viga", (0.3, 0.38, WALL_H - 0.17), (4.5, 0.75, 0.34), simple_mat("MAT_Viga", (0.8, 0.8, 0.83), 0.9), 0.01)

# side walls (give bounce light / enclose)
bpy.ops.mesh.primitive_plane_add(size=1, location=(3.5, 1.8, WALL_H / 2))
sw = bpy.context.object
sw.name = "Pared_izq"
sw.scale = (4.2, WALL_H, 1)
sw.rotation_euler = (pi / 2, 0, pi / 2)
sw.data.materials.append(M_wall_side)
sw.rotation_euler = (pi / 2, 0, -pi / 2)

# far wall (design x = +3.0): closes the view when the camera looks across the table toward the banquette
bpy.ops.mesh.primitive_plane_add(size=1, location=(-3.0, 1.8, WALL_H / 2))
sw3 = bpy.context.object
sw3.name = "Pared_der"
sw3.scale = (4.2, WALL_H, 1)
sw3.rotation_euler = (pi / 2, 0, -pi / 2)
sw3.data.materials.append(M_wall_side)

# ------------------------------------------------------------------ pillars with LED
def pillar(name, x0, x1, mat_frame, mat_led, led_x, led_w=0.014, depth=0.11, ribs=(0.06, 0.22, 0.38, 0.62, 0.96)):
    cx = (x0 + x1) / 2
    w = x1 - x0
    rbox(name + "_marco", (cx, depth / 2, WALL_H / 2), (w, depth, WALL_H), mat_frame, 0.004, 2)
    # recessed inner plate
    rbox(name + "_placa", (cx, depth + 0.002, WALL_H / 2), (w * 0.62, 0.006, WALL_H - 0.06), M_black, 0.001, 1)
    ledo = rbox(name + "_LED", (led_x, depth + 0.008, WALL_H / 2), (led_w, 0.004, WALL_H - 0.12), mat_led, 0.0005, 1)
    # slatted frame: thin vertical ribs standing proud of the plate, stepped tops (notches) like the photo
    for j, fx in enumerate(ribs):
        h = WALL_H - (0.05, 0.085, 0.05, 0.075, 0.05)[j % 5]
        rbox("%s_costilla_%d" % (name, j), (x0 + fx * w, depth + 0.02, h / 2), (0.011, 0.04, h), mat_frame, 0.002, 2)
    return ledo

pillar("PilarIzq", -1.32, -0.99, M_pillarL, M_ledY, -1.055)
pillar("PilarDer", 1.68, 1.82, M_pillarR, M_ledG, 1.75, 0.01, 0.09, ribs=(0.08, 0.92))

# ------------------------------------------------------------------ world map
def miller(lon, lat, R):
    la = radians(max(min(lat, 85), -85))
    y = 1.25 * log(tan(pi / 4 + 0.4 * la))
    return (radians(lon) * R, y * R)

LAND = {
 "NorteAmerica": [(-168,66),(-162,70),(-156,71.3),(-141,69.6),(-128,70),(-115,68),(-108,68),(-96,68.5),(-88,69),(-82,69),(-85,66),(-90,64),(-94,60),(-92,57),(-85,55),(-80,52),(-79,57),(-77,62),(-72,62.5),(-65,60),(-62,57),(-56,52),(-60,50),(-66,49),(-64,46),(-61,45.5),(-66,44),(-70,43.5),(-70,41.7),(-74,40.5),(-76,37),(-76,35),(-81,31),(-80,27),(-80.5,25.2),(-82,26.5),(-83,29.5),(-86,30.3),(-89,30.2),(-90,29),(-94,29.5),(-97,27.5),(-97.5,24),(-97.8,22),(-96,19),(-94.5,18.2),(-91,18.7),(-90.5,21),(-87,21.5),(-87.5,18),(-88.5,16),(-84,15.8),(-83.3,12),(-83.5,10),(-80,9),(-77.5,8.5),(-79,7.5),(-81.8,8.2),(-85.5,10),(-87.5,13),(-91.5,14),(-94.5,16),(-98,16),(-103,18.5),(-105.5,20.5),(-106,23),(-109,25.5),(-112.5,29),(-114.7,31.7),(-114,29),(-112,25),(-110.5,24.5),(-111,26),(-114,28.5),(-115.5,30.5),(-117.2,32.6),(-120.5,34.5),(-122.5,37.5),(-124,40.5),(-124.5,43),(-124,46.5),(-124.5,48.3),(-123,49),(-127,51),(-130,54),(-133,57),(-137,59),(-141,60),(-148,60.5),(-152,59),(-158,56.5),(-163,55),(-158,58),(-162,59.5),(-165,61),(-166,64)],
 "Groenlandia": [(-73,78),(-60,82),(-30,83.5),(-20,80),(-18,76),(-21,72),(-25,69),(-33,68),(-40,65),(-43,60),(-48,61),(-53,66),(-55,70),(-62,76)],
 "Baffin": [(-80,73),(-72,71.5),(-62,67),(-65,63),(-72,63.5),(-78,64.5),(-86,66.5),(-80,70)],
 "ArchipielagoArtico": [(-120,72),(-105,73),(-95,76),(-85,77),(-78,76),(-90,74),(-100,71),(-115,70)],
 "Terranova": [(-59.3,47.6),(-56,51.5),(-53,47),(-55,46.8)],
 "Cuba": [(-84.9,21.9),(-82,23.1),(-77.5,21.8),(-74.1,20.2),(-77.5,19.9),(-80,21.5)],
 "LaEspanola": [(-74.4,18.4),(-72,19.9),(-68.4,18.6),(-71,17.8)],
 "SudAmerica": [(-77.5,8.0),(-72,12),(-67,10.5),(-62,10.7),(-60,8.5),(-55,6),(-51,4.5),(-50,1.5),(-48,-1),(-44,-2.5),(-40,-3),(-35,-5.5),(-35,-9),(-37.5,-12.5),(-39,-17),(-41,-22),(-45,-23.5),(-48.5,-26),(-49,-29),(-53,-34),(-57,-35),(-57.5,-38),(-62,-39),(-62.5,-41),(-65,-41),(-64.5,-43),(-67.5,-46),(-66,-48),(-69,-51),(-68.5,-53),(-66,-55),(-72,-54),(-75.5,-50),(-74,-44),(-73.5,-38),(-71.5,-30),(-70.5,-22),(-70.3,-18.5),(-76,-14),(-79,-8),(-81,-5),(-80,-2),(-80.5,0),(-78.5,2),(-77.5,6)],
 "Africa": [(-9.5,32),(-6,35.8),(0,35.5),(10,37),(11,33.5),(15,32.5),(20,32),(24,32),(32,31.2),(32.6,29.8),(34,27),(36,23.5),(38,18),(41,14),(43,12),(51,11.8),(48,5),(43,0),(40,-4),(39,-8),(40.5,-15),(35,-20),(35.5,-24),(32.5,-26.5),(32.8,-28.5),(28,-33),(25,-34),(20,-34.8),(18,-32),(16,-28),(14.5,-22),(12,-17),(13.5,-11),(12.5,-6),(9,-1),(9.5,3.8),(6,4.3),(3,6.3),(-2,5),(-7.5,4.4),(-13,8),(-15,11.5),(-17,14.7),(-16.5,19.5),(-14,22.5),(-13,27),(-10,29.5)],
 "Madagascar": [(44,-25),(47,-25),(50,-15),(49.5,-12),(47,-15),(44,-19)],
 "Eurasia": [(-9,37),(-9,43),(-1.5,43.5),(-1.5,46),(-4.5,48.5),(2,51),(4.5,53),(8.5,54),(8,57),(10.5,57.5),(10,55),(12,54.3),(19,54.5),(21,57),(24,59),(30,60),(23,60),(21.5,63),(25,65.5),(21,66),(17,62),(19,60),(16,56.5),(13,55.5),(11,59),(6,58),(5,62),(11,64.5),(15,68.5),(20,70),(26,71),(31,70),(40,67),(33,66),(41,66),(44,68),(54,68.5),(60,69),(68,69),(73,67),(78,72),(88,75),(100,77),(112,74),(130,72),(142,72.5),(152,71),(165,69.5),(180,69),(180,65),(172,64),(178,62),(165,60),(162,57),(156,51),(156,57),(160,61),(150,59),(142,59),(137,54),(141,53),(140,48),(135,43),(130,42.5),(129,39.5),(126,37),(126.5,34.5),(129,35),(129.5,37),(128,40),(125,39.5),(121.5,39),(121,41),(118,39),(122,37),(119,35),(121,32),(122,30),(120,26),(116,23),(110,21.5),(108,21.5),(106,19),(109,15),(109,12),(105,9),(104.5,10.5),(101,13),(100,10),(103,5),(103.5,1.5),(100.5,3),(98,8),(98.5,13),(97.5,17),(94,18),(93.5,22),(91,22.5),(87,21.5),(86,20),(80,15.5),(80,10),(77.5,8),(76,10),(73,16),(72.5,21),(70,21),(67,24.5),(62,25),(57,25.5),(56.5,27),(52,28),(50,30),(48,30),(48.5,28),(51,25),(51.5,24),(54,24),(56,26),(56.5,24.5),(59.5,22.5),(57,19),(52,16),(45,13),(43,15),(42.5,17),(39,21.5),(35.5,28),(34.5,29),(34.5,31.5),(35.5,34),(36,36.5),(32,36.2),(28,36.5),(27,38.5),(26.5,40),(29,41),(31,41),(35,42),(38,41),(41.5,41.5),(41.5,43),(37.5,45),(35,45),(33,44.5),(32,46),(30,45.5),(28.5,43.5),(28,41.8),(26,40.5),(24,40),(23,38),(22,36.5),(21,38.5),(19.5,41.5),(18,42.5),(13.5,45.5),(12.5,44.5),(16,41.5),(18.5,40),(16,38),(15.7,40),(12,42),(10,44),(7.5,43.7),(3,43.2),(3.2,41.8),(0,39),(-0.5,38),(-2,36.7),(-5.5,36)],
 "GranBretana": [(-5.5,50),(1.5,51),(1.7,52.8),(0,53.5),(-1.5,55.5),(-2,57.5),(-4,57.8),(-3.5,58.6),(-5,58.6),(-6,56.5),(-5,55),(-3,54.8),(-3.2,53.5),(-5,52),(-4.5,51.5),(-3,51.2)],
 "Irlanda": [(-10,51.8),(-6,52),(-6,54.5),(-8,55.3),(-10,54)],
 "Islandia": [(-24,65.5),(-22,66.3),(-15,66.3),(-14,65),(-18,63.4),(-22.5,63.8)],
 "NovayaZemlya": [(52,71),(57,70.5),(69,76.5),(60,76.2)],
 "Honshu": [(130.5,33.5),(132,35.5),(136,36),(137,37.5),(140,40),(141.5,41),(142,39.5),(141,36),(139.8,35),(137,34.6),(135,33.8),(132,33.8)],
 "Hokkaido": [(140,42),(141.5,45.4),(145.5,43.3),(143,42)],
 "Sakhalin": [(142,46),(143.5,49),(143,54),(142,53)],
 "Taiwan": [(120.2,23),(121.5,25),(122,24.5),(121,22)],
 "SriLanka": [(80,9.5),(82,7.5),(81,6),(80,6.5)],
 "Sumatra": [(95.5,5.5),(98,4),(104,-1.5),(106,-3),(105.5,-5.8),(102,-4),(98,0.5)],
 "Java": [(105.5,-6.5),(108,-6.5),(111,-6.6),(114.5,-7.8),(108,-7.8)],
 "Borneo": [(109,1.5),(111,2),(115,5),(117,7),(119,5),(118,1),(116,-3.5),(112,-3.3),(110,-2)],
 "Sulawesi": [(119.5,-5),(120.5,-2.5),(119.8,0.8),(124.5,1.5),(121,-1),(122.5,-4.5),(121,-3)],
 "NuevaGuinea": [(131,-0.8),(135,-3.2),(138,-1.8),(141,-2.7),(145,-5),(147.5,-6),(150,-10.5),(147,-10),(143,-9),(141,-9.2),(138,-8),(137,-5),(133,-4)],
 "Luzon": [(120,18.5),(122.2,18.5),(122,14),(124,13),(121,13.5),(120,16)],
 "Mindanao": [(122,7),(126,7.5),(126,6),(124,6)],
 "Australia": [(113,-22),(114,-26),(115,-34),(118,-35),(123,-34),(126,-32.5),(131,-31.5),(134,-33),(138,-35),(139,-37),(141,-38),(145,-38.8),(148.5,-37.8),(150,-37),(153,-32),(153.5,-28),(153,-25),(149,-21),(146,-19),(145.5,-15),(143.5,-14),(142.5,-10.7),(141.5,-13),(141,-17),(139,-17.3),(136,-15.5),(137,-12),(132,-11.3),(130,-12.5),(129,-15),(126,-14),(122,-17.5),(121,-19.5),(117,-20.5)],
 "Tasmania": [(145,-41),(148,-41),(147.5,-43.5),(146,-43.5)],
 "NZnorte": [(172.7,-34.5),(175,-37),(178,-37.7),(176,-39.5),(175,-41.5),(174,-39.5),(173.8,-36.5)],
 "NZsur": [(172.7,-40.5),(174.3,-41.3),(171,-44.5),(170.5,-46),(166.5,-46),(168,-44)],
 "Antartida": [(-178,-71),(-150,-72),(-120,-73),(-100,-71),(-80,-68),(-72,-64.5),(-62,-65),(-64,-70),(-60,-74),(-30,-77),(0,-72),(30,-70),(60,-68),(90,-67),(120,-67),(150,-69),(170,-71),(178,-74),(150,-78),(100,-79),(50,-80),(0,-80),(-50,-80),(-100,-79),(-150,-78),(-178,-76)],
}

MAP_W = 1.85                                  # metres, lon -170..180
R = MAP_W / radians(350)
MAP_CENTER = (0.62, 0.0, 1.78)                # on the wall (x, y, z)
map_root = bpy.data.objects.new("Mapa_Mundi", None)
link(map_root)
map_root.location = MX(MAP_CENTER)
map_root.rotation_euler = (pi / 2, 0, pi)
off_x = radians(5) * R   # centre longitude 5E
# dark walnut (Poly Haven natural_walnut_veneer, darkened + warmed): a few grain offsets so
# neighbouring continents do not share the same cut of wood
MAP_WOODS = [
    ph_mat("MAT_MapaNogal_%d" % j, "natural_walnut_veneer", size=0.6, rot_z=j * 0.7,
           offset=(0.13 * j, 0.31 * j, 0.0), tint=(0.42 + 0.03 * (j % 3), 0.26, 0.17),
           rough_gain=0.8, normal=0.8, ao=0.5, coat=0.25, coat_rough=0.15)
    for j in range(5)
]

for i, (nm, pts) in enumerate(LAND.items()):
    cu = bpy.data.curves.new(nm, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    thick = 0.022 if nm in ("NorteAmerica", "SudAmerica", "Africa", "Eurasia", "Australia", "Groenlandia") else 0.016
    cu.extrude = thick / 2
    cu.bevel_depth = 0.0012
    cu.bevel_resolution = 1
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for k, (lo, la) in enumerate(pts):
        x, y = miller(lo, la, R)
        sp.points[k].co = (x - off_x, y, 0, 1)
    sp.use_cyclic_u = True
    ob = bpy.data.objects.new(nm, cu)
    link(ob)
    parent_to(ob, map_root)
    ob.location = (0, 0, random.uniform(0.001, 0.007))   # local -Z == toward camera? (see below)
    cu.materials.append(MAP_WOODS[i % len(MAP_WOODS)])

# ------------------------------------------------------------------ calligraphy text
font_path = "C:/Windows/Fonts/ITCEDSCR.TTF"
tcu = bpy.data.curves.new("Texto", "FONT")
tcu.body = "Aquí los Idiomas se mezclan\nlas Culturas se abrazan,\ny el Café nos conecta."
try:
    tcu.font = bpy.data.fonts.load(font_path)
    tcu.font_bold = tcu.font
except Exception as ex:
    print("font fail", ex)
tcu.size = 0.2
tcu.align_x = "RIGHT"
tcu.space_line = 0.85
tcu.extrude = 0.010
tcu.bevel_depth = 0.0007
tcu.materials.append(M_text)
tob = bpy.data.objects.new("Texto_pared", tcu)
link(tob)
tob.rotation_euler = (pi / 2, 0, pi)
bpy.context.view_layer.update()
dimx = tob.dimensions.x
tcu.size = tcu.size * (2.30 / max(dimx, 1e-3))
bpy.context.view_layer.update()
tob.location = MX((1.55, 0.016, 3.12))

# ------------------------------------------------------------------ pendant wicker lamp
LAMP = (-0.30, 0.30, 1.75)   # rim centre
prof = [(0.215, 0.0), (0.217, 0.03), (0.207, 0.07), (0.185, 0.12), (0.152, 0.17), (0.115, 0.22), (0.078, 0.265), (0.042, 0.30), (0.015, 0.318), (0.0, 0.324)]
bm = bmesh.new()
N = 72
rings = []
for (r, z) in prof:
    ring = []
    for k in range(N):
        a = 2 * pi * k / N
        ring.append(bm.verts.new((r * cos(a), r * sin(a), z)))
    rings.append(ring)
uvl = bm.loops.layers.uv.new("UVMap")
for i in range(len(prof) - 1):
    for k in range(N):
        f = bm.faces.new((rings[i][k], rings[i][(k + 1) % N], rings[i + 1][(k + 1) % N], rings[i + 1][k]))
        v0, v1 = i / (len(prof) - 1), (i + 1) / (len(prof) - 1)
        for lp, uv in zip(f.loops, ((k / N, v0), ((k + 1) / N, v0), ((k + 1) / N, v1), (k / N, v1))):
            lp[uvl].uv = uv
me = bpy.data.meshes.new("LamparaMesh")
bm.to_mesh(me)
bm.free()
lamp = bpy.data.objects.new("Lampara_mimbre", me)
link(lamp)
lamp.location = MX(LAMP)
smooth(lamp)
md = lamp.modifiers.new("Solid", "SOLIDIFY")
md.thickness = 0.006
md.offset = 0
# woven jute/straw: Poly Haven hessian_230, tinted straw-orange; the bulb's light glows through the gaps
# (UV u wraps around: ~1.36 m of circumference / 0.25 m tile, v = 0.33 m of height)
M_lamp = ph_mat("MAT_Lampara", "hessian_230", coord="UV", uv_scale=(3.4, 0.9), tint=(0.78, 0.42, 0.07),
                rough_gain=1.0, normal=1.6, ao=0.9, emit=(1.0, 0.45, 0.05), emit_strength=0.8)
lamp.data.materials.append(M_lamp)
# wire + bulb
cyl("Cable_lampara", (LAMP[0], LAMP[1], (LAMP[2] + 0.32 + WALL_H) / 2), 0.0018, WALL_H - LAMP[2] - 0.32, M_wire, 8)
sphere("Foco", (LAMP[0], LAMP[1], LAMP[2] + 0.08), 0.032, M_bulb)
add_light("Luz_lampara", "POINT", (LAMP[0], LAMP[1], LAMP[2] + 0.05), 18, (1.0, 0.62, 0.28), 0.04)
add_light("Luz_lampara_abajo", "SPOT", (LAMP[0], LAMP[1], LAMP[2] + 0.03), 22, (1.0, 0.6, 0.25), 0.05,
          target=(LAMP[0], LAMP[1], 0.0), spot=110)

# ------------------------------------------------------------------ layout (design coords)
# +x = image right, wall with the map at y = 0, floor z = 0.  Positions follow the reference photo:
#  - the long table stands by the left LED pillar and runs from the wall toward the camera;
#  - the green banquette is right of it, its channelled back toward the right/camera side and its
#    cream seat facing the table (so it faces left);
#  - a small wall shelf with a cup sits at the right, beside the green pillar.
# Items on the table keep the positions agreed before (salt / plant / napkins row + open book).
SIDE_X = 0.40                          # outer face of the banquette back
BANQ_Y0, BANQ_Y1 = 0.05, 1.65
SEAT_X0, SEAT_X1 = -0.26, 0.24         # seat front .. seat back (back rolls: SEAT_X1 .. SIDE_X)
TBL_L, TBL_W = 1.30, 0.64
TBL_Y0 = 0.12
TBL_X1 = -0.33                         # table edge facing the banquette
TBL_X0 = TBL_X1 - TBL_W
cx, cy = (TBL_X0 + TBL_X1) / 2, TBL_Y0 + TBL_L / 2

def ty(t):   # t: 0 = end next to the map wall, 1 = far end
    return TBL_Y0 + t * TBL_L

def tx(f):   # f: 0 = banquette edge, 1 = aisle edge
    return TBL_X1 - f * TBL_W

# ------------------------------------------------------------------ banquette (green velvet) + cream seat
by = (BANQ_Y0 + BANQ_Y1) / 2
bl = BANQ_Y1 - BANQ_Y0
rbox("Banqueta_base", ((SEAT_X0 + SIDE_X) / 2, by, 0.20), (SIDE_X - SEAT_X0, bl, 0.40), M_darkfab, 0.02)
rbox("Banqueta_asiento", ((SEAT_X0 + SEAT_X1) / 2, by, 0.445), (SEAT_X1 - SEAT_X0, bl - 0.02, 0.095), M_cream, 0.035, 4)
# dark backing board so the seams between the channels read as shadow, then 9 tall padded channels
rbox("Banqueta_fondo", ((SEAT_X1 + SIDE_X) / 2, by, 0.78), (SIDE_X - SEAT_X1 - 0.03, bl - 0.01, 0.76), M_darkfab, 0.01, 2)
nrolls = 9
rw = bl / nrolls
back_cx = (SEAT_X1 + SIDE_X) / 2
for i in range(nrolls):
    yy = BANQ_Y0 + rw * (i + 0.5)
    rbox("Banqueta_rollo_%d" % i, (back_cx, yy, 0.81), (SIDE_X - SEAT_X1, rw - 0.006, 0.82), M_velvet, 0.075, 10)

# ------------------------------------------------------------------ table (long, parallel to the banquette)
rbox("Mesa_tapa", (cx, cy, TZ - 0.02), (TBL_W, TBL_L, 0.04), M_tableWood, 0.006, 3)
for k, t in enumerate((0.22, 0.78)):
    cyl("Mesa_pie_%d" % k, (cx, ty(t), (TZ - 0.04) / 2), 0.035, TZ - 0.04, M_black, 32)
    cyl("Mesa_base_%d" % k, (cx, ty(t), 0.01), 0.22, 0.02, M_black, 48, bevel=0.004)

# ---------- small wall shelf at the right (reference photo): coffee cup on a saucer + a menu card
SH_TOP = 0.78
rbox("Repisa", (1.435, 0.13, SH_TOP - 0.015), (0.47, 0.26, 0.03), M_shelf, 0.004, 2)
for k, bx in enumerate((1.28, 1.60)):
    rbox("Repisa_soporte_%d" % k, (bx, 0.12, SH_TOP - 0.065), (0.02, 0.2, 0.07), M_black, 0.002, 2)
CUP = (1.54, 0.15)
lathe("Plato", [(0, 0), (0.044, 0), (0.046, 0.003), (0.072, 0.011), (0.0745, 0.0155), (0.0725, 0.0155),
                (0.0705, 0.0115), (0.044, 0.0045), (0, 0.0045)], (CUP[0], CUP[1], SH_TOP), M_porcelain)
lathe("Taza", [(0, 0), (0.025, 0), (0.0275, 0.004), (0.030, 0.012), (0.036, 0.034), (0.042, 0.056),
               (0.0435, 0.066), (0.0428, 0.0685), (0.0408, 0.0685), (0.0398, 0.064), (0.0335, 0.034),
               (0.0275, 0.014), (0, 0.01)], (CUP[0], CUP[1], SH_TOP + 0.0045), M_porcelain)
cyl("Cafe_taza", (CUP[0], CUP[1], SH_TOP + 0.0045 + 0.058), 0.0392, 0.002, M_coffee, 40)
bpy.ops.mesh.primitive_torus_add(major_radius=0.0155, minor_radius=0.0038, major_segments=32, minor_segments=12,
                                 location=MX((CUP[0] + 0.047, CUP[1], SH_TOP + 0.0045 + 0.038)),
                                 rotation=(pi / 2, 0, 0))
handle = bpy.context.object
handle.name = "Taza_asa"
handle.scale = (1.0, 1.0, 1.25)
smooth(handle)
handle.data.materials.append(M_porcelain)
# menu card standing against the wall (front face toward +y)
rbox("Carta_marco", (1.32, 0.065, SH_TOP + 0.085), (0.125, 0.006, 0.17), M_card, 0.002, 2)
for k, ln in enumerate((0.085, 0.07, 0.085, 0.05, 0.08)):
    rbox("Carta_linea_%d" % k, (1.275 + ln / 2, 0.0684, SH_TOP + 0.13 - k * 0.022),
         (ln, 0.0008, 0.0035), M_ink, 0, 1)

# ---------- book (open notebook placeholder): spine across the table, diamond page toward the wall
K = 1.4
book = bpy.data.objects.new("Libro_Cuaderno", None)
link(book)
book.location = MX((tx(0.67), ty(0.48), TZ))
book.rotation_euler = (0, 0, -radians(94))   # design +94 deg; world is mirrored in x, so the sign flips
def child(o):
    parent_to(o, book)
    return o
child(rbox("Libro_tapa", (0, 0, 0.004), (0.33 * K, 0.235 * K, 0.008), M_cover, 0.004, 2))
pl = rbox("Libro_pagIzq", (-0.077 * K, 0, 0.0155), (0.15 * K, 0.215 * K, 0.014), M_paper, 0.002, 2, rot=(0, radians(2.0), 0))
pr = rbox("Libro_pagDer", (0.077 * K, 0, 0.0155), (0.15 * K, 0.215 * K, 0.014), M_paper, 0.002, 2, rot=(0, radians(-2.0), 0))
child(pl); child(pr)
# diamond on the page toward the wall (design local -x == world-local +x because of the mirror)
dc = bpy.data.curves.new("Rombo", "CURVE")
dc.dimensions = "3D"
dc.bevel_depth = 0.0010
sp = dc.splines.new("POLY")
sp.points.add(3)
for k, (px, py) in enumerate([(0, 0.052 * K), (0.034 * K, 0), (0, -0.052 * K), (-0.034 * K, 0)]):
    sp.points[k].co = (px, py, 0, 1)
sp.use_cyclic_u = True
do = bpy.data.objects.new("Libro_rombo", dc)
link(do)
dc.materials.append(M_ink)
do.location = (0.077 * K, 0, 0.0245)
child(do)
for k, ln in enumerate([0.108, 0.1, 0.108, 0.06]):
    yy = (0.07 - k * 0.04) * K
    child(rbox("Libro_linea_%d" % k, ((0.077 - (0.108 - ln) / 2) * K, yy, 0.0242), (ln * K, 0.0018, 0.0008), M_ink, 0, 1))

PLACE_BOOK = os.environ.get("BOOK", "0") == "1"
focus = bpy.data.objects.new("Cuaderno_foco", None)
link(focus)
focus.location = MX((tx(0.67), ty(0.48), TZ + 0.015))
focus.empty_display_size = 0.05
if not PLACE_BOOK:
    for ob in [o for o in bpy.data.objects if o.parent == book] + [book]:
        bpy.data.objects.remove(ob, do_unlink=True)

# ---------- salt shaker (nearest the map wall): glass body full of salt + perforated chrome cap
sx, sy = tx(0.31), ty(0.22)
lathe("Salero_vidrio", [(0, 0), (0.0205, 0), (0.0235, 0.004), (0.0248, 0.012), (0.0248, 0.056), (0.0232, 0.0625),
                        (0.0215, 0.066), (0.0188, 0.066), (0.0195, 0.0615), (0.0215, 0.0565), (0.0215, 0.0125),
                        (0.0185, 0.0065), (0, 0.0065)], (sx, sy, TZ), M_glass)
lathe("Salero_sal", [(0, 0.0065), (0.0187, 0.0065), (0.0204, 0.0125), (0.0204, 0.0485), (0.0135, 0.0525),
                     (0.006, 0.0518), (0, 0.0538)], (sx, sy, TZ), M_salt)
lathe("Salero_tapa", [(0, 0.0762), (0.0185, 0.0762), (0.0232, 0.0748), (0.0254, 0.0715), (0.0258, 0.059),
                      (0.0252, 0.0575), (0.0232, 0.0575), (0.0232, 0.0602), (0.0222, 0.0655), (0.0215, 0.0662),
                      (0, 0.0662)], (sx, sy, TZ), M_chrome)
for k in range(7):   # shaker holes
    a = 2 * pi * k / 6
    rr = 0.0105 if k < 6 else 0.0
    cyl("Salero_hoyo_%d" % k, (sx + rr * cos(a), sy + rr * sin(a), TZ + 0.0763), 0.0021, 0.0008, M_black, 12)

# ---------- plant (bamboo-palm look): black pot, slender canes that arch outward, narrow drooping leaflets
px_, py_ = tx(0.31), ty(0.45)
lathe("Maceta", [(0, 0), (0.037, 0), (0.0395, 0.004), (0.0495, 0.085), (0.0515, 0.0895), (0.0515, 0.09),
                 (0.0495, 0.09), (0.0478, 0.0885), (0.0465, 0.084), (0.036, 0.008), (0, 0.006)], (px_, py_, TZ), M_pot)
cyl("Tierra", (px_, py_, TZ + 0.074), 0.0455, 0.008, M_soil, 32)
Z_UP = Vector((0, 0, 1))
z0 = TZ + 0.077
pbm = bmesh.new()
puv = pbm.loops.layers.uv.new("UVMap")

def leaflet(P, d, L, W, droop, fold=0.0012, segs=5):
    """Narrow lanceolate strip (3 verts across: edge, folded midrib, edge) from P along d, drooping."""
    w = d.cross(Z_UP)
    if w.length < 1e-4:
        w = Vector((1, 0, 0))
    w.normalize()
    nrm = w.cross(d).normalized()
    rows = []
    for s_ in range(segs + 1):
        t = s_ / segs
        c = P + d * (L * t) + Vector((0, 0, -1)) * (droop * L * t * t)
        ww = W * (sin(pi * min(0.06 + t * 0.94, 1.0)) ** 0.6)
        rows.append((pbm.verts.new(MX(c - w * ww)), pbm.verts.new(MX(c + nrm * fold * (ww / W))),
                     pbm.verts.new(MX(c + w * ww))))
    for s_ in range(segs):
        for (i0, i1) in ((0, 1), (1, 2)):
            f = pbm.faces.new((rows[s_][i0], rows[s_][i1], rows[s_ + 1][i1], rows[s_ + 1][i0]))
            for lp, uv in zip(f.loops, ((i0 / 2, s_ / segs), (i1 / 2, s_ / segs),
                                         (i1 / 2, (s_ + 1) / segs), (i0 / 2, (s_ + 1) / segs))):
                lp[puv].uv = uv

stem_cu = bpy.data.curves.new("Tallos", "CURVE")
stem_cu.dimensions = "3D"
stem_cu.bevel_depth = 0.0016
stem_cu.bevel_resolution = 1
random.seed(5)
NCANE = 11
for i in range(NCANE):
    th = 2 * pi * i / NCANE + random.uniform(-0.3, 0.3)
    hdir = Vector((cos(th), sin(th), 0))
    lc = random.uniform(0.20, 0.30)
    lean, arch = random.uniform(0.05, 0.30), random.uniform(0.03, 0.20)
    r0 = random.uniform(0.0, 0.014)
    base = Vector((px_ + r0 * cos(th), py_ + r0 * sin(th), z0))

    def cane(t, base=base, hdir=hdir, lc=lc, lean=lean, arch=arch):
        return base + hdir * (lc * (lean * t + arch * t * t)) + Z_UP * (lc * t * (1 - 0.18 * t))

    pts = [cane(k / 8) for k in range(9)]
    spl = stem_cu.splines.new("POLY")
    spl.points.add(len(pts) - 1)
    for k, pt in enumerate(pts):
        spl.points[k].co = (*MX(pt), 1)
    nl = random.randint(6, 9)
    for k in range(nl):
        t = min(0.28 + 0.72 * (k + random.uniform(0, 0.4)) / nl, 0.97)
        dvec = (cane(min(t + 0.02, 1.0)) - cane(max(t - 0.02, 0.0))).normalized()
        side = dvec.cross(Z_UP).normalized() * (1 if k % 2 == 0 else -1)
        ang = radians(random.uniform(32, 55))
        dl = (dvec * cos(ang) + side * sin(ang)).normalized()
        leaflet(cane(t), dl, random.uniform(0.06, 0.095) * (1 - 0.3 * t), random.uniform(0.005, 0.008),
                random.uniform(0.25, 0.5))
    leaflet(cane(1.0), (cane(1.0) - cane(0.96)).normalized(), 0.07, 0.006, 0.3)
stems = bpy.data.objects.new("Planta_tallos", stem_cu)
link(stems)
stem_cu.materials.append(M_stem)
pme = bpy.data.meshes.new("HojasMesh")
pbm.to_mesh(pme)
pbm.free()
leaves = bpy.data.objects.new("Planta_hojas", pme)
link(leaves)
pme.materials.append(M_leaf)
smooth(leaves)

# ---------- napkin holder (farthest from the wall): black metal tray with a standing stack of paper napkins
nx, ny = tx(0.31), ty(0.73)
HW, HL = 0.092, 0.172
random.seed(9)
rbox("Serv_base", (nx, ny, TZ + 0.0025), (HW, HL, 0.005), M_black, 0.0015, 2)
for sgn, nm in ((-1, "Serv_lado1"), (1, "Serv_lado2")):
    rbox(nm, (nx, ny + sgn * (HL / 2 - 0.0015), TZ + 0.0275), (HW, 0.003, 0.05), M_black, 0.0012, 2)
rbox("Serv_labio", (nx - HW / 2 + 0.0015, ny, TZ + 0.012), (0.003, HL, 0.02), M_black, 0.001, 2)
NSH = 15
span = HL - 0.012
pitch = span / NSH
for i in range(NSH):
    yy = ny - span / 2 + pitch * (i + 0.5)
    hgt = 0.058 + random.uniform(-0.006, 0.014)
    lean = radians(random.uniform(-3.5, 3.5))
    if i in (NSH - 5, 4):                           # a couple of napkins pulled forward
        hgt += 0.012
        lean = radians(random.choice((-1, 1)) * 12)
    rbox("Serv_hoja_%d" % i, (nx + random.uniform(-0.003, 0.003), yy, TZ + 0.005 + hgt / 2),
         (HW - 0.014, pitch - 0.0012, hgt), M_napkin, 0.0012, 2, rot=(lean, 0, 0))

# ------------------------------------------------------------------ lights
# World: Poly Haven HDRI "comfy_cafe" at low strength = believable warm interior ambient + reflections
# (glass, chrome, varnish). Direction comes from the lights below: one dominant key, a cool fill, a warm rim.
world = bpy.data.worlds.new("Mundo")
scene.world = world
try:
    world.use_nodes = True
except Exception:
    pass
wn = world.node_tree
wn.nodes.clear()
hdri = None
for res in ("2k", "1k", "4k"):
    cand = os.path.join(PH_DIR, "comfy_cafe", "comfy_cafe_%s.hdr" % res)
    if os.path.exists(cand):
        hdri = cand
        break
w_out = wn.nodes.new("ShaderNodeOutputWorld")
w_bg = wn.nodes.new("ShaderNodeBackground")
wn.links.new(w_bg.outputs["Background"], w_out.inputs["Surface"])
if hdri:
    w_tc = wn.nodes.new("ShaderNodeTexCoord")
    w_mp = wn.nodes.new("ShaderNodeMapping")
    w_mp.inputs["Rotation"].default_value[2] = float(os.environ.get("HDRI_ROT", "0"))
    w_env = wn.nodes.new("ShaderNodeTexEnvironment")
    w_env.image = bpy.data.images.load(hdri, check_existing=True)
    wn.links.new(w_tc.outputs["Generated"], w_mp.inputs["Vector"])
    wn.links.new(w_mp.outputs["Vector"], w_env.inputs["Vector"])
    wn.links.new(w_env.outputs["Color"], w_bg.inputs["Color"])
    w_bg.inputs["Strength"].default_value = float(os.environ.get("HDRI_STRENGTH", "0.3"))
else:
    print("WARNING comfy_cafe HDRI missing, flat world colour used")
    w_bg.inputs["Color"].default_value = (0.75, 0.8, 0.95, 1)
    w_bg.inputs["Strength"].default_value = 0.15

# key (dominant, soft, from the right like the daylight in the photo), fill (cool, weak), rim (warm, from the wall side)
add_light("DIR_Key", "AREA", (-1.7, 2.6, 3.0), 110, (1.0, 0.96, 0.9), 2.2, target=(-0.4, 0.8, 0.9))
add_light("DIR_Fill", "AREA", (-2.3, 0.3, 2.2), 40, (0.85, 0.9, 1.0), 2.0, target=(-0.3, 0.8, 0.8))
add_light("DIR_Rim", "AREA", (1.6, 1.6, 2.8), 60, (1.0, 0.82, 0.62), 0.8, target=(-0.2, 1.0, 1.0))
add_light("DIR_Mesa", "AREA", (cx + 0.3, 1.0, 2.6), 50, (1.0, 0.85, 0.65), 1.0, target=(cx, cy, TZ))
# practicals: LED pillars (warm / green wash) and a warm strip under the Antarctica band of the map
add_light("LED_izq_luz", "AREA", (-1.055, 0.14, WALL_H / 2), 25, (1.0, 0.6, 0.15), 0.05, size_y=3.0,
          target=(-0.4, 1.0, WALL_H / 2))
add_light("LED_der_luz", "AREA", (1.75, 0.12, WALL_H / 2), 15, (0.4, 1.0, 0.3), 0.04, size_y=3.0,
          target=(1.2, 1.0, WALL_H / 2))
add_light("Mapa_luz", "AREA", (0.55, 0.06, 1.16), 9, (1.0, 0.6, 0.2), 1.4, size_y=0.03, target=(0.55, 0.0, 1.16))

# ------------------------------------------------------------------ camera
cam_d = bpy.data.cameras.new("Camara")
cam_d.lens = 24
cam_d.sensor_fit = "VERTICAL"
cam_d.sensor_height = 36
cam = bpy.data.objects.new("Camara", cam_d)
link(cam)
VIEW = os.environ.get("VIEW", "cam")
if VIEW == "top":
    # plan view: wall with the map at the top, banquette on the right
    cam_d.type = "ORTHO"
    cam_d.ortho_scale = 3.0
    cam.location = MX((0.2, 1.0, 7.0))
    cam.rotation_euler = (0, 0, pi)
    for ob in (ce, bpy.data.objects["Viga"]):
        ob.hide_render = True
else:
    def env3(key, default):
        return tuple(float(v) for v in os.environ.get(key, default).split(","))
    cam.location = MX(env3("CAM", "-2.9,1.45,2.7"))
    point_at(cam, MX(env3("AIM", "-0.3,0.55,1.0")))
    cam_d.lens = float(os.environ.get("LENS", "26"))
    cam_d.shift_x = float(os.environ.get("SHIFT_X", "0"))
    cam_d.shift_y = float(os.environ.get("SHIFT_Y", "0.15"))
    # focus on the notebook spot, background gently soft
    cam_d.dof.use_dof = os.environ.get("DOF", "1") == "1"
    cam_d.dof.focus_object = bpy.data.objects["Cuaderno_foco"]
    cam_d.dof.aperture_fstop = float(os.environ.get("FSTOP", "5.6"))
scene.camera = cam

# ------------------------------------------------------------------ render
r = scene.render
if MODE == "final":
    r.resolution_x, r.resolution_y = 1080, 1920
    scene.cycles.samples = int(os.environ.get("SAMPLES", "96"))
else:
    r.resolution_x, r.resolution_y = 540, 960
    scene.cycles.samples = int(os.environ.get("SAMPLES", "24"))
if VIEW == "top":
    r.resolution_x, r.resolution_y = 960, 700
r.resolution_percentage = 100
r.engine = "CYCLES"
scene.cycles.use_denoising = True
try:
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception:
    pass
scene.cycles.max_bounces = 6
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 3
scene.cycles.transmission_bounces = 6
scene.cycles.sample_clamp_indirect = 4.0
try:
    scene.view_settings.view_transform = "AgX"
except TypeError:
    scene.view_settings.view_transform = "Filmic"
scene.view_settings.exposure = float(os.environ.get("EXPOSURE", "-0.4"))

# GPU if possible
use_gpu = os.environ.get("GPU", "0") == "1"
if use_gpu:
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        for t in ("OPTIX", "CUDA"):
            try:
                prefs.compute_device_type = t
                prefs.get_devices()
                devs = [d for d in prefs.devices if d.type == t]
                if devs:
                    for d in prefs.devices:
                        d.use = d.type == t
                    scene.cycles.device = "GPU"
                    print("USING", t, [d.name for d in devs])
                    break
            except Exception as ex:
                print("dev fail", t, ex)
    except Exception as ex:
        print("gpu setup fail", ex)
scene.cycles.tile_size = 256 if hasattr(scene.cycles, "tile_size") else 256

name = os.environ.get("OUTNAME", "cafeteria_" + MODE)
if VIEW == "cam":
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT_DIR, "cafeteria.blend"))
r.filepath = os.path.join(OUT_DIR, name + ".png")
r.image_settings.file_format = "PNG"
if os.environ.get("NORENDER") == "1":
    print("BUILT (no render)")
else:
    bpy.ops.render.render(write_still=True)
    print("DONE", r.filepath)
