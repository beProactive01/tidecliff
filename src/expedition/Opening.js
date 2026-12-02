// The player can always walk on to the tide staff. Survival tips follow the
// supplies and camp they actually need, even when loading an older save.
export function openingStep(game){
 const s=game.state,id=s.target?.id;
 if(id==='wreck')return {title:'去岸边木屋取信',art:'parcel',site:game.art.points.find(p=>p.id==='wreck')};
 if(!s.lesson)return null;
 if(id==='staff'&&!s.lesson.drank&&s.water<75&&s.bag.boiled_water>0)
  return {title:'喝口水，再去看东北岸',art:'boiled_water',tab:'行囊',item:'boiled_water',hotkey:'Digit2'};
 if(id==='camp'&&Math.hypot(game.app.player.position.x-s.target.x,game.app.player.position.z-s.target.z)<18){
  const missing=['B02','B04'].find(piece=>!s.pieces.some(b=>b.id===piece));
  if(missing)return {title:missing==='B02'?'在港边搭个避风棚':'在棚边生火',art:missing==='B02'?'rope':'driftwood',tab:'建造',piece:missing};
 }
 return null;
}
