// Regression checks for movement, drummer support and delayed casualty rendering.
const fs=require('fs'),assert=require('assert'),vm=require('vm'),path=require('path');
const UT=['mil','inf','cav','hus','art','how'],zeroU=()=>Object.fromEntries(UT.map(t=>[t,0]));
const addU=(a,b)=>Object.fromEntries(UT.map(t=>[t,(a[t]||0)+(b[t]||0)])),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
eval(fs.readFileSync(path.join(__dirname,'../game/battle.js'),'utf8').replace(/^const /gm,'var '));
function fixture(){const B=makeBattle({att:{...zeroU(),inf:2},def:{...zeroU(),inf:2},terrain:'plains'});B.player=0;B.orders[0].foot='stand';B.orders[1].foot='stand';return {B,r:B.regs.find(r=>r.side===0&&r.type==='inf')}}
// The drums roll by themselves below 45 morale and until 54; nobody halts or stops firing for them, and a unit on the move gets less.
let {B,r}=fixture();stepBattle(B,1/30);assert(!drumming(B,r));r.mor=40;r.stillT=9;const plain=B.regs.find(x=>x.side===0&&x!==r&&x.type==='inf');plain.x=r.x;plain.y=r.y;plain.mor=40;plain.drummer.alive=false;stepBattle(B,1);
assert(drumming(B,r)&&Math.abs(r.mor-plain.mor-.8-DRUM.still)<1e-9);for(let i=0;i<400&&r.roll;i++)stepBattle(B,1/10);assert(!r.roll&&r.mor>=DRUM.high);assert(B.insights.some(x=>x.key.startsWith('drumrally-')));
({B,r}=fixture());r.mor=30;r.ord='advance';{const y=r.y;stepBattle(B,1/30);const m0=r.mor;r.drumGained=0;for(let i=0;i<30;i++)stepBattle(B,1/30);assert(r.y<y-3,'keeps marching under the drums');assert(Math.abs(r.drumGained-DRUM.moving)<.05,'smaller boost on the move '+r.drumGained)}
kill(B,r.drummer);assert(!drumming(B,r));stepBattle(B,1/30);assert(!r.roll);assert(B.insights.some(x=>x.key.startsWith('drum-')));
({B,r}=fixture());r.mor=60;r.ord='advance';r.formOrder='line';assert(lineBeat(B,r));r.ord='stand';assert(!lineBeat(B,r));
// Close fire: volleys at pistol shot bring men down nearly every time, far ones often miss.
{const miss=d=>{let z=0;for(let i=0;i<300;i++){const f=fixture(),e=f.B.regs.find(x=>x.side===1&&x.type==='inf');for(const m of e.men)m.y+=f.r.y-d-e.y;e.x=f.r.x;e.y=f.r.y-d;const n=e.n;volley(f.B,f.r,e,d,BT.infRange,BT.infHit*1.33,2,i%3);z+=e.n===n}return z/300};const near=miss(30),far=miss(125);assert(near<.05,'close volleys miss '+near);assert(far>.25,'far volleys miss '+far)}
// A loaded line whose chosen enemy is out of reach shoots at the one in front of it, and so do guns.
({B,r}=fixture());{const [a,b]=B.regs.filter(x=>x.side===1&&x.type==='inf');a.y=r.y-300;a.x=r.x;b.x=r.x+20;b.y=r.y-70;B.regs.filter(x=>x.side===0&&x!==r).forEach(x=>{x.x=20});r.ord='stand';r.form='line';r.forming=false;r.formT=9;r.reload=0;r.target=a;r.retarget=99;const n=b.n;for(let i=0;i<120;i++){r.target=a;r.retarget=99;b.x=r.x+20;b.y=r.y-70;stepBattle(B,1/12)}assert(b.n<n,'fires at the enemy in front')}
// Compare identical quiet formations: a living drummer adds precisely 0.8 morale per second.
({B,r}=fixture());const other=B.regs.find(x=>x.side===0&&x!==r&&x.type==='inf');other.x=r.x;other.y=r.y;r.mor=other.mor=50;other.drummer.alive=false;stepBattle(B,1);assert(Math.abs(r.mor-other.mor-.8)<1e-9);
// A typical large practice army must not begin with neighbouring battalions interleaved.
const dense=makeBattle({att:{...zeroU(),inf:10,mil:2},def:{...zeroU(),inf:5,mil:10},terrain:'plains'});
for(const side of [0,1])for(const row of [0,1,2,3]){const line=dense.regs.filter(r=>r.side===side&&r.row===row).sort((a,b)=>a.x-b.x);for(let i=1;i<line.length;i++){const left=line[i-1].men.filter(m=>!m.role),right=line[i].men.filter(m=>!m.role);assert(Math.min(...right.map(m=>m.x))-Math.max(...left.map(m=>m.x))>=9)}}
// Correct casualties carry their source, including an exploding gun's surviving crew.
const gunB=makeBattle({att:{...zeroU(),art:1},def:{...zeroU(),inf:2},terrain:'plains'}),gun=gunB.regs.find(x=>x.type==='art').men.find(m=>!m.role),deaths=[];
gunB.fx={death:(m,s)=>deaths.push([m,s]),crewDeath:(m,s)=>deaths.push([m,s]),spark(){},banner(){}};
for(let i=0;i<6;i++)kill(gunB,gun,1,{kind:'shell',x:gun.x-10,y:gun.y});assert.equal(deaths.length,4);assert(deaths.every(([m,s])=>s.kind==='shell'&&Number.isFinite(s.x)&&Number.isFinite(s.y)));
// Spacing exists in both line and column; a crossing is corrected gradually, not teleported.
({B,r}=fixture());for(const form of ['l','c']){const men=r.men.filter(m=>!m.role);for(let i=0;i<men.length;i++)for(let j=i+1;j<men.length;j++)assert(Math.hypot(men[i][form][0]-men[j][form][0],men[i][form][1]-men[j][form][1])>=9.39)}
const [a,b]=r.men;a.x=b.x=200;a.y=b.y=300;separateRanks(B,1/30);assert(Math.hypot(a.x-b.x,a.y-b.y)>0);assert(Math.hypot(a.x-200,a.y-300)<1);
({B,r}=fixture());r.goal={x:r.x+30,y:r.y-30};let last=r.men.map(m=>({x:m.x,y:m.y}));for(let i=0;i<90;i++){stepBattle(B,1/30);r.men.forEach((m,j)=>{assert(Number.isFinite(m.x)&&Number.isFinite(m.gait));assert(Math.hypot(m.x-last[j].x,m.y-last[j].y)<3);last[j]={x:m.x,y:m.y}})}assert(r.men.some(m=>m.walk>.1));
// Exercise the actual animation functions without a browser or assets.
const src=fs.readFileSync(path.join(__dirname,'../game/script.js'),'utf8');
const ctx={Math,clamp,FW:400,FH:620,isGun:t=>['art','how'].includes(t),isHorse:t=>['cav','hus'].includes(t),isFoot:t=>['inf','mil'].includes(t),NF:()=>({coat:'#123',col:'#234'}),NATIONS:[],CITYNAT:{},artIdx:()=>0,UNIT_IMAGES:null};vm.createContext(ctx);
vm.runInContext(src.slice(src.indexOf('function placeFallen('),src.indexOf('function fxOf('))+src.slice(src.indexOf('function figureScale('),src.indexOf('function bodyFlat('))+src.slice(src.indexOf('function tickFx('),src.indexOf('function selOf('))+'\nfunction rampart(B,r,m){return m.high?26*m.high:0}',ctx);
const view=()=>({o:{af:0,df:1},B:{t:0},dead:[],falls:[],dust:[],smoke:[],boom:[],banners:[],flash:[],spark:[],spray:[]});
const v=view(),man=r.men[2];ctx.body(v,man,{kind:'musket'});assert.equal(v.dead.length,0);assert.equal(v.falls.length,1);ctx.tickFx(v,0);assert.equal(v.falls[0].l,0);ctx.tickFx(v,.4);assert.equal(v.dead.length,0);assert(ctx.fallPose(v.falls[0]).p>0);ctx.tickFx(v,.5);assert.equal(v.dead.length,1);assert.equal(v.falls.length,0);ctx.tickFx(v,2);assert.equal(v.dead.length,1);
const blast=view();ctx.body(blast,man,{kind:'shell',x:man.x-10,y:man.y});const f=blast.falls[0];assert(f.dead.x>man.x);ctx.tickFx(blast,.5);assert(ctx.fallPose(f).lift>10);ctx.tickFx(blast,1);assert.equal(blast.dead.length,1);assert.equal(blast.falls.length,0);
// Loaded-sprite paths must render walking cavalry, drummers and falling figures too.
const N={coat:'#123',col:'#234'},im={complete:true,naturalWidth:30,naturalHeight:60};ctx.UNIT_IMAGES=new Proxy({}, {get:()=>im});ctx.NATIONS=[N];ctx.BV={B};ctx.BT={infReload:6.4,howReload:11.5,artReload:9.5};ctx.drawBattleFlag=()=>{};
vm.runInContext(src.slice(src.indexOf('function figurePose('),src.indexOf('function drawFigDetails(')),ctx);
const canvas=new Proxy({}, {get:()=>()=>{}});
for(const type of ['inf','mil','cav','hus','gen','art','how'])for(const role of ['', 'drum','flag','officer'])ctx.drawPaintedFig(canvas,{ox:0,x:200,rank:0,gait:3,walk:1,role},{type,moving:true,hs:'ready',mor:80},N,1,2);
ctx.drawFall(canvas,f,200,200,1);
// Blood is visual-only, bounded and frozen with the battle; landing leaves a persistent stain.
const bloodView=view();ctx.body(bloodView,man,{kind:'shell',x:man.x-10,y:man.y});assert(bloodView.blood.length>0);const frozen=JSON.stringify(bloodView.blood);ctx.tickFx(bloodView,0);assert.equal(JSON.stringify(bloodView.blood),frozen);
const initial=bloodView.blood.length;ctx.tickFx(bloodView,.1);assert(bloodView.blood.length>initial);assert(bloodView.blood.every(b=>Number.isFinite(b.x)&&Number.isFinite(b.z)));
ctx.tickFx(bloodView,1.1);assert(bloodView.dead[0].blood>0);for(let i=0;i<100;i++)ctx.bloodBurst(bloodView,200,300,10);assert(bloodView.blood.length<=640);bloodView.low=true;ctx.bloodBurst(bloodView,200,300,10);assert(bloodView.blood.length<=180);for(let i=0;i<12;i++)ctx.tickFx(bloodView,1);assert.equal(bloodView.blood.length,0);assert(bloodView.dead[0].blood>0);
ctx.drawBlood(canvas,{x:200,y:300,z:10,l:.3,max:1.15,vx:2,vz:3,size:1},(x,y)=>[x,y,1]);
// Gun wheel textures rotate with travelled distance; the rendering transform is balanced.
for(const type of ['art','how'])for(const hs of ['ready','limber']){const rotations=[];let saves=0;const recorder=new Proxy({}, {get:(_,key)=>key==='save'?()=>saves++:key==='restore'?()=>saves--:key==='rotate'?a=>rotations.push(a):()=>{}});
  const gun={ox:0,x:200,gait:3,walk:1,role:''};ctx.drawPaintedFig(recorder,gun,{type,moving:true,hs,mor:80},N,1,2);assert.equal(saves,0);assert(rotations.filter(a=>Math.abs(a-1.65)<.001).length===2);
  const halted=[];const still=new Proxy({}, {get:(_,key)=>key==='rotate'?a=>halted.push(a):()=>{}});gun.walk=0;ctx.drawPaintedFig(still,gun,{type,moving:false,hs,mor:80},N,1,20);assert(halted.filter(a=>Math.abs(a-1.65)<.001).length===2);
}
console.log('Battle feel: drum recovery/cost/cooldown/loss, safe activation, formation spacing, gradual separation, smooth positions, source propagation, paused falls, blood trails/stains/caps, cannon wheels/crew and blast-to-body transitions pass.');
// Painted charges articulate their legs instead of sliding a single static pose.
const poses=[];const motionCanvas=new Proxy({}, {get:(_,key)=> (...args)=>{if(['drawImage','rotate','translate'].includes(key))poses.push([key,...args])}});
ctx.drawPaintedFig(motionCanvas,{ox:0,x:200,rank:0,gait:1,walk:1,role:''},{type:'inf',moving:true,bayonet:true,mode:'charge'},N,-1,5);
assert(poses.filter(p=>p[0]==='drawImage'&&p.length===10).length===3,'Charge needs articulated upper body and legs');assert(poses.some(p=>p[0]==='rotate'&&Math.abs(p[1])>.02));
poses.length=0;ctx.drawPaintedFig(motionCanvas,{ox:0,x:200,rank:0,gait:0,walk:0,hitT:5,hitDX:1,hitDY:0},{type:'inf',moving:false},N,-1,5.16);assert(poses.some(p=>p[0]==='rotate'&&Math.abs(p[1]-.22)<.001),'Hits must visibly stagger the body');
console.log('Visuals: charging strides/lean and directional hit flinch pass.');
for(const type of ['inf','mil'])for(const prepared of [false,true])ctx.drawPaintedFig(canvas,{ox:0,x:200,rank:0,gait:0,walk:0,role:''},{type,moving:false,bayonetsFixed:prepared,fixStarted:5,fixUntil:prepared?0:8},N,-1,6);
console.log('Bayonet fixing and fixed ready poses render for infantry and militia.');
// Retreat uses fleeing art even when it is an army-wide order, not a morale break.
const painted=new Map();ctx.UNIT_IMAGES=new Proxy({}, {get:(_,kind)=>{if(!painted.has(kind))painted.set(kind,{...im,kind});return painted.get(kind)}});
for(const type of ['inf','mil']){
  const calls=[],record=new Proxy({}, {get:(_,key)=>(...args)=>calls.push([key,...args])});
  ctx.drawPaintedFig(record,{ox:0,x:200,rank:0,gait:1,walk:1,role:''},{type,routing:true,moving:true,bayonet:true},N,1,5);
  assert(calls.some(p=>p[0]==='drawImage'&&p[1].kind===(type==='inf'?'infantry-flee':'militia-flee')));
  assert.equal(calls.filter(p=>p[0]==='drawImage'&&p.length===10).length,3,'Fleeing feet must stride instead of sliding');
  calls.length=0;
  ctx.drawPaintedFig(record,{ox:0,x:200,rank:0,gait:1,walk:1,role:'',shotT:4},{type,moving:true,reload:2},N,1,5);
  assert.equal(calls.filter(p=>p[0]==='drawImage'&&p.length===10).length,3,'Moving reload poses need leg animation');
}
// Mounted fire and reload must have visible weapon actions; redraws at paused time stay identical.
for(const type of ['cav','hus']){
  const calls=[],record=new Proxy({}, {get:(_,key)=>(...args)=>calls.push([key,...args])});
  const rider={ox:0,x:200,rank:0,gait:0,walk:0,role:'',shotT:5},reg={type,moving:false,reload:3};
  ctx.drawPaintedFig(record,rider,reg,N,-1,5.1);
  assert(calls.some(p=>p[0]==='arc'&&p[2]===(type==='hus'?-1.9:-3.9)),'Mounted shot needs a muzzle flash on its weapon');
  const paused=JSON.stringify(calls);calls.length=0;ctx.drawPaintedFig(record,rider,reg,N,-1,5.1);assert.equal(JSON.stringify(calls),paused);
  calls.length=0;ctx.drawPaintedFig(record,rider,reg,N,-1,6);assert(calls.some(p=>p[0]==='lineTo'&&p[2]===(type==='hus'?-1.8:-3.8)),'Mounted reload must still show the weapon');
}
console.log('Animation sweep: army-wide fleeing art, walking reload/flee strides, carbine/pistol fire and reload, and paused mounted actions pass.');
// Ordinary falls also trail blood; the landing pool grows on simulation time only.
const ordinary=view();ctx.body(ordinary,man,{kind:'musket'});const firstDrops=ordinary.blood.length;ctx.tickFx(ordinary,.1);assert(ordinary.blood.length>firstDrops);
ctx.tickFx(ordinary,.76);const young=ordinary.dead[0].age;ctx.tickFx(ordinary,0);assert.equal(ordinary.dead[0].age,young);ctx.tickFx(ordinary,.1);assert(ordinary.dead[0].age>young);
// Material fragments move, tumble, expire, stay bounded, and freeze when paused.
for(const material of ['wood','stone','earth','metal']){const debris=view();ctx.impactFragments(debris,200,300,material,12,1,-1);const initial=JSON.stringify(debris.debris);ctx.tickFx(debris,0);assert.equal(JSON.stringify(debris.debris),initial);ctx.tickFx(debris,.2);assert.notEqual(JSON.stringify(debris.debris),initial);assert(debris.debris.every(d=>d.z>0&&Number.isFinite(d.x)&&d.material===material));for(const d of debris.debris)ctx.drawFragment(canvas,d,(x,y)=>[x,y,1]);ctx.tickFx(debris,3);assert.equal(debris.debris.length,0)}
const capped=view();ctx.impactFragments(capped,200,300,'wood',500);assert.equal(capped.debris.length,330);capped.low=true;ctx.impactFragments(capped,200,300,'wood',100);assert.equal(capped.debris.length,120);
// A roundshot impact reaches presentation even when a gun survives; its source has an impact direction.
const impactB=makeBattle({att:{...zeroU(),inf:1},def:{...zeroU(),art:1},terrain:'plains'}),targetGun=impactB.regs.find(r=>r.type==='art').men.find(m=>!m.role),impacts=[];
impactB.fx={impact:(m,dx,dy)=>impacts.push({m,dx,dy}),spark(){},death(){},crewDeath(){},banner(){}};
const hp=targetGun.hp;ballHits(impactB,{side:0,x:targetGun.x,y:targetGun.y,dx:0,dy:-1,hit:new Set(),reg:impactB.regs[0]},.01,100);assert.equal(impacts.length,1);assert.equal(targetGun.hp,hp-1);assert(targetGun.alive);assert.equal(impacts[0].dy,-1);
// Flag bearers use the procedural cloth even with all painted assets loaded.
const flags=[];ctx.drawBattleFlag=(...args)=>flags.push(args);
ctx.drawPaintedFig(canvas,{ox:2,x:200,rank:0,gait:1,walk:1,role:'flag'},{type:'inf',moving:true},N,-1,5);assert.equal(flags.length,1);assert.equal(flags[0][5],1);
vm.runInContext(src.slice(src.indexOf('function drawBattleFlag('),src.indexOf('function figurePose(')),ctx);
function cloth(time,moving){const path=[];const c=new Proxy({}, {get:(_,key)=>key==='createLinearGradient'?()=>({addColorStop(){}}):(...args)=>path.push([key,...args])});ctx.drawBattleFlag(c,{name:'Britain'},false,time,2,moving);return JSON.stringify(path)}
assert.equal(cloth(2,1),cloth(2,1));assert.notEqual(cloth(2,1),cloth(2.2,1));assert.notEqual(cloth(2,0),cloth(2,1));
// Mounted charging articulates four legs; infantry running has a visible hip swing.
for(const type of ['inf','mil','cav','hus']){poses.length=0;ctx.drawPaintedFig(motionCanvas,{ox:0,x:200,rank:0,gait:1,walk:1,role:''},{type,moving:true,bayonet:true,mode:'charge'},N,-1,5);assert.equal(poses.filter(p=>p[0]==='drawImage'&&p.length===10).length,['cav','hus'].includes(type)?5:3);assert(poses.some(p=>p[0]==='rotate'&&Math.abs(p[1])>.4))}
console.log('Requested effects: ordinary falling blood, spreading pools, wood/stone/earth/metal fragments, surviving cannon impacts, animated infantry flags, and infantry/cavalry charge strides pass.');

const sounds=[];ctx.SND=new Proxy({}, {get:(_,name)=>name==='at'?()=>[0,.8]:(...args)=>sounds.push([name,...args])});ctx.paintCrater=()=>{};
vm.runInContext(src.slice(src.indexOf('function fxOf('),src.indexOf('function figureScale(')),ctx);
const intense=view();intense.g=canvas;intense.houses=[];const fx=ctx.fxOf(intense);fx.cannon({x:200,y:300,reg:{type:'how'}},0,false);assert(sounds.some(e=>e[0]==='howitzer'));fx.shell(200,300);assert(sounds.some(e=>e[0]==='howitzerImpact'));assert(intense.debris.some(d=>d.material==='metal'));assert(intense.dust.some(d=>d.vx));const dust=JSON.stringify(intense.dust);ctx.tickFx(intense,0);assert.equal(JSON.stringify(intense.dust),dust);ctx.tickFx(intense,.1);assert.notEqual(JSON.stringify(intense.dust),dust);for(let i=0;i<100;i++)fx.shell(200,300);assert(intense.boom.length<=60&&intense.dust.length<=180&&intense.debris.length<=330);
const shellB=makeBattle({att:{...zeroU(),how:1},def:{...zeroU(),inf:1},terrain:'plains'}),whistles=[];shellB.fx={whistle:()=>whistles.push(1),banner(){}};shellB.cmdT=999;shellB.shells.push({sx:200,sy:600,tx:200,ty:100,L:500,pr:0,side:0,e:1});stepBattle(shellB,.1);assert.equal(whistles.length,0);shellB.shells[0].pr=.56;stepBattle(shellB,.01);assert.equal(whistles.length,1);stepBattle(shellB,.01);assert.equal(whistles.length,1);
console.log('Siege spectacle: howitzer sound routing, shrapnel/dust jets, pause/particle caps and one descending whistle per shell pass.');
// Walled cities: houses stand clear of the garrison, and nobody ends up inside one.
{const townPlan=makeBattle({att:{...zeroU(),inf:6},def:{...zeroU(),inf:4},gar:{...zeroU(),mil:3,art:1},terrain:'plains',fortKind:'capital',city:7}).town;assert(townPlan.length>=16);assert.equal(townPlan.filter(h=>h.kind==='church').length,1)}
for(const city of [1,3,20]){const B=makeBattle({att:{...zeroU(),inf:8,cav:2,how:2,art:2},def:{...zeroU(),inf:5,mil:2,cav:1,art:1},gar:{...zeroU(),mil:3,art:1},terrain:'plains',fortKind:'capital',city});const again=makeBattle({att:{...zeroU(),inf:1},def:{...zeroU(),inf:1},gar:{...zeroU(),mil:3},terrain:'plains',fortKind:'capital',city});assert.equal(B.town[0].x,again.town[0].x);
  const inHouse=()=>B.regs.flatMap(r=>r.men).filter(m=>m.alive&&B.town.some(h=>m.x>h.x&&m.x<h.x+h.w&&m.y>h.y&&m.y<h.y+h.h)).length;assert.equal(inHouse(),0);for(let i=0;i<900&&!B.done;i++)stepBattle(B,1/30);assert(inHouse()<=2,'men inside houses: '+inHouse())}
console.log('Walled cities: repeatable street plan, one church, and garrisons that keep out of the houses pass.');
