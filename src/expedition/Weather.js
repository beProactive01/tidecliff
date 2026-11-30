// The saved deadline is in play time, so reopening a save does not reroll the weather.
export const seaConditions = {
 Calm:   {wind:3.5,fetch:40,chop:.75,swell:.28,surf:.18,period:11,whitecaps:.20,cloud:.27,haze:.62,rain:0},
 Breezy: {wind:7,fetch:120,chop:.9,swell:.48,surf:.34,period:9,whitecaps:.50,cloud:.45,haze:1,rain:0},
 Mist:   {wind:4.2,fetch:56,chop:.78,swell:.34,surf:.23,period:10,whitecaps:.23,cloud:.55,haze:9.5,rain:0},
 Shower: {wind:8.5,fetch:145,chop:.94,swell:.48,surf:.38,period:9,whitecaps:.52,cloud:.76,haze:1.75,rain:.56},
 Choppy: {wind:12,fetch:300,chop:1.05,swell:.68,surf:.56,period:8.5,whitecaps:.75,cloud:.61,haze:1.4,rain:0},
 Storm:  {wind:20,fetch:900,chop:1.2,swell:1,surf:.9,period:12,whitecaps:1,cloud:.91,haze:5.2,rain:1},
};

const next = {
 Calm:['Breezy','Mist','Shower'],
 Breezy:['Calm','Mist','Shower','Choppy','Choppy','Storm'],
 Mist:['Calm','Breezy','Shower'],
 Shower:['Calm','Breezy','Mist','Choppy'],
 Choppy:['Breezy','Storm','Shower'],
 Storm:['Calm','Breezy','Shower'],
};
const duration = {
 Calm:[100,195], Breezy:[95,155], Mist:[52,95], Shower:[32,68], Choppy:[65,115], Storm:[36,68],
};
const announcements = {
 Calm:'云层散开，海面渐渐平静。',
 Breezy:'海风起来了。',
 Mist:'海雾涌上岸边，远处的陆标会变得难以分辨。',
 Shower:'一阵雨掠过岛屿。露天的集雨桶开始蓄水。',
 Choppy:'风浪变大了，近岸航行留意浪峰。',
 Storm:'暴雨来临，海况恶化。',
};

export function weatherAt(clock, saved, random = Math.random) {
 const valid = saved && Object.hasOwn(next, saved.kind) && Number.isFinite(saved.until);
 if (valid && clock < saved.until) return saved;
 const options = valid ? next[saved.kind] : ['Calm'];
 const kind = options[Math.floor(random()*options.length)];
 const [min,max] = duration[kind];
 return {kind,until:clock+min+(max-min)*random()};
}

export class Weather {
 constructor(game) {
  this.game=game;
  this.rain=0;
  this.oceanTick=0;
 }
 update(dt) {
  const {app,state,book}=this.game;
  const previous=state.weatherCycle;
  const cycle=state.weatherCycle=weatherAt(state.clock,previous);
  const target=seaConditions[cycle.kind];
  if (!this.values) {
   this.kind=cycle.kind;
   this.values={...target};
  } else if (this.kind!==cycle.kind) {
   this.kind=cycle.kind;
   if (!book.msg.textContent) book.feedback(announcements[this.kind]);
  }
  const blend=1-Math.exp(-dt/4.5);
  for (const key of Object.keys(this.values)) this.values[key]+=(target[key]-this.values[key])*blend;
  const v=this.values;
  this.rain=v.rain;
  this.oceanTick-=dt;
  if (this.oceanTick<=0) {
   this.oceanTick=.75;
   if (this.lastWind===undefined||Math.abs(this.lastWind-v.wind)>.02||Math.abs(this.lastSwell-v.swell)>.002) {
    app.ui?.setConditions?.(v);
    this.lastWind=v.wind;
    this.lastSwell=v.swell;
   }
  }
  if (app.clouds) app.clouds.coverage.value=v.cloud;
  if (app.haze) app.haze.density.value=v.haze;
 }
}
