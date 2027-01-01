// Health of armies, winter, and the guards on the walls.
const fs=require('fs'),assert=require('assert'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),els={},storage={};const handlers={};
const noop=new Proxy(function(){},{get:(_,k)=>k==='measureText'?()=>({width:40}):noop,apply:()=>noop});
const el=id=>els[id]||(els[id]={id,innerHTML:'',textContent:'',hidden:true,style:{},dataset:{},disabled:false,clientWidth:400,clientHeight:700,value:'gold',classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},getContext:()=>noop,getBoundingClientRect:()=>({left:0,top:0})});
const read=n=>fs.readFileSync(path.join(root,'game',n),'utf8');
const ctx={console,Math,Date,Set,Map,Promise,Uint8Array,Blob,URL,atob,setTimeout:()=>0,clearTimeout(){},clearInterval(){},setInterval:()=>0,document:{getElementById:el,createElement:()=>el('g'+Math.random()),addEventListener:(n,f)=>{handlers[n]=f}},window:{},location:{hash:'',protocol:'file:'},innerWidth:400,innerHeight:800,devicePixelRatio:1,addEventListener(){},matchMedia:()=>({matches:false}),performance:{now:()=>0},requestAnimationFrame(){},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v}};
let src=read('script.js').replace('/*__BATTLE__*/',()=>read('battle.js')).replace('/*__DIPLOMACY__*/',()=>read('diplomacy.part.js')).replace('/*__CITIES__*/',()=>read('cities.part.js')+read('unrest.part.js')).replace('/*__SOUND__*/',()=>read('sound.part.js')).replace('/*__MODELS__*/',()=>read('models.part.js')).replace('/*__TEST__*/','globalThis.g=x=>eval(x);');
vm.createContext(ctx);vm.runInContext(src,ctx);const g=ctx.g;g('UI.headless=true');
const fresh=()=>g(`newGame('normal',0,'balanced',false,'land');S.inbox=[];S.fac.forEach(F=>F.gold=500);1`);
fresh();
// A battle wears an army down, a lost one more; standing still heals it, faster at home, slower in winter.
g(`globalThis.TA=S.armies.find(a=>a.f===0);TA.u.inf=6;1`);assert.equal(g('health(TA)'),100);const full=g('armyStr(TA)');
g('wearArmy(TA,true,1,10)');const won=g('health(TA)');assert(won<100&&won>70);g('TA.health=100;wearArmy(TA,false,1,10)');assert(g('health(TA)')<won);g('TA.health=100;wearArmy(TA,false,10,10)');assert(g('health(TA)')>=5&&g('health(TA)')<50);
g('TA.health=40');assert(g('armyStr(TA)')<full*.9&&g('armyStr(TA)')>full*.7);
g('S.turn=1');const home=g('restGain(TA)');g('S.turn=4');assert(g('isWinter()'));assert.equal(g('restGain(TA)'),Math.round(home*.5));g('S.turn=1');
g('TA.marched=false;TA.fought=null;TA.health=40;restArmies()');assert.equal(g('health(TA)'),40+home);
g('TA.health=40;TA.fought=S.turn;restArmies()');assert.equal(g('health(TA)'),40);
g('TA.health=40;TA.fought=null;TA.marched=true;restArmies()');const some=g('health(TA)');assert(some>40&&some<40+home/2);g('TA.marched=false');
// An old save has no health: it counts as fresh.
g('delete TA.health');assert.equal(g('health(TA)'),100);assert(g('healthHtml(TA)').includes('Fresh'));g('TA.health=20');assert(g('healthHtml(TA)').includes('Exhausted')&&g('healthHtml(TA)').includes('weaker'));
// Worn men start tired and fight below their best.
g(`globalThis.mk=h=>makeBattle({health:h,af:0,df:1,att:{...zeroU(),inf:6},def:{...zeroU(),inf:6},gar:zeroU(),terrain:'plains',fort:0,fortKind:'',river:false})`);
const r=JSON.parse(g(`JSON.stringify(mk([40,100]).regs.filter(r=>r.type==='inf').map(r=>[r.side,r.worn,r.fat,r.mor]))`)),a=r.find(x=>!x[0]),d=r.find(x=>x[0]);assert(a[1]>.55&&a[2]>10&&!d[1]&&!d[2]&&a[3]<d[3]);
// The guards: on their beat while the enemy is far, at their posts when shot strikes.
g(`globalThis.SB=makeBattle({af:0,df:1,att:{...zeroU(),inf:6},def:{...zeroU(),inf:5},gar:{...zeroU(),mil:2},terrain:'plains',fort:1,fortKind:'capital',river:false});SB.regs.forEach(r=>{if(!r.side)r.ord='hold'});for(let i=0;i<150;i++)stepBattle(SB,1/30)`);
const beat=()=>g(`SB.regs.flatMap(r=>r.men).filter(m=>m.alive&&m.patrol).length`);assert(beat()>=3,'guards walk');assert(g(`SB.regs.filter(r=>r.wallPost!=null).every(r=>r.men.filter(m=>m.post&&m.alive).every(m=>m.high>.9))`),'nobody climbs down on his beat');
g(`SB.seg[3]-=5;for(let i=0;i<180;i++)stepBattle(SB,1/30)`);assert(g('SB.alarm'));assert.equal(beat(),0,'all at their posts');
console.log('health, winter, rest and the watch on the walls: ok');
