# Räder für den Shop (v28): vier Rahmenformen aus Code, Teile wie in blender_bike.py, damit rider.js sie austauschen kann.
# Gleich bleiben Achsen, Tretlager, Steuerrohr und Griffe (Haltung des Fahrers); Räder, Lenker und Kurbel kommen aus rider.glb.
# enduro: Dämpfer am Unterrohr mit Stahlfeder. trail: schlank, Luftdämpfer unter dem Oberrohr. downhill: dicke Rohre mit
# Knick, Doppelbrückengabel, großer Stahlfederdämpfer, tiefer Sattel, Schutzblech. dirt: tiefes Oberrohr, Sattel ganz unten.
# Farben im Netz: Lehm = Rahmenfarbe, Farn = Akzent (rider.js färbt um). Namen: <Teil>_<Form>, Punkte P_<Punkt>_<Form>.
# Aufruf: Blender -b --factory-startup -P tools/blender_raeder.py -- public/models/raeder.glb [vorschau-praefix]
import math
import os
import sys
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blender_kit import MB, V, empty, export_glb, count_tris, render_preview, FABRIC, RUBBER, PLASTIC, PAINT, METAL  # noqa: E402
import blender_bike as bb  # noqa: E402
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
    g = HB.lerp(HT, 0.5)
    # Sattel
    prof = [(-0.115, 0.05, 0.02), (-0.1, 0.07, 0.022), (-0.06, 0.068, 0.022), (-0.01, 0.045, 0.02), (0.05, 0.022, 0.018), (0.12, 0.016, 0.015), (0.14, 0.008, 0.01)]
    m.tube([SAD + V(0, y, 0.04 + 0.004 * math.cos(y * 20)) for y, _, _ in prof], [(w, h) for _, w, h in prof], BLACK, FABRIC, n=14, side=V(1, 0, 0))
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
    # Bremsleitung vom Steuerrohr am Oberrohr entlang
    m.tube([HT + V(0.03, 0.03, 0.0), g + V(0.034 * k, -0.02, 0.01), t0.lerp(t1, 0.6) + V(0.024 * k, 0, -0.012), t0 + V(0.02, 0, -0.02), PV + V(0.036, -0.02, 0.05)], [0.0026] * 5, BLACK, RUBBER, n=6)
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
    m.box(RA + V(-0.06, -0.02, 0.075), V(0.012, 0, 0), V(0, 0.035, 0), V(0, 0, 0.018), BLACK, PAINT, smooth=False)
    cr = BB + V(0.05, 0, 0)
    m.tube([cr + V(0, 0, 0.066), RA + V(0.045, 0.0, 0.05)], [0.004, 0.004], DARK, METAL, n=6, cap0=False, cap1=False)
    m.tube([cr + V(0, 0, -0.066), RA + V(0.045, 0.03, -0.09), RA + V(0.045, -0.01, -0.03)], [0.004] * 3, DARK, METAL, n=6, cap0=False, cap1=False)
    m.box(RA + V(0.06, 0.02, -0.06), V(0.008, 0, 0), V(0, 0.02, 0), V(0, 0, 0.04), BLACK, PLASTIC)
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


def fork(F, P):
    k, double = F['leg'], P['form'] == 'downhill'
    up = MB()
    top = 0.17 if double else 0
    for sx in (-1, 1):
        x = V(sx * 0.058, 0, 0)
        up.tube([CROWN + x - D * top, CROWN + x + D * 0.3], [0.018 * k, 0.018 * k], F['stem'], METAL, n=18, cap1=False)
    up.box(CROWN + V(0, 0.005, 0), V(0.084, 0, 0), NF * 0.022 * k, D * -0.02, BLACK, PAINT, smooth=False)
    if double:   # zweite Brücke über dem Steuerrohr
        c2 = HT - D * 0.02
        up.box(c2 + V(0, 0.005, 0), V(0.084, 0, 0), NF * 0.022, D * -0.013, BLACK, PAINT, smooth=False)
    up.tube([CROWN, HT - D * 0.04], [0.019, 0.019], BLACK, METAL, n=12)
    lo = MB()
    for sx in (-1, 1):
        b = FA + V(sx * 0.058, 0, 0)
        lo.tube([b + D * 0.03, b - D * 0.06, b - D * 0.33], [0.025 * k, 0.023 * k, 0.0225 * k], BLACK, PAINT, n=18, cap0=True)
        lo.tube([b - D * 0.2, b - D * 0.26], [0.0232 * k, 0.0232 * k], FERN, PAINT, n=18, cap0=False, cap1=False)
        lo.tube([b - D * 0.33, b - D * 0.336], [0.021 * k, 0.021 * k], DARK, RUBBER, n=16)
    lo.tube([FA + V(-0.058, 0, 0) - D * 0.25 + NF * 0.02, FA - D * 0.29 + NF * 0.045, FA + V(0.058, 0, 0) - D * 0.25 + NF * 0.02], [0.016, 0.017, 0.016], BLACK, PAINT, n=12, side=V(0, 0, 1))
    lo.tube([FA + V(-0.07, 0, 0), FA + V(0.07, 0, 0)], [0.009, 0.009], ALU, METAL, n=10, side=V(0, 0, 1))
    lo.box(FA + V(-0.062, -0.05, 0.065), V(0.012, 0, 0), D * -0.035, NF * 0.018, BLACK, PAINT)
    if double or P['form'] == 'enduro':   # kurzes Schutzblech
        R = 0.4
        rows = []
        for i in range(9):
            a = math.radians(62 + i * 11)
            c = FA + V(0, math.cos(a) * R, math.sin(a) * R)
            w = 0.045 * (1 - 0.25 * abs(i - 4) / 4)
            rows.append([lo.v(c + V(x * w, 0, -0.012 * x * x), PLASTIC) for x in (-1, -0.5, 0, 0.5, 1)])
        for a, b in zip(rows, rows[1:]):
            for j in range(4):
                lo.f([a[j], b[j], b[j + 1], a[j + 1]], BLACK)
                lo.f([a[j + 1], b[j + 1], b[j], a[j]], BLACK)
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
        obs = [frame(F, P), swingarm(F, P), *shock(F, P), *fork(F, P), decal(P)]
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
    export_glb(A[0])
    if len(A) > 1:
        rest = [bb.wheel('WheelF', FA, 0.1015), bb.wheel('WheelR', RA, 0.09, cassette=True), bb.tire('TireF', FA), bb.tire('TireR', RA), bb.crank(), bb.cockpit()[0]]
        for form in FORMEN:
            for o in bpy.data.objects:
                if o.type == 'MESH' and '_' in o.name:
                    o.hide_render = not o.name.endswith('_' + form)
            render_preview(f'{A[1]}{form}.png', (3.3, 0.62, 0.5), None, target=(0, 0.62, 0.3), res=(960, 700), lens=62)
