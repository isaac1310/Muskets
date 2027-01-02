// The player's defenders obey every order, also through their own gate; guns leave finished targets.
const fs=require('fs'),assert=require('assert');
const UT=['mil','inf','cav','hus','art','how'],zeroU=()=>Object.fromEntries(UT.map(t=>[t,0]));
const addU=(a,b)=>Object.fromEntries(UT.map(t=>[t,(a[t]||0)+(b[t]||0)])),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let q=11;Math.random=()=>(q=(q*16807)%2147483647)/2147483647;
eval(fs.readFileSync(__dirname+'/../game/battle.js','utf8').replace(/^const /gm,'var '));
const quiet={foot:'stand',horse:'wait',guns:'stand'};
const run=(B,sec,ord)=>{for(let i=0;i<30*sec;i++){stepBattle(B,1/30);B.orders[0]={...quiet};if(ord)B.orders[1]={...ord}}};
const make=o=>makeBattle({att:{...zeroU(),inf:4,art:1},def:{...zeroU(),inf:1,mil:1,cav:1,art:1},gar:{...zeroU(),mil:3,inf:1,art:1},terrain:'plains',...o});
for(const o of [{},{fortKind:'capital',city:3},{fortKind:'fort'},{fortKind:'palisade'}])for(const ord of ['advance','charge','flank','goal','stay']){
  const B=make(o);B.player=1;B.orders[1]={foot:'ready',horse:'wait',guns:'stand'};
  const foot=B.regs.filter(r=>r.side===1&&isFoot(r.type)),at=foot.map(r=>[r.x,r.y]);assert(foot.some(r=>r.gar&&r.type==='mil'));
  for(const r of foot)if(ord==='goal')r.goal={x:r.x,y:r.y+90};else if(ord!=='stay')r.ord=ord;
  run(B,18);foot.forEach((r,i)=>{const d=Math.hypot(r.x-at[i][0],r.y-at[i][1]);
    if(ord==='stay')assert(d<1,'Hold means hold');else assert(d>20,`${r.label} ignores ${ord} (${o.fortKind||'open field'})`)});
}
// The computer's town guard keeps its post, and nobody but the defender uses the gate.
for(const o of [{},{fortKind:'capital',city:3}]){const B=make(o);B.player=0;const g=B.regs.filter(r=>r.gar),at=g.map(r=>r.y);run(B,18,{foot:'advance',horse:'wait',guns:'fire'});g.forEach((r,i)=>assert.equal(r.y,at[i]));
  if(o.fortKind){const a=B.regs.find(r=>r.side===0&&r.type==='inf');a.x=200;a.y=240;for(let i=0;i<300;i++)moveToward(B,a,200,120,20,1/30,2);assert(!inside(B,a.x,a.y),'Attackers need a breach')}}
// Finished batteries are left alone: by Hit guns, by a direct order, and shot by shot.
const wreck=r=>{for(const m of r.men)if(m.crew)for(const c of m.crew)c.alive=false};
{const B=makeBattle({att:{...zeroU(),inf:2,art:2},def:{...zeroU(),inf:3,art:2,how:1},terrain:'plains'});B.player=0;const g=B.regs.find(r=>r.side===0&&r.type==='art'),e=B.regs.find(r=>r.side===1&&r.type==='art'),h=B.regs.find(r=>r.side===1&&r.type==='how');
 g.ord='counter';e.x=g.x;e.y=g.y-150;h.x=g.x+30;h.y=g.y-170;assert.equal(pickTarget(B,g),e);
 e.men.find(m=>m.crew).crew.forEach(c=>c.alive=false);for(let i=0;i<60;i++){const v=rndAlive(e);assert(v.role||operational(v),'No shots at a gun without a crew while others still fire')}
 wreck(e);assert(e.n>0&&silent(e));assert.equal(pickTarget(B,g),h,'On to the next enemy gun');wreck(h);assert(isFoot(pickTarget(B,g).type),'No guns left: ordinary targets');
 g.forced=e;assert.notEqual(pickTarget(B,g),e);assert.equal(g.forced,null);
 const f=B.regs.find(r=>r.side===1&&r.type==='inf');g.forced=f;f.broken=true;f.x=g.x;f.y=g.y-BT.artRange-40;pickTarget(B,g);assert.equal(g.forced,null,'Guns let a fled unit go')}
assert(BT.howRange>BT.artRange&&BT.howRange===350);
console.log('Defender orders: town militia, gates, held posts, finished batteries and howitzer range pass.');
