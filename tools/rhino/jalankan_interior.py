#! python3
# Menjalankan interior.py (modul interior Masjidil Haram) lewat Grasshopper 1 di Rhino 9 (Windows), tanpa menyentuh kanvas. Rhino harus terbuka:
#
#   & "C:\Program Files\Rhino 9\System\RhinoCode.exe" script "<repo>\tools\rhino\jalankan_interior.py"
#
# Langkahnya: baca ukuran dari interior.json, buat definisi Grasshopper (delapan belas slider -> satu komponen Python 3), hitung tiap modul,
# lalu tulis out/interior_<modul>.json (dibaca tools/blender/build_interior_haram.py), out/interior_<modul>.3dm (untuk dilihat) dan
# interior.gh (bisa dibuka dan digeser slidernya). Ukuran yang tidak ditulis di interior.json untuk sebuah modul dianggap 0.
# Hasil atau pesan galat ditulis ke out/laporan_interior.txt, karena RhinoCode tidak meneruskannya ke PowerShell.
import json
import os
import traceback

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True); lap = []
BATAS = {'jenis': (1, 67, 0), 'bentang': (0, 40, 2), 'tinggi': (0, 20, 2), 'tebal': (0, 4, 2), 'kaki': (0, 2, 2), 'awal': (0, 12, 2), 'puncak': (0, 26, 2), 'batu': (0, 1, 2), 'pelipit': (0, 18, 2),
         'sayap': (0, 3, 2), 'dalam': (0, 8, 2), 'pilar': (0, 1, 0), 'sel': (0, 8, 0), 'tingkat': (0, 5, 0), 'garis': (0, 16, 2), 'gantung': (0, 16, 2), 'lengan': (0, 40, 0), 'gaya': (0, 2, 0)}


def main():
    import clr
    import Rhino
    import System
    Rhino.RhinoApp.GetPlugInObject('Grasshopper').RunHeadless()
    clr.AddReference('Grasshopper'); import Grasshopper as G
    asm = [a for a in System.AppDomain.CurrentDomain.GetAssemblies() if a.GetName().Name == 'RhinoCodePluginGH'][0]
    tipe = lambda n: [t for t in asm.GetTypes() if t.Name == n][0]
    dec = lambda v: System.Decimal(float(v))
    buat = [m for m in tipe('Python3Component').GetMethods() if m.Name == 'Create' and m.GetParameters().Length == 4][0]
    comp = buat.Invoke(None, System.Array[System.Object](['Interior', open(os.path.join(HERE, 'interior.py'), encoding='utf8').read(), None, True]))
    PV = tipe('ScriptVariableParam')
    def param(n):
        ctor = [c for c in PV.GetConstructors() if c.GetParameters().Length == 1 and c.GetParameters()[0].ParameterType.Name == 'String'][0]
        q = ctor.Invoke(System.Array[System.Object]([n])); q.CreateAttributes(); return q
    for n in BATAS: comp.Params.RegisterInputParam(param(n))
    for n in ('permukaan', 'data'): comp.Params.RegisterOutputParam(param(n))
    comp.VariableParameterMaintenance(); comp.Params.OnParametersChanged(); comp.CreateAttributes()
    doc = G.Kernel.GH_Document(); comp.Attributes.Pivot = System.Drawing.PointF(420, 220); doc.AddObject(comp, False); geser = {}
    inp = {q.Name: q for q in comp.Params.Input}
    for i, (n, (a, b, k)) in enumerate(BATAS.items()):
        s = G.Kernel.Special.GH_NumberSlider(); s.CreateAttributes(); s.NickName = n; s.Attributes.Pivot = System.Drawing.PointF(40, 30 + i * 24)
        s.Slider.DecimalPlaces = k; s.Slider.Minimum = dec(a); s.Slider.Maximum = dec(b); doc.AddObject(s, False); inp[n].AddSource(s); geser[n] = s
    doc.Enabled = True
    for modul, p in json.load(open(os.path.join(HERE, 'interior.json'), encoding='utf8'))['modul'].items():
        luar = [n for n, v in p.items() if not BATAS[n][0] <= v <= BATAS[n][1]]                    # slider memotong nilai di luar batasnya tanpa pesan
        if luar: raise ValueError(modul + ': di luar batas slider: ' + ', '.join(luar))
        for n in BATAS: geser[n].SetSliderValue(dec(p.get(n, 0)))
        doc.NewSolution(True)
        salah = [str(m) for m in comp.RuntimeMessages(G.Kernel.GH_RuntimeMessageLevel.Error)]
        if salah: raise RuntimeError(modul + ': ' + '; '.join(salah))
        keluar = {q.Name: list(q.VolatileData.AllData(True)) for q in comp.Params.Output}
        teks = keluar['data'][0].Value; tuju = os.path.join(OUT, 'interior_' + modul + '.json')
        if os.path.exists(tuju) and open(tuju, encoding='utf8').read() == teks: lap.append(modul + ': tidak berubah'); continue       # .3dm berisi tanggal, jadi tidak ditulis ulang percuma
        open(tuju, 'w', encoding='utf8', newline='\n').write(teks)
        f = Rhino.FileIO.File3dm(); f.Settings.ModelUnitSystem = Rhino.UnitSystem.Meters
        for g in keluar['permukaan']: f.Objects.AddBrep(g.Value)
        f.Write(os.path.join(OUT, 'interior_' + modul + '.3dm'), 8)
        lap.append('%s: %d permukaan, %d huruf data' % (modul, len(keluar['permukaan']), len(teks)))
    G.Kernel.GH_DocumentIO(doc).SaveQuiet(os.path.join(HERE, 'interior.gh'))
    lap.append('SELESAI Rhino %s' % Rhino.RhinoApp.Version)


try: main()
except Exception: lap.append(traceback.format_exc())
open(os.path.join(OUT, 'laporan_interior.txt'), 'w', encoding='utf8').write('\n'.join(lap))
