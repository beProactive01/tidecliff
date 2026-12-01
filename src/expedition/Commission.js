// Repeatable barter offers pinned to harbour notice boards. No coin changes hands: every offer swaps
// goods the player can gather or catch for goods that are tedious to make, and pays out once per
// game day per board, so the boards reward a daily visit rather than grinding.
import {format} from './Voyage.js';

export const boards=[
 {id:'port',name:'白墙港委托板',offers:[
  {need:{fish_raw:3},give:{salt:3,boiled_water:1},text:'鱼摊：三条生鱼换三份盐和一壶饮用水。'},
  {need:{empty_shell:5},give:{old_cloth:2},text:'织补匠：五个空贝壳换两块织物。'},
  {need:{carpentry_wood:4},give:{fixing_pin:1},text:'修船工：四根木材换一枚固定销。'}]},
 {id:'salt',name:'盐场委托板',offers:[
  {need:{berries:6},give:{boiled_water:3},text:'盐工：六颗浆果换三份饮用水。'},
  {need:{raw_water:6},give:{salt:4},text:'盐场：六份原水换四份盐。'},
  {need:{driftwood:5},give:{mortar:2},text:'修渠工：五根漂木换两份灰泥。'}]},
 {id:'reef',name:'南礁委托板',offers:[
  {need:{seaweed:4},give:{rope:2},text:'沈工：四束海藻换两根简绳。'},
  {need:{fish_raw:2},give:{trip_food:2},text:'修船棚：两条生鱼换两份干粮。'},
  {need:{glass:1},give:{copper:2},text:'灯匠：一块玻璃换两片铜触片。'}]},
];
export const boardById=id=>boards.find(b=>b.id===id);
const dayOf=clock=>Math.floor(clock/1440);
// Per-offer completion flags for today; the flags reset when the game day changes.
export function boardStatus(s,board){
 s.boards??={};const st=s.boards[board.id]??={day:dayOf(s.clock),done:{}};
 if(st.day!==dayOf(s.clock)){st.day=dayOf(s.clock);st.done={};}
 return st;
}
export const offerLine=o=>o.text+'　需 '+format(o.need);
// Barter one offer: consumes `need`, grants `give`, marks it done for today. Returns the player-facing message.
export function takeOffer(s,board,i){
 const offer=board.offers[i];if(!offer)return '这块板上没有这项委托。';
 const st=boardStatus(s,board);if(st.done[i])return '今天的这项委托已经交过了，明天再来。';
 if(!s.enough(offer.need))return s.require(offer.need);
 s.transfer(offer.need,-1);s.transfer(offer.give);st.done[i]=1;
 s.journal.push({title:board.name,text:offer.text});
 return '已完成委托。取得 '+format(offer.give)+'。';
}
