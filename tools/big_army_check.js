// Great armies keep air between their battalions: when drawn up, and while the first line fights.
const fs=require('fs'),assert=require('assert');
const UT=['mil','inf','cav','hus','art','how'],zeroU=()=>Object.fromEntries(UT.map(t=>[t,0]));
const addU=(a,b)=>Object.fromEntries(UT.map(t=>[t,(a[t]||0)+(b[t]||0)])),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let q=7;Math.random=()=>(q=(q*16807)%2147483647)/2147483647;
eval(fs.readFileSync(__dirname+'/../game/battle.js','utf8').replace(/^const /gm,'var '));
const mixed=(B,s)=>{const M=B.regs.filter(r=>r.side===s&&r.n&&!r.broken&&isFoot(r.type)).flatMap(r=>r.men.filter(m=>m.alive&&!m.role).map(m=>[m.x,m.y,r]));return M.filter(a=>M.some(b=>b[2]!==a[2]&&Math.abs(a[0]-b[0])<9&&Math.abs(a[1]-b[1])<11)).length/M.length};
for(const u of [{inf:12,cav:2,art:2},{inf:20,cav:2,art:3,how:1},{inf:30,cav:4,hus:2,art:8,how:4}]){const B=makeBattle({att:{...zeroU(),...u},def:{...zeroU(),...u},gar:zeroU(),fortKind:'',city:0,terrain:'plains'});B.player=0;
  const men=B.regs.filter(r=>r.side===0&&r.type==='inf').reduce((n,r)=>n+r.n0,0),full=Math.min(1,1200/menOfU({...zeroU(),...u}));
  assert(B.regs.filter(r=>isFoot(r.type)).every(r=>r.n0<=60),'No battalion is a solid block');assert(Math.abs(B.k*B.each-full)<1e-9,'The count still shows every man');assert(men*B.each>u.inf*20);
  assert(mixed(B,0)<.03&&mixed(B,1)<.03,`${u.inf}: drawn up apart`);for(const t of [10,20,30]){while(B.t<t&&!B.done)stepBattle(B,1/30);for(const s of [0,1])assert(mixed(B,s)<.12,`${u.inf} infantry, side ${s}, ${t}s: ${Math.round(mixed(B,s)*100)}% of the men stand in another battalion`)}}
// A reserve that is chosen by hand does not wait.
{const B=makeBattle({att:{...zeroU(),inf:12},def:{...zeroU(),inf:12},gar:zeroU(),fortKind:'',terrain:'plains'});B.player=0;const r=B.regs.find(r=>r.side===0&&r.row===1),tg=B.regs.find(o=>o.side===1&&o.row===0);for(const o of B.regs)if(o.side===0&&o.row===0)o.y=r.y-50;assert(inReserve(B,r,tg));r.relief=-1;assert(!inReserve(B,r,tg))}
console.log('Big armies: space between battalions, full head count and the second line pass.');
