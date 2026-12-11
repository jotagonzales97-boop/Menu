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

def wood_mat(name, dark, mid, light, scale=(0.6, 16, 16), rough=0.45, seed=0.0,
             bump=0.25, coat=0.0, noise_scale=2.2):
    m, nt, b, o = base_mat(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = scale
    mp.inputs["Location"].default_value = (seed, seed * 0.7, seed * 1.3)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    setin(nz, "Scale", noise_scale)
    setin(nz, "Detail", 9.0)
    setin(nz, "Roughness", 0.6)
    setin(nz, "Distortion", 0.6)
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    # long wavy figure
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.wave_type = "BANDS"
    wv.bands_direction = "Y"
    setin(wv, "Scale", 1.3)
    setin(wv, "Distortion", 6.0)
    setin(wv, "Detail", 3.0)
    nt.links.new(mp.outputs["Vector"], wv.inputs["Vector"])
    w2 = nt.nodes.new("ShaderNodeMath")
    w2.operation = "MULTIPLY"
    w2.inputs[1].default_value = 0.18
    nt.links.new(wv.outputs["Fac"], w2.inputs[0])
    mix = nt.nodes.new("ShaderNodeMath")
    mix.operation = "MULTIPLY_ADD"
    nt.links.new(nz.outputs["Fac"], mix.inputs[0])
    mix.inputs[1].default_value = 0.95
    nt.links.new(w2.outputs["Value"], mix.inputs[2])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (*dark, 1)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (*light, 1)
    e = ramp.color_ramp.elements.new(0.55)
    e.color = (*mid, 1)
    nt.links.new(mix.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    bp = nt.nodes.new("ShaderNodeBump")
    setin(bp, "Strength", bump)
    setin(bp, "Distance", 0.004)
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    setin(b, "Roughness", rough)
    setin(b, "Coat Weight", coat)
    setin(b, "Coat Roughness", 0.1)
    return m

def fabric_mat(name, color, sheen=1.0, rough=0.8, bump=0.15, bump_scale=900, sheen_tint=None):
    m, nt, b, o = base_mat(name)
    setin(b, "Base Color", (*color, 1))
    setin(b, "Roughness", rough)
    setin(b, "Sheen Weight", sheen)
    setin(b, "Sheen Roughness", 0.35)
    setin(b, "Sheen Tint", (*(sheen_tint or color), 1))
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    setin(nz, "Scale", bump_scale)
    setin(nz, "Detail", 2.0)
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    bp = nt.nodes.new("ShaderNodeBump")
    setin(bp, "Strength", bump)
    setin(bp, "Distance", 0.002)
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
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
WALL_H = 3.3
TZ = 0.77                # table top height
TABLE_C = (0.00, 0.52)  # table centre (x, y)

# ------------------------------------------------------------------ materials
M_wall = simple_mat("Pared_blanca", (0.80, 0.81, 0.85), 0.9)
M_ceil = simple_mat("Techo", (0.85, 0.85, 0.87), 0.9)
M_floor = simple_mat("Piso", (0.07, 0.055, 0.05), 0.35)
M_black = simple_mat("Negro_mate", (0.012, 0.012, 0.014), 0.38, 0.0)
M_pillarL = simple_mat("Pilar_marco", (0.02, 0.025, 0.02), 0.3, Coat_Weight=0.3)
M_pillarR = simple_mat("Pilar_verde", (0.01, 0.05, 0.02), 0.3, Coat_Weight=0.3)
M_ledY = emit_mat("LED_calido", (1.0, 0.62, 0.12), 30)
M_ledG = emit_mat("LED_verde", (0.35, 1.0, 0.25), 10)
M_velvet = fabric_mat("Terciopelo_verde", (0.045, 0.16, 0.035), 1.0, 0.8, 0.1, 700, (0.30, 0.65, 0.18))
M_cream = fabric_mat("Cojin_crema", (0.52, 0.46, 0.33), 0.5, 0.85, 0.12, 500)
M_darkfab = fabric_mat("Base_verde_oscura", (0.02, 0.07, 0.02), 0.6, 0.85, 0.1, 600)
M_tableWood = wood_mat("Madera_mesa", (0.17, 0.055, 0.015), (0.36, 0.125, 0.03), (0.5, 0.2, 0.06),
                       scale=(11, 0.45, 11), rough=0.32, bump=0.2, coat=0.25)
M_text = simple_mat("Texto_cafe", (0.05, 0.022, 0.012), 0.45, 0.0)
M_leaf = simple_mat("Hoja", (0.05, 0.2, 0.03), 0.45, 0.0)
M_soil = simple_mat("Tierra", (0.015, 0.01, 0.008), 0.95)
M_glass = simple_mat("Vidrio", (1, 1, 1), 0.03, 0.0, Transmission_Weight=1.0, IOR=1.45)
M_salt = simple_mat("Sal", (0.9, 0.9, 0.88), 0.9)
M_chrome = simple_mat("Cromo", (0.8, 0.8, 0.82), 0.18, 1.0)
M_paper = simple_mat("Papel", (0.88, 0.82, 0.66), 0.92)
M_cover = simple_mat("Tapa_libro", (0.10, 0.045, 0.03), 0.55, 0.0, Coat_Weight=0.2)
M_ink = simple_mat("Tinta", (0.02, 0.02, 0.025), 0.6)
M_bulb = emit_mat("Foco", (1.0, 0.72, 0.38), 120)
M_wire = simple_mat("Cable", (0.01, 0.01, 0.01), 0.5)

# napkin stripes
def napkin_mat():
    m, nt, b, o = base_mat("Servilletas")
    setin(b, "Base Color", (0.9, 0.9, 0.88, 1))
    setin(b, "Roughness", 0.95)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.wave_type = "BANDS"
    wv.bands_direction = "Z"
    wv.wave_profile = "SAW"
    setin(wv, "Scale", 220)
    setin(wv, "Distortion", 0.4)
    nt.links.new(tc.outputs["Object"], wv.inputs["Vector"])
    bp = nt.nodes.new("ShaderNodeBump")
    setin(bp, "Strength", 0.4)
    setin(bp, "Distance", 0.001)
    nt.links.new(wv.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.62, 0.6, 0.57, 1)
    ramp.color_ramp.elements[1].color = (0.95, 0.95, 0.93, 1)
    nt.links.new(wv.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m
M_napkin = napkin_mat()

# wall with subtle plaster bump
def wall_mat():
    m, nt, b, o = base_mat("Pared_yeso")
    setin(b, "Base Color", (0.80, 0.81, 0.85, 1))
    setin(b, "Roughness", 0.9)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    setin(nz, "Scale", 60)
    setin(nz, "Detail", 6)
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    bp = nt.nodes.new("ShaderNodeBump")
    setin(bp, "Strength", 0.08)
    setin(bp, "Distance", 0.002)
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m
M_wall = wall_mat()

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
rbox("Viga", (0.3, 0.38, WALL_H - 0.17), (4.5, 0.75, 0.34), M_ceil, 0.01)

# side walls (give bounce light / enclose)
bpy.ops.mesh.primitive_plane_add(size=1, location=(2.6, 1.8, WALL_H / 2))
sw = bpy.context.object
sw.name = "Pared_izq"
sw.scale = (4.2, WALL_H, 1)
sw.rotation_euler = (pi / 2, 0, pi / 2)
sw.data.materials.append(M_wall)
sw.rotation_euler = (pi / 2, 0, -pi / 2)

# ------------------------------------------------------------------ pillars with LED
def pillar(name, x0, x1, mat_frame, mat_led, led_x, led_w=0.014, depth=0.11):
    cx = (x0 + x1) / 2
    w = x1 - x0
    rbox(name + "_marco", (cx, depth / 2, WALL_H / 2), (w, depth, WALL_H), mat_frame, 0.004, 2)
    # recessed inner plate
    rbox(name + "_placa", (cx, depth + 0.002, WALL_H / 2), (w * 0.62, 0.006, WALL_H - 0.06), M_black, 0.001, 1)
    ledo = rbox(name + "_LED", (led_x, depth + 0.008, WALL_H / 2), (led_w, 0.004, WALL_H - 0.12), mat_led, 0.0005, 1)
    return ledo

pillar("PilarIzq", -0.95, -0.62, M_pillarL, M_ledY, -0.685)
pillar("PilarDer", 1.21, 1.35, M_pillarR, M_ledG, 1.28, 0.01, 0.09)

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

MAP_W = 1.10                                  # metres, lon -170..180
R = MAP_W / radians(350)
MAP_CENTER = (0.40, 0.0, 1.62)                # on the wall (x, y, z)
map_root = bpy.data.objects.new("Mapa_Mundi", None)
link(map_root)
map_root.location = MX(MAP_CENTER)
map_root.rotation_euler = (pi / 2, 0, pi)
off_x = radians(5) * R   # centre longitude 5E

for i, (nm, pts) in enumerate(LAND.items()):
    cu = bpy.data.curves.new(nm, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    thick = 0.016 if nm in ("NorteAmerica", "SudAmerica", "Africa", "Eurasia", "Australia", "Groenlandia") else 0.012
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
    tone = random.uniform(0.0, 1.0)
    mm = wood_mat("MapaMadera_" + nm,
                  (0.06 + 0.02 * tone, 0.03 + 0.012 * tone, 0.017 + 0.006 * tone),
                  (0.13 + 0.05 * tone, 0.07 + 0.03 * tone, 0.04 + 0.015 * tone),
                  (0.21 + 0.06 * tone, 0.12 + 0.04 * tone, 0.07 + 0.02 * tone),
                  scale=(0.5, 22, 22), rough=0.5, seed=random.uniform(0, 50), bump=0.3, noise_scale=3.0)
    cu.materials.append(mm)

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
tcu.extrude = 0.006
tcu.bevel_depth = 0.0007
tcu.materials.append(M_text)
tob = bpy.data.objects.new("Texto_pared", tcu)
link(tob)
tob.rotation_euler = (pi / 2, 0, pi)
bpy.context.view_layer.update()
dimx = tob.dimensions.x
tcu.size = tcu.size * (1.20 / max(dimx, 1e-3))
bpy.context.view_layer.update()
tob.location = MX((0.88, 0.016, 2.50))

# ------------------------------------------------------------------ pendant wicker lamp
LAMP = (-0.20, 0.34, 1.55)   # rim centre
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
for i in range(len(prof) - 1):
    for k in range(N):
        bm.faces.new((rings[i][k], rings[i][(k + 1) % N], rings[i + 1][(k + 1) % N], rings[i + 1][k]))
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
# wicker material
def wicker_mat():
    m, nt, b, o = base_mat("Mimbre")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])
    at = nt.nodes.new("ShaderNodeMath")
    at.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Y"], at.inputs[0])
    nt.links.new(sep.outputs["X"], at.inputs[1])
    mu = nt.nodes.new("ShaderNodeMath")
    mu.operation = "MULTIPLY"
    mu.inputs[1].default_value = 11.0
    nt.links.new(at.outputs["Value"], mu.inputs[0])
    mz = nt.nodes.new("ShaderNodeMath")
    mz.operation = "MULTIPLY"
    mz.inputs[1].default_value = 85.0
    nt.links.new(sep.outputs["Z"], mz.inputs[0])
    cb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(mu.outputs["Value"], cb.inputs["X"])
    nt.links.new(mz.outputs["Value"], cb.inputs["Y"])
    br = nt.nodes.new("ShaderNodeTexBrick")
    setin(br, "Scale", 1.0)
    setin(br, "Mortar Size", 0.05)
    setin(br, "Mortar Smooth", 0.3)
    setin(br, "Bias", 0.0)
    setin(br, "Brick Width", 1.0)
    setin(br, "Row Height", 1.0)
    setin(br, "Color1", (0.40, 0.19, 0.06, 1))
    setin(br, "Color2", (0.28, 0.13, 0.04, 1))
    setin(br, "Mortar", (0.12, 0.06, 0.02, 1))
    nt.links.new(cb.outputs["Vector"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    setin(b, "Roughness", 0.6)
    setin(b, "Emission Color", (1.0, 0.36, 0.06, 1))
    setin(b, "Emission Strength", 0.9)
    bp = nt.nodes.new("ShaderNodeBump")
    setin(bp, "Strength", 0.8)
    setin(bp, "Distance", 0.003)
    nt.links.new(br.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m
lamp.data.materials.append(wicker_mat())
# wire + bulb
cyl("Cable_lampara", (LAMP[0], LAMP[1], (LAMP[2] + 0.32 + WALL_H) / 2), 0.0018, WALL_H - LAMP[2] - 0.32, M_wire, 8)
sphere("Foco", (LAMP[0], LAMP[1], LAMP[2] + 0.08), 0.032, M_bulb)
add_light("Luz_lampara", "POINT", (LAMP[0], LAMP[1], LAMP[2] + 0.05), 40, (1.0, 0.62, 0.28), 0.04)
add_light("Luz_lampara_abajo", "SPOT", (LAMP[0], LAMP[1], LAMP[2] + 0.03), 22, (1.0, 0.6, 0.25), 0.05,
          target=(LAMP[0], LAMP[1], 0.0), spot=110)

# ------------------------------------------------------------------ layout (design coords)
# +x = image right, wall with the map at y = 0, floor z = 0.
# The banquette backs onto the SIDE WALL (x = SIDE_X) and FACES the table.
# The table is long and parallel to the banquette (long axis = y).
# Items follow the sketch: a row of salt shaker / plant / napkin holder along the
# banquette side, the open book on the aisle side in the middle.
SIDE_X = 1.35
BANQ_Y0, BANQ_Y1 = 0.20, 1.80
SEAT_X0, SEAT_X1 = 0.69, 1.19          # seat front .. seat back (back rolls: SEAT_X1 .. SIDE_X)
TBL_L, TBL_W = 1.30, 0.64
TBL_Y0 = 0.35
TBL_X1 = 0.62                          # table edge facing the banquette
TBL_X0 = TBL_X1 - TBL_W
cx, cy = (TBL_X0 + TBL_X1) / 2, TBL_Y0 + TBL_L / 2

def ty(t):   # t: 0 = end next to the map wall, 1 = far end
    return TBL_Y0 + t * TBL_L

def tx(f):   # f: 0 = banquette edge, 1 = aisle edge
    return TBL_X1 - f * TBL_W

# side wall (gives the banquette something to lean on)
bpy.ops.mesh.primitive_plane_add(size=1, location=(-SIDE_X, 1.8, WALL_H / 2))
sw2 = bpy.context.object
sw2.name = "Pared_lateral"
sw2.scale = (4.2, WALL_H, 1)
sw2.rotation_euler = (pi / 2, 0, pi / 2)
sw2.data.materials.append(M_wall)

# ------------------------------------------------------------------ banquette (green velvet) + cream seat
by = (BANQ_Y0 + BANQ_Y1) / 2
bl = BANQ_Y1 - BANQ_Y0
rbox("Banqueta_base", ((SEAT_X0 + SIDE_X) / 2, by, 0.20), (SIDE_X - SEAT_X0, bl, 0.40), M_darkfab, 0.02)
rbox("Banqueta_asiento", ((SEAT_X0 + SEAT_X1) / 2, by, 0.445), (SEAT_X1 - SEAT_X0, bl - 0.02, 0.095), M_cream, 0.035, 4)
nrolls = 10
rw = bl / nrolls
back_cx = (SEAT_X1 + SIDE_X) / 2
for i in range(nrolls):
    yy = BANQ_Y0 + rw * (i + 0.5)
    rbox("Banqueta_rollo_%d" % i, (back_cx, yy, 0.78), (SIDE_X - SEAT_X1, rw - 0.006, 0.70), M_velvet, 0.045, 5)
rbox("Banqueta_remate", (back_cx + 0.01, by, 1.15), (SIDE_X - SEAT_X1 + 0.02, bl, 0.12), M_velvet, 0.055, 5)

# ------------------------------------------------------------------ table (long, parallel to the banquette)
rbox("Mesa_tapa", (cx, cy, TZ - 0.02), (TBL_W, TBL_L, 0.04), M_tableWood, 0.006, 3)
for k, t in enumerate((0.22, 0.78)):
    cyl("Mesa_pie_%d" % k, (cx, ty(t), (TZ - 0.04) / 2), 0.035, TZ - 0.04, M_black, 32)
    cyl("Mesa_base_%d" % k, (cx, ty(t), 0.01), 0.22, 0.02, M_black, 48, bevel=0.004)

# wood rail with warm LED underneath (as in the reference photo)
M_rail = wood_mat("Madera_riel", (0.05, 0.022, 0.01), (0.12, 0.055, 0.025), (0.2, 0.1, 0.045), scale=(0.4, 14, 14), rough=0.4)
rbox("Riel_madera", (-0.09, 0.03, 0.96), (1.06, 0.06, 0.06), M_rail, 0.004, 2)
rbox("Riel_LED", (-0.09, 0.058, 0.922), (1.02, 0.008, 0.012), M_ledY, 0.001, 1)
add_light("Riel_luz", "AREA", (-0.09, 0.1, 0.9), 14, (1.0, 0.6, 0.18), 0.03, size_y=1.0, target=(-0.09, 0.5, 0.78))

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

# ---------- salt shaker (nearest the map wall)
sx, sy = tx(0.31), ty(0.22)
cyl("Salero_vidrio", (sx, sy, TZ + 0.035), 0.025, 0.07, M_glass, 48, bevel=0.002)
cyl("Salero_sal", (sx, sy, TZ + 0.03), 0.022, 0.058, M_salt, 32)
cyl("Salero_tapa", (sx, sy, TZ + 0.078), 0.0265, 0.018, M_chrome, 48, bevel=0.0025)
for k in range(7):
    a = 2 * pi * k / 6
    rr = 0.013 if k < 6 else 0.0
    cyl("Salero_hoyo_%d" % k, (sx + rr * cos(a), sy + rr * sin(a), TZ + 0.0875), 0.002, 0.002, M_black, 12)

# ---------- plant (small pot with long arching leaves), middle of the row
px_, py_ = tx(0.31), ty(0.45)
rbox("Maceta", (px_, py_, TZ + 0.045), (0.095, 0.095, 0.09), M_black, 0.008, 3)
cyl("Tierra", (px_, py_, TZ + 0.088), 0.04, 0.006, M_soil, 24)
bm = bmesh.new()
for i in range(46):
    L = random.uniform(0.11, 0.24)
    W = random.uniform(0.010, 0.016)
    bend = random.uniform(0.25, 0.65)
    segs = 8
    tilt = random.uniform(radians(8), radians(58))
    th = random.uniform(0, 2 * pi)
    tw_ = random.uniform(-0.4, 0.4)
    rx = random.uniform(0, 0.025)
    M4 = (Matrix.Translation((-(px_ + rx * cos(th + 1)), py_ + rx * sin(th + 1), TZ + 0.09))
          @ Matrix.Rotation(th, 4, "Z") @ Matrix.Rotation(tilt, 4, "Y") @ Matrix.Rotation(tw_, 4, "Z"))
    left, right = [], []
    for s in range(segs + 1):
        t = s / segs
        z = L * t
        x = bend * L * t * t
        w = W * (sin(pi * min(0.04 + t * 0.96, 1.0)) ** 0.55)
        left.append(bm.verts.new(M4 @ Vector((x, -w, z))))
        right.append(bm.verts.new(M4 @ Vector((x, w, z))))
    for s in range(segs):
        bm.faces.new((left[s], right[s], right[s + 1], left[s + 1]))
me = bpy.data.meshes.new("HojasMesh")
bm.to_mesh(me)
bm.free()
leaves = bpy.data.objects.new("Planta_hojas", me)
link(leaves)
me.materials.append(M_leaf)
smooth(leaves)

# ---------- napkin holder (farthest from the wall), long side along the table
nx, ny = tx(0.31), ty(0.73)
rbox("Serv_base", (nx, ny, TZ + 0.003), (0.09, 0.17, 0.006), M_black, 0.002, 2)
rbox("Serv_lado1", (nx, ny - 0.083, TZ + 0.035), (0.09, 0.004, 0.07), M_black, 0.001, 1)
rbox("Serv_lado2", (nx, ny + 0.083, TZ + 0.035), (0.09, 0.004, 0.07), M_black, 0.001, 1)
rbox("Serv_frente", (nx - 0.043, ny, TZ + 0.02), (0.004, 0.17, 0.04), M_black, 0.001, 1)
nap = rbox("Serv_servilletas", (nx, ny, TZ + 0.042), (0.078, 0.158, 0.07), M_napkin, 0.002, 2)

# ------------------------------------------------------------------ lights
world = bpy.data.worlds.new("Mundo")
scene.world = world
try:
    world.use_nodes = True
except Exception:
    pass
wn = world.node_tree
bgn = wn.nodes.get("Background") or wn.nodes.new("ShaderNodeBackground")
bgn.inputs["Color"].default_value = (0.75, 0.8, 0.95, 1)
bgn.inputs["Strength"].default_value = 0.15
if not wn.nodes.get("World Output"):
    wo = wn.nodes.new("ShaderNodeOutputWorld")
    wn.links.new(bgn.outputs["Background"], wo.inputs["Surface"])

add_light("Luz_principal", "AREA", (0.8, 3.0, 3.0), 110, (1.0, 0.96, 0.9), 2.2, target=(0.3, 0.8, 1.2))
add_light("Luz_relleno", "AREA", (-1.6, 2.4, 1.6), 50, (0.85, 0.9, 1.0), 2.0, target=(0.0, 0.4, 1.0))
add_light("Luz_mesa", "AREA", (0.1, 1.0, 2.6), 60, (1.0, 0.85, 0.65), 1.0, target=(cx, cy, TZ))
# LED wall wash (warm), left pillar
add_light("LED_izq_luz", "AREA", (-0.685, 0.14, WALL_H / 2), 25, (1.0, 0.6, 0.15), 0.05, size_y=3.0,
          target=(0.1, 1.0, WALL_H / 2))
add_light("LED_der_luz", "AREA", (1.28, 0.12, WALL_H / 2), 15, (0.4, 1.0, 0.3), 0.04, size_y=3.0,
          target=(0.6, 1.0, WALL_H / 2))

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
    cam.location = MX((0.2, 3.3, 2.3))
    point_at(cam, MX((0.3, 0.8, 1.3)))
    cam_d.shift_y = 0.0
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
    scene.view_settings.view_transform = "Standard"
except Exception:
    pass
scene.view_settings.exposure = float(os.environ.get("EXPOSURE", "-0.7"))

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
bpy.ops.render.render(write_still=True)
print("DONE", r.filepath)
