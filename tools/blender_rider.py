# Fahrer für Talsturm (Stufe 2): Enduro-Fahrer mit Fullface-Helm, Brille, weitem Trikot, Shorts, Knieschonern,
# Handschuhen und Schuhen, in Grundhaltung auf dem Rad aus blender_bike.py. Skelett mit 19 Knochen, Gewichte selbst
# gerechnet (nächster Knochen, weich an den Gelenken). Export zusammen mit dem Rad als GLB.
# Aufruf: Blender -b --factory-startup -P tools/blender_rider.py -- public/models/rider.glb [vorschau-praefix]
import math
import os
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blender_kit import MB, V, hexc, mixc, perp_basis, export_glb, render_preview, count_tris, FABRIC, RUBBER, PLASTIC, PAINT, METAL  # noqa: E402
from blender_bike import build_bike, BB  # noqa: E402

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGV[0] if ARGV else 'public/models/rider.glb'
PREVIEW = ARGV[1] if len(ARGV) > 1 else None

# Farben nach Design-System: Nadelwald, Farnlicht, Papier, Lehm
JERSEY = hexc('#2D4A3A')
JERSEY_D = hexc('#1C3127')
FERN = hexc('#C6D64A')
SHORTS = hexc('#2A2C2B')
SHORTS_D = hexc('#1B1C1C')
LEHM = hexc('#B5653A')
PAPER = hexc('#EEE9DD')
PAD = hexc('#161817')
SOCK = hexc('#3A3D3B')
SHOE = hexc('#1E1D1C')
SOLE = hexc('#5A4636')
GLOVE = hexc('#262928')
LENS = hexc('#D88A3A')
NECKC = hexc('#202422')

L_TH, L_SH, L_UA, L_FA = 0.45, 0.44, 0.30, 0.27


def ik(a, t, l1, l2, pole):
    d = t - a
    L = max(abs(l1 - l2) + 0.03, min(d.length, (l1 + l2) * 0.998))
    d.normalize()
    x = (l1 * l1 - l2 * l2 + L * L) / (2 * L)
    h = math.sqrt(max(0.0, l1 * l1 - x * x))
    p = (pole - d * pole.dot(d)).normalized()
    return a + d * x + p * h


def skeleton(pts):
    """Gelenke der Grundhaltung aus den Punkten des Rads (Griffe, Tretlager)."""
    T = V(0, math.sin(math.radians(52)), math.cos(math.radians(52)))
    J = {}
    J['HipC'] = BB + V(0, -0.12, 0.79)
    J['Pelvis'] = J['HipC'] - T * 0.1
    J['SpineM'] = J['HipC'] + T * 0.24
    J['Neck'] = J['HipC'] + T * 0.5 + V(0, 0, 0.02)
    J['HeadB'] = J['Neck'] + V(0, 0.035, 0.075)
    J['HeadT'] = J['HeadB'] + V(0, 0.07, 0.2)
    for s, sx in (('L', -1), ('R', 1)):
        hip = J['HipC'] + V(sx * 0.092, 0, 0)
        ball = BB + V(sx * 0.125, sx * 0.17, 0.028)
        ankle = ball + V(0, -0.125, 0.075)
        J['Hip' + s], J['Ball' + s], J['Ankle' + s] = hip, ball, ankle
        J['Toe' + s] = ball + V(0, 0.075, -0.004)
        J['Knee' + s] = ik(hip, ankle, L_TH, L_SH, V(sx * 0.15, 1, 0.2))
        sh = J['Neck'] + V(sx * 0.185, -0.03, -0.045)
        grip = pts['P_Grip' + s]
        wrist = grip + (sh - grip).normalized() * 0.075 + V(0, 0, 0.012)
        J['Clav' + s] = J['Neck'] + V(sx * 0.03, -0.02, -0.035)
        J['Sh' + s], J['Grip' + s], J['Wrist' + s] = sh, grip, wrist
        J['Elbow' + s] = ik(sh, wrist, L_UA, L_FA, V(sx * 1, -0.5, -0.35))
    return J, T


def bone_defs(J):
    B = {'Hips': (J['Pelvis'], J['HipC'], None), 'Spine': (J['HipC'], J['SpineM'], 'Hips'),
         'Chest': (J['SpineM'], J['Neck'], 'Spine'), 'Neck': (J['Neck'], J['HeadB'], 'Chest'),
         'Head': (J['HeadB'], J['HeadT'], 'Neck')}
    for s in 'LR':
        B['Shoulder' + s] = (J['Clav' + s], J['Sh' + s], 'Chest')
        B['UpperArm' + s] = (J['Sh' + s], J['Elbow' + s], 'Shoulder' + s)
        B['ForeArm' + s] = (J['Elbow' + s], J['Wrist' + s], 'UpperArm' + s)
        B['Hand' + s] = (J['Wrist' + s], J['Grip' + s], 'ForeArm' + s)
        B['Thigh' + s] = (J['Hip' + s], J['Knee' + s], 'Hips')
        B['Shin' + s] = (J['Knee' + s], J['Ankle' + s], 'Thigh' + s)
        B['Foot' + s] = (J['Ankle' + s], J['Toe' + s], 'Shin' + s)
    return B


def chain(points, per=3):
    """Glatter Weg durch die Gelenke (Catmull-Rom), per Zwischenpunkte je Abschnitt."""
    out = []
    P = [points[0]] + points + [points[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(per):
            t = k / per
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(points[-1])
    return out


def lerp_list(vals, n):
    """Werte gleichmäßig auf n Punkte verteilen (für Radien entlang eines Wegs)."""
    out = []
    for i in range(n):
        x = i / (n - 1) * (len(vals) - 1)
        a = int(min(len(vals) - 2, math.floor(x)))
        t = x - a
        va, vb = vals[a], vals[a + 1]
        if isinstance(va, tuple):
            out.append(tuple(va[j] + (vb[j] - va[j]) * t for j in range(2)))
        else:
            out.append(va + (vb - va) * t)
    return out


def torso(J, T):
    m = MB()
    H = J['HipC']
    spec = [(-0.03, 0.158, 0.118), (0.06, 0.152, 0.112), (0.16, 0.152, 0.116), (0.26, 0.165, 0.124), (0.35, 0.18, 0.126),
            (0.42, 0.19, 0.12), (0.47, 0.18, 0.1), (0.505, 0.115, 0.08), (0.53, 0.07, 0.062), (0.555, 0.064, 0.058)]
    n = 24

    def col(i):
        def f(k):
            a = 2 * math.pi * k / n
            front, side = math.sin(a), abs(math.cos(a))
            if i == 3 and front > 0.2:
                return FERN                      # Brustband
            if i >= 7:
                return JERSEY_D                  # Kragen
            if side > 0.85:
                return JERSEY_D                  # Seitenteile
            return JERSEY
        return f
    R = []
    for i, (t, rx, ry) in enumerate(spec):
        c = H + T * t + V(0, -0.01 * (t > 0.45), 0.02 * (t > 0.45))
        u, v = perp_basis(T, V(1, 0, 0))
        # Rücken etwas flacher, Brust runder, leichtes Flattern am Saum
        prof = lambda a, i=i: 1.0 + 0.05 * math.sin(a) + (0.02 * math.sin(a * 5) if i == 0 else 0)
        R.append((m.ring_pts(c, u, v, rx, ry, n, prof), col(i), FABRIC))
    m.rings(R, n, cap0=True, cap1=False)
    # Hals mit Halstuch
    m.tube([J['Neck'] - T * 0.04, J['Neck'] + (J['HeadB'] - J['Neck']) * 0.5, J['HeadB'] + V(0, 0, 0.03)], [0.058, 0.055, 0.05],
           NECKC, FABRIC, n=14, cap0=False)
    return m.build('RiderTorso')


def arms(J):
    m = MB()
    for s in 'LR':
        sh, el, wr, gr = J['Sh' + s], J['Elbow' + s], J['Wrist' + s], J['Grip' + s]
        start = sh + (J['Neck'] - sh) * 0.18 + V(0, 0, -0.01)
        path = chain([start, sh, el, wr], per=4)
        rad = lerp_list([0.07, 0.066, 0.056, 0.048, 0.046, 0.043, 0.04, 0.036], len(path))
        cols = [FERN if i == len(path) - 2 else (JERSEY_D if i in (5, 6) else JERSEY) for i in range(len(path))]
        m.tube(path, rad, JERSEY, FABRIC, n=14, side=V(0, 0, 1), cols=cols, cap0=False)
        # Handschuh: Stulpe, Handrücken, Faust um den Griff, Daumen
        d = (gr - wr).normalized()
        m.tube([wr - d * 0.025, wr + d * 0.012, wr + d * 0.045], [0.037, 0.035, 0.036], GLOVE, FABRIC, n=12, side=V(0, 0, 1))
        sx = -1 if s == 'L' else 1
        X = V(1, 0, 0)
        up = V(0, 0.15, 1).normalized()
        fw = X.cross(up).normalized() * -1
        c = gr + up * 0.008
        knuckle = lambda lp: FERN if (lp.z > 0.55 and abs(lp.x) < 0.5) else GLOVE
        m.ellipsoid(c, X * 0.05, fw * 0.036, up * 0.034, GLOVE, FABRIC, nu=16, nv=10, colf=knuckle)
        m.tube([wr + d * 0.02 + X * (-sx * 0.02), c + X * (-sx * 0.045) + up * 0.02 + fw * 0.02, c + X * (-sx * 0.03) + fw * 0.035],
               [0.016, 0.014, 0.012], GLOVE, FABRIC, n=8)
    return m.build('RiderArms')


def legs(J):
    m = MB()
    for s in 'LR':
        hip, kn, an, ball, toe = J['Hip' + s], J['Knee' + s], J['Ankle' + s], J['Ball' + s], J['Toe' + s]
        th = (kn - hip)
        # Bein unter der Hose: Oberschenkel unten, Knie, Wade, Knöchel; Socken ab Mitte Schienbein
        path = chain([hip + th * 0.55, kn, kn.lerp(an, 0.35), an], per=4)
        rad = lerp_list([0.064, 0.056, 0.052, 0.054, 0.05, 0.042, 0.036], len(path))
        cols = [SOCK if i >= len(path) * 0.55 else PAD for i in range(len(path))]
        cols[-3] = FERN
        m.tube(path, rad, SOCK, FABRIC, n=14, side=V(1, 0, 0), cols=cols)
        # Knieschoner: Schale vorn über Knie und Schienbein
        sh = (an - kn)
        kp = chain([kn - th.normalized() * 0.1, kn, kn + sh * 0.22, kn + sh * 0.45], per=3)
        krad = lerp_list([0.066, 0.07, 0.066, 0.06], len(kp))
        prof = lambda a: 1.0 + 0.12 * max(0.0, math.sin(a))
        pc = [PAD] * len(kp)
        pc[len(kp) // 2] = hexc('#3B3F3D')
        m.tube(kp, krad, PAD, PLASTIC, n=16, side=V(1, 0, 0), prof=prof, cols=pc)
        # Schuh: Ferse bis Spitze, flache Sohle
        f = (toe - an)
        fwd = V(0, f.y, 0).normalized()
        sp = [an - fwd * 0.07 + V(0, 0, -0.045), an - fwd * 0.02 + V(0, 0, -0.045), ball + V(0, -0.03, -0.012), ball + V(0, 0.03, -0.012),
              toe + V(0, 0.015, -0.002), toe + V(0, 0.03, 0.002)]
        srad = [(0.04, 0.032), (0.047, 0.045), (0.05, 0.036), (0.05, 0.032), (0.043, 0.026), (0.028, 0.018)]
        n = 16
        sole = lambda k: SOLE if math.sin(2 * math.pi * k / n) > 0.55 else SHOE
        m.tube(sp, srad, SHOE, RUBBER, n=n, side=V(1, 0, 0), cols=[sole] * len(sp))
        m.tube([an + V(0, -0.01, -0.045), an + V(0, -0.005, 0.02)], [(0.045, 0.05), (0.042, 0.045)], SHOE, RUBBER, n=14,
               side=V(1, 0, 0), cols=[SHOE, FERN])
    return m.build('RiderLegs')


def shorts(J, T):
    m = MB()
    H = J['HipC']
    u, v = perp_basis(T, V(1, 0, 0))
    m.ellipsoid(H + T * 0.01 + v * -0.005, V(1, 0, 0) * 0.155, v * 0.12, T * 0.1, SHORTS, FABRIC, nu=20, nv=12)
    for s, sx in (('L', -1), ('R', 1)):
        hip, kn = J['Hip' + s], J['Knee' + s]
        d = kn - hip
        path = [hip - d * 0.05 + V(sx * 0.01, 0, 0.02), hip + d * 0.25, hip + d * 0.55, hip + d * 0.86]
        prof = lambda a: 1.0 + 0.04 * math.sin(a * 3)
        m.tube(path, [0.088, 0.083, 0.078, 0.074], SHORTS, FABRIC, n=16, side=V(1, 0, 0), prof=prof,
               cols=[SHORTS, SHORTS_D, SHORTS, LEHM], cap0=False, cap1=False)
    return m.build('RiderShorts')


def helmet(J):
    """Fullface-Helm: Schale, dunkles Gesichtsfeld (glatte Schnittkante), Kinnbügel, Brille mit Band, kurzer Schirm."""
    m = MB()
    hb, ht = J['HeadB'], J['HeadT']
    up = (ht - hb).normalized()
    fw = (V(0, 1, 0) - up * up.y).normalized()
    X = fw.cross(up).normalized()          # rechts
    c = hb + up * 0.11 + fw * 0.012
    dark = hexc('#121413')

    def shell_col(lp):
        if abs(lp.x) < 0.13 and lp.z > -0.1 and lp.y < 0.75:
            return LEHM                          # Mittelstreifen
        if lp.z < -0.8:
            return hexc('#1A1B1B')               # Rand unten
        return PAPER

    def shell(lp):
        p = lp.copy()
        if p.z < -0.6:                           # unten leicht eingezogen
            p.x *= 0.9 + 0.1 * (1 + (p.z + 0.6) / 0.4)
        return p
    m.ellipsoid(c, X * 0.118, fw * 0.142, up * 0.14, PAPER, PAINT, nu=36, nv=22, shape=shell, colf=shell_col)
    # Gesichtsfeld: dunkler Körper, der vorn knapp aus der Schale tritt
    m.ellipsoid(c + fw * 0.062 - up * 0.028, X * 0.084, fw * 0.088, up * 0.064, dark, FABRIC, nu=24, nv=14)
    # Kinnbügel als Bogen vorn unten
    chin = [c - up * (0.085 + 0.012 * math.cos(a)) + fw * (0.15 * math.cos(a) + 0.012) + X * (0.11 * math.sin(a))
            for a in [-1.3 + 2.6 * i / 12 for i in range(13)]]
    m.tube(chin, [(0.03, 0.019)] * 13, PAPER, PAINT, n=12, side=up,
           cols=[PAPER] * 5 + [LEHM, dark, LEHM] + [PAPER] * 5)
    # Brille vor der Öffnung, Band um den Helm
    g = [c + up * 0.022 + fw * (0.153 * math.cos(a)) + X * (0.125 * math.sin(a)) for a in [-1.05 + 2.1 * i / 10 for i in range(11)]]
    m.tube(g, [(0.034, 0.014)] * 11, LENS, METAL, n=10, side=up, cols=[dark] + [LENS] * 9 + [dark])
    gf = [c + up * 0.022 + fw * (0.148 * math.cos(a)) + X * (0.122 * math.sin(a)) for a in [-1.12 + 2.24 * i / 10 for i in range(11)]]
    m.tube(gf, [(0.043, 0.012)] * 11, dark, PLASTIC, n=10, side=up)
    band = [c + up * 0.022 + fw * (math.cos(a) * 0.145) + X * (math.sin(a) * 0.122)
            for a in [1.0 + (2 * math.pi - 2.0) * i / 16 for i in range(17)]]
    m.tube(band, [(0.018, 0.005)] * 17, hexc('#151716'), FABRIC, n=6, side=up,
           cols=[(FERN if i in (4, 8, 12) else hexc('#151716')) for i in range(17)])
    # Schirm: kurzes, leicht nach vorn geneigtes Blatt über der Brille
    vis = [c + up * 0.108 + fw * (0.12 * math.cos(a) + 0.02) + X * (0.11 * math.sin(a)) for a in [-0.75 + 1.5 * i / 6 for i in range(7)]]
    m.tube(vis, [(0.006, 0.04)] * 7, PAPER, PAINT, n=8, side=up * 0.95 - fw * 0.3,
           cols=[PAPER, PAPER, LEHM, LEHM, LEHM, PAPER, PAPER])
    return m.build('RiderHelmet')


def make_armature(B):
    arm = bpy.data.armatures.new('RiderArm')
    ob = bpy.data.objects.new('Rider', arm)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for name, (h, t, par) in B.items():
        b = arm.edit_bones.new(name)
        b.head, b.tail = h, t
        b.roll = 0
        eb[name] = b
    for name, (h, t, par) in B.items():
        if par:
            eb[name].parent = eb[par]
            eb[name].use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def smooth(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def skin(ob, arm, B, cands):
    """Gewichte: nächster Knochen aus cands, an den Gelenken weich mit Eltern- bzw. Kindknochen gemischt."""
    for n in cands:
        ob.vertex_groups.new(name=n)
    seg = {}
    for n in cands:
        h, t, par = B[n]
        seg[n] = (h, t)
    for vtx in ob.data.vertices:
        p = vtx.co
        best, bt, bd = None, 0, 1e9
        for n, (h, t) in seg.items():
            ab = t - h
            tt = max(0.0, min(1.0, (p - h).dot(ab) / ab.length_squared))
            d = (p - (h + ab * tt)).length
            if d < bd:
                best, bt, bd = n, tt, d
        w = {best: 1.0}
        par = B[best][2]
        if par in seg and bt < 0.25:
            k = 0.5 * (1 - smooth(bt / 0.25))
            w[par], w[best] = k, 1 - k
        kids = [n for n in seg if B[n][2] == best and (B[n][0] - B[best][1]).length < 0.03]
        if kids and bt > 0.75:
            kid = min(kids, key=lambda n: (p - B[n][1]).length)
            k = 0.5 * smooth((bt - 0.75) / 0.25)
            w[kid] = k
            w[best] = w[best] - k
        for n, x in w.items():
            if x > 1e-3:
                ob.vertex_groups[n].add([vtx.index], x, 'REPLACE')
    ob.parent = arm
    mod = ob.modifiers.new('Skin', 'ARMATURE')
    mod.object = arm


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bike, pts = build_bike()
    J, T = skeleton(pts)
    B = bone_defs(J)
    arm = make_armature(B)
    LR = lambda *names: [n + s for n in names for s in 'LR']
    parts = [
        (torso(J, T), ['Hips', 'Spine', 'Chest', 'Neck', 'Head'] + LR('Shoulder')),
        (arms(J), ['Chest'] + LR('Shoulder', 'UpperArm', 'ForeArm', 'Hand')),
        (shorts(J, T), ['Hips', 'Spine'] + LR('Thigh')),
        (legs(J), LR('Thigh', 'Shin', 'Foot')),
        (helmet(J), ['Head']),
    ]
    for ob, c in parts:
        skin(ob, arm, B, c)
    rider = [p[0] for p in parts]
    print('DREIECKE Rad', count_tris(bike), 'Fahrer', count_tris(rider))
    if PREVIEW:
        render_preview(PREVIEW + '_side.png', (3.4, 0.6, 0.8), None, target=(0, 0.6, 0.7), lens=38)
        render_preview(PREVIEW + '_34.png', (1.7, -1.6, 1.3), None, target=(0, 0.55, 0.5), lens=38)
        render_preview(PREVIEW + '_front.png', (0.9, 3.2, 1.2), None, target=(0, 0.6, 0.65), lens=45)
        render_preview(PREVIEW + '_head.png', (0.7, 1.75, 1.45), None, target=(0, 0.72, 1.3), lens=60)
    os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
    export_glb(OUT)
    print('GESCHRIEBEN', OUT, os.path.getsize(OUT))


main()
