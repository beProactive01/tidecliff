import {gardenGeometry} from '../world/reef/AbyssalLife.js';
import {Mesh} from '../engine/index.js';
import {floweringPlant} from './FloweringPlants.js';
import {openWaterAnimal} from './OpenWaterAnimals.js';
import {riggedFauna} from './RiggedFauna.js';
import {forestInsect} from './ForestInsects.js';
import {forestAnimal} from './ForestAnimals.js';
import {coastalAnimal} from './CoastalAnimals.js';
import {standard} from '../materials/Materials.js';
import {model} from './Models.js';
import * as reef from '../world/reef/ReefGeometry.js';
import {mulberry32} from '../util/Noise.js';
const sources={38:'cane-toad',61:'island_tree_02',62:'ridge-pine',25:'black-sea-urchin',27:'orange-starfish',59:'mangrove-tree',60:'salt-edge-seagrape-v3',63:'tevy-italian-cypress-mature-v1-lod1',64:'olive-tree',65:'grass-clump',66:'railroad-vine-patch',71:'agave-rosette',76:'staghorn-coral',78:'brain-coral'};
const reefShapes={30:'createCucumber',75:'createSeagrass',77:'createElkhorn',79:'createLettuce',80:'createMound',81:'createTubes'};

const cache=new Map(), flowerIds=new Set([67,68,69,70,72,73,74]), farFlowers=new Map();
const pigments={30:0x816548,75:0x466e34,77:0xab8c64,79:0xd09a71,80:0xa59972,81:0xc99870};

function resident(id){
 if(reefShapes[id]){
  const geometry=id===75?gardenGeometry('ribbon',0,id):reef[reefShapes[id]](mulberry32(id*1829+7),0);
  const obj=new Mesh(geometry,standard({name:'Field reef '+id,color:pigments[id],roughness:.75,side:'double'}));
  obj.receiveShadow=true;return obj;
 }
 if(id===23||id===31)return openWaterAnimal(id);
 if(flowerIds.has(id))return floweringPlant(id);
 if([47,48,50,51,52].includes(id))return forestInsect(id);
 const obj=coastalAnimal(id)||forestAnimal(id);
 if(!obj)throw Error('缺少物种模型 '+id);
 return obj;
}
export async function fieldModel(id){
 if(id===45)return riggedFauna('feral-goat','idle');
 if(id===40)return riggedFauna('fruit-bat','flight');
 if(id===43||id===44)return riggedFauna(id===43?'mountain-hare':'pig','idle');
 if(sources[id])return model(sources[id]);
 if(!cache.has(id))cache.set(id,resident(id));
 const instance=cache.get(id).clone(true);
 if(flowerIds.has(id)){
  const mesh=instance.children[0],near=mesh.geometry;
  if(!farFlowers.has(id))farFlowers.set(id,floweringPlant(id,true).children[0].geometry);
  instance.updateDetail=d=>{mesh.geometry=d<9?near:farFlowers.get(id);};
 }
 return instance;
}
