"""Offline tools for packed static expedition prop meshes."""
import json
import struct

import numpy as np


def component_ids(points, triangles):
    # The source splits vertices at hard edges. Weld by position only to find individual poles.
    _, welded = np.unique(np.round(points, 5), axis=0, return_inverse=True)
    parent = list(range(max(welded)+1))
    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    for a, b, c in welded[triangles]:
        head = root(a)
        parent[root(b)] = head
        parent[root(c)] = head
    return np.array([root(i) for i in welded[triangles[:,0]]])


def apply_finishes(path, finishes, coordinates, apply, marker, *, prune=False):
    raw = path.read_bytes()
    size, = struct.unpack_from('<I', raw, 12)
    doc = json.loads(raw[20:20+size])
    if doc['asset'].get('extras', {}).get(marker) == 1:
        return
    source = raw[28+size:]
    views = doc['bufferViews']
    chunks = [source[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in views]
    accessors = doc['accessors']
    def array(i):
        acc = accessors[i]
        item = {5123:'<u2', 5125:'<u4', 5126:'<f4'}[acc['componentType']]
        dim = {'VEC2':2, 'VEC3':3, 'SCALAR':1}[acc['type']]
        assert 'byteStride' not in views[acc['bufferView']] and not acc.get('byteOffset')
        return np.frombuffer(chunks[acc['bufferView']], dtype=item).reshape(-1, dim)
    def replace(i, array):
        acc = accessors[i]
        acc['count'] = len(array)
        acc.update(min=array.min(axis=0).ravel().tolist(), max=array.max(axis=0).ravel().tolist())
        chunks[acc['bufferView']] = array.tobytes()
    for mesh in doc['meshes']:
        for part in mesh['primitives']:
            name = finishes.get(doc['materials'][part['material']]['name'])
            if not name:
                continue
            attrs = part['attributes']
            points = array(attrs['POSITION'])
            triangles = array(part['indices']).reshape(-1, 3)
            uv = coordinates(points, triangles, name)
            if uv is None:
                continue
            uv = uv.reshape(-1, 2)
            keys = np.column_stack([triangles.ravel(), np.round(uv, 6)])
            unique, remap = np.unique(keys, axis=0, return_inverse=True)
            original = unique[:,0].astype(int)
            for key, accessor in attrs.items():
                values = unique[:,1:].astype('<f4') if key == 'TEXCOORD_0' else array(accessor)[original]
                replace(accessor, values)
            assert len(unique) <= np.iinfo(triangles.dtype).max
            replace(part['indices'], remap.astype(triangles.dtype).reshape(-1,1))
    images = doc.setdefault('images', [])
    textures = doc.setdefault('textures', [])
    for material in doc['materials']:
        name = finishes.get(material['name'])
        if name:
            apply(material, name, images, textures)
    if any('KHR_texture_transform' in ref.get('extensions',{}) for mat in doc['materials']
           for ref in [mat.get('normalTexture',{}), mat.get('pbrMetallicRoughness',{}).get('baseColorTexture',{})]):
        names=doc.setdefault('extensionsUsed',[])
        if 'KHR_texture_transform' not in names:
            names.append('KHR_texture_transform')
    doc['asset'].setdefault('extras', {})[marker] = 1
    binary = bytearray()
    # Discard replaced embedded images when no other slot uses the buffer view.
    used = ({item['bufferView'] for item in accessors+images if 'bufferView' in item}
            if prune else set(range(len(views))))
    remap = {old:new for new,old in enumerate(sorted(used))}
    for item in accessors+images:
        if 'bufferView' in item:
            item['bufferView'] = remap[item['bufferView']]
    doc['bufferViews'] = [views[i] for i in sorted(used)]
    for i in sorted(used):
        v, chunk = views[i], chunks[i]
        binary.extend(bytes(-len(binary)%4))
        v.update(byteOffset=len(binary), byteLength=len(chunk))
        binary.extend(chunk)
    doc['buffers'][0]['byteLength'] = len(binary)
    binary.extend(bytes(-len(binary)%4))
    chunk = json.dumps(doc, separators=(',',':')).encode()
    chunk += b' '*(-len(chunk)%4)
    path.write_bytes(struct.pack('<4sIIII', b'glTF',2,28+len(chunk)+len(binary),len(chunk),0x4e4f534a)
                     + chunk + struct.pack('<II',len(binary),0x004e4942) + binary)
