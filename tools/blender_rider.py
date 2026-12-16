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
from blender_cloth import build_clothed, cull_hidden, bake_ao  # noqa: E402

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGV[0] if ARGV else 'public/models/rider.glb'
PREVIEW = ARGV[1] if len(ARGV) > 1 else None
OLD = os.environ.get('RIDER_OLD') == '1'   # alter Fahrer aus Röhren (v16) zum Vergleich

# Farben nach Design-System: Nadelwald, Farnlicht, Papier, Lehm
JERSEY = hexc('#2D4A3A')
JERSEY_D = hexc('#1C3127')
FERN = hexc('#C6D64A')
SHORTS = hexc('#45423A')
SHORTS_D = hexc('#34322C')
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
    J['HeadB'] = J['Neck'] + V(0, 0.03, 0.06)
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


def anat_ring(m, c, u, v, rx, ryF, ryB, n, sq=2.4, fold=None):
    """Querschnitt eines Körpers: rx seitlich, ryF nach vorn (v), ryB nach hinten, leicht kantig (sq), Falten fold(a)."""
    pts = []
    for k in range(n):
        a = 2 * math.pi * k / n
        ca, sa = math.cos(a), math.sin(a)
        r = (abs(ca) ** sq + abs(sa) ** sq) ** (-1 / sq)
        f = fold(a) if fold else 1.0
        pts.append(c + u * (ca * r * rx * f) + v * (sa * r * (ryF if sa > 0 else ryB) * f))
    return pts


def torso(J, T):
    """Weites Trikot über Becken, Taille, Brustkorb und breiten Schultern; Falten an der Taille, Passe in Farnlicht."""
    m = MB()
    H = J['HipC']
    # t entlang der Wirbelsäule, halbe Breite, Tiefe vorn, Tiefe hinten
    spec = [(-0.07, 0.178, 0.132, 0.128), (-0.01, 0.172, 0.127, 0.122), (0.08, 0.162, 0.118, 0.112), (0.17, 0.165, 0.122, 0.112),
            (0.26, 0.178, 0.132, 0.116), (0.34, 0.195, 0.138, 0.12), (0.41, 0.207, 0.13, 0.118), (0.455, 0.205, 0.112, 0.108),
            (0.485, 0.175, 0.092, 0.095), (0.51, 0.115, 0.074, 0.08), (0.53, 0.072, 0.062, 0.064), (0.555, 0.066, 0.06, 0.06)]
    n = 32
    u, v = perp_basis(T, V(1, 0, 0))            # u seitlich, v Brust

    def col(i):
        def f(k):
            a = 2 * math.pi * (k + 0.5) / n
            ca, sa = math.cos(a), math.sin(a)
            if i >= 9:
                return JERSEY_D                  # Kragen
            if i in (6, 7) and abs(ca) < 0.75:
                return FERN if i == 6 else JERSEY  # Passe über Brust und Rücken
            if abs(ca) > 0.9 and i <= 5:
                return JERSEY_D                  # Seitenteile
            if i == 0:
                return JERSEY_D                  # Saum
            return JERSEY
        return f
    R = []
    for i, (t, rx, ryF, ryB) in enumerate(spec):
        c = H + T * t + V(0, -0.008 * (t > 0.45), 0.018 * (t > 0.45))
        bunch = max(0.0, 1 - t / 0.25)          # Stoff staut sich über dem Bauch, wenn man nach vorn gebeugt sitzt
        fold = lambda a, i=i, b=bunch: 1 + b * (0.018 * math.sin(a * 6 + i * 1.7) + 0.01 * math.sin(a * 11 - i)) + (0.012 * math.sin(a * 9) if i == 0 else 0)
        R.append((anat_ring(m, c, u, v, rx, ryF, ryB, n, fold=fold), col(i), FABRIC))
    m.rings(R, n, cap0=True, cap1=False)
    # Hals im Kragen
    m.tube([J['Neck'] - T * 0.03, J['Neck'] + (J['HeadB'] - J['Neck']) * 0.6, J['HeadB'] + V(0, 0, 0.03)], [0.06, 0.056, 0.05],
           NECKC, FABRIC, n=16, cap0=False)
    # Gürtel der Hüfttasche über dem Saum
    belt = [H + T * 0.0 + u * (math.cos(a) * 0.181) + v * (math.sin(a) * (0.134 if math.sin(a) > 0 else 0.129))
            for a in [2 * math.pi * k / 24 for k in range(25)]]
    m.tube(belt, [(0.014, 0.005)] * 25, hexc('#161817'), FABRIC, n=6, side=T, cap0=False, cap1=False)
    return m.build('RiderTorso')


def hippack(J, T):
    """Kleine Hüfttasche hinten am Gürtel, mit Reißverschluss in Farnlicht."""
    m = MB()
    u, v = perp_basis(T, V(1, 0, 0))
    c = J['HipC'] - T * 0.005 - v * 0.128
    dark = hexc('#202321')

    def box(lp):
        q = lp.copy()
        r = (abs(q.x) ** 3 + abs(q.y) ** 3 + abs(q.z) ** 3) ** (1 / 3)
        return q / max(r, 1e-6) * (q.length ** 0.35)
    zip_ = lambda lp: FERN if abs(lp.z - 0.55) < 0.09 and lp.y < -0.2 else dark
    m.ellipsoid(c, u * 0.092, v * 0.042, T * 0.055, dark, FABRIC, nu=24, nv=12, shape=box, colf=zip_)
    return m.build('RiderPack')


def arms(J, sleeves=True):
    """Weite Ärmel über Schulter, Bizeps und Unterarm; Handschuh mit Fingern um den Griff und Daumen darunter.
    sleeves=False: nur Handschuhe (Ärmel kommen aus der Stoffsimulation)."""
    m = MB()
    for s in 'LR':
        sh, el, wr, gr = J['Sh' + s], J['Elbow' + s], J['Wrist' + s], J['Grip' + s]
        sx = -1 if s == 'L' else 1
        if sleeves:
            _sleeve(m, J, s, sh, el, wr)
        _glove(m, s, sx, wr, gr)
    return m.build('RiderArms')


def _sleeve(m, J, s, sh, el, wr):
    start = sh + (J['Neck'] - sh) * 0.22 + V(0, 0, -0.012)
    path = chain([start, sh, el, wr], per=6)
    npth = len(path)
    rad = lerp_list([0.074, 0.075, 0.068, 0.061, 0.058, 0.054, 0.05, 0.054, 0.052, 0.046, 0.041, 0.038], npth)
    cols = []
    for i in range(npth):
        if i >= npth - 2:
            cols.append(JERSEY_D)            # Bündchen
        elif i in (4, 5):
            cols.append(FERN if i == 4 else JERSEY_D)   # Streifen an der Schulter
        else:
            cols.append(JERSEY)
    folds = [(lambda a, i=i: 1 + 0.02 * math.sin(a * 5 + i * 2.1) * (1 if 6 < i < npth - 3 else 0.3)) for i in range(npth)]
    m.tube(path, rad, JERSEY, FABRIC, n=16, side=V(0, 0, 1), cols=cols, cap0=False, prof=folds)


def _glove(m, s, sx, wr, gr):
    # Handschuh: Stulpe, Handrücken über dem Griff, vier Finger um den Griff, Daumen darunter
    d = (gr - wr).normalized()
    m.tube([wr - d * 0.03, wr + d * 0.01, wr + d * 0.04], [0.036, 0.034, 0.035], GLOVE, FABRIC, n=14, side=V(0, 0, 1),
           cols=[GLOVE, FERN, GLOVE])
    Y, Z, X = V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)
    back = gr + Z * 0.024 - Y * 0.022
    knuckle = lambda lp: FERN if (lp.z > 0.6 and abs(lp.x) < 0.55) else GLOVE
    m.ellipsoid(back + X * (sx * 0.004), X * 0.046, (Y * 0.9 + Z * 0.25).normalized() * 0.04, (Z - Y * 0.3).normalized() * 0.019,
                GLOVE, FABRIC, nu=18, nv=10, colf=knuckle)
    m.ellipsoid(wr + d * 0.035 - Z * 0.008, X * 0.04, d * 0.04, Z * 0.022, GLOVE, FABRIC, nu=14, nv=8)   # Handballen
    for k, off in enumerate((-0.027, -0.009, 0.009, 0.026)):
        xo = X * (sx * off)
        Rk = 0.0265 - 0.0008 * k
        pts = [gr + xo + Y * (math.sin(th) * R) + Z * (math.cos(th) * R)
               for th, R in ((-0.75, 0.04), (-0.1, 0.031), (0.75, Rk), (1.55, Rk), (2.35, Rk), (2.95, Rk - 0.002))]
        fr = 0.0098 - 0.0007 * k
        m.tube(pts, [fr * 1.1, fr, fr, fr * 0.95, fr * 0.9, fr * 0.8], GLOVE, FABRIC, n=8, side=X,
               cols=[GLOVE, GLOVE, GLOVE, GLOVE, hexc('#3A3E3C'), hexc('#3A3E3C')])
    ti = X * (-sx * 0.036)
    thumb = [wr + d * 0.03 + ti - Z * 0.01, gr + ti + Y * (math.sin(3.7) * 0.03) + Z * (math.cos(3.7) * 0.03),
             gr + ti * 0.9 + Y * (math.sin(2.7) * 0.028) + Z * (math.cos(2.7) * 0.028), gr + ti * 0.75 + Y * 0.028 - Z * 0.012]
    m.tube(thumb, [0.012, 0.011, 0.0095, 0.008], GLOVE, FABRIC, n=8, side=Z)


def legs(J, shins=True):
    """Bein unter der Hose mit Wade, Knieschoner vorn mit Riemen, Socken, Flat-Pedal-Schuhe mit dicker Sohle.
    shins=False: ohne Bein (das kommt als Körper aus blender_cloth.py)."""
    m = MB()
    for s in 'LR':
        hip, kn, an, ball, toe = J['Hip' + s], J['Knee' + s], J['Ankle' + s], J['Ball' + s], J['Toe' + s]
        sx = -1 if s == 'L' else 1
        th = (kn - hip)
        path = chain([hip + th * 0.55, kn, kn.lerp(an, 0.4), an], per=5)
        npth = len(path)
        rad = lerp_list([0.064, 0.058, 0.052, 0.052, 0.05, 0.046, 0.038, 0.034], npth)
        # Wade: hinten (sin > 0) im oberen Drittel des Schienbeins gewölbt
        calf = []
        for i in range(npth):
            q = i / (npth - 1)
            w = max(0.0, 1 - abs(q - 0.55) / 0.22) * 0.3
            calf.append(lambda a, w=w: 1 + w * max(0.0, math.sin(a)) ** 1.5 - 0.05 * w)
        cols = [SOCK if i >= npth * 0.62 else PAD for i in range(npth)]
        cols[int(npth * 0.62)] = FERN
        if shins:
            m.tube(path, rad, SOCK, FABRIC, n=16, side=V(1, 0, 0), cols=cols, prof=calf)
        # Knieschoner: Schale vorn (sin < 0) über Knie und Schienbein, Riemen oben und unten
        sh_ = (an - kn)
        kp = chain([kn - th.normalized() * 0.12, kn - th.normalized() * 0.03, kn + sh_ * 0.18, kn + sh_ * 0.4], per=3)
        nk = len(kp)
        krad = lerp_list([0.064, 0.07, 0.068, 0.062, 0.056], nk)
        bulge = [(lambda a, q=i / (nk - 1): 1 + (0.22 - 0.1 * q) * max(0.0, -math.sin(a)) ** 1.3) for i in range(nk)]
        pc = [hexc('#2E3230')] * nk
        pc[nk // 2 - 1] = hexc('#4A4F4C')
        m.tube(kp, krad, PAD, PLASTIC, n=18, side=V(1, 0, 0), prof=bulge, cols=pc)
        for q, r in ((0.02, 0.066), (0.93, 0.058)):
            c = kp[int(q * (nk - 1))]
            t_ = (kp[min(nk - 1, int(q * (nk - 1)) + 1)] - kp[max(0, int(q * (nk - 1)) - 1)])
            u_, v_ = perp_basis(t_, V(1, 0, 0))
            ring = [c + u_ * (math.cos(a) * (r + 0.004)) + v_ * (math.sin(a) * (r + 0.004)) for a in [2 * math.pi * k / 16 for k in range(17)]]
            m.tube(ring, [(0.012, 0.004)] * 17, PAD, FABRIC, n=6, side=t_, cap0=False, cap1=False)
        # Schuh: Ferse bis Spitze, flache dicke Sohle, Klettriemen
        f = (toe - an)
        fwd = V(0, f.y, 0).normalized()
        base = ball.z - 0.036
        sp = [an - fwd * 0.075 + V(0, 0, -0.035), an - fwd * 0.03 + V(0, 0, -0.03), ball - fwd * 0.04 + V(0, 0, -0.008),
              ball + fwd * 0.02 + V(0, 0, -0.012), toe + V(0, 0.005, -0.012), toe + V(0, 0.03, -0.014)]
        srad = [(0.04, 0.036), (0.047, 0.05), (0.051, 0.036), (0.052, 0.028), (0.046, 0.022), (0.03, 0.016)]
        m.tube(sp, srad, SHOE, RUBBER, n=16, side=V(1, 0, 0), cols=[SHOE, SHOE, hexc('#2C2A28'), SHOE, SHOE, SHOE])
        sole = [V(p.x, p.y, base) for p in (an - fwd * 0.085, an - fwd * 0.03, ball, toe + V(0, 0.02, 0), toe + V(0, 0.038, 0))]
        m.tube(sole, [(0.044, 0.012), (0.05, 0.013), (0.055, 0.012), (0.05, 0.012), (0.03, 0.01)], SOLE, RUBBER, n=12, side=V(1, 0, 0))
        m.tube([an + V(0, -0.012, -0.045), an + V(0, -0.006, 0.025)], [(0.046, 0.052), (0.043, 0.046)], SHOE, RUBBER, n=14,
               side=V(1, 0, 0), cols=[SHOE, FERN])
        strap = ball - fwd * 0.055 + V(0, 0, 0.012)
        m.box(strap, V(0.05, 0, 0), fwd * 0.012, V(0, 0, 0.006), hexc('#2C2F2D'), RUBBER)
    return m.build('RiderLegs')


def shorts(J, T):
    """Weite Bike-Shorts bis über den Knieschoner, mit Falten und Saum."""
    m = MB()
    H = J['HipC']
    u, v = perp_basis(T, V(1, 0, 0))
    m.ellipsoid(H + T * 0.005 - v * 0.01, V(1, 0, 0) * 0.165, v * 0.13, T * 0.11, SHORTS, FABRIC, nu=24, nv=12)
    for s, sx in (('L', -1), ('R', 1)):
        hip, kn = J['Hip' + s], J['Knee' + s]
        d = kn - hip
        path = [hip - d * 0.06 + V(sx * 0.012, 0, 0.025), hip + d * 0.22, hip + d * 0.5, hip + d * 0.76, hip + d * 0.9]
        folds = [(lambda a, i=i: 1.0 + 0.035 * math.sin(a * 4 + i * 1.3) + 0.02 * math.sin(a * 7 - i)) for i in range(5)]
        m.tube(path, [0.096, 0.092, 0.087, 0.083, 0.081], SHORTS, FABRIC, n=20, side=V(1, 0, 0), prof=folds,
               cols=[SHORTS, SHORTS_D, SHORTS, SHORTS, LEHM], cap0=False, cap1=False)
    return m.build('RiderShorts')


def helmet(J):
    """Fullface-Helm: Schale mit Lüftungsschlitzen, Kinnbügel mit Gitter, Brille mit Band, Schirm."""
    m = MB()
    hb, ht = J['HeadB'], J['HeadT']
    up = (ht - hb).normalized()
    fw = (V(0, 1, 0) - up * up.y).normalized()
    X = fw.cross(up).normalized()          # rechts
    c = hb + up * 0.105 + fw * 0.012
    dark = hexc('#121413')
    vent = hexc('#2A2D2B')

    def sm(e0, e1, x):
        return smooth((x - e0) / (e1 - e0))

    def shell(lp):
        p = lp.copy()
        front, low = max(0.0, p.y), sm(0.15, -0.75, p.z)
        p.y += 0.62 * low * front ** 1.4                 # Kinnbügel aus der Schale nach vorn gezogen
        p.z -= 0.1 * low * front ** 1.4
        p.x *= 1 - 0.1 * low * front                     # vorn unten schmaler
        if p.z < -0.2 and p.y < 0.2:                     # hinten unten länger (Nackenschutz)
            p.z -= 0.18 * (-0.2 - p.z) * (0.2 - p.y)
        if p.z > 0.5:
            p.z = 0.5 + (p.z - 0.5) * 0.85              # oben flacher
        return p

    def shell_col(lp):
        if lp.y > 0.55 and -0.24 < lp.z < 0.3 and abs(lp.x) < 0.6:
            return dark                                  # Gesichtsöffnung
        if lp.y > 0.95 and -0.75 < lp.z < -0.45 and abs(lp.x) < 0.16:
            return vent                                  # Gitter im Kinnbügel
        if lp.z < -0.8 and lp.y < 0.5:
            return hexc('#1A1B1B')                       # Rand unten
        if lp.z > 0.3 and abs(lp.x) < 0.09 and lp.y < 0.7:
            return LEHM                                  # Mittelstreifen
        return PAPER
    m.ellipsoid(c, X * 0.124, fw * 0.152, up * 0.142, PAPER, PAINT, nu=48, nv=30, shape=shell, colf=shell_col)
    # Brille in der Öffnung, Rahmen, Band um den Helm
    g = [c + up * 0.018 + fw * (0.158 * math.cos(a)) + X * (0.128 * math.sin(a)) for a in [-1.0 + 2.0 * i / 12 for i in range(13)]]
    m.tube(g, [(0.033, 0.012)] * 13, LENS, METAL, n=10, side=up, cols=[dark] + [LENS] * 11 + [dark])
    gf = [c + up * 0.018 + fw * (0.152 * math.cos(a)) + X * (0.127 * math.sin(a)) for a in [-1.08 + 2.16 * i / 12 for i in range(13)]]
    m.tube(gf, [(0.044, 0.013)] * 13, dark, PLASTIC, n=10, side=up)
    band = [c + up * 0.018 + fw * (math.cos(a) * 0.15) + X * (math.sin(a) * 0.129)
            for a in [1.05 + (2 * math.pi - 2.1) * i / 18 for i in range(19)]]
    m.tube(band, [(0.019, 0.005)] * 19, hexc('#151716'), FABRIC, n=6, side=up,
           cols=[(FERN if i in (5, 9, 13) else hexc('#151716')) for i in range(19)])
    # Schirm: flaches, leicht nach oben geneigtes Blatt über der Brille
    pitch = (up * 0.94 - fw * 0.34).normalized()
    vis = [c + up * 0.1 + fw * (0.13 * math.cos(a) + 0.03) + X * (0.11 * math.sin(a)) for a in [-0.75 + 1.5 * i / 8 for i in range(9)]]
    m.tube(vis, [(0.005, 0.027)] * 9, PAPER, PAINT, n=8, side=pitch, cols=[PAPER, PAPER, PAPER, LEHM, LEHM, LEHM, PAPER, PAPER, PAPER])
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
    if OLD:
        parts = [
            (torso(J, T), ['Hips', 'Spine', 'Chest', 'Neck', 'Head'] + LR('Shoulder')),
            (arms(J), ['Chest'] + LR('Shoulder', 'UpperArm', 'ForeArm', 'Hand')),
            (shorts(J, T), ['Hips', 'Spine'] + LR('Thigh')),
            (legs(J), LR('Thigh', 'Shin', 'Foot')),
            (helmet(J), ['Head']),
            (hippack(J, T), ['Hips', 'Spine']),
        ]
        for ob, c in parts:
            skin(ob, arm, B, c)
        rider = [p[0] for p in parts]
    else:
        # v19: Körper, Trikot und Shorts aus der Stoffsimulation, Rest wie bisher aus Code
        cl = build_clothed(arm)
        parts = [
            (arms(J, sleeves=False), LR('ForeArm', 'Hand')),
            (legs(J, shins=False), LR('Shin', 'Foot')),
            (helmet(J), ['Head']),
        ]
        for ob, c in parts:
            skin(ob, arm, B, c)
        cull_hidden(cl['RiderBody'], [cl['RiderJersey'], cl['RiderShorts']] + [p[0] for p in parts[:2]])
        bake_ao(list(cl.values()))
        for ob in cl.values():
            ob.parent = arm
            ob.modifiers.new('Skin', 'ARMATURE').object = arm
        rider = list(cl.values()) + [p[0] for p in parts]
        for ob in rider:
            print('TEIL', ob.name, count_tris([ob]))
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
