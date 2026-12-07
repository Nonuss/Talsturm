# Zwei Buchen (BeechA, BeechB) ganz aus Code, ohne Grundkörper aus dem Netz.
# Aufruf: Blender -b --factory-startup -P tools/blender_trees.py -- public/models/trees.glb [vorschau.png]
# Aufbau: Stamm mit Wurzelanlauf (glatte graue Rinde), drei bis vier Hauptäste, die sich teilen, Laubballen aus
# verformten Ikosaedern. Eckpunktfarben (linear): innen und unten dunkel, außen und oben sonnig. Je Baum unter 4.000 Dreiecke.
import bpy, bmesh, math, random, sys
from mathutils import Vector, noise

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGS[0] if ARGS else 'public/models/trees.glb'
PREVIEW = ARGS[1] if len(ARGS) > 1 else None

BARK = (0.3, 0.3, 0.27)
BARK_DARK = (0.12, 0.11, 0.09)
LEAF_DARK = (0.02, 0.05, 0.012)
LEAF = (0.09, 0.2, 0.035)
LEAF_SUN = (0.3, 0.45, 0.07)
SUN = Vector((-0.5, 0.77, 0.4)).normalized()   # Blender: z oben; entspricht SUN_DIR im Spiel (x, -z, y)


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


class Builder:
    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.color.new('Col')

    def face(self, verts, cols):
        try:
            f = self.bm.faces.new(verts)
        except ValueError:
            return
        f.smooth = True
        for k, loop in enumerate(f.loops):
            c = cols[k]
            loop[self.col] = (c[0], c[1], c[2], 1.0)

    def tube(self, pts, radii, sides, cols, flare=None):
        """Röhre durch die Punkte pts mit Radien radii; flare(i, a) verformt den Querschnitt (Wurzelanlauf)."""
        rings, rcols = [], []
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            a = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))
            u = d.cross(a).normalized(); v = d.cross(u).normalized()
            ring, rc = [], []
            for k in range(sides):
                ang = 2 * math.pi * k / sides
                r = radii[i] * (flare(i, ang) if flare else 1.0)
                off = u * math.cos(ang) * r + v * math.sin(ang) * r
                ring.append(self.bm.verts.new(p + off))
                lit = max(0.0, off.normalized().dot(SUN))
                rc.append(mix(cols[i], BARK, 0.3 + 0.7 * lit))
            rings.append(ring); rcols.append(rc)
        for i in range(len(rings) - 1):
            for k in range(sides):
                k2 = (k + 1) % sides
                self.face([rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]],
                          [rcols[i][k], rcols[i][k2], rcols[i + 1][k2], rcols[i + 1][k]])
        return len(rings)

    def blob(self, c, r, squash, rnd, center, crown_r, crown_top):
        """Laubballen: verformter Ikosaeder; Farbe nach Lage im Kronenraum und Richtung zur Sonne."""
        tmp = bmesh.new()
        bmesh.ops.create_icosphere(tmp, subdivisions=2, radius=1.0)
        seed = rnd.random() * 100
        vs = {}
        for v in tmp.verts:
            n = v.co.normalized()
            bump = 1.0 + 0.25 * noise.noise(n * 1.7 + Vector((seed, 0, 0))) + 0.12 * noise.noise(n * 4.5 + Vector((0, seed, 0)))
            p = Vector((n.x * r * bump, n.y * r * bump, n.z * r * bump * squash)) + c
            out = (p - center)
            radial = Vector((out.x, out.y, 0)).length / crown_r
            hgt = (p.z - (crown_top - 2 * crown_r * squash)) / (2 * crown_r * squash)
            lit = max(0.0, n.dot(SUN))
            k = 0.35 * radial + 0.35 * hgt + 0.3 * (n.z * 0.5 + 0.5)
            col = mix(LEAF_DARK, LEAF, k * 1.4)
            col = mix(col, LEAF_SUN, lit * k * 1.2)
            vs[v] = (self.bm.verts.new(p), col)
        for f in tmp.faces:
            vv = [vs[v][0] for v in f.verts]
            self.face(vv, [vs[v][1] for v in f.verts])
        tmp.free()

    def build(self, name):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        me.color_attributes.active_color = me.color_attributes['Col']
        me.color_attributes.render_color_index = 0
        ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        ob.data.materials.append(get_mat())
        return ob


def get_mat():
    m = bpy.data.materials.get('VCol')
    if m:
        return m
    m = bpy.data.materials.new('VCol')
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    attr = nt.nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'Col'
    nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.9
    return m


def beech(name, seed, H, crown_r, lean):
    rnd = random.Random(seed)
    b = Builder()
    trunk_top = H * 0.3
    r0 = 0.34 + H * 0.006
    lobes = 5 + seed % 2
    flare = lambda i, a: 1.0 + (0.55 * (1 - i / 2) if i < 2 else 0) * (0.5 + 0.5 * math.cos(a * lobes + seed))
    pts = [Vector((0, 0, -0.35)), Vector((0, 0, 0.25)), Vector((0, 0, 1.2))]
    for k in range(1, 5):
        t = k / 4
        pts.append(Vector((lean * t * 0.6, lean * t * 0.25, 1.2 + (trunk_top - 1.2) * t)))
    radii = [r0 * 1.5, r0 * 1.15, r0] + [r0 * (1 - 0.35 * k / 4) for k in range(1, 5)]
    b.tube(pts, radii, 8, [BARK_DARK, mix(BARK_DARK, BARK, 0.5)] + [BARK] * 5, flare)

    top = pts[-1]
    center = Vector((lean * 0.6, lean * 0.25, trunk_top + crown_r * 0.9))
    crown_top = trunk_top + crown_r * 1.95
    tips = []
    n_main = 3 + seed % 2
    base_ang = rnd.random() * 6.28
    for m in range(n_main):
        ang = base_ang + m * 2 * math.pi / n_main + rnd.uniform(-0.3, 0.3)
        up = rnd.uniform(0.9, 1.25)
        d = Vector((math.cos(ang) * 0.55, math.sin(ang) * 0.55, up)).normalized()
        L = crown_r * rnd.uniform(0.75, 0.95)
        mid = top + d * L
        b.tube([top, top + d * L * 0.5, mid], [r0 * 0.6, r0 * 0.45, r0 * 0.3], 6, [BARK] * 3)
        # Teilung in zwei Zweige
        for s in (-1, 1):
            a2 = ang + s * rnd.uniform(0.45, 0.8)
            d2 = Vector((math.cos(a2) * 0.8, math.sin(a2) * 0.8, rnd.uniform(0.5, 0.9))).normalized()
            L2 = crown_r * rnd.uniform(0.55, 0.75)
            end = mid + d2 * L2
            b.tube([mid, mid + d2 * L2 * 0.5, end], [r0 * 0.28, r0 * 0.2, r0 * 0.1], 5, [BARK] * 3)
            tips.append(end)
        tips.append(mid + d * crown_r * 0.35)
    # Laubballen an den Zweigenden, dazu Füllung im Kronenraum
    for t in tips:
        b.blob(t, crown_r * rnd.uniform(0.34, 0.46), 0.78, rnd, center, crown_r, crown_top)
    for k in range(14):
        ang = rnd.random() * 6.28
        rr = crown_r * rnd.uniform(0.2, 0.75)
        z = center.z + rnd.uniform(-0.45, 0.6) * crown_r
        c = Vector((center.x + math.cos(ang) * rr, center.y + math.sin(ang) * rr, z))
        b.blob(c, crown_r * rnd.uniform(0.3, 0.42), 0.8, rnd, center, crown_r, crown_top)
    b.blob(Vector((center.x, center.y, crown_top - crown_r * 0.4)), crown_r * 0.5, 0.75, rnd, center, crown_r, crown_top)
    return b.build(name)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    a = beech('BeechA', 3, 17.0, 6.0, 0.5)
    b = beech('BeechB', 8, 14.0, 5.0, -0.4)
    b.location.x = 15
    tris = {}
    for ob in (a, b):
        me = ob.data
        me.calc_loop_triangles()
        tris[ob.name] = len(me.loop_triangles)
    print('DREIECKE', tris)
    if PREVIEW:
        render_preview(PREVIEW)
    b.location.x = 0
    for ob in bpy.context.scene.objects:
        ob.select_set(ob.type == 'MESH')
    props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    kw = dict(filepath=OUT, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_animations=False)
    if 'export_vertex_color' in props:
        kw['export_vertex_color'] = 'ACTIVE'
    if 'export_all_vertex_colors' in props:
        kw['export_all_vertex_colors'] = False
    if 'export_active_vertex_color_when_no_material' in props:
        kw['export_active_vertex_color_when_no_material'] = True
    if 'export_materials' in props:
        kw['export_materials'] = 'NONE'
    bpy.ops.export_scene.gltf(**kw)


def render_preview(path):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'VERTEX'
    sc.render.resolution_x, sc.render.resolution_y = 1200, 800
    sc.render.filepath = path
    w = bpy.data.worlds.new('W'); sc.world = w
    cam = bpy.data.cameras.new('C'); co = bpy.data.objects.new('C', cam)
    sc.collection.objects.link(co); sc.camera = co
    co.location = (7.5, -46, 9)
    co.rotation_euler = (math.radians(84), 0, 0)
    bpy.ops.render.render(write_still=True)


main()
