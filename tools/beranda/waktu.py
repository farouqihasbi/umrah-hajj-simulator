"""waktu.py <S> <keluar> <siang|malam> [--kecil] [nama...]: foto Masjidil Haram pada tiap waktu, dan foto dekat"""
import sys, time, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import bpy
S, out, mode = sys.argv[1:4]; kecil = '--kecil' in sys.argv; TG = '--tegak' in sys.argv; UK = ((360, 640) if TG else (640, 400)) if kecil else ((720, 1280) if TG else (1440, 900)); pilih = [a for a in sys.argv[4:] if a[:2] != '--']
bpy.ops.wm.open_mainfile(filepath=f'{S}/haram_{mode}.blend'); import adegan as A; from orang import Tawaf
for m in bpy.data.materials:
    b = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
    if b and not b.inputs['Base Color'].is_linked:
        c = b.inputs['Base Color'].default_value
        if c[1] > .4 and c[0] < .05 and c[2] < .2 and 'lampu' not in m.name: b.inputs['Base Color'].default_value = (.03, .11, .08, 1)
T = Tawaf(None, 4200, -4.9); k = A.Kamera(); V = ((8, 66, 11), (-2, -60, 37), 18)
SIANG = {   # nama: (langit elev, rot, kuat, debu), kamera, ev, suhu
 'waktu-pagi': ((13, 78, .15, 2.5), V, -.25, 7200), 'waktu-siang': ((60, 170, .085, 1.2), V, -.35, 6500), 'waktu-sore': ((17, 288, .15, 3), V, -.25, 8000),
 'maqam': ((22, 70, .13, 2), ((17.5, 17, -2.9), (0, 0, 2.2), 26), -.2, 7200), 'hajar': ((26, 40, .12, 2), ((15.5, -4.2, -2.5), (6, .6, -2.0), 30), -.35, 7000),
 'kiswah': ((28, 60, .12, 2), ((15, 8.5, 1.5), (3.5, 3.5, 4.6), 34), -.25, 7000), 'atas': ((30, 285, .12, 2), ((1, 14, 62), (0, 0, -5), 28), -.4, 7600)}
MALAM = {   # nama: ufuk, puncak, kuat sorot, ev
 'waktu-subuh': ((.20, .16, .20), (.018, .032, .10), 34000, .25), 'waktu-magrib': ((.62, .27, .14), (.075, .07, .19), 26000, .05), 'waktu-isya': ((.035, .035, .06), (.004, .007, .02), 36000, .1), 'waktu-malam': ((.018, .02, .034), (.002, .003, .009), 36000, .0)}
if TG:   # pandangan khusus layar HP
    V = ((6, 62, 9), (-3, -60, 44), 21)
    for n_ in SIANG:
        q = list(SIANG[n_]); q[1] = {'maqam': ((18, 15.5, -3), (0, 0, 4), 25), 'hajar': ((17.5, -6, -2.6), (5.2, -.5, 3), 27), 'atas': ((1, 14, 74), (0, 0, -5), 30), 'kiswah': q[1]}.get(n_, V); SIANG[n_] = tuple(q)
A.setel(*UK, 10 if kecil else 14); v = bpy.context.scene.view_settings; v.use_white_balance = True
L = []
if mode == 'malam':
    for a in range(0, 360, 45): x, y = 58 * math.cos(math.radians(a)), 58 * math.sin(math.radians(a)); L.append(A.sorot((x, y, 32), (x * .2, y * .2, -4.9), 1, sudut=78, warna=(1, .95, .87)))
    m = bpy.data.lights.new('kota', 'SUN'); m.energy = 2.6; m.color = (1, .74, .45); m.angle = .3; mo = bpy.data.objects.new('kota', m); bpy.context.scene.collection.objects.link(mo); mo.rotation_euler = (math.radians(100), 0, math.radians(172))   # cahaya kota pada menara
for n, d in (SIANG if mode == 'siang' else MALAM).items():
    if pilih and n not in pilih: continue
    if mode == 'siang': (e, r, b, db), (p, l, f), ev, suhu = d; A.langit(e, r, b, debu=db)
    else:
        uf, pu, w, ev = d; (p, l, f), suhu = V, 6500; A.langit(0, 0, 1, malam=(uf, pu))
        for o in L: o.data.energy = w
    v.exposure = ev; v.white_balance_temperature = suhu; T.ke(3, p); t = time.time(); k(p, l, f); A.potret(f'{out}/{n}.jpg'); print('R', n, time.time() - t, flush=True)
