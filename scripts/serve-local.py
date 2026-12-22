"""Serve the source folder that contains this launcher."""
import errno
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

ROOT = Path(__file__).resolve().parent.parent


def create_server():
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    for port in range(4173, 4183):
        try:
            return ThreadingHTTPServer(("127.0.0.1", port), handler)
        except OSError as error:
            if error.errno != errno.EADDRINUSE:
                raise
    return ThreadingHTTPServer(("127.0.0.1", 0), handler)


def main():
    with create_server() as server:
        url = f"http://127.0.0.1:{server.server_port}/?scene=garden"
        print(f"万籁已启动。\n项目目录：{ROOT}\n试玩地址：{url}\n按 Control+C 可结束。", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
