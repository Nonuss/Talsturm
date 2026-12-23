# Rad der anderen Fahrer und Gäste (v28): das Rad aus blender_bike.py in drehbaren Teilen (Rahmen, zwei Räder, Kurbel),
# ausgedünnt für nah und grob für fern. Punkte P_* bleiben als Leer-Objekte.
# Aufruf: Blender -b --factory-startup -P tools/blender_mitrad.py -- public/models/mitrad.glb
import os
import sys
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blender_kit import export_glb, count_tris  # noqa: E402
import blender_bike as bb  # noqa: E402
import blender_raeder as raeder  # noqa: E402

OUT = sys.argv[sys.argv.index('--') + 1]
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
obs, _ = bb.build_bike()
# Rahmen, Hinterbau und Dämpfer wie beim Enduro aus dem Laden (v34), Feder in Ruhelänge an ihrem Platz
for o in [o for o in obs if o.name in ('Frame', 'Swingarm', 'ShockBody', 'ShockShaft')]:
    bpy.data.objects.remove(o)
F, P = raeder.FORMEN['enduro'], raeder.aufbau('enduro')
farn, raeder.FERN = raeder.FERN, bb.PAINTC   # Rahmen einfarbig: Streifen fransen beim Ausdünnen aus
raeder.frame(F, P)
raeder.FERN = farn
raeder.swingarm(F, P)
feder = raeder.shock(F, P)[-1]
feder.location = P['COIL'][0]
feder.rotation_mode = 'QUATERNION'
feder.rotation_quaternion = (P['COIL'][1] - P['COIL'][0]).to_track_quat('Z', 'X')
bpy.data.objects['P_ShockF'].location, bpy.data.objects['P_ShockS'].location = P['FM'], P['SM']
TEILE = {'Rahmen': ['Frame', 'Swingarm', 'ShockBody', 'ShockShaft', 'ShockCoil', 'ForkUpper', 'ForkLower', 'Cockpit'], 'RadV': ['WheelF', 'TireF'], 'RadH': ['WheelR', 'TireR'], 'Kurbel': ['Crank', 'PedalR', 'PedalL']}
ZIEL = {'Rahmen': (4600, 420), 'RadV': (1300, 150), 'RadH': (1300, 150), 'Kurbel': (420, 60)}
keep = [o for o in bpy.data.objects if o.type == 'EMPTY']
for name, parts in TEILE.items():
    sel = [o for o in bpy.data.objects if o.type == 'MESH' and o.name in parts]
    bpy.ops.object.select_all(action='DESELECT')
    for o in sel:
        o.select_set(True)
    bpy.context.view_layer.objects.active = sel[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    n = count_tris([ob])
    for k, z in enumerate(ZIEL[name]):
        c = ob.copy()
        c.data = ob.data.copy()
        c.name = name + ('' if k == 0 else '_L') + '_x'
        bpy.context.collection.objects.link(c)
        bpy.context.view_layer.objects.active = c
        d = c.modifiers.new('D', 'DECIMATE')
        d.ratio = min(1, z / n)
        bpy.ops.object.modifier_apply(modifier='D')
        keep.append(c)
    bpy.data.objects.remove(ob)
for o in keep:
    if o.type == 'MESH':
        o.name = o.name[:-2]
        o.data.name = o.name
        print(o.name, count_tris([o]))
for o in keep:
    if o.type == "EMPTY":
        o.empty_display_size = 0.05
export_glb(OUT)
