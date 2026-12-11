#!/usr/bin/env python3
"""Aperçu local isolé du même index.html, sans configuration ni appel Supabase.
Aucun changement des scripts Auth, SQL ou service worker sur disque.
"""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
import re
import sys

ROOT = Path(__file__).resolve().parent
ALLOWED = {'index.html','tri.css','tri-core.js','tri-ui.js','favicon.svg','logo-light.svg','logo.svg'}
FONTS = {'BarlowCondensed-SemiBold.ttf','BarlowCondensed-Bold.ttf','SourceSans3-Regular.ttf','SourceSans3-SemiBold.ttf'}
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path.lstrip('/') or 'index.html'
        if path == 'index.html' and 'demo' not in urlsplit(self.path).query.split('&'):
            self.send_response(302); self.send_header('Location','/?demo'); self.end_headers(); return
        if path not in ALLOWED and not (path.startswith('tri-fonts/') and path.split('/')[-1] in FONTS and path.count('/') == 1):
            self.send_error(404); return
        data = (ROOT/path).read_bytes()
        if path == 'index.html':
            s = data.decode()
            s = re.sub(r'<script src="(?:config.js|https:[^"]+)"[^>]*></script>', '', s)
            s = re.sub(r'<link[^>]+(?:https://fonts\.|manifest|apple-touch-icon)[^>]*>', '', s)
            s = s.replace('if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});','// Aperçu local : pas de service worker.')
            css = ''
            for family,weight,filename in [('Barlow Condensed',600,'BarlowCondensed-SemiBold.ttf'),('Barlow Condensed',700,'BarlowCondensed-Bold.ttf'),('Source Sans 3',400,'SourceSans3-Regular.ttf'),('Source Sans 3',600,'SourceSans3-SemiBold.ttf')]:
                css += f'@font-face{{font-family:"{family}";font-weight:{weight};src:url("tri-fonts/{filename}") format("truetype");font-display:swap}}'
            s = s.replace('</head>','<style>'+css+'</style></head>')
            data = s.encode()
        self.send_response(200)
        self.send_header('Content-Type',self.guess_type(path)+'; charset=utf-8' if not path.endswith('.ttf') else 'font/ttf')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data))); self.end_headers(); self.wfile.write(data)
    def log_message(self, *args): pass
if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv)>1 else 8768
    server = ThreadingHTTPServer(('127.0.0.1',port),Handler)
    print(f'Veille INFRA locale : http://127.0.0.1:{port}/?demo', flush=True)
    if '--open' in sys.argv:
        import threading, webbrowser
        threading.Timer(0.3, lambda: webbrowser.open(f'http://127.0.0.1:{port}/?demo')).start()
    server.serve_forever()
