const outcomes={
 fought:{text:'野猪跑了。阿棠扶起摔倒的盐工，把伤口包好。她留了块保暖布给你。',gift:{warm_cloth:1}},
 lured:{text:'野猪跟着你跑远了。阿棠和盐工把粮袋一起拖了出来，分给你两份干粮。',gift:{trip_food:2}},
 evacuated:{text:'你们把受伤的盐工扶了出来。粮袋被野猪踩破了，人都平安。'}
};

export function ledAway(people,boar,player){
 return Math.hypot(boar.x-people.x,boar.z-people.z)>=12&&
  Math.hypot(player.x-people.x,player.z-people.z)>=12&&
  Math.hypot(boar.x-player.x,boar.z-player.z)<9;
}

export function settleSaltRescue(state,result){
 const outcome=outcomes[result];
 if(!outcome||state.target?.id!=='tang'||state.saltRescue)return;
 state.saltRescue=result;
 state.transfer(outcome.gift);
 state.journal.push({title:'盐场的人出来了',text:outcome.text});
 return outcome.text;
}
