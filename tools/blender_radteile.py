# Feine Anbauteile für die Räder (v29): Reifen mit echten Stollen, Laufräder mit Bremsscheibe und Kassette, Kurbel mit
# Kettenblatt, Lenker mit Vorbau, Griffen, Bremshebeln und Leitungen. Lagen wie in blender_bike.py (Griffe, Achsen, Kurbel
# bleiben, damit die Haltung des Fahrers passt). Eingebunden von blender_raeder.py.
import math
from blender_kit import MB, V, hexc, RUBBER, PLASTIC, PAINT, METAL
from blender_bike import D, NF, RA, BB, HT, DARK, BLACK, FERN, ALU, STEEL

X = V(1, 0, 0)
ROTOR = hexc('#8b9092')
KETTE = hexc('#5b5f61')
TITAN = hexc('#6d7072')


def rad(a, r):
    return V(0, math.cos(a), math.sin(a)) * r


def weich(P, k=4):
    """Punkte zu einer glatten Kurve verfeinern (Catmull-Rom)"""
    Q = [P[0] * 2 - P[1]] + list(P) + [P[-1] * 2 - P[-2]]
    out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for j in range(k):
            t = j / k
            out.append((b * 2 + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * 0.5)
    return out + [P[-1]]


def leitung(m, P, r=0.0025, k=4):
    Q = weich(P, k)
    m.tube(Q, [r] * len(Q), BLACK, RUBBER, n=6)


def disc(m, c, r, h, col, rm=METAL, n=40, ri=0.0, zahn=0.0, seite=None):
    """Scheibe um die x-Achse, Dicke h, mit Loch ri und Zähnen; Kanten hart (eigene Eckpunkte je Fläche)."""
    pr = lambda k: r - (zahn if k % 2 else 0)
    A = [2 * math.pi * k / n for k in range(n)]
    for s in (-1, 1):
        o = [m.v(c + X * (s * h / 2) + rad(a, pr(k)), rm) for k, a in enumerate(A)]
        i = [m.v(c + X * (s * h / 2) + rad(a, ri), rm) for a in A] if ri else [m.v(c + X * (s * h / 2), rm)]
        for k in range(n):
            k2 = (k + 1) % n
            q = [i[k], o[k], o[k2], i[k2]] if ri else [i[0], o[k], o[k2]]
            m.f(q if s > 0 else q[::-1], seite or col, smooth=False)
    a0 = [m.v(c - X * (h / 2) + rad(a, pr(k)), rm) for k, a in enumerate(A)]
    a1 = [m.v(c + X * (h / 2) + rad(a, pr(k)), rm) for k, a in enumerate(A)]
    for k in range(n):
        k2 = (k + 1) % n
        m.f([a0[k], a0[k2], a1[k2], a1[k]], col, smooth=not zahn)


def tire(name, c, fein=False):
    """Reifen 29 x 2,4: runde Karkasse, darauf Blöcke. grob = Enduro und Downhill, fein = Trail und Dirt."""
    m = MB()
    NM, NS = 96, 12
    rc, a, b, R = 0.341, 0.03, 0.0285, 0.376
    vs = []
    for i in range(NM):
        d = rad(2 * math.pi * i / NM, 1)
        vs.append([m.v(c + X * (math.sin(2 * math.pi * j / NS) * a) + d * (rc + math.cos(2 * math.pi * j / NS) * b), RUBBER) for j in range(NS)])
    for i in range(NM):
        for j in range(NS):
            i2, j2 = (i + 1) % NM, (j + 1) % NS
            m.f([vs[i][j], vs[i2][j], vs[i2][j2], vs[i][j2]], DARK)

    def block(ph, w, bx, by, h, dreh=0.0):
        """Stollen bei Winkel ph am Umfang und w quer; bx, by halbe Breite und Länge, h Höhe über der Karkasse"""
        d, t = rad(ph, 1), rad(ph + math.pi / 2, 1)
        n = X * math.sin(w) * 1.0 + d * math.cos(w)
        q = X * math.cos(w) - d * math.sin(w)
        p = c + X * (math.sin(w) * a) + d * (rc + math.cos(w) * b)
        q2, t2 = q * math.cos(dreh) + t * math.sin(dreh), t * math.cos(dreh) - q * math.sin(dreh)
        U = [p + q2 * (sx * bx * 1.12) + t2 * (sy * by * 1.12) - n * 0.002 for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        O = [p + q2 * (sx * bx) + t2 * (sy * by) + n * h for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        m.f([m.v(x, RUBBER) for x in O], DARK, smooth=False)
        for k in range(4):
            k2 = (k + 1) % 4
            m.f([m.v(x, RUBBER) for x in (U[k], U[k2], O[k2], O[k])], DARK, smooth=False)
    N = 84 if fein else 60
    h = 0.0045 if fein else 0.0065
    step = 2 * math.pi / N
    for i in range(N):
        ph = i * step
        if fein:
            for s in (-1, 1):
                block(ph + (0.25 if s > 0 else -0.25) * step, s * 0.17, 0.0045, 0.0085, h, s * 0.35)
                block(ph, s * 0.86, 0.0045, 0.008, h)
        else:
            z = 0.2 if i % 2 else 0.13   # Mitte: Paare, abwechselnd eng und weit
            for s in (-1, 1):
                block(ph, s * z, 0.0048, 0.0095 if i % 2 else 0.0078, h)
                block(ph + 0.5 * step, s * (0.95 if i % 2 else 0.88), 0.0065, 0.0105, h)
    return m.build(name)


def wheel(name, c, rotor_r, cassette=False):
    m = MB()
    N = 72
    # Felge: Kasten mit Hohlkammer-Form, Akzentringe fallen weg, Farbe kommt aus dem Laden (Schwarz ab Radius 0,285)
    prof = [(-0.0135, 0.289), (-0.0155, 0.299), (-0.0155, 0.318), (-0.0125, 0.3195), (0.0125, 0.3195), (0.0155, 0.318), (0.0155, 0.299), (0.0135, 0.289), (0.006, 0.2865), (-0.006, 0.2865)]
    vs = [[m.v(c + X * x + rad(2 * math.pi * k / N, r), PAINT) for k in range(N)] for x, r in prof]
    for j in range(len(prof)):
        j2 = (j + 1) % len(prof)
        for k in range(N):
            k2 = (k + 1) % N
            m.f([vs[j][k], vs[j][k2], vs[j2][k2], vs[j2][k]], BLACK)
    m.tube([c + X * x for x in (-0.055, -0.043, -0.04, -0.018, 0.018, 0.034, 0.037, 0.055)], [0.013, 0.016, 0.018, 0.0145, 0.0145, 0.018, 0.016, 0.013], DARK, METAL, n=18, side=V(0, 0, 1))
    for sx in (-1, 1):
        disc(m, c + X * (sx * 0.034), 0.029, 0.003, DARK, n=32)
    for k in range(32):
        a = 2 * math.pi * k / 32
        sx = -1 if k % 2 else 1
        b = a + (0.42 if (k // 2) % 2 else -0.42)
        m.tube([c + X * (sx * 0.035) + rad(a, 0.0265), c + X * (sx * 0.004) + rad(b, 0.274)], [0.00105, 0.00105], TITAN, METAL, n=4, cap0=False, cap1=False)
        m.tube([c + X * (sx * 0.004) + rad(b, 0.272), c + X * (sx * 0.002) + rad(b, 0.289)], [0.0022, 0.0022], DARK, METAL, n=5, cap0=False, cap1=False)   # Nippel
    # Bremsscheibe links: schmaler Reibring mit Wellenrand, sechs geschwungene Arme, dunkler Träger
    xr = c - X * 0.05
    disc(m, xr, rotor_r, 0.0022, ROTOR, n=72, ri=rotor_r - 0.0145, zahn=0.0016)
    for k in range(6):
        a = 2 * math.pi * k / 6
        m.tube([xr + rad(a, 0.022), xr + rad(a + 0.16, 0.05), xr + rad(a + 0.42, rotor_r - 0.013)], [(0.0045, 0.0011)] * 3, DARK, METAL, n=6, side=rad(a + math.pi / 2, 1))
    disc(m, xr, 0.025, 0.004, DARK, n=30)
    if cassette:   # zwölf Ritzel, das größte innen an den Speichen
        for k in range(12):
            t = k / 11
            disc(m, c + X * (0.0245 + 0.0305 * t), 0.1 * (1 - t) ** 1.25 + 0.0215, 0.0019, (TITAN if k % 2 else KETTE) if k else DARK, n=52 - 3 * k, ri=0.066 - 0.012 * k if k < 4 else 0.012, zahn=0.0028)   # große Ritzel sind innen offen
    return m.build(name)


def crank():
    """Kurbelgarnitur: geschmiedete Arme, Kettenblatt mit 32 Zähnen am Stern; Ruhelage waagrecht, rechts vorn."""
    m = MB()
    m.tube([BB + X * -0.085, BB + X * 0.085], [0.0145, 0.0145], DARK, METAL, n=14, side=V(0, 0, 1))
    for sx, dy in ((1, 1), (-1, -1)):
        p = lambda x, y: BB + V(sx * x, dy * y, 0)
        m.tube([p(0.072, -0.018), p(0.073, -0.006), p(0.074, 0.03), p(0.076, 0.09), p(0.079, 0.15), p(0.08, 0.176), p(0.08, 0.186)],
               [(0.006, 0.012), (0.0095, 0.0195), (0.0095, 0.0175), (0.0085, 0.014), (0.008, 0.0135), (0.0075, 0.0135), (0.005, 0.008)], BLACK, PAINT, n=16, side=X)
        disc(m, BB + X * (sx * 0.083), 0.0115, 0.003, ALU, n=20)
        disc(m, p(0.0882, 0.17), 0.0075, 0.002, ALU, n=16)
    k0 = BB + X * 0.051
    disc(m, k0, 0.0665, 0.003, DARK, n=64, ri=0.05, zahn=0.0052)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        m.tube([k0 + X * 0.012 + rad(a, 0.012), k0 + X * 0.002 + rad(a, 0.053)], [(0.011, 0.003), (0.007, 0.0025)], BLACK, PAINT, n=8, side=rad(a + math.pi / 2, 1))
        disc(m, k0 + X * 0.003 + rad(a, 0.053), 0.0042, 0.004, ALU, n=12)
    return m.build('Crank')


def antrieb(m):
    """Kette, Schaltwerk und Schaltauge an der Schwinge (rechts)."""
    k = BB + X * 0.051
    r = RA + X * 0.043     # mittleres Ritzel
    j1, j2 = r + V(0, 0.018, -0.082), r + V(0, 0.052, -0.142)   # Schaltröllchen
    fl = (0.0032, 0.0046)
    kette = lambda pts: m.tube(pts, [fl] * len(pts), KETTE, METAL, n=6, side=X, cap0=False, cap1=False)
    kette([k + rad(math.radians(90 - 20 * i), 0.0655) for i in range(-1, 10)])
    kette([k + rad(math.radians(95), 0.0655), r + rad(math.radians(88), 0.0525)])
    kette([r + rad(math.radians(88 + 26 * i), 0.0525) for i in range(8)] + [j1 + V(0, -0.013, 0.004), j1 + V(0, -0.006, -0.012), j2 + V(0, 0.012, 0.006), j2 + V(0, 0.01, -0.011), j2 + V(0, 0.0, -0.0145)])
    kette([j2 + V(0, 0.002, -0.0145), k + rad(math.radians(-88), 0.0655)])
    for j in (j1, j2):
        disc(m, j, 0.0125, 0.004, DARK, PLASTIC, n=22, zahn=0.0022)
    for s in (-1, 1):   # Käfig
        m.tube([j1 + V(s * 0.0065, -0.004, 0.008), j1.lerp(j2, 0.5) + V(s * 0.0065, -0.004, 0), j2 + V(s * 0.0065, 0.004, -0.006)], [(0.0012, 0.0095), (0.0012, 0.0075), (0.0012, 0.0095)], BLACK, PAINT, n=8, side=X)
    m.tube([RA + V(0.066, 0.004, -0.02), RA + V(0.071, 0.002, -0.045), j1 + V(0.02, -0.006, 0.012), j1 + V(0.011, 0, 0)], [(0.007, 0.012), (0.011, 0.014), (0.011, 0.015), (0.008, 0.012)], BLACK, PAINT, n=12, side=X)
    leitung(m, [RA + V(0.072, 0.004, -0.028), RA + V(0.078, -0.03, 0.0), RA + V(0.078, 0.02, 0.025), RA + V(0.072, 0.09, 0.006)])


def cockpit(form):
    """Vorbau, Lenker (800 mm), Griffe, Bremshebel, Schalthebel und Leitungen. Griffmitten wie in blender_bike.cockpit()."""
    m = MB()
    bc = HT - D * 0.045 + NF * 0.04 + V(0, 0, 0.012)      # alte Lenkermitte: von hier aus liegen die Griffe fest
    tief = {'enduro': 0.004, 'trail': 0.0, 'downhill': -0.002, 'dirt': 0.016}[form]
    kl = bc + D * tief                                     # Klemmung, tiefer heißt mehr Rise
    # Vorbau
    if form == 'downhill':   # direkt auf der oberen Gabelbrücke, vier Schrauben
        base = HT - D * 0.032
        m.box(base + NF * 0.012, V(0.031, 0, 0), NF * 0.036, D * -0.006, BLACK, PAINT)
        for sx in (-1, 1):
            m.tube([base - NF * 0.016 + V(sx * 0.022, 0, 0), base.lerp(kl, 0.6) + V(sx * 0.022, 0, 0), kl + V(sx * 0.022, 0, 0)], [(0.0085, 0.013), (0.0085, 0.013), (0.0085, 0.021)], BLACK, PAINT, n=14, side=X)
            for q in (-0.016, 0.03):
                m.tube([base + NF * q + V(sx * 0.024, 0, 0) - D * 0.004, base + NF * q + V(sx * 0.024, 0, 0) - D * 0.0105], [0.0042, 0.0042], ALU, METAL, n=10)
        m.tube([HT, HT - D * 0.04], [0.017, 0.017], DARK, METAL, n=18)
    else:
        top = kl - NF * 0.044                              # Schaftachse auf Höhe der Klemmung
        s0 = HT + D * 0.0
        ax = lambda h: HT - D * h
        m.tube([s0, ax(0.012)], [0.0225, 0.0205], DARK, METAL, n=22)
        m.tube([ax(0.012), ax(0.019)], [0.0195, 0.0195], FERN, METAL, n=22)   # Spacer in Akzentfarbe
        m.tube([ax(0.02), ax(0.03), ax(0.058), ax(0.061)], [0.0185, 0.0205, 0.0205, 0.018], BLACK, PAINT, n=22)
        m.tube([ax(0.061), ax(0.0635)], [0.0165, 0.0155], DARK, METAL, n=22)
        m.tube([ax(0.0635), ax(0.0655)], [0.0045, 0.0045], ALU, METAL, n=10)
        m.tube([ax(0.041), ax(0.041).lerp(kl, 0.55), kl - (kl - top).normalized() * 0.01], [(0.0175, 0.0155), (0.0165, 0.0135), (0.023, 0.019)], BLACK, PAINT, n=18, side=X)
    m.tube([kl - X * 0.026, kl - X * 0.0245, kl + X * 0.0245, kl + X * 0.026], [0.0195, 0.0215, 0.0215, 0.0195], BLACK, PAINT, n=22, side=V(0, 0, 1))
    m.tube([kl - X * 0.0268, kl + X * 0.0268], [0.0163, 0.0163], ALU, METAL, n=20, side=V(0, 0, 1))
    for sx in (-1, 1):   # Schrauben der Klemmkappe
        for s in (-1, 1):
            q = kl + V(sx * 0.018, 0.0, 0) + NF * 0.02 + D * (s * 0.0135)
            m.tube([q, q + NF * 0.0045], [0.0036, 0.0036], ALU, METAL, n=8)
    # Lenker: Mitte dick, weicher Bogen, dann gerade mit leichtem Schwung nach hinten und oben
    g0, g1 = bc + V(0.255, -0.012, 0.022), bc + V(0.392, -0.014, 0.025)

    def bar(x):
        a = abs(x)
        t = min(1, max(0, (a - 0.045) / 0.13))
        t = t * t * (3 - 2 * t)
        e = g0 + (g1 - g0) * ((a - g0.x) / (g1.x - g0.x))
        p = V(a, kl.y, kl.z).lerp(V(a, e.y, e.z), t)
        return V(math.copysign(p.x, x), p.y, p.z)
    xs = [-0.4, -0.36, -0.3, -0.24, -0.19, -0.165, -0.14, -0.115, -0.09, -0.065, -0.04, -0.02, 0.02, 0.04, 0.065, 0.09, 0.115, 0.14, 0.165, 0.19, 0.24, 0.3, 0.36, 0.4]
    dick = lambda a: 0.0159 if a < 0.045 else 0.0111 + 0.0048 * max(0, 1 - (a - 0.045) / 0.11)
    m.tube([bar(x) for x in xs], [dick(abs(x)) for x in xs], BLACK, PAINT, n=16, side=V(0, 0, 1))
    for sx in (-1, 1):
        p = lambda a: bar(sx * a)
        # Griff mit Rillen, Klemmring in Akzentfarbe, Stopfen
        n = 22
        gx = [0.262 + 0.12 * i / n for i in range(n + 1)]
        m.tube([p(a) for a in gx], [0.0163 if i % 2 else 0.0151 for i in range(n + 1)], DARK, RUBBER, n=16, side=V(0, 0, 1))
        a = 0.253
        m.tube([p(a), p(a + 0.0015), p(a + 0.0085), p(a + 0.01)], [0.0158, 0.0174, 0.0174, 0.0158], FERN, METAL, n=18, side=V(0, 0, 1))
        m.tube([p(0.393), p(0.399), p(0.4015)], [0.0165, 0.0165, 0.012], BLACK, PLASTIC, n=14, side=V(0, 0, 1))
        # Bremse: Schelle, Geberzylinder schräg nach innen vorn, flacher Hebel
        c = p(0.222)
        m.tube([c - X * 0.006, c + X * 0.006], [0.0168, 0.0168], BLACK, PAINT, n=16, side=V(0, 0, 1))
        z0, z1 = c + V(sx * 0.016, 0.024, -0.004), c + V(-sx * 0.05, 0.034, 0.002)
        m.tube([c, c + V(sx * 0.0, 0.026, -0.003)], [(0.0065, 0.008), (0.0075, 0.008)], BLACK, PAINT, n=10, side=X)
        m.tube([z0, z0.lerp(z1, 0.08), z0.lerp(z1, 0.75), z1], [0.007, 0.0095, 0.0085, 0.005], BLACK, PAINT, n=14, side=V(0, 0, 1))
        dreh = z0 + V(sx * 0.0, 0.006, -0.002)
        h = [dreh, dreh + V(sx * 0.022, 0.017, -0.004), dreh + V(sx * 0.05, 0.02, -0.009), dreh + V(sx * 0.076, 0.017, -0.013), dreh + V(sx * 0.09, 0.02, -0.0145)]
        m.tube(h, [(0.0052, 0.0052), (0.0068, 0.0032), (0.0072, 0.003), (0.0068, 0.003), (0.005, 0.0035)], ALU, METAL, n=10, side=V(0, 0, 1))
        # Bremsleitung: Bogen nach vorn, zur Mitte und hinunter
        ziel = HT + V(sx * 0.03, 0.045, -0.02)
        leitung(m, [z1, z1 + V(-sx * 0.028, 0.012, 0.002), z1 + V(-sx * 0.065, 0.03, -0.012), z1.lerp(ziel, 0.8) + V(0, 0.028, -0.03), ziel + V(0, 0.004, -0.05)], k=5)
        # rechts Schalthebel, links Hebel der Sattelstütze: unter dem Lenker
        s = p(0.196)
        m.tube([s - X * 0.005, s + X * 0.005], [0.0155, 0.0155], DARK, PLASTIC, n=14, side=V(0, 0, 1))
        if sx > 0:
            m.box(s + V(0.004, 0.006, -0.021), V(0.017, 0, 0), V(0, 0.011, 0), V(0, 0, 0.0085), BLACK, PLASTIC, smooth=True)
        m.tube([s + V(0, -0.004, -0.018), s + V(sx * 0.014, -0.02, -0.022), s + V(sx * 0.034, -0.029, -0.023)], [(0.005, 0.003), (0.006, 0.0026), (0.0075, 0.0026)], DARK, PLASTIC, n=8, side=X)
    m.build('Cockpit')
    import bpy
    return bpy.data.objects['Cockpit'], [(g0 + g1) / 2]
