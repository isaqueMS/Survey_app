import socket
import threading
import sys

def proxy_thread(client_socket, target_host, target_port):
    print(f"[Proxy] New connection from client", flush=True)
    target_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        target_socket.connect((target_host, target_port))
        print(f"[Proxy] Connected to target {target_host}:{target_port}", flush=True)
    except Exception as e:
        print(f"[Proxy] Failed to connect to target: {e}", flush=True)
        client_socket.close()
        return

    def forward(src, dst, label):
        try:
            while True:
                data = src.recv(4096)
                if not data:
                    print(f"[Proxy] {label} closed connection", flush=True)
                    break
                dst.sendall(data)
        except Exception as e:
            print(f"[Proxy] {label} error: {e}", flush=True)
        finally:
            src.close()
            dst.close()

    threading.Thread(target=forward, args=(client_socket, target_socket, "Client->Target"), daemon=True).start()
    threading.Thread(target=forward, args=(target_socket, client_socket, "Target->Client"), daemon=True).start()

def start_proxy(listen_port, target_host, target_port):
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(('127.0.0.1', listen_port))
    server.listen(5)
    print(f"[Proxy] Listening on {listen_port} -> {target_host}:{target_port}", flush=True)
    try:
        while True:
            client, addr = server.accept()
            proxy_thread(client, target_host, target_port)
    except KeyboardInterrupt:
        server.close()

if __name__ == "__main__":
    start_proxy(8085, '127.0.0.1', 8086)
