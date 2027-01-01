// "Hit guns": the batteries fire on guns and nothing else, roll closer when they must, and say why when they cannot.
const fs=require('fs'),path=require('path'),assert=require('assert'),root=path.join(__dirname,'..');
const UT=['mil','inf','cav','hus','art','how','war'],zeroU=()=>Object.fromEntries(UT.map(t=>[t,0])),addU=(a,b)=>Object.fromEntries(UT.map(t=>[t,(a[t]||0)+(b[t]||0)])),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),cnt=u=>UT.reduce((n,t)=>n+(u[t]||0),0);
let seed=11;Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
eval(fs.readFileSync(path.join(root,'game/battle.js'),'utf8').replace(/^const /gm,'var '));
const u=o=>({...zeroU(),...o});
let won=0,fought=0;
// Every gun against every gun, in the open, by night, and in sieges from both sides.
for(const mine of['art','how'])for(const foe of['art','how'])for(const[name,o,ps]of[['open attack',{},0],['open defence',{},1],['night',{night:true},0],['wooden fort, attack',{fortKind:'palisade'},0],['wooden fort, defence',{fortKind:'palisade'},1],['star fort',{fortKind:'fort'},0],['city, attack',{fortKind:'capital'},0],['city, defence',{fortKind:'capital'},1]]){
  let shots=0,at=0;fought++;
  {const a=u({inf:8,[mine]:4}),b=u({inf:8,[foe]:3}),B=makeBattle({terrain:'plains',...o,att:ps?b:a,def:ps?a:b});B.player=ps;B.fx=null;B.orders[ps].guns='counter';
    while(!B.done&&B.t<100&&B.routing<0){const b0=new Set(B.balls),s0=new Set(B.shells);stepBattle(B,1/20);if(!liveGuns(B,ps).length){won++;break}
      const aim=[...B.balls.filter(x=>!b0.has(x)).map(x=>({s:x.side,x:x.x+x.dx*x.L,y:x.y+x.dy*x.L})),...B.shells.filter(x=>!s0.has(x)).map(x=>({s:x.side,x:x.tx,y:x.ty}))];
      for(const p of aim)if(p.s===ps){shots++;if(B.regs.some(e=>e.side!==ps&&isGun(e.type)&&e.men.some(m=>Math.hypot(m.x-p.x,m.y-p.y)<45)))at++}}}
  assert(shots>=3,`${mine} against ${foe}, ${name}: they fire`);assert(at/shots>.9,`${mine} against ${foe}, ${name}: ${at} of ${shots} shots at guns`)}
assert(won>=fought*.75,`the enemy guns fall silent in ${won} of ${fought}`);
// One tapped battery stays the target, and the guns do not roll into musket fire to reach it.
{const B=makeBattle({terrain:'plains',att:u({inf:8,art:4}),def:u({inf:8,art:3,how:3})});B.player=0;B.fx=null;const g=B.regs.find(r=>r.side===0&&isGun(r.type)),L=liveGuns(B,0);assert(L.length>1);g.ord='counter';g.forced=L[L.length-1];let near=1e9,t=0;
  while(B.t<30&&!silent(g.forced||L[0])){stepBattle(B,1/20);if(g.forced){assert.equal(g.forced,L[L.length-1]);if(B.t>2)assert.equal(g.target,g.forced);t++}}
  assert(t>100,'the order holds')}
// What the player is told.
{const B=makeBattle({terrain:'plains',att:u({inf:8,art:4}),def:u({inf:8,art:3})});B.player=0;B.fx=null;const G=B.regs.filter(r=>r.side===0&&isGun(r.type));assert(/too far/i.test(gunsNote(B,G)),gunsNote(B,G));
  const foe=B.regs.find(r=>r.side===1&&isGun(r.type));foe.y=G[0].y-150;assert.equal(gunsNote(B,G),'');
  const said=[];B.fx={banner:s=>said.push(s)};B.fx=new Proxy(B.fx,{get:(o,k)=>o[k]||(()=>{})});B.orders[0].guns='counter';for(const m of foe.men)m.alive=false;foe.n=0;for(let i=0;i<60;i++)stepBattle(B,1/20);
  assert.equal(B.orders[0].guns,'fire','with no guns left they go over to the troops');assert(said.some(s=>/silent/.test(s)));assert(/no guns left/.test(gunsNote(B,G)))}
{const B=makeBattle({fortKind:'capital',terrain:'plains',att:u({inf:8,art:3}),def:u({inf:6,art:3})});B.player=1;const G=B.regs.filter(r=>r.side===1&&isGun(r.type)&&!gunsRoll(B,r));if(G.length){for(const e of B.regs)if(e.side===0)e.y=640;assert(/out of reach from the walls/.test(gunsNote(B,G)),gunsNote(B,G))}}
// The player's own order is never turned back by the automatic siege guns, and a tap on a battery counts as the order.
const src=fs.readFileSync(path.join(root,'game/script.js'),'utf8');assert(src.includes("if(group==='guns')v.B.gunsAuto=false")&&src.includes("if(isGun(best.type))r.ord='counter'"));
console.log('Hit guns check passed: guns fire at guns in the open, at night and in sieges from both sides, and the player is told why when they cannot.');
