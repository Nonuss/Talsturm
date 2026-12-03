# Talsturm: Trail-Modelle für den Sommerberg, prozedural in Blender gebaut und als GLB exportiert.
# Holzzaun, Trailpfosten (Holz und bemalte Kappe getrennt, damit nur die Kappe die Farbe der Schwierigkeit bekommt),
# Farn, Baumstumpf, zwei Grasbüschel. Blender Z oben, Ursprung am Boden.
# Aufruf in Blender:  OUT_GLB = ".../public/models/trail.glb"; exec(open(".../tools/blender_trail.py").read())
import bpy, bmesh, math, random
from mathutils import Vector, Matrix

OUT_GLB = globals().get("OUT_GLB", "")


def srgb(h):
    h = h.lstrip('#')
    r, g, b = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), 1.0)


def mixc(a, b, t):
    return tuple(a[i] * (1 - t) + b[i] * t for i in range(3)) + (1.0,)


def shade(c, k):
    return (min(1, c[0] * k), min(1, c[1] * k), min(1, c[2] * k), 1.0)


class MB:
    """Kleiner Mesh-Builder mit Vertexfarben je Ecke."""

    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new("Col")

    def add(self, verts, faces, color, M=None):
        bv = []
        for v in verts:
            p = Vector(v)
            if M is not None:
                p = M @ p
            bv.append(self.bm.verts.new(p))
        for f in faces:
            if len(set(f)) < 3:
                continue
            try:
                face = self.bm.faces.new([bv[i] for i in f])
            except ValueError:
                continue
            for k, loop in enumerate(face.loops):
                loop[self.col] = color[f[k]] if isinstance(color, list) else color

    def build(self, name, recalc=True, smooth=False):
        if recalc:
            bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        me.color_attributes.active_color = me.color_attributes["Col"]
        me.color_attributes.render_color_index = 0
        for p in me.polygons:
            p.use_smooth = smooth
        ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        ob.data.materials.append(get_mat())
        return ob


def get_mat():
    m = bpy.data.materials.get("VCol")
    if m:
        return m
    m = bpy.data.materials.new("VCol")
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = "Col"
    nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.85
    return m


def prism(mb, a, b, r, n, col, jitter=0.0, rng=None, r2=None, col2=None):
    """Kantiges Rundholz von a nach b (n Seiten), optional verjüngt."""
    a, b = Vector(a), Vector(b)
    ax = (b - a).normalized()
    up = Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))
    u = ax.cross(up).normalized()
    v = ax.cross(u).normalized()
    r2 = r if r2 is None else r2
    verts, faces, cols = [], [], []
    for k, (p, rr, c) in enumerate(((a, r, col), (b, r2, col2 or col))):
        for i in range(n):
            t = i / n * math.tau
            j = 1 + (rng.uniform(-jitter, jitter) if rng else 0)
            verts.append(p + (u * math.cos(t) + v * math.sin(t)) * rr * j)
            cols.append(shade(c, 0.85 + 0.3 * ((i * 7 + k * 3) % 5) / 4))
    for i in range(n):
        i2 = (i + 1) % n
        faces.append((i, i2, n + i2, n + i))
    faces.append(tuple(range(n - 1, -1, -1)))
    faces.append(tuple(range(n, 2 * n)))
    mb.add(verts, faces, cols)


WOOD = srgb('#6d5a45')       # verwittertes Holz, graubraun
WOOD_D = srgb('#4a3b2c')
WOOD_CUT = srgb('#b08a5c')   # frische Schnittfläche
BARK = srgb('#3d2f24')
MOSS = srgb('#4f6a22')


def make_fence():
    # Weidezaun, 4 m entlang X: Spaltpfosten an beiden Enden, zwei leicht durchhängende Spaltlatten
    rng = random.Random(3)
    mb = MB()
    for x in (-2.0, 2.0):
        tilt = rng.uniform(-0.04, 0.04)
        prism(mb, (x, 0, -0.15), (x + tilt, rng.uniform(-0.03, 0.03), 1.12), 0.065, 6, WOOD_D, 0.15, rng, 0.055)
    for h, sag in ((0.48, 0.03), (0.9, 0.04)):
        pts = []
        for i in range(5):
            t = i / 4
            x = -2.05 + 4.1 * t
            pts.append((x, 0.07 * (1 if h < 0.7 else -1), h - sag * math.sin(math.pi * t) + rng.uniform(-0.01, 0.01)))
        for i in range(4):
            prism(mb, pts[i], pts[i + 1], 0.045, 4, WOOD if i % 2 else shade(WOOD, 0.92), 0.12, rng)
    return mb.build("TrailFence")


def make_post():
    # Trailpfosten: Kantholz 10 cm, 1 m hoch, oben schräg; Kappe getrennt (bekommt die Farbe der Schwierigkeit)
    mb = MB()
    w = 0.05
    verts = [(-w, -w, -0.2), (w, -w, -0.2), (w, w, -0.2), (-w, w, -0.2), (-w, -w, 0.95), (w, -w, 0.95), (w, w, 1.0), (-w, w, 1.0)]
    faces = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]
    cols = [WOOD_D, WOOD_D, WOOD_D, WOOD_D, WOOD, WOOD, shade(WOOD, 1.1), shade(WOOD, 1.1)]
    mb.add(verts, faces, cols)
    mb.build("TrailPost")
    cap = MB()
    w2 = 0.053
    c = (0.85, 0.85, 0.85, 1.0)
    verts = [(-w2, -w2, 0.72), (w2, -w2, 0.72), (w2, w2, 0.72), (-w2, w2, 0.72), (-w2, -w2, 0.9), (w2, -w2, 0.9), (w2, w2, 0.94), (-w2, w2, 0.94)]
    faces = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    cap.add(verts, faces, c)
    cap.build("TrailPostCap")


def make_fern():
    # Farnbusch: 9 Wedel, jeder ein gebogener Mittelstreifen mit gezackten Fiedern (als flache Rauten)
    rng = random.Random(11)
    mb = MB()
    n = 9
    for k in range(n):
        ang = k / n * math.tau + rng.uniform(-0.25, 0.25)
        L = rng.uniform(0.55, 0.85)
        lift = rng.uniform(0.75, 1.05)
        seg = 7
        ca, sa = math.cos(ang), math.sin(ang)
        px, py = -sa, ca
        base = mixc(srgb('#2e4a14'), srgb('#4d7a1f'), rng.random())
        tip = mixc(srgb('#6f9a2a'), srgb('#8cab3a'), rng.random())
        verts, cols, faces = [], [], []
        for j in range(seg + 1):
            t = j / seg
            d = L * t
            z = lift * L * math.sin(t * math.pi * 0.62) * (1 - 0.35 * t) + 0.02
            w = 0.16 * math.sin(math.pi * min(1, t * 1.1 + 0.05)) * (1 - 0.6 * t) + 0.01
            cx, cy = ca * d, sa * d
            c = mixc(base, tip, t)
            # Mitte etwas höher als die Ränder (Rinne), Ränder gezackt über die Fiedern
            zig = 0.7 + 0.3 * (j % 2)
            verts += [(cx - px * w * zig, cy - py * w * zig, z - 0.03), (cx, cy, z + 0.015), (cx + px * w * zig, cy + py * w * zig, z - 0.03)]
            cols += [shade(c, 0.85), shade(c, 1.1), shade(c, 0.85)]
        for j in range(seg):
            a = j * 3
            faces += [(a, a + 3, a + 4, a + 1), (a + 1, a + 4, a + 5, a + 2)]
        mb.add(verts, faces, cols)
    return mb.build("Fern", recalc=False)


def make_stump():
    rng = random.Random(5)
    mb = MB()
    n, r, h = 10, 0.28, 0.38
    verts, cols, faces = [], [], []
    rings = [(-0.1, 1.35), (0.06, 1.12), (h * 0.55, 1.0), (h, 0.97)]
    for k, (z, s) in enumerate(rings):
        for i in range(n):
            t = i / n * math.tau
            root = 1 + (0.25 if i % 3 == 0 and k < 2 else 0)   # Wurzelanläufe
            rr = r * s * root * (1 + rng.uniform(-0.06, 0.06))
            zz = z + (rng.uniform(-0.04, 0.05) if k == 3 else 0)
            verts.append((math.cos(t) * rr, math.sin(t) * rr, zz))
            mossy = k < 2 and rng.random() < 0.5
            cols.append(MOSS if mossy else shade(BARK, 0.85 + 0.3 * rng.random()))
    for k in range(3):
        for i in range(n):
            i2 = (i + 1) % n
            faces.append((k * n + i, k * n + i2, (k + 1) * n + i2, (k + 1) * n + i))
    mb.add(verts, faces, cols)
    # Schnittfläche mit Jahresringen (Mitte heller, Rand dunkler)
    top = [(v[0] * 0.92, v[1] * 0.92, v[2] + 0.005) for v in verts[3 * n:]]
    c0 = (0, 0, h + 0.03)
    tv = top + [c0]
    tc = [shade(WOOD_CUT, 0.8)] * n + [WOOD_CUT]
    mb.add(tv, [(i, (i + 1) % n, n) for i in range(n)], tc)
    return mb.build("Stump")


def make_grass(name, seed, nb, flowers=0):
    # Grasbüschel: schmale, gebogene Halme aus zwei Dreiecken, unten dunkel, Spitzen hell und gelblich
    rng = random.Random(seed)
    mb = MB()
    root = srgb('#2a3d0e')
    for k in range(nb):
        ang = rng.uniform(0, math.tau)
        rr = rng.uniform(0, 0.09)
        bx, by = math.cos(ang) * rr, math.sin(ang) * rr
        H = rng.uniform(0.22, 0.48)
        lean = rng.uniform(0.05, 0.22) * H
        da = rng.uniform(0, math.tau)
        dx, dy = math.cos(da), math.sin(da)
        w = rng.uniform(0.014, 0.026)
        ox, oy = -dy * w, dx * w
        tipc = mixc(srgb('#7a9a2c'), srgb('#c2b45a'), rng.random() ** 1.5)
        midc = mixc(root, tipc, 0.55)
        verts = [(bx - ox, by - oy, -0.02), (bx + ox, by + oy, -0.02),
                 (bx + dx * lean * 0.45 - ox * 0.7, by + dy * lean * 0.45 - oy * 0.7, H * 0.55),
                 (bx + dx * lean * 0.45 + ox * 0.7, by + dy * lean * 0.45 + oy * 0.7, H * 0.55),
                 (bx + dx * lean, by + dy * lean, H)]
        cols = [root, root, midc, midc, tipc]
        mb.add(verts, [(0, 1, 3, 2), (2, 3, 4)], cols)
    for k in range(flowers):
        ang = rng.uniform(0, math.tau)
        bx, by = math.cos(ang) * 0.06, math.sin(ang) * 0.06
        H = rng.uniform(0.3, 0.45)
        c = [srgb('#f2efe2'), srgb('#e8b923'), srgb('#7d4fb0')][k % 3]
        s = 0.03
        verts = [(bx - s, by, H), (bx, by - s, H + 0.01), (bx + s, by, H), (bx, by + s, H + 0.01), (bx, by, H + 0.015)]
        mb.add(verts, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], c)
        stem = [(bx - 0.004, by, -0.02), (bx + 0.004, by, -0.02), (bx, by, H)]
        mb.add(stem, [(0, 1, 2)], srgb('#3f5a18'))
    return mb.build(name, recalc=False)


def build_all():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    make_fence()
    make_post()
    make_fern()
    make_stump()
    make_grass("GrassTuft", 7, 26)
    make_grass("GrassTuftF", 8, 20, flowers=4)
    return [o.name for o in bpy.data.objects]


def export(path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.location = (0, 0, 0)
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
    props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
              export_animations=False)
    if 'export_vertex_color' in props:
        kw['export_vertex_color'] = 'ACTIVE'
    if 'export_all_vertex_colors' in props:
        kw['export_all_vertex_colors'] = False
    if 'export_active_vertex_color_when_no_material' in props:
        kw['export_active_vertex_color_when_no_material'] = True
    if 'export_materials' in props:
        kw['export_materials'] = 'EXPORT'
    bpy.ops.export_scene.gltf(**kw)


names = build_all()
if OUT_GLB:
    export(OUT_GLB)
