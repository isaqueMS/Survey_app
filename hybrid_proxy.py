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

        normalized_path = self.path.replace("\\", "/")
        print(f"[Hybrid] === Request ===\nPath: {normalized_path}\nHeaders: {self.headers.get('Expo-Platform')} {self.headers.get('Expo-Protocol-Version')}", flush=True)
        
        public_host = f"localhost:{PORT}"

        # 1. Manifest / Handshake
        if normalized_path == "/" or normalized_path == "/manifest" or normalized_path == "/index.exp":
            try:
                req = urllib.request.Request(f"{METRO_URL}/")
                for k, v in self.headers.items():
                    if k.lower() not in ['host', 'connection']:
                        req.add_header(k, v)
                
                # Garantir expo-platform: android
                if 'expo-platform' not in [k.lower() for k in self.headers.keys()]:
                    req.add_header('expo-platform', 'android')

                with opener.open(req, timeout=10) as response:
                    body_bytes = response.read()
                    body = body_bytes.decode('utf-8')
                    
                    # 1. Trocar backslashes do Windows por forward slashes
                    new_body = body.replace("\\\\", "/").replace("\\", "/")
                    
                    # 2. Reescrita TOTAL de Host para localhost:8085 (Crucial para bypass de assinatura)
                    new_body = new_body.replace("127.0.0.1:8086", public_host)
                    new_body = new_body.replace("localhost:8086", public_host)
                    new_body = new_body.replace("127.0.0.1:8085", public_host)
                    
                    self.send_response(200)
                    added_content_type = False
                    for k, v in response.getheaders():
                        kl = k.lower()
                        # REMOVER ASSINATURA e headers de integridade
                        if kl in ['expo-signature', 'expo-manifest-signature', 'expo-sfv-version']:
                            continue
                        if kl == 'content-type':
                            self.send_header(k, 'application/expo+json; charset=utf-8')
                            added_content_type = True
                            continue
                        if kl not in ['content-length', 'transfer-encoding', 'connection']:
                            self.send_header(k, v)
                    
                    if not added_content_type:
                        self.send_header('Content-Type', 'application/expo+json; charset=utf-8')
                    
                    res_bytes = new_body.encode('utf-8')
                    self.send_header('Content-Length', str(len(res_bytes)))
                    self.send_header('Connection', 'close')
                    self.end_headers()
                    self.wfile.write(res_bytes)
                    print(f"[Hybrid] Manifest served STRICT-LOCALHOST UNSIGNED.", flush=True)
                    return
            except Exception as e:
                print(f"[Hybrid] Metro manifest fetch failed ({e})", flush=True)
                self.send_error(502, f"Metro unreachable: {e}")
                return
        
        # 2. Bundle / Assets
        retries = 3
        while retries > 0:
            try:
                target_url = f"{METRO_URL}{normalized_path}"
                req = urllib.request.Request(target_url)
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
                    print(f"[Hybrid] Proxy OK: {normalized_path} ({total_sent} bytes)", flush=True)
                    return
            except Exception as e:
                print(f"[Hybrid] Attempt failed for {normalized_path}: {e}", flush=True)
                retries -= 1
                if retries > 0: time.sleep(0.5)
                else: self.send_error(502, f"Metro unreachable: {e}")

socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("0.0.0.0", PORT), HybridHandler) as httpd:
    print(f"[Hybrid] DYNAMIC HOST REWRITE ACTIVE - Port {PORT} -> Metro 8086", flush=True)
    httpd.serve_forever()
