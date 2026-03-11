import http.server
import socketserver
import os
import json

PORT = 8085
DIRECTORY = "dist"

class ExpoHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        print(f"[Python] Request for: {self.path}", flush=True)
        
        # Expo Go SDK 51+ Manifest (Classic style for max compatibility)
        if self.path == "/" or self.path == "/manifest" or self.path == "/index.exp":
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('expo-protocol-version', '0')
            self.send_header('expo-sdk-version', '51.0.0')
            self.end_headers()
            
            # Find the actual bundle filename from the dist folder
            js_dir = "dist/_expo/static/js/android"
            js_files = [f for f in os.listdir(js_dir) if f.endswith('.js')]
            bundle_name = js_files[0] if js_files else "index.bundle"
            
            # Porta 8085 eh o que vamos reverter no adb
            manifest = {
                "name": "SGTO",
                "slug": "SGTO",
                "version": "1.0.1",
                "sdkVersion": "51.0.0",
                "bundleUrl": f"http://127.0.0.1:8085/_expo/static/js/android/{bundle_name}",
                "packagerOpts": {"dev": True},
                "id": "@anonymous/SGTO",
                "isVerified": True,
                "loadingMethod": "paged"
            }
            dump = json.dumps(manifest)
            print(f"[Python] Serving manifest: {dump}", flush=True)
            self.wfile.write(dump.encode())
            return

        # Simple manual routing for assets if SimpleHTTPRequestHandler misses them
        if self.path.startswith("/assets") or self.path.startswith("/_expo"):
            file_path = os.path.join(DIRECTORY, self.path.lstrip("/"))
            if os.path.exists(file_path) and os.path.isfile(file_path):
                self.send_response(200)
                if file_path.endswith(".js"):
                    self.send_header('Content-type', 'application/javascript')
                self.end_headers()
                with open(file_path, 'rb') as f:
                    self.wfile.write(f.read())
                return

        return super().do_GET()

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()

# Permitir reuso do endereco se o script rodar varias vezes
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("127.0.0.1", PORT), ExpoHandler) as httpd:
    print(f"[Python] Expo Mock Server em http://127.0.0.1:{PORT}", flush=True)
    httpd.serve_forever()
