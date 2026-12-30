"""bangun.py <S> <dunia> <keluar.blend> <sorot> <lampu> [jumlah tawaf]: panggang jamaah, muat dunia, simpan .blend siap render"""
import sys, time, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); T = time.time()
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from dunia import *; from orang import *
S, d, out, sorot, lampu = sys.argv[1:6]; n = int(sys.argv[6]) if len(sys.argv) > 6 else 0
O = Orang(f'{S}/orang/manusia.blend')
for i in range(len(LOOKS)):
    for f in range(FASE): O.pose_mesh(i, 'WalkR', f / FASE)
    for f in (0, 5): O.pose_mesh(i, 'Idle', f / FASE)
print('panggang', time.time() - T, flush=True)
Dunia(f'{S}/dunia/{d}', sorot=float(sorot), lampu=float(lampu)); print('dunia', time.time() - T, flush=True)
if n: Tawaf(O, n, -4.9).ke(0)
print('orang', time.time() - T, flush=True)
bpy.ops.wm.save_as_mainfile(filepath=out, compress=False); print('simpan', time.time() - T, flush=True)
