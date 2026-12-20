"""ztd-bake.js が書き出した2倍の絵を半分に縮めて、256色のPNGで保存する（pngquant がなくても動くようにPILで減色）。
使い方: python3 ztd-pack.py /tmp/ztd-raw ../js/games/ztd"""
import sys, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
for f in sorted(os.listdir(src)):
    if not f.endswith('.png'): continue
    im = Image.open(os.path.join(src, f)).convert('RGBA')
    im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    q = im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    out = os.path.join(dst, f); q.save(out, optimize=True)
    print(f, im.size, os.path.getsize(out))
