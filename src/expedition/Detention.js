import {weapons} from './Weapons.js';

export const holdingRoom={x:-1023,z:-685};
export const holdingLatch={id:'detention-latch',name:'机房小房间的铁门',x:-1023,z:-684,kind:'detention'};
export const holdingKit={id:'detention-kit',name:'拿回你的东西',x:-1023,z:-681.6,kind:'detention'};

export function detain(state){
 if(state.detention?.phase==='held')return;
 const stock={};
 for(const id of [...Object.keys(weapons),'arrow'])if(state.bag[id]>0)stock[id]=state.bag[id];
 state.transfer(stock,-1);
 state.stamina=Math.min(state.stamina,40);
 state.water=Math.max(10,state.water-8);
 state.detention={phase:'held',stock};
 state.journal.push({title:'在黑岬被关起来了',text:'你没打过老周。看守把你关在机房的小房间里，东西放在门外。'});
}

export function releaseDetention(state,viaLetter){
 if(state.detention?.phase!=='held')return;
 state.detention.phase='released';
 if(viaLetter)reclaimKit(state);
 const text=viaLetter?'看守认出阿棠的字，开门还了你的东西。现在可以回去找老周。'
  :'门闩扳开了。先出去拿东西，再回去找老周。信还在你身上。';
 state.journal.push({title:'从机房出来了',text});
 return text;
}

export function reclaimKit(state){
 if(state.detention?.phase!=='released')return;
 state.transfer(state.detention.stock||{spear:state.detention.spear||0});
 state.detention={phase:'done'};
 return '东西拿回来了。';
}
