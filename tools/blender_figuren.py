# Menschen für den Bikepark (v28) aus Microsoft Rocketbox (MIT, siehe public/models/QUELLEN.md): FBX je Figur laden,
# Arme in hängende Ruhelage bringen, 80 Knochen auf die 19 von src/render/people.js zusammenlegen, ausdünnen (nah und fern),
# alle Bilder in einen gemeinsamen Bogen. Ergebnis: figuren.bin (Netze), figuren.json (Verzeichnis), bogen.png (danach cwebp).
# Aufruf: Blender -b --factory-startup -P tools/blender_figuren.py -- <ordner mit figuren> <zielordner> [nur diese figuren ...]
import json
import math
import os
import subprocess
import sys
import bpy
import numpy as np
from mathutils import Matrix, Vector

A = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT, ONLY = A[0], A[1], A[2:]
HERE = os.path.dirname(os.path.abspath(__file__))
NEAR, FAR = 4600, 950

# Name: Art der Figur. rad: Fahrradhelm auf, Hände greifen
FIG = {
    'Construction_Male_07': 'bau', 'Construction_Male_08': 'lift', 'Construction_Female_01': 'bau', 'Construction_Male_01': 'bau',
    'Female_Child_01': 'kind', 'Male_Child_01': 'kind',
    'Female_Adult_01': 'gast', 'Female_Adult_04': 'wanderer', 'Female_Adult_08': 'gast', 'Female_Adult_12': 'biker', 'Female_Adult_13': 'gast', 'Female_Adult_17': 'gast',
    'Male_Adult_01': 'biker', 'Male_Adult_02': 'gast', 'Male_Adult_04': 'gast', 'Male_Adult_05': 'wanderer', 'Male_Adult_06': 'gast', 'Male_Adult_08': 'kellner',
    'Male_Adult_09': 'biker', 'Male_Adult_10': 'biker', 'Male_Adult_11': 'gast', 'Male_Adult_16': 'biker', 'Male_Adult_17': 'biker', 'Male_Adult_20': 'wanderer',
}
NAMES = list(FIG)
BONES = ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'UpperArmL', 'ForeArmL', 'HandL', 'ThighL', 'ShinL', 'FootL', 'UpperArmR', 'ForeArmR', 'HandR', 'ThighR', 'ShinR', 'FootR']
BI = {n: i for i, n in enumerate(BONES)}


def target(n):
    """Knochen des Spiels für einen Biped-Knochen (Name ohne Bip01)."""
    s = 'L' if n.startswith('L ') else 'R' if n.startswith('R ') else ''
    k = n[2:] if s else n
    if s:
        for a, b in (('Clavicle', 'Chest'), ('UpperArm', 'UpperArm' + s), ('Forearm', 'ForeArm' + s), ('Hand', 'Hand' + s), ('Finger', 'Hand' + s),
                     ('Thigh', 'Thigh' + s), ('Calf', 'Shin' + s), ('Foot', 'Foot' + s), ('Toe', 'Foot' + s)):
            if k.startswith(a):
                return b
    return {'Pelvis': 'Hips', 'Spine': 'Spine', 'Spine1': 'Chest', 'Spine2': 'Chest', 'Neck': 'Neck'}.get(n, 'Head')


# ---------------------------------------------------------------- Bildbogen 4096: Körper 682, Kopf 341, Rest 256
AT = 4096


def cells():
    c = {}
    for i, n in enumerate(NAMES):
        c[n, 'body'] = (i % 6 * 682, i // 6 * 682, 682)
        c[n, 'head'] = (i % 12 * 341, 2728 + i // 12 * 341, 341)
        c[n, 'opacity'] = (i % 16 * 256, 3410 + i // 16 * 256, 256)
    for i, n in enumerate(NAMES[:4]):
        c[n, 'helmet'] = ((8 + i) * 256, 3666, 256)
    c['Construction_Male_01', 'tools'] = (12 * 256, 3666, 256)
    c['weiss'] = (13 * 256, 3666, 256)
    return c


CELL = cells()


def load_px(path, size, tmp):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-vf', f'scale={size}:{size}:flags=area', '-pix_fmt', 'rgba', '-f', 'rawvideo', tmp], check=True, stdin=subprocess.DEVNULL)
    return np.fromfile(tmp, np.uint8).reshape(size, size, 4)


def rot_between(a, b):
    a, b = Vector(a).normalized(), Vector(b).normalized()
    return np.array(a.rotation_difference(b).to_matrix())


def rodr(axis, ang):
    return np.array(Matrix.Rotation(ang, 3, Vector(axis)))


HELM = None


def helmet():
    """Radhelm aus tools/quelle/people.glb: Punkte in Blender-Achsen dieser Datei (vorn -y), Farbe (Zweitfarbe, dunkel)."""
    global HELM
    if HELM is None:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, 'quelle', 'people.glb'))
        new = [o for o in bpy.data.objects if o not in before]
        ob = next(o for o in new if o.name.startswith('Radhelm') and '_L' not in o.name)
        m = ob.data
        m.calc_loop_triangles()
        v = np.array([ob.matrix_world @ x.co for x in m.vertices])
        v[:, 0] *= -1; v[:, 1] *= -1                       # Modell schaut nach +y, die Figuren nach -y
        c = m.color_attributes[0]
        col = np.zeros((len(v), 4))
        if c.domain == 'POINT':
            col = np.array([list(x.color) for x in c.data])
        else:
            for lp in m.loops:
                col[lp.vertex_index] = c.data[lp.index].color[:]
        HELM = (v, np.array([t.vertices[:] for t in m.loop_triangles]), col)
        for o in new:
            bpy.data.objects.remove(o)
    return HELM


def figure(name, kind, atlas, tmpdir):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    d = os.path.join(SRC, name)
    bpy.ops.import_scene.fbx(filepath=os.path.join(d, name + '.fbx'))
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    ob = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
    me = ob.data
    MW = np.array(ob.matrix_world)
    V = np.array([v.co for v in me.vertices]) @ MW[:3, :3].T + MW[:3, 3]
    AW = arm.matrix_world
    bones = {b.name.split(' ', 1)[1]: b for b in arm.data.bones}
    H = {n: np.array(AW @ b.head_local) for n, b in bones.items()}
    par = {n: (b.parent.name.split(' ', 1)[1] if b.parent else None) for n, b in bones.items()}
    for s in 'LR':
        par[f'{s} Thigh'] = 'Pelvis'
    # neue Ruhelage: Drehung je Knochen im Raum der Figur
    R, P = {}, {}
    grip = kind == 'biker'
    side = {'L': 1, 'R': -1}
    dirs = {}
    for s, x in side.items():
        dirs[f'{s} UpperArm'] = (H[f'{s} Forearm'] - H[f'{s} UpperArm'], (x * 0.155, -0.0, -1))
        dirs[f'{s} Forearm'] = (H[f'{s} Hand'] - H[f'{s} Forearm'], (x * 0.08, -0.14, -1))
        dirs[f'{s} Hand'] = (H[f'{s} Finger2'] - H[f'{s} Hand'], (x * 0.04, -0.16, -1))
        dirs[f'{s} Clavicle'] = (H[f'{s} UpperArm'] - H[f'{s} Clavicle'], H[f'{s} UpperArm'] - H[f'{s} Clavicle'] + np.array([-x * 0.004, 0, -0.012]))
        dirs[f'{s} Calf'] = None
    order = []

    def visit(n):
        if n in order:
            return
        if par[n]:
            visit(par[n])
        order.append(n)
    for n in bones:
        visit(n)
    for n in order:
        p = par[n]
        Rp = R[p] if p else np.eye(3)
        P[n] = P[p] + Rp @ (H[n] - H[p]) if p else H[n].copy()
        q = Rp
        if dirs.get(n) is not None:
            a, b = dirs[n]
            q = rot_between(Rp @ a, b) @ Rp
        elif 'Finger' in n and n[0] in side:
            s, k = n[0], n.split('Finger')[1]
            f = int(k[0])
            hd = R[f'{s} Hand'] @ (H[f'{s} Finger2'] - H[f'{s} Hand'])
            sp = R[f'{s} Hand'] @ (H[f'{s} Finger4'] - H[f'{s} Finger1'])
            palm = np.cross(hd, sp) * (-1 if s == 'L' else 1)
            ax = np.cross(hd, palm)
            if f == 0:                                       # Daumen
                ax = hd * (1 if s == 'L' else -1)
                ang = (0.45 if grip else 0.12) if len(k) == 1 else (0.5 if grip else 0.12)
            else:
                ang = [1.05, 1.35, 0.95][len(k) - 1] if grip else [0.28, 0.4, 0.3][len(k) - 1] * (0.8 + 0.12 * f)
            q = rodr(ax / np.linalg.norm(ax), ang) @ Rp
        R[n] = q
    # Punkte mit den Gewichten der Vorlage in die neue Ruhelage
    gn = [g.name.split(' ', 1)[1] for g in ob.vertex_groups]
    W = np.zeros((len(V), len(gn)))
    for v in me.vertices:
        for g in v.groups:
            W[v.index, g.group] = g.weight
    W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
    N = np.zeros_like(V)
    for j, n in enumerate(gn):
        w = W[:, j:j + 1]
        if w.any():
            N += w * ((V - H[n]) @ R[n].T + P[n])
    # Gewichte auf die Knochen des Spiels
    G = np.zeros((len(V), len(BONES)))
    for j, n in enumerate(gn):
        G[:, BI[target(n)]] += W[:, j]
    # Bauch: Spine und Chest weich teilen (Biped hat drei Wirbel)
    J = {'Hips': np.array([0, 0.0, P['Pelvis'][2] + 0.02]), 'Spine': P['Spine'], 'Chest': P['Spine1'], 'Neck': P['Neck'], 'Head': P['Head']}
    for s in 'LR':
        J.update({f'UpperArm{s}': P[f'{s} UpperArm'], f'ForeArm{s}': P[f'{s} Forearm'], f'Hand{s}': P[f'{s} Hand'],
                  f'Thigh{s}': P[f'{s} Thigh'], f'Shin{s}': P[f'{s} Calf'], f'Foot{s}': P[f'{s} Foot']})
    # auf gemeinsame Größe (Kinder wachsen, das Spiel verkleinert sie wieder)
    sc = 1.0
    if kind == 'kind':
        sc = 0.9 / (J['ThighL'][2] or 1)
    # Bilder in den Bogen, Werkstoffnamen
    slot = [s.material.name.split('_')[-1].split('.')[0] for s in ob.material_slots]
    pre = me.name if False else None
    files = [f for f in os.listdir(d) if f.endswith('_color.png')]
    uvo = {}
    for i, k in enumerate(slot):
        f = next((f for f in files if f'_{k}_color' in f), None)
        x, y, z = CELL[name, k]
        px = load_px(os.path.join(d, f), z, os.path.join(tmpdir, 'px.raw'))
        if k != 'opacity':
            px[..., 3] = 255
        atlas[y:y + z, x:x + z] = px
        uvo[i] = (x, y, z)
    # Kopf unter dem Radhelm schlank machen, Helm anlegen
    helm = None
    if grip:
        hv, hf, hc = helmet()
        top = N[G[:, BI['Head']] > 0.5]
        hd = J['Head']
        sk = top[(top[:, 2] > hd[2] + 0.09)]
        lo, hi = np.percentile(sk, 2, axis=0), np.percentile(sk, 98, axis=0)
        cx, cy = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2
        a, b = hv.min(0), hv.max(0)
        # Haare hineindrücken: Halbachsen des Schädels unter dem Helm
        rx, ry, rz, z0 = 0.079, 0.1, 0.108, hd[2] + 0.115
        m = (G[:, BI['Head']] > 0.4) & (N[:, 2] > hd[2] + 0.075)
        q = (N[m] - np.array([cx, cy, z0])) / np.array([rx, ry, rz])
        L = np.linalg.norm(q, axis=1)
        k = np.clip((N[m][:, 2] - (hd[2] + 0.075)) / 0.04, 0, 1)
        f = np.where(L > 1, 1 / L, 1)
        N[m] = np.array([cx, cy, z0]) + q * (1 + (f - 1) * k)[:, None] * np.array([rx, ry, rz])
        s3 = np.array([0.198 / (b[0] - a[0]), 0.272 / (b[1] - a[1]), 1.06])
        hv2 = (hv - (a + b) / 2) * s3
        hv2 += np.array([cx, cy - 0.004, z0 + 0.105 - hv2[:, 2].max() + 0.018])
        helm = (hv2, hf, hc)
    # Netz neu aufbauen (Punkte bewegt), Schatten im Mund weg
    for v, p in zip(me.vertices, N):
        v.co = p
    ob.parent = None
    ob.matrix_world = Matrix.Identity(4)
    for m in list(ob.modifiers):
        ob.modifiers.remove(m)
    ob.vertex_groups.clear()
    ob.shape_key_clear()
    for n in BONES:
        ob.vertex_groups.new(name=n)
    for i in range(len(V)):
        for j in np.argsort(-G[i])[:4]:
            if G[i, j] > 0.01:
                ob.vertex_groups[int(j)].add([i], float(G[i, j]), 'REPLACE')
    bpy.context.view_layer.objects.active = ob
    out = {}
    for lod, ntri in (('nah', NEAR), ('fern', FAR)):
        o = ob.copy()
        o.data = ob.data.copy()
        bpy.context.collection.objects.link(o)
        bpy.context.view_layer.objects.active = o
        n0 = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if n0 > ntri:
            md = o.modifiers.new('D', 'DECIMATE')
            md.ratio = ntri / n0
            md.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get()
        ev = o.evaluated_get(dg)
        m = ev.to_mesh(preserve_all_data_layers=True, depsgraph=dg)
        m.calc_loop_triangles()
        uv = m.uv_layers[0].data
        cn = m.corner_normals
        key, vs, idx = {}, [], []
        for t in m.loop_triangles:
            x0, y0, z0_ = uvo[t.material_index]
            tri = []
            for l in t.loops:
                vi = m.loops[l].vertex_index
                u, w = uv[l].uv
                u, w = min(1, max(0, u)), min(1, max(0, w))       # Kacheln kommen nicht vor
                nr = cn[l].vector
                kk = (vi, round(u, 4), round(w, 4), t.material_index)
                if kk not in key:
                    key[kk] = len(vs)
                    g = sorted(((g.weight, g.group) for g in m.vertices[vi].groups), reverse=True)[:4]
                    vs.append((tuple(m.vertices[vi].co), tuple(nr), ((x0 + 1 + u * (z0_ - 2)) / AT, (y0 + 1 + (1 - w) * (z0_ - 2)) / AT), g, slot[t.material_index]))
                tri.append(key[kk])
            if len(set(tri)) == 3:
                idx.append(tri)
        # Färbkennzahl: 0 bleibt (Haut, Haare, Helm), 1 Oberteil, 2 Hose, 3 Radhelm, 4 Helm zweite Farbe
        flag = []
        px_at = lambda u: np.array(atlas[min(AT - 1, int(u[1] * AT)), min(AT - 1, int(u[0] * AT))][:3], float)
        hz = J['Hips'][2]
        zone = lambda a, b: np.median([px_at(v[2]) for v in vs if v[4] == 'body' and a < v[0][2] - hz < b and abs(v[0][0]) < 0.17] or [[90, 90, 90]], axis=0)
        cu, cl = zone(0.12, 0.35), zone(-0.4, -0.2)            # Farbe von Oberteil und Hose: entscheidet am Saum
        for p, nr, u, g, sl in vs:
            f = 0
            if sl == 'body':
                r, gg, b, _ = [int(q) for q in atlas[min(AT - 1, int(u[1] * AT)), min(AT - 1, int(u[0] * AT))]]
                skin = r > 95 and r > gg * 1.12 and gg > b * 1.02 and r - b > 25 and BONES[g[0][1]].startswith(('Hand', 'ForeArm', 'UpperArm', 'Shin', 'Neck', 'Foot'))
                if not skin and not BONES[g[0][1]].startswith(('Hand', 'Foot')):
                    dz, c = p[2] - hz, px_at(u)
                    f = 1 if BONES[g[0][1]].startswith(('UpperArm', 'ForeArm')) or dz > 0.12 else 2 if dz < -0.24 else 1 if np.linalg.norm(c - cu) < np.linalg.norm(c - cl) else 2
            flag.append(f)
        if helm:
            hv, hf, hc = helm
            if lod == 'fern':
                import bmesh
                bm = bmesh.new()
                hm = bpy.data.meshes.new('h'); hm.from_pydata(hv.tolist(), [], hf.tolist())
                ho = bpy.data.objects.new('h', hm); bpy.context.collection.objects.link(ho)
                md = ho.modifiers.new('D', 'DECIMATE'); md.ratio = 160 / max(160, len(hf))
                hm2 = ho.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); hm2.calc_loop_triangles()
                v2 = np.array([v.co for v in hm2.vertices]); near = [int(np.argmin(((hv - q) ** 2).sum(1))) for q in v2]
                hv, hf, hc = v2, np.array([t.vertices[:] for t in hm2.loop_triangles]), hc[near]
            cx, cy, cz = CELL['weiss']
            base = len(vs)
            nn = np.zeros_like(hv)
            fnn = np.cross(hv[hf[:, 1]] - hv[hf[:, 0]], hv[hf[:, 2]] - hv[hf[:, 0]])
            for c in range(3):
                np.add.at(nn, hf[:, c], fnn)
            nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
            for i in range(len(hv)):
                vs.append((tuple(hv[i]), tuple(nn[i]), ((cx + cz / 2) / AT, (cy + cz / 2) / AT), [(1.0, BI['Head'])], 'helm'))
                flag.append(4 if hc[i][1] > 0.5 or hc[i][2] > 0.5 else 3)
            idx += [[int(q) + base for q in f] for f in hf]
        out[lod] = (vs, np.array(idx, np.uint16), flag)
        ev.to_mesh_clear()
    gam = lambda p: (p[0] * sc, p[2] * sc, -p[1] * sc)       # Spielachsen: x links, y oben, z vorn
    recs = {}
    blob = b''
    for lod, (vs, idx, flag) in out.items():
        n = len(vs)
        p = np.array([gam(v[0]) for v in vs], np.float32)
        nr = np.array([(v[1][0], v[1][2], -v[1][1], 0) for v in vs])
        nr = np.clip(np.round(nr * 127), -127, 127).astype(np.int8)
        nr[:, 3] = flag
        uv = np.round(np.array([v[2] for v in vs]) * 65535).astype(np.uint16)
        si, sw = np.zeros((n, 4), np.uint8), np.zeros((n, 4), np.float64)
        for i, v in enumerate(vs):
            for k, (w, g) in enumerate(v[3]):
                si[i, k], sw[i, k] = g, w
        sw /= np.maximum(sw.sum(1, keepdims=True), 1e-6)
        sb = np.floor(sw * 255 + 1e-6).astype(int)
        sb[:, 0] += 255 - sb.sum(1)
        ps = np.round(p * 16000).astype(np.int16)             # bis 2,04 m, 0,06 mm genau
        recs[lod] = {'n': n, 'i': int(idx.size)}
        chunk = b''
        for a in (ps, uv, nr, si, sb.astype(np.uint8), idx.reshape(-1)):
            b_ = a.tobytes()
            chunk += b_ + b'\0' * (-len(b_) % 4)
        recs[lod]['off'] = len(blob)
        blob += chunk
    # mittlere Farbe von Oberteil und Hose (fürs Umfärben im Spiel)
    vs, idx, flag = out['nah']
    mean = []
    for k in (1, 2):
        c = [atlas[int(v[2][1] * AT) % AT, int(v[2][0] * AT) % AT][:3] for v, f in zip(vs, flag) if f == k]
        c = (np.array(c) / 255.0) ** 2.2 if c else np.array([[0.2, 0.2, 0.2]])
        mean.append([round(float(x), 4) for x in c.mean(0)])
    print('FIGUR', name, kind, {k: (r['n'], r['i'] // 3) for k, r in recs.items()}, 'Höhe', round(max(v[0][2] for v in vs) * sc, 2), mean, flush=True)
    return {'name': name, 'kind': kind, 'lod': recs, 'mean': mean, 'joint': {n: [round(float(x), 4) for x in gam(J[n])] for n in BONES}}, blob


def main():
    os.makedirs(OUT, exist_ok=True)
    atlas = np.zeros((AT, AT, 4), np.uint8)
    x, y, z = CELL['weiss']
    atlas[y:y + z, x:x + z] = 255
    recs, blob = [], b''
    for n in NAMES:
        if ONLY and n not in ONLY:
            continue
        r, b = figure(n, FIG[n], atlas, OUT)
        r['off'] = len(blob)
        blob += b
        recs.append(r)
    open(os.path.join(OUT, 'figuren.bin'), 'wb').write(blob)
    w = CELL['weiss']
    json.dump({'white': [(w[0] + w[2] / 2) / AT, (w[1] + w[2] / 2) / AT], 'bones': BONES, 'figs': recs}, open(os.path.join(OUT, 'figuren.json'), 'w'), separators=(',', ':'))
    atlas.tofile(os.path.join(OUT, 'bogen.raw'))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{AT}x{AT}', '-i', os.path.join(OUT, 'bogen.raw'), os.path.join(OUT, 'bogen.png')], check=True, stdin=subprocess.DEVNULL)
    os.remove(os.path.join(OUT, 'bogen.raw'))
    os.remove(os.path.join(OUT, 'px.raw'))
    print('fertig', len(blob))


main()
