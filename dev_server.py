"""
Dönerci Usta - Vite / esbuild Geliştirme Sunucusu Başlatıcısı (dev_server.py)
Standart Vite / esbuild geliştirme sunucusunu http://localhost:5173 adresinde başlatır.
"""

import os
import subprocess
import sys

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))


def main():
    env = os.environ.copy()
    node_dir = r"C:\Program Files\nodejs"
    if os.path.exists(node_dir) and node_dir not in env.get("PATH", ""):
        env["PATH"] = node_dir + os.pathsep + env.get("PATH", "")

    vite_bin = os.path.join(ROOT_DIR, 'node_modules', '.bin', 'vite.cmd' if os.name == 'nt' else 'vite')
    print("Vite / esbuild gelistirme sunucusu baslatiliyor (http://localhost:5173)...")
    subprocess.run([vite_bin, '--port', '5173'], cwd=ROOT_DIR, env=env, check=True)


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
