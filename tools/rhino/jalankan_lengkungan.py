#! python3
# Menjalankan lengkungan.py lewat Grasshopper 1 di Rhino 9 (Windows), tanpa menyentuh kanvas. Rhino harus terbuka:
#
#   & "C:\Program Files\Rhino 9\System\RhinoCode.exe" script "<repo>\tools\rhino\jalankan_lengkungan.py"
#
# Langkahnya: baca ukuran dari lengkungan.json, buat definisi Grasshopper (sembilan slider -> satu komponen Python 3), hitung tiap modul,
# lalu tulis out/<modul>.json (dibaca Blender), out/<modul>.3dm (untuk dilihat) dan lengkungan.gh (bisa dibuka dan digeser slidernya).
# Hasil atau pesan galat ditulis ke out/laporan.txt, karena RhinoCode tidak meneruskannya ke PowerShell.
import json
import os
import traceback

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True); lap = []
BATAS = {'bentang': (3, 14, 2), 'tinggi': (6, 20, 2), 'tebal': (.6, 3, 2), 'kaki': (.6, 2, 2), 'awal': (3, 12, 2), 'puncak': (5, 18, 2), 'batu': (.2, 1, 2), 'sel': (2, 6, 0), 'tingkat': (2, 5, 0)}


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
    comp = buat.Invoke(None, System.Array[System.Object](['Lengkungan', open(os.path.join(HERE, 'lengkungan.py'), encoding='utf8').read(), None, True]))
    PV = tipe('ScriptVariableParam')
    def param(n):
        ctor = [c for c in PV.GetConstructors() if c.GetParameters().Length == 1 and c.GetParameters()[0].ParameterType.Name == 'String'][0]
        q = ctor.Invoke(System.Array[System.Object]([n])); q.CreateAttributes(); return q
    for n in BATAS: comp.Params.RegisterInputParam(param(n))
    for n in ('permukaan', 'data'): comp.Params.RegisterOutputParam(param(n))
    comp.VariableParameterMaintenance(); comp.Params.OnParametersChanged(); comp.CreateAttributes()
    doc = G.Kernel.GH_Document(); comp.Attributes.Pivot = System.Drawing.PointF(420, 160); doc.AddObject(comp, False); geser = {}
    inp = {q.Name: q for q in comp.Params.Input}
    for i, (n, (a, b, k)) in enumerate(BATAS.items()):
        s = G.Kernel.Special.GH_NumberSlider(); s.CreateAttributes(); s.NickName = n; s.Attributes.Pivot = System.Drawing.PointF(40, 40 + i * 26)
        s.Slider.DecimalPlaces = k; s.Slider.Minimum = dec(a); s.Slider.Maximum = dec(b); doc.AddObject(s, False); inp[n].AddSource(s); geser[n] = s
    doc.Enabled = True
    for modul, p in json.load(open(os.path.join(HERE, 'lengkungan.json'), encoding='utf8'))['modul'].items():
        for n, v in p.items(): geser[n].SetSliderValue(dec(v))
        doc.NewSolution(True)
        salah = [str(m) for m in comp.RuntimeMessages(G.Kernel.GH_RuntimeMessageLevel.Error)]
        if salah: raise RuntimeError(modul + ': ' + '; '.join(salah))
        keluar = {q.Name: list(q.VolatileData.AllData(True)) for q in comp.Params.Output}
        teks = keluar['data'][0].Value; open(os.path.join(OUT, modul + '.json'), 'w', encoding='utf8', newline='\n').write(teks)
        f = Rhino.FileIO.File3dm(); f.Settings.ModelUnitSystem = Rhino.UnitSystem.Meters
        for g in keluar['permukaan']: f.Objects.AddBrep(g.Value)
        f.Write(os.path.join(OUT, modul + '.3dm'), 8)
        lap.append('%s: %d permukaan, %d huruf data' % (modul, len(keluar['permukaan']), len(teks)))
        if modul == 'lengkungan': G.Kernel.GH_DocumentIO(doc).SaveQuiet(os.path.join(HERE, 'lengkungan.gh'))
    lap.append('SELESAI Rhino %s' % Rhino.RhinoApp.Version)


try: main()
except Exception: lap.append(traceback.format_exc())
open(os.path.join(OUT, 'laporan.txt'), 'w', encoding='utf8').write('\n'.join(lap))
