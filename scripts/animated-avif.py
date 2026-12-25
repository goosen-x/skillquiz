#!/usr/bin/env python3
"""Анимированный WebP → анимированный AVIF с прозрачностью (в 6–14 раз легче).

python3 scripts/animated-avif.py public/images/figures/knot.webp public/images/figures/knot.avif 384

Нужны Pillow и ffmpeg с libaom. Опорный кадр стоит каждые 8: Safari расшифровывает каждый кадр заново от опорного,
с одним опорным кадром на весь ролик он показывает 15 кадров в секунду вместо 30.
"""
import os
import subprocess
import sys

from PIL import Image

src, dst, width = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = Image.open(src)
height = round(im.height * width / im.width / 2) * 2
raw, total = dst + '.raw', 0
with open(raw, 'wb') as f:
    for i in range(im.n_frames):
        im.seek(i)
        im.load()
        total += im.info['duration']
        # RGBa: цвет умножен на прозрачность, поэтому при уменьшении края не темнеют
        frame = im.convert('RGBA').convert('RGBa').resize((width, height), Image.LANCZOS)
        f.write(frame.convert('RGBA').tobytes())

av1 = lambda n, crf: [f'-c:v:{n}', 'libaom-av1', f'-crf:v:{n}', str(crf), f'-b:v:{n}', '0', f'-cpu-used:v:{n}', '5', f'-g:v:{n}', '8']
subprocess.run(
    ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{width}x{height}']
    + ['-r', str(round(im.n_frames * 1000 / total)), '-i', raw, '-filter_complex']
    + ['[0:v]split[a][b];[a]format=gbrp,scale=out_color_matrix=bt709:out_range=pc,format=yuv420p[c];[b]alphaextract,format=gray[m]']
    + ['-map', '[c]', '-map', '[m]', *av1(0, 38), *av1(1, 42)]
    + ['-color_range', 'pc', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-loop', '0', dst],
    check=True,
)
os.remove(raw)
print(dst, os.path.getsize(dst) // 1024, 'КБ')
