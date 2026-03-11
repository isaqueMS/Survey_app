import http.server
import socketserver
import urllib.request
import os
import json
import time

os.environ["no_proxy"] = "localhost,127.0.0.1,10.0.2.2"
os.environ["HTTP_PROXY"] = ""
os.environ["HTTPS_PROXY"] = ""

METRO_URL = "http://127.0.0.1:8086"
PORT = 8085

class HybridHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        print(f"[Hybrid] {format % args}", flush=True)

    def do_GET(self):
        proxy_support = urllib.request.ProxyHandler({})
        opener = urllib.request.build_opener(proxy_support)
        urllib.request.install_opener(opener)

        print(f"[Hybrid] Request: {self.path} (from {self.client_address})", flush=True)
        
        # Detectar o host publico que o emulador está usando
        public_host = self.headers.get('Host', f"127.0.0.1:{PORT}")

        # 1. Manifest / Handshake
        if self.path == "/" or self.path == "/manifest" or self.path == "/index.exp":
            try:
                req = urllib.request.Request(f"{METRO_URL}/")
                for k, v in self.headers.items():
                    if k.lower() not in ['host', 'connection']:
                        req.add_header(k, v)
                
                with opener.open(req, timeout=10) as response:
                    body = response.read().decode('utf-8')
                    # REESCRITA DINÁMICA: Trocar Metro (8086) pelo host que o emulador usou (8085)
                    new_body = body.replace("127.0.0.1:8086", public_host)
                    new_body = new_body.replace("localhost:8086", public_host)
                    
                    self.send_response(200)
                    for k, v in response.getheaders():
                        if k.lower() not in ['content-length', 'transfer-encoding', 'connection']:
                            self.send_header(k, v)
                    
                    res_bytes = new_body.encode('utf-8')
                    self.send_header('Content-Length', str(len(res_bytes)))
                    self.send_header('Connection', 'close')
                    self.end_headers()
                    self.wfile.write(res_bytes)
                    print(f"[Hybrid] Manifest rewritten with {public_host}.", flush=True)
                    return
            except Exception as e:
                print(f"[Hybrid] Metro manifest fetch failed ({e}), serving fallback...", flush=True)
                fallback = {
                    "name": "SGTO", "slug": "SGTO", "version": "1.0.1", "sdkVersion": "51.0.0",
                    "bundleUrl": f"http://{public_host}/index.bundle?platform=android&dev=true&minify=false",
                    "id": "@anonymous/SGTO", "isVerified": False, "loadingMethod": "paged", "packagerOpts": {"dev": True}
                }
                res_body = json.dumps(fallback).encode()
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(res_body)))
                self.send_header('Connection', 'close')
                self.end_headers()
                self.wfile.write(res_body)
                return
        
        # 2. Bundle / Assets
        retries = 3
        while retries > 0:
            try:
                req = urllib.request.Request(f"{METRO_URL}{self.path}")
                for k, v in self.headers.items():
                    if k.lower() not in ['host', 'connection']:
                        req.add_header(k, v)
                
                with opener.open(req, timeout=30) as response:
                    self.send_response(response.status)
                    for k, v in response.getheaders():
                        if k.lower() not in ['transfer-encoding', 'connection']:
                            self.send_header(k, v)
                    self.send_header('Connection', 'close')
                    self.end_headers()
                    
                    total_sent = 0
                    while True:
                        chunk = response.read(65536)
                        if not chunk: break
                        self.wfile.write(chunk)
                        total_sent += len(chunk)
                    print(f"[Hybrid] Proxy OK: {self.path} ({total_sent} bytes)", flush=True)
                    return
            except Exception as e:
                print(f"[Hybrid] Attempt failed for {self.path}: {e}", flush=True)
                retries -= 1
                if retries > 0: time.sleep(0.5)
                else: self.send_error(502, f"Metro unreachable: {e}")

socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("0.0.0.0", PORT), HybridHandler) as httpd:
    print(f"[Hybrid] DYNAMIC HOST REWRITE ACTIVE - Server on 0.0.0.0:{PORT} -> Metro 8086", flush=True)
    httpd.serve_forever()
