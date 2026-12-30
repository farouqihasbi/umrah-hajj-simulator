"""peladen berkas out/ untuk uji: alamat tanpa akhiran (/app) dilayani dari app.html, sama seperti di Vercel"""
import http.server, os, sys
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = super().translate_path(path); return p + '.html' if not os.path.exists(p) and os.path.exists(p + '.html') else p
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('', int(sys.argv[1])), lambda *a, **k: H(*a, directory=sys.argv[2], **k)).serve_forever()
