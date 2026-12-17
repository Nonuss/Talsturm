# Dorf für Talsturm (16.12.): Bauernhof, zwei Wohnhäuser, Gasthof, Kirche mit Zwiebelturm und Friedhof, Kapelle,
# Heustadel, Brunnen, Holzstoß, Maibaum, Bank, Wegkreuz und Staketenzaun. Alles aus Code, Farben je Ecke, Umgebungs-
# verdeckung aus Cycles eingebacken. Ursprung jedes Modells am Boden in der Mitte, Vorderseite (Eingang, Balkon) zeigt
# nach -Y (im Spiel +z), First entlang Y. Steinsockel reicht 3 m unter 0, damit Häuser am Hang nicht schweben.
# Aufruf: Blender -b --factory-startup -P tools/blender_dorf.py -- public/models/dorf.glb [vorschau-praefix]
import math
import os
import random
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blender_kit import MB, V, hexc, mixc, export_glb, render_preview, count_tris, FABRIC, PAINT, METAL  # noqa: E402
from blender_cloth import bake_ao  # noqa: E402

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGV[0] if ARGV else 'public/models/dorf.glb'
PREVIEW = ARGV[1] if len(ARGV) > 1 else None
RND = random.Random(21)
Z = Vector((0, 0, 1))

# Farben
PLASTER = hexc('#E8E2D2'); PLASTER_D = hexc('#D6CDB8'); OCHRE = hexc('#D9B979'); QUOIN = hexc('#B9B2A3')
STONE = [hexc('#8F8B81'), hexc('#7A766C'), hexc('#9C978B'), hexc('#6E6A62')]
LOG = [hexc('#6E4B2D'), hexc('#5E3F25'), hexc('#7B5535'), hexc('#664427')]
BOARD = [hexc('#5B4330'), hexc('#4D3828'), hexc('#66503A'), hexc('#574131')]
OLDWOOD = [hexc('#7A6A58'), hexc('#6C5D4D'), hexc('#857462')]
SHINGLE = [hexc('#5C5149'), hexc('#51473F'), hexc('#655A50'), hexc('#4A413A')]
TILE = [hexc('#8A4532'), hexc('#7C3C2B'), hexc('#95503A'), hexc('#733727')]
SHUTTER = hexc('#2F5E3C'); SHUTTER_L = hexc('#3D7049'); GLASS = hexc('#1B2226'); FRAME = hexc('#EEE9DD')
DOOR = hexc('#5A3A22'); DOOR_D = hexc('#46301C'); IRON = hexc('#2A2A2A'); GOLD = hexc('#D9AE45', 1.1)
COPPER = hexc('#5F9C84'); COPPER_D = hexc('#4C8570'); WATER = hexc('#3E5A60'); LEAF = hexc('#3D6A2C')
RED = hexc('#C93038'); PINK = hexc('#DB5C8E'); WHITEF = hexc('#F2EEE6'); FERN = hexc('#C6D64A'); GRASS = hexc('#55753A')
PAPER = hexc('#EEE9DD'); CLOCK = hexc('#F3EFE6')


def pick(lst, k=None):
    return lst[RND.randrange(len(lst))] if k is None else lst[k % len(lst)]


def jit(c, a=0.06):
    k = 1 + (RND.random() - 0.5) * 2 * a
    return (min(1, c[0] * k), min(1, c[1] * k), min(1, c[2] * k), 1.0)


# ---------- Grundformen ----------
def poly(mb, pts, col, rm=0.0):
    return mb.f([mb.v(p, rm) for p in pts], col, smooth=False)


def gbox(mb, x0, x1, y0, y1, z0, z1, col, rm=0.0, cell=1.0, skip=()):
    """Achsparalleler Quader, jede Seite in Felder unterteilt (für die eingebackene Verdeckung). col: Farbe oder f(p)."""
    dx, dy, dz = x1 - x0, y1 - y0, z1 - z0
    F = {'-x': (V(x0, y0, z0), V(0, 0, dz), V(0, dy, 0)), '+x': (V(x1, y0, z0), V(0, dy, 0), V(0, 0, dz)),
         '-y': (V(x0, y0, z0), V(dx, 0, 0), V(0, 0, dz)), '+y': (V(x0, y1, z0), V(0, 0, dz), V(dx, 0, 0)),
         '-z': (V(x0, y0, z0), V(0, dy, 0), V(dx, 0, 0)), '+z': (V(x0, y0, z1), V(dx, 0, 0), V(0, dy, 0))}
    for key, (o, u, v) in F.items():
        if key in skip:
            continue
        nu, nv = max(1, math.ceil(u.length / cell)), max(1, math.ceil(v.length / cell))
        P = [[mb.v(o + u * (i / nu) + v * (j / nv), rm) for j in range(nv + 1)] for i in range(nu + 1)]
        # Farbe je Eckpunkt (nicht je Feld): gleiche Ecken lassen sich beim Export zusammenlegen, die Datei bleibt klein
        C = [[col(P[i][j].co) if callable(col) else col for j in range(nv + 1)] for i in range(nu + 1)]
        for i in range(nu):
            for j in range(nv):
                mb.f([P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]], [C[i][j], C[i + 1][j], C[i + 1][j + 1], C[i][j + 1]], smooth=False)


def obox(mb, c, ax, ay, az, col, rm=0.0):
    """Gedrehter Quader, Achsen rechtshändig (ax x ay = az-Richtung)."""
    if ax.cross(ay).dot(az) < 0:
        ax = -ax
    mb.box(c, ax, ay, az, col, rm)


class Face:
    """Wand mit Außennormale n (waagrecht): a entlang r, b nach oben, c nach außen; O liegt auf der Wandfläche."""

    def __init__(self, O, n):
        self.O, self.n = V(*O), V(*n).normalized()
        self.r = Z.cross(self.n).normalized()

    def p(self, a, b, c=0.0):
        return self.O + self.r * a + Z * b + self.n * c

    def box(self, mb, a0, a1, b0, b1, c0, c1, col, rm=0.0):
        """Quader vor der Wand ohne Rückseite (die liegt an der Wand und ist nie zu sehen)."""
        P = {(i, j, k): mb.v(self.p((a0, a1)[i], (b0, b1)[j], (c0, c1)[k]), rm) for i in (0, 1) for j in (0, 1) for k in (0, 1)}
        for q in (((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)), ((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)),
                  ((1, 0, 1), (1, 0, 0), (1, 1, 0), (1, 1, 1)), ((0, 1, 1), (1, 1, 1), (1, 1, 0), (0, 1, 0)),
                  ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1))):
            mb.f([P[t] for t in q], col, smooth=False)

    def poly(self, mb, ab, c, col, rm=0.0):
        """Fläche aus Punkten (a, b) gegen den Uhrzeigersinn von außen gesehen."""
        poly(mb, [self.p(a, b, c) for a, b in ab], col, rm)


def arch_pts(a, b0, w, h, n=8):
    """Fenster mit Rundbogen: unten b0, Breite w, Gesamthöhe h."""
    r = w / 2
    pts = [(a - r, b0), (a + r, b0)]
    for k in range(n + 1):
        t = math.pi * k / n
        pts.append((a + r * math.cos(t), b0 + h - r + r * math.sin(t)))
    return pts


def window(mb, F, a, b, w, h, shutters=True, surround=None, sill=STONE[0], cross=True):
    """Fenster mit Rahmen, Sprossen, Sims und Fensterläden; b ist die Unterkante."""
    if surround:
        F.box(mb, a - w / 2 - 0.16, a + w / 2 + 0.16, b - 0.16, b + h + 0.2, 0, 0.015, surround)
    F.box(mb, a - w / 2 - 0.07, a + w / 2 + 0.07, b - 0.02, b + h + 0.08, 0, 0.05, FRAME)   # Rahmen als Platte dahinter
    F.box(mb, a - w / 2, a + w / 2, b + 0.04, b + h, 0.05, 0.065, GLASS, METAL)
    if cross:
        F.box(mb, a - 0.025, a + 0.025, b, b + h, 0.065, 0.08, FRAME)
        F.box(mb, a - w / 2, a + w / 2, b + h * 0.6 - 0.025, b + h * 0.6 + 0.025, 0.065, 0.08, FRAME)
    F.box(mb, a - w / 2 - 0.12, a + w / 2 + 0.12, b - 0.09, b - 0.02, 0, 0.14, sill)
    if shutters:
        for s in (-1, 1):
            a0 = a + s * (w / 2 + 0.1)
            a1 = a0 + s * (w / 2 + 0.02)
            lo, hi = min(a0, a1), max(a0, a1)
            F.box(mb, lo, hi, b - 0.02, b + h + 0.06, 0.0, 0.05, SHUTTER)
            F.box(mb, lo + 0.05, hi - 0.05, b + 0.08, b + h - 0.04, 0.05, 0.065, SHUTTER_L)   # Füllung


def flowers(mb, p0, p1, z, depth_dir, n_per_m=3.2):
    """Blumenkasten mit Geranien entlang p0..p1 (Höhe z); depth_dir zeigt nach außen."""
    d = (p1 - p0)
    L = d.length
    t = d.normalized()
    nrm = depth_dir.normalized()
    c = (p0 + p1) / 2 + nrm * 0.12
    obox(mb, V(c.x, c.y, z + 0.09), t * (L / 2), nrm * 0.11, Z * 0.09, BOARD[1])
    k = max(2, int(L * n_per_m))
    for i in range(k):
        q = p0 + t * (L * (i + 0.5) / k) + nrm * (0.12 + (RND.random() - 0.5) * 0.1)
        col = RED if RND.random() < 0.7 else PINK
        mb.ellipsoid(V(q.x, q.y, z + 0.27 + RND.random() * 0.06), t * 0.14, nrm * 0.13, Z * 0.1, jit(col, 0.1), FABRIC, nu=6, nv=3)
        mb.ellipsoid(V(q.x, q.y, z + 0.17), t * 0.16, nrm * 0.14, Z * 0.08, jit(LEAF), FABRIC, nu=6, nv=3)
        if RND.random() < 0.3:   # hängende Triebe
            h = 0.1 + RND.random() * 0.16
            q2 = q + nrm * 0.12
            mb.ellipsoid(V(q2.x, q2.y, z + 0.1 - h / 2), t * 0.06, nrm * 0.06, Z * (h / 2 + 0.05), jit(LEAF, 0.1), FABRIC, nu=5, nv=3)


def _h(p, k=1.0):
    return (math.sin(p.x * 12.9898 * k + p.y * 78.233 * k + p.z * 37.719 * k) * 43758.5453) % 1.0


def stone_col(p):
    c = STONE[int(_h(p) * len(STONE))]
    return mixc(c, STONE[1], 0.2 * _h(p, 1.7))


def plaster_col(p, base=None):
    b = base or PLASTER
    k = 0.975 + 0.05 * _h(p)
    return (b[0] * k, b[1] * k, b[2] * k, 1.0)


def plinth(mb, x0, x1, y0, y1, top=0.5):
    gbox(mb, x0 - 0.08, x1 + 0.08, y0 - 0.08, y1 + 0.08, -3.0, top, stone_col, cell=0.8, skip=('-z',))


def log_walls(mb, x0, x1, y0, y1, z0, z1, ext=0.28, lh=0.21):
    """Blockbau: liegende Balken, an den Ecken abwechselnd überstehend (Strickbau)."""
    n = max(1, int((z1 - z0) / lh))
    lh = (z1 - z0) / n
    for k in range(n):
        za, zb = z0 + k * lh, z0 + (k + 1) * lh - 0.012
        col = jit(pick(LOG), 0.04)
        out = 0.03 if k % 2 else 0.0
        ex = ext if k % 2 == 0 else 0.0
        ey = ext if k % 2 == 1 else 0.0
        gbox(mb, x0 - ex - 0.02, x1 + ex + 0.02, y0 - out - 0.1, y0 + 0.1 - out, za, zb, col, cell=3.0)
        gbox(mb, x0 - ex - 0.02, x1 + ex + 0.02, y1 - 0.1 + out, y1 + out + 0.1, za, zb, col, cell=3.0)
        gbox(mb, x0 - out - 0.1, x0 + 0.1 - out, y0 - ey, y1 + ey, za, zb, col, cell=3.0)
        gbox(mb, x1 - 0.1 + out, x1 + out + 0.1, y0 - ey, y1 + ey, za, zb, col, cell=3.0)


def gable_boards(mb, x0, x1, y, zE, pitch, out_sign, cols=BOARD, w=0.22):
    """Giebeldreieck aus senkrechten Brettern (Fläche bei y, Außenseite out_sign)."""
    half = (x1 - x0) / 2
    xm = (x0 + x1) / 2
    n = max(2, int((x1 - x0) / w))
    w = (x1 - x0) / n
    for i in range(n):
        xa, xb = x0 + i * w, x0 + (i + 1) * w - 0.015
        xc = (xa + xb) / 2
        h = (half - abs(xc - xm)) * math.tan(pitch)
        if h < 0.05:
            continue
        o = 0.02 if i % 2 else 0.0
        ya, yb = (y - 0.05, y + 0.05 + o) if out_sign > 0 else (y - 0.05 - o, y + 0.05)
        gbox(mb, xa, xb, ya, yb, zE, zE + h, jit(pick(cols), 0.05), cell=1.2)


def gable_plaster(mb, x0, x1, y, zE, pitch, out_sign, col=PLASTER):
    """Giebeldreieck verputzt, in Streifen (für die Verdeckung)."""
    half = (x1 - x0) / 2
    xm = (x0 + x1) / 2
    H = half * math.tan(pitch)
    rows = max(2, int(H / 0.8))
    for k in range(rows):
        za, zb = zE + H * k / rows, zE + H * (k + 1) / rows
        wa, wb = half * (1 - k / rows), half * (1 - (k + 1) / rows)
        pa = [V(xm - wa, y, za), V(xm + wa, y, za), V(xm + wb, y, zb), V(xm - wb, y, zb)]
        if out_sign < 0:
            poly(mb, pa, jit(col, 0.02))
        else:
            poly(mb, pa[::-1], jit(col, 0.02))


def roof(mb, x0, x1, y0, y1, zE, pitch, oh_side, oh_front, oh_back, cols=SHINGLE, row=0.34, thick=0.06, fascia=BOARD[1]):
    """Satteldach, First entlang Y. Schindelreihen leicht gestuft, Windbretter an den Giebeln, Firstbrett."""
    half = (x1 - x0) / 2
    xm = (x0 + x1) / 2
    zR = zE + half * math.tan(pitch)
    Ls = (half + oh_side) / math.cos(pitch)
    ya, yb = y0 - oh_front, y1 + oh_back
    L = yb - ya
    for s in (-1, 1):
        d = V(s * math.cos(pitch), 0, -math.sin(pitch))       # vom First hinunter
        nrm = V(s * math.sin(pitch), 0, math.cos(pitch))      # nach außen oben
        nrows = max(2, int(Ls / row))
        rl = Ls / nrows
        for k in range(nrows):
            # jede Reihe 12 % länger und an der Unterkante etwas abgehoben: Stufen wie bei Schindeln
            t0 = k * rl
            c = V(xm, 0, zR) + d * (t0 + rl * 0.56) + nrm * (thick * 0.5 + 0.012 * (k % 2))
            segs = max(1, int(L / 7.0))
            for j in range(segs):
                yc = ya + L * (j + 0.5) / segs
                tilt = d * (rl * 0.56) + nrm * 0.02
                obox(mb, V(c.x, yc, c.z), tilt, V(0, L / segs / 2 + 0.004, 0), nrm * (thick / 2), jit(pick(cols), 0.06))
        # Windbretter vorn und hinten
        for yy in (ya + 0.04, yb - 0.04):
            c = V(xm, yy, zR) + d * (Ls / 2) - nrm * 0.06
            obox(mb, c, d * (Ls / 2 + 0.03), V(0, 0.04, 0), nrm * 0.13, fascia)
    obox(mb, V(xm, (ya + yb) / 2, zR + 0.08), V(0.16, 0, 0), V(0, L / 2 + 0.02, 0), V(0, 0, 0.08), jit(pick(cols), 0.05))
    return zR


def quoins(mb, x0, x1, y0, y1, n, col=QUOIN, z0=0.5):
    """Gemalte Eckquader an allen vier Ecken, abwechselnd lang und kurz."""
    for sx, nx in ((x0, -1), (x1, 1)):
        for sy, ny in ((y0, -1), (y1, 1)):
            for k in range(n):
                za = z0 + k * 0.6
                w = 0.6 if k % 2 else 0.4
                ya, yb = (sy - 0.03, sy - 0.005) if ny < 0 else (sy + 0.005, sy + 0.03)
                xa, xb = (sx - 0.03, sx - 0.005) if nx < 0 else (sx + 0.005, sx + 0.03)
                gbox(mb, min(sx, sx - nx * w), max(sx, sx - nx * w), ya, yb, za, za + 0.52, col, cell=1)
                gbox(mb, xa, xb, min(sy, sy - ny * w), max(sy, sy - ny * w), za, za + 0.52, col, cell=1)


def chimney(mb, x, y, z0, z1, w=0.55):
    gbox(mb, x - w / 2, x + w / 2, y - w / 2, y + w / 2, z0, z1, plaster_col, cell=0.6)
    gbox(mb, x - w / 2 - 0.08, x + w / 2 + 0.08, y - w / 2 - 0.08, y + w / 2 + 0.08, z1, z1 + 0.1, IRON)


def door(mb, F, a, w=1.1, h=2.15, roofed=True):
    F.box(mb, a - w / 2 - 0.12, a + w / 2 + 0.12, 0.45, 0.45 + h + 0.12, 0, 0.05, FRAME)
    F.box(mb, a - w / 2, a + w / 2, 0.45, 0.45 + h, 0, 0.08, DOOR)
    for k in range(4):
        F.box(mb, a - w / 2 + 0.08, a + w / 2 - 0.08, 0.6 + k * h / 4.2, 0.6 + k * h / 4.2 + 0.05, 0.08, 0.1, DOOR_D)
    F.box(mb, a + w / 2 - 0.2, a + w / 2 - 0.12, 0.45 + h * 0.48, 0.45 + h * 0.52, 0.08, 0.14, GOLD, METAL)
    F.box(mb, a - w / 2 - 0.25, a + w / 2 + 0.25, 0.0, 0.45, 0, 0.6, STONE[2])     # Stufe
    if roofed:
        F.box(mb, a - w / 2 - 0.45, a + w / 2 + 0.45, 0.45 + h + 0.3, 0.45 + h + 0.38, 0, 0.95, BOARD[0])


def balcony(mb, x0, x1, y, z, depth=1.1, side_wrap=0.0, fl=True):
    """Holzbalkon vor der Front bei y (Front zeigt nach -Y), Brüstung aus Brettern mit Blumenkasten."""
    yb = y - depth
    gbox(mb, x0, x1, yb, y, z - 0.12, z, BOARD[0], cell=1.0)
    for k in range(4):   # Konsolen
        xc = x0 + 0.3 + (x1 - x0 - 0.6) * k / 3
        gbox(mb, xc - 0.07, xc + 0.07, yb + 0.1, y, z - 0.42, z - 0.12, LOG[1], cell=1.0)
    n = int((x1 - x0) / 0.17)
    for i in range(n):
        xa = x0 + (x1 - x0) * i / n
        gbox(mb, xa + 0.02, xa + (x1 - x0) / n - 0.03, yb - 0.02, yb + 0.03, z, z + 0.95, jit(pick(BOARD), 0.05), cell=1.0)
    for sx in (x0, x1):
        for i in range(int(depth / 0.17)):
            ya = yb + depth * i / int(depth / 0.17)
            gbox(mb, sx - 0.03, sx + 0.02, ya + 0.02, ya + depth / int(depth / 0.17) - 0.03, z, z + 0.95, jit(pick(BOARD), 0.05), cell=1.0)
    gbox(mb, x0 - 0.04, x1 + 0.04, yb - 0.06, yb + 0.06, z + 0.95, z + 1.02, LOG[2], cell=1.2)
    if fl:
        flowers(mb, V(x0 + 0.1, yb, 0), V(x1 - 0.1, yb, 0), z + 1.02, V(0, -1, 0))


# ---------- Modelle ----------

def hof():
    mb = MB()
    x0, x1, y0, y1 = -5.0, 5.0, -9.0, 9.0
    plinth(mb, x0, x1, y0, y1, 0.45)
    # Wohnteil vorn: Erdgeschoss verputzt, Obergeschoss Blockbau
    gbox(mb, x0, x1, y0, 0.0, 0.45, 3.1, plaster_col, cell=1.6, skip=('-z',))
    log_walls(mb, x0, x1, y0, 0.0, 3.1, 5.6)
    # Stallteil hinten: Stein, darüber Tenne aus Brettern
    gbox(mb, x0, x1, 0.0, y1, 0.45, 3.1, stone_col, cell=0.8, skip=('-z',))
    for side, xx in ((-1, x0), (1, x1)):
        n = int((y1 - 0.0) / 0.24)
        for i in range(n):
            ya = 0.0 + (y1 - 0.0) * i / n
            o = 0.025 if i % 2 else 0
            gbox(mb, xx - 0.06 - o if side < 0 else xx - 0.06, xx + 0.06 if side < 0 else xx + 0.06 + o, ya, ya + (y1 / n) - 0.02, 3.1, 5.6, jit(pick(BOARD), 0.05), cell=1.3)
    gable_boards(mb, x0, x1, y1, 3.1, 0, 1, w=0.24)   # Rückwand bis zur Traufe (Neigung 0 ergibt keine Bretter)
    n = int((x1 - x0) / 0.24)
    for i in range(n):
        xa = x0 + (x1 - x0) * i / n
        gbox(mb, xa, xa + (x1 - x0) / n - 0.02, y1 - 0.06, y1 + 0.06 + (0.025 if i % 2 else 0), 3.1, 5.6, jit(pick(BOARD), 0.05), cell=1.3)
    pitch = math.radians(24)
    gable_boards(mb, x0, x1, y1, 5.6, pitch, 1)
    log_gable = Face((0, y0 - 0.1, 0), (0, -1, 0))
    gable_boards(mb, x0, x1, y0 - 0.06, 5.6, pitch, -1, cols=LOG, w=0.3)
    zR = roof(mb, x0, x1, y0, y1, 5.6, pitch, 1.1, 1.7, 0.9)
    # Vorderseite
    F = Face((0, y0 - 0.08, 0), (0, -1, 0))
    door(mb, F, 0.0)
    for a in (-3.0, -1.6, 1.6, 3.0):
        window(mb, F, a, 1.2, 0.8, 1.0)
    Fo = Face((0, y0 - 0.12, 0), (0, -1, 0))
    for a in (-3.0, -1.2, 1.2, 3.0):
        window(mb, Fo, a, 3.75, 0.8, 0.95)
    window(mb, log_gable, 0.0, 6.2, 0.7, 0.8)
    balcony(mb, x0 - 0.3, x1 + 0.3, y0 - 0.12, 3.55)
    balcony(mb, -2.2, 2.2, y0 - 0.1, 6.0, depth=0.7)
    # Seiten
    for s in (-1, 1):
        Fs = Face((s * (x1 + 0.08), 0, 0), (s, 0, 0))
        for a in (2.5, 5.5, 8.0) if s > 0 else (-2.5, -5.5, -8.0):
            window(mb, Fs, a, 1.2, 0.8, 1.0)
        for a in (2.5, 5.5) if s > 0 else (-2.5, -5.5):
            window(mb, Fs, a, 3.75, 0.8, 0.95)
        for a in (-2.0, -5.0) if s > 0 else (2.0, 5.0):   # Stallfenster klein
            window(mb, Fs, a, 1.6, 0.6, 0.45, shutters=False, cross=False)
    # Tennentor an der Seite rechts, Holzstoß links, Bank neben der Tür, Kamin
    Fr = Face((x1 + 0.14, 0, 0), (1, 0, 0))
    Fr.box(mb, -6.2, -2.6, 3.3, 5.4, 0, 0.06, DOOR)
    for k in range(6):
        Fr.box(mb, -6.2 + 3.6 * k / 6 + 0.02, -6.2 + 3.6 * (k + 1) / 6 - 0.04, 3.32, 5.38, 0.06, 0.08, jit(BOARD[2], 0.06))
    Fr.box(mb, -6.3, -2.5, 3.2, 3.3, 0, 1.9, STONE[0])   # Rampe als Platte
    woodpile(mb, V(x0 - 0.75, -4.0, 0.45), V(0, 1, 0), V(-1, 0, 0), 4.5, 1.9)
    bench(mb, V(-2.0, y0 - 0.5, 0.45), 0.0)
    chimney(mb, 1.6, -3.5, zR - 1.6, zR + 0.9)
    return mb.build('DorfHof')


def haus(name, variant):
    mb = MB()
    if variant == 0:
        x0, x1, y0, y1 = -4.2, 4.2, -5.0, 5.0
        plinth(mb, x0, x1, y0, y1, 0.45)
        gbox(mb, x0, x1, y0, y1, 0.45, 3.0, plaster_col, cell=1.6, skip=('-z',))
        log_walls(mb, x0, x1, y0, y1, 3.0, 5.4)
        pitch = math.radians(25)
        gable_boards(mb, x0, x1, y1 + 0.06, 5.4, pitch, 1, cols=LOG, w=0.3)
        gable_boards(mb, x0, x1, y0 - 0.06, 5.4, pitch, -1, cols=LOG, w=0.3)
        zR = roof(mb, x0, x1, y0, y1, 5.4, pitch, 1.0, 1.5, 1.0)
        F = Face((0, y0 - 0.08, 0), (0, -1, 0))
        door(mb, F, -1.6)
        for a in (0.6, 2.6):
            window(mb, F, a, 1.2, 0.8, 1.0)
        Fo = Face((0, y0 - 0.12, 0), (0, -1, 0))
        for a in (-2.4, 0.0, 2.4):
            window(mb, Fo, a, 3.65, 0.8, 0.95)
        window(mb, Face((0, y0 - 0.1, 0), (0, -1, 0)), 0.0, 6.0, 0.6, 0.75)
        balcony(mb, x0 - 0.25, x1 + 0.25, y0 - 0.12, 3.45)
        for s in (-1, 1):
            Fs = Face((s * (x1 + 0.08), 0, 0), (s, 0, 0))
            for a in (-2.5, 0.0, 2.5):
                window(mb, Fs, a * s, 1.2, 0.8, 1.0)
                window(mb, Face((s * (x1 + 0.12), 0, 0), (s, 0, 0)), a * s, 3.65, 0.8, 0.95)
        chimney(mb, -1.2, 1.5, zR - 1.2, zR + 0.8)
        woodpile(mb, V(x1 + 0.7, -1.0, 0.45), V(0, 1, 0), V(1, 0, 0), 3.0, 1.6)
    else:
        x0, x1, y0, y1 = -4.4, 4.4, -4.6, 4.6
        plinth(mb, x0, x1, y0, y1, 0.4)
        gbox(mb, x0, x1, y0, y1, 0.4, 6.0, plaster_col, cell=1.6, skip=('-z',))
        pitch = math.radians(32)
        quoins(mb, x0, x1, y0, y1, 9)
        gable_plaster(mb, x0, x1, y0, 6.0, pitch, -1)
        gable_plaster(mb, x0, x1, y1, 6.0, pitch, 1)
        zR = roof(mb, x0, x1, y0, y1, 6.0, pitch, 0.8, 1.0, 0.8, cols=TILE)
        F = Face((0, y0, 0), (0, -1, 0))
        door(mb, F, 0.0)
        for a in (-2.6, 2.6):
            window(mb, F, a, 1.15, 0.85, 1.1, surround=OCHRE)
        for a in (-2.6, 0.0, 2.6):
            window(mb, F, a, 3.6, 0.85, 1.1, surround=OCHRE)
        window(mb, F, 0.0, 6.4, 0.7, 0.9, surround=OCHRE)
        balcony(mb, -1.6, 1.6, y0, 6.2, depth=0.8)
        for s in (-1, 1):
            Fs = Face((s * x1, 0, 0), (s, 0, 0))
            for a in (-2.2, 0.0, 2.2):
                window(mb, Fs, a, 1.15, 0.85, 1.1, surround=OCHRE)
                window(mb, Fs, a, 3.6, 0.85, 1.1, surround=OCHRE)
        Fb = Face((0, y1, 0), (0, 1, 0))
        for a in (-2.6, 2.6):
            window(mb, Fb, a, 3.6, 0.85, 1.1, surround=OCHRE)
        chimney(mb, 1.4, 1.0, zR - 1.4, zR + 0.9)
        bench(mb, V(2.4, y0 - 0.55, 0.4), 0.0)
    return mb.build(name)


def gasthof():
    mb = MB()
    x0, x1, y0, y1 = -6.0, 6.0, -7.0, 7.0
    plinth(mb, x0, x1, y0, y1, 0.45)
    gbox(mb, x0, x1, y0, y1, 0.45, 9.0, lambda p: plaster_col(p, hexc('#EDE3C8')), cell=1.0, skip=('-z',))
    for zz in (3.3, 6.2):   # Gesimsbänder
        gbox(mb, x0 - 0.06, x1 + 0.06, y0 - 0.06, y1 + 0.06, zz, zz + 0.12, PLASTER_D, cell=1.5)
    quoins(mb, x0, x1, y0, y1, 14)
    pitch = math.radians(30)
    gable_boards(mb, x0, x1, y0 - 0.02, 9.0, pitch, -1, cols=LOG, w=0.3)
    gable_boards(mb, x0, x1, y1 + 0.02, 9.0, pitch, 1, cols=LOG, w=0.3)
    zR = roof(mb, x0, x1, y0, y1, 9.0, pitch, 1.0, 1.4, 1.0)
    F = Face((0, y0, 0), (0, -1, 0))
    # Eingang mit Rundbogen
    F.poly(mb, arch_pts(0.0, 0.45, 1.9, 2.9, 10), 0.02, FRAME)
    F.poly(mb, arch_pts(0.0, 0.45, 1.6, 2.7, 10), 0.05, DOOR)
    F.box(mb, -1.4, 1.4, 0.0, 0.45, 0, 0.9, STONE[2])
    for a in (-4.4, -2.4, 2.4, 4.4):
        window(mb, F, a, 1.3, 1.0, 1.3, surround=OCHRE)
    for b in (4.0, 6.9):
        for a in (-4.4, -2.2, 0.0, 2.2, 4.4):
            window(mb, F, a, b, 0.9, 1.15, surround=OCHRE)
    balcony(mb, -3.2, 3.2, y0, 6.75, depth=1.0)
    window(mb, Face((0, y0 - 0.06, 0), (0, -1, 0)), 0.0, 10.0, 0.8, 0.9)
    for s in (-1, 1):
        Fs = Face((s * x1, 0, 0), (s, 0, 0))
        for a in (-4.5, -1.5, 1.5, 4.5):
            for b in (1.3, 4.0, 6.9):
                window(mb, Fs, a, b, 0.9, 1.15, surround=OCHRE)
    Fb = Face((0, y1, 0), (0, 1, 0))
    for a in (-3.5, 0.0, 3.5):
        for b in (1.3, 4.0, 6.9):
            window(mb, Fb, a, b, 0.9, 1.15, surround=OCHRE)
    # Wirtshausschild an einem Ausleger
    F.box(mb, 1.3, 2.6, 3.7, 3.76, 0, 0.06, IRON, METAL)
    F.box(mb, 2.45, 2.51, 3.0, 3.75, 0.0, 1.1, IRON, METAL)
    F.box(mb, 2.48, 2.48 + 0.04, 2.5, 3.6, 0.35, 1.05, FERN)
    # Gastgarten: Tische, Bänke, Schirme
    for i, (tx, ty) in enumerate(((-3.6, -9.2), (0.0, -9.6), (3.6, -9.2))):
        gbox(mb, tx - 0.9, tx + 0.9, ty - 0.4, ty + 0.4, 0.72, 0.78, jit(BOARD[2]), cell=2)
        for lx in (-0.7, 0.7):
            gbox(mb, tx + lx - 0.05, tx + lx + 0.05, ty - 0.3, ty + 0.3, 0.0, 0.72, BOARD[1], cell=2)
        for sy in (-0.75, 0.75):
            gbox(mb, tx - 0.9, tx + 0.9, ty + sy - 0.15, ty + sy + 0.15, 0.44, 0.49, jit(BOARD[0]), cell=2)
            for lx in (-0.7, 0.7):
                gbox(mb, tx + lx - 0.04, tx + lx + 0.04, ty + sy - 0.1, ty + sy + 0.1, 0.0, 0.44, BOARD[1], cell=2)
        gbox(mb, tx - 0.03, tx + 0.03, ty - 0.03, ty + 0.03, 0.78, 2.5, FRAME, cell=2)
        mb.tube([V(tx, ty, 2.25), V(tx, ty, 2.55), V(tx, ty, 2.62)], [1.4, 0.6, 0.04], PAPER if i % 2 else FERN, FABRIC, n=10)
    gbox(mb, -5.5, 5.5, -10.8, y0, -0.05, 0.05, jit(STONE[2], 0.02), cell=1.2, skip=('-z',))   # Kiesplatz
    chimney(mb, -2.0, -2.5, zR - 1.8, zR + 0.9)
    chimney(mb, 2.0, 3.0, zR - 1.8, zR + 0.9)
    return mb.build('DorfGasthof')


def church():
    mb = MB()
    nx, ny0, ny1, H = 4.5, -6.0, 8.0, 8.5
    pitch = math.radians(40)
    pl = lambda p: plaster_col(p, hexc('#F0EBDF'))
    plinth(mb, -nx, nx, ny0, ny1, 0.6)
    gbox(mb, -nx, nx, ny0, ny1, 0.6, H, pl, cell=1.0, skip=('-z',))
    gbox(mb, -nx - 0.1, nx + 0.1, ny0 - 0.1, ny1 + 0.1, H - 0.3, H, QUOIN, cell=1.5)   # Traufgesims
    for s in (-1, 1):   # Lisenen
        for y in (ny0 + 0.2, -1.4, 3.2, ny1 - 0.2):
            gbox(mb, s * nx - 0.06 if s > 0 else -nx - 0.06, s * nx + 0.06 if s > 0 else -nx + 0.06, y - 0.3, y + 0.3, 0.6, H - 0.3, OCHRE, cell=1.5)
        Fs = Face((s * nx, 0, 0), (s, 0, 0))
        for a in (-3.7, 0.9, 5.5):
            aa = a * s
            Fs.poly(mb, arch_pts(aa, 3.0, 1.6, 4.0), 0.012, OCHRE)
            Fs.poly(mb, arch_pts(aa, 3.2, 1.2, 3.6), 0.03, GLASS, METAL)
            Fs.box(mb, aa - 0.6, aa + 0.6, 4.5, 4.55, 0, 0.05, FRAME)
    gable_plaster(mb, -nx, nx, ny0, H, pitch, -1, col=hexc('#F0EBDF'))
    zR = roof(mb, -nx, nx, ny0, ny1, H, pitch, 0.5, 0.2, 0.0, cols=TILE, row=0.3)
    # Apsis: halbes Achteck mit Zeltdach
    ac, r = V(0, ny1, 0), nx
    pts = [ac + V(r * math.cos(math.pi * k / 4), r * math.sin(math.pi * k / 4), 0) for k in range(5)]
    for k in range(4):
        p, q = pts[k], pts[k + 1]
        for j in range(4):
            za, zb = 0.6 + (H - 0.6) * j / 4, 0.6 + (H - 0.6) * (j + 1) / 4
            poly(mb, [V(p.x, p.y, za), V(q.x, q.y, za), V(q.x, q.y, zb), V(p.x, p.y, zb)], jit(hexc('#F0EBDF'), 0.02))
        poly(mb, [V(p.x * 1.02, p.y + (p.y - ny1) * 0.02, -3), V(q.x * 1.02, q.y + (q.y - ny1) * 0.02, -3), V(q.x * 1.02, q.y + (q.y - ny1) * 0.02, 0.6), V(p.x * 1.02, p.y + (p.y - ny1) * 0.02, 0.6)], STONE[1])
        m = (p + q) / 2
        n = V(m.x - ac.x, m.y - ac.y, 0).normalized()
        Fa = Face((m.x, m.y, 0), (n.x, n.y, 0))
        Fa.poly(mb, arch_pts(0, 3.4, 0.9, 3.0), 0.03, GLASS, METAL)
        Fa.poly(mb, arch_pts(0, 3.25, 1.2, 3.3), 0.012, OCHRE)
    apex = V(0, ny1, zR)
    eav = [ac + V(r * 1.1 * math.cos(math.pi * k / 4), r * 1.1 * math.sin(math.pi * k / 4), 0) for k in range(5)]
    for k in range(4):
        p, q = eav[k], eav[k + 1]
        za = H - 0.25
        for j in range(5):   # Ziegelreihen als Streifen
            t0, t1 = j / 5, (j + 1) / 5
            a0 = V(p.x, p.y, za).lerp(apex, t0); b0 = V(q.x, q.y, za).lerp(apex, t0)
            a1 = V(p.x, p.y, za).lerp(apex, t1); b1 = V(q.x, q.y, za).lerp(apex, t1)
            poly(mb, [a0, b0, b1, a1] if t1 < 1 else [a0, b0, apex], jit(pick(TILE), 0.05))
    # Turm vorn
    tw, ty0, ty1, TH = 2.3, ny0 - 4.6, ny0 + 0.1, 21.0
    plinth(mb, -tw, tw, ty0, ty1, 0.6)
    gbox(mb, -tw, tw, ty0, ty1, 0.6, TH, pl, cell=1.0, skip=('-z',))
    for zz in (8.0, 13.0, 18.6):
        gbox(mb, -tw - 0.1, tw + 0.1, ty0 - 0.1, ty1 + 0.1, zz, zz + 0.25, QUOIN, cell=1.5)
    quoins(mb, -tw, tw, ty0, ty1, 34, col=OCHRE)
    tc = (ty0 + ty1) / 2
    for n in ((0, -1), (1, 0), (-1, 0), (0, 1)):
        O = (n[0] * tw, tc + n[1] * (ty1 - ty0) / 2, 0)
        Ft = Face(O, (n[0], n[1], 0))
        Ft.poly(mb, arch_pts(0, 14.2, 1.3, 3.2), 0.02, IRON)          # Schallöffnung
        Ft.box(mb, -0.75, 0.75, 14.05, 14.2, 0, 0.18, QUOIN)
        Ft.poly(mb, [(math.cos(2 * math.pi * k / 24) * 1.05, 20.0 - 0.3 + math.sin(2 * math.pi * k / 24) * 1.05) for k in range(24)], 0.02, IRON)
        Ft.poly(mb, [(math.cos(2 * math.pi * k / 24) * 0.92, 20.0 - 0.3 + math.sin(2 * math.pi * k / 24) * 0.92) for k in range(24)], 0.04, CLOCK)
        Ft.box(mb, -0.03, 0.03, 19.7, 20.35, 0.04, 0.07, GOLD, METAL)
        Ft.box(mb, -0.03, 0.45, 19.67, 19.73, 0.07, 0.1, GOLD, METAL)
        if n == (0, -1):
            Ft.poly(mb, arch_pts(0, 0.6, 2.1, 3.6, 10), 0.02, QUOIN)
            Ft.poly(mb, arch_pts(0, 0.6, 1.7, 3.3, 10), 0.06, DOOR)
            Ft.box(mb, -1.5, 1.5, 0.0, 0.6, 0, 1.0, STONE[2])
            Ft.poly(mb, arch_pts(0, 9.5, 0.9, 2.2), 0.03, GLASS, METAL)
    gbox(mb, -tw - 0.25, tw + 0.25, ty0 - 0.25, ty1 + 0.25, TH, TH + 0.35, QUOIN, cell=1.5)
    # Zwiebelhaube mit Laterne, Kugel und Kreuz
    base = TH + 0.35
    prof = [(0, 2.25), (0.35, 2.3), (0.9, 2.75), (1.6, 2.85), (2.3, 2.45), (2.9, 1.6), (3.4, 0.85), (3.8, 0.5)]
    mb.tube([V(0, tc, base + z) for z, _ in prof], [r_ for _, r_ in prof], COPPER, METAL, n=20, cap0=True, cap1=False,
            cols=[COPPER_D if k % 3 == 0 else COPPER for k in range(len(prof))])
    mb.tube([V(0, tc, base + 3.8), V(0, tc, base + 4.6)], [0.55, 0.55], hexc('#E6E0D2'), PAINT, n=8, cap0=False, cap1=False)
    for k in range(8):
        a = 2 * math.pi * (k + 0.5) / 8
        obox(mb, V(math.cos(a) * 0.53, tc + math.sin(a) * 0.53, base + 4.2), V(math.cos(a + math.pi / 2) * 0.12, math.sin(a + math.pi / 2) * 0.12, 0),
             V(math.cos(a) * 0.03, math.sin(a) * 0.03, 0), V(0, 0, 0.28), IRON)
    prof2 = [(4.6, 0.7), (5.0, 0.95), (5.5, 0.85), (6.0, 0.4), (6.4, 0.14), (6.6, 0.05)]
    mb.tube([V(0, tc, base + z) for z, _ in prof2], [r_ for _, r_ in prof2], COPPER, METAL, n=16)
    mb.ellipsoid(V(0, tc, base + 6.8), V(0.2, 0, 0), V(0, 0.2, 0), V(0, 0, 0.2), GOLD, METAL, nu=10, nv=6)
    obox(mb, V(0, tc, base + 7.6), V(0.05, 0, 0), V(0, 0.05, 0), V(0, 0, 0.65), GOLD, METAL)
    obox(mb, V(0, tc, base + 7.85), V(0.38, 0, 0), V(0, 0.05, 0), V(0, 0, 0.05), GOLD, METAL)
    # Friedhofsmauer mit Tor, Gräber
    wx, wy0, wy1 = 9.0, ty0 - 2.6, ny1 + 6.0
    def wall(xa, xb, ya, yb):
        gbox(mb, xa, xb, ya, yb, -1.5, 1.05, pl, cell=1.2)
        gbox(mb, xa - 0.08, xb + 0.08, ya - 0.08, yb + 0.08, 1.05, 1.2, jit(TILE[1], 0.03), cell=2)
    wall(-wx, -wx + 0.4, wy0, wy1); wall(wx - 0.4, wx, wy0, wy1); wall(-wx, wx, wy1 - 0.4, wy1)
    wall(-wx, -1.4, wy0, wy0 + 0.4); wall(1.4, wx, wy0, wy0 + 0.4)
    for s in (-1, 1):
        gbox(mb, s * 1.4 - 0.35, s * 1.4 + 0.35, wy0 - 0.1, wy0 + 0.5, -1.5, 1.9, pl, cell=1.0)
        gbox(mb, s * 1.4 - 0.45, s * 1.4 + 0.45, wy0 - 0.2, wy0 + 0.6, 1.9, 2.05, QUOIN, cell=1.0)
    gbox(mb, -1.2, 1.2, wy0 - 0.4, wy0 + 0.4, -0.05, 0.05, STONE[2], cell=1.0)
    gbox(mb, -1.0, 1.0, wy0 + 0.4, ty0, -0.05, 0.05, STONE[2], cell=1.0)
    for side in (-1, 1):
        for row in range(4):
            for k in range(3):
                gx = side * (6.0 + (k - 1) * 1.2 if row % 2 else 6.0 + (k - 1) * 1.25)
                gy = -4.5 + row * 3.6 + (k % 2) * 0.2
                if gy > wy1 - 1.5:
                    continue
                gbox(mb, gx - 0.4, gx + 0.4, gy - 0.9, gy + 0.6, -0.05, 0.16, jit(GRASS, 0.08), cell=2.0)
                if (row + k) % 3 == 0:
                    gbox(mb, gx - 0.35, gx + 0.35, gy + 0.6, gy + 0.75, 0.0, 0.9, jit(STONE[2], 0.04), cell=2.0)
                else:
                    gbox(mb, gx - 0.03, gx + 0.03, gy + 0.62, gy + 0.68, 0.0, 1.05, IRON, METAL, cell=2.0)
                    gbox(mb, gx - 0.25, gx + 0.25, gy + 0.62, gy + 0.68, 0.72, 0.77, IRON, METAL, cell=2.0)
                mb.ellipsoid(V(gx, gy - 0.1, 0.22), V(0.16, 0, 0), V(0, 0.16, 0), V(0, 0, 0.08), RED if (row + k) % 2 else WHITEF, FABRIC, nu=6, nv=4)
    return mb.build('DorfKirche')


def kapelle():
    mb = MB()
    x0, x1, y0, y1, H = -2.1, 2.1, -3.2, 3.2, 3.6
    pitch = math.radians(42)
    pl = lambda p: plaster_col(p, hexc('#F0EBDF'))
    plinth(mb, x0, x1, y0, y1, 0.35)
    gbox(mb, x0, x1, y0, y1, 0.35, H, pl, cell=0.7, skip=('-z',))
    gable_plaster(mb, x0, x1, y0, H, pitch, -1, col=hexc('#F0EBDF'))
    gable_plaster(mb, x0, x1, y1, H, pitch, 1, col=hexc('#F0EBDF'))
    zR = roof(mb, x0, x1, y0, y1, H, pitch, 0.45, 0.7, 0.35, row=0.26)
    F = Face((0, y0, 0), (0, -1, 0))
    F.poly(mb, arch_pts(0, 0.35, 1.5, 2.6, 10), 0.02, OCHRE)
    F.poly(mb, arch_pts(0, 0.35, 1.2, 2.4, 10), 0.04, IRON)
    for k in range(5):   # Gitter
        F.box(mb, -0.5 + k * 0.25 - 0.015, -0.5 + k * 0.25 + 0.015, 0.4, 2.3, 0.04, 0.07, GOLD, METAL)
    F.poly(mb, [(math.cos(2 * math.pi * k / 16) * 0.3, H + 1.0 + math.sin(2 * math.pi * k / 16) * 0.3) for k in range(16)], 0.03, GLASS, METAL)
    for s in (-1, 1):
        Fs = Face((s * x1, 0, 0), (s, 0, 0))
        Fs.poly(mb, arch_pts(0.6 * s, 1.6, 0.6, 1.3), 0.03, GLASS, METAL)
        Fs.poly(mb, arch_pts(0.6 * s, 1.5, 0.8, 1.5), 0.012, OCHRE)
    # Dachreiter mit Glocke
    gbox(mb, -0.42, 0.42, -2.0, -1.16, zR - 0.6, zR + 1.0, pl, cell=0.5)
    gbox(mb, -0.3, 0.3, -1.88, -1.28, zR + 0.35, zR + 0.85, IRON)
    mb.ellipsoid(V(0, -1.58, zR + 0.55), V(0.14, 0, 0), V(0, 0.14, 0), V(0, 0, 0.17), GOLD, METAL, nu=8, nv=5)
    prof = [(0, 0.62), (0.2, 0.68), (0.45, 0.55), (0.7, 0.24), (0.9, 0.06)]
    mb.tube([V(0, -1.58, zR + 1.0 + z) for z, _ in prof], [r_ for _, r_ in prof], COPPER, METAL, n=12)
    obox(mb, V(0, -1.58, zR + 2.15), V(0.03, 0, 0), V(0, 0.03, 0), V(0, 0, 0.27), GOLD, METAL)
    obox(mb, V(0, -1.58, zR + 2.25), V(0.15, 0, 0), V(0, 0.03, 0), V(0, 0, 0.03), GOLD, METAL)
    bench(mb, V(-1.4, y0 - 1.5, 0.0), 0.0)
    return mb.build('DorfKapelle')


def stadel():
    mb = MB()
    x0, x1, y0, y1 = -3.0, 3.0, -3.6, 3.6
    for sx in (x0 + 0.3, x1 - 0.3):   # Steinfüße
        for sy in (y0 + 0.3, 0.0, y1 - 0.3):
            gbox(mb, sx - 0.3, sx + 0.3, sy - 0.3, sy + 0.3, -2.0, 0.55, stone_col, cell=0.4)
    gbox(mb, x0, x1, y0, y1, 0.55, 0.75, OLDWOOD[1], cell=1.5)
    n = int(4.2 / 0.24)
    for k in range(n):
        za, zb = 0.75 + k * 0.24, 0.75 + (k + 1) * 0.24 - 0.04   # Fugen zwischen den Balken lüften das Heu
        col = jit(pick(OLDWOOD), 0.05)
        ex = 0.25 if k % 2 == 0 else 0.0
        ey = 0.25 if k % 2 else 0.0
        gbox(mb, x0 - ex, x1 + ex, y0 - 0.09, y0 + 0.09, za, zb, col, cell=1.5)
        gbox(mb, x0 - ex, x1 + ex, y1 - 0.09, y1 + 0.09, za, zb, col, cell=1.5)
        gbox(mb, x0 - 0.09, x0 + 0.09, y0 - ey, y1 + ey, za, zb, col, cell=1.5)
        gbox(mb, x1 - 0.09, x1 + 0.09, y0 - ey, y1 + ey, za, zb, col, cell=1.5)
    gbox(mb, x0 + 0.1, x1 - 0.1, y0 + 0.1, y1 - 0.1, 0.75, 4.6, hexc('#2A241C'), cell=2.0)   # dunkles Inneres
    pitch = math.radians(30)
    gable_boards(mb, x0, x1, y0 - 0.02, 4.95, pitch, -1, cols=OLDWOOD)
    gable_boards(mb, x0, x1, y1 + 0.02, 4.95, pitch, 1, cols=OLDWOOD)
    roof(mb, x0, x1, y0, y1, 4.95, pitch, 0.6, 0.7, 0.6, cols=[hexc('#6E655C'), hexc('#5F574F'), hexc('#7A7066')])
    F = Face((0, y0 - 0.1, 0), (0, -1, 0))
    F.box(mb, -0.8, 0.8, 0.8, 2.6, 0, 0.06, OLDWOOD[2])
    F.box(mb, -0.8, 0.8, 1.6, 1.68, 0.06, 0.09, IRON)
    return mb.build('DorfStadel')


def bench(mb, p, rot):
    c, s = math.cos(rot), math.sin(rot)
    ax, ay = V(c, s, 0), V(-s, c, 0)
    obox(mb, p + Z * 0.45, ax * 0.8, ay * 0.18, Z * 0.03, jit(BOARD[2]))
    obox(mb, p + Z * 0.75 + ay * 0.16, ax * 0.8, ay * 0.03, Z * 0.18, jit(BOARD[2]))
    for k in (-0.65, 0.65):
        obox(mb, p + ax * k + Z * 0.21, ax * 0.05, ay * 0.16, Z * 0.21, BOARD[1])


def woodpile(mb, p, along, outward, L, H):
    """Holzstoß: Scheitstirnseiten nach außen, Hirnholz hell."""
    n = int(L / 0.26)
    rows = int(H / 0.23)
    for r in range(rows):
        for k in range(n):
            q = p + along * (-L / 2 + (k + 0.5) * L / n + (0.05 if r % 2 else 0)) + Z * (0.12 + r * 0.225)
            col = jit(hexc('#B48A5A'), 0.1) if RND.random() < 0.8 else jit(hexc('#8C6A44'), 0.1)
            mb.tube([q - outward * 0.42, q + outward * 0.02], [0.112, 0.112], col, FABRIC, n=5, side=along,
                    cols=[jit(hexc('#5B4330')), col])
    obox(mb, p + Z * (H + 0.15) - outward * 0.2, along * (L / 2 + 0.2), outward * 0.45, Z * 0.03, BOARD[0])


def brunnen():
    mb = MB()
    gbox(mb, -1.3, 1.3, -0.45, 0.45, -0.5, 0.75, lambda p: jit(pick(LOG), 0.05), cell=0.6)
    gbox(mb, -1.18, 1.18, -0.33, 0.33, 0.62, 0.7, WATER, METAL, cell=1.0)
    gbox(mb, -1.6, -1.35, -0.12, 0.12, -0.5, 1.45, LOG[2], cell=0.5)
    mb.tube([V(-1.4, 0, 1.25), V(-1.05, 0, 1.22), V(-0.95, 0, 1.12)], [0.035, 0.035, 0.035], IRON, METAL, n=6)
    obox(mb, V(-0.95, 0, 0.92), V(0.015, 0, 0), V(0, 0.015, 0), V(0, 0, 0.2), hexc('#9FB7BC'), METAL)
    flowers(mb, V(1.35, -0.4, 0), V(1.35, 0.4, 0), 0.6, V(1, 0, 0))
    gbox(mb, -2.0, 2.0, -1.0, 1.0, -0.05, 0.05, STONE[2], cell=1.0, skip=('-z',))
    return mb.build('DorfBrunnen')


def holz():
    mb = MB()
    woodpile(mb, V(0, 0, 0), V(1, 0, 0), V(0, -1, 0), 3.2, 1.7)
    for x in (-1.65, 1.65):
        gbox(mb, x - 0.06, x + 0.06, -0.2, 0.2, -0.3, 1.9, LOG[1], cell=1.0)
    return mb.build('DorfHolz')


def maibaum():
    mb = MB()
    H = 24.0
    path = [V(0, 0, -1.0 + H * k / 12) for k in range(13)]
    radii = [0.2 - 0.13 * k / 12 for k in range(13)]
    mb.tube(path, radii, hexc('#E3D2B0'), FABRIC, n=10, cols=[hexc('#E3D2B0') if k % 2 else hexc('#D9C49C') for k in range(13)])
    for z in (H * 0.82, H * 0.88):   # Kränze
        r = 0.2 - 0.13 * (z + 1) / H + 0.12
        pts = [V(math.cos(2 * math.pi * k / 12) * r, math.sin(2 * math.pi * k / 12) * r, z) for k in range(13)]
        mb.tube(pts, [0.12] * 13, LEAF, FABRIC, n=6, cap0=False, cap1=False)
        for k in range(4):
            a = 2 * math.pi * k / 4
            mb.tube([V(math.cos(a) * r, math.sin(a) * r, z), V(math.cos(a) * r * 1.4, math.sin(a) * r * 1.4, z - 1.4)], [0.025, 0.02], FERN if k % 2 else PAPER, FABRIC, n=4)
    tz = H - 1.0
    prof = [(0, 0.05), (0.2, 0.75), (0.8, 0.5), (1.0, 0.6), (1.6, 0.35), (1.8, 0.42), (2.6, 0.02)]
    mb.tube([V(0, 0, tz + z) for z, _ in prof], [r_ for _, r_ in prof], hexc('#2E4A2A'), FABRIC, n=9)
    for k in range(6):   # Zunfttafeln
        z = 5.0 + k * 2.4
        s = 1 if k % 2 else -1
        obox(mb, V(s * 0.75, 0, z), V(0.5, 0, 0), V(0, 0.03, 0), V(0, 0, 0.32), jit(pick([PAPER, hexc('#C9B27A'), FERN])))
        obox(mb, V(s * 0.3, 0, z + 0.36), V(0.3, 0, 0), V(0, 0.02, 0), V(0, 0, 0.02), IRON, METAL)
    return mb.build('DorfMaibaum')


def bank():
    mb = MB()
    bench(mb, V(0, 0, 0), 0.0)
    return mb.build('DorfBank')


def kreuz():
    mb = MB()
    gbox(mb, -0.09, 0.09, -0.09, 0.09, -0.4, 3.0, LOG[0], cell=0.6)
    gbox(mb, -0.75, 0.75, -0.08, 0.08, 2.1, 2.26, LOG[0], cell=0.6)
    for s in (-1, 1):
        obox(mb, V(s * 0.42, -0.05, 3.05), V(math.cos(math.radians(35)) * 0.5 * s, 0, -math.sin(math.radians(35)) * 0.5), V(0, 0.28, 0), V(0.02 * s, 0, 0.03), BOARD[0])
    gbox(mb, -0.05, 0.05, -0.16, -0.1, 1.4, 2.15, hexc('#D8C9A8'), cell=0.5)   # Korpus vereinfacht
    gbox(mb, -0.6, 0.6, -0.16, -0.1, 2.0, 2.08, hexc('#D8C9A8'), cell=0.5)
    flowers(mb, V(-0.3, -0.2, 0), V(0.3, -0.2, 0), 0.0, V(0, -1, 0))
    return mb.build('DorfKreuz')


def zaun():
    """Staketenzaun, 3 m lang entlang X."""
    mb = MB()
    for x in (-1.5, 1.5):
        gbox(mb, x - 0.06, x + 0.06, -0.06, 0.06, -0.3, 1.15, LOG[1], cell=1.0)
    for z in (0.3, 0.85):
        gbox(mb, -1.5, 1.5, 0.06, 0.12, z, z + 0.08, OLDWOOD[0], cell=1.5)
    n = 15
    for k in range(n):
        x = -1.4 + 2.8 * k / (n - 1)
        h = 1.0 + (RND.random() - 0.5) * 0.06
        gbox(mb, x - 0.035, x + 0.035, 0.12, 0.15, 0.05, h, jit(pick(OLDWOOD), 0.06), cell=1.2)
        poly(mb, [V(x - 0.035, 0.15, h), V(x + 0.035, 0.15, h), V(x, 0.15, h + 0.09)], jit(OLDWOOD[0]))
    return mb.build('DorfZaun')


def main():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    obs = [hof(), haus('DorfHausA', 0), haus('DorfHausB', 1), gasthof(), church(), kapelle(), stadel(), brunnen(), holz(),
           maibaum(), bank(), kreuz(), zaun()]
    # Für die Verdeckung nebeneinander aufstellen, Boden darunter
    x = 0.0
    for ob in obs:
        ob.location = (x, 0, 0)
        x += 34
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x / 2, 0, 0))
    gp = bpy.context.active_object
    gp.scale = (x + 60, 80, 1)
    if os.environ.get('NOAO') != '1':
        bake_ao(obs, distance=1.6, samples=48)
    bpy.data.objects.remove(gp)
    for ob in obs:
        print(ob.name, count_tris([ob]), 'Dreiecke', len(ob.data.vertices), 'Punkte')
    print('gesamt', count_tris(obs))
    if PREVIEW:
        shots = {'hof': (0, 24, 4), 'hausA': (1, 17, 3.5), 'hausB': (2, 17, 4), 'gasthof': (3, 24, 4.5), 'kirche': (4, 58, 13),
                 'kapelle': (5, 11, 2.5), 'stadel': (6, 12, 2.5), 'brunnen': (7, 5, 0.6), 'holz': (8, 5, 1), 'maibaum': (9, 30, 12),
                 'kreuz': (11, 5, 1.5), 'zaun': (12, 5, 0.6)}
        for nm, (i, d, h) in shots.items():
            cx = 34 * i
            render_preview(PREVIEW + '-' + nm + '.png', (cx - d * 0.55, -d * 0.85, h + d * 0.28), None, target=(cx, 0, h), lens=38)
    for ob in obs:
        ob.location = (0, 0, 0)
        if '_rm' in ob.data.attributes:   # Materialwert braucht das Spiel hier nicht
            ob.data.attributes.remove(ob.data.attributes['_rm'])
    export_glb(os.path.abspath(OUT))
    print('geschrieben', OUT)


main()
