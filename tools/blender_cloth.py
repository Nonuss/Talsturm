# Fahrer v19: Körper und Kleidung mit echter Stoffsimulation. Körper, Trikot und Shorts entstehen in A-Haltung
# (Arme schräg nach unten, Beine gestreckt), das Skelett zieht sie in 40 Bildern in die Fahrhaltung und Blenders
# Stoffsimulation lässt den Stoff dabei fallen, sich stauen und Falten werfen (Ellbogen, Bauch, Hüfte, Knie).
# Danach liegt alles in der Ruhelage des Spiel-Skeletts (Fahrhaltung), mit Gewichten aus der A-Haltung.
import math
import bmesh
import bpy
from mathutils import Vector, Matrix

from blender_kit import MB, V, hexc, mixc, perp_basis, FABRIC, get_mat

# Farben nach dem Flow-Bild vom 16.12.: Trikot Waldgrün mit Farnlicht an Schultern und Bündchen, Shorts Olivgrau
JER = hexc('#2C4637')
JER_D = hexc('#203529')
JER_S = hexc('#365443')
FERN = hexc('#C2D14A')
SHO = hexc('#5E6252')
SHO_D = hexc('#4A4D41')
SOCK = hexc('#1F3329')
SKIN = hexc('#B98A6E')

FRAMES_POSE, FRAMES_END = 40, 58


def obj_from(name, me):
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def evaluated_copy(ob, name):
    """Netz mit allen Modifikatoren als neues Objekt (Weltlage, alle Objekte stehen im Ursprung)."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    me.name = name
    out = obj_from(name, me)
    for vg in ob.vertex_groups:
        out.vertex_groups.new(name=vg.name)
    return out


def activate(ob):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)


def remesh(ob, size):
    """Voxel-Neuvernetzung: vereinigt überlappende Teile zu einer glatten Hülle mit gleichmäßigen Vierecken."""
    m = ob.modifiers.new('Rm', 'REMESH')
    m.mode, m.voxel_size, m.adaptivity, m.use_smooth_shade = 'VOXEL', size, 0.0, True
    s = ob.modifiers.new('Sm', 'SMOOTH')
    s.factor, s.iterations = 0.5, 3
    out = evaluated_copy(ob, ob.name)
    bpy.data.objects.remove(ob)
    return out


# ---------------------------------------------------------------- A-Haltung
A_DIR = {
    'Hips': (0, 0, 1), 'Spine': (0, 0.02, 1), 'Chest': (0, 0.0, 1), 'Neck': (0, 0.2, 1), 'Head': (0, 0.1, 1),
    'ShoulderL': (-1, -0.12, 0.02), 'ShoulderR': (1, -0.12, 0.02),
    'UpperArmL': (-0.62, 0.0, -1), 'UpperArmR': (0.62, 0.0, -1),
    'ForeArmL': (-0.55, 0.12, -1), 'ForeArmR': (0.55, 0.12, -1),
    'HandL': (-0.5, 0.15, -1), 'HandR': (0.5, 0.15, -1),
    'ThighL': (-0.06, 0.0, -1), 'ThighR': (0.06, 0.0, -1),
    'ShinL': (-0.02, -0.02, -1), 'ShinR': (0.02, -0.02, -1),
    'FootL': (0, 1, -0.25), 'FootR': (0, 1, -0.25),
}


def set_dirs(arm, dirs):
    """Pose-Knochen der Reihe nach so drehen, dass sie in die Richtungen dirs zeigen (kürzeste Drehung um den Kopf)."""
    bpy.context.view_layer.update()
    for pb in sorted(arm.pose.bones, key=lambda b: len(b.parent_recursive)):
        if pb.name not in dirs:
            continue
        cur = (pb.tail - pb.head).normalized()
        q = cur.rotation_difference(Vector(dirs[pb.name]).normalized())
        h = pb.head.copy()
        pb.matrix = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ pb.matrix
        bpy.context.view_layer.update()


def sim_armature(rider):
    """Kopie des Spiel-Skeletts mit A-Haltung als Ruhelage; Bild 1 A-Haltung, ab Bild 40 Fahrhaltung."""
    arm = rider.copy()
    arm.data = rider.data.copy()
    arm.name = 'SimArm'
    bpy.context.collection.objects.link(arm)
    ride = {b.name: b.matrix_local.copy() for b in rider.data.bones}
    activate(arm)
    bpy.ops.object.mode_set(mode='POSE')
    set_dirs(arm, A_DIR)
    bpy.ops.pose.armature_apply(selected=False)
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.keyframe_insert('rotation_quaternion', frame=1)
        pb.keyframe_insert('location', frame=1)
    for pb in sorted(arm.pose.bones, key=lambda b: len(b.parent_recursive)):
        pb.matrix = ride[pb.name]
        bpy.context.view_layer.update()
    for pb in arm.pose.bones:
        pb.keyframe_insert('rotation_quaternion', frame=FRAMES_POSE)
        pb.keyframe_insert('location', frame=FRAMES_POSE)
    bpy.ops.object.mode_set(mode='OBJECT')
    # weicher Verlauf: Anfang und Ende ruhig, damit der Stoff nicht schleudert
    if arm.animation_data and arm.animation_data.action:
        for fc in _fcurves(arm.animation_data.action):
            for kp in fc.keyframe_points:
                kp.interpolation = 'BEZIER'
                kp.easing = 'EASE_IN_OUT'
    J = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in arm.data.bones}
    return arm, J


def _fcurves(action):
    if hasattr(action, 'fcurves'):
        return list(action.fcurves)
    out = []
    for layer in getattr(action, 'layers', []):
        for strip in layer.strips:
            for bag in strip.channelbags:
                out.extend(bag.fcurves)
    return out


# ---------------------------------------------------------------- Formen in A-Haltung
def _ring(c, u, v, rx, ryF, ryB, n=28):
    pts = []
    for k in range(n):
        a = 2 * math.pi * k / n
        ca, sa = math.cos(a), math.sin(a)
        pts.append(c + u * (ca * rx) + v * (sa * (ryF if sa > 0 else ryB)))
    return pts


def _limb(m, pts, radii, n=20):
    m.tube(pts, radii, JER, FABRIC, n=n, side=V(1, 0, 0))


def _chain(a, b, k):
    return [a.lerp(b, i / (k - 1)) for i in range(k)]


def torso_shell(m, J, grow, z0, z1, spec):
    """Rumpf aus Querschnitten entlang der (in A-Haltung senkrechten) Wirbelsäule; spec: (t, rx, ryF, ryB)."""
    base = J['Spine'][0]
    R = []
    for t, rx, ryF, ryB in spec:
        if t < z0 or t > z1:
            continue
        c = base + V(0, 0, t)
        R.append((_ring(c, V(1, 0, 0), V(0, 1, 0), rx + grow, ryF + grow, ryB + grow), JER, FABRIC))
    m.rings(R, len(R[0][0]), cap0=True, cap1=True)


TORSO = [(-0.2, 0.15, 0.1, 0.12), (-0.12, 0.165, 0.105, 0.125), (-0.05, 0.16, 0.1, 0.11), (0.03, 0.148, 0.095, 0.1),
         (0.12, 0.152, 0.1, 0.1), (0.2, 0.165, 0.11, 0.105), (0.28, 0.178, 0.118, 0.108), (0.35, 0.18, 0.116, 0.108),
         (0.41, 0.172, 0.1, 0.1), (0.45, 0.14, 0.08, 0.085), (0.48, 0.08, 0.06, 0.065), (0.5, 0.06, 0.055, 0.058),
         (0.6, 0.055, 0.052, 0.055)]


def body_parts(J):
    """Körper als Vereinigung aus Rumpf, Armen, Beinen, Gesäß und Schultermuskeln (vor der Neuvernetzung)."""
    m = MB()
    torso_shell(m, J, 0.0, -0.25, 0.62, TORSO)
    for s, sx in (('L', -1), ('R', 1)):
        sh, el, wr = J['UpperArm' + s][0], J['ForeArm' + s][0], J['Hand' + s][0]
        _limb(m, [sh + (sh - el).normalized() * 0.02] + _chain(sh, el, 4)[1:] + _chain(el, wr, 4)[1:],
              [0.058, 0.056, 0.05, 0.045, 0.044, 0.04, 0.03])
        m.ellipsoid(sh + V(sx * 0.0, 0, 0.0), V(0.062, 0, 0), V(0, 0.06, 0), V(0, 0, 0.07), JER, FABRIC, nu=16, nv=10)
        hip, kn, an = J['Thigh' + s][0], J['Shin' + s][0], J['Foot' + s][0]
        _limb(m, [hip + V(0, 0, 0.06)] + _chain(hip, kn, 4)[1:] + _chain(kn, an, 5)[1:],
              [0.088, 0.086, 0.074, 0.06, 0.05, 0.054, 0.05, 0.04, 0.032])
        m.ellipsoid(hip + V(sx * 0.01, -0.06, 0.02), V(0.08, 0, 0), V(0, 0.07, 0), V(0, 0, 0.085), JER, FABRIC, nu=16, nv=10)
        foot = J['Foot' + s]
        _limb(m, [an + V(0, -0.03, 0), foot[1]], [0.035, 0.03])
    nk = J['Neck'][0]
    _limb(m, [nk - V(0, 0, 0.04), J['Head'][0], J['Head'][0] + V(0, 0.02, 0.06)], [0.058, 0.054, 0.05])
    ob = m.build('Body')
    return remesh(ob, 0.009)


def jersey_parts(J):
    """Weites Trikot: Rumpf bis unter die Taille, Ärmel bis zum Handgelenk, rund 2 bis 3 cm über dem Körper."""
    m = MB()
    spec = [(t, rx + 0.006, ryF + 0.004, ryB) for t, rx, ryF, ryB in TORSO]
    torso_shell(m, J, 0.024, -0.2, 0.56, spec)
    for s, sx in (('L', -1), ('R', 1)):
        sh, el, wr = J['UpperArm' + s][0], J['ForeArm' + s][0], J['Hand' + s][0]
        _limb(m, [sh + (sh - el).normalized() * 0.03 + V(-sx * 0.03, 0, 0)] + _chain(sh, el, 4)[1:] + _chain(el, wr, 4)[1:]
              + [wr + (wr - el).normalized() * 0.03],
              [0.08, 0.077, 0.072, 0.068, 0.066, 0.062, 0.055, 0.05])
    ob = m.build('Jersey')
    return remesh(ob, 0.012)


def shorts_parts(J):
    """Weite Bike-Shorts: Becken und Oberschenkel bis über das Knie, rund 3 cm über dem Körper."""
    m = MB()
    spec = [(t, rx + 0.012, ryF + 0.006, ryB + 0.01) for t, rx, ryF, ryB in TORSO]
    torso_shell(m, J, 0.03, -0.25, 0.08, spec)
    for s in 'LR':
        hip, kn = J['Thigh' + s][0], J['Shin' + s][0]
        d = (kn - hip)
        _limb(m, [hip + V(0, 0, 0.08), hip, hip + d * 0.35, hip + d * 0.7, hip + d * 0.84],
              [0.12, 0.118, 0.112, 0.104, 0.1])
    ob = m.build('Shorts')
    return remesh(ob, 0.012)


# ---------------------------------------------------------------- Öffnungen, Farben, Stecknadeln
def cut(ob, holes):
    """holes: (punkt, normale, radius) — schneidet Ecken jenseits der Ebene in einem Zylinder um die Normale weg."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    kill = set()
    for p, n, r in holes:
        n = n.normalized()
        for v in bm.verts:
            d = v.co - p
            a = d.dot(n)
            if a > 0 and (d - n * a).length < r:
                kill.add(v)
    bmesh.ops.delete(bm, geom=list(kill), context='VERTS')
    # lose Inseln und Spitzen entfernen, Ränder glätten
    for _ in range(2):
        lone = [v for v in bm.verts if len(v.link_faces) <= 1]
        bmesh.ops.delete(bm, geom=lone, context='VERTS')
    edge = [v for v in bm.verts if v.is_boundary]
    for _ in range(6):
        bmesh.ops.smooth_vert(bm, verts=edge, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(ob.data)
    bm.free()


def paint(ob, colf, rm=FABRIC):
    """Eckpunktfarbe Col je Ecke aus colf(punkt) und Materialwert _rm."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    col = bm.loops.layers.float_color.get('Col') or bm.loops.layers.float_color.new('Col')
    rml = bm.verts.layers.float.get('_rm') or bm.verts.layers.float.new('_rm')
    for v in bm.verts:
        v[rml] = rm
    # je Eckpunkt ausgewertet, damit Farbkanten weich über die Dreiecke laufen statt zackig je Fläche
    vc = {v.index: colf(v.co) for v in bm.verts}
    for f in bm.faces:
        for lp in f.loops:
            lp[col] = vc[lp.vert.index]
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.color_attributes.active_color = ob.data.color_attributes['Col']
    ob.data.color_attributes.render_color_index = ob.data.color_attributes.find('Col')
    if not ob.data.materials:
        ob.data.materials.append(get_mat())


def pin_group(ob, rings, name='pin', hem=1.0):
    """Stecknadeln an Bündchen, Kragen und Bund. rings: (punkt, normale, radius, band) wie beim Schnitt;
    Gewicht 1 an der Schnittkante, über band nach innen auf 0."""
    vg = ob.vertex_groups.new(name=name)
    for v in ob.data.vertices:
        w = 0.0
        for p, n, r, band in rings:
            n = n.normalized()
            d = v.co - p
            a = d.dot(n)
            if (d - n * a).length < r:
                # Saum (letzter Ring) nur halb gehalten, damit er sich nicht hochschiebt, aber noch fällt
                k = hem if (p, n, r, band) == rings[-1] and hem < 1 else 1.0
                w = max(w, k * min(1.0, max(0.0, 1 + a / band)))
        if w > 0:
            vg.add([v.index], w, 'REPLACE')
    return vg


def jersey_color(J):
    """Trikot: Passe in Farnlicht über den Schultern, Bündchen mit Farnstreifen, dunkler Kragen, Saum und Seiten,
    alle Kanten weich (je Eckpunkt gemischt)."""
    nk, sp = J['Neck'][0], J['Spine'][0]
    wr = {s: J['Hand' + s][0] for s in 'LR'}
    sm = smoothstep

    def f(p):
        c = JER
        lat = abs(p.x - nk.x)
        # ganz leichter Verlauf, unten etwas dunkler
        c = mixc(c, JER_S, 0.35 * sm(nk.z - 0.3, nk.z - 0.05, p.z))
        top = nk.z - 0.04 - 0.42 * max(0.0, lat - 0.06)
        yoke = sm(top - 0.012, top + 0.012, p.z) * sm(0.045, 0.075, lat) * (1 - sm(0.2, 0.25, lat))
        seam = max(0.0, 1 - abs(p.z - (top - 0.02)) / 0.008) * sm(0.045, 0.075, lat) * (1 - sm(0.2, 0.25, lat))
        c = mixc(c, JER_D, 0.7 * seam)
        c = mixc(c, FERN, yoke)
        c = mixc(c, JER_D, sm(0.11, 0.08, (p - nk).length) * sm(nk.z - 0.08, nk.z - 0.05, p.z))     # Kragen
        side = sm(0.13, 0.16, lat) * max(0.0, 1 - abs(p.y - nk.y) / 0.03) * sm(nk.z - 0.1, nk.z - 0.14, p.z)
        c = mixc(c, JER_D, 0.8 * side)                                                            # Seitennaht
        c = mixc(c, JER_D, sm(sp.z - 0.13, sp.z - 0.17, p.z))                                    # Saum
        for s in 'LR':
            d = (p - wr[s]).length
            c = mixc(c, FERN, sm(0.03, 0.04, d) * (1 - sm(0.055, 0.065, d)))                       # Farnstreifen
            c = mixc(c, JER_D, sm(0.04, 0.032, d))                                                 # Bündchen
        return c
    return f


def shorts_color(J):
    hc = J['Spine'][0]

    def f(p):
        if p.z > hc.z + 0.04:
            return SHO_D                                                        # Bund
        for s, sx in (('L', -1), ('R', 1)):
            hip, kn = J['Thigh' + s][0], J['Shin' + s][0]
            if abs(p.x - hip.x) < 0.2:
                d = kn - hip
                t = (p - hip).dot(d) / d.length_squared
                if t > 0.78:
                    return SHO_D                                                # Saum
                q = p - hip - d * t
                if 0.25 < t < 0.55 and q.x * sx > 0.07 and abs(q.y) < 0.06:
                    return SHO_D if abs(q.y) > 0.05 or abs(t - 0.25) < 0.02 else SHO   # Beintasche
        return SHO
    return f


def body_color(J):
    nk = J['Neck'][0]

    def f(p):
        if p.z > nk.z - 0.01 and abs(p.x - nk.x) < 0.08:
            return SKIN
        # Rumpf und Arme dunkel wie ein Unterhemd (schaut am Saum durch), Beine wie Socken
        return JER_D if p.z > J['Spine'][0].z - 0.08 else SOCK
    return f


# ---------------------------------------------------------------- Simulation
def cloth(ob, arm, colliders, pin='pin', bend=0.6, mass=0.18):
    a = ob.modifiers.new('Arm', 'ARMATURE')
    a.object = arm
    c = ob.modifiers.new('Cloth', 'CLOTH')
    s = c.settings
    s.quality, s.mass, s.air_damping = 12, mass, 2.0
    s.tension_stiffness = s.compression_stiffness = 18
    s.shear_stiffness, s.bending_stiffness = 6, bend
    s.tension_damping = s.compression_damping = 6
    s.vertex_group_mass = pin
    s.pin_stiffness = 2.0
    cs = c.collision_settings
    cs.collision_quality, cs.distance_min = 5, 0.008
    cs.use_self_collision, cs.self_distance_min = True, 0.005
    cs.collection = colliders
    c.point_cache.frame_start, c.point_cache.frame_end = 1, FRAMES_END
    return c


def collider(ob, arm, coll):
    a = ob.modifiers.new('Arm', 'ARMATURE')
    a.object = arm
    ob.modifiers.new('Coll', 'COLLISION')
    ob.collision.thickness_outer, ob.collision.cloth_friction = 0.012, 8
    coll.objects.link(ob)


def weights_from(src, dst):
    activate(src)
    dst.select_set(True)
    bpy.context.view_layer.objects.active = src
    bpy.ops.object.data_transfer(data_type='VGROUP_WEIGHTS', use_create=True, vert_mapping='POLYINTERP_NEAREST',
                                 layers_select_src='ALL', layers_select_dst='NAME')


def build_clothed(rider):
    """Körper, Trikot und Shorts in Fahrhaltung (Weltlage), jeweils mit Knochengewichten nach Namen."""
    sc = bpy.context.scene
    arm, J = sim_armature(rider)
    Jh = {k: (v[0], v[1]) for k, v in J.items()}
    body = body_parts(Jh)
    jer = jersey_parts(Jh)
    sho = shorts_parts(Jh)
    nk, sp = Jh['Neck'][0], Jh['Spine'][0]
    cut(jer, [(nk + V(0, 0.01, -0.02), V(0, 0.15, 1), 0.13),
              (sp + V(0, 0, -0.19), V(0, 0, -1), 0.3)]
        + [(Jh['Hand' + s][0], (Jh['Hand' + s][0] - Jh['ForeArm' + s][0]), 0.09) for s in 'LR'])
    cut(sho, [(sp + V(0, 0, 0.06), V(0, 0, 1), 0.3)]
        + [(Jh['Thigh' + s][0] + (Jh['Shin' + s][0] - Jh['Thigh' + s][0]) * 0.8,
            Jh['Shin' + s][0] - Jh['Thigh' + s][0], 0.16) for s in 'LR'])
    paint(body, body_color(Jh))
    paint(jer, jersey_color(Jh))
    paint(sho, shorts_color(Jh))
    for ob in (jer, sho):
        activate(ob)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.cube_project(cube_size=1.0, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode='OBJECT')
    # Körpergewichte aus der Wärmeverteilung, Kleidung übernimmt sie vom Körper
    activate(body)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    body.modifiers.clear()
    body.parent = None
    weights_from(body, jer)
    weights_from(body, sho)
    pin_group(jer, [(nk + V(0, 0.01, -0.02), V(0, 0.15, 1), 0.13, 0.035)]
              + [(Jh['Hand' + s][0], Jh['Hand' + s][0] - Jh['ForeArm' + s][0], 0.09, 0.04) for s in 'LR']
              + [(sp + V(0, 0, -0.19), V(0, 0, -1), 0.3, 0.09)], hem=0.55)
    pin_group(sho, [(sp + V(0, 0, 0.06), V(0, 0, 1), 0.3, 0.045)])
    # Kollisionen: Körper für beide, Shorts-Hülle zusätzlich für das Trikot
    cb = bpy.data.collections.new('CollBody')
    cj = bpy.data.collections.new('CollJersey')
    sc.collection.children.link(cb)
    sc.collection.children.link(cj)
    proxy = sho.copy()
    proxy.data = sho.data.copy()
    proxy.name = 'ShortsProxy'
    proxy.modifiers.clear()
    collider(body, arm, cb)
    cj.objects.link(body)
    collider(proxy, arm, cj)
    cloth(sho, arm, cb, bend=6.0, mass=0.22)
    cloth(jer, arm, cj, bend=2.0, mass=0.16)
    sc.frame_start, sc.frame_end = 1, FRAMES_END
    for f in range(1, FRAMES_END + 1):
        sc.frame_set(f)
        if f % 10 == 0:
            print('STOFF Bild', f, flush=True)
    out = {}
    for ob, name in ((body, 'RiderBody'), (jer, 'RiderJersey'), (sho, 'RiderShorts')):
        out[name] = evaluated_copy(ob, name)
    tidy(out['RiderJersey'], 4, 0.55)
    tidy(out['RiderShorts'], 7, 0.55)
    tidy(out['RiderBody'], 0, 0.42)
    sc.frame_set(1)
    for ob in (body, jer, sho, proxy, arm):
        bpy.data.objects.remove(ob)
    for c in (cb, cj):
        bpy.data.collections.remove(c)
    return out


def tidy(ob, iters, ratio):
    """Feines Rauschen der Simulation glätten (Falten bleiben), dann ausdünnen."""
    if iters:
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        for _ in range(iters):
            bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.35, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm.to_mesh(ob.data)
        bm.free()
    if ratio < 1:
        d = ob.modifiers.new('Dec', 'DECIMATE')
        d.ratio = ratio
        activate(ob)
        bpy.ops.object.modifier_apply(modifier='Dec')


def cull_hidden(body, covers, reach=0.06, gap=0.012, push=2):
    """Körper unter Kleidung, Schonern und Schuhen: erst unter die Hülle drücken (mindestens gap Abstand), dann
    Flächen entfernen, die ganz verdeckt sind (Strahl entlang der Normale trifft eine Hülle). Der Rand der entfernten
    Fläche wird um zwei Ringe zurückgenommen, damit er unter dem Stoff liegt und nicht zerfranst sichtbar ist."""
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get()
    bvhs = [BVHTree.FromObject(ob, dg) for ob in covers]
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bm.normal_update()
    for v in bm.verts:
        for t in bvhs[:push]:   # nur unter Stoff drücken, nicht unter Schoner und Schuhe
            q, nq, _, _ = t.find_nearest(v.co, 0.06)
            if q is None:
                continue
            d = v.co - q
            a = d.dot(nq)
            lat = (d - nq * a).length
            if a > -gap and lat < 0.03:
                w = 1 - smoothstep(0.012, 0.03, lat)
                v.co -= v.normal * ((a + gap) * w)
    bm.normal_update()
    kill = set()
    for f in bm.faces:
        c, n = f.calc_center_median(), f.normal
        if any(t.ray_cast(c + n * 0.001, n, reach)[0] is not None for t in bvhs):
            kill.add(f)
    for _ in range(2):
        keep = {f for f in bm.faces if f not in kill}
        edge = {g for f in keep for v in f.verts for g in v.link_faces}
        kill -= edge
    bmesh.ops.delete(bm, geom=list(kill), context='FACES')
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bm.to_mesh(body.data)
    bm.free()


def smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def bake_ao(obs, distance=0.12, samples=48):
    """Umgebungsverdeckung je Ecke in die Farbe einrechnen (tiefe Falten werden dunkler)."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.device = 'CPU'
    if not sc.world:
        sc.world = bpy.data.worlds.new('W')
    sc.world.light_settings.distance = distance
    for ob in obs:
        me = ob.data
        ao = me.color_attributes.new('AO', 'FLOAT_COLOR', 'CORNER')
        me.color_attributes.active_color = ao
        activate(ob)
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        col = me.color_attributes['Col']
        for i, c in enumerate(col.data):
            a = ao.data[i].color[0]
            k = 0.35 + 0.65 * a
            c.color = (c.color[0] * k, c.color[1] * k, c.color[2] * k, 1.0)
        me.color_attributes.remove(me.color_attributes['AO'])
        me.color_attributes.active_color = me.color_attributes['Col']
        me.color_attributes.render_color_index = me.color_attributes.find('Col')
