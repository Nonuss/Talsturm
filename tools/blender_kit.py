# Baukasten für Fahrer und Rad (Stufe 2): Röhren aus Querschnitten, Eckpunktfarbe "Col" und Materialwert "_rm"
# (0 Stoff/Gummi, 0.45 Kunststoff, 0.7 Lack, 1 Metall). Blender-Koordinaten: +X rechts, +Y vorn, +Z oben.
import math
import bmesh
import bpy
from mathutils import Vector

FABRIC, RUBBER, PLASTIC, PAINT, METAL = 0.0, 0.1, 0.45, 0.7, 1.0


def hexc(h, k=1.0):
    """sRGB-Hex nach linear (Eckpunktfarben sind im GLB linear)."""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple([(min(1, v * k)) ** 2.2 for v in c] + [1.0])


def mixc(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(4))


def V(x, y, z):
    return Vector((x, y, z))


def perp_basis(t, side):
    """Querschnitt-Achsen zu Tangente t: u möglichst entlang side, v = t x u."""
    t = t.normalized()
    u = side - t * side.dot(t)
    if u.length < 1e-6:
        u = Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0))
        u = u - t * u.dot(t)
    u.normalize()
    return u, t.cross(u).normalized()


class MB:
    """Netzbauer mit Eckpunktfarbe je Ecke und Materialwert je Eckpunkt."""

    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new('Col')
        self.rm = self.bm.verts.layers.float.new('_rm')

    def v(self, p, rm):
        vv = self.bm.verts.new(p)
        vv[self.rm] = rm
        return vv

    def f(self, vs, col, smooth=True):
        try:
            fa = self.bm.faces.new(vs)
        except ValueError:
            return None
        fa.smooth = smooth
        for k, lp in enumerate(fa.loops):
            lp[self.col] = col[k] if isinstance(col, list) else col
        return fa

    def rings(self, R, n, cap0=True, cap1=True, smooth=True):
        """R: Liste (punkte, farbe, rm). Verbindet die Ringe zu einer Röhre, Farbe je Ring (harte Streifen)."""
        vs = [[self.v(p, r[2]) for p in r[0]] for r in R]
        for i in range(len(R) - 1):
            a, b = vs[i], vs[i + 1]
            for k in range(n):
                k2 = (k + 1) % n
                c = R[i][1]
                self.f([a[k], a[k2], b[k2], b[k]], c(k) if callable(c) else c, smooth)
        for cap, ring, col in ((cap0, vs[0], R[0][1]), (cap1, vs[-1], R[-1][1])):
            if not cap:
                continue
            ctr = sum((v.co for v in ring), Vector()) / n
            cv = self.v(ctr, R[0][2] if ring is vs[0] else R[-1][2])
            cc = col(0) if callable(col) else col
            for k in range(n):
                order = [ring[k], cv, ring[(k + 1) % n]] if ring is vs[0] else [ring[k], ring[(k + 1) % n], cv]
                self.f(order, cc, smooth)
        return vs

    def ring_pts(self, c, u, v, rx, ry, n, prof=None, phase=0.0):
        pts = []
        for k in range(n):
            a = phase + 2 * math.pi * k / n
            s = prof(a) if prof else 1.0
            pts.append(c + u * (math.cos(a) * rx * s) + v * (math.sin(a) * ry * s))
        return pts

    def tube(self, path, radii, col, rm, n=12, side=Vector((1, 0, 0)), cap0=True, cap1=True, prof=None, cols=None):
        """Röhre entlang path; radii je Punkt (r oder (rx, ry)); rx liegt entlang side."""
        R = []
        for i, c in enumerate(path):
            t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)])
            u, v = perp_basis(t, side)
            r = radii[i]
            rx, ry = (r, r) if not isinstance(r, tuple) else r
            pr = prof[i] if isinstance(prof, list) else prof
            R.append((self.ring_pts(c, u, v, rx, ry, n, pr), cols[i] if cols else col, rm))
        return self.rings(R, n, cap0, cap1)

    def ellipsoid(self, c, ax, ay, az, col, rm, nu=16, nv=10, shape=None, colf=None):
        """Ellipsoid um c mit Achsen ax, ay, az (Vektoren). shape(p_lokal) verformt, colf(p_lokal) färbt."""
        rows = []
        for j in range(1, nv):
            th = math.pi * j / nv
            row = []
            for k in range(nu):
                ph = 2 * math.pi * k / nu
                lp = Vector((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)))
                if shape:
                    lp = shape(lp)
                row.append((lp, c + ax * lp.x + ay * lp.y + az * lp.z))
            rows.append(row)
        top = self.v(c + az, rm)
        bot = self.v(c - az, rm)
        vs = [[self.v(p, rm) for _, p in row] for row in rows]
        cf = lambda lp: colf(lp) if colf else col
        for k in range(nu):
            k2 = (k + 1) % nu
            self.f([top, vs[0][k], vs[0][k2]], cf(rows[0][k][0]))
            self.f([vs[-1][k], bot, vs[-1][k2]], cf(rows[-1][k][0]))
            for j in range(nv - 2):
                self.f([vs[j][k], vs[j + 1][k], vs[j + 1][k2], vs[j][k2]], cf(rows[j][k][0]))

    def box(self, c, ax, ay, az, col, rm, smooth=False):
        """Quader um c mit halben Achsen ax, ay, az (Vektoren)."""
        P = [c + ax * sx + ay * sy + az * sz for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        vs = [self.v(p, rm) for p in P]
        for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            self.f([vs[i] for i in q], col, smooth)

    def build(self, name, mat=None):
        me = bpy.data.meshes.new(name)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        self.bm.free()
        me.color_attributes.active_color = me.color_attributes['Col']
        me.color_attributes.render_color_index = 0
        ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        ob.data.materials.append(mat or get_mat())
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
    bsdf.inputs['Roughness'].default_value = 0.6
    return m


def empty(name, p):
    ob = bpy.data.objects.new(name, None)
    ob.location = p
    bpy.context.collection.objects.link(ob)
    return ob


def count_tris(obs):
    n = 0
    for ob in obs:
        if ob.type == 'MESH':
            ob.data.calc_loop_triangles()
            n += len(ob.data.loop_triangles)
    return n


def export_glb(path):
    for ob in bpy.context.scene.objects:
        ob.select_set(ob.type in ('MESH', 'EMPTY', 'ARMATURE'))
    props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_apply=False, export_yup=True,
              export_animations=False, export_skins=True)
    for k, v in (('export_vertex_color', 'ACTIVE'), ('export_all_vertex_colors', False),
                 ('export_active_vertex_color_when_no_material', True), ('export_materials', 'NONE'),
                 ('export_attributes', True), ('export_extras', False), ('export_def_bones', True)):
        if k in props:
            kw[k] = v
    bpy.ops.export_scene.gltf(**kw)


def render_preview(path, loc, rot, target=None, res=(1400, 900), lens=50):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'VERTEX'
    sc.display.shading.show_shadows = True
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = path
    if not sc.world:
        sc.world = bpy.data.worlds.new('W')
    cam = bpy.data.cameras.new('Cam')
    cam.lens = lens
    co = bpy.data.objects.new('Cam', cam)
    sc.collection.objects.link(co)
    sc.camera = co
    co.location = loc
    if target is not None:
        d = (Vector(target) - Vector(loc))
        co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    else:
        co.rotation_euler = rot
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(co)
