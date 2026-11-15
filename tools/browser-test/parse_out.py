import sys,re,base64,json
# membaca hasil capture.html dari --dump-dom: baris autotest dan simpanan
t=sys.stdin.read(); m=re.search(r'<pre id="out">AUTO:(.*?):AUTOEND B64:(.*?):END</pre>',t,re.S)
if not m: print('TIDAK ADA KELUARAN'); sys.exit(1)
auto=m.group(1); save=base64.b64decode(m.group(2)).decode() if m.group(2) else ''
if len(sys.argv)>1 and save: open(sys.argv[1],'w').write(save)
d=json.loads(save) if save else None
print('auto:',auto[:100]); print('simpanan:', ('v%s mode=%s phase=%s laps=%s misi=%s bab=%s'%(d['version'],d['state']['mode'],d['state']['phase'],d['state']['tawaf']['laps'],d['state']['mission']['index'],d['state']['journey'])) if d else 'kosong')
