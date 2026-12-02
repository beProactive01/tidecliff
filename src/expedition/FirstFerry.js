export const ferrySignal={id:'ferry-signal',name:'去高处摇铃',x:-16,z:516,kind:'ferry-crisis'};
export const ferryCrate={id:'ferry-crate',name:'捞起漂走的补给箱',x:-4,z:547.5,kind:'ferry-crisis'};

export function firstFerryActive(state){
 return state.target?.id==='harbor'&&!!state.firstFerry&&!state.firstFerry.outcome;
}

export function beginFirstFerry(state){
 const duration=state.lesson||state.options?.calm?80:55;
 state.firstFerry={began:state.clock,until:state.clock+duration};
}

export function moveFerryCrate(crate,state){
 const age=Math.max(0,Math.min(state.clock,state.firstFerry.until)-state.firstFerry.began);
 crate.x=ferryCrate.x+.035*age;
 crate.z=ferryCrate.z+.145*age;
}

export function finishFirstFerry(state,outcome){
 if(!firstFerryActive(state))return;
 if(state.clock>=state.firstFerry.until)outcome='lost';
 state.firstFerry.outcome=outcome;
 let text='补给箱漂出了海湾。船从风小的那一边靠岸了。';
 if(outcome==='signal')text='船家听见铃，找了个风小的地方靠岸。箱子漂走了。';
 if(outcome==='crate'){
  state.transfer({boiled_water:2,trip_food:2,rope:2,old_cloth:1});
  text='船靠岸了。箱盖里塞了张纸：「他们说人都救了。可我这本名单上，还有几个人没回来。——阿棠」';
 }
 state.journal.push({title:'渡船遇险',text});
 return text;
}
