// However many guns an army brings, none stands on another, on either side, in the open, before a fort and in a city.
const fs=require('fs'),assert=require('assert');
const UT=['mil','inf','cav','hus','art','how'],zeroU=()=>Object.fromEntries(UT.map(t=>[t,0]));
const addU=(a,b)=>Object.fromEntries(UT.map(t=>[t,(a[t]||0)+(b[t]||0)])),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
eval(fs.readFileSync(__dirname+'/../game/battle.js','utf8').replace(/^const /gm,'var '));
let n=0;for(const [art,how] of [[1,0],[2,1],[5,3],[8,1],[9,0],[12,4],[16,6]])for(const [fortKind,city] of [['',0],['fort',0],['capital',3]])for(const side of [0,1]){
  const big={...zeroU(),mil:2,inf:8,cav:3,hus:1,art,how},small={...zeroU(),inf:5,cav:1,art:1},B=makeBattle({att:side?small:big,def:side?big:small,gar:fortKind?{...zeroU(),mil:2,art:2}:zeroU(),fortKind,city,terrain:'plains'});
  const G=B.regs.filter(r=>r.side===side&&isGun(r.type)).flatMap(r=>r.men.filter(m=>!m.role)),k=Math.min(1,...B.regs.map(r=>r.displayScale||1));assert.equal(G.length,art+how+(side&&fortKind?2:0));
  for(const [i,a] of G.entries()){assert(a.x>5&&a.x<FW-5&&a.y>0&&a.y<FH,`gun off the field ${art}+${how} ${fortKind}`);for(const b of G.slice(0,i)){n++;assert(Math.abs(a.x-b.x)>=16*k||Math.abs(a.y-b.y)>=15*k,`${art}+${how} ${fortKind||'field'} side ${side}: two guns on one place`)}}}
console.log('Guns in rows: no gun stands on another, both sides, field, fort and city pass.',n);
