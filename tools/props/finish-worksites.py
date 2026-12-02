"""Attach the generated PBR maps and unwrap untextured prop geometry. Requires NumPy."""
import argparse
import hashlib
import json
from pathlib import Path
from prop_finish import apply_finishes, component_ids

import numpy as np

MODELS = ['palm_thatch_house', 'lagoon_outrigger', 'fishing_pier', 'bulkhead_wheel',
          'saltern_frame', 'storehouse_bulkhead', 'rainmill']
FINISHES = {'bamboo':'bamboo', 'iron':'iron', 'Black iron':'iron',
            'River limestone':'limestone', 'Oxidised copper':'copper'}
ROOT = Path(__file__).resolve().parents[2] / 'public/models/tidecliff'


def coordinates(points, triangles, name):
    p = points[triangles]
    face = np.cross(p[:,1]-p[:,0], p[:,2]-p[:,0])
    face /= np.maximum(np.linalg.norm(face, axis=1, keepdims=True), 1e-12)
    major = np.argmax(abs(face), axis=1)
    uv = np.empty((*triangles.shape, 2))
    period = {'iron':.39, 'limestone':.64, 'copper':.43, 'bamboo':.46}[name]
    for axis, plane in enumerate([(2,1), (0,2), (0,1)]):
        group = major == axis
        uv[group] = p[group][:,:,plane] / period
    if name != 'bamboo':
        return uv
    labels = component_ids(points, triangles)
    for label in np.unique(labels):
        group = labels == label
        sample = np.unique(p[group].reshape(-1, 3), axis=0)
        _, axes = np.linalg.eigh(np.cov(sample.T))
        a, b, along = axes.T
        center = sample.mean(axis=0)
        sides = group & (abs(face @ along) < .82)
        delta = p[sides] - center
        # Wrap once around each culm. Split triangles crossing the wrap seam before interpolation.
        u = np.arctan2(delta@b, delta@a) / (np.pi*2) + .5
        crosses = np.ptp(u, axis=1) > .5
        u[crosses] += u[crosses] < .5
        uv[sides,:,0] = u + center @ [.31, .17, .47]
        uv[sides,:,1] = (p[sides] @ along)/.52 + center @ [.21, .57, .18]
        caps = group & ~sides
        uv[caps,:,0] = (p[caps] @ a) / period
        uv[caps,:,1] = (p[caps] @ b) / period
    return uv


def material(mat, name, images, textures):
    def ref(filename, mime):
        index = len(textures)
        textures.append({'source':len(images)})
        images.append({'uri':f'worksite/{name}-{filename}', 'mimeType':mime})
        return {'index':index}
    pbr = mat['pbrMetallicRoughness']
    assert 'baseColorTexture' not in pbr
    pbr.update(baseColorFactor=[1,1,1,1], baseColorTexture=ref('color.jpg','image/jpeg'),
               roughnessFactor=1, metallicFactor=1, metallicRoughnessTexture=ref('mr.png','image/png'))
    mat['normalTexture'] = ref('normal.jpg', 'image/jpeg')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', nargs='?', type=Path, default=ROOT)
    folder = parser.parse_args().folder
    path = folder/'SOURCES.json'
    sources = json.loads(path.read_text())
    for model in MODELS:
        target = folder / (model+'.glb')
        apply_finishes(target, FINISHES, coordinates, material, 'worksiteFinish')
        sources['files'][target.name] = hashlib.sha256(target.read_bytes()).hexdigest()
    files = sorted(p for p in (folder/'worksite').iterdir() if p.suffix in ('.jpg','.png'))
    sources['worksite_finishes'] = {
        'source':'Original Saltwater Days material artwork generated with OpenAI ImageGen, December 2026.',
        'master':'tools/props/worksite-source.jpg',
        'master_sha256':hashlib.sha256((Path(__file__).parent/'worksite-source.jpg').read_bytes()).hexdigest(),
        'maps':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
    }
    path.write_text(json.dumps(sources, indent=2, ensure_ascii=False)+'\n')
