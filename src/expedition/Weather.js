// The saved deadline is in play time, so reopening a save does not reroll the weather.
export const seaConditions = {
 Calm:   {wind:3.5,fetch:40,chop:.75,swell:.28,surf:.33,period:11,whitecaps:.20,cloud:.27,haze:.62,rain:0},
 Breezy: {wind:7,fetch:120,chop:.9,swell:.48,surf:.42,period:9,whitecaps:.50,cloud:.45,haze:1,rain:0},
 Mist:   {wind:4.2,fetch:56,chop:.78,swell:.34,surf:.35,period:10,whitecaps:.23,cloud:.55,haze:9.5,rain:0},
 Shower: {wind:8.5,fetch:145,chop:.94,swell:.48,surf:.45,period:9,whitecaps:.52,cloud:.76,haze:1.75,rain:.56},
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
 update(dt,forcedKind) {
  const {app,state}=this.game;
  const previous=state.weatherCycle;
  const cycle=state.weatherCycle=weatherAt(state.clock,previous);
  const kind=forcedKind||cycle.kind,target=seaConditions[kind];
  if (!this.values) {
   this.values={...target};
  }
  this.kind=kind;
  const blend=1-Math.exp(-dt/4.5);
  for (const key of Object.keys(this.values)) this.values[key]+=(target[key]-this.values[key])*blend;
  const v=this.values;
  this.rain=v.rain;
  this.oceanTick-=dt;
  let rebuildSpectrum=false;
  if (this.oceanTick<=0) {
   this.oceanTick=.75;
   if (this.lastWind===undefined||Math.abs(this.lastWind-v.wind)>.02||Math.abs(this.lastSwell-v.swell)>.002) {
    rebuildSpectrum=true;
    this.lastWind=v.wind;
    this.lastSwell=v.swell;
   }
  }
  // Weather changes wave height and wind chop. Retiming the entire travel-time field
  // in place would move crests and the swash front by several wave cycles in one frame.
  app.ui?.setConditions?.(v,{keepSurfPeriod:true,rebuildSpectrum});
  if (app.clouds) app.clouds.coverage.value=v.cloud;
  if (app.haze) app.haze.density.value=v.haze;
 }
}
