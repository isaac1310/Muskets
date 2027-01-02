// Besiegers keep their guns: the front line walks up beside them, everyone fires at horsemen riding out, and most sieges reach a breach.
const fs=require('fs'),assert=require('assert');
const UT=['mil','inf','cav','hus','art','how'],zeroU=()=>Object.fromEntries(UT.map(t=>[t,0]));
const addU=(a,b)=>Object.fromEntries(UT.map(t=>[t,(a[t]||0)+(b[t]||0)])),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let q=11;Math.random=()=>(q=(q*16807)%2147483647)/2147483647;
eval(fs.readFileSync(__dirname+'/../game/battle.js','utf8').replace(/^const /gm,'var '));
const siege=(att,fk)=>makeBattle({att:{...zeroU(),...att},def:{...zeroU(),inf:2,mil:1,cav:1},gar:{...zeroU(),mil:2,art:1},fortKind:fk,terrain:'plains'});
{const B=siege({inf:6,art:2},'fort');B.player=-1;for(let i=0;i<30*20;i++)stepBattle(B,1/30);const gun=B.regs.find(r=>r.side===0&&r.type==='art'),front=B.regs.filter(r=>r.side===0&&isFoot(r.type)&&r.row===0);
 assert(front.every(r=>r.y<gun.y+50),'The front line stays with its guns');assert(front.every(r=>r.y>gun.y-5),'but not ahead of them')}
// Howitzers work on the walls from beyond the reach of the wall guns.
{const B=siege({inf:4,how:2},'fort');B.player=-1;for(let i=0;i<30*30;i++)stepBattle(B,1/30);const h=B.regs.find(r=>r.side===0&&r.type==='how'),w=B.regs.find(r=>r.side===1&&r.gar&&r.type==='art');assert.equal(h.hs,'ready');assert(Math.hypot(h.x-w.x,h.y-w.y)>BT.artRange)}
// Holding foot and guns turn on horsemen close by.
{const B=makeBattle({att:{...zeroU(),inf:2,art:1},def:{...zeroU(),inf:2,cav:1},terrain:'plains'});const c=B.regs.find(r=>r.type==='cav'),i=B.regs.find(r=>r.side===0&&r.type==='inf'),g=B.regs.find(r=>r.side===0&&r.type==='art');i.ord='stand';g.ord='walls';c.x=i.x;c.y=i.y-60;assert.equal(pickTarget(B,i),c);c.x=g.x;c.y=g.y-60;assert.equal(pickTarget(B,g),c)}
let n=0,open=0;for(const fk of['fort','palisade','capital'])for(let i=0;i<4;i++){const B=siege({inf:6,art:1,how:2},fk);B.player=-1;while(!B.done&&B.t<300)stepBattle(B,1/20);n++;open+=B.breaches.length>0}
assert(open>=n*.75,`${open} of ${n} sieges reached a breach`);
console.log(`Siege guns: escort, self-defence, howitzer reach and breaches (${open} of ${n}) pass.`);
