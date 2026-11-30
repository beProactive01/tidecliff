"""Bake a directional grizzled coat in the existing animal's UV atlas. Requires NumPy, Pillow."""
import io
import json
import math
import struct
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt

folder = Path(__file__).resolve().parents[2] / 'public/models/tidecliff'
data = (folder / 'pig.glb').read_bytes()
size = struct.unpack_from('<I', data, 12)[0]
doc = json.loads(data[20:20 + size])
blob = data[28 + size:]
prim = doc['meshes'][0]['primitives'][0]

def array(index, dims):
    a = doc['accessors'][index]
    view = doc['bufferViews'][a['bufferView']]
    dtype = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}[a['componentType']])
    return np.ndarray((a['count'], dims), dtype=dtype, buffer=blob, offset=view.get('byteOffset', 0) + a.get('byteOffset', 0),
                      strides=(view.get('byteStride', dims*dtype.itemsize), dtype.itemsize))

positions = array(prim['attributes']['POSITION'], 3)
uv = array(prim['attributes']['TEXCOORD_0'], 2)
faces = array(prim['indices'], 1).reshape(-1, 3)
im = next(i for i in doc['images'] if 'color' in i['name'])
view = doc['bufferViews'][im['bufferView']]
original = Image.open(io.BytesIO(blob[view['byteOffset']:view['byteOffset'] + view['byteLength']])).convert('RGB')
width, height = original.size
colors = np.array(original)
covered = np.zeros((height, width), bool)
hair = np.zeros((height, width), bool)
flow = np.zeros((height, width, 2), np.float32)
coordinates = uv * [width - 1, height - 1]
rng = np.random.default_rng(589)
for tri in faces:
    xy = coordinates[tri]
    abc = positions[tri]
    x0, y0 = np.maximum(0, np.floor(xy.min(0)).astype(int))
    x1, y1 = np.minimum([width-1, height-1], np.ceil(xy.max(0)).astype(int))
    if x1 < x0 or y1 < y0:
        continue
    dst = (xy[1:] - xy[0]).T
    if abs(np.linalg.det(dst)) < 1e-8:
        continue
    yy, xx = np.mgrid[y0:y1+1, x0:x1+1]
    s, t = (np.linalg.inv(dst) @ np.stack([xx-xy[0,0], yy-xy[0,1]]).reshape(2,-1)).reshape(2,*xx.shape)
    inside = (s >= -.001) & (t >= -.001) & (s+t <= 1.001)
    if not inside.any():
        continue
    ix, iy = xx[inside], yy[inside]
    xyz = abc[0] + s[inside,None]*(abc[1]-abc[0]) + t[inside,None]*(abc[2]-abc[0])
    x,y,z = xyz.T
    covered[iy,ix] = True
    # Taper into exposed muzzle, hooves and eyes. Dark pigment in the source
    # preserves nostrils and pupils when the surrounding skin changes colour.
    old = colors[iy,ix].astype(float)
    coated = (z < .875) & (y > -.326) & (old[:,0] > 47)
    warm = np.clip(.51+.20*np.sin(z*11+x*7)+.15*np.sin(y*23-z*9)-.9*(y-.09), 0, 1)
    grizzle = np.clip(1-np.abs(x)/.24,0,1)*np.clip((y-.15)*5,0,1)
    brown = np.array([46,38,31]) + warm[:,None]*[37,28,17] + grizzle[:,None]*[15,14,11]
    bare = old*.32 + [23,19,16]
    colors[iy,ix] = np.where(coated[:,None],brown,bare).clip(0,255)
    hair[iy,ix] = coated
    # Project a backwards, slightly downward-growing hair through this
    # triangle's tangent frame into its own UV island.
    direction = np.array([np.sign(x.mean())*.09, -.24, -1.0])
    tangent = np.linalg.lstsq((abc[1:]-abc[0]).T,direction,rcond=None)[0]
    strand = dst @ tangent
    flow[iy,ix] = strand / max(np.linalg.norm(strand),.001)

out = Image.fromarray(colors)
draw = ImageDraw.Draw(out)
ys,xs = np.nonzero(hair)
for i in rng.choice(len(ys),size=len(ys)//3,replace=False):
    x,y=int(xs[i]),int(ys[i]);u,v=flow[y,x]
    curl=rng.normal(0,.21);u,v=u-curl*v,v+curl*u
    length=rng.uniform(3,13);light=rng.random()
    change=rng.uniform(17,53) if light>.55 else rng.uniform(-23,-3)
    rgb=tuple(np.clip(colors[y,x].astype(float)+change*np.array([1,.91,.79]),0,255).astype(int))
    draw.line((x,y,x+u*length,y+v*length),fill=rgb,width=1)
# Pad UV island edges so distant mip levels pick up fur instead of the atlas background.
near = distance_transform_edt(~covered,return_distances=False,return_indices=True)
result = np.asarray(out)[near[0],near[1]]
Image.fromarray(result).save(folder/'boar-coat.webp',quality=94,method=6)
