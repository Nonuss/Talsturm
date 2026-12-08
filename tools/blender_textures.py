# Bodentexturen ganz aus Code: Erde, Waldboden, Gras, Fels, Holz, je Farbe und Normalen (1024 mal 1024, JPEG 88).
# Aufruf: Blender -b --factory-startup -P tools/blender_textures.py -- public/textures [nur_name]
# Je Boden ein prozedurales Material (Rauschen, Voronoi), mit Cycles (16 Samples) von oben gerendert: einmal Farbe,
# einmal Höhe. Nahtlos ohne Überblenden: die Kachel liegt als flacher Torus im 4D-Rauschen (cos/sin je Achse), so
# stoßen die Ränder exakt aneinander. Die Normalenkarte rechnet numpy aus der Höhe (Rand wird umlaufend gelesen).
import bpy, math, os, sys
import numpy as np

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGS[0] if ARGS else 'public/textures'
ONLY = ARGS[1] if len(ARGS) > 1 else None
RES = 1024
TMP = os.path.join(os.path.abspath(OUT), '_tmp')


class G:
    """Kleine Hilfe zum Bauen von Knotenbäumen."""
    def __init__(self, nt):
        self.nt = nt

    def n(self, t, ins=None, **props):
        nd = self.nt.nodes.new(t)
        for k, v in props.items():
            setattr(nd, k, v)
        for k, v in (ins or {}).items():
            sock = nd.inputs[k]
            if isinstance(v, bpy.types.NodeSocket):
                self.nt.links.new(v, sock)
            else:
                sock.default_value = v
        return nd

    def math(self, op, a, b=0.0, clamp=False):
        nd = self.nt.nodes.new('ShaderNodeMath')
        nd.operation = op
        nd.use_clamp = clamp
        for i, v in enumerate((a, b)):
            if isinstance(v, bpy.types.NodeSocket):
                self.nt.links.new(v, nd.inputs[i])
            else:
                nd.inputs[i].default_value = v
        return nd.outputs[0]

    def add(self, *xs):
        r = xs[0]
        for x in xs[1:]:
            r = self.math('ADD', r, x)
        return r

    def mul(self, a, b):
        return self.math('MULTIPLY', a, b)

    def smooth(self, e0, e1, x):
        """smoothstep(e0, e1, x), auch mit e0 > e1 (fällt dann)."""
        nd = self.n('ShaderNodeMapRange', {'Value': x, 'From Min': e0, 'From Max': e1, 'To Min': 0.0, 'To Max': 1.0},
                    interpolation_type='SMOOTHSTEP', clamp=True)
        return nd.outputs['Result']

    def sep(self, col):
        nd = self.n('ShaderNodeSeparateColor', {'Color': col})
        return nd.outputs[0], nd.outputs[1], nd.outputs[2]

    def mix(self, fac, a, b):
        nd = self.n('ShaderNodeMix', {}, data_type='RGBA', clamp_factor=True)
        self.nt.links.new(fac, nd.inputs['Factor']) if isinstance(fac, bpy.types.NodeSocket) else setattr(nd.inputs['Factor'], 'default_value', fac)
        for name, v in (('A', a), ('B', b)):
            sock = next(s for s in nd.inputs if s.name == name and s.type == 'RGBA')
            if isinstance(v, bpy.types.NodeSocket):
                self.nt.links.new(v, sock)
            else:
                sock.default_value = (*v, 1.0)
        return next(s for s in nd.outputs if s.type == 'RGBA')

    def torus(self, u, v, fu, fv):
        """4D-Koordinaten eines flachen Torus: fu Einheiten entlang u, fv entlang v je Kachel."""
        ru, rv = fu / (2 * math.pi), fv / (2 * math.pi)
        au, av = self.mul(u, 2 * math.pi), self.mul(v, 2 * math.pi)
        x, y = self.mul(self.math('COSINE', au), ru), self.mul(self.math('SINE', au), ru)
        z, w = self.mul(self.math('COSINE', av), rv), self.mul(self.math('SINE', av), rv)
        vec = self.n('ShaderNodeCombineXYZ', {'X': x, 'Y': y, 'Z': z}).outputs[0]
        return vec, w

    def noise(self, u, v, fu, fv=None, detail=4.0, rough=0.55, seed=0.0):
        vec, w = self.torus(u, v, fu, fv or fu)
        nd = self.n('ShaderNodeTexNoise', {'Vector': vec, 'W': self.add(w, seed * 17.3), 'Scale': 1.0, 'Detail': detail,
                                           'Roughness': rough}, noise_dimensions='4D')
        return nd.outputs['Fac']

    def vor(self, u, v, f, feature='F1', seed=0.0, rnd=1.0):
        vec, w = self.torus(u, v, f, f)
        nd = self.n('ShaderNodeTexVoronoi', {'Vector': vec, 'W': self.add(w, seed * 13.1), 'Scale': 1.0, 'Randomness': rnd},
                    voronoi_dimensions='4D', feature=feature)
        dist = nd.outputs['Distance']
        col = nd.outputs['Color'] if 'Color' in nd.outputs else None
        return dist, col


# ---- Materialien: liefern (Farbe, Höhe) als Knoten-Ausgänge, Farben linear ----

def erde(g, u, v, dark=1.0):
    k = dark
    base = g.noise(u, v, 6, detail=8, rough=0.6)
    mott = g.noise(u, v, 26, detail=3, seed=2)
    col = g.mix(g.smooth(0.3, 0.7, base), (0.12 * k, 0.078 * k, 0.048 * k), (0.19 * k, 0.128 * k, 0.078 * k))
    col = g.mix(g.mul(g.smooth(0.45, 0.7, mott), 0.3), col, (0.24 * k, 0.19 * k, 0.14 * k))
    # Krümel: dunkle Löcher und helle Klümpchen
    d2, c2 = g.vor(u, v, 120, seed=3)
    r2, g2, _ = g.sep(c2)
    cr = g.mul(g.smooth(0.35, 0.5, r2), g.smooth(0.48, 0.25, d2))
    ccol = g.mix(g.smooth(0.45, 0.55, g2), (0.045 * k, 0.03 * k, 0.02 * k), (0.3 * k, 0.22 * k, 0.15 * k))
    col = g.mix(g.mul(cr, 0.85), col, ccol)
    # Kiesel mit dunklem Rand (Schatten im Boden)
    d, c = g.vor(u, v, 30, seed=1)
    r, gg, b = g.sep(c)
    d = g.add(d, g.mul(g.add(g.noise(u, v, 110, detail=2, seed=6), -0.5), 0.22))
    rad = g.add(g.mul(b, 0.25), 0.3)
    cell = g.smooth(0.52, 0.62, r)
    ring = g.mul(cell, g.smooth(g.add(rad, 0.16), rad, d))
    col = g.mix(g.mul(ring, 0.35), col, (0.04 * k, 0.028 * k, 0.02 * k))
    peb = g.mul(cell, g.smooth(rad, g.add(rad, -0.06), d))
    pcol = g.mix(gg, (0.13, 0.115, 0.095), (0.27, 0.24, 0.2))
    pcol = g.mix(g.mul(b, 0.6), pcol, (0.2, 0.13, 0.08))
    col = g.mix(g.mul(peb, 0.75), col, pcol)
    dome = g.mul(peb, g.smooth(rad, 0.0, d))
    # feine Körnung
    grain = g.noise(u, v, 500, detail=1, seed=4)
    col = g.mix(g.mul(g.smooth(0.3, 0.7, grain), 0.35), col, (0.03 * k, 0.02 * k, 0.014 * k))
    h = g.add(g.mul(base, 0.25), g.mul(mott, 0.1), g.mul(dome, 1.0), g.mul(cr, 0.3), g.mul(grain, 0.08))
    return col, h


def leaves(g, u, v, col, f, seed, amount):
    """Eine Lage Laub: unregelmäßige runde Blätter in Braun- und Ockertönen mit dunklem Rand."""
    d, c = g.vor(u, v, f, seed=seed)
    r, gg, b = g.sep(c)
    d = g.add(d, g.mul(g.add(g.noise(u, v, f * 3, detail=2, seed=seed + 1), -0.5), 0.25))
    cell = g.smooth(1 - amount - 0.05, 1 - amount + 0.05, r)
    rad = g.add(g.mul(b, 0.15), 0.38)
    edge = g.mul(cell, g.smooth(g.add(rad, 0.08), rad, d))
    col = g.mix(g.mul(edge, 0.5), col, (0.03, 0.02, 0.012))
    leaf = g.mul(cell, g.smooth(rad, g.add(rad, -0.05), d))
    lcol = g.mix(gg, (0.11, 0.055, 0.02), (0.27, 0.15, 0.05))
    lcol = g.mix(g.mul(g.smooth(0.75, 0.9, b), 0.7), lcol, (0.09, 0.08, 0.035))
    return g.mix(leaf, col, lcol), leaf


def wald(g, u, v):
    col, h = erde(g, u, v, dark=0.7)
    # Nadeln zwischen dem Laub: feines Netz
    ne, _ = g.vor(u, v, 220, feature='DISTANCE_TO_EDGE', seed=7)
    nm = g.mul(g.smooth(0.04, 0.01, ne), g.smooth(0.35, 0.6, g.noise(u, v, 9, seed=8)))
    col = g.mix(g.mul(nm, 0.7), col, (0.17, 0.075, 0.03))
    col, l1 = leaves(g, u, v, col, 55, 5, 0.45)
    col, l2 = leaves(g, u, v, col, 80, 15, 0.3)
    moss = g.smooth(0.62, 0.74, g.noise(u, v, 4, detail=6, seed=9))
    col = g.mix(g.mul(moss, 0.7), col, (0.06, 0.11, 0.022))
    h = g.add(g.mul(h, 0.5), g.mul(l1, 0.3), g.mul(l2, 0.4), g.mul(nm, 0.2), g.mul(moss, 0.3))
    return col, h


def gras(g, u, v):
    d, c = g.vor(u, v, 260, seed=11)
    r, gg, b = g.sep(c)
    blade = g.smooth(0.85, 0.3, d)
    col = g.mix(g.smooth(0.3, 0.7, gg), (0.05, 0.11, 0.02), (0.13, 0.24, 0.04))
    col = g.mix(g.mul(g.smooth(0.85, 0.95, r), 0.8), col, (0.3, 0.3, 0.09))
    patch = g.noise(u, v, 7, detail=6, seed=12)
    col = g.mix(g.mul(g.smooth(0.55, 0.75, patch), 0.5), col, (0.17, 0.2, 0.05))
    # Schatten zwischen den Halmen
    col = g.mix(g.mul(g.math('SUBTRACT', 1.0, blade), 0.75), col, (0.012, 0.025, 0.006))
    h = g.add(g.mul(blade, g.add(g.mul(r, 0.5), 0.5)), g.mul(patch, 0.3))
    return col, h


def fels(g, u, v):
    warp = g.noise(u, v, 3, detail=5, seed=21)
    band = g.math('SINE', g.mul(g.add(g.mul(v, 9.0), g.mul(warp, 1.6)), 2 * math.pi))
    band = g.mul(g.add(band, 1.0), 0.5)
    grain = g.noise(u, v, 60, detail=8, rough=0.7, seed=22)
    col = g.mix(g.smooth(0.1, 0.9, band), (0.34, 0.32, 0.29), (0.46, 0.44, 0.4))
    col = g.mix(g.mul(g.smooth(0.55, 0.8, g.noise(u, v, 5, seed=23)), 0.45), col, (0.46, 0.39, 0.27))
    col = g.mix(g.smooth(0.3, 0.75, grain), (0.2, 0.19, 0.17), col)
    pit = g.smooth(0.72, 0.8, g.noise(u, v, 150, detail=2, seed=26))
    col = g.mix(g.mul(pit, 0.6), col, (0.12, 0.11, 0.1))
    de, _ = g.vor(u, v, 4, feature='DISTANCE_TO_EDGE', seed=24)
    crack = g.mul(g.smooth(0.012, 0.003, de), g.smooth(0.4, 0.55, g.noise(u, v, 6, seed=27)))
    col = g.mix(g.mul(crack, 0.75), col, (0.07, 0.065, 0.06))
    lich = g.mul(g.smooth(0.74, 0.8, g.noise(u, v, 30, detail=2, seed=25)), 0.6)
    col = g.mix(lich, col, (0.33, 0.36, 0.2))
    h = g.add(g.mul(band, 0.3), g.mul(grain, 0.45), g.mul(warp, 0.25), g.mul(crack, -0.5), g.mul(pit, -0.15))
    return col, h


def holz(g, u, v):
    # Maserung entlang u (Brettlänge 1 m je Kachel)
    n1 = g.noise(u, v, 2, 30, detail=6, rough=0.6, seed=31)
    ring = g.math('SINE', g.mul(g.add(g.mul(v, 12.0), g.mul(n1, 3.0)), 2 * math.pi))
    ring = g.mul(g.add(ring, 1.0), 0.5)
    col = g.mix(g.smooth(0.3, 0.8, ring), (0.2, 0.11, 0.05), (0.38, 0.23, 0.12))
    weather = g.smooth(0.5, 0.7, g.noise(u, v, 3, 6, detail=4, seed=32))
    col = g.mix(g.mul(weather, 0.6), col, (0.3, 0.27, 0.23))
    fine = g.noise(u, v, 8, 200, detail=3, seed=33)
    col = g.mix(g.mul(fine, 0.25), col, (0.12, 0.07, 0.04))
    h = g.add(g.mul(ring, 0.5), g.mul(fine, 0.4))
    return col, h


SETS = {  # Name: (Bauplan, Kachel in m, Höhe in m für die Normalen)
    'erde': (erde, 2.5, 0.025),
    'wald': (wald, 3.0, 0.03),
    'gras': (gras, 2.0, 0.03),
    'fels': (fels, 4.0, 0.05),
    'holz': (holz, 1.0, 0.004),
}


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 16
    sc.cycles.use_denoising = False
    sc.cycles.use_adaptive_sampling = False
    sc.cycles.pixel_filter_type = 'BOX'
    sc.cycles.filter_width = 1.0
    sc.render.resolution_x = sc.render.resolution_y = RES
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'OPEN_EXR'
    sc.render.image_settings.color_depth = '32'
    w = bpy.data.worlds.new('W'); w.color = (0, 0, 0); sc.world = w
    bpy.ops.mesh.primitive_plane_add(size=4)
    plane = bpy.context.object
    cam = bpy.data.cameras.new('C'); cam.type = 'ORTHO'; cam.ortho_scale = 2.0
    co = bpy.data.objects.new('C', cam); sc.collection.objects.link(co); sc.camera = co
    co.location = (0, 0, 5)
    return plane


def build(plane, fn, what):
    """Material mit Emission = Farbe oder Höhe."""
    mat = bpy.data.materials.new('M'); mat.use_nodes = True
    nt = mat.node_tree; nt.nodes.clear()
    g = G(nt)
    tc = g.n('ShaderNodeTexCoord')
    xyz = g.n('ShaderNodeSeparateXYZ', {'Vector': tc.outputs['Object']})
    u = g.mul(g.add(xyz.outputs['X'], 1.0), 0.5)
    v = g.mul(g.add(xyz.outputs['Y'], 1.0), 0.5)
    colout, h = fn(g, u, v)
    em = g.n('ShaderNodeEmission', {'Strength': 1.0})
    if what == 'col':
        nt.links.new(colout, em.inputs['Color'])
    else:
        gray = g.n('ShaderNodeCombineColor', {'Red': h, 'Green': h, 'Blue': h})
        nt.links.new(gray.outputs[0], em.inputs['Color'])
    out = g.n('ShaderNodeOutputMaterial')
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    plane.data.materials.clear(); plane.data.materials.append(mat)


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path)
    a = np.array(img.pixels[:], dtype=np.float32).reshape(RES, RES, 4)
    bpy.data.images.remove(img)
    return a


def to_srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def save_jpg(arr, path, colorspace):
    n = arr.shape[0]
    img = bpy.data.images.new('out', n, n, alpha=False)
    img.colorspace_settings.name = colorspace
    rgba = np.ones((n, n, 4), dtype=np.float32)
    rgba[..., :3] = arr
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = path
    img.file_format = 'JPEG'
    sc = bpy.context.scene
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 88
    img.save(filepath=path, quality=88)
    sc.render.image_settings.file_format = 'OPEN_EXR'
    bpy.data.images.remove(img)


def blur(h):
    """3 mal 3 Mittel, umlaufend: nimmt Pixelrauschen aus den Normalen (weniger Flimmern, kleinere Datei)."""
    return sum(np.roll(np.roll(h, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)) / 9


def half(a):
    """Auf halbe Größe mitteln (2 mal 2)."""
    return (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4


def normals(h, tile, amp):
    h = blur((h - h.min()) / max(1e-6, h.max() - h.min()) * amp)
    px = tile / h.shape[0]
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) / (2 * px)
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) / (2 * px)
    n = np.stack([-dx, -dy, np.ones_like(h)], axis=-1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def main():
    os.makedirs(TMP, exist_ok=True)
    plane = setup()
    for name, (fn, tile, amp) in SETS.items():
        if ONLY and name != ONLY:
            continue
        build(plane, fn, 'col')
        col = render(os.path.join(TMP, name + '_col.exr'))[..., :3]
        build(plane, fn, 'h')
        h = render(os.path.join(TMP, name + '_h.exr'))[..., 0]
        if name == 'holz':   # Bretter sind klein: halbe Auflösung reicht
            col, h = half(col), half(h)
        save_jpg(to_srgb(col), os.path.join(OUT, name + '_col.jpg'), 'sRGB')
        save_jpg(normals(h, tile, amp), os.path.join(OUT, name + '_nrm.jpg'), 'Non-Color')
        print('TEXTUR', name, 'Mittel', [round(float(x), 3) for x in col.reshape(-1, 3).mean(0)],
              'Kante', round(float(np.abs(col[0] - col[-1]).mean()), 4), round(float(np.abs(col[:, 0] - col[:, -1]).mean()), 4))
    for f in os.listdir(TMP):
        os.remove(os.path.join(TMP, f))
    os.rmdir(TMP)


main()
