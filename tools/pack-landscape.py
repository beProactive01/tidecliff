"""Pack licensed, already-processed landscape scans from the sibling Godot art library."""
import hashlib
import json
import struct
from pathlib import Path

root = Path(__file__).resolve().parents[1]
old = root.parent / 'Tidecliff-Godot'
dest = root / 'public/models/tidecliff'
source_dir = old / 'assets/models'
records = json.loads((dest / 'SOURCES.json').read_text())
coast = json.loads((old / 'docs/LAGOON_SCAN_SOURCES.json').read_text())
forest = json.loads((old / 'docs/FOREST_SCAN_SOURCES.json').read_text())['source_files']
scans = [
    ('lagoon_scans', 'coastal_cliff_02', 'coastal_cliff_02'),
    ('lagoon_scans', 'coast_rocks_02', 'coast_rocks_02'),
    ('lagoon_scans', 'island_tree_02', 'island_tree_02'),
    ('forest_scans', 'island_tree_03', 'island_tree_03'),
    ('forest_scans', 'grass_bermuda_01', 'sward'),
    ('forest_scans', 'grass_medium_01', 'meadow'),
]
for group, name, file in scans:
    folder = source_dir / group / name
    doc = json.loads((folder / (file + '.gltf')).read_text())
    blob = bytearray((folder / doc['buffers'][0].pop('uri')).read_bytes())
    transparent = set()
    for index, image in enumerate(doc['images']):
        source = folder / Path(image.pop('uri')).name
        image_data = source.read_bytes()
        if source.suffix == '.png':
            transparent.add(index)
        blob.extend(bytes((-len(blob)) % 4))
        image.update(mimeType='image/png' if source.suffix == '.png' else 'image/jpeg', bufferView=len(doc['bufferViews']))
        doc['bufferViews'].append(dict(buffer=0, byteOffset=len(blob), byteLength=len(image_data)))
        blob.extend(image_data)
    for material in doc['materials']:
        tex = material['pbrMetallicRoughness'].get('baseColorTexture')
        if tex and doc['textures'][tex['index']]['source'] in transparent:
            material.update(alphaMode='MASK', alphaCutoff=0.44, doubleSided=True)
    doc['buffers'][0]['byteLength'] = len(blob)
    blob.extend(bytes((-len(blob)) % 4))
    doc_bytes = json.dumps(doc, separators=(',', ':')).encode()
    doc_bytes += b' ' * ((-len(doc_bytes)) % 4)
    header = struct.pack('<4sIIII', b'glTF', 2, 28 + len(doc_bytes) + len(blob), len(doc_bytes), 0x4E4F534A)
    result = header + doc_bytes + struct.pack('<II', len(blob), 0x004E4942) + blob
    filename = file + '.glb'
    (dest / filename).write_bytes(result)
    records['files'][filename] = hashlib.sha256(result).hexdigest()
    records.setdefault('landscape', {})[filename] = dict(page='https://polyhaven.com/a/' + name, license='CC0-1.0',
        inputs=coast[name]['source_files'] if name in coast and 'source_files' in coast[name] else
        (coast[name]['original_files'] if name in coast else [r for r in forest if r['asset'] == name]))
(dest / 'SOURCES.json').write_text(json.dumps(records, ensure_ascii=False, indent=2) + '\n')
