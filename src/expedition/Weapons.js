// Distances are world metres. A ranged cooldown includes nocking the next arrow or retrieving the harpoon.
export const weapons={
 club:{name:'木棍',kind:'melee',medium:'land',damage:35,range:1.8,stamina:10,cooldown:.58,note:'出手快，耗体力少。适合在岸上近身防身。'},
 spear:{name:'长矛',kind:'melee',medium:'both',damage:49,range:2.7,stamina:17,cooldown:.86,note:'够得远。上岸能打野兽，下水能刺鱼。'},
 stone_sword:{name:'石剑',kind:'melee',medium:'land',damage:46,range:1.95,stamina:13,cooldown:.57,note:'近身出手快。等对手扑空，贴上去能连砍两下。'},
 bow:{name:'弓',kind:'ranged',medium:'land',damage:39,range:22,stamina:13,cooldown:1.16,ammo:'arrow',note:'在岸上用，可以隔一段距离打猎或先射巡逻的人。每射一次用一支箭。'},
 speargun:{name:'渔枪',kind:'ranged',medium:'water',damage:62,range:12,stamina:16,cooldown:2.2,note:'潜水时能射鱼，也能对付鲨鱼。枪叉会收回来，两次发射之间要等一会儿。'},
};
for(const [id,spec] of Object.entries(weapons))Object.assign(spec,{id,wear:16});
export const weaponRecipes=[
 {id:'W00',out:'club',n:1,at:'hand',tier:0,cost:{driftwood:1}},
 // W01 is the original shore spear recipe and stays available in existing saves.
 {id:'W41',out:'stone_sword',n:1,at:'hand',tier:1,cost:{carpentry_flint:3,carpentry_wood:1,rope:1}},
 {id:'W42',out:'bow',n:1,at:'bench',tier:2,cost:{carpentry_wood:2,reinforced_rope:1}},
 {id:'W43',out:'arrow',n:6,at:'hand',tier:2,cost:{driftwood:1,carpentry_flint:1}},
 {id:'W44',out:'speargun',n:1,at:'bench',tier:3,cost:{bench_board:1,fixing_pin:2,reinforced_rope:1}},
];
export function equippedWeapon(state){
 if(state.detention?.phase==='held')return null;
 const id=state.weaponSlot===undefined?'spear':state.weaponSlot;
 return weapons[id]&&state.bag[id]>0?weapons[id]:null;
}
export function selectWeapon(state,id){
 if(!weapons[id]||!(state.bag[id]>0)||state.detention?.phase==='held')return false;
 state.weaponSlot=equippedWeapon(state)?.id===id?null:id;
 return true;
}

export function fieldWeapon(game){
 const {app,state}=game,mode=app.player.mode;
 if(game.book.tab||game.plan||game.ferryCrisis||app.freeCam||app.game?.rod?.equipped||!['walk','swim'].includes(mode))return null;
 const weapon=equippedWeapon(state);
 if(!weapon||(state.wear?.[weapon.id]||0)>=weapon.wear)return null;
 return weapon.medium==='both'||weapon.medium===(mode==='swim'?'water':'land')?weapon:null;
}
