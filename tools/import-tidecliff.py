"""Import the existing authored assets and gameplay tables from the sibling source tree."""
from pathlib import Path
import re, json, struct, shutil, hashlib, subprocess, sys
ROOT = Path(__file__).resolve().parents[1]
OLD = ROOT.parent / 'Tidecliff-Godot'
DEST = ROOT / 'public/models/tidecliff'
def table(file,key):
    source = (OLD / 'game' / file).read_text()
    text = re.search(r'const '+key+r' := (\[.*?\n\]|\{.*?\n\})',source,re.S).group(1)
    text = re.sub(r'Vector[23]\(([^)]+)\)',r'[\1]',text)
    return json.loads(re.sub(r',\s*([}\]])',r'\1',text))
data={k.lower():table('crafting/catalog.gd',k) for k in ('NAMES','RECIPES','PIECES')}
data['discoveries']=table('areas/discoveries.gd','LIST')
data['notes']={}
for file,key in [('chapters','TEXT'),('signal_station','TEXT'),('finale','TEXT'),('island_survey','NOTES')]:
    data['notes'].update(table('story/'+file+'.gd',key))
data['notes']['captain']=re.search(r'const LOG_TEXT := "(.*?)"',(OLD/'game/story/people.gd').read_text()).group(1)
(ROOT/'src/expedition/Catalog.js').write_text('export default '+json.dumps(data,ensure_ascii=False,indent=1)+';\n')
DEST.mkdir(exist_ok=True)
for name in ['palm_thatch_house','bulkhead_wheel','saltern_frame','rainmill','storehouse_bulkhead','fishing_pier']:
    shutil.copy(OLD/f'assets/models/tidecliff/{name}.glb',DEST)
subprocess.run([sys.executable, str(ROOT/'tools/props/finish-ferry.py'),
                str(OLD/'assets/models/tidecliff/lagoon_outrigger.glb'), str(DEST/'lagoon_outrigger.glb')], check=True)
for name in ['mountain-hare','pig','campfire-ring','camping-tent','shipwreck-bow','watchtower-scrap','cold-war-bunker-corridor-straight','cold-war-bunker-control-room','cold-war-bunker-corridor-corner','cold-war-bunker-t-junction','treasure-chest','flat-bottom-boat']:
    shutil.copy(OLD/f'assets/models/tevy/{name}.glb',DEST)
for name in ['reef-fish','brain-coral','staghorn-coral']:
    shutil.copy(OLD/f'assets/models/reef/{name}.glb',DEST)
for name in ['orange-starfish','black-sea-urchin']:
    shutil.copy(OLD/f'assets/models/marine/{name}.glb',DEST)
# Retain credits and provenance for independently sourced browser-only wildlife.
previous = json.loads((DEST/'SOURCES.json').read_text()) if (DEST/'SOURCES.json').exists() else {}
browser_credits = (ROOT/'CREDITS.md').read_text().partition('## Forest field models')[2]
(DEST/'CREDITS.md').write_text((OLD/'docs/ASSET_REGISTER.md').read_text() + ('\n## Forest field models' + browser_credits if browser_credits else ''))
for directory,files in {'coast':['salt-edge-seagrape-v3','railroad-vine-patch','tevy-italian-cypress-mature-v1-lod1'],'nature':['olive-tree','agave-rosette','grass-clump'],'tropical':['mangrove-tree','banana-plant','tree-fern','heliconia-clump','split-leaf-monstera'],'marine':['sea-turtle','manta-ray','table-coral','sea-anemone','purple-sea-fan','yellow-vase-sponge','reef-rock-large'],'tidecliff':['sea_almond']}.items():
    for file in files:shutil.copy(OLD/f'assets/models/{directory}/{file}.glb',DEST)
p=OLD/'assets/models/lagoon_scans/boulder_01'
g=json.loads((p/'boulder_01.gltf').read_text())
b=bytearray((p/g['buffers'][0].pop('uri')).read_bytes())
for im in g['images']:
    raw=(p/Path(im.pop('uri')).name).read_bytes()
    while len(b)%4:b.append(0)
    im.update(mimeType='image/jpeg',bufferView=len(g['bufferViews']))
    g['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=len(raw)))
    b+=raw
g['buffers'][0]['byteLength']=len(b)
while len(b)%4:b.append(0)
j=json.dumps(g,separators=(',',':')).encode()
j+=b' '*((-len(j))%4)
(DEST/'boulder.glb').write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(b),len(j),0x4E4F534A)+j+struct.pack('<II',len(b),0x004E4942)+b)
records=json.loads((OLD/'docs/LAGOON_SCAN_SOURCES.json').read_text())
(DEST/'SOURCES.json').write_text(json.dumps({'forest_assets':previous.get('forest_assets',{}),'rock':records['boulder_01'],'hut':['https://polyhaven.com/a/reed_roof_04','https://polyhaven.com/a/bamboo_wall_02'],'files':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted([*DEST.glob('*.glb'), *DEST.glob('boar-coat.webp')])}},indent=2))

subprocess.run(['node',str(ROOT/'tools/unpack-model-textures.cjs')],check=True)
subprocess.run([sys.executable, str(ROOT / 'tools/props/bake-leaf-veins.py')], check=True)

subprocess.run(['python3', str(ROOT / 'tools/pack-landscape.py')], check=True)

subprocess.run(['node', str(ROOT / 'tools/landscape-lod.mjs')], check=True)
