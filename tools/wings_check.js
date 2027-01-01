// Units at the sides join the fight, units that hold only turn, and a cannonball sometimes goes on through several lines.
const fs=require('fs'),assert=require('assert'),path=require('path');
const UT=['mil','inf','cav','hus','art','how'],zeroU=()=>Object.fromEntries(UT.map(t=>[t,0])),addU=(a,b)=>Object.fromEntries(UT.map(t=>[t,(a[t]||0)+(b[t]||0)])),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let q=7;Math.random=()=>(q=(q*16807)%2147483647)/2147483647;eval(fs.readFileSync(path.join(__dirname,'../game/battle.js'),'utf8').replace(/^const /gm,'var '));
const drop=(B,keep)=>{B.regs=B.regs.filter(r=>keep.includes(r)||r.type==='gen')};
const put=(r,x,y)=>{for(const m of r.men){m.x+=x-r.x;m.y+=y-r.y}r.x=x;r.y=y;r.form='line';r.forming=false;r.formT=9};
for(const side of[0,1]){// The left unit has nobody in front of it; its neighbour fights in the middle.
  const setup=o=>{const B=makeBattle({att:{...zeroU(),inf:3},def:{...zeroU(),inf:3},gar:zeroU(),fortKind:'',city:0,terrain:'plains'}),us=B.regs.filter(r=>r.side===side&&r.type==='inf'),them=B.regs.filter(r=>r.side!==side&&r.type==='inf');B.player=side;drop(B,[us[0],us[1],them[0],them[1]]);const f=side?-1:1;
    put(us[0],70,450+60*f);put(us[1],200,450+60*f);put(them[0],200,450-50*f);put(them[1],70,450-210*f);us[0].ord=o;us[1].ord='ready';them[0].ord='ready';them[1].ord='ready';for(const r of[...us,...them]){r.row=0;r.mor=100}B.orders[side].foot=o;return{B,r:us[0],near:them[0]}};
  let {B,r,near}=setup('advance');assert.equal(pickTarget(B,r),near,'turns in on the enemy beside it');let n=near.n,hit=false;const V=volley;volley=(b,a,t,...z)=>{if(a===r&&t===near)hit=true;return V(b,a,t,...z)};for(let i=0;i<30*30&&!hit;i++){near.mor=100;stepBattle(B,1/30)}assert(hit,'side '+side+' fires into his flank');
  ({B,r,near}=setup('ready'));const at=[r.x,r.y];for(let i=0;i<20*30;i++){near.mor=100;near.reload=9;stepBattle(B,1/30)}assert(Math.hypot(r.x-at[0],r.y-at[1])<3,'a unit that holds stays in its place');volley=V}
// The second line on a wing comes in soon after the first volleys.
{const B=makeBattle({att:{...zeroU(),inf:6},def:{...zeroU(),inf:6},gar:zeroU(),fortKind:'',city:0,terrain:'plains'}),r=B.regs.find(x=>x.side===0&&x.type==='inf'&&x.row===1&&onWing(x)),f=B.regs.find(x=>x.side===0&&x.row===0&&Math.abs(x.x-r.x)<40);f.y=r.y-60;f.n=f.n0;B.t=20;B.fightT=null;assert(inReserve(B,r,r));B.fightT=20;assert(inReserve(B,r,r));B.t=32;assert(!inReserve(B,r,r))}
// Cannonballs: most stop in one or two units, some go through three lines.
{const units=[];for(let i=0;i<400;i++){const B=makeBattle({att:{...zeroU(),art:1},def:{...zeroU(),inf:3},gar:zeroU(),fortKind:'',city:0,terrain:'plains'}),L=B.regs.filter(r=>r.side===1&&r.type==='inf');L.forEach((r,k)=>put(r,200,400-k*56));const g=B.regs.find(r=>r.type==='art');drop(B,[...L,g]);const far=Math.random()<BT.through,b={x:200,y:405,dx:0,dy:-1,fly:3,L:150,roll:far?BT.farRoll:BT.bounce,far,side:0,reg:g,hit:new Set(),bnc:0};B.balls.push(b);const n=L.map(r=>r.n);for(const r of L)r.ord='stand';for(let k=0;k<60;k++)stepBattle(B,1/30);units.push(L.filter((r,k)=>r.n<n[k]).length)}
 const three=units.filter(n=>n>=3).length/units.length;assert(three>.05&&three<.5,'balls through three lines '+three);console.log('through three lines: '+Math.round(three*100)+'% of balls')}
console.log('wings join the fight, holding units stay, cannonballs go through: ok');
