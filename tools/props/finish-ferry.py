"""Finish the original lagoon_outrigger.glb with working-boat paint, a sewn awning and rope fenders.

Run with Pillow and numpy: python finish-ferry.py ORIGINAL.glb OUTPUT.glb
The original is also available at c1135b0:public/models/tidecliff/lagoon_outrigger.glb.
"""
import argparse
import io
import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-8)


def encode(image, quality=88):
    out = io.BytesIO()
    Image.fromarray(np.clip(image, 0, 255).astype('uint8')).save(out, 'JPEG', quality=quality, subsampling=0)
    return out.getvalue()


def painted_surfaces():
    rgb = np.asarray(Image.open(HERE / 'ferry-paint-source.jpg').convert('RGB').resize((768, 768), Image.Resampling.LANCZOS), dtype=float)
    red, green = rgb[..., 0], rgb[..., 1]
    # Neutral chips reveal the same primer and timber under each of the three enamel colours.
    intact = np.clip((green-red-4) / 33, 0, 1)[..., None]
    luma = rgb @ [0.213, 0.715, 0.072]
    grain = (luma - np.median(luma))[..., None]
    bare = (luma[..., None] * [1.08, 1.0, .88] + [7, 6, 5])
    maps = {}
    for name, tint in [('red', [157, 62, 41]), ('turquoise', [49, 134, 131]), ('chalk', [195, 192, 165])]:
        maps[name] = encode((tint + grain * 0.9) * intact + bare * (1 - intact))
    height = intact[..., 0] * .35 + luma / 255
    dx = np.roll(height, -1, 1) - np.roll(height, 1, 1)
    dy = np.roll(height, -1, 0) - np.roll(height, 1, 0)
    normal = unit(np.stack([-dx * .95, dy * .95, np.ones_like(dx)], axis=-1))
    maps['relief'] = encode((normal + 1) * 127.5, 92)
    roughness = np.clip(194 - 42 * intact[..., 0] + (luma - 104) * .18, 108, 227)
    maps['roughness'] = encode(np.stack([np.full_like(dx, 255), roughness, np.zeros_like(dx)], axis=-1))
    return maps


def canvas():
    # One whole canopy, 1.9 by 3.8 m. Three cut widths, reinforcing tape and a re-sewn patch.
    w, h = 512, 1024
    y, x = np.mgrid[:h, :w]
    rng = np.random.default_rng(702)
    coarse = Image.fromarray(rng.integers(48, 194, size=(16, 8), dtype='uint8')).resize((w, h), Image.Resampling.BICUBIC)
    wear = (np.asarray(coarse, dtype=float)-121)/6
    weave = (np.cos(x*math.pi*.91) + np.sin(y*math.pi*.88)) * 1.9
    salt = 7 * (np.exp(-x/26) + np.exp((x-w)/26))
    color = np.array([99, 153, 141]) + (wear+weave+salt+rng.normal(0, 1.9, (h,w)))[..., None]
    cloth = Image.fromarray(np.clip(color, 0, 255).astype('uint8'))
    draw = ImageDraw.Draw(cloth)
    for sx in [7, 168, 344, 503]:
        draw.line((sx-2, 0, sx-2, h), fill=(73, 118, 106), width=4)
        for yy in range(0, h, 6):
            draw.line((sx, yy, sx, yy+2), fill=(160, 173, 145), width=1)
    patch = [(352, 708), (436, 695), (453, 817), (371, 830)]
    repair = Image.new('L',(w,h))
    ImageDraw.Draw(repair).polygon(patch, fill=255)
    cloth.paste(Image.fromarray(np.clip(color * [.84,.83,.85],0,255).astype('uint8')),mask=repair)
    for a,b in zip(patch, patch[1:]+patch[:1]):
        a, b = np.array(a), np.array(b)
        for t in np.arange(0,1,5/np.linalg.norm(b-a)):
            c = a+(b-a)*t
            draw.line([tuple(c), tuple(c+unit(b-a)*2)], fill=(172,174,144))
    return encode(np.asarray(cloth), 92)


def finish(source, dest):
    raw = source.read_bytes()
    size, = struct.unpack_from('<I', raw,12)
    doc = json.loads(raw[20:20+size])
    if doc['asset'].get('extras', {}).get('ferryFinish'):
        raise ValueError('Use the original ferry as input.')
    data = bytearray(raw[28+size:28+size+doc['buffers'][0]['byteLength']])

    def view(payload, target=None):
        data.extend(bytes(-len(data) % 4))
        entry = dict(buffer=0, byteOffset=len(data), byteLength=len(payload))
        if target:
            entry['target'] = target
        data.extend(payload)
        doc['bufferViews'].append(entry)
        return len(doc['bufferViews'])-1

    def accessor(values, indices=False):
        arr = np.asarray(values, dtype='<u2' if indices else '<f4')
        entry = dict(bufferView=view(arr.tobytes(), 34963 if indices else 34962),
                     componentType=5123 if indices else 5126, count=len(arr),
                     type='SCALAR' if indices else 'VEC'+str(arr.shape[1]))
        if not indices:
            entry.update(min=arr.min(axis=0).tolist(), max=arr.max(axis=0).tolist())
        doc['accessors'].append(entry)
        return len(doc['accessors'])-1

    def floats(idx):
        a = doc['accessors'][idx]
        v = doc['bufferViews'][a['bufferView']]
        return np.ndarray((a['count'],3), dtype='<f4', buffer=data, offset=v.get('byteOffset',0)+a.get('byteOffset',0), strides=(v.get('byteStride',12),4)).copy()

    def texture(name, content):
        im = len(doc['images'])
        doc['images'].append(dict(name=name, bufferView=view(content), mimeType='image/jpeg'))
        doc['textures'].append(dict(source=im))
        return {'index':len(doc['textures'])-1}

    maps = {key:texture('Boat paint '+key,val) for key,val in painted_surfaces().items()}
    cloth = texture('Sewn cotton duck awning', canvas())
    for mesh in doc['meshes']:
        for prim in mesh['primitives']:
            mat = doc['materials'][prim['material']]
            pbr = mat['pbrMetallicRoughness']
            name = mat['name']
            if name not in ('chalk','turquoise','red','canvas'):
                continue
            xyz = floats(prim['attributes']['POSITION'])
            x,y,z = xyz.T
            if name == 'canvas':
                u,v = (x+.95)/1.9, (z+1.98)/3.79
                pbr.update(baseColorTexture=cloth, roughnessFactor=.91)
                mat['doubleSided'] = True
            else:
                # The old planar UVs projected both sides down the boat's length to nearly a line.
                # Run paint grain along the keel; include x on upward-facing rails.
                u = z/1.82 + x*.057
                v = (y + x*.72)/1.82
                pbr.update(baseColorTexture=maps[name], metallicRoughnessTexture=maps['roughness'], roughnessFactor=1)
                mat['normalTexture'] = maps['relief']
            pbr.update(baseColorFactor=[1,1,1,1], metallicFactor=0)
            prim['attributes']['TEXCOORD_0'] = accessor(np.column_stack([u,v]))

    # Woven coir fenders. The upper two rings bend inboard and wrap over the gunwale.
    pos, normals, texcoords, indices = [], [], [], []
    for side in [-1,1]:
        for along in [-.96, .97]:
            start = len(pos)
            profile = [( .075,.025,.86),(.09,.062,.86),(.13,.09,.86),(.20,.099,.86),(.32,.10,.87),
                       (.39,.085,.88),(.43,.058,.88),(.45,.025,.875),(.51,.017,.862),(.59,.017,.84),
                       (.615,.017,.82),(.615,.016,.79),(.58,.015,.76)]
            for row,(height,radius,cx) in enumerate(profile):
                for col in range(25):
                    ang = math.tau*col/24
                    ridge = 1 + (.07 if row < 7 else 0)*math.cos(8*ang + row*1.2)
                    pos.append([side*cx+radius*ridge*math.cos(ang),height,along+radius*ridge*math.sin(ang)])
                    slope=(profile[min(row+1,len(profile)-1)][1]-profile[max(0,row-1)][1]) / max(.01,profile[min(row+1,len(profile)-1)][0]-profile[max(0,row-1)][0])
                    normals.append(unit(np.array([math.cos(ang),-slope,math.sin(ang)])).tolist())
                    texcoords.append([col/24, row/(len(profile)-1)])
                    if row and col:
                        a = start+row*25+col
                        indices.extend([a-26,a-1,a-25, a-25,a-1,a])
    # A diagonal over-under pattern follows the rope around each fender.
    yy,xx = np.mgrid[:256,:256]
    strand=np.cos(math.tau*(xx*8/256+yy*15/256))
    other=np.cos(math.tau*(xx*8/256-yy*15/256))
    plait=np.where(np.cos(math.tau*xx*8/256)*np.cos(math.tau*yy*15/256)>0,strand,other)
    fiber=7*np.sin(math.tau*(xx*40+yy*15)/256)
    coir=texture('Plaited coir',encode(np.array([128,101,65])+(22*plait+fiber)[...,None]))
    material=len(doc['materials'])
    doc['materials'].append(dict(name='Coir fenders',pbrMetallicRoughness=dict(baseColorTexture=coir,metallicFactor=0,roughnessFactor=.93)))
    prim=dict(attributes=dict(POSITION=accessor(pos), NORMAL=accessor(normals),TEXCOORD_0=accessor(texcoords)),indices=accessor(indices,True),material=material)
    doc['meshes'].append(dict(name='Hand-tied side fenders',primitives=[prim]))
    doc['nodes'].append(dict(mesh=len(doc['meshes'])-1,name='Coir fenders'))
    doc['scenes'][doc.get('scene',0)]['nodes'].append(len(doc['nodes'])-1)
    doc['asset'].setdefault('extras',{})['ferryFinish']=1
    doc['buffers'][0]['byteLength']=len(data)
    data.extend(bytes(-len(data)%4))
    chunk=json.dumps(doc,separators=(',',':')).encode()
    chunk+=b' '*(-len(chunk)%4)
    dest.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(chunk)+len(data),len(chunk),0x4e4f534a)+chunk+struct.pack('<II',len(data),0x004e4942)+data)


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('destination',type=Path)
    args=parser.parse_args()
    finish(args.source,args.destination)
