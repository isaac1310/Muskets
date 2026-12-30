// Houses inside a city can be shot down during a battle; each crown's strength works; slower marching keeps battles inside the limit.
const fs=require('fs'),assert=require('assert');
const UT=['mil','inf','cav','hus','art','how'],zeroU=()=>Object.fromEntries(UT.map(t=>[t,0]));
const addU=(a,b)=>Object.fromEntries(UT.map(t=>[t,(a[t]||0)+(b[t]||0)])),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let q=11;Math.random=()=>(q=(q*16807)%2147483647)/2147483647;
eval(fs.readFileSync(__dirname+'/../game/battle.js','utf8'));
const siege=()=>makeBattle({att:{...zeroU(),inf:8,art:4,how:3},def:{...zeroU(),inf:5,mil:2,art:1},terrain:'plains',fortKind:'capital',city:3});
// Every house takes its damage, falls once, shakes the defenders and stops being cover.
{const B=siege();B.player=0;assert(B.town.length>5);const h=B.town.find(x=>!x.gone),men=B.regs.filter(r=>r.side===1&&r.type!=='gen'),before=men.map(r=>r.mor);
 hitHouse(B,h,1,false,h.x,h.y);assert(!h.gone);for(let i=0;i<60&&!h.gone;i++)hitHouse(B,h,12,false,h.x,h.y);assert(h.gone,'Enough shot brings a house down');
 assert(men.some((r,i)=>r.mor<before[i]),'A falling house shakes the garrison');const m=men.map(r=>r.mor);hitHouse(B,h,99,true,h.x,h.y);assert.deepEqual(men.map(r=>r.mor),m,'A ruin cannot fall twice')}
// Guns can be told to shoot at one house; foot soldiers cannot.
{const B=siege();B.player=0;const h=B.town.find(x=>!x.gone),gun=B.regs.find(r=>r.side===0&&r.type==='art'),foot=B.regs.find(r=>r.side===0&&r.type==='inf');assert(orderHouse(B,gun,h)!==false);assert.equal(gun.houseTarget,h);assert(!orderHouse(B,foot,h));h.gone=true;assert(!orderHouse(B,gun,h))}
// A whole siege with guns on the walls damages some houses and stays finite.
{const B=siege();B.player=0;B.orders[0]={foot:'stand',horse:'wait',guns:'walls'};for(let i=0;i<30*70&&!B.done;i++)stepBattle(B,1/30);assert(B.town.some(h=>h.gone||h.hit||h.fire||h.hp<(h.max??1e9)),'Shot over the walls lands in the city');assert(B.regs.every(r=>Number.isFinite(r.x+r.y+r.mor)))}
// Strengths: compare the same moment with and without them.
const pair=p=>{const B=makeBattle({att:{...zeroU(),inf:2,cav:1},def:{...zeroU(),inf:2},terrain:'plains',perk:[p,null]});B.player=0;return{B,r:B.regs.find(r=>r.side===0&&r.type==='inf'),h:B.regs.find(r=>r.side===0&&r.type==='cav')}};
{const loss=p=>{const {B,r}=pair(p),m0=r.mor;kill(B,r.men.find(m=>m.alive&&!m.role));return m0-r.mor};assert(loss('firm')<loss(null))}
{const speed=p=>{const {B,r}=pair(p);r.ord='advance';const y=r.y;for(let i=0;i<60;i++)stepBattle(B,1/30);return Math.abs(r.y-y)};assert(speed('march')>speed(null)*1.05)}
{const load=p=>{const {B,r}=pair(p),e=B.regs.find(x=>x.side===1);r.ord='stand';r.target=e;r.reload=10;foot(B,r,e,300,1);return 10-r.reload};assert(load('reload')>load(null))}
// Battles end by themselves well before the time limit.
{let t=0;for(let k=0;k<4;k++){const B=makeBattle({att:{...zeroU(),inf:6,cav:2,art:2},def:{...zeroU(),inf:6,cav:2,art:2},terrain:'plains'});B.player=-1;while(!B.done&&B.t<290)stepBattle(B,1/30);assert(B.done);t+=B.t}assert(t/4<150,'average '+t/4)}
console.log('City fight: falling houses, house targets, crown strengths and battle length pass.');
