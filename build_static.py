"""
Dönerci Usta - Vite / esbuild Üretim Derleyicisi (build_static.py)
Standart TypeScript (tsc --noEmit) tip kontrolü ve Vite / esbuild üretim derlemesini
çalıştırarak GitHub Pages (/docs) altında yayınlanacak optimize statik siteyi üretir.
"""

import os
import subprocess
import sys

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
DOCS_DIR = os.path.join(ROOT_DIR, 'docs')


def build():
    env = os.environ.copy()
    node_dir = r"C:\Program Files\nodejs"
    if os.path.exists(node_dir) and node_dir not in env.get("PATH", ""):
        env["PATH"] = node_dir + os.pathsep + env.get("PATH", "")

    tsc_bin = os.path.join(ROOT_DIR, 'node_modules', '.bin', 'tsc.cmd' if os.name == 'nt' else 'tsc')
    vite_bin = os.path.join(ROOT_DIR, 'node_modules', '.bin', 'vite.cmd' if os.name == 'nt' else 'vite')

    print("1/2 TypeScript tip kontrolu (tsc --noEmit) calistiriliyor...")
    subprocess.run([tsc_bin, '--noEmit'], cwd=ROOT_DIR, env=env, check=True)

    print("2/2 Vite / esbuild uretim derlemesi (vite build -> docs/) calistiriliyor...")
    subprocess.run([vite_bin, 'build'], cwd=ROOT_DIR, env=env, check=True)

    nojekyll_path = os.path.join(DOCS_DIR, '.nojekyll')
    with open(nojekyll_path, 'w', encoding='utf-8') as f:
        f.write('')

    print("Statik web sitesi Vite / esbuild ile basariyla derlendi: docs/")


if __name__ == '__main__':
    try:
        build()
    except subprocess.CalledProcessError as err:
        sys.exit(err.returncode)
