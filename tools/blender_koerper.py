# Körper des Fahrers (v28) aus Microsoft Rocketbox (MIT, public/models/QUELLEN.md): eine Figur wird auf das Skelett aus
# blender_rider.py gebracht. Erst Glieder auf Knochenlänge strecken, dann mit Doppel-Quaternionen in die Fahrhaltung
# drehen (Ellbogen, Knie und Hüfte behalten ihr Volumen). Kopf und Hände fallen weg (Helm und Handschuhe kommen aus Code).
# Das Bild wird zum Trikot umgefärbt: jeder Bildpunkt kennt seine Lage am Körper, daher saubere Kanten der Farbflächen.
import os
import subprocess
import bpy
import numpy as np
from mathutils import Matrix, Vector

TW, BODY, HEAD = 2048, 1536, 512      # Bild: Körper links oben, Hals rechts oben


def srgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


GREEN, DARK, FERN, PANTS = srgb('#3F6B52'), srgb('#24382E'), srgb('#C2D14A'), srgb('#4A4C4B')


def target(n):
    s = 'L' if n.startswith('L ') else 'R' if n.startswith('R ') else ''
    k = n[2:] if s else n
    if s:
        for a, b in (('Clavicle', 'Shoulder'), ('UpperArm', 'UpperArm'), ('Forearm', 'ForeArm'), ('Hand', 'Hand'), ('Finger', 'Hand'),
                     ('Thigh', 'Thigh'), ('Calf', 'Shin'), ('Foot', 'Foot'), ('Toe', 'Foot')):
            if k.startswith(a):
                return b + s
    return {'Pelvis': 'Hips', 'Spine': 'Spine', 'Spine1': 'Chest', 'Spine2': 'Chest', 'Neck': 'Neck'}.get(n, 'Head')


def unit(v):
    return v / np.linalg.norm(v)


def frame(a, f):
    """Rechtes Dreibein aus Achse a und ungefährer Beugerichtung f."""
    a = unit(a)
    f = unit(f - a * a.dot(f))
    return np.stack([a, f, np.cross(a, f)], 1)


def load_px(path, size, tmp):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-vf', f'scale={size}:{size}:flags=area', '-pix_fmt', 'rgb24', '-f', 'rawvideo', tmp], check=True, stdin=subprocess.DEVNULL)
    return np.fromfile(tmp, np.uint8).reshape(size, size, 3).astype(float)


def buendchen(img):
    """Beide Ärmelbündchen gleich (v29): Farnband vom rechten Bildteil spiegeln, Armband der Vorlage in Bündchenfarbe."""
    y0, y1, x = 1198, 1311, 355
    img[y0:y1, :x] = img[y0:y1, BODY - x:BODY][:, ::-1]
    band = img[1240:1280, 1220:1400].copy()
    img[1383:BODY, 724:914] = np.tile(band, (4, 2, 1))[:BODY - 1383, :190]


def body(src, J, out_png):
    """Fahrerkörper als Netz 'RiderMensch' in Fahrhaltung mit Gewichten je Knochenname; J: Gelenke aus skeleton()."""
    name = os.path.basename(src.rstrip('/'))
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=os.path.join(src, name + '.fbx'))
    new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == 'ARMATURE')
    ob = max((o for o in new if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
    me = ob.data
    turn = np.diag([-1.0, -1.0, 1.0])                         # Vorlage schaut nach -y, der Fahrer nach +y
    MW = np.array(ob.matrix_world)
    V = (np.array([v.co for v in me.vertices]) @ MW[:3, :3].T + MW[:3, 3]) @ turn
    H = {b.name.split(' ', 1)[1]: np.array(arm.matrix_world @ b.head_local) @ turn for b in arm.data.bones}
    gn = [g.name.split(' ', 1)[1] for g in ob.vertex_groups]
    W = np.zeros((len(V), len(gn)))
    for v in me.vertices:
        for g in v.groups:
            W[v.index, g.group] = g.weight
    W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
    names = sorted({target(n) for n in gn})
    G = np.zeros((len(V), len(names)))
    for j, n in enumerate(gn):
        G[:, names.index(target(n))] += W[:, j]
    P0 = {'Hips': H['Pelvis'], 'Spine': H['Spine'], 'Chest': H['Spine1'], 'Neck': H['Neck'], 'Head': H['Head']}
    for s in 'LR':
        P0.update({'Shoulder' + s: H[s + ' Clavicle'], 'UpperArm' + s: H[s + ' UpperArm'], 'ForeArm' + s: H[s + ' Forearm'], 'Hand' + s: H[s + ' Hand'],
                   'Thigh' + s: H[s + ' Thigh'], 'Shin' + s: H[s + ' Calf'], 'Foot' + s: H[s + ' Foot']})
    # Ziele: Lage und Drehung je Knochen
    j = {k: np.array(v) for k, v in J.items()}
    T = unit(j['Neck'] - j['HipC'])
    X, Z = np.array([1.0, 0, 0]), np.array([0, 0, 1.0])

    def tilt(deg):
        c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
        return np.array([[1, 0, 0], [0, c, s], [0, -s, c]])   # z nach vorn (+y)
    lean = np.degrees(np.arctan2(T[1], T[2]))
    R, P, S = {}, {}, {n: np.eye(3) for n in names}
    hipM = (P0['ThighL'] + P0['ThighR']) / 2
    tors = np.linalg.norm(j['Neck'] - j['HipC']) / (P0['Neck'][2] - hipM[2])
    R['Hips'], R['Spine'], R['Chest'], R['Neck'], R['Head'] = tilt(lean - 12), tilt(lean - 3), tilt(lean + 4), tilt(28), tilt(16)
    for n in ('Hips', 'Spine', 'Chest'):
        S[n] = np.diag([1.02, 1.0, tors])
    P['Hips'] = j['HipC'] + R['Hips'] @ (S['Hips'] @ (P0['Hips'] - hipM))
    up = lambda n: (P0[n][2] - hipM[2]) * tors
    bow = lambda n: R['Spine'] @ np.array([0, P0[n][1] - hipM[1], 0])
    for n in ('Spine', 'Chest'):
        P[n] = j['HipC'] + T * up(n) + bow(n)
    P['Neck'], P['Head'] = j['Neck'] + R['Chest'] @ np.array([0, -0.005, 0]), j['HeadB']
    for s, sx in (('L', -1), ('R', 1)):
        sh, el, wr = j['Sh' + s], j['Elbow' + s], j['Wrist' + s]
        P['Shoulder' + s] = P['Chest'] + R['Chest'] @ (S['Chest'] @ (P0['Shoulder' + s] - P0['Chest']))
        a0, a1 = P0['UpperArm' + s] - P0['Shoulder' + s], sh - P['Shoulder' + s]
        R['Shoulder' + s] = np.array(Vector(R['Chest'] @ a0).rotation_difference(Vector(a1)).to_matrix()) @ R['Chest']
        a0, a1 = P0['ForeArm' + s] - P0['UpperArm' + s], el - sh
        R['UpperArm' + s] = frame(a1, wr - el) @ frame(a0, np.array([0, 1.0, 0])).T
        b0, b1 = P0['Hand' + s] - P0['ForeArm' + s], wr - el
        R['ForeArm' + s] = np.array(Vector(R['UpperArm' + s] @ b0).rotation_difference(Vector(b1)).to_matrix()) @ R['UpperArm' + s]
        R['Hand' + s] = R['ForeArm' + s]
        P['UpperArm' + s], P['ForeArm' + s], P['Hand' + s] = sh, el, wr
        for n, a, b in (('UpperArm', a0, a1), ('ForeArm', b0, b1)):
            u = unit(a)
            S[n + s] = np.eye(3) + (np.linalg.norm(b) / np.linalg.norm(a) - 1) * np.outer(u, u)
        # Bein: Sohle steht auf dem Pedal, Knöchel nach der Höhe der Vorlage
        hip, kn = j['Hip' + s], j['Knee' + s]
        toe0 = H[s + ' Toe0'] - P0['Foot' + s]
        sole = V[G[:, names.index('Foot' + s)] > 0.7][:, 2].min()
        ball = j['Ball' + s]
        R['Foot' + s] = frame(np.array([sx * 0.06, 1.0, 0]), Z) @ frame(np.array([toe0[0], toe0[1], 0]), Z).T
        an = ball + np.array([0, -0.115, -0.047 + P0['Foot' + s][2] - sole])
        a0, a1 = P0['Shin' + s] - P0['Thigh' + s], kn - hip
        R['Thigh' + s] = frame(a1, an - kn) @ frame(a0, np.array([0, -1.0, 0])).T
        b0, b1 = P0['Foot' + s] - P0['Shin' + s], an - kn
        R['Shin' + s] = np.array(Vector(R['Thigh' + s] @ b0).rotation_difference(Vector(b1)).to_matrix()) @ R['Thigh' + s]
        P['Thigh' + s], P['Shin' + s], P['Foot' + s] = hip, kn, an
        for n, a, b in (('Thigh', a0, a1), ('Shin', b0, b1)):
            u = unit(a)
            S[n + s] = np.eye(3) + (np.linalg.norm(b) / np.linalg.norm(a) - 1) * np.outer(u, u)
    # 1. strecken (Lage der Gelenke nach der Kette), 2. Doppel-Quaternionen
    par = {'Hips': None, 'Spine': 'Hips', 'Chest': 'Spine', 'Neck': 'Chest', 'Head': 'Neck'}
    for s in 'LR':
        par.update({'Shoulder' + s: 'Chest', 'UpperArm' + s: 'Shoulder' + s, 'ForeArm' + s: 'UpperArm' + s, 'Hand' + s: 'ForeArm' + s,
                    'Thigh' + s: 'Hips', 'Shin' + s: 'Thigh' + s, 'Foot' + s: 'Shin' + s})
    P1 = {}
    for n in par:
        p = par[n]
        P1[n] = P1[p] + S[p] @ (P0[n] - P0[p]) if p else P0[n]
    V1 = np.zeros_like(V)
    for i, n in enumerate(names):
        V1 += G[:, i:i + 1] * ((V - P0[n]) @ S[n].T + P1[n])
    qr, qd = np.zeros((len(names), 4)), np.zeros((len(names), 4))
    piv = names.index('Chest')
    for i, n in enumerate(names):
        q = Matrix(R[n].tolist()).to_quaternion()
        t = P[n] - R[n] @ P1[n]
        d = np.array([-t @ np.array([q.x, q.y, q.z]), t[0] * q.w + t[1] * q.z - t[2] * q.y, t[1] * q.w + t[2] * q.x - t[0] * q.z, t[2] * q.w + t[0] * q.y - t[1] * q.x]) / 2
        qr[i], qd[i] = (q.w, q.x, q.y, q.z), d
    sg = np.where(qr @ qr[piv] < 0, -1, 1)[:, None]
    qr, qd = qr * sg, qd * sg
    a, d = G @ qr, G @ qd
    L = np.linalg.norm(a, axis=1, keepdims=True)
    a, d = a / L, d / L
    w, v, dw, dv = a[:, :1], a[:, 1:], d[:, :1], d[:, 1:]
    N = V1 + 2 * np.cross(v, np.cross(v, V1) + w * V1) + 2 * (w * dv - dw * v + np.cross(v, dv))
    # Bild: Körper und Hals zusammen, Kleidung nach der Lage am Körper färben
    slot = [m.material.name.split('_')[-1].split('.')[0] for m in ob.material_slots]
    files = os.listdir(src)
    tmp = out_png + '.raw'
    img = np.full((TW, TW, 3), 90.0)
    px = {k: load_px(os.path.join(src, next(f for f in files if f'_{k}_color' in f)), z, tmp) for k, z in (('body', BODY), ('head', HEAD))}
    pos = np.full((BODY, BODY, 3), np.nan)
    arm_ = np.zeros((BODY, BODY))                              # Anteil Arm, entlang des Arms 0 bis 2
    uvl = me.uv_layers[0].data
    along = np.zeros(len(V))
    armw = sum(G[:, names.index(n + s)] for n in ('UpperArm', 'ForeArm', 'Hand') for s in 'LR')
    for s in 'LR':
        m = sum(G[:, names.index(n + s)] for n in ('UpperArm', 'ForeArm', 'Hand')) > 0.3
        u0, u1 = P0['UpperArm' + s], P0['Hand' + s]
        along[m] = ((V[m] - u0) @ (u1 - u0)) / ((u1 - u0) @ (u1 - u0))
    me.calc_loop_triangles()
    for t in me.loop_triangles:
        if slot[t.material_index] != 'body':
            continue
        uv = np.array([uvl[l].uv for l in t.loops]) * [BODY, -BODY] + [0, BODY]
        vi = list(t.vertices)
        lo, hi = np.floor(uv.min(0)).astype(int) - 2, np.ceil(uv.max(0)).astype(int) + 3
        lo, hi = np.clip(lo, 0, BODY), np.clip(hi, 0, BODY)
        if (hi <= lo).any():
            continue
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0]) + 0.5, np.arange(lo[1], hi[1]) + 0.5)
        e1, e2 = uv[1] - uv[0], uv[2] - uv[0]
        det = e1[0] * e2[1] - e1[1] * e2[0]
        if abs(det) < 1e-6:
            continue
        b1 = ((gx - uv[0, 0]) * e2[1] - (gy - uv[0, 1]) * e2[0]) / det
        b2 = ((gy - uv[0, 1]) * e1[0] - (gx - uv[0, 0]) * e1[1]) / det
        inside = (b1 >= 0) & (b2 >= 0) & (b1 + b2 <= 1)
        tol = 2.0 / max(np.sqrt(abs(det)), 1)
        ok = (b1 > -tol) & (b2 > -tol) & (b1 + b2 < 1 + tol)
        ys, xs = np.nonzero(ok)
        ry, rx = ys + lo[1], xs + lo[0]
        free = inside[ys, xs] | np.isnan(pos[ry, rx, 0])
        ry, rx, ys, xs = ry[free], rx[free], ys[free], xs[free]
        k1, k2 = b1[ys, xs][:, None], b2[ys, xs][:, None]
        pos[ry, rx] = V[vi[0]] * (1 - k1 - k2) + V[vi[1]] * k1 + V[vi[2]] * k2
        ax = np.where(armw[vi] > 0.3, along[vi], -1)
        arm_[ry, rx] = ax[0] * (1 - k1[:, 0] - k2[:, 0]) + ax[1] * k1[:, 0] + ax[2] * k2[:, 0]
    p = px['body']
    # die Vorlage hat einen Ärmel hochgekrempelt: Unterarm vom anderen Arm gespiegelt übernehmen
    y0, y1, xm = int(0.70 * BODY), int(0.86 * BODY), int(0.255 * BODY)
    p[y0:y1, :xm] = p[y0:y1, ::-1][:, :xm]
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    lum = p @ [0.3, 0.59, 0.11]
    red = (r > 1.75 * np.maximum(g, 1)) & (r > 1.6 * np.maximum(b, 1)) & (r > 35)
    from_z = np.nan_to_num(pos[..., 2], nan=0)
    zs, zn = H['Pelvis'][2], P0['Neck'][2]
    top = red
    for _ in range(3):                                         # kleine Löcher (dunkle Falten, Knöpfe) schließen
        q = top.astype(float)
        q = (q + np.roll(q, 1, 0) + np.roll(q, -1, 0) + np.roll(q, 1, 1) + np.roll(q, -1, 1)) / 5
        top = top | ((q > 0.55) & (from_z > zs - 0.05))
    pants = ~top & (from_z < zs + 0.1) & (from_z > 0.13) & (b >= r * 0.8) & ~np.isnan(pos[..., 0])
    shade = lum / max(np.median(lum[red]), 1)
    col = np.repeat(GREEN[None, None], BODY, 0).repeat(BODY, 1).copy()
    x, y, z = np.nan_to_num(pos[..., 0]), np.nan_to_num(pos[..., 1]), from_z
    chest = arm_ < 0.12
    v_ = zn - 0.17 - 0.32 * np.abs(x)                          # Brustband fällt zu den Seiten ab
    col[(z > v_ + 0.026)] = DARK
    col[(z > v_) & (z <= v_ + 0.026)] = FERN
    col[chest & (np.abs(x) > 0.135) & (z < v_ - 0.03)] = DARK  # Seitenteile
    col[(arm_ >= 0.12) & (z > -9)] = DARK
    col[(arm_ > 0.46) & (arm_ < 0.5)] = FERN
    col[(arm_ >= 0.5) & (arm_ < 0.93)] = GREEN
    col[arm_ >= 0.93] = FERN
    p2 = p.copy()
    p2[top] = np.clip(col * (0.25 + 0.75 * np.clip(shade, 0.15, 1.6))[..., None], 0, 255)[top]
    ps = lum / max(np.median(lum[pants]) if pants.any() else 1, 1)
    p2[pants] = np.clip(PANTS * (0.35 + 0.65 * np.clip(ps, 0.2, 1.7))[..., None], 0, 255)[pants]
    img[:BODY, :BODY] = p2
    img[:HEAD, BODY:] = px['head']
    buendchen(img)
    img.astype(np.uint8).tofile(tmp)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{TW}x{TW}', '-i', tmp, out_png], check=True, stdin=subprocess.DEVNULL)
    os.remove(tmp)
    # Netz: Kopf über dem Hals, Hände und Haarkarten weg
    keep, uvs = [], []
    head_z = P0['Head'][2] + 0.035
    hand = sum(G[:, names.index('Hand' + s)] for s in 'LR')
    for pl in me.polygons:
        k = slot[pl.material_index]
        vi = list(pl.vertices)
        if k not in ('body', 'head') or (k == 'head' and V[vi][:, 2].max() > head_z) or hand[vi].min() > 0.6:
            continue
        keep.append(vi)
        o, z_ = (0, BODY) if k == 'body' else (BODY, HEAD)
        for l in pl.loop_indices:
            u, w_ = uvl[l].uv
            uvs.append(((o + u * z_) / TW, 1 - ((1 - w_) * z_) / TW))
    used = sorted({i for f in keep for i in f})
    ix = {i: q for q, i in enumerate(used)}
    m2 = bpy.data.meshes.new('RiderMensch')
    m2.from_pydata(N[used].tolist(), [], [[ix[i] for i in f] for f in keep])
    lay = m2.uv_layers.new(name='UVMap')
    for l, uv in zip(lay.data, uvs):
        l.uv = uv
    col_ = m2.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for c in col_.data:
        c.color = (1, 1, 1, 1)
    o2 = bpy.data.objects.new('RiderMensch', m2)
    bpy.context.collection.objects.link(o2)
    for pl in m2.polygons:
        pl.use_smooth = True
    for i, n in enumerate(names):
        vg = o2.vertex_groups.new(name=n)
        for v_i in used:
            if G[v_i, i] > 0.01:
                vg.add([ix[v_i]], float(G[v_i, i]), 'REPLACE')
    bpy.context.view_layer.objects.active = o2
    md = o2.modifiers.new('Fein', 'SUBSURF')                  # Rundungen: einmal unterteilen
    md.levels = 1
    md.uv_smooth = 'PRESERVE_BOUNDARIES'
    bpy.ops.object.modifier_apply(modifier='Fein')
    for o in new:
        bpy.data.objects.remove(o)
    print('KÖRPER', name, len(used), 'Punkte', len(keep), 'Flächen, Rumpf', round(tors, 3), {n: round(float(np.linalg.norm(S[n]) ** 2 - 2) ** 0.5, 3) for n in S if n.endswith('L') and n[:4] in ('Uppe', 'Fore', 'Thig', 'Shin')})
    return o2
