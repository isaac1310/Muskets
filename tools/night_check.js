// Night sieges, ambush, fire and fall back, native warriors, rangers and the fallen flag.
const fs=require('fs'),path=require('path'),assert=require('assert'),root=path.join(__dirname,'..');
const UT=['mil','inf','cav','hus','art','how','war'],zeroU=()=>Object.fromEntries(UT.map(t=>[t,0])),addU=(a,b)=>Object.fromEntries(UT.map(t=>[t,(a[t]||0)+(b[t]||0)])),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),cnt=u=>UT.reduce((n,t)=>n+(u[t]||0),0);
let seed=7;const R0=Math.random;Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
eval(fs.readFileSync(path.join(root,'game/battle.js'),'utf8').replace(/^const /gm,'var '));
const u=o=>({...zeroU(),...o}),make=o=>{const B=makeBattle({terrain:'plains',...o});B.player=-1;B.fx=null;return B},run=(B,sec,f)=>{const end=B.t+sec;while(!B.done&&B.t<end){stepBattle(B,1/20);f?.()}return B};
const wild=(B,s=1)=>B.regs.filter(r=>r.side===s&&isWild(r.type));
// Night: full dark, then morning. Only the shot from afar suffers, and only in the dark.
{const B=make({fortKind:'palisade',night:true,att:u({inf:5}),def:u({inf:3})});assert.equal(nightness(B),1);B.t=NIGHT.day+1;assert.equal(nightness(B),0);const D=make({fortKind:'palisade',att:u({inf:5}),def:u({inf:3})});assert.equal(nightness(D),0)}
// Only militia and warriors, only in a forest without walls.
{const B=make({terrain:'forest',att:u({inf:5}),def:u({inf:2,mil:2,war:1})});for(const r of B.regs)assert.equal(!!canAmbush(B,r),isWild(r.type),r.type);
  const P=make({att:u({inf:5}),def:u({mil:3})});assert(wild(P).every(r=>!canAmbush(P,r)),'no woods, no ambush');const F=make({terrain:'forest',fortKind:'palisade',att:u({inf:5}),def:u({mil:3})});assert(wild(F).every(r=>!canAmbush(F,r)),'not from behind a wall')}
// They lie down, stay unseen until the enemy is near, and then strike with a shock.
{let sprung=0,calm=0;for(let k=0;k<6;k++){const B=make({terrain:'forest',att:u({inf:6}),def:u({inf:3,mil:2,war:1})});run(B,3);const hid=wild(B).filter(r=>r.hidden);assert(hid.length,'somebody hides');const seen=new Map();
  run(B,90,()=>{for(const r of hid)if(!r.hidden&&!seen.has(r)&&r.n&&!r.broken){seen.set(r,B.t);const d=Math.min(...B.regs.filter(e=>e.side===0&&e.n).map(e=>Math.hypot(e.x-r.x,e.y-r.y)));if(B.insights.some(x=>x.key.startsWith('ambush'))){sprung++;calm+=B.t;assert(d<=AMBUSH.near*1.6,'from close by '+d)}}})}
  assert(sprung>=4,'the trap closes '+sprung);assert(calm/sprung>12,'not before the enemy has come up '+calm/sprung)}
// Fire and fall back: one volley, then back at a run, and the unit is whole again.
{const B=make({att:u({inf:5}),def:u({inf:4,mil:2})});B.wildSet=true;const m=wild(B);for(const r of m)assert(orderFallBack(B,r));let ran=0;run(B,110,()=>{if(m.some(r=>r.fallT))ran=1});assert(ran,'they fell back');const r=B.regs.find(r=>r.type==='inf');assert(!canFallBack(B,r),'line infantry does not')}
// Rangers: the militia of a hardened army, never the town's.
{const B=make({fortKind:'palisade',gren:[false,true],att:u({inf:4}),def:u({mil:2}),gar:u({mil:2})});const m=B.regs.filter(r=>r.side===1&&r.type==='mil');assert(m.some(r=>r.ranger&&r.look==='ranger'&&/Rangers/.test(r.label))&&m.some(r=>!r.ranger));
  run(B,40);assert(m.some(r=>r.wallPost||r.men.some(x=>x.post)),'militia and rangers man the wall')}
// A fallen flag is picked up, twice at most.
{const B=make({att:u({inf:4}),def:u({inf:4})}),r=B.regs.find(r=>r.type==='inf'&&r.flagman);for(const want of[true,true,false]){r.flagman.alive=false;const before=r.mor=50;assert.equal(!!raiseFlag(B,r),want);if(want){assert(r.flagman.alive&&r.mor>before)}}}
console.log('Night, ambush, fall back, warriors, rangers and flags pass.');
