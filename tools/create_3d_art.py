import bpy
import math
import os
import random
from mathutils import Vector

ROOT = r"C:\Users\Abhishek\Satyanarayan-Pooja"
ART_DIR = ROOT
random.seed(27)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
for collection in list(bpy.data.collections):
    if collection.name != "Collection":
        bpy.data.collections.remove(collection)

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 20
scene.cycles.use_denoising = True
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.color_depth = "8"
scene.render.image_settings.compression = 12
scene.render.film_transparent = True
scene.view_settings.view_transform = "AgX"
scene.render.image_settings.color_mode = "RGBA"

world = bpy.data.worlds.new("Soft warm studio") if not bpy.data.worlds else bpy.data.worlds[0]
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.42, 0.51, 0.68, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.32

def material(name, color, roughness=0.5, metallic=0.0, emission=None):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*color, 1)
        bsdf.inputs["Emission Strength"].default_value = emission
    return mat

concrete = material("Warm ivory concrete", (0.83, 0.81, 0.77), 0.78)
core_mat = material("Pearl white vertical cores", (0.94, 0.92, 0.87), 0.5)
balcony = material("Bronze balcony fascias", (0.22, 0.105, 0.07), 0.35, 0.35)
balcony_lit = material("Seventh floor gold highlight", (0.94, 0.55, 0.16), 0.3, 0.2, 0.45)
glass = material("Smoky balcony glazing", (0.24, 0.3, 0.32), 0.28, 0.2)
window_warm = material("Warm apartment windows", (0.96, 0.62, 0.29), 0.3, 0.05, 1.4)
window_cool = material("Cool apartment windows", (0.34, 0.48, 0.52), 0.3, 0.08)
podium_mat = material("Podium stone", (0.73, 0.68, 0.57), 0.65)
grass = material("Podium lawn", (0.16, 0.34, 0.2), 0.9)
leaf_mats = [material("Leaf green", (0.12, 0.29, 0.17), 0.85), material("Leaf light", (0.23, 0.41, 0.24), 0.85)]
trunk_mat = material("Tree trunks", (0.24, 0.14, 0.09), 0.9)

skin = material("Warm medium brown skin", (0.43, 0.22, 0.13), 0.72)
skin_light = material("Palms and face", (0.54, 0.31, 0.2), 0.7)
kurta = material("Deep maroon patterned kurta", (0.3, 0.035, 0.065), 0.75)
kurta_light = material("Kurta motifs", (0.9, 0.76, 0.51), 0.65)
hair = material("Dark hair and beard", (0.025, 0.019, 0.018), 0.83)
eyes = material("Eyes", (0.018, 0.012, 0.01), 0.28)
strap_mat = material("Cotton shoulder strap", (0.74, 0.7, 0.59), 0.8)
tilak_mat = material("Vermilion tilak", (0.72, 0.035, 0.04), 0.45, 0.0, 0.08)

building_objects = []
character_objects = []

def add_cube(name, location, dimensions, mat, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Soft architectural edges", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
    return obj

def add_sphere(name, location, scale, mat, segments=16, rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return obj

def add_rod(name, a, b, radius, mat, vertices=8):
    start, end = Vector(a), Vector(b)
    delta = end - start
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=delta.length, location=(start + end) / 2)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(delta.normalized())
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return obj

def add_tree(x, y, z, scale=1):
    trunk = add_rod("Podium tree trunk", (x, y, z), (x, y, z + 0.42 * scale), 0.055 * scale, trunk_mat)
    crown = add_sphere("Podium tree canopy", (x, y, z + 0.62 * scale), (0.3 * scale, 0.3 * scale, 0.36 * scale), random.choice(leaf_mats), 12, 8)
    building_objects.extend((trunk, crown))

def create_tower(name, center_x, center_y, width, depth, floors, floor_h, base_z, highlight_floor=None):
    height = floors * floor_h
    body = add_cube(name + " ivory tower mass", (center_x, center_y, base_z + height / 2), (width, depth, height), concrete, 0.07)
    building_objects.append(body)
    for floor in range(floors):
        z = base_z + floor * floor_h
        is_highlight = floor == highlight_floor
        fascia_mat = balcony_lit if is_highlight else balcony
        slab = add_cube(name + " balcony slab", (center_x, center_y - depth / 2 - 0.2, z + 0.02), (width + 0.42, 0.7, 0.11 if is_highlight else 0.075), fascia_mat, 0.025)
        building_objects.append(slab)
        rail_z = z + floor_h * 0.61
        front_y = center_y - depth / 2 - 0.49
        rail = add_cube(name + " balcony rail", (center_x, front_y, rail_z), (width + 0.35, 0.045, 0.12), fascia_mat if is_highlight else glass, 0.015)
        building_objects.append(rail)
        top = add_cube(name + " bronze balcony top rail", (center_x, front_y - 0.025, rail_z + 0.075), (width + 0.38, 0.055, 0.04), fascia_mat, 0.012)
        building_objects.append(top)
        for post in range(13):
            x_post = center_x - (width + 0.3) / 2 + post * (width + 0.3) / 12
            post_obj = add_cube(name + " bronze balcony post", (x_post, front_y - 0.025, rail_z), (0.024, 0.04, 0.15), fascia_mat, 0.008)
            building_objects.append(post_obj)
        for bay in range(5):
            x = center_x - width / 2 + width * (bay + 0.5) / 5
            wx = add_cube(name + " lit window", (x, center_y - depth / 2 - 0.02, z + floor_h * 0.42), (width / 7.0, 0.045, floor_h * 0.39), window_warm if random.random() < 0.28 else window_cool, 0.012)
            building_objects.append(wx)
        # Repeating deep side balconies give the towers the stepped profile in the reference.
        side = add_cube(name + " side balcony", (center_x + width / 2 + 0.12, center_y, z + 0.02), (0.42, depth + 0.28, 0.065), fascia_mat, 0.02)
        building_objects.append(side)
        side_rail = add_cube(name + " side balcony rail", (center_x + width / 2 + 0.3, center_y, rail_z), (0.04, depth + 0.25, 0.11), glass, 0.012)
        building_objects.append(side_rail)
    core_width = width * 0.2
    core = add_cube(name + " broad pale vertical core", (center_x + width * 0.13, center_y - depth / 2 - 0.095, base_z + height / 2), (core_width, 0.1, height + 0.08), core_mat, 0.025)
    building_objects.append(core)
    roof = add_cube(name + " roof cap", (center_x, center_y, base_z + height + 0.11), (width + 0.38, depth + 0.28, 0.18), core_mat, 0.04)
    building_objects.append(roof)

# Podium base, lawn and event terrace.
podium = add_cube("Broad Godrej Nest podium", (0.55, 0.75, 1.0), (12.4, 6.1, 0.62), podium_mat, 0.16)
lawn = add_cube("Landscaped podium garden", (0.55, 0.72, 1.34), (11.5, 5.42, 0.12), grass, 0.1)
building_objects.extend((podium, lawn))
create_tower("Main Godrej Nest tower", -1.2, 0.2, 4.25, 2.65, 26, 0.49, 1.65, highlight_floor=6)
create_tower("Second Godrej Nest tower", 3.75, 1.85, 3.15, 2.35, 17, 0.48, 1.65)
for x, y, s in [(-5.0, -1.2, 0.85), (-3.6, 2.5, 0.72), (0.2, -1.25, 0.7), (1.35, 2.9, 0.8), (5.4, 0.2, 0.68), (5.0, 2.75, 0.72)]:
    add_tree(x, y, 1.43, s)
for x, y in [(-4.4, 0.9), (-2.5, -1.0), (0.0, 1.95), (2.1, -1.3), (4.6, 1.35)]:
    shrub = add_sphere("Podium shrub", (x, y, 1.57), (0.34, 0.24, 0.2), random.choice(leaf_mats), 12, 8)
    building_objects.append(shrub)

# A stylized 3D namaste character, designed from the supplied photo's visible features.
def make_torso():
    rings = [(1.03, 0.4, 0.24), (1.35, 0.44, 0.28), (2.13, 0.52, 0.31), (2.38, 0.43, 0.27)]
    verts = []
    for z, half_w, half_d in rings:
        verts.extend([(-half_w, -half_d, z), (half_w, -half_d, z), (half_w, half_d, z), (-half_w, half_d, z)])
    faces = [(0, 3, 2, 1)]
    for ri in range(len(rings) - 1):
        for c in range(4):
            a = ri * 4 + c
            b = ri * 4 + (c + 1) % 4
            faces.append((a, b, b + 4, a + 4))
    faces.append(tuple(range(12, 16)))
    mesh = bpy.data.meshes.new("Tailored kurta mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(kurta)
    obj = bpy.data.objects.new("Maroon patterned kurta", mesh)
    bpy.context.collection.objects.link(obj)
    bevel = obj.modifiers.new("Soft fabric shape", "BEVEL")
    bevel.width = 0.12
    bevel.segments = 4
    obj.modifiers.new("Kurta smooth normals", "WEIGHTED_NORMAL")
    character_objects.append(obj)

make_torso()
for sign in (-1, 1):
    hip = add_rod("Kurta trouser leg", (sign * 0.2, 0.02, 1.05), (sign * 0.22, 0.03, 0.38), 0.18, kurta)
    shoe = add_sphere("Dark shoe", (sign * 0.22, -0.09, 0.18), (0.19, 0.3, 0.12), balcony, 14, 8)
    character_objects.extend((hip, shoe))

neck = add_rod("Neck", (0, 0, 2.26), (0, 0, 2.58), 0.16, skin)
head = add_sphere("Face", (0, 0, 2.78), (0.33, 0.29, 0.4), skin_light, 24, 16)
character_objects.extend((neck, head))
for sign in (-1, 1):
    ear = add_sphere("Ear", (sign * 0.31, -0.005, 2.78), (0.07, 0.08, 0.11), skin_light)
    cheek_beard = add_sphere("Beard around jaw", (sign * 0.13, -0.19, 2.57), (0.16, 0.13, 0.13), hair)
    character_objects.extend((ear, cheek_beard))
beard = add_sphere("Trimmed beard", (0, -0.18, 2.52), (0.21, 0.15, 0.12), hair, 20, 12)
hair_cap = add_sphere("Short black hair", (0, 0.01, 3.06), (0.325, 0.285, 0.14), hair, 24, 12)
character_objects.extend((beard, hair_cap))
for sign in (-1, 1):
    eye = add_sphere("Eye", (sign * 0.105, -0.273, 2.81), (0.027, 0.022, 0.035), eyes, 12, 8)
    brow = add_rod("Eyebrow", (sign * 0.06, -0.286, 2.87), (sign * 0.16, -0.27, 2.86), 0.018, hair)
    moustache = add_sphere("Moustache", (sign * 0.085, -0.285, 2.68), (0.105, 0.05, 0.045), hair, 14, 8)
    character_objects.extend((eye, brow, moustache))
nose = add_sphere("Nose", (0, -0.3, 2.73), (0.055, 0.08, 0.1), skin_light)
tilak = add_sphere("Red tilak", (0, -0.285, 2.98), (0.025, 0.02, 0.085), tilak_mat)
smile = add_rod("Soft smile line", (-0.07, -0.286, 2.62), (0.07, -0.286, 2.62), 0.012, hair)
character_objects.extend((nose, tilak, smile))

# Bent sleeves and joined palms.
for sign in (-1, 1):
    shoulder = (sign * 0.43, -0.015, 2.26)
    elbow = (sign * 0.62, -0.12, 1.79)
    wrist = (sign * 0.1, -0.37, 1.99)
    upper = add_rod("Kurta sleeve upper", shoulder, elbow, 0.19, kurta, 12)
    lower = add_rod("Kurta sleeve forearm", elbow, wrist, 0.145, kurta, 12)
    cuff = add_rod("Kurta cuff", (sign * 0.12, -0.37, 1.94), (sign * 0.09, -0.39, 2.04), 0.115, kurta_light, 12)
    palm = add_sphere("Joined namaste palm", (sign * 0.045, -0.43, 2.14), (0.085, 0.06, 0.19), skin_light, 16, 10)
    character_objects.extend((upper, lower, cuff, palm))
    for finger in range(4):
        x = sign * (0.012 + finger * 0.021)
        f = add_rod("Namaste fingers", (x, -0.477, 2.18), (x + sign * 0.003, -0.477, 2.32 - (finger % 2) * 0.025), 0.019, skin_light, 10)
        character_objects.append(f)
    thumb = add_rod("Namaste thumb", (sign * 0.1, -0.47, 2.06), (sign * 0.02, -0.48, 2.14), 0.027, skin_light, 10)
    character_objects.append(thumb)

# Diagonal cross-body strap, visible in the reference photograph.
strap_curve = bpy.data.curves.new("Cross-body bag strap curve", "CURVE")
strap_curve.dimensions = "3D"
strap_curve.bevel_depth = 0.055
strap_curve.bevel_resolution = 3
strap_line = strap_curve.splines.new("POLY")
strap_points = [(-0.32, -0.315, 2.38), (-0.2, -0.33, 2.12), (0.0, -0.34, 1.72), (0.29, -0.29, 1.1)]
strap_line.points.add(len(strap_points) - 1)
for point, co in zip(strap_line.points, strap_points):
    point.co = (*co, 1)
strap_obj = bpy.data.objects.new("Pale shoulder strap", strap_curve)
bpy.context.collection.objects.link(strap_obj)
strap_obj.data.materials.append(strap_mat)
character_objects.append(strap_obj)

# Fine cream and gold textile details on the front of the kurta.
for row, z in enumerate([1.25, 1.43, 1.61, 1.79, 1.97, 2.15]):
    half_w = 0.37 if z < 1.45 else 0.43
    for col in range(5):
        x = -half_w + col * (2 * half_w / 4)
        if abs(x) < 0.13 and 1.82 < z < 2.2:
            continue
        dot = add_sphere("Small kurta embroidery", (x, -0.264, z), (0.02, 0.018, 0.02), kurta_light, 8, 6)
        character_objects.append(dot)
        if row % 2 == col % 2:
            petals = [(-0.035, 0), (0.035, 0), (0, -0.035), (0, 0.035)]
            for dx, dz in petals:
                petal = add_sphere("Kurta embroidered flower", (x + dx, -0.266, z + dz), (0.012, 0.012, 0.018), kurta_light, 8, 6)
                character_objects.append(petal)

for sign in (-1, 1):
    # Collar and short front placket.
    collar = add_cube("Kurta collar edge", (sign * 0.095, -0.292, 2.34), (0.16, 0.035, 0.055), kurta_light, 0.015)
    character_objects.append(collar)
for z in [1.48, 1.65, 1.82, 1.99, 2.16]:
    button = add_sphere("Kurta button", (0, -0.28, z), (0.022, 0.018, 0.022), kurta_light, 8, 6)
    character_objects.append(button)

# Studio lighting shared by both isolated renders.
def add_area(name, location, energy, color, size, target):
    bpy.ops.object.light_add(type="AREA", location=location)
    lamp = bpy.context.object
    lamp.name = name
    lamp.data.energy = energy
    lamp.data.color = color
    lamp.data.shape = "DISK"
    lamp.data.size = size
    lamp.rotation_euler = (Vector(target) - lamp.location).to_track_quat("-Z", "Y").to_euler()
    return lamp

lights = [
    add_area("Warm soft key", (5, -13, 22), 2300, (1.0, 0.72, 0.46), 11, (0, 0, 7)),
    add_area("Cool sky fill", (-13, -5, 11), 1600, (0.51, 0.68, 1.0), 10, (0, 0, 7)),
    add_area("Golden rim", (3, 12, 16), 2600, (1.0, 0.53, 0.27), 8, (0, 0, 8)),
]

def setup_camera(name, location, target, ortho_scale):
    bpy.ops.object.camera_add(location=location)
    camera = bpy.context.object
    camera.name = name
    camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = ortho_scale
    return camera

building_camera = setup_camera("Building portrait camera", (18, -31, 5.2), (0.35, 0.7, 7.9), 18.0)
character_camera = setup_camera("Namaste character camera", (0, -11, 2.0), (0, 0, 1.8), 4.15)

# Render the architectural scene by hiding the character.
for obj in character_objects:
    obj.hide_render = True
for obj in building_objects:
    obj.hide_render = False
scene.camera = building_camera
scene.render.resolution_x = 1000
scene.render.resolution_y = 1100
scene.render.filepath = os.path.join(ART_DIR, "godrej-nest-venue-3d.png")
bpy.ops.render.render(write_still=True)

# Render the namaste figure on transparent background by hiding the towers.
for obj in building_objects:
    obj.hide_render = True
for obj in character_objects:
    obj.hide_render = False
scene.camera = character_camera
scene.render.resolution_x = 620
scene.render.resolution_y = 900
scene.render.filepath = os.path.join(ART_DIR, "pooja-namaste-character-3d.png")
bpy.ops.render.render(write_still=True)

# Save an editable source scene with both models included.
for obj in building_objects + character_objects:
    obj.hide_render = False
scene.camera = building_camera
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART_DIR, "godrej-nest-and-namaste.blend"))
