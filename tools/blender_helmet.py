# Fullface-Helm (v20): Schale mit echter Gesichtsöffnung und Innenschale, Lüftungen, Gesicht im Helm,
# Schirm mit Schrauben, Brille mit getöntem Glas und Band. Farben je Eckpunkt mit weichen Kanten.
import math
from mathutils import Vector
from blender_kit import MB, V, hexc, mixc, FABRIC, RUBBER, PLASTIC, PAINT, METAL

PAPER = hexc('#EEE9DD')
FOREST = hexc('#2D4A3A')      # wie das Trikot
FOREST_D = hexc('#17211B')
FERN = hexc('#C6D64A')
LEHM = hexc('#B5653A')
TRIM = hexc('#121413')
LINER = hexc('#1D201F')
PADC = hexc('#2A2E2C')
VENT = hexc('#0D0F0E')
SKIN = hexc('#B98A6E')
LIP = hexc('#8E5E4C')
LENS_T = hexc('#3A3156')      # Glas oben violett
LENS_B = hexc('#1F4A46')      # unten grünlich (Iridium)
STEEL = hexc('#9A9C98')

A = (0.128, 0.156, 0.145)     # Halbachsen der Schale (rechts, vorn, oben)
PA, PB, PZ = 0.62, 0.34, 0.0  # Gesichtsöffnung als Superellipse in x und z (unten PBL)
PBL = 0.24
NU, NV, JB = 96, 64, 55       # Raster der Schale, unterste Reihe (Halsöffnung)
THICK = 0.016                 # Schalendicke


def sm(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def unit(th, ph):
    return Vector((math.sin(th) * math.sin(ph), math.sin(th) * math.cos(ph), math.cos(th)))


def at_z(ph, z):
    r = math.sqrt(max(0.0, 1 - z * z))
    return Vector((r * math.sin(ph), r * math.cos(ph), z))


def port(lp):
    if lp.y < 0.15:
        return 9.0
    return (abs(lp.x) / PA) ** 4 + (abs(lp.z - PZ) / (PB if lp.z > PZ else PBL)) ** 4


def snap_port(lp):
    s = port(lp) ** -0.25
    x, z = lp.x * s, PZ + (lp.z - PZ) * s
    return Vector((x, math.sqrt(max(0.0, 1 - x * x - z * z)), z))


def shape(lp):
    p = lp.copy()
    k = sm(0.1, -0.7, p.z) * max(0.0, p.y) ** 1.3
    p.y += 0.55 * k                                  # Kinnbügel nach vorn gezogen
    p.z -= 0.12 * k
    p.x *= 1 - 0.14 * k
    if p.z < -0.2:                                   # hinten unten länger (Nackenschutz)
        p.z -= 0.16 * sm(0.2, -0.6, p.y) * (-0.2 - p.z)
    if p.z > 0.45:                                   # oben flacher
        p.z = 0.45 + (p.z - 0.45) * 0.86
    return p


# Lüftungen: (Winkel um die Hochachse, Höhe, halbe Breite in rad, halbe Höhe)
VENTS = [(s * 0.3, 0.6, 0.15, 0.045) for s in (-1, 1)] + [(0.0, 0.74, 0.08, 0.09)] + \
        [(s * 0.62, 0.78, 0.13, 0.045) for s in (-1, 1)] + [(math.pi + s * 0.3, 0.42, 0.14, 0.05) for s in (-1, 1)] + \
        [(0.0, -0.6, 0.24, 0.11)] + [(s * 0.78, -0.48, 0.12, 0.05) for s in (-1, 1)]


def vent_mask(lp):
    ph = math.atan2(lp.x, lp.y)
    m = 0.0
    for p0, z0, hw, hh in VENTS:
        d = (ph - p0 + math.pi) % (2 * math.pi) - math.pi
        q = ((abs(d) / hw) ** 4 + (abs(lp.z - z0) / hh) ** 4) ** 0.25
        m = max(m, 1 - sm(0.7, 1.0, q))
    return m


def paint(lp):
    ph = abs(math.atan2(lp.x, lp.y))
    t = lp.z - (-0.44 + 0.3 * (1 - math.cos(ph)) / 2)          # Trennlinie: vorn unter der Öffnung, hinten höher
    col = mixc(FOREST, PAPER, sm(-0.03, 0.03, t))
    col = mixc(col, FERN, sm(-0.045, -0.005, t) * (1 - sm(0.15, 0.2, t)))   # breiter Farnbogen
    col = mixc(col, VENT, vent_mask(lp))
    return mixc(col, TRIM, sm(-0.8, -0.86, lp.z))               # Gummikante am Hals


class Helm:
    def __init__(self, J):
        hb, ht = J['HeadB'], J['HeadT']
        self.up = (ht - hb).normalized()
        self.fw = (V(0, 1, 0) - self.up * self.up.y).normalized()
        self.X = self.fw.cross(self.up).normalized()
        self.c = hb + self.up * 0.105 + self.fw * 0.012
        self.m = MB()

    def W(self, p, s=1.0):
        return self.c + self.X * (p.x * A[0] * s) + self.fw * (p.y * A[1] * s) + self.up * (p.z * A[2] * s)

    def surf(self, lp, push=0.0):
        """Punkt auf der Schale (mit Lüftungsmulden) plus push nach außen."""
        p = self.W(shape(lp) * (1 - 0.035 * vent_mask(lp)))
        return p + (p - self.c).normalized() * push

    def quad(self, vs, cols, out):
        n = (vs[1].co - vs[0].co).cross(vs[2].co - vs[0].co)
        if n.dot(out) < 0:
            vs, cols = vs[::-1], cols[::-1]
        return self.m.f(list(vs), list(cols))

    def slab(self, P, C, nrm, thick, under, rm, edge):
        """Dicke Platte aus Raster P (Reihen x Spalten): Oberseite Farben C, Unterseite under, Rand edge."""
        m = self.m
        top = [[m.v(p, rm) for p in row] for row in P]
        bot = [[m.v(p - nrm[i][k] * thick, rm) for k, p in enumerate(row)] for i, row in enumerate(P)]
        R, K = len(P), len(P[0])
        for i in range(R - 1):
            for k in range(K - 1):
                n = nrm[i][k]
                self.quad([top[i][k], top[i][k + 1], top[i + 1][k + 1], top[i + 1][k]],
                          [C[i][k], C[i][k + 1], C[i + 1][k + 1], C[i + 1][k]], n)
                self.quad([bot[i][k], bot[i][k + 1], bot[i + 1][k + 1], bot[i + 1][k]], [under] * 4, -n)
        ring = [(0, k) for k in range(K)] + [(i, K - 1) for i in range(1, R)] + \
               [(R - 1, k) for k in range(K - 2, -1, -1)] + [(i, 0) for i in range(R - 2, 0, -1)]
        mid = sum((p for row in P for p in row), Vector()) / (R * K)
        for a, b in zip(ring, ring[1:] + ring[:1]):
            pa, pb = P[a[0]][a[1]], P[b[0]][b[1]]
            self.quad([top[a[0]][a[1]], top[b[0]][b[1]], bot[b[0]][b[1]], bot[a[0]][a[1]]], [edge] * 4, (pa + pb) / 2 - mid)

    def shell(self):
        m = self.m
        L = {(0, 0): Vector((0, 0, 1))}
        for j in range(1, JB + 1):
            for k in range(NU):
                L[(j, k)] = unit(math.pi * j / NV, 2 * math.pi * k / NU)
        key = lambda j, k: (0, 0) if j == 0 else (j, k % NU)
        faces = []
        for j in range(JB):
            for k in range(NU):
                vk = [key(j, k), key(j, k + 1), key(j + 1, k + 1), key(j + 1, k)]
                vk = list(dict.fromkeys(vk))
                ctr = sum((L[q] for q in vk), Vector()).normalized()
                faces.append((vk, port(ctr) > 1.0, ctr))
        used_keep = {q for vk, keep, _ in faces if keep for q in vk}
        used_drop = {q for vk, keep, _ in faces if not keep for q in vk}
        for q in used_keep & used_drop:
            L[q] = snap_port(L[q])
        vo = {q: m.v(self.surf(L[q]), PLASTIC if vent_mask(L[q]) > 0.5 else PAINT) for q in used_keep}
        cols = {q: paint(L[q]) for q in used_keep}
        outer = {}
        for vk, keep, ctr in faces:
            if keep:
                outer[tuple(vk)] = self.quad([vo[q] for q in vk], [cols[q] for q in vk], self.surf(ctr) - self.c)
        m.bm.normal_update()
        # Innenschale nur nahe den Öffnungen (sonst verdeckt), dazu Rand aus Gummi
        near = [vk for vk, keep, ctr in faces if keep and (port(ctr) < 2.8 or vk[0][0] >= JB - 4)]
        vi = {}
        for vk in near:
            for q in vk:
                if q not in vi:
                    lp = L[q]
                    pad = lp.y > 0.25 and lp.z < 0.05
                    n = vo[q].normal
                    r = (vo[q].co - self.c).normalized()
                    if n.dot(r) < 0.4:
                        n = r
                    vi[q] = (m.v(vo[q].co - n * (THICK + (0.01 if pad else 0.0)), FABRIC), PADC if pad else LINER)
        for vk in near:
            self.quad([vi[q][0] for q in vk], [vi[q][1] for q in vk], self.c - sum((vo[q].co for q in vk), Vector()) / len(vk))
        inv = {v: q for q, v in vo.items()}
        for e in list(m.bm.edges):
            if len(e.link_faces) != 1:
                continue
            a, b = (inv.get(v) for v in e.verts)
            if a not in vi or b not in vi:
                continue
            f = e.link_faces[0]
            out = (e.verts[0].co + e.verts[1].co) / 2 - f.calc_center_median()
            self.quad([vo[a], vo[b], vi[b][0], vi[a][0]], [TRIM] * 4, out)

    def face(self):
        """Kopf im Helm: unter der Brille sieht man Nase, Wangen und Mund."""
        m, ctr = self.m, self.c + self.fw * -0.012
        ax = (0.08, 0.112, 0.11)
        nu, nv = 28, 18

        def sh(p):
            q = p.copy()
            if q.y > 0:
                q.y += 0.2 * math.exp(-((q.x / 0.17) ** 2 + ((q.z + 0.2) / 0.16) ** 2)) * q.y   # Nase
                q.y += 0.1 * sm(-0.3, -0.75, q.z) * q.y                                          # Kinn
            return q

        def col(p):
            c = SKIN
            if p.y > 0.6:
                c = mixc(c, LIP, (1 - sm(0.03, 0.07, abs(p.z + 0.5))) * (1 - sm(0.25, 0.35, abs(p.x))))
            return c

        P = {}
        for j in range(nv + 1):
            for k in range(nu):
                if j in (0, nv) and k:
                    continue
                lp = sh(unit(math.pi * j / nv, 2 * math.pi * k / nu))
                p = ctr + self.X * (lp.x * ax[0]) + self.fw * (lp.y * ax[1]) + self.up * (lp.z * ax[2])
                P[(j, k)] = (m.v(p, FABRIC), col(lp))
        key = lambda j, k: (j, 0) if j in (0, nv) else (j, k % nu)
        for j in range(nv):
            for k in range(nu):
                vk = list(dict.fromkeys([key(j, k), key(j, k + 1), key(j + 1, k + 1), key(j + 1, k)]))
                vs = [P[q][0] for q in vk]
                cen = sum((v.co for v in vs), Vector()) / len(vs)
                self.quad(vs, [P[q][1] for q in vk], cen - ctr)

    def goggles(self):
        nl, nr = 18, 7
        P, C, N = [], [], []
        for i in range(nr):
            z = -0.03 + 0.33 * i / (nr - 1)
            row, cr, nr_ = [], [], []
            for k in range(nl):
                ph = -0.66 + 1.32 * k / (nl - 1)
                p = self.W(shape(at_z(ph, z)), 0.975)
                row.append(p)
                nr_.append((p - self.c).normalized())
                g = mixc(LENS_B, LENS_T, i / (nr - 1))
                cr.append(mixc(g, hexc('#8FA0B8'), 0.18 * math.exp(-((ph - 0.25) / 0.2) ** 2 - ((z - 0.2) / 0.06) ** 2)))
            P.append(row)
            C.append(cr)
            N.append(nr_)
        self.slab(P, C, N, 0.006, FOREST_D, METAL, FOREST_D)
        # Rahmen um das Glas, an den Seiten Halter in Farnlicht
        per = []
        for i in range(41):
            t = 2 * math.pi * i / 40
            ct, st = math.cos(t), math.sin(t)
            ph = 0.67 * math.copysign(abs(ct) ** 0.35, ct)
            z = 0.135 + 0.17 * math.copysign(abs(st) ** 0.35, st)
            per.append(self.W(shape(at_z(ph, z)), 0.985))
        side = [abs((p - self.c).normalized().dot(self.X)) for p in per]
        cols = [FERN if s > 0.55 else FOREST_D for s in side]
        self.m.tube(per, [(0.009, 0.007)] * len(per), FOREST_D, PLASTIC, n=8, side=self.fw, cap0=False, cap1=False, cols=cols)
        # Band außen um den Helm
        n = 30
        band = [self.surf(at_z(0.6 + (2 * math.pi - 1.2) * i / n, 0.14 + 0.07 * math.sin(math.pi * i / n)), 0.005) for i in range(n + 1)]
        bc = [FERN if i % 6 in (2, 3) else hexc('#151716') for i in range(n + 1)]
        self.m.tube(band, [(0.015, 0.003)] * (n + 1), FOREST_D, FABRIC, n=6, side=self.up, cols=bc)

    def visor(self):
        nu, nv = 15, 7
        tau = 0.24
        P, C, N = [], [], []
        ends = []
        for i in range(nv):
            v = i / (nv - 1)
            row, cr, nr_ = [], [], []
            for k in range(nu):
                u = -1 + 2 * k / (nu - 1)
                ph = 1.05 * u
                root = self.surf(at_z(ph, 0.42 - 0.2 * u * u), 0.001)
                if i == 0 and k in (0, nu - 1):
                    ends.append(root)
                f = (self.fw * math.cos(ph * 0.55) + self.X * math.sin(ph * 0.55))
                d = (f * math.cos(tau) + self.up * math.sin(tau)).normalized()
                L = 0.075 * (1 - 0.72 * u * u)
                row.append(root - d * 0.004 + d * L * v)
                nr_.append((self.up * math.cos(tau) - f * math.sin(tau)).normalized())
                cr.append(mixc(FOREST_D, FERN, sm(0.8, 1.0, v)))
            P.append(row)
            C.append(cr)
            N.append(nr_)
        self.slab(P, C, N, 0.004, FOREST_D, PAINT, FERN)
        for e in ends:
            r = (e - self.c).normalized()
            self.m.tube([e - r * 0.002, e + r * 0.007], [0.008, 0.007], STEEL, METAL, n=10, side=self.up)


def helmet(J):
    h = Helm(J)
    h.shell()
    h.face()
    h.goggles()
    h.visor()
    return h.m.build('RiderHelmet')
