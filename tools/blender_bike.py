# Enduro-Rad für Talsturm (Stufe 2), ganz aus Code. Rad-Koordinaten: Ursprung Hinterachse, +Y vorn, +Z oben, +X rechts.
# Radstand 1,25 m und Radius 0,37 m wie src/bike/physics.js (BIKE). Lenkwinkel 64 Grad, Hinterbau mit Drehpunkt und Dämpfer.
# Jedes bewegte Teil ist ein eigenes Netz, Drehpunkte stehen als Leer-Objekte P_* im GLB (rider.js liest sie).
import math
from mathutils import Vector
from blender_kit import MB, V, hexc, mixc, empty, FABRIC, RUBBER, PLASTIC, PAINT, METAL

WB, R = 1.25, 0.37
HA = math.radians(64)
D = V(0, math.cos(HA), -math.sin(HA))       # Lenkachse nach unten vorn
NF = V(0, math.sin(HA), math.cos(HA))       # senkrecht dazu nach vorn (Gabelversatz)
RA, FA = V(0, 0, 0), V(0, WB, 0)
BB = V(0, 0.44, -0.03)
ST = V(0, -math.cos(math.radians(75)), math.sin(math.radians(75)))   # Sitzrohr nach oben hinten
CROWN = FA - NF * 0.044 - D * 0.58
HB = CROWN - D * 0.015                     # Steuerrohr unten
HT = HB - D * 0.11                         # Steuerrohr oben
PV = BB + V(0, 0.035, 0.1)                 # Drehpunkt Hinterbau
FM = V(0, 0.63, 0.228)                      # Dämpfer am Rahmen (Unterrohr)
SM = V(0, 0.388, 0.3)                     # Dämpfer an der Wippe des Hinterbaus
SADDLE = BB + ST * 0.6

PAINTC = hexc('#B5653A')                   # Lehm, metallisch lackiert
DARK = hexc('#1C1F1E')
BLACK = hexc('#111312')
FERN = hexc('#C6D64A')
GOLD = hexc('#C9A35A')
ALU = hexc('#9EA3A6')
STEEL = hexc('#C8CCCE')
TIRE = hexc('#262422')
TIRE_SIDE = hexc('#3A2F26')


def frame():
    m = MB()
    # Steuerrohr (konisch)
    m.tube([HB + D * 0.012, HB - D * 0.05, HT - D * 0.012], [0.034, 0.032, 0.029], PAINTC, PAINT, n=20)
    # Unterrohr: groß, oval, leicht gebogen; Streifen in Farnlicht
    dt0, dt1 = BB + V(0, 0.035, 0.028), HB - D * 0.025 + V(0, -0.01, 0)
    path = [dt0.lerp(dt1, t) + V(0, 0, -0.025 * math.sin(math.pi * t)) for t in (0, 0.2, 0.45, 0.7, 0.88, 1.0)]
    cols = [PAINTC, PAINTC, PAINTC, PAINTC, PAINTC, PAINTC]
    stripe = lambda k: FERN if k in (4, 5) else PAINTC
    m.tube(path, [(0.033, 0.03), (0.034, 0.032), (0.034, 0.033), (0.033, 0.034), (0.031, 0.035), (0.03, 0.034)],
           PAINTC, PAINT, n=20, cols=[PAINTC, stripe, stripe, PAINTC, PAINTC, PAINTC])
    # Oberrohr
    tt0, tt1 = BB + ST * 0.40, HT - D * 0.03
    m.tube([tt0.lerp(tt1, t) + V(0, 0, 0.012 * math.sin(math.pi * t)) for t in (0, 0.3, 0.7, 1.0)],
           [(0.021, 0.019), (0.022, 0.021), (0.023, 0.023), (0.024, 0.024)], PAINTC, PAINT, n=16)
    # Sitzrohr, Klemme, Sattelstütze (Vario, schwarz), Sattel
    m.tube([BB, BB + ST * 0.2, BB + ST * 0.44], [0.021, 0.019, 0.019], PAINTC, PAINT, n=16)
    m.tube([BB + ST * 0.43, BB + ST * 0.46], [0.022, 0.022], DARK, METAL, n=16)
    m.tube([BB + ST * 0.45, SADDLE + V(0, 0, 0.02)], [0.0158, 0.0158], BLACK, PAINT, n=12)
    m.tube([SADDLE - ST * 0.06, SADDLE - ST * 0.03], [0.019, 0.019], DARK, PLASTIC, n=12)
    sad = []
    for i, (y, w, h) in enumerate([(-0.115, 0.05, 0.02), (-0.1, 0.07, 0.028), (-0.06, 0.068, 0.03), (-0.01, 0.045, 0.028),
                                    (0.05, 0.022, 0.024), (0.12, 0.016, 0.02), (0.14, 0.008, 0.014)]):
        sad.append(SADDLE + V(0, y, 0.04 + 0.004 * math.cos(y * 20)))
    m.tube(sad, [(w, h) for (_, w, h) in [(-0.115, 0.05, 0.02), (-0.1, 0.07, 0.022), (-0.06, 0.068, 0.022), (-0.01, 0.045, 0.02),
                                          (0.05, 0.022, 0.018), (0.12, 0.016, 0.015), (0.14, 0.008, 0.01)]],
           BLACK, FABRIC, n=14, side=V(1, 0, 0))
    # Tretlager-Gehäuse
    m.tube([BB + V(-0.037, 0, 0), BB + V(0.037, 0, 0)], [0.024, 0.024], DARK, METAL, n=16, side=V(0, 0, 1))
    # Laschen: Drehpunkt und Dämpferauge am Unterrohr
    for sx in (-1, 1):
        m.box(PV + V(sx * 0.03, -0.01, -0.01), V(0.006, 0, 0), V(0, 0.03, 0), V(0, 0, 0.03), PAINTC, PAINT)
        m.box(FM + V(sx * 0.016, 0.0, -0.01), V(0.004, 0, 0), V(0, 0.022, 0), V(0, 0, 0.02), PAINTC, PAINT)
    m.tube([PV + V(-0.045, 0, 0), PV + V(0.045, 0, 0)], [0.012, 0.012], ALU, METAL, n=12, side=V(0, 0, 1))
    return m.build('Frame')


def swingarm():
    m = MB()
    for sx in (-1, 1):
        # Kettenstrebe: vom Drehpunkt zur Achse, unten
        cs = [PV + V(sx * 0.04, 0, -0.01), PV.lerp(RA, 0.35) + V(sx * 0.055, 0, -0.03), PV.lerp(RA, 0.75) + V(sx * 0.066, 0, -0.012),
              RA + V(sx * 0.068, 0.02, 0)]
        m.tube(cs, [(0.012, 0.02), (0.013, 0.022), (0.012, 0.018), (0.01, 0.016)], PAINTC, PAINT, n=12, side=V(1, 0, 0))
        # Sitzstrebe: von der Achse zur Wippe
        ss = [RA + V(sx * 0.066, 0.01, 0.015), RA.lerp(SM, 0.5) + V(sx * 0.055, 0, 0.01), SM + V(sx * 0.03, -0.02, 0)]
        m.tube(ss, [(0.01, 0.013), (0.011, 0.014), (0.012, 0.015)], PAINTC, PAINT, n=12, side=V(1, 0, 0))
        # Ausfallende
        m.box(RA + V(sx * 0.07, 0.008, 0), V(0.004, 0, 0), V(0, 0.028, 0), V(0, 0, 0.028), DARK, METAL)
    # Brücke an der Wippe, Achse
    m.tube([SM + V(-0.035, -0.02, 0), SM + V(0.035, -0.02, 0)], [0.012, 0.012], PAINTC, PAINT, n=12, side=V(0, 0, 1))
    m.tube([RA + V(-0.075, 0, 0), RA + V(0.075, 0, 0)], [0.008, 0.008], ALU, METAL, n=10, side=V(0, 0, 1))
    # Bremssattel hinten (links), Kette, Schaltwerk (rechts)
    m.box(RA + V(-0.06, -0.02, 0.075), V(0.012, 0, 0), V(0, 0.035, 0), V(0, 0, 0.018), BLACK, PAINT, smooth=False)
    cr = BB + V(0.05, 0, 0)
    top = [cr + V(0, 0, 0.066), RA + V(0.045, 0.0, 0.05)]
    bot = [cr + V(0, 0, -0.066), RA + V(0.045, 0.03, -0.09), RA + V(0.045, -0.01, -0.03)]
    m.tube(top, [0.004, 0.004], DARK, METAL, n=6, cap0=False, cap1=False)
    m.tube(bot, [0.004, 0.004, 0.004], DARK, METAL, n=6, cap0=False, cap1=False)
    m.box(RA + V(0.06, 0.02, -0.06), V(0.008, 0, 0), V(0, 0.02, 0), V(0, 0, 0.04), BLACK, PLASTIC)
    return m.build('Swingarm')


def shock():
    """Dämpfer: Körper vom Rahmenauge, Feder und Kolbenstange vom Auge an der Wippe; rider.js richtet beide aus."""
    d = (SM - FM).normalized()
    b = MB()
    b.tube([FM + d * 0.0, FM + d * 0.02], [0.012, 0.012], ALU, METAL, n=12)
    b.tube([FM + d * 0.02, FM + d * 0.16], [0.021, 0.021], BLACK, PAINT, n=16)
    b.tube([FM + d * 0.03 + V(0, 0, 0.03), FM + d * 0.13 + V(0, 0, 0.03)], [0.014, 0.014], BLACK, PAINT, n=12)   # Ausgleich
    body = b.build('ShockBody')
    s = MB()
    s.tube([SM, SM - d * 0.02], [0.012, 0.012], ALU, METAL, n=12)
    s.tube([SM - d * 0.02, SM - d * 0.15], [0.008, 0.008], STEEL, METAL, n=10)
    # Stahlfeder als Wendel in Farnlicht
    pts, rad = [], []
    u = V(1, 0, 0)
    w = d.cross(u).normalized()
    for k in range(0, 7 * 14 + 1):
        a = k / 14 * 2 * math.pi
        t = 0.025 + 0.105 * k / (7 * 14)
        pts.append(SM - d * t + u * math.cos(a) * 0.027 + w * math.sin(a) * 0.027)
        rad.append(0.0045)
    s.tube(pts, rad, FERN, PAINT, n=6)
    shaft = s.build('ShockShaft')
    return body, shaft


def fork():
    up = MB()
    for sx in (-1, 1):
        up.tube([CROWN + V(sx * 0.056, 0, 0), CROWN + V(sx * 0.056, 0, 0) + D * 0.3], [0.018, 0.018], GOLD, METAL, n=16, cap1=False)
    # Krone und Schaft
    up.box(CROWN + V(0, 0.005, 0.0), V(0.08, 0, 0), NF * 0.022, D * -0.02, BLACK, PAINT, smooth=False)
    up.tube([CROWN, HT - D * 0.04], [0.019, 0.019], BLACK, METAL, n=12)
    upper = up.build('ForkUpper')
    lo = MB()
    for sx in (-1, 1):
        base = FA + V(sx * 0.056, 0, 0) + NF * -0.0
        lo.tube([base + D * 0.03, base - D * 0.06, base - D * 0.33], [0.024, 0.023, 0.022], BLACK, PAINT, n=16, cap0=True)
        lo.tube([base - D * 0.33, base - D * 0.335], [0.0205, 0.0205], DARK, RUBBER, n=16)   # Abstreifer
    # Brücke vorn (Bogen) und Achse
    arch = [FA + V(-0.056, 0, 0) - D * 0.25 + NF * 0.02, FA - D * 0.29 + NF * 0.045, FA + V(0.056, 0, 0) - D * 0.25 + NF * 0.02]
    lo.tube(arch, [0.016, 0.017, 0.016], BLACK, PAINT, n=12, side=V(0, 0, 1))
    lo.tube([FA + V(-0.07, 0, 0), FA + V(0.07, 0, 0)], [0.009, 0.009], ALU, METAL, n=10, side=V(0, 0, 1))
    lo.box(FA + V(-0.062, -0.05, 0.065), V(0.012, 0, 0), D * -0.035, NF * 0.018, BLACK, PAINT)
    lower = lo.build('ForkLower')
    return upper, lower


def cockpit():
    m = MB()
    top = HT - D * 0.045
    m.tube([HT - D * 0.0, top], [0.02, 0.02], DARK, METAL, n=12)                   # Spacer und Steuersatz
    bc = top + NF * 0.04 + V(0, 0, 0.012)
    m.box((top + bc) / 2 + V(0, 0, 0.004), V(0.02, 0, 0), (bc - top) / 2 + V(0, 0.012, 0), V(0, 0, 0.018), BLACK, PAINT)
    pts, rr = [], []
    for x in (-0.39, -0.33, -0.25, -0.12, -0.04, 0.04, 0.12, 0.25, 0.33, 0.39):
        a = abs(x)
        pts.append(bc + V(x, -0.014 * min(1, max(0, (a - 0.1) / 0.2)), 0.025 * min(1, max(0, (a - 0.06) / 0.14))))
        rr.append(0.0159 if a < 0.06 else 0.011)
    m.tube(pts, rr, BLACK, PAINT, n=12, side=V(0, 0, 1))
    grips = []
    for sx in (-1, 1):
        g0, g1 = bc + V(sx * 0.255, -0.012, 0.022), bc + V(sx * 0.392, -0.014, 0.025)
        m.tube([g0, g0.lerp(g1, 0.5), g1], [0.0165, 0.0165, 0.017], DARK, RUBBER, n=12, side=V(0, 0, 1),
               cols=[BLACK, lambda k: FERN if k % 3 == 0 else DARK, BLACK])
        grips.append((g0 + g1) / 2)
        # Bremshebel: Griff, Hebel nach vorn unten
        cl = bc + V(sx * 0.235, -0.01, 0.02)
        m.box(cl, V(0.012, 0, 0), V(0, 0.015, 0), V(0, 0, 0.014), BLACK, PAINT)
        m.tube([cl + V(0, 0.015, 0), cl + V(sx * 0.05, 0.05, -0.012), cl + V(sx * 0.1, 0.055, -0.02)], [0.005, 0.005, 0.004], ALU, METAL, n=6)
    ob = m.build('Cockpit')
    return ob, grips


def wheel(name, c, rotor_r, cassette=False):
    m = MB()
    X = V(1, 0, 0)
    # Felge: flacher Kasten im Querschnitt, schwarz mit Farnlicht-Streifen innen
    N = 96
    prof = [(-0.016, 0.292), (-0.017, 0.312), (-0.014, 0.316), (0.014, 0.316), (0.017, 0.312), (0.016, 0.292)]
    rings = []
    for j, (x, r) in enumerate(prof):
        pts = [c + X * x + V(0, math.cos(2 * math.pi * k / N), math.sin(2 * math.pi * k / N)) * r for k in range(N)]
        rings.append(pts)
    vs = [[m.v(p, PAINT) for p in ring] for ring in rings]
    for j in range(len(prof)):
        j2 = (j + 1) % len(prof)
        col = FERN if j == 5 and False else BLACK
        for k in range(N):
            k2 = (k + 1) % N
            m.f([vs[j][k], vs[j][k2], vs[j2][k2], vs[j2][k]], col)
    # Nabe
    m.tube([c + X * -0.055, c + X * 0.055], [0.022, 0.022], DARK, METAL, n=16, side=V(0, 0, 1))
    for sx in (-1, 1):
        m.tube([c + X * (sx * 0.034), c + X * (sx * 0.04)], [0.03, 0.03], ALU, METAL, n=16, side=V(0, 0, 1))
    # Speichen, gekreuzt
    for k in range(32):
        a = 2 * math.pi * k / 32
        sx = -1 if k % 2 else 1
        hub = c + X * (sx * 0.037) + V(0, math.cos(a), math.sin(a)) * 0.027
        b = a + (0.35 if (k // 2) % 2 else -0.35)
        rim = c + X * (sx * 0.006) + V(0, math.cos(b), math.sin(b)) * 0.293
        m.tube([hub, rim], [0.0013, 0.0013], STEEL, METAL, n=4, cap0=False, cap1=False)
    # Bremsscheibe links
    xr = -0.05
    NR = 48
    for side in (0, 1):
        ri, ro = [], []
        for k in range(NR):
            a = 2 * math.pi * k / NR
            d = V(0, math.cos(a), math.sin(a))
            ri.append(m.v(c + X * (xr + side * 0.002) + d * (rotor_r - 0.022), METAL))
            ro.append(m.v(c + X * (xr + side * 0.002) + d * rotor_r, METAL))
        for k in range(NR):
            k2 = (k + 1) % NR
            q = [ri[k], ri[k2], ro[k2], ro[k]] if side else [ri[k], ro[k], ro[k2], ri[k2]]
            m.f(q, STEEL if k % 4 else ALU, smooth=False)
    for k in range(5):
        a = 2 * math.pi * k / 5
        d = V(0, math.cos(a), math.sin(a))
        m.tube([c + X * xr + d * 0.025, c + X * xr + d * (rotor_r - 0.02)], [0.004, 0.004], DARK, METAL, n=4)
    if cassette:
        m.tube([c + X * 0.018, c + X * 0.03, c + X * 0.05], [0.055, 0.04, 0.02], ALU, METAL, n=24, side=V(0, 0, 1),
               cols=[ALU, STEEL, STEEL])
    return m.build(name)


def tire(name, c):
    """Stollenreifen 29 x 2,4: Torus mit Mitten- und Schulterstollen, Flanke etwas heller."""
    m = MB()
    NM, NS = 128, 14
    rc, a, b = 0.34, 0.031, 0.03
    rows = []
    for i in range(NM):
        ph = 2 * math.pi * i / NM
        dr = V(0, math.cos(ph), math.sin(ph))
        row = []
        for j in range(NS):
            ps = 2 * math.pi * j / NS
            x, r = math.sin(ps) * a, math.cos(ps) * b
            k = 0.0
            # Stollen nur auf der Lauffläche
            if math.cos(ps) > 0.25:
                lat = abs(math.sin(ps))
                cen = 1 if math.cos(ph * 32) > 0.2 and lat < 0.35 else 0
                sho = 1 if math.cos(ph * 32 + math.pi) > 0.0 and lat > 0.55 else 0
                k = 0.006 * max(cen, sho)
            p = c + V(x * (1 + k * 4), 0, 0) + dr * (rc + r + k)
            row.append((p, math.cos(ps)))
        rows.append(row)
    vs = [[m.v(p, RUBBER) for p, _ in row] for row in rows]
    for i in range(NM):
        i2 = (i + 1) % NM
        for j in range(NS):
            j2 = (j + 1) % NS
            col = TIRE if rows[i][j][1] > 0.1 else TIRE_SIDE
            m.f([vs[i][j], vs[i2][j], vs[i2][j2], vs[i][j2]], col)
    return m.build(name)


def crank():
    m = MB()
    X = V(1, 0, 0)
    m.tube([BB + X * -0.085, BB + X * 0.085], [0.011, 0.011], DARK, METAL, n=10, side=V(0, 0, 1))
    # rechter Arm nach vorn, linker nach hinten (Ruhelage waagrecht)
    for sx, dy in ((1, 1), (-1, -1)):
        a0, a1 = BB + X * (sx * 0.075), BB + X * (sx * 0.078) + V(0, dy * 0.17, 0)
        m.tube([a0, a0.lerp(a1, 0.5), a1], [(0.012, 0.018), (0.009, 0.016), (0.009, 0.013)], BLACK, PAINT, n=10, side=V(1, 0, 0))
    # Kettenblatt 32 Zähne
    NT = 64
    for side in (0, 1):
        vs = []
        for k in range(NT):
            a = 2 * math.pi * k / NT
            r = 0.066 if k % 2 == 0 else 0.061
            vs.append((m.v(BB + X * (0.05 + side * 0.003) + V(0, math.cos(a), math.sin(a)) * r, METAL),
                       m.v(BB + X * (0.05 + side * 0.003) + V(0, math.cos(a), math.sin(a)) * 0.04, METAL)))
        for k in range(NT):
            k2 = (k + 1) % NT
            q = [vs[k][1], vs[k][0], vs[k2][0], vs[k2][1]]
            m.f(q if side else list(reversed(q)), DARK, smooth=False)
    return m.build('Crank')


def pedal(name, sx):
    """Flatpedal mit Pins; Ursprung am Pedalachse-Mittelpunkt (rider.js hält es waagrecht)."""
    m = MB()
    c = V(sx * 0.13, 0, 0)
    m.box(c, V(0.05, 0, 0), V(0, 0.05, 0), V(0, 0, 0.008), BLACK, PAINT)
    m.tube([V(sx * 0.08, 0, 0), V(sx * 0.18, 0, 0)], [0.007, 0.007], ALU, METAL, n=8, side=V(0, 0, 1))
    for px in (-0.035, 0.035):
        for py in (-0.04, -0.015, 0.015, 0.04):
            for pz in (0.01, -0.01):
                m.box(c + V(px, py, pz), V(0.002, 0, 0), V(0, 0.002, 0), V(0, 0, 0.003), FERN, METAL)
    return m.build(name)


def build_bike():
    obs = [frame(), swingarm(), *shock(), *fork()]
    ck, grips = cockpit()
    obs.append(ck)
    obs += [wheel('WheelF', FA, 0.1015), wheel('WheelR', RA, 0.09, cassette=True), tire('TireF', FA), tire('TireR', RA), crank()]
    pr, pl = pedal('PedalR', 1), pedal('PedalL', -1)
    pr.location, pl.location = BB + V(0, 0.17, 0), BB + V(0, -0.17, 0)
    obs += [pr, pl]
    pts = {'P_AxleR': RA, 'P_AxleF': FA, 'P_BB': BB, 'P_Pivot': PV, 'P_ShockF': FM, 'P_ShockS': SM, 'P_HeadTop': HT,
           'P_HeadBot': HB, 'P_Saddle': SADDLE, 'P_GripL': grips[0], 'P_GripR': grips[1]}
    for k, p in pts.items():
        obs.append(empty(k, p))
    return obs, pts
