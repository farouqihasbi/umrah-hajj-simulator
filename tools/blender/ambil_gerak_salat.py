# Mengambil GERAKAN shalat dari berkas rujukan menjadi `gerak_salat.json` untuk build_human.py.
#   blender --background --factory-startup --python tools/blender/ambil_gerak_salat.py -- <muslim_prayer_islam_salah.glb>
# Rujukan: "MUSLIM PRAYER ISLAM SALAH" karya sameka, https://sketchfab.com/3d-models/muslim-prayer-islam-salah-eb0f80a7278243b4988b159fc957bbd5
# Lisensi CC BY 4.0. Yang diambil hanya letak sendi per waktu (diubah: diskala, disederhanakan, lalu dipindahkan ke rangka lain).
# Bentuk, wajah dan tekstur tokohnya TIDAK diambil, dan berkas GLB-nya tidak disimpan di repo.
#
# Isi JSON: `hz` contoh per detik; tiap jalur berisi satu baris per contoh, bilangan bulat per seribu.
# Sumbu sama dengan build_human.py: +x kiri tokoh, -y depan, +z atas; titik nol di lantai di antara kedua kaki.
import bpy, json, os, sys
import numpy as np
from mathutils import Quaternion

SRC = sys.argv[sys.argv.index('--') + 1]
HZ = 15
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps = 30
bpy.ops.import_scene.gltf(filepath=SRC)
sc = bpy.context.scene
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for o in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(o, do_unlink=True)   # tokohnya tidak dipakai
B = {b.name.split(':')[1].rsplit('_', 1)[0]: b.name for b in rig.data.bones if b.name.startswith('mixamorig:')}
W, upright = rig.matrix_world, Quaternion()


def at(n): return np.array(W @ rig.pose.bones[B[n]].head)


def turn(n):
    """putaran tulang dari sikap berdiri tegak menghadap depan, di sumbu dunia (w, x, y, z). `upright` membuang putaran tetap pose diam berkasnya"""
    p = rig.pose.bones[B[n]]
    return np.array((W @ p.matrix).to_quaternion() @ (W @ p.bone.matrix_local).to_quaternion().inverted() @ upright)


def unit(v): return v / np.linalg.norm(v)


rows, last = {}, {}


def put(k, v):
    if len(v) == 4:   # kuaternion: tandanya dijaga supaya tidak melompat
        if np.dot(last.get(k, (1, 0, 0, 0)), v) < 0: v = -v
        last[k] = v
    rows.setdefault(k, []).append([int(round(x * 1000)) for x in v])


for i in range(int(rig.animation_data.action.frame_range[1] / 30 * HZ) + 1):   # bingkai 0 = detik 0
    f = i * 30 / HZ; sc.frame_set(int(f), subframe=f - int(f)); bpy.context.view_layer.update()
    if not i: upright = Quaternion(turn('Hips')).inverted(); floor = np.array([0, 0, min(at('LeftToeBase')[2], at('RightToeBase')[2])]); scale = at('LeftUpLeg')[2] - floor[2]
    P = lambda n: (at(n) - floor) / scale   # satuan panjang: tinggi sendi paha saat berdiri
    put('pinggul', (P('LeftUpLeg') + P('RightUpLeg')) / 2); put('leher', P('Neck')); put('panggul_putar', turn('Hips')); put('kepala_putar', turn('Head'))
    for s, n in (('Left', 'L'), ('Right', 'R')):
        for k, b in (('lutut', 'Leg'), ('mata_kaki', 'Foot'), ('bola_kaki', 'ToeBase'), ('bahu', 'Arm'), ('siku', 'ForeArm'), ('pergelangan', 'Hand')): put(f'{k}_{n}', P(s + b))
        put(f'kaki_putar_{n}', turn(s + 'Foot'))
        jari = unit(P(s + 'HandMiddle1') - P(s + 'Hand')); put(f'arah_jari_{n}', jari)
        put(f'arah_telapak_{n}', unit(np.cross(jari, P(s + 'HandIndex1') - P(s + 'HandPinky1'))) * (1 if n == 'L' else -1))
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gerak_salat.json')
head = {'sumber': 'MUSLIM PRAYER ISLAM SALAH, sameka, https://sketchfab.com/3d-models/muslim-prayer-islam-salah-eb0f80a7278243b4988b159fc957bbd5', 'lisensi': 'CC BY 4.0',
        'perubahan': 'hanya letak sendi per waktu; diskala dan disederhanakan; tanpa bentuk, wajah, atau tekstur', 'hz': HZ, 'satuan': 'per seribu; panjang dibagi tinggi sendi paha saat berdiri'}
with open(out, 'w', encoding='utf-8', newline='\n') as h:
    h.write('{\n' + ''.join(f'{json.dumps(k)}: {json.dumps(v)},\n' for k, v in head.items()))
    h.write(',\n'.join(f'{json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in rows.items()) + '\n}\n')
print('GERAK', len(rows['pinggul']), 'contoh', f'{(len(rows["pinggul"]) - 1) / HZ:.1f}s', os.path.getsize(out), 'byte')
