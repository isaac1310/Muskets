// The end-of-battle reason follows what really happened, and different battles give different reasons.
const fs=require('fs'),assert=require('assert');
const UT=['mil','inf','cav','hus','art','how'],zeroU=()=>Object.fromEntries(UT.map(t=>[t,0]));
const addU=(a,b)=>Object.fromEntries(UT.map(t=>[t,(a[t]||0)+(b[t]||0)])),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let q=11;Math.random=()=>(q=(q*16807)%2147483647)/2147483647;
eval(fs.readFileSync(__dirname+'/../game/battle.js','utf8').replace(/^const /gm,'var '));
const fight=o=>{const B=makeBattle({terrain:'plains',...o});B.player=-1;while(!B.done&&B.t<330)stepBattle(B,1/20);return B},u=o=>({...zeroU(),...o});
assert.deepEqual(battleCauses(makeBattle({att:u({inf:2}),def:u({inf:2}),terrain:'plains'})),[],'No reason before the end');
// Set pieces: the measured cause wins.
const set=(o,tally,f)=>{const B=makeBattle({att:u({inf:3}),def:u({inf:3}),terrain:'plains',...o});B.t=60;f?.(B);rout(B,1);B.tally[1]={all:0,flank:0,...tally};return battleCauses(B,['France','Prussia'])};
assert.equal(set({},{all:100,horse:50,musket:50})[0].text,'The cavalry of France rode Prussia down');
assert.equal(set({},{all:100,roundshot:45,musket:55})[0].key,'cannon');assert.equal(set({},{all:100,shell:40,musket:60})[0].key,'shell');
assert.equal(set({},{all:100,musket:100})[0].key,'musket');assert.equal(set({},{all:100,musket:100,flank:60})[0].key,'flank');
assert.equal(set({att:u({inf:9})},{all:100,musket:100})[0].key,'numbers');
assert.equal(set({},{all:100,musket:100},B=>{const g=B.general[1];kill(B,g);kill(B,g);kill(B,g)})[0].key,'general');
assert.equal(set({},{all:100,musket:100},B=>B.regs.filter(r=>r.side===1).forEach(r=>r.broken=true))[0].key,'ran');
{const B=makeBattle({att:u({inf:2}),def:u({inf:2}),terrain:'plains'});rout(B,0,'Attackers withdrew on your retreat order.');assert.equal(battleCauses(B)[0].key,'order')}
// Real battles: many different reasons, short sentences, and no reason that takes over.
const seen={};const kinds=[{att:u({inf:4}),def:u({inf:4})},{att:u({inf:3,cav:2}),def:u({inf:4})},{att:u({inf:3,art:3}),def:u({inf:4,mil:1})},{att:u({inf:6}),def:u({inf:3})},{att:u({inf:2,mil:3}),def:u({inf:4,hus:1})},{att:u({inf:6,art:2}),def:u({inf:2}),gar:u({mil:2,art:1}),fortKind:'capital',city:3},{att:u({inf:4,art:1}),def:u({inf:3,cav:1}),gar:u({mil:2,art:1}),fortKind:'fort'}];
let n=0;for(let i=0;i<35;i++){const c=battleCauses(fight(kinds[i%kinds.length]));assert(c.length);n++;seen[c[0].key]=(seen[c[0].key]||0)+1;for(const x of c.slice(0,2))assert(x.text.length<=80,x.text)}
assert(Object.keys(seen).length>=6,JSON.stringify(seen));assert(Math.max(...Object.values(seen))<=n*.45,JSON.stringify(seen));
console.log('Battle reasons: measured causes, short text and variety pass.',JSON.stringify(seen));
