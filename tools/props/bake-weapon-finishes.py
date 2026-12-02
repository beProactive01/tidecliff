"""Bake five 512-pixel material layers for the field equipment. Run from any directory.

Dependencies: numpy, Pillow and scipy. The image rows follow the runtime texture-array order.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

from material_tiles import as_image, stitch

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DOCK = ROOT / 'public/models/tidecliff/dock'
WORKSITE = ROOT / 'public/models/tidecliff/worksite'
OUTPUT = ROOT / 'public/textures/weapons'
SIZE = 512


def tile(image, quilt=False):
    if quilt:
        rgb = np.asarray(image, dtype=float)
        rgb = stitch(stitch(rgb).transpose(1, 0, 2)).transpose(1, 0, 2)
        image = as_image(rgb)
    return np.asarray(image.resize((SIZE, SIZE), Image.Resampling.LANCZOS), dtype=float)


def luma(rgb):
    return rgb @ [.2126, .7152, .0722]


def blur(values, radius):
    return gaussian_filter(values, radius, mode='wrap')


def smoothstep(low, high, values):
    t = np.clip((values - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def tint(rgb, average, contrast, chroma):
    light = luma(rgb)
    # Preserve local hue differences as well as the relative lightness of the photographed fibres.
    delta = rgb - light[..., None]
    return average + contrast * (light - light.mean())[..., None] + chroma * (delta - delta.mean((0, 1)))


def finish(color, relief, roughness):
    # relief is in texel widths. Image Y points down, tangent-space +Y points up.
    relief = blur(relief, .68)
    dx = (np.roll(relief, -1, 1) - np.roll(relief, 1, 1)) * .5
    dy = (np.roll(relief, -1, 0) - np.roll(relief, 1, 0)) * .5
    normal = np.stack([-dx, dy, np.ones_like(dx)], axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    # Quantize symmetrically around flat. The high-frequency fibres remain in the albedo.
    xy = 128 + 6 * np.round(normal[..., :2] * 127.5 / 6)
    z = 255 - 4 * np.round((1 - normal[..., 2]) * 127.5 / 4)
    alpha = 4 * np.round(np.clip(blur(roughness, .68), .1, .98) * 255 / 4)
    return as_image(color), as_image(np.dstack((xy, z, alpha)))


def wood():
    rgb = np.rot90(tile(Image.open(DOCK / 'timber-color.jpg').convert('RGB')))
    y = luma(rgb)
    color = tint(rgb, [153, 112, 72], .84, .56)
    pores = y - blur(y, 1.7)
    relief = .026 * blur(y, .65) + .011 * pores
    rough = .65 + np.clip((110 - y) / 255, -.15, .22) + .0008 * np.abs(pores)
    return finish(color, relief, rough)


def flint(rgb):
    y = luma(rgb)
    color = tint(rgb, [89, 100, 111], 1.10, .8)
    # Broad fracture hollows, curved ridges and chalky micro-inclusions catch light at different scales.
    relief = .14 * blur(y, 1.3) + .032 * (y - blur(y, 1.3))
    chips = smoothstep(13, 38, np.abs(y - blur(y, 4)))
    rough = .38 + .23 * chips + .14 * smoothstep(90, 153, y)
    return finish(color, relief, rough)


def cord():
    rgb = tile(Image.open(DOCK / 'rope-color.jpg').convert('RGB'))
    y = luma(rgb)
    v, u = np.mgrid[0:SIZE, 0:SIZE] / SIZE
    # Three crossing yarns around the circumference. The subtle wobble is periodic in both axes.
    phase = 2 * np.pi * (3 * u + 2 * v) + .14 * np.sin(2 * np.pi * (u - v))
    strand = (.5 + .5 * np.cos(phase)) ** .48
    fibres = y - blur(y, 4.5)
    color = tint(rgb, [162, 132, 86], .52, .57)
    color += (.36 * fibres + 25 * (strand - strand.mean()))[..., None]
    relief = strand * 8 + .028 * fibres + .012 * (blur(y, 1) - blur(y, 8))
    rough = .82 + .08 * (1 - strand) + np.clip(-fibres / 420, -.13, .1)
    return finish(color, relief, rough)


def enamel():
    paint = tile(Image.open(HERE / 'ferry-paint-source.jpg').convert('RGB'), quilt=True)
    iron = tile(Image.open(WORKSITE / 'iron-color.jpg').convert('RGB'))
    y, iron_y = luma(paint), luma(iron)
    coat = smoothstep(13, 33, paint[..., 1] - paint[..., 0])
    oxidation = smoothstep(11, 36, iron[..., 0] - iron[..., 2])
    # The paint supplies the chipped outline. Exposed areas share the island workshop's iron.
    painted = tint(paint, [51, 112, 108], .68, .36)
    steel = tint(iron, [118, 121, 119], .89, .22)
    steel += oxidation[..., None] * [14, -5, -16]
    color = painted * coat[..., None] + steel * (1 - coat[..., None])
    relief = 1.45 * blur(coat, .75) + .027 * (y - blur(y, 2)) * coat
    relief += .057 * (iron_y - blur(iron_y, 3)) * (1 - coat)
    rough = (.54 + .07 * smoothstep(109, 134, y)) * coat + (.38 + .42 * oxidation) * (1 - coat)
    return finish(color, relief, rough)


def rubber(rgb):
    y = luma(rgb)
    color = tint(rgb, [57, 57, 55], .77, .40)
    pores = y - blur(y, 1.7)
    relief = .021 * blur(y, .65) + .028 * pores
    rough = .72 + .09 * smoothstep(8, 26, -pores) - .16 * smoothstep(57, 90, blur(y, 3))
    return finish(color, relief, rough)


def main():
    sheet = Image.open(HERE / 'weapon-material-source.webp').convert('RGB')
    w, h = sheet.size
    split = w // 2
    # Crop past the panel boundary before finding the lowest-error seams.
    mineral = tile(sheet.crop((4, 4, split - 4, h - 4)), quilt=True)
    elastomer = tile(sheet.crop((split + 4, 4, w - 4, h - 4)), quilt=True)
    materials = [wood(), flint(mineral), cord(), enamel(), rubber(elastomer)]
    color = Image.new('RGB', (SIZE, SIZE * len(materials)))
    surface = Image.new('RGBA', color.size)
    for i, (albedo, detail) in enumerate(materials):
        color.paste(albedo, (0, i * SIZE))
        surface.paste(detail, (0, i * SIZE))
    OUTPUT.mkdir(exist_ok=True, parents=True)
    color.save(OUTPUT / 'finish-color.webp', quality=91, method=6)
    surface.save(OUTPUT / 'finish-surface.png', optimize=True, compress_level=9)


if __name__ == '__main__':
    main()
