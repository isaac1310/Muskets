// Rules of 1.9: victory goals, protectorates, deals, closed loopholes, and battles that cannot be undone by closing the game.
const fs=require('fs'),assert=require('assert'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),els={},storage={};
const noop=new Proxy(function(){},{get:(_,k)=>k==='measureText'?()=>({width:40}):noop,apply:()=>noop});
const el=id=>els[id]||(els[id]={id,innerHTML:'',textContent:'',hidden:true,style:{},dataset:{},disabled:false,clientWidth:400,clientHeight:700,value:'gold',classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},getContext:()=>noop,getBoundingClientRect:()=>({left:0,top:0})});
const ctx={console,Math,Date,Set,Map,Promise,Uint8Array,Blob,URL,atob,setTimeout:()=>0,clearTimeout(){},clearInterval(){},setInterval:()=>0,document:{getElementById:el,createElement:()=>el('g'+Math.random()),addEventListener(){}},window:{},location:{hash:'',protocol:'file:'},innerWidth:400,innerHeight:800,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>Date.now()},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]}};
const part=f=>fs.readFileSync(path.join(root,'game',f),'utf8');
const src=part('script.js').replace('/*__BATTLE__*/',()=>part('battle.js')).replace('/*__DIPLOMACY__*/',()=>part('diplomacy.part.js')).replace('/*__CITIES__*/',()=>part('cities.part.js')+part('unrest.part.js')).replace('/*__SOUND__*/',()=>part('sound.part.js')).replace('/*__TEST__*/','globalThis.g=x=>eval(x);UI.headless=true;');
vm.createContext(ctx);vm.runInContext(src,ctx);const g=ctx.g;
const fresh=(goal='land')=>g(`newGame('normal',0,'balanced',false,'${goal}');S.inbox=[];S.fac.forEach(F=>F.gold=500);1`);
const judge=d=>JSON.parse(g(`JSON.stringify(judgeDeal(1,{...freshDeal(),...${JSON.stringify(d)}}))`));
(async()=>{
 // victory goals
 fresh('capitals');g(`for(const f of[1,2]){setRel(0,f,'war');S.fac[f].recoveryUsed=true;capture(0,capitalOf(f))}1`);assert.equal(g('realmCapitals(0)'),3);
 for(let i=0;i<3;i++){g('tickGoals();1');assert(!g('S.over'))}g('tickGoals();1');assert(g('S.over.win'));
 fresh('land');g(`S.prov.forEach(t=>{if(t.t!=='water'&&t.b!=='capital'&&t.b!=='city')t.o=2});for(let i=0;i<4;i++)tickGoals();1`);assert.equal(g('S.over.win'),false,'A rival can win');
 fresh('total');g(`S.prov.forEach(t=>{if(t.t!=='water'&&t.b!=='capital')t.o=0});for(let i=0;i<9;i++)tickGoals();1`);assert(!g('S.over'),'Annihilation needs every crown destroyed');
 // protectorates
 fresh();g(`setRel(0,1,'war');setRel(1,2,'war');makeVassal(1,0);1`);assert.equal(g('lordOf(1)'),0);assert(!g('atWar(1,2)'));
 {const a=g('S.fac[0].gold'),b=g('S.fac[1].gold'),i=g('income(0).gold'),j=g('income(1).gold');assert(g('income(1).tithe')>0);g('applyEconomy(0);applyEconomy(1);1');assert.equal(g('S.fac[0].gold')-a,i);assert.equal(g('S.fac[1].gold')-b,j)}
 g('declareWar(3,1);1');assert(g('atWar(0,3)'),'The protector defends');assert.equal(g('S.pBetray'),0);assert.equal(g('declareWar(1,4)'),false);
 g('declareWar(0,1);1');assert(g('atWar(0,1)')&&g('S.fac[1].lord')==null,'A protector may attack again');
 fresh();g(`setRel(0,1,'war');makeVassal(0,1);1`);assert.equal(g('declareWar(0,2)'),false);g('declareWar(0,1);1');assert(g('atWar(0,1)')&&g('S.fac[0].lord')==null&&g('S.pBetray')===0,'Revolt is not a betrayal');
 fresh();g(`setRel(0,1,'war');makeVassal(1,0);setRel(0,2,'war');eliminate(0,2,0);1`);assert.equal(g('lordOf(1)'),null,'Free when the protector falls');
 // a lost capital and peace
 fresh();g(`setRel(0,1,'war');capture(0,capitalOf(1));1`);assert(g('S.fac[1].recovery'));g('makePeace(0,1);1');assert(!g('S.fac[1].recovery'));assert.equal(g('T(capitalOf(1)).b'),'capital');
 // broken treaties give a season of warning and send guests home
 fresh();g(`makeAlliance(0,1);S.armies[0].p=nbrs(capitalOf(1)).find(i=>T(i).o===1);declareWar(0,1);1`);assert.equal(g('T(S.armies[0].p).o'),0);assert(!g('openWar(0,1)'));g('S.turn++;1');assert(g('openWar(0,1)'));
 // allies, envoys, tribute, trust, cities
 fresh();g(`makeAlliance(0,1);makePeace(0,2);declareWar(2,1);answer(0,true);1`);assert(g('atWar(0,2)'));assert.equal(g('S.pBetray'),0);
 fresh();g(`makeAlliance(0,1);declareWar(2,1);answer(0,false);1`);assert.equal(g('R(0,1).st'),'peace');
 fresh();assert.equal(g('envoyGain(0,1)'),10);g('improveRelations(0,1);S.turn++;improveRelations(0,1);1');assert.equal(g('R(0,1).score'),18);
 fresh();g(`S.armies[0].u.inf=60;diplo('tribute',1);1`);{const x=g('S.fac[0].gold');assert.equal(x,550);g(`S.turn++;diplo('tribute',1);1`);assert.equal(g('S.fac[0].gold'),x)}
 fresh();g(`S.pBetray=1;for(let i=0;i<9;i++){makeTrade(0,1);diplo('endtrade',1)}1`);assert.equal(g('S.pTreat'),0);g(`makePeace(0,1);S.turn+=8;relationDrift();1`);assert.equal(g('S.pTreat'),1);
 fresh();g('cityWar(0,S.cities[0]);1');assert(g('cityPeace(0,S.cities[0])')&&!g('S.cities[0].war[0]'));assert(g('cityGift(0,S.cities[1])')&&!g('cityGift(0,S.cities[1])'));
 // deals
 fresh();assert(!judge({}).ok);assert(!judge({askGold:50}).ok);assert.equal(judge({askGold:50}).need,50);assert(judge({giveGold:50}).ok);assert(!judge({giveGold:900}).ok);assert(!judge({treaty:'peace'}).ok);
 {const d=judge({treaty:'tradepact'});if(!d.ok){assert(judge({treaty:'tradepact',giveGold:d.need}).ok)}g(`addRel(0,1,60);signDeal(1,{...freshDeal(),treaty:'tradepact',giveGold:20});1`);assert(g('R(0,1).trade'));assert.equal(g('S.fac[0].gold'),480);assert.equal(g('S.fac[1].gold'),520);assert(!judge({giveGold:5}).ok,'One deal per season')}
 fresh();g(`{const p=S.prov.findIndex((t,i)=>t.o===1&&t.b!=='capital');const q=nbrs(p).find(i=>T(i).t!=='water'&&T(i).b!=='capital'&&T(i).b!=='city');T(q).o=0;globalThis.LP=p}1`);assert(g('tradableLand(1,0).includes(LP)'));assert(!g('tradableLand(1,0).includes(capitalOf(1))'));{const w=g('landWorth(LP)');assert(judge({askLand:g('LP'),giveGold:Math.ceil(w*1.6)}).ok);assert(!judge({askLand:g('LP')}).ok)}g(`signDeal(1,{...freshDeal(),askLand:LP,giveGold:100});1`);assert.equal(g('T(LP).o'),0);
 fresh();g(`setRel(0,1,'war');1`);assert(!judge({giveGold:20}).ok);assert(!judge({treaty:'vassal'}).ok);g(`S.armies[0].u.inf=80;S.fac[1].recovery={p:capitalOf(1),refuge:capitalOf(1),left:3,since:1,by:0};1`);assert(g(`stance(1,0,'vassal')`)>0);
 // dismissing troops
 fresh();g(`S.armies[0].u.inf=6;S.fac[0].pop=4;disband(S.armies[0],false);1`);assert(g('S.fac[0].pop')>4&&!g('S.armies.some(a=>a.f===0)'));
 // a battle left unfinished is fought to the end after loading
 fresh();g(`{const p=nbrs(S.armies[0].p).find(i=>T(i).t!=='water');T(p).o=1;T(p).b=null;armyAt(p)&&removeArmy(armyAt(p));setRel(0,1,'war');R(0,1).open=0;S.armies.find(a=>a.f===1).p=p;S.armies.find(a=>a.f===1).u={...zeroU(),mil:1};S.armies[0].u.inf=20;S.armies[0].mv=1;S.pending={a:S.armies[0].id,p,part:null,f:0};globalThis.PP=p}1`);await g('finishPending()');assert(!g('S.pending'));assert.equal(g('T(PP).o'),0);assert.equal(g('armyAt(PP).f'),0);
 // old saves keep their old goal
 fresh();g(`{const old=JSON.parse(JSON.stringify(S));delete old.rules;delete old.goal;for(const k in old.rel)delete old.rel[k].aff;start({S:old})}1`);assert.equal(g('goalKey()'),'total');g('relationDrift();1');assert(Number.isFinite(g('R(0,1).score')));
 // whole campaigns run on every goal
 for(const goal of['land','capitals','total']){fresh(goal);for(let i=0;i<25&&!g('S.over');i++){while(g('S.inbox.length'))g('answer(0,S.inbox[0].type!=="tribute")');await g('endTurn()')}assert(g('S.fac.every(F=>Number.isFinite(F.gold)&&F.gold>=0)'));assert(g('S.fac.every(F=>F.lord==null||F.lord!==F.id)'))}
 console.log('Diplomacy checks passed: goals, protectorates, revolts, deals, closed loopholes, unfinished battles, old saves.');
})().catch(e=>{console.error(e);process.exit(1)});
