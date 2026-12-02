"""Bake the four tileable finishes for expedition props. Requires Pillow and NumPy."""
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image
from material_tiles import stitch, as_image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1] / 'public/models/tidecliff'
OUT = ROOT / 'worksite'
SOURCE = HERE / 'worksite-source.jpg'
NAMES = ['bamboo', 'iron', 'limestone', 'copper']


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def bake(name, source):
    tile = stitch(stitch(source).transpose(1, 0, 2)).transpose(1, 0, 2)
    color = as_image(tile).resize((512, 512), Image.Resampling.LANCZOS)
    color.save(OUT / (name + '-color.jpg'), quality=88, optimize=True, subsampling=0)
    r, g, b = np.asarray(color.resize((256, 256), Image.Resampling.LANCZOS), dtype=float).transpose(2, 0, 1)/255
    lum = .2126*r + .7152*g + .0722*b
    if name == 'bamboo':
        rough = .69 + (lum.mean()-lum)*.41
        metal = np.zeros_like(lum)
        height = lum * .73
    elif name == 'limestone':
        rough = .84 + (lum.mean()-lum)*.5
        metal = np.zeros_like(lum)
        height = lum * 1.35
    elif name == 'iron':
        rust = np.clip(((r-b) / np.maximum(.18, r) - .16)*2.1, 0, 1)
        rough = .48 + .43*rust + .12*(lum.mean()-lum)
        metal = .87 - .84*rust
        height = .70*lum + .05*rust
    else:
        bare = np.clip((r-g+.015)*7, 0, 1)
        rough = .83 - .36*bare + .14*(lum.mean()-lum)
        metal = .10 + .83*bare
        height = lum*.75 - .05*bare
    dx = (np.roll(height, -1, axis=1)-np.roll(height, 1, axis=1))/2
    dy = (np.roll(height, -1, axis=0)-np.roll(height, 1, axis=0))/2
    normal = np.stack([-dx*2.0, -dy*2.0, np.ones_like(dx)], axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    as_image((normal+1)*127.5).save(OUT / (name+'-normal.jpg'), quality=95, optimize=True, subsampling=0)
    orm = as_image(np.stack([np.ones_like(lum), rough, metal], axis=-1)*255)
    orm.resize((128, 128), Image.Resampling.BOX).save(OUT / (name+'-mr.png'), optimize=True)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    sheet = Image.open(SOURCE).convert('RGB')
    size = sheet.width // 2
    for i, name in enumerate(NAMES):
        x, y = i%2*size, i//2*size
        block = sheet.crop((x+4, y+4, x+size-4, y+size-4))
        bake(name, np.asarray(block, dtype=float))
    print(json.dumps({p.name:sha(p) for p in sorted(OUT.iterdir()) if p.suffix in ('.jpg','.png')}, indent=2))
