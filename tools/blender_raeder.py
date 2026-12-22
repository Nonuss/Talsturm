# Räder für den Shop (v28, Teile neu in v29): vier Rahmenformen aus Code, Teile wie in blender_bike.py, damit rider.js sie
# austauschen kann. Gleich bleiben Achsen, Tretlager, Steuerrohr und Griffe (Haltung des Fahrers). Reifen, Laufräder, Kurbel und
# Lenker kommen aus blender_radteile.py: Lenker je Form, Reifen grob (Enduro, Downhill) und fein (Trail, Dirt), der Rest gleich.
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
    'enduro': dict(st=75, seat=0.60, tt=0.40, dt=1.0, arch=0.012, sag=-0.025, kink=0, fm=(0.63, 0.228), sm=(0.388, 0.3), coil=1, stem=GOLD, leg=1.0, chain=1.0),
    'trail': dict(st=76, seat=0.69, tt=0.42, dt=0.86, arch=0.02, sag=-0.012, kink=0, fm=(0.655, 0.405), sm=(0.42, 0.352), coil=0, stem=BLACK, leg=0.9, chain=0.86),
    'downhill': dict(st=72, seat=0.47, tt=0.36, dt=1.2, arch=-0.01, sag=0.0, kink=0.05, fm=(0.665, 0.215), sm=(0.395, 0.29), coil=1.25, stem=GOLD, leg=1.16, chain=1.18),
    'dirt': dict(st=73, seat=0.36, tt=0.27, dt=0.9, arch=0.0, sag=-0.01, kink=0, fm=(0.64, 0.262), sm=(0.42, 0.245), coil=0, stem=BLACK, leg=0.95, chain=0.92),
}


def frame(F, P):
    m = MB()
    k = F['dt']
    ST, SAD = P['ST'], P['SADDLE']
    m.tube([HB + D * 0.012, HB - D * 0.05, HT - D * 0.012], [0.034 * k, 0.031 * k, 0.029 * k], PAINTC, PAINT, n=20)
    # Unterrohr: Bogen oder Knick (Downhill), Akzentstreifen vorn und hinten
    d0, d1 = BB + V(0, 0.035, 0.028), HB - D * 0.025 + V(0, -0.01, 0)
    ts = (0, 0.12, 0.2, 0.35, 0.45, 0.6, 0.75, 0.88, 1.0)
    off = lambda t: F['sag'] * math.sin(math.pi * t) - F['kink'] * max(0, 1 - abs(t - 0.6) / 0.45) ** 0.8
    path = [d0.lerp(d1, t) + V(0, 0, off(t)) for t in ts]
    rad = [(0.033 * k * (1 + 0.05 * math.sin(math.pi * t)), 0.033 * k * (1 + 0.08 * t)) for t in ts]
    m.tube(path, rad, PAINTC, PAINT, n=24, cols=[FERN, PAINTC, PAINTC, PAINTC, PAINTC, PAINTC, PAINTC, FERN, PAINTC])
    P['DT'] = (path, rad)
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
        m.tube([near + V(sx * 0.017, 0, 0), FM + V(sx * 0.017, 0, 0)], [(0.0045, 0.022), (0.0045, 0.015)], PAINTC, PAINT, n=10, side=V(1, 0, 0))
    m.tube([PV + V(-0.045, 0, 0), PV + V(0.045, 0, 0)], [0.012, 0.012], ALU, METAL, n=12, side=V(0, 0, 1))
    m.tube([FM + V(-0.024, 0, 0), FM + V(0.024, 0, 0)], [0.007, 0.007], ALU, METAL, n=10, side=V(0, 0, 1))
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
        m.tube([RA + V(sx * 0.066, 0.01, 0.015), RA.lerp(SM, 0.5) + V(sx * 0.055, 0, 0.012), RA.lerp(SM, 0.82) + V(sx * 0.044, 0, 0.012), SM + V(sx * 0.03, -0.01, 0)],
               [(0.01 * k, 0.013 * k), (0.011 * k, 0.014 * k), (0.011 * k, 0.015 * k), (0.012, 0.017)], PAINTC, PAINT, n=14, side=V(1, 0, 0))
        # Wippe: vom Drehpunkt zum Dämpferauge
        m.tube([PV + V(sx * 0.036, -0.01, 0.01), PV.lerp(SM, 0.5) + V(sx * 0.036, -0.012, 0), SM + V(sx * 0.028, 0, 0)], [(0.006, 0.02 * k), (0.006, 0.015 * k), (0.006, 0.017)], DARK, METAL, n=12, side=V(1, 0, 0))
        m.box(RA + V(sx * 0.07, 0.008, 0), V(0.004, 0, 0), V(0, 0.028, 0), V(0, 0, 0.028), DARK, METAL)
    m.tube([SM + V(-0.034, 0, 0), SM + V(0.034, 0, 0)], [0.008, 0.008], ALU, METAL, n=12, side=V(0, 0, 1))
    b = RA.lerp(SM, 0.66)
    m.tube([b + V(-0.05, 0, 0.012), b + V(0.05, 0, 0.012)], [0.01 * k, 0.01 * k], PAINTC, PAINT, n=12, side=V(0, 0, 1))
    m.tube([RA + V(-0.075, 0, 0), RA + V(0.075, 0, 0)], [0.008, 0.008], ALU, METAL, n=10, side=V(0, 0, 1))
    m.box(RA + V(-0.054, 0.035, 0.078), V(0.013, 0, 0), V(0, 0.026, 0.008), V(0, -0.005, 0.016), BLACK, PAINT)
    teile.leitung(m, [RA + V(-0.054, 0.058, 0.085), RA + V(-0.06, 0.11, 0.1), RA.lerp(SM, 0.6) + V(-0.066, 0, 0.0)])
    teile.antrieb(m)
    return m.build('Swingarm')


def shock(F, P):
    FM, SM = P['FM'], P['SM']
    L, d, c = (SM - FM).length, (SM - FM).normalized(), F['coil']
    b, s = MB(), MB()
    b.tube([FM, FM + d * 0.02], [0.012, 0.012], ALU, METAL, n=12)
    if c:
        b.tube([FM + d * 0.02, FM + d * L * 0.62], [0.02 * c, 0.02 * c], BLACK, PAINT, n=16)
        q = 0.03 * c
        b.tube([FM + d * 0.03 + V(0, 0, q), FM + d * L * 0.52 + V(0, 0, q)], [0.014 * c, 0.014 * c], GOLD, METAL, n=14)
    else:   # Luftdämpfer: dicke Dose mit Ausgleich
        b.tube([FM + d * 0.02, FM + d * 0.03, FM + d * L * 0.5, FM + d * L * 0.56], [0.018, 0.025, 0.025, 0.02], BLACK, PAINT, n=20)
        b.tube([FM + d * L * 0.2, FM + d * L * 0.24], [0.0256, 0.0256], FERN, PAINT, n=20)
    body = b.build('ShockBody')
    s.tube([SM, SM - d * 0.02], [0.012, 0.012], ALU, METAL, n=12)
    s.tube([SM - d * 0.02, SM - d * L * 0.6], [0.009, 0.009], STEEL, METAL, n=12)
    if c:
        u = V(1, 0, 0)
        w = d.cross(u).normalized()
        pts = []
        for i in range(0, 7 * 14 + 1):
            a = i / 14 * 2 * math.pi
            pts.append(SM - d * (0.025 + (L * 0.52 - 0.025) * i / (7 * 14)) + u * math.cos(a) * 0.028 * c + w * math.sin(a) * 0.028 * c)
        s.tube(pts, [0.0045 * c] * len(pts), FERN, PAINT, n=6)
    return body, s.build('ShockShaft')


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


if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    for form, F in FORMEN.items():
        ang = math.radians(F['st'])
        ST = V(0, -math.cos(ang), math.sin(ang))
        P = dict(form=form, ST=ST, SADDLE=BB + ST * F['seat'], FM=V(0, *F['fm']), SM=V(0, *F['sm']))
        obs = [frame(F, P), swingarm(F, P), *shock(F, P), *fork(F, P), decal(P), teile.cockpit(form)[0]]
        for o in obs:
            o.name = o.name.split('.')[0] + '_' + form
            o.data.name = o.name
        empty('P_ShockF_' + form, P['FM'])
        empty('P_ShockS_' + form, P['SM'])
        print('RAD', form, count_tris(obs), 'Dreiecke, Dämpfer', round((P['SM'] - P['FM']).length, 3))
        # Dämpfer bei vollem Federweg (Achse 0,18 m höher): darf nicht durchschlagen
        r, sm = RA - PV, P['SM'] - PV
        a0 = math.atan2(r.z, r.y)
        a1 = math.pi - math.asin((0.18 - PV.z) / r.length)
        w = (a1 - a0) % (2 * math.pi)
        w = w if w < math.pi else w - 2 * math.pi
        s2 = V(0, sm.y * math.cos(w) - sm.z * math.sin(w), sm.y * math.sin(w) + sm.z * math.cos(w)) + PV
        print('   eingefedert', round((s2 - P['FM']).length, 3))
    teil = [teile.tire('TireF_grob', FA), teile.tire('TireF_fein', FA, True), teile.wheel('WheelF', FA, 0.1015), teile.wheel('WheelR', RA, 0.09, cassette=True), teile.crank()]
    print('TEILE', [(o.name, count_tris([o])) for o in teil])
    export_glb(A[0])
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
