# Räder für den Shop (v28, Teile neu in v29): vier Rahmenformen aus Code, Teile wie in blender_bike.py, damit rider.js sie
# austauschen kann. Gleich bleiben Achsen, Tretlager, Steuerrohr und Griffe (Haltung des Fahrers). Reifen, Laufräder, Kurbel und
# Lenker kommen aus blender_radteile.py: Lenker je Form, Reifen grob (Enduro, Downhill) und fein (Trail, Dirt), der Rest gleich.
# Dämpfer (neu v34): bei allen Rädern dieselbe Bauart, Auge, Lasche, Bolzen, Körper, Kolbenstange. Stahlfeder (Enduro, Downhill)
# zwischen zwei Tellern und als eigenes Netz ShockCoil, das rider.js staucht; Luftdämpfer (Trail, Dirt) schieben sich ineinander.
# enduro: Dämpfer am Unterrohr mit Stahlfeder. trail: schlank, Luftdämpfer unter dem Oberrohr. downhill: dicke Rohre mit
# Knick, Doppelbrückengabel, großer Stahlfederdämpfer, tiefer Sattel. dirt: tiefes Oberrohr, Sattel ganz unten.
# Farben im Netz: Lehm = Rahmenfarbe, Farn = Akzent (rider.js färbt um). Namen: <Teil>_<Form>, Punkte P_<Punkt>_<Form>.
# Aufruf: Blender -b --factory-startup -P tools/blender_raeder.py -- public/models/raeder.glb [vorschau-praefix]
import math
import os
import sys
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blender_kit import MB, V, empty, export_glb, count_tris, render_preview, FABRIC, RUBBER, PLASTIC, PAINT, METAL  # noqa: E402
import blender_bike as bb  # noqa: E402
import blender_radteile as teile  # noqa: E402
from blender_bike import (D, NF, RA, FA, BB, CROWN, HB, HT, PV, PAINTC, DARK, BLACK, FERN, GOLD, ALU, STEEL)  # noqa: E402

FORMEN = {
    'enduro': dict(st=75, seat=0.60, tt=0.40, dt=1.0, arch=0.012, sag=-0.025, kink=0, fm=(0.63, 0.232), sm=(0.388, 0.3), coil=1, hub=0.192, stem=GOLD, leg=1.0, chain=1.0),
    'trail': dict(st=76, seat=0.69, tt=0.42, dt=0.86, arch=0.02, sag=-0.012, kink=0, fm=(0.64, 0.476), sm=(0.42, 0.345), coil=0, hub=0.152, stem=BLACK, leg=0.9, chain=0.86),
    'downhill': dict(st=72, seat=0.47, tt=0.36, dt=1.2, arch=-0.01, sag=0.0, kink=0.05, fm=(0.655, 0.225), sm=(0.4, 0.262), coil=1.12, hub=0.2, stem=GOLD, leg=1.16, chain=1.18),
    'dirt': dict(st=73, seat=0.36, tt=0.27, dt=0.9, arch=0.0, sag=-0.01, kink=0, fm=(0.63, 0.234), sm=(0.42, 0.212), coil=0, hub=0.152, stem=BLACK, leg=0.95, chain=0.92),
}


def lasche(m, a, b, x, ra, rb, col, rm, dick=0.0045):
    """Zwei Platten beidseits von a nach b, am Bolzen b rund auslaufend"""
    t = (b - a).normalized()
    for sx in (-1, 1):
        q = V(sx * x, 0, 0)
        m.tube([a + q, a.lerp(b, 0.5) + q, b + q, b + t * rb * 0.5 + q, b + t * rb * 0.85 + q, b + t * rb + q],
               [(dick, ra), (dick, (ra + rb) * 0.47), (dick, rb), (dick, rb * 0.87), (dick, rb * 0.53), (dick, rb * 0.15)], col, rm, n=16, side=V(1, 0, 0))


def bolzen(m, c, h, r):
    """Bolzen quer durch c mit Kopf auf beiden Seiten"""
    m.tube([c + V(-h, 0, 0), c + V(h, 0, 0)], [r, r], ALU, METAL, n=14, side=V(0, 0, 1))
    m.tube([c + V(-h - 0.0025, 0, 0), c + V(h + 0.0025, 0, 0)], [r * 0.55, r * 0.55], DARK, METAL, n=6, side=V(0, 0, 1))


def unterrohr(F):
    """Unterrohr: Bogen oder Knick (Downhill), Akzentstreifen vorn und hinten"""
    k = F['dt']
    d0, d1 = BB + V(0, 0.035, 0.028), HB - D * 0.025 + V(0, -0.01, 0)
    ts = (0, 0.12, 0.2, 0.35, 0.45, 0.6, 0.75, 0.88, 1.0)
    off = lambda t: F['sag'] * math.sin(math.pi * t) - F['kink'] * max(0, 1 - abs(t - 0.6) / 0.45) ** 0.8
    path = [d0.lerp(d1, t) + V(0, 0, off(t)) for t in ts]
    rad = [(0.033 * k * (1 + 0.05 * math.sin(math.pi * t)), 0.033 * k * (1 + 0.08 * t)) for t in ts]
    return d0, d1, off, path, rad


def frame(F, P):
    m = MB()
    k = F['dt']
    ST, SAD = P['ST'], P['SADDLE']
    m.tube([HB + D * 0.012, HB - D * 0.05, HT - D * 0.012], [0.034 * k, 0.031 * k, 0.029 * k], PAINTC, PAINT, n=20)
    d0, d1, off, path, rad = P['DTF']
    m.tube(path, rad, PAINTC, PAINT, n=24, cols=[FERN, PAINTC, PAINTC, PAINTC, PAINTC, PAINTC, PAINTC, FERN, PAINTC])
    # Oberrohr, Sitzrohr, Strebe zwischen beiden
    t0, t1 = BB + ST * F['tt'], HT - D * 0.03
    m.tube([t0.lerp(t1, t) + V(0, 0, F['arch'] * math.sin(math.pi * t)) for t in (0, 0.15, 0.35, 0.6, 0.85, 1.0)],
           [(r * k, q * k) for r, q in ((0.02, 0.018), (0.021, 0.019), (0.022, 0.02), (0.023, 0.022), (0.024, 0.024), (0.026, 0.027))], PAINTC, PAINT, n=18)
    top = F['tt'] + 0.05
    m.tube([BB, BB + ST * 0.2, BB + ST * top], [0.021 * k, 0.019 * k, 0.019], PAINTC, PAINT, n=16)
    m.tube([BB + ST * (top - 0.012), BB + ST * (top + 0.018)], [0.0225, 0.0225], FERN, METAL, n=16)
    m.tube([BB + ST * top, SAD + V(0, 0, 0.02)], [0.0158, 0.0158], BLACK, PAINT, n=12)
    m.tube([SAD - ST * 0.045, SAD - ST * 0.02], [0.019, 0.019], DARK, PLASTIC, n=12)
    # Sattel: breit hinten, schmale Nase, leichte Mulde, darunter Streben und Klemmkopf
    prof = [(-0.132, 0.03, 0.006, 0.052), (-0.122, 0.055, 0.011, 0.053), (-0.095, 0.07, 0.014, 0.051), (-0.06, 0.064, 0.0145, 0.047), (-0.02, 0.043, 0.014, 0.0445),
            (0.03, 0.026, 0.013, 0.0445), (0.08, 0.0205, 0.0125, 0.046), (0.118, 0.017, 0.0115, 0.0445), (0.134, 0.0095, 0.007, 0.041)]
    m.tube([SAD + V(0, y, z) for y, _, _, z in prof], [(w, q) for _, w, q, _ in prof], BLACK, FABRIC, n=18, side=V(1, 0, 0))
    for sx in (-1, 1):
        m.tube([SAD + V(sx * 0.03, -0.095, 0.042), SAD + V(sx * 0.022, -0.055, 0.022), SAD + V(sx * 0.022, 0.035, 0.022), SAD + V(sx * 0.008, 0.1, 0.038)], [0.0035] * 4, STEEL, METAL, n=8)
    m.tube([SAD + V(-0.028, -0.008, 0.021), SAD + V(0.028, -0.008, 0.021)], [0.0105, 0.0105], DARK, METAL, n=12, side=V(0, 0, 1))
    m.tube([BB + V(-0.037, 0, 0), BB + V(0.037, 0, 0)], [0.026 * k, 0.026 * k], DARK, METAL, n=16, side=V(0, 0, 1))
    # Laschen am Drehpunkt und am Dämpferauge, Bolzen
    FM = P['FM']
    near = min(((d0.lerp(d1, t) + V(0, 0, off(t))) for t in [i / 40 for i in range(41)]), key=lambda q: (q - FM).length)
    if F['fm'][1] > 0.35:
        near = min((t0.lerp(t1, t) for t in [i / 40 for i in range(41)]), key=lambda q: (q - FM).length)
    for sx in (-1, 1):
        m.box(PV + V(sx * 0.03, -0.01, -0.01), V(0.006, 0, 0), V(0, 0.03, 0), V(0, 0, 0.034), PAINTC, PAINT)
    m.tube([PV + V(-0.045, 0, 0), PV + V(0.045, 0, 0)], [0.012, 0.012], ALU, METAL, n=12, side=V(0, 0, 1))
    lasche(m, near, FM, 0.0225, 0.03, 0.0155, PAINTC, PAINT)
    bolzen(m, FM, 0.0285, 0.0085)
    # Unterrohrschutz aus Gummi
    m.tube([path[1] + V(0, 0.0, -0.012), path[2] + V(0, 0, -0.012), path[3] + V(0, 0, -0.012)], [(0.022 * k, 0.026 * k)] * 3, DARK, RUBBER, n=12)
    # Leitung vom Steuerrohr unter dem Oberrohr entlang
    u = lambda t: t0.lerp(t1, t) + V(0.022 * k, 0, F['arch'] * math.sin(math.pi * t) - 0.013 * k)
    teile.leitung(m, [HT + V(0.031 * k, 0.036, -0.045), HT + V(0.033 * k, 0.0, -0.05), u(0.88), u(0.6), u(0.3), u(0.06), PV + V(0.036, -0.02, 0.05)], 0.0024)
    return m.build('Frame')


def swingarm(F, P):
    m = MB()
    k, SM = F['chain'], P['SM']
    for sx in (-1, 1):
        m.tube([PV + V(sx * 0.04, 0, -0.01), PV.lerp(RA, 0.35) + V(sx * 0.055, 0, -0.03), PV.lerp(RA, 0.75) + V(sx * 0.066, 0, -0.012), RA + V(sx * 0.068, 0.02, 0)],
               [(0.012 * k, 0.02 * k), (0.013 * k, 0.022 * k), (0.012 * k, 0.018 * k), (0.01, 0.016)], PAINTC, PAINT, n=14, side=V(1, 0, 0))
        m.tube([RA + V(sx * 0.066, 0.01, 0.015), RA.lerp(SM, 0.5) + V(sx * 0.055, 0, 0.012), RA.lerp(SM, 0.82) + V(sx * 0.047, 0, 0.01), SM + V(sx * 0.0435, -0.004, 0.001), SM + V(sx * 0.0435, 0.009, 0.006)],
               [(0.01 * k, 0.013 * k), (0.011 * k, 0.014 * k), (0.009 * k, 0.015 * k), (0.0065, 0.0165), (0.005, 0.011)], PAINTC, PAINT, n=14, side=V(1, 0, 0))
        m.box(RA + V(sx * 0.07, 0.008, 0), V(0.004, 0, 0), V(0, 0.028, 0), V(0, 0, 0.028), DARK, METAL)
    # Wippe vom Drehpunkt zum Dämpferauge, Hülsen und Bolzen
    lasche(m, PV, SM, 0.0325, 0.021 * k, 0.0165, DARK, METAL, 0.0045)
    for sx in (-1, 1):
        m.tube([SM + V(sx * 0.0175, 0, 0), SM + V(sx * 0.029, 0, 0)], [0.0115, 0.0115], ALU, METAL, n=14, side=V(0, 0, 1))
    bolzen(m, SM, 0.0515, 0.0085)
    b = RA.lerp(SM, 0.66)
    m.tube([b + V(-0.05, 0, 0.012), b + V(0.05, 0, 0.012)], [0.01 * k, 0.01 * k], PAINTC, PAINT, n=12, side=V(0, 0, 1))
    m.tube([RA + V(-0.075, 0, 0), RA + V(0.075, 0, 0)], [0.008, 0.008], ALU, METAL, n=10, side=V(0, 0, 1))
    m.box(RA + V(-0.054, 0.035, 0.078), V(0.013, 0, 0), V(0, 0.026, 0.008), V(0, -0.005, 0.016), BLACK, PAINT)
    teile.leitung(m, [RA + V(-0.054, 0.058, 0.085), RA + V(-0.06, 0.11, 0.1), RA.lerp(SM, 0.6) + V(-0.066, 0, 0.0)])
    teile.antrieb(m)
    return m.build('Swingarm')


def gedreht(p, w):
    """Punkt p um den Drehpunkt des Hinterbaus um den Winkel w"""
    q = p - PV
    return V(q.x, q.y * math.cos(w) - q.z * math.sin(w), q.y * math.sin(w) + q.z * math.cos(w)) + PV


def schwinge(hub):
    """Winkel des Hinterbaus, wenn die Achse um hub steigt (wie rider.js)"""
    r = RA - PV
    w = math.pi - math.asin((hub - PV.z) / r.length) - math.atan2(r.z, r.y)
    return (w + math.pi) % (2 * math.pi) - math.pi


def shock(F, P):
    """Dämpfer am Auge FM (Rahmen) und SM (Wippe). Längen aus dem vollen Federweg, damit nichts durchschlägt."""
    FM, SM = P['FM'], P['SM']
    L, d, c = (SM - FM).length, (SM - FM).normalized(), F['coil']
    Lmin = (gedreht(SM, schwinge(F['hub'])) - FM).length
    Lb, ls = Lmin - 0.034, Lmin - 0.02      # Ende des Körpers, Länge der Kolbenstange
    assert L - ls < Lb - 0.008, ('Kolbenstange zu kurz', P['form'], L, Lmin)
    up = V(1, 0, 0).cross(d).normalized()
    up = up if up.z > 0 else -up
    a, z = (lambda t: FM + d * t), (lambda t: SM - d * t)
    b, s, X = MB(), MB(), V(0, 0, 1)
    for m, p in ((b, FM), (s, SM)):         # Augen mit Buchse
        m.tube([p + V(-0.0165, 0, 0), p + V(0.0165, 0, 0)], [0.0135, 0.0135], BLACK, METAL, n=18, side=X)
        m.tube([p + V(-0.0178, 0, 0), p + V(0.0178, 0, 0)], [0.0105, 0.0105], ALU, METAL, n=14, side=X)
    if c:
        tu, tl, R = 0.046, 0.0215, 0.0275 * c
        b.tube([a(0.008), a(0.016), a(0.036), a(0.04)], [0.0125, 0.0185 * c, 0.0195 * c, 0.0185 * c], BLACK, PAINT, n=20)
        b.tube([a(0.038), a(Lb - 0.008)], [0.018 * c, 0.018 * c], DARK, METAL, n=20)
        b.tube([a(Lb - 0.009), a(Lb - 0.007), a(Lb - 0.001), a(Lb)], [0.0182 * c, 0.0195 * c, 0.0195 * c, 0.017 * c], ALU, METAL, n=20)
        b.tube([a(tu - 0.007), a(tu - 0.006), a(tu - 0.001), a(tu)], [R + 0.003, R + 0.005, R + 0.005, R + 0.004], ALU, METAL, n=24)   # Teller zum Vorspannen
        # Ausgleichsbehälter, mit einem Steg fest am Kopf
        q = R + 0.005 + 0.0155 * c + 0.003
        b.tube([a(0.025), a(0.025) + up * q], [(0.0125, 0.0105), (0.0125, 0.0105)], BLACK, PAINT, n=16, side=V(1, 0, 0))
        le = min(0.1, Lmin - 0.045)
        res = [(0.006, 0.011), (0.009, 0.0148), (0.016, 0.0155), (le - 0.022, 0.0155), (le - 0.021, 0.0159), (le - 0.013, 0.0159), (le - 0.012, 0.0155), (le - 0.003, 0.0145), (le, 0.011)]
        b.tube([a(t) + up * q for t, _ in res], [r * c for _, r in res], BLACK, PAINT, n=20, cols=[ALU, ALU, BLACK, BLACK, FERN, BLACK, ALU, ALU, ALU])
        s.tube([z(0.008), z(0.014), z(tl - 0.006)], [0.0115, 0.0135, 0.0145], ALU, METAL, n=18)
        s.tube([z(tl - 0.007), z(tl - 0.006), z(tl - 0.001), z(tl)], [R + 0.003, R + 0.0045, R + 0.0045, R + 0.0035], ALU, METAL, n=24)
        s.tube([z(tl - 0.001), z(tl + 0.009)], [0.0125, 0.0105], DARK, RUBBER, n=14)     # Anschlagpuffer
        s.tube([z(tl), z(ls)], [0.0075 * c, 0.0075 * c], F['stem'], METAL, n=16)
        # Feder liegend entlang +Z ab dem oberen Teller, Enden flach angelegt
        Lc, n, wd, m = L - tu - tl, 7, 0.0045 * c, MB()
        pts, N = [], n * 16
        for i in range(N + 1):
            t = i / 16
            h = wd + (Lc - 2 * wd) * min(1, max(0, (t - 0.7) / (n - 1.4))) + wd * 0.5 * (min(1, t / 0.7) - 1 + max(0, (t - n + 0.7) / 0.7))
            pts.append(V(math.cos(t * 2 * math.pi) * R, math.sin(t * 2 * math.pi) * R, h))
        m.tube(pts, [wd] * len(pts), FERN, PAINT, n=8)
        P['COIL'] = (a(tu), z(tl))
        assert Lmin - tu - tl > (n - 0.6) * 2 * wd * 0.8, ('Feder zu lang', P['form'])
        extra = [m.build('ShockCoil')]
    else:   # Luftdämpfer: dicke Hülse, Kolbenstange aus demselben Lack wie die Standrohre
        can = [(0.008, 0.0125), (0.015, 0.0185), (0.02, 0.0225), (0.026, 0.0245), (0.034, 0.0245), (0.035, 0.0249), (0.042, 0.0249), (0.043, 0.0245), (Lb - 0.012, 0.0245), (Lb - 0.011, 0.0225), (Lb - 0.001, 0.0225), (Lb, 0.0195)]
        b.tube([a(t) for t, _ in can], [r for _, r in can], BLACK, PAINT, n=24, cols=[BLACK] * 5 + [FERN] + [BLACK] * 3 + [ALU] * 3)
        b.tube([a(0.022) - up * 0.018, a(0.022) - up * 0.031], [0.0045, 0.0045], ALU, METAL, n=10)   # Ventil
        s.tube([z(0.008), z(0.013), z(0.02), z(0.022)], [0.0115, 0.0165, 0.0175, 0.0165], ALU, METAL, n=20)
        s.tube([z(0.021), z(ls)], [0.0145, 0.0145], F['stem'], METAL, n=20)
        s.tube([z(0.04), z(0.0425)], [0.0155, 0.0155], FERN, RUBBER, n=20)     # Gummiring für den Federweg
        extra = []
    return [b.build('ShockBody'), s.build('ShockShaft'), *extra]


def freiraum(F, P):
    """kleinster Abstand zwischen Dämpfer und Rohren über den ganzen Federweg; negativ heißt: steckt im Rohr"""
    rohr = [(p, max(r)) for p, r in zip(*P['DT'])]
    rohr = [(rohr[i][0].lerp(rohr[i + 1][0], k / 12), rohr[i + 1][1]) for i in range(len(rohr) - 1) for k in range(13)]
    t0, t1 = BB + P['ST'] * F['tt'], HT - D * 0.03
    rohr += [(t0.lerp(t1, k / 80) + V(0, 0, F['arch'] * math.sin(math.pi * k / 80)), 0.0215 * F['dt']) for k in range(81)]
    best = 9
    for i in range(11):
        S = gedreht(P['SM'], schwinge(F['hub'] * i / 10))
        d, L = (S - P['FM']).normalized(), (S - P['FM']).length
        for j in range(41):
            t = L * j / 40
            r = 0.0135 if t < 0.014 or t > L - 0.012 else (0.0245 if not F['coil'] else 0.0325 * F['coil'] if t > 0.038 else 0.0195 * F['coil'])
            q = P['FM'] + d * t
            best = min(best, min((q - p).length - r - w for p, w in rohr))
    return best


def bruecke(m, c, k, h=0.017):
    """Gabelbrücke: in der Mitte schmal und nach hinten gezogen, außen Augen um die Standrohre"""
    xs = (-0.079, -0.074, -0.058, -0.04, -0.018, 0.018, 0.04, 0.058, 0.074, 0.079)
    ry = (0.012, 0.02, 0.0265, 0.022, 0.027, 0.027, 0.022, 0.0265, 0.02, 0.012)
    m.tube([c + V(x, 0, 0) - NF * (0.004 * (1 - min(1, abs(x) / 0.05))) for x in xs], [(q * k ** 0.5, h) for q in ry], BLACK, PAINT, n=16, side=NF)


def fork(F, P):
    k, double = F['leg'], P['form'] == 'downhill'
    up = MB()
    top = 0.17 if double else 0
    for sx in (-1, 1):
        x = V(sx * 0.058, 0, 0)
        up.tube([CROWN + x - D * top, CROWN + x + D * 0.3], [0.018 * k, 0.018 * k], F['stem'], METAL, n=18, cap1=False)
    bruecke(up, CROWN, k)
    if double:   # zweite Brücke über dem Steuerrohr
        c2 = HT - D * 0.02
        bruecke(up, c2, k, 0.011)
    up.tube([CROWN, HT - D * 0.04], [0.019, 0.019], BLACK, METAL, n=12)
    lo = MB()
    for sx in (-1, 1):
        b = FA + V(sx * 0.058, 0, 0)
        lo.tube([b + D * 0.03, b - D * 0.06, b - D * 0.33], [0.025 * k, 0.023 * k, 0.0225 * k], BLACK, PAINT, n=18, cap0=True)
        lo.tube([b - D * 0.2, b - D * 0.26], [0.0232 * k, 0.0232 * k], FERN, PAINT, n=18, cap0=False, cap1=False)
        lo.tube([b - D * 0.33, b - D * 0.336], [0.021 * k, 0.021 * k], DARK, RUBBER, n=16)
    bog = teile.weich([FA + V(x, 0, 0) - D * a + NF * q for x, a, q in ((-0.058, 0.3, 0.012), (-0.054, 0.34, 0.021), (-0.034, 0.376, 0.028), (0, 0.386, 0.03), (0.034, 0.376, 0.028), (0.054, 0.34, 0.021), (0.058, 0.3, 0.012))], 3)
    lo.tube(bog, [(0.0175 * k ** 0.5, 0.0075)] * len(bog), BLACK, PAINT, n=14, side=NF)   # Steg über dem Reifen
    lo.tube([FA + V(-0.07, 0, 0), FA + V(0.07, 0, 0)], [0.009, 0.009], ALU, METAL, n=10, side=V(0, 0, 1))
    sat = FA - D * 0.075 - NF * 0.052
    lo.box(sat + V(-0.054, 0, 0), V(0.014, 0, 0), D * -0.03, NF * 0.0165, BLACK, PAINT)   # Bremssattel und Leitung
    lo.box(sat + V(-0.054, 0, 0) - NF * 0.0168, V(0.009, 0, 0), D * -0.02, NF * 0.001, FERN, PAINT)
    teile.leitung(lo, [sat + V(-0.054, 0, 0) - D * 0.028, FA - D * 0.17 - NF * 0.034 + V(-0.068, 0, 0), FA - D * 0.3 - NF * 0.028 + V(-0.062, 0, 0)])
    return up.build('ForkUpper'), lo.build('ForkLower')


def decal(P):
    """Schriftzug beidseits am Unterrohr: schmale Fläche knapp über dem Rohr mit UV."""
    path, rad = P['DT']
    vs, fs, uv = [], [], []
    n, h = 16, 6

    def at(t):
        x = t * (len(path) - 1)
        i = min(int(x), len(path) - 2)
        return path[i].lerp(path[i + 1], x - i), (path[i + 1] - path[i]).normalized(), rad[i][0] + (rad[i + 1][0] - rad[i][0]) * (x - i), rad[i][1] + (rad[i + 1][1] - rad[i][1]) * (x - i)
    for sx in (1, -1):
        base = len(vs)
        for i in range(n + 1):
            u = i / n
            c, t, rx, ry = at(0.27 + 0.55 * u)
            up = V(1, 0, 0).cross(t).normalized()
            up = up if up.z > 0 else -up
            for j in range(h + 1):
                a = math.radians(-42 + 84 * j / h)
                vs.append(c + V(sx * math.cos(a) * (rx + 0.0012), 0, 0) + up * math.sin(a) * (ry + 0.0012))
                uv.append((u if sx > 0 else 1 - u, j / h))
        for i in range(n):
            for j in range(h):
                q = [base + i * (h + 1) + j, base + (i + 1) * (h + 1) + j, base + (i + 1) * (h + 1) + j + 1, base + i * (h + 1) + j + 1]
                fs.append(q if sx > 0 else q[::-1])
    me = bpy.data.meshes.new('Decal')
    me.from_pydata(vs, [], fs)
    l = me.uv_layers.new(name='UVMap')
    for lp in me.loops:
        l.data[lp.index].uv = uv[lp.vertex_index]
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new('Decal', me)
    bpy.context.collection.objects.link(ob)
    return ob


def aufbau(form):
    """Punkte und Rohrverlauf einer Form; das vordere Auge des Dämpfers sucht sich freien Platz"""
    F = FORMEN[form]
    ang = math.radians(F['st'])
    ST = V(0, -math.cos(ang), math.sin(ang))
    P = dict(form=form, ST=ST, SADDLE=BB + ST * F['seat'], FM=V(0, *F['fm']), SM=V(0, *F['sm']))
    P['DTF'] = unterrohr(F)
    P['DT'] = P['DTF'][3:]
    for _ in range(40):   # Auge vom Rohr weg schieben, bis alles frei liegt
        if freiraum(F, P) > 0.004:
            break
        P['FM'] += V(0, -0.0007, 0.0007)
    return P


if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    FEDER, ENG = [], []
    for form, F in FORMEN.items():
        P = aufbau(form)
        obs = [frame(F, P), swingarm(F, P), *shock(F, P), *fork(F, P), decal(P), teile.cockpit(form)[0]]
        for o in obs:
            o.name = o.name.split('.')[0] + '_' + form
            o.data.name = o.name
        empty('P_ShockF_' + form, P['FM'])
        empty('P_ShockS_' + form, P['SM'])
        print('RAD', form, count_tris(obs), 'Dreiecke, Dämpfer', round((P['SM'] - P['FM']).length, 3))
        if 'COIL' in P:   # Enden der Feder in Ruhe, für rider.js
            empty('P_CoilA_' + form, P['COIL'][0])
            empty('P_CoilB_' + form, P['COIL'][1])
            FEDER.append((next(o for o in obs if o.name.startswith('ShockCoil')), *P['COIL']))
        fr = freiraum(F, P)
        print('   Freiraum', round(fr, 4))
        ENG.append(fr)
    assert min(ENG) > 0.001, 'Dämpfer steckt im Rohr'
    teil = [teile.tire('TireF_grob', FA), teile.tire('TireF_fein', FA, True), teile.wheel('WheelF', FA, 0.1015), teile.wheel('WheelR', RA, 0.09, cassette=True), teile.crank()]
    print('TEILE', [(o.name, count_tris([o])) for o in teil])
    export_glb(A[0])
    for o, q0, q1 in FEDER:   # nur für die Vorschau an ihren Platz
        o.location = q0
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = (q1 - q0).to_track_quat('Z', 'X')
    if len(A) > 1:
        fein = {'trail', 'dirt'}
        tr = {q: teile.tire('TireR_' + q, RA, q == 'fein') for q in ('grob', 'fein')}
        bb.pedal('PedalR', 1).location = BB + V(0, 0.17, 0)
        bb.pedal('PedalL', -1).location = BB + V(0, -0.17, 0)
        for form in FORMEN:
            for o in bpy.data.objects:
                if o.type == 'MESH' and '_' in o.name:
                    e = o.name.split('_')[1]
                    o.hide_render = (e == 'fein') != (form in fein) if e in ('grob', 'fein') else e != form
            render_preview(f'{A[1]}{form}.png', (3.3, 0.62, 0.5), None, target=(0, 0.62, 0.3), res=(960, 700), lens=62)
            render_preview(f'{A[1]}{form}_lenker.png', (0, 0.25, 1.35), None, target=(0, 1.05, 0.55), res=(960, 700), lens=24)
