# Menschen für den Bikepark (v26): Gäste, Arbeiter und andere Radfahrer als Baukasten aus Teilen, stehend, Arme hängen.
# Farbe kommt erst im Spiel (src/render/people.js): Eckpunktfarbe Col = (Umgebungsverdeckung, Maske Zweitfarbe, Maske dunkel).
# Gewichte im Namensschema des Skeletts BONES; das Spiel baut daraus sein eigenes Skelett ohne Knochenrollen.
# Dazu RadFern: das Rad aus blender_bike.py ausgedünnt.
# Aufruf: Blender -b --factory-startup -P tools/blender_people.py -- public/models/people.glb [vorschau-praefix]
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blender_kit import MB, V, export_glb, render_preview, count_tris, FABRIC  # noqa: E402
from blender_bike import build_bike  # noqa: E402

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGV[0] if ARGV else 'public/models/people.glb'
PREVIEW = ARGV[1] if len(ARGV) > 1 else None
A, B2, DK = (1, 0, 0, 1), (1, 1, 0, 1), (1, 0, 1, 1)      # Grundfarbe, Zweitfarbe, dunkel

J = {'Hips': V(0, 0, 0.94), 'Spine': V(0, 0, 1.02), 'Chest': V(0, 0, 1.2), 'Neck': V(0, -0.005, 1.465), 'Head': V(0, 0.005, 1.53), 'HeadEnd': V(0, 0.01, 1.745)}
for s, sx in (('L', -1), ('R', 1)):
    J['UpperArm' + s], J['ForeArm' + s], J['Hand' + s] = V(sx * 0.178, 0, 1.415), V(sx * 0.226, -0.012, 1.13), V(sx * 0.246, 0.03, 0.878)
    J['HandEnd' + s] = V(sx * 0.25, 0.05, 0.78)
    J['Thigh' + s], J['Shin' + s], J['Foot' + s], J['FootEnd' + s] = V(sx * 0.09, 0, 0.92), V(sx * 0.1, 0.012, 0.5), V(sx * 0.105, -0.015, 0.085), V(sx * 0.118, 0.17, 0.03)
BONES = {'Hips': ('Hips', 'Spine', None), 'Spine': ('Spine', 'Chest', 'Hips'), 'Chest': ('Chest', 'Neck', 'Spine'), 'Neck': ('Neck', 'Head', 'Chest'), 'Head': ('Head', 'HeadEnd', 'Neck')}
for s in 'LR':
    BONES['UpperArm' + s] = ('UpperArm' + s, 'ForeArm' + s, 'Chest')
    BONES['ForeArm' + s] = ('ForeArm' + s, 'Hand' + s, 'UpperArm' + s)
    BONES['Hand' + s] = ('Hand' + s, 'HandEnd' + s, 'ForeArm' + s)
    BONES['Thigh' + s] = ('Thigh' + s, 'Shin' + s, 'Hips')
    BONES['Shin' + s] = ('Shin' + s, 'Foot' + s, 'Thigh' + s)
    BONES['Foot' + s] = ('Foot' + s, 'FootEnd' + s, 'Shin' + s)


def activate(ob):
    bpy.context.view_layer.update()
    for o in bpy.context.view_layer.objects:
        if o:
            o.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)


def lerp_path(P, k):
    out = []
    for a, b in zip(P, P[1:]):
        out += [a.lerp(b, i / k) for i in range(k)]
    return out + [P[-1]]


def rad(vals, n):
    out = []
    for i in range(n):
        x = i / (n - 1) * (len(vals) - 1)
        a = min(len(vals) - 2, int(x))
        out.append(vals[a] + (vals[a + 1] - vals[a]) * (x - a))
    return out


def limb(m, P, R, col=A, n=16, k=4, cap0=True, cap1=True):
    pts = lerp_path(P, k)
    m.tube(pts, rad(R, len(pts)), col, FABRIC, n=n, side=V(1, 0, 0), cap0=cap0, cap1=cap1)


def rings(m, spec, col=A, n=28, cap0=True, cap1=True):
    """spec: (z, rx, vorn, hinten, y); leicht kantiger Querschnitt."""
    R = []
    for z, rx, f, b, y in spec:
        pts = []
        for i in range(n):
            a = 2 * math.pi * i / n
            ca, sa = math.cos(a), math.sin(a)
            r = (abs(ca) ** 2.3 + abs(sa) ** 2.3) ** (-1 / 2.3)
            pts.append(V(ca * r * rx, y + sa * r * (f if sa > 0 else b), z))
        R.append((pts, col, FABRIC))
    m.rings(R, n, cap0, cap1)


def finish(m, name, voxel=0.011, tris=700, folds=0.0, colf=None, thick=0):
    """Hülle vereinigen, Falten, ausdünnen, Farbe je Eckpunkt."""
    ob = m.build(name)
    if thick:
        t = ob.modifiers.new('T', 'SOLIDIFY')
        t.thickness, t.offset = thick, -1
        activate(ob)
        bpy.ops.object.modifier_apply(modifier='T')
    if voxel:
        r = ob.modifiers.new('R', 'REMESH')
        r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', voxel, True
        s = ob.modifiers.new('S', 'SMOOTH')
        s.factor, s.iterations = 0.5, 4
        activate(ob)
        bpy.ops.object.modifier_apply(modifier='R')
        bpy.ops.object.modifier_apply(modifier='S')
    if folds:
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bm.normal_update()
        for v in bm.verts:
            p = v.co
            q = Vector((p.x * 9, p.y * 9, p.z * 17 + 3 * noise.noise(p * 7)))
            v.co = p + v.normal * folds * (1 - abs(noise.noise(q)) * 3.2)
        bm.to_mesh(ob.data)
        bm.free()
    n = count_tris([ob])
    if n > tris:
        d = ob.modifiers.new('D', 'DECIMATE')
        d.ratio = tris / n
        activate(ob)
        bpy.ops.object.modifier_apply(modifier='D')
    if voxel:
        me = ob.data
        for a in list(me.color_attributes):
            me.color_attributes.remove(a)
        c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        for lp in me.loops:
            c.data[lp.index].color = colf(me.vertices[lp.vertex_index].co) if colf else A
        me.color_attributes.active_color = c
    for f in ob.data.polygons:
        f.use_smooth = True
    return ob


def smooth(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


TORSO = [(0.8, 0.165, 0.105, 0.125, -0.012), (0.88, 0.168, 0.107, 0.125, -0.012), (0.96, 0.158, 0.105, 0.108, -0.006), (1.04, 0.15, 0.103, 0.095, 0.0),
         (1.12, 0.155, 0.108, 0.098, 0.0), (1.22, 0.17, 0.118, 0.108, 0.0), (1.31, 0.18, 0.118, 0.112, -0.004), (1.38, 0.18, 0.1, 0.105, -0.008),
         (1.43, 0.15, 0.078, 0.088, -0.01), (1.465, 0.09, 0.066, 0.07, -0.008), (1.49, 0.068, 0.06, 0.062, -0.004)]


def torso(m, grow, z0, z1, flare=0.0):
    sp = []
    for z, rx, f, b, y in TORSO:
        if z0 - 1e-6 <= z <= z1 + 1e-6:
            g = grow + flare * max(0.0, 1.05 - z) / 0.25
            sp.append((z, rx + g, f + g, b + g, y))
    rings(m, sp)


def shirt():
    m = MB()
    torso(m, 0.016, 0.8, 1.465, 0.022)
    for s in 'LR':
        a, e = J['UpperArm' + s], J['ForeArm' + s]
        sx = 1 if s == 'R' else -1
        limb(m, [a + V(-sx * 0.09, -0.004, 0.0), a + V(-sx * 0.03, -0.002, -0.004), a + V(sx * 0.008, 0, -0.04), a.lerp(e, 0.62)], [0.05, 0.058, 0.066, 0.068])
    return finish(m, 'Hemd', 0.01, 1700, 0.0035, lambda p: B2 if p.z > 1.462 and abs(p.x) < 0.1 else A)


def sleeves():
    m = MB()
    for s in 'LR':
        a, e, w = J['UpperArm' + s], J['ForeArm' + s], J['Hand' + s]
        limb(m, [a.lerp(e, 0.4), e, w + (w - e) * 0.02], [0.058, 0.053, 0.05, 0.042])
    return finish(m, 'AermelLang', 0.01, 640, 0.004)


def arms():
    m = MB()
    for s, sx in (('L', -1), ('R', 1)):
        a, e, w, h = J['UpperArm' + s], J['ForeArm' + s], J['Hand' + s], J['HandEnd' + s]
        limb(m, [a, e, w], [0.05, 0.046, 0.041, 0.043, 0.036, 0.026])
        # Hand leicht gekrümmt: Fläche, Finger als Block, Daumen nach vorn
        limb(m, [w, w.lerp(h, 0.5), h + V(-sx * 0.012, 0.012, -0.012)], [0.026, 0.036, 0.026], n=12, k=3)
        for k in range(4):
            q = w.lerp(h, 0.75) + V(0, -0.024 + k * 0.017, 0)
            limb(m, [q, h + V(-sx * 0.004, -0.02 + k * 0.017, -0.03), h + V(-sx * 0.026, -0.018 + k * 0.016, -0.062 + 0.01 * abs(k - 1.5))], [0.0115, 0.011, 0.008], n=8, k=2)
        limb(m, [w.lerp(h, 0.15) + V(0, 0.02, 0), w.lerp(h, 0.55) + V(-sx * 0.012, 0.048, 0), w.lerp(h, 0.9) + V(-sx * 0.024, 0.052, 0)], [0.013, 0.013, 0.009], n=8, k=2)
    return finish(m, 'Arme', 0.0065, 900)


def shorts():
    m = MB()
    rings(m, [(z, rx + 0.014, f + 0.012, b + 0.014, y) for z, rx, f, b, y in TORSO if z <= 1.0] + [(1.0, 0.162, 0.112, 0.112, -0.004)])
    for s in 'LR':
        h, k = J['Thigh' + s], J['Shin' + s]
        limb(m, [h + V(0, 0, 0.02), h.lerp(k, 0.4), h.lerp(k, 0.88)], [0.1, 0.098, 0.09, 0.086])
    return finish(m, 'Hose', 0.012, 900, 0.004, lambda p: B2 if p.z > 0.975 else A)


def trousers():
    m = MB()
    for s in 'LR':
        k, a, h = J['Shin' + s], J['Foot' + s], J['Thigh' + s]
        limb(m, [h.lerp(k, 0.7), k, k.lerp(a, 0.5), a + V(0, 0.008, -0.025)], [0.082, 0.077, 0.072, 0.068, 0.062, 0.064])
    return finish(m, 'HoseLang', 0.012, 640, 0.005)


def legs():
    m = MB()
    for s in 'LR':
        h, k, a = J['Thigh' + s], J['Shin' + s], J['Foot' + s]
        limb(m, [h.lerp(k, 0.6), k, k.lerp(a, 0.32) + V(0, -0.016, 0), a], [0.066, 0.057, 0.051, 0.056, 0.049, 0.04, 0.034])
    return finish(m, 'Waden', 0.01, 520, 0, lambda p: B2 if p.z < 0.24 else A)      # Socken in Zweitfarbe


def shoes():
    m = MB()
    for s, sx in (('L', -1), ('R', 1)):
        a = J['Foot' + s]
        x = a.x
        limb(m, [V(x, -0.075, 0.05), V(x, -0.02, 0.055), V(x + sx * 0.004, 0.07, 0.045), V(x + sx * 0.012, 0.15, 0.034), V(x + sx * 0.012, 0.185, 0.03)], [0.036, 0.044, 0.046, 0.043, 0.024], n=14, k=3)
        limb(m, [a + V(0, -0.02, -0.03), a + V(0, -0.012, 0.03)], [0.046, 0.043], n=14, k=2)
        m.box(V(x + sx * 0.006, 0.05, 0.012), V(0.044, 0, 0), V(0, 0.128, 0), V(0, 0, 0.012), A, FABRIC)
    return finish(m, 'Schuhe', 0.009, 560, 0, lambda p: B2 if p.z < 0.025 else A)


HC = V(0, 0.018, 1.632)


def head_shape(lp):
    q = lp.copy()
    if q.z > 0.5:
        q.z -= 0.2 * (q.z - 0.5) ** 2 / 0.5       # Schädeldach runder
        f = 1 + 0.22 * (q.z - 0.5)
        q.x, q.y = q.x * f, q.y * f
    if q.z < 0:                          # Kiefer schmaler, Kinn vor
        q.x *= 1 - 0.3 * q.z * q.z
        q.y = q.y * (1 - 0.12 * -q.z) + 0.1 * -q.z
    if q.y > 0 and abs(q.z) < 0.6:       # Gesicht flacher, Augenhöhlen
        q.y *= 0.96
        e = math.exp(-((abs(q.x) - 0.38) / 0.17) ** 2 - ((q.z - 0.06) / 0.13) ** 2)
        q.y -= 0.075 * e
    return q


def head():
    m = MB()
    m.ellipsoid(HC, V(0.078, 0, 0), V(0, 0.098, 0), V(0, 0, 0.118), A, FABRIC, nu=30, nv=22, shape=head_shape)
    limb(m, [V(0, -0.014, 1.42), V(0, -0.004, 1.5), V(0, 0.008, 1.58)], [0.064, 0.05, 0.05], n=16, k=3)
    for sx in (-1, 1):
        m.ellipsoid(HC + V(sx * 0.078, -0.008, -0.004), V(0.01, 0, 0), V(0, 0.018, 0.004), V(0, -0.004, 0.031), A, FABRIC, nu=10, nv=8)      # Ohr
    limb(m, [HC + V(0, 0.088, 0.018), HC + V(0, 0.105, -0.012), HC + V(0, 0.112, -0.03)], [0.009, 0.011, 0.015], n=10, k=2)                  # Nase
    limb(m, [HC + V(-0.02, 0.094, -0.062), HC + V(0, 0.1, -0.061), HC + V(0.02, 0.094, -0.062)], [0.005, 0.009, 0.005], n=8, k=2)           # Lippen
    ob = finish(m, 'Kopf', 0.0055, 1500, 0)
    m = MB()                             # Augen und Brauen getrennt, damit sie scharf bleiben
    for sx in (-1, 1):
        c = HC + V(sx * 0.03, 0.0795, 0.008)
        m.ellipsoid(c, V(0.0125, 0, 0), V(0, 0.0115, 0), V(0, 0, 0.0085), B2, FABRIC, nu=20, nv=14, colf=lambda lp: DK if lp.y > 0.8 else B2)
        limb(m, [c + V(-0.016, 0.011 - 0.004 * -sx, 0.021), c + V(0, 0.014, 0.0235), c + V(0.016, 0.011 - 0.004 * sx, 0.021)], [0.002, 0.003, 0.002], DK, n=6, k=2)
    eyes = m.build('Augen')
    return ob, eyes


def cap_shell(m, grow, z0, back=0.0, col=A, n=30, nv=10):
    """Schale über dem Schädel ab Höhe z0 (vorn), hinten um back tiefer."""
    top = m.v(HC + V(0, 0, head_shape(V(0, 0, 1)).z * (0.118 + grow)), FABRIC)
    rows = []
    for j in range(1, nv + 1):
        row = []
        for k in range(n):
            ph = 2 * math.pi * k / n
            low = z0 - back * (0.5 - 0.5 * math.sin(ph))
            th = j / nv * math.acos(max(-0.95, min(0.95, low)))
            lp = head_shape(Vector((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th))))
            row.append(m.v(HC + V(lp.x * (0.078 + grow), lp.y * (0.098 + grow), lp.z * (0.118 + grow)), FABRIC))
        rows.append(row)
    for k in range(n):
        k2 = (k + 1) % n
        m.f([top, rows[0][k], rows[0][k2]], col)
        for j in range(nv - 1):
            m.f([rows[j][k], rows[j + 1][k], rows[j + 1][k2], rows[j][k2]], col)
    return rows


def solid(m, name, t=0.006, tris=600):
    ob = m.build(name)
    s = ob.modifiers.new('So', 'SOLIDIFY')
    s.thickness, s.offset = t, 1
    activate(ob)
    bpy.ops.object.modifier_apply(modifier='So')
    n = count_tris([ob])
    if n > tris:
        d = ob.modifiers.new('D', 'DECIMATE')
        d.ratio = tris / n
        bpy.ops.object.modifier_apply(modifier='D')
    for f in ob.data.polygons:
        f.use_smooth = True
    return ob


def hair(kind):
    m = MB()
    cap_shell(m, 0.012, 0.44, 0.8)
    for sx in (-1, 1):
        limb(m, [HC + V(sx * 0.076, 0.02, 0.05), HC + V(sx * 0.082, 0.0, 0.01)], [0.012, 0.007], n=8, k=2)
    if kind == 'HaarLang':
        for x, r in ((-0.07, 0.024), (-0.045, 0.03), (0, 0.034), (0.045, 0.03), (0.07, 0.024)):
            y = -0.075 + abs(x) * 0.7
            limb(m, [HC + V(x * 0.9, y, 0.04), HC + V(x * 1.08, y - 0.012, -0.07), HC + V(x * 1.15, y - 0.012, -0.17), HC + V(x, y - 0.006, -0.235)], [r, r * 1.05, r * 0.95, 0.008], n=10, k=3)
    if kind == 'HaarZopf':
        limb(m, [HC + V(0, -0.09, 0.03), HC + V(0, -0.14, 0.025), HC + V(0, -0.155, -0.06), HC + V(0, -0.13, -0.17)], [0.02, 0.03, 0.028, 0.008], n=10, k=3)
    ob = finish(m, kind, 0.0065, 760, 0.0025, None, 0.022)
    return ob


def beard():
    m = MB()
    limb(m, [HC + V(-0.068, 0.02, -0.03), HC + V(-0.052, 0.06, -0.085), HC + V(0, 0.088, -0.112), HC + V(0.052, 0.06, -0.085), HC + V(0.068, 0.02, -0.03)], [0.012, 0.022, 0.026, 0.022, 0.012], n=10, k=3)
    limb(m, [HC + V(-0.032, 0.088, -0.056), HC + V(0, 0.104, -0.046), HC + V(0.032, 0.088, -0.056)], [0.006, 0.009, 0.006], n=8, k=2)
    return finish(m, 'Bart', 0.006, 320, 0.002)


def cap():
    m = MB()
    cap_shell(m, 0.014, 0.3, 0.25)
    pts = []
    for k in range(9):                   # Schild nach vorn
        a = math.radians(30 + 120 * k / 8)
        pts.append((HC + V(math.cos(a) * 0.089, math.sin(a) * 0.106, 0.043), HC + V(math.cos(a) * 0.085, 0.045 + math.sin(a) * 0.135, 0.026 + 0.006 * math.sin(a))))
    vs = [(m.v(a, 0), m.v(b, 0)) for a, b in pts]
    for (a, b), (c, d) in zip(vs, vs[1:]):
        m.f([a, b, d, c], B2)
    return solid(m, 'Kappe', 0.004, 520)


def bike_helmet():
    """Halbschale mit Lüftungsrillen und Schirm, Riemen am Kinn."""
    m = MB()
    rows = cap_shell(m, 0.026, 0.2, 0.55, n=36, nv=12)
    for j, row in enumerate(rows):
        for k, v in enumerate(row):
            a = 2 * math.pi * k / 36
            g = 0.5 + 0.5 * math.cos(a * 6)
            if 2 <= j <= 8 and g > 0.8:
                v.co -= (v.co - HC).normalized() * 0.013
    for f in m.bm.faces:
        ang = [2 * math.pi * k / 36 for k in range(36)]
        c = f.calc_center_median() - HC
        a = math.atan2(c.y / 0.12, c.x / 0.1)
        if 0.5 + 0.5 * math.cos(a * 6) > 0.8 and 0.03 < c.z < 0.128:
            for lp in f.loops:
                lp[m.col] = DK
    vs = []
    for k in range(9):
        a = math.radians(35 + 110 * k / 8)
        vs.append((m.v(HC + V(math.cos(a) * 0.1, math.sin(a) * 0.118, 0.055), 0), m.v(HC + V(math.cos(a) * 0.092, 0.04 + math.sin(a) * 0.145, 0.052), 0)))
    for (a, b), (c, d) in zip(vs, vs[1:]):
        m.f([a, b, d, c], B2)
    ob = solid(m, 'Radhelm', 0.007, 1000)
    m = MB()
    for sx in (-1, 1):
        limb(m, [HC + V(sx * 0.092, 0.02, 0.02), HC + V(sx * 0.082, 0.035, -0.06), HC + V(0, 0.055, -0.128)], [0.004, 0.004, 0.004], DK, n=6, k=3)
    st = m.build('Riemen')
    activate(ob)
    st.select_set(True)
    bpy.ops.object.join()
    return ob


def hard_hat():
    m = MB()
    cap_shell(m, 0.024, 0.22, 0.0)
    n = 32
    a = [m.v(HC + V(math.cos(2 * math.pi * k / n) * 0.1, math.sin(2 * math.pi * k / n) * 0.12, 0.028), 0) for k in range(n)]
    b = [m.v(HC + V(math.cos(2 * math.pi * k / n) * 0.118, math.sin(2 * math.pi * k / n) * (0.165 if math.sin(2 * math.pi * k / n) > 0 else 0.136), 0.02), 0) for k in range(n)]
    for k in range(n):
        m.f([a[k], b[k], b[(k + 1) % n], a[(k + 1) % n]], A)
    ob = solid(m, 'Bauhelm', 0.004, 620)
    m = MB()
    limb(m, [HC + V(0, 0.115, 0.06), HC + V(0, 0.08, 0.128), HC + V(0, 0, 0.148), HC + V(0, -0.08, 0.128), HC + V(0, -0.115, 0.06)], [0.008, 0.012, 0.012, 0.012, 0.008], A, n=8, k=3)
    r = m.build('Rippe')
    activate(ob)
    r.select_set(True)
    bpy.ops.object.join()
    return ob


def vest():
    m = MB()
    torso(m, 0.026, 0.88, 1.43, 0.012)
    for s, sx in (('L', -1), ('R', 1)):
        a = J['UpperArm' + s]
        limb(m, [a + V(-sx * 0.08, 0, 0.012), a + V(-sx * 0.005, 0, 0.002)], [0.07, 0.077], k=3)

    def colf(p):
        if abs(p.z - 1.02) < 0.024 or abs(p.z - 1.14) < 0.024 or (abs(abs(p.x) - 0.1) < 0.022 and p.z > 1.14):
            return B2                    # Reflexstreifen
        if abs(p.x) < 0.007 and p.y > 0:
            return DK                    # Reißverschluss
        return A
    return finish(m, 'Weste', 0.009, 1900, 0.003, colf)


def apron():
    m = MB()
    R = []
    for z, w, y in ((1.0, 0.15, 0.125), (0.9, 0.165, 0.135), (0.75, 0.17, 0.135), (0.58, 0.17, 0.13)):
        R.append([V(x * w, y - 0.075 * abs(x) ** 2.2, z) for x in [-1 + 2 * k / 10 for k in range(11)]])
    vs = [[m.v(p, 0) for p in r] for r in R]
    for a, b in zip(vs, vs[1:]):
        for k in range(10):
            m.f([a[k], a[k + 1], b[k + 1], b[k]], B2 if a is vs[0] and k in (0, 9) else A)
    return solid(m, 'Schuerze', 0.005, 200)


def backpack():
    m = MB()
    m.ellipsoid(V(0, -0.19, 1.2), V(0.13, 0, 0), V(0, 0.085, 0), V(0, 0, 0.2), A, FABRIC, nu=20, nv=14,
                shape=lambda lp: lp / max(1e-6, (abs(lp.x) ** 3.2 + abs(lp.y) ** 3.2 + abs(lp.z) ** 3.2) ** (1 / 3.2)))
    for sx in (-1, 1):
        limb(m, [V(sx * 0.09, -0.12, 1.42), V(sx * 0.1, 0.0, 1.462), V(sx * 0.1, 0.112, 1.36), V(sx * 0.12, 0.12, 1.22), V(sx * 0.165, 0.02, 1.08), V(sx * 0.1, -0.13, 1.05)], [0.016] * 6, B2, n=8, k=3)
    return finish(m, 'Rucksack', 0.0095, 760, 0.003, lambda p: B2 if p.y > -0.1 else (DK if abs(p.z - 1.27) < 0.008 and p.y < -0.2 else A))


def sunglasses():
    m = MB()
    for sx in (-1, 1):
        m.ellipsoid(HC + V(sx * 0.031, 0.096, 0.008), V(0.027, -sx * 0.007, 0), V(0, 0.004, 0), V(0, 0, 0.019), DK, FABRIC, nu=14, nv=8)
        limb(m, [HC + V(sx * 0.056, 0.086, 0.012), HC + V(sx * 0.08, 0.05, 0.012), HC + V(sx * 0.082, -0.02, 0.008)], [0.003] * 3, DK, n=5, k=2)
    limb(m, [HC + V(-0.012, 0.101, 0.012), HC + V(0.012, 0.101, 0.012)], [0.003, 0.003], DK, n=5, k=2)
    return m.build('Brille')


def skin(ob, cands):
    """Nächster Knochen, an den Gelenken weich gemischt."""
    for n in cands:
        ob.vertex_groups.new(name=n)
    seg = {n: (J[BONES[n][0]], J[BONES[n][1]], BONES[n][2]) for n in cands}
    for v in ob.data.vertices:
        p, D = v.co, []
        for n, (h, t, par) in seg.items():
            ab = t - h
            tt = max(0.0, min(1.0, (p - h).dot(ab) / ab.length_squared))
            D.append(((p - (h + ab * tt)).length, n, tt))
        D.sort()
        d0, n0, t0 = D[0]
        w = {n0: 1.0}
        par = seg[n0][2]
        if par in seg and t0 < 0.3:
            k = 0.5 * (1 - smooth(t0 / 0.3))
            w = {n0: 1 - k, par: k}
        kids = [n for n in seg if seg[n][2] == n0 and (seg[n][0] - seg[n0][1]).length < 0.05]
        if kids and t0 > 0.7:
            kid = min(kids, key=lambda n: (p - seg[n][1]).length)
            k = 0.5 * smooth((t0 - 0.7) / 0.3)
            w[kid] = k
            w[n0] -= k
        # Schulter und Leiste: Rumpf und Gliedmaße weich nach Abstand mischen
        for n in cands:
            if n[:-1] in ('UpperArm', 'Thigh') and seg[n][2] in seg:
                h = seg[n][0]
                r = 0.1 if n[:-1] == 'UpperArm' else 0.13
                d = (p - h).length
                if d < r and n in (n0, ) or (d < r and n0 == seg[n][2]):
                    k = 0.5 * (1 - smooth(d / r))
                    if n0 == n:
                        w[n], w[seg[n][2]] = 1 - k, k
                    else:
                        w = {n0: 1 - k, n: k}
        for n, x in w.items():
            if x > 1e-3:
                ob.vertex_groups[n].add([v.index], x, 'REPLACE')
    ob.parent = ARM
    ob.modifiers.new('Skin', 'ARMATURE').object = ARM


def armature():
    a = bpy.data.armatures.new('Skelett')
    ob = bpy.data.objects.new('Mensch', a)
    bpy.context.collection.objects.link(ob)
    activate(ob)
    bpy.ops.object.mode_set(mode='EDIT')
    for n, (h, t, par) in BONES.items():
        b = a.edit_bones.new(n)
        b.head, b.tail = J[h], J[t]
        if par:
            b.parent = a.edit_bones[par]
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def bake(obs, others, distance=0.16):
    """Umgebungsverdeckung nur zwischen den Teilen, die immer zusammen zu sehen sind, in den Rotkanal."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples, sc.cycles.device = 32, 'CPU'
    if not sc.world:
        sc.world = bpy.data.worlds.new('W')
    sc.world.light_settings.distance = distance
    for o in others:
        o.hide_render = True
    for ob in obs:
        ob.hide_render = False
    for ob in obs:
        me = ob.data
        ao = me.color_attributes.new('AO', 'FLOAT_COLOR', 'CORNER')
        me.color_attributes.active_color = ao
        activate(ob)
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        a = [d.color[0] for d in me.color_attributes['AO'].data]
        for c, x in zip(me.color_attributes['Col'].data, a):
            c.color = (0.4 + 0.6 * x, c.color[1], c.color[2], 1)
        me.color_attributes.remove(me.color_attributes['AO'])
        me.color_attributes.active_color = me.color_attributes['Col']
        me.color_attributes.render_color_index = me.color_attributes.find('Col')
    for o in others:
        o.hide_render = False


bpy.ops.wm.read_factory_settings(use_empty=True)
bike, _ = build_bike()
bike = [o for o in bike if o.type == 'MESH']
activate(bike[0])
for o in bike:
    o.select_set(True)
bpy.ops.object.join()
rad_ob = bpy.context.view_layer.objects.active
rad_ob.name = 'RadFern'
d = rad_ob.modifiers.new('D', 'DECIMATE')
d.ratio = 5200 / count_tris([rad_ob])
bpy.ops.object.modifier_apply(modifier='D')
for o in [o for o in bpy.context.scene.objects if o.type == 'EMPTY']:
    bpy.data.objects.remove(o)

ARM = armature()
LOW = []
LR = lambda *n: [x + s for x in n for s in 'LR']
HEAD = ['Neck', 'Head']
kopf, augen = head()
core = [(kopf, ['Chest'] + HEAD), (augen, ['Head']), (shirt(), ['Hips', 'Spine', 'Chest', 'Neck'] + LR('UpperArm', 'ForeArm')), (arms(), LR('UpperArm', 'ForeArm', 'Hand')),
        (shorts(), ['Hips', 'Spine'] + LR('Thigh', 'Shin')), (legs(), LR('Thigh', 'Shin', 'Foot')), (shoes(), LR('Foot'))]
extra = [(sleeves(), LR('UpperArm', 'ForeArm')), (trousers(), LR('Thigh', 'Shin')), (hair('HaarKurz'), ['Head']), (hair('HaarLang'), ['Head']), (hair('HaarZopf'), ['Head']),
         (beard(), ['Head']), (cap(), ['Head']), (bike_helmet(), ['Head']), (hard_hat(), ['Head']), (vest(), ['Hips', 'Spine', 'Chest'] + LR('UpperArm')),
         (apron(), ['Hips'] + LR('Thigh')), (backpack(), ['Spine', 'Chest']), (sunglasses(), ['Head'])]
allp = [p[0] for p in core + extra]
bake([p[0] for p in core], [p[0] for p in extra] + [rad_ob])
for ob, _ in extra:
    bake([ob], [o for o in allp + [rad_ob] if o is not ob])
for ob, c in core + extra:
    skin(ob, c)
for ob, c in core + extra + [(rad_ob, None)]:      # grobe Fassung für die Ferne
    n = count_tris([ob])
    lo = ob.copy()
    lo.data = ob.data.copy()
    lo.name = ob.name + '_L'
    lo.modifiers.clear()
    bpy.context.collection.objects.link(lo)
    d = lo.modifiers.new('D', 'DECIMATE')
    d.ratio = (0.12 if c is None else 0.2) if n > 200 else 0.5
    activate(lo)
    bpy.ops.object.modifier_apply(modifier='D')
    if c is not None:
        lo.parent = ARM
        lo.modifiers.new('Skin', 'ARMATURE').object = ARM
    LOW.append(lo)
for ob in allp + [rad_ob] + LOW:
    print('TEIL', ob.name, count_tris([ob]))
if PREVIEW:
    for ob in LOW + [rad_ob]:
        ob.hide_render = True
    look = {'Kopf': (0.55, 0.33, 0.23), 'Arme': (0.55, 0.33, 0.23), 'Waden': (0.55, 0.33, 0.23), 'Hemd': (0.08, 0.2, 0.32), 'Hose': (0.12, 0.11, 0.09), 'Schuhe': (0.05, 0.05, 0.05), 'HaarKurz': (0.07, 0.04, 0.02), 'Augen': (0.8, 0.8, 0.8)}
    keep = {}
    for ob in allp:
        ob.hide_render = ob.name not in look
        if ob.name in look:
            C, k = ob.data.color_attributes['Col'], look[ob.name]
            keep[ob.name] = [tuple(c.color) for c in C.data]
            for c in C.data:
                r, g, b, _ = c.color
                q = [x * r for x in k]
                if g > 0.5:
                    q = [0.75 * r] * 3
                if b > 0.5:
                    q = [0.01] * 3
                c.color = (*q, 1)
    render_preview(PREVIEW + '_ganz.png', (1.6, 3.2, 1.3), None, target=(0, 0, 0.9), lens=48, res=(900, 1100))
    render_preview(PREVIEW + '_kopf.png', (0.4, 1.1, 1.7), None, target=(0, 0, 1.6), lens=70, res=(900, 900))
    for ob in allp:
        ob.hide_render = False
        if ob.name in keep:
            for c, k in zip(ob.data.color_attributes['Col'].data, keep[ob.name]):
                c.color = k
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
export_glb(OUT)
print('GESCHRIEBEN', OUT, os.path.getsize(OUT))
