"""crowd-bake.js が書き出した2倍の絵を、半分に縮めて（ふちが滑らかになる）256色のPNGにしてゲームのフォルダへ保存する。
使い方: python3 crowd-pack.py /tmp/crowd-raw ../js/games/crowd   （pngquant が必要）"""
import sys, os, subprocess
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
for f in sorted(os.listdir(src)):
    if not f.endswith('.png'): continue
    im = Image.open(os.path.join(src, f)).convert('RGBA')
    im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    out = os.path.join(dst, f); im.save(out)
    subprocess.run(['pngquant', '--force', '--skip-if-larger', '--quality=70-95', '--speed=1', '--output', out, '256', out], check=False)
    print(f, im.size, os.path.getsize(out))
