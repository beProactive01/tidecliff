"""Bake the generated dock timber, canvas and coir onto the existing GLB geometry.

Run with Python, Pillow and NumPy; requires the ferry and worksite finishes first.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from material_tiles import as_image, stitch
from prop_finish import apply_finishes, component_ids

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]/'public/models/tidecliff'
SOURCE = HERE/'dock-source.jpg'
MODELS = ['fishing_pier', 'lagoon_outrigger', 'palm_thatch_house', 'saltern_frame']
FINISHES = {'Weathered plank scan':'timber', 'rope':'rope', 'canvas':'canvas', 'Coir fenders':'plait'}


def quilt(image):
    return stitch(stitch(image).transpose(1,0,2)).transpose(1,0,2)


def canopy(color):
    # The old awning's three sewn panels and stitched repair remain legible from the dock.
    # Repeat the cotton at its physical weave scale, rotating the repaired patch's warp.
    w,h = 768,1536
    repeat = 88
    tile = color.resize((repeat,repeat), Image.Resampling.LANCZOS)
    y,x = np.mgrid[:h,:w]
    rgb = np.asarray(tile,dtype=float)
    # Repeat the yarn, keep the broad sun bleaching at canopy scale.
    smooth = np.asarray(as_image(np.tile(rgb,(3,3,1))).filter(ImageFilter.GaussianBlur(3)),dtype=float)[repeat:2*repeat,repeat:2*repeat]
    fiber = rgb-smooth
    fine = fiber[y%repeat,x%repeat]
    broad = np.asarray(color.filter(ImageFilter.GaussianBlur(6)).resize((w,h),Image.Resampling.BICUBIC),dtype=float)
    base = np.array([80,133,127])
    average = rgb.mean(axis=(0,1))
    stitched = base+.54*fine+.75*(broad-average)
    stitched += (5*np.exp(-np.minimum(x,w-x)/27))[...,None]
    mask = Image.new('1',(w,h))
    patch = [(529,1059),(655,1043),(680,1224),(552,1247)]
    ImageDraw.Draw(mask).polygon(patch,fill=1)
    stitched = np.where(np.asarray(mask)[...,None],base*.82+.46*fiber[x%repeat,y%repeat]+.50*(broad-average),stitched)
    result=as_image(stitched)
    draw = ImageDraw.Draw(result)
    for seam in (12,252,516,755):
        draw.line((seam,0,seam,h),fill=(56,99,91),width=4)
        for yy in range(0,h,9):
            draw.line((seam+3,yy,seam+3,yy+3),fill=(139,160,140),width=2)
    for start,end in zip(patch,patch[1:]+patch[:1]):
        p,q=np.array(start),np.array(end);delta=q-p
        direction=delta/np.linalg.norm(delta)
        for k in np.arange(0,np.linalg.norm(delta),8):
            draw.line([tuple(p+direction*k),tuple(p+direction*(k+3))],fill=(148,157,130),width=2)
    return result


def bake(folder):
    out=folder/'dock'
    out.mkdir(exist_ok=True)
    sheet=Image.open(SOURCE).convert('RGB')
    span=sheet.width//2
    for i,name in enumerate(['timber','canvas','rope','plait']):
        x,y=(i%2)*span,(i//2)*span
        tile=quilt(np.asarray(sheet.crop((x+4,y+4,x+span-4,y+span-4)),dtype=float))
        # Salt silvering remains visible in daylight; reduce the source sheet's macro contrast.
        if name=='timber':
            tile=tile*.83+[5,4,2]
        if name=='rope':
            tile=tile*.83+[7,8,5]
        color=as_image(tile).resize((512,512),Image.Resampling.LANCZOS)
        (canopy(color) if name=='canvas' else color).save(out/(name+'-color.jpg'),quality=88,subsampling=0,optimize=True)
        lum=np.asarray(color.resize((256,256),Image.Resampling.LANCZOS).convert('L'),dtype=float)/255
        if name=='canvas':
            # A board's width resolves more than a hundred yarns. Tile the fine normal twice more
            # than the albedo wear to avoid a coarse woven-grid highlight at walking distance.
            fine=np.asarray(color.resize((128,128),Image.Resampling.LANCZOS).convert('L'),dtype=float)/255
            lum=np.tile(fine,(2,2))
        gain={'rope':2.7,'plait':3.2,'canvas':.82,'timber':1.85}[name]
        dx=(np.roll(lum,-1,axis=1)-np.roll(lum,1,axis=1))*.5*gain
        dy=(np.roll(lum,-1,axis=0)-np.roll(lum,1,axis=0))*.5*gain
        normal=np.stack([-dx,-dy,np.ones_like(lum)],axis=-1)
        normal/=np.linalg.norm(normal,axis=2,keepdims=True)
        as_image((normal+1)*127.5).save(out/(name+'-normal.jpg'),quality=92,subsampling=0)
        if name=='timber':
            rough=np.clip(.77 + (lum.mean()-lum)*.55,.63,.96)
            as_image(np.stack([np.ones_like(lum),rough,np.zeros_like(lum)],axis=2)*255).resize((128,128),Image.Resampling.BOX).save(out/'timber-mr.png')


def coordinates(points, triangles, name):
    if name in ('plait','canvas'):
        return None
    segments=component_ids(points,triangles)
    uv=np.empty((*triangles.shape,2))
    for group in np.unique(segments):
        selection=segments==group
        tri=triangles[selection]
        ids=np.unique(tri)
        sample=points[ids]
        if name=='rope':
            # All lashings are swept tubes. The exporter numbers each four- or eight-sided ring
            # consecutively. Distance along the curved spine stays continuous across the elbows.
            local=tri.astype(int)-int(ids[0])
            sides=int(local[0,2]-1)
            assert sides in (4,8) and ids[-1]-ids[0]+1==len(ids) and len(ids)%sides==0
            rings=sample.reshape(-1,sides,3)
            centers=rings.mean(axis=1)
            cumulative=np.concatenate(([0],np.cumsum(np.linalg.norm(np.diff(centers,axis=0),axis=1))))
            ring=local//sides
            around=(local%sides)/sides
            around+=((np.ptp(around,axis=1)>.5)[:,None] & (around<.5))
            # Three thick strands span the width of the texture. Keep lay length tied to rope diameter.
            diameter=2*np.median(np.linalg.norm(rings-centers[:,None,:],axis=2))
            tex=np.stack([cumulative[ring]/max(diameter*2.4,.035),around],axis=2)
            caps=np.ptp(ring,axis=1)==0
            phase=(local[caps]%sides)*2*np.pi/sides
            tex[caps]=np.stack([np.cos(phase),np.sin(phase)],axis=-1)*.5
            uv[selection]=tex
        else:
            _,axes=np.linalg.eigh(np.cov(np.unique(sample,axis=0).T))
            # Local X follows the long grain even on sloping or rotated boards.
            basis=axes[:,::-1]
            delta=(points[tri]-sample.mean(axis=0))@basis
            faces=np.cross(delta[:,1]-delta[:,0],delta[:,2]-delta[:,0])
            dominant=np.argmax(np.abs(faces),axis=1)
            tex=np.empty((*tri.shape,2))
            for axis,plane in enumerate([(1,2),(0,2),(0,1)]):
                where=dominant==axis
                tex[where]=delta[where][:,:,plane]/[1.25,.58]
            offset=sample.mean(axis=0)@[ [.17,.47], [.71,.29], [.39,.69] ]
            uv[selection]=tex+offset
    return uv


def material(mat, name, images, textures):
    def ref(previous,filename,scale=None):
        # Preserve texture indices to release the old embedded buffers on repack. These slots
        # have dedicated texture indices in all four source models.
        if previous is None:
            index=len(textures);textures.append({'source':len(images)});images.append({})
        else:
            index=previous['index']
        images[textures[index]['source']]={'uri':'dock/'+filename,'mimeType':'image/png' if filename.endswith('.png') else 'image/jpeg'}
        value={'index':index}
        if scale:
            value['extensions']={'KHR_texture_transform':{'scale':scale}}
        return value
    pbr=mat['pbrMetallicRoughness']
    tile=[1.5,2.0] if name=='plait' else None
    pbr['baseColorFactor']=[1,1,1,1]
    pbr['baseColorTexture']=ref(pbr.get('baseColorTexture'),name+'-color.jpg',tile)
    mat['normalTexture']=ref(mat.get('normalTexture'),name+'-normal.jpg',[6,12] if name=='canvas' else tile)
    if name=='timber':
        pbr['metallicRoughnessTexture']=ref(pbr.get('metallicRoughnessTexture'),'timber-mr.png')
        pbr['roughnessFactor']=1
    else:
        pbr['roughnessFactor']={'rope':.94,'canvas':.86,'plait':.93}[name]
    pbr['metallicFactor']=0


if __name__=='__main__':
    arg=argparse.ArgumentParser(description=__doc__)
    arg.add_argument('folder',nargs='?',type=Path,default=ROOT)
    folder=arg.parse_args().folder
    bake(folder)
    sources=json.loads((folder/'SOURCES.json').read_text())
    sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
    for model in MODELS:
        target=folder/(model+'.glb')
        apply_finishes(target,FINISHES,coordinates,material,'dockFinish',prune=True)
        sources['files'][target.name]=sha(target)
    sources['dock_finishes']={'source':'Original Saltwater Days artwork generated with OpenAI ImageGen.',
                               'master':'tools/props/dock-source.jpg','master_sha256':sha(SOURCE),
                               'maps':{p.name:sha(p) for p in sorted((folder/'dock').glob('*'))}}
    (folder/'SOURCES.json').write_text(json.dumps(sources,indent=2,ensure_ascii=False)+'\n')
