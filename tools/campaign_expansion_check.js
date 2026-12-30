// Behaviour checks for campaign help, recovery, service history, and battle explanations.
const fs=require('fs'),assert=require('assert'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),handlers={},docHandlers={},elementHandlers={},els={},storage={};
const noop=new Proxy(function(){},{get:(_,k)=>k==='measureText'?()=>({width:40}):noop,apply:()=>noop});
const el=id=>els[id]||(els[id]={id,innerHTML:'',textContent:'',hidden:true,style:{},dataset:{},disabled:false,clientWidth:400,clientHeight:700,value:'gold',classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(n,f){elementHandlers[id+'-'+n]=f},getContext:()=>noop,getBoundingClientRect:()=>({left:0,top:0})});
const ctx={console,Math,Date,Set,Map,Promise,Uint8Array,Blob,URL,atob,setTimeout:()=>0,clearTimeout(){},clearInterval(){},setInterval:()=>0,document:{getElementById:el,createElement:()=>el('generated'+Math.random()),addEventListener:(n,f)=>{(docHandlers[n]||(docHandlers[n]=[])).push(f);handlers[n]=f}},window:{},location:{hash:'',protocol:'file:'},innerWidth:400,innerHeight:800,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>Date.now()},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]}};
let src=fs.readFileSync(path.join(root,'game/script.js'),'utf8').replace('/*__BATTLE__*/',fs.readFileSync(path.join(root,'game/battle.js'),'utf8')).replace('/*__DIPLOMACY__*/',fs.readFileSync(path.join(root,'game/diplomacy.part.js'),'utf8')).replace('/*__CITIES__*/',fs.readFileSync(path.join(root,'game/cities.part.js'),'utf8')).replace('/*__SOUND__*/',fs.readFileSync(path.join(root,'game/sound.part.js'),'utf8'));
src=src.replace('/*__TEST__*/',`globalThis.test={garrisonOf,wallsOf,defMult,get S(){return S},set S(v){S=v},get G(){return G},UI,newGame,start,recruit,tickRecruitment,armyAt,zeroU,capture,eliminate,improveRelations,canImproveRelations,cityTrade,endCityTrade,canCityTrade,cityWar,cityGift,cityProtect,takeCity,landRoute,capitalOf,routes,tradeIncome,declareWar,makePeace,realmPanel,tilePanel,diploPanel,resetMoves,endTurn,aiRecruit,build,buildRoad,tickConstruction,projectAt,recruitHere,income,progressHtml,constructionHtml,lockedTroopsHtml,render,bldsOf,lvlB,canBuild,buildCost,unitCost,saving,moveArmy2:moveArmy,growTowns,landsPanel,WORLDS,NATIONS,PERKS,perkOf,showNews,showReport,deselectMapArmy,spyArmy,spyReport,canSpy,intelligenceHtml,preBattleHtml,safeRetreats,moveArmy,moveCost,canMove,moveTargets,aiBuild,own:ownIncome,get NN(){return NN},get MW(){return MW}};UI.headless=true;`);
vm.createContext(ctx);vm.runInContext(src,ctx);const t=ctx.test;
const click=async(act,extra={})=>handlers.click({target:{closest:()=>({dataset:{act,...extra}})}});
const fresh=(opening='balanced')=>{t.newGame('normal',0,opening);return t.S};
function recoveryFixture(){const s=fresh(),p=s.prov.findIndex(x=>x.o===0&&x.b==='capital');assert(s.prov.some((x,i)=>i!==p&&x.o===0));t.capture(1,p);return{s,p,r:s.fac[0].recovery}}
function site(s){const p=s.prov.findIndex((x,i)=>i>5&&x.t!=='water'&&!t.armyAt(i));s.prov[p]={t:'plains',o:0,b:null,r:0};s.fac[0].gold=1000;s.fac[0].pop=20;return p}
function roll(value,fn){const old=Math.random;Math.random=()=>value;try{return fn()}finally{Math.random=old}}
(async()=>{
 let s=fresh(),p=site(s),gold=s.fac[0].gold;
 assert(t.build(0,p,'foundry'));assert.equal(s.fac[0].gold,gold-95);assert.equal(s.prov[p].b,null);assert(!t.recruit(0,p,'art'));assert(!t.buildRoad(0,p));assert(!t.build(0,p,'house'));
 assert(t.constructionHtml(p).includes('aria-valuenow="0"'));s.turn++;t.tickConstruction();assert.equal(s.prov[p].b,null);assert(t.constructionHtml(p).includes('aria-valuenow="33"'));
 t.start({S:JSON.parse(JSON.stringify(s))});s=t.S;s.turn++;t.tickConstruction();assert(t.constructionHtml(p).includes('aria-valuenow="67"'));s.turn++;t.tickConstruction();assert.equal(s.prov[p].b,'foundry');assert.equal(s.prov[p].level,1);assert(t.recruit(0,p,'art'));assert(!t.recruit(0,p,'cav'));assert(t.recruitHere(0,p,'how'),'A foundry casts howitzers at once');
 // Follow the advertised howitzer route from empty land through completed recruitment.
 s=fresh();p=site(s);const startTurn=s.turn;s.fac[0].gold=95+t.unitCost(0,'how');s.fac[0].pop=3;
 assert(t.lockedTroopsHtml().includes('Howitzers: a foundry'));assert(t.build(0,p,'foundry'));s.turn+=3;t.tickConstruction();assert(t.lockedTroopsHtml().includes('data-p="'+p+'"')&&t.lockedTroopsHtml().includes('Howitzers at'));
 assert(t.recruit(0,p,'how'));assert.equal(s.fac[0].gold,0);assert.equal(s.fac[0].pop,2);s.turn+=3;t.tickRecruitment();assert(!t.armyAt(p));s.turn++;t.tickRecruitment();assert.equal(t.armyAt(p).u.how,1);assert.equal(s.turn-startTurn,7);
 s=fresh();p=site(s);assert(t.build(0,p,'barracks'));s.turn+=2;t.tickConstruction();assert(t.recruitHere(0,p,'inf'));assert(t.recruit(0,p,'cav'));assert(!t.recruitHere(0,p,'art'));assert(!t.recruitHere(0,p,'how'));
 // The card says in a few words what each troop type needs, and leads to the land that trains it.
 s=fresh();p=site(s);s.sel=null;assert(!t.tilePanel().includes('foundry'),'Nothing selected: no lectures');
 s.sel=p;await click('build',{b:'barracks'});assert(t.tilePanel().includes('Building now'));s.turn+=2;t.tickConstruction();
 let card=t.tilePanel();assert(!/upgrade|level 2/i.test(card),'Nothing asks for an upgrade');assert(card.includes('data-u="cav"'));
 const dest=t.lockedTroopsHtml().match(/data-p="(\d+)" data-card="train">Dragoons/)[1];s.sel=null;await click('site',{p:dest,card:'train'});assert.equal(s.sel,p);assert(t.tilePanel().includes('data-k="train" aria-selected="true"'));assert.equal((t.tilePanel().match(/data-u="cav"/g)||[]).length,1);
 s.fac[0].gold=19;assert(t.tilePanel().includes('Need 1 more gold'));s.fac[0].pop=2;assert(t.tilePanel().includes('Too few people'));assert(t.tilePanel().includes('data-u="cav" disabled'));
 const queued=s.recruitment.length;await click('recruit',{u:'cav'});assert.equal(s.recruitment.length,queued);
 s.fac[0].gold=20;s.fac[0].pop=3;await click('recruit',{u:'cav'});assert.equal(s.recruitment.length,queued+1);assert.equal(s.fac[0].gold,0);assert.equal(s.fac[0].pop,2);assert(t.tilePanel().includes('In training'));
 s.turn+=3;t.tickRecruitment();assert.equal(t.armyAt(p).u.cav,1);
 s.armies[1].p=p;assert(t.tilePanel().includes('Enemy troops are here'));s.prov[p].o=1;assert(!t.tilePanel().includes('data-act="recruit"'));
 // Several buildings in one land, the capital included: three at most, no doubles, each dearer than the last.
 s=fresh();p=s.prov.findIndex(x=>x.o===0&&x.b==='capital');s.prov[p].t='plains';s.fac[0].gold=2000;s.fac[0].pop=20;const cap0=t.income(0).popCap,troop0=t.recruitHere(0,p,'cav');assert(!troop0);
 assert.equal(t.buildCost(0,p,'farm'),20);for(const [b,n] of [['farm',1],['barracks',2],['house',3]]){assert(t.build(0,p,b));assert(!t.build(0,p,'church'),'One project at a time');s.turn+=3;t.tickConstruction();assert.equal(t.bldsOf(s.prov[p]).length,n);assert.equal(s.prov[p].b,'capital')}
 assert(!t.canBuild(p,'church'),'Three is full');assert.equal(t.income(0).popCap,cap0+12);assert(t.recruitHere(0,p,'cav')&&t.recruit(0,p,'cav'));assert.equal(t.lvlB(s.prov[p],'farm'),1);
 s.sel=p;await click('demolish',{b:'farm'});assert.equal(t.lvlB(s.prov[p],'farm'),1);await click('demolish',{b:'farm'});assert.equal(t.lvlB(s.prov[p],'farm'),0);assert.equal(s.prov[p].b,'capital');assert(t.canBuild(p,'market')&&!t.canBuild(p,'palisade')&&!t.canBuild(p,'house'));assert.equal(t.buildCost(0,p,'market'),135);
 s=fresh();p=site(s);for(const b of ['farm','fort','house']){assert(t.build(0,p,b));s.turn+=3;t.tickConstruction()}assert.equal(s.prov[p].b,'fort');assert.deepEqual(s.prov[p].x.map(x=>x.b).sort(),['farm','house']);assert.equal(t.bldsOf(s.prov[p]).length,3);
 t.start({S:JSON.parse(JSON.stringify(s))});s=t.S;assert.equal(t.bldsOf(s.prov[p]).length,3);t.capture(1,p);assert.equal(t.bldsOf(s.prov[p]).length,3,'Buildings change hands with the land');
 // Everything that can stand on the map is really drawn, on every tab: one bad drawing call would stop the page from opening.
 s=fresh();s.fac[0].gold=500;s.armies.forEach((x,i)=>{x.gen={n:'General '+i,tr:'aggr'}});{const all=['farm','sawmill','mine','market','house','church','barracks','foundry','palisade','fort','village','town','city'];let k=0;s.prov.forEach((x,i)=>{if(x.t==='water'||x.b==='capital')return;x.b=all[k++%all.length];x.o=k%6;x.level=1+k%2;x.road=k%2===0;x.x=[{b:'farm',level:2},{b:'church',level:1}]})}
 s.construction=[{f:0,p:s.prov.findIndex(x=>x.o===0),b:'market',started:s.turn,ready:s.turn+2}];s.scars=[{p:3,t:s.turn}];
 t.UI.headless=false;for(const tab of['tile','lands','realm','diplo','council'])for(const sel of tab==='tile'?[null,...s.prov.keys()]:[null]){t.UI.tab=tab;s.sel=sel;t.render()}t.UI.headless=true;t.UI.tab='tile';
 // Each building has its own purpose: sawmills cut building prices, mines cut troop prices, both to 30% at most.
 s=fresh();p=site(s);const free=s.prov.map((x,i)=>i).filter(i=>i!==p&&s.prov[i].t!=='water'&&!s.prov[i].b).slice(0,8);assert.equal(t.buildCost(0,p,'barracks'),65);assert.equal(t.unitCost(0,'art'),26);
 s.prov[free[0]]={t:'forest',o:0,b:'sawmill',level:1};s.prov[free[1]]={t:'hills',o:0,b:'mine',level:2};assert.equal(t.buildCost(0,p,'barracks'),59);assert.equal(t.unitCost(0,'art'),21);assert.equal(t.unitCost(0,'mil'),3);for(const i of free.slice(2))s.prov[i]={t:'forest',o:0,b:'sawmill',level:2};assert.equal(t.saving(0,'sawmill'),.3);assert.equal(t.saving(1,'sawmill'),0);
 // Letting go of any land, and a season that ends without anything to confirm.
 s=fresh();s.sel=p;assert(t.tilePanel().includes('data-act="mapdeselect"'));await click('mapdeselect');assert.equal(s.sel,null);
 t.declareWar(1,2);s.inbox=[{from:3,type:'pact'}];await t.endTurn();assert.equal(s.turn,2);assert(!s.inbox.some(m=>m.from===3&&m.type==='pact'&&m.old));
 t.UI.headless=false;s.report=['Test news'];s.inbox=[];els.modal.hidden=true;t.showNews();assert(els.modal.hidden&&!els.news.hidden&&els.news.innerHTML.includes('Test news'));t.UI.headless=true;
 // Houses give room for 10 people, 12 where a farm feeds them; a farm alone brings food, not room. Old doubles keep their worth.
 s=fresh();p=site(s);{const room=()=>t.income(0).popCap,r0=room();s.prov[p].b='farm';assert.equal(room(),r0);s.prov[p].b='house';assert.equal(room(),r0+10);s.prov[p].x=[{b:'farm',level:1}];assert.equal(room(),r0+12);s.prov[p].x=[];s.prov[p].level=2;assert.equal(room(),r0+20)}
 // A village grows into a town after eight quiet seasons in the same hands; an enemy army or a new owner starts the count again.
 s=fresh();p=site(s);s.prov[p].b='village';for(let i=0;i<7;i++)t.growTowns();assert.equal(s.prov[p].b,'village');s.prov[p].o=1;t.growTowns();assert.equal(s.prov[p].b,'village');s.prov[p].o=0;for(let i=0;i<7;i++)t.growTowns();assert.equal(s.prov[p].b,'village');t.growTowns();assert.equal(s.prov[p].b,'town');
 // A fort is one of the three buildings everywhere, also beside a village, a town or in the capital.
 for(const[place,guard,walls]of[['village',{art:2,mil:0},'fort'],['town',{art:2,mil:2},'fort'],['capital',{art:3,mil:3},'capital']]){s=fresh();p=place==='capital'?s.prov.findIndex(x=>x.o===0&&x.b==='capital'):site(s);s.fac[0].gold=2000;s.prov[p].t='plains';s.prov[p].b=place;
  for(const b of ['farm','house','fort']){assert(t.build(0,p,b),place+' '+b);s.turn+=3;t.tickConstruction()}
  assert.equal(s.prov[p].b,place);assert.equal(t.bldsOf(s.prov[p]).length,3);for(const b of ['church','market','barracks'])assert(!t.canBuild(p,b),'no fourth building');
  const g=t.garrisonOf(s.prov[p]);assert.equal(g.art,guard.art);assert.equal(g.mil,guard.mil);assert.equal(t.wallsOf(s.prov[p]),walls);assert(t.defMult(p)>1.5);
  t.start({S:JSON.parse(JSON.stringify(s))});s=t.S;assert.equal(t.wallsOf(s.prov[p]),walls);if(place==='capital'){t.capture(1,p);assert.equal(s.prov[p].b,'town');assert.equal(t.wallsOf(s.prov[p]),'fort')}}
 s=fresh();p=site(s);s.fac[0].gold=2000;for(const b of ['farm','house','church']){assert(t.build(0,p,b));s.turn+=3;t.tickConstruction()}assert(!t.canBuild(p,'fort'),'a full land has no room for a fort');
 // One kind of fort for new work; an old wooden fort can still be replaced for less.
 s=fresh();p=site(s);assert(!t.canBuild(p,'palisade')&&t.canBuild(p,'fort'));assert.equal(t.buildCost(0,p,'fort'),70);s.prov[p].b='palisade';assert.equal(t.buildCost(0,p,'fort'),40);assert(t.build(0,p,'fort'));s.turn+=3;t.tickConstruction();assert.equal(s.prov[p].b,'fort');
 // Every map size: the promised number of crowns, every crown with a capital, and the size survives a save.
 for(const [size,W] of Object.entries(t.WORLDS)){t.newGame('normal',7,'balanced',false,'land',size);s=t.S;assert.equal(s.fac.length,W.crowns);assert.equal(t.NN,W.crowns);assert.equal(t.MW,W.w);assert.equal(s.fac[0].name,'Poland');assert.equal(new Set(s.order).size,W.crowns);assert.equal(s.prov.filter(x=>x.b==='capital').length,W.crowns);
  const kept=JSON.parse(JSON.stringify(s));t.newGame('normal',0);t.start({S:kept});assert.equal(t.NN,W.crowns);assert.equal(t.S.fac.length,W.crowns);await t.endTurn();assert.equal(t.S.turn,2)}
 // A campaign from before the new crowns has no size: six crowns on the middle map.
 t.newGame('normal',2);{const old=JSON.parse(JSON.stringify(t.S));delete old.size;t.newGame('normal',0,'balanced',false,'land','large');t.start({S:old});assert.equal(t.NN,6);assert.equal(t.S.fac.length,6);await t.endTurn()}
 // Each crown has one strength of its own.
 assert.equal(new Set(t.NATIONS.map(N=>t.PERKS[N.name].k)).size,8);t.newGame('normal',3);assert(t.unitCost(0,'art')<26&&t.unitCost(0,'how')<44);t.newGame('normal',4);assert(t.unitCost(0,'inf')<14);t.newGame('normal',6);assert.equal(t.unitCost(0,'art'),26);
 // March with the units you pick; the rest stay with their general.
 s=fresh();{const a=t.armyAt(s.prov.findIndex(x=>x.o===0&&x.b==='capital'));s.sel=a.p;await click('choose');const had={...a.u},from=a.p,q=t.G.nbr?.[from]?.find(x=>t.canMove(a,x));await click('pick',{u:'inf',n:'x'});await click('pick',{u:'inf',n:'1'});await click('pick',{u:'mil',n:'x'});await click('pick',{u:'cav',n:'x'});assert.equal(t.UI.part.u.inf,1);assert(t.tilePanel().includes('data-act="pick"'));}
 // The Lands tab lists every land of the player.
 s=fresh();{const own=s.prov.map((x,i)=>i).filter(i=>s.prov[i].o===0),html=t.landsPanel();for(const i of own)assert(html.includes('data-p="'+i+'"'))}
 // Capture destroys a project immediately; occupation delays completion; no free or duplicated work.
 s=fresh();p=site(s);t.build(0,p,'farm');t.capture(1,p);t.capture(0,p);s.turn++;t.tickConstruction();assert.equal(s.prov[p].b,null);assert.equal(s.construction.length,0);
 s=fresh();p=site(s);t.build(0,p,'farm');let foreign=s.armies[1];foreign.p=p;s.turn++;t.tickConstruction();assert(t.projectAt(p));foreign.p=1;t.tickConstruction();assert.equal(s.prov[p].b,'farm');t.tickConstruction();assert.equal(s.construction.length,0);
 s=fresh();p=site(s);s.fac[0].gold=19;assert(!t.buildRoad(0,p));assert(!t.build(0,p,'farm'));assert(!t.build(1,p,'farm'));assert(!t.build(0,p,'bad'));
 // Roads coexist with a building and halve connected noncombat travel; rivers and combat remain constraints.
 s=fresh();let a=s.armies[0],from=a.p,q=t.G.nb[from].find(q=>s.prov[q].o===0&&!t.armyAt(q));assert(q!=null);s.fac[0].gold=1000;s.prov[from].r=0;s.prov[q].r=0;assert(t.buildRoad(0,from));assert(t.buildRoad(0,q));s.turn++;t.tickConstruction();assert.equal(s.prov[from].b,'capital');assert(s.prov[from].road);assert.equal(t.moveCost(a,q),.5);await t.moveArmy(a,q);assert.equal(a.mv,.5);await t.moveArmy(a,from);assert.equal(a.mv,0);assert(!t.canMove(a,q));
 t.resetMoves();a.mv=.5;s.prov[q].road=false;assert(!t.canMove(a,q));s.prov[q].road=true;s.prov[q].r=1;await t.moveArmy(a,q);assert.equal(a.mv,0);
 t.resetMoves();a.u={...t.zeroU(),cav:3};t.resetMoves();assert.equal(a.mv,2);s.prov[q].r=0;for(let i=0;i<4;i++)assert(await t.moveArmy(a,a.p===q?from:q));assert.equal(a.mv,0);
 t.declareWar(0,1);s.armies[1].p=a.p===q?from:q;assert.equal(t.moveCost(a,s.armies[1].p),1);a.mv=.5;assert(!t.canMove(a,s.armies[1].p));
 // Intelligence costs and odds; reports are snapshots and survive save/load, failures do not refresh them.
 s=fresh();let foe=s.armies[1];gold=s.fac[0].gold;assert.equal(roll(.9,()=>t.spyArmy(foe)),'success');assert.equal(s.fac[0].gold,gold-20);assert(!t.canSpy(foe));const oldCount=t.spyReport(foe).u.inf;foe.u.inf+=10;assert.equal(t.spyReport(foe).u.inf,oldCount);s.turn+=2;assert(t.intelligenceHtml(foe).includes('OUTDATED'));let relation=s.rel['0-1'].score;assert.equal(roll(.1,()=>t.spyArmy(foe)),'caught');assert.equal(s.rel['0-1'].score,relation-15);assert.equal(s.fac[0].gold,gold-40);assert.equal(t.spyReport(foe).u.inf,oldCount);
 t.start({S:JSON.parse(JSON.stringify(s))});s=t.S;foe=s.armies[1];assert(!t.canSpy(foe));assert.equal(t.spyReport(foe).u.inf,oldCount);s.turn++;s.fac[0].gold=19;assert(!t.spyArmy(foe));assert(!t.spyArmy(s.armies[0]));s.sel=foe.p;assert(t.tilePanel().includes('<small>Strength</small>'));
 // Real click handlers resolve pre-battle prompts, including attacker split cancellation and defender retreat.
 s=fresh();a=s.armies[0];q=t.G.nb[a.p].find(q=>s.prov[q].t!=='water');foe=s.armies[1];foe.p=q;s.prov[q].o=1;s.prov[q].b=null;t.declareWar(0,1);t.UI.headless=false;t.UI.busy=true;const original={...a.u},beforeArmies=s.armies.length;
 let pending=t.moveArmy(a,q,{...t.zeroU(),inf:1});assert(t.UI.preBattle);assert(els.card.innerHTML.includes('Cancel attack'));await click('close');assert(t.UI.preBattle);await click('prebattle',{choice:'cancel'});assert.equal(await pending,false);assert.deepEqual(a.u,original);assert.equal(s.armies.length,beforeArmies);assert.equal(a.mv,0);assert.equal(a.p,0);assert(!t.UI.preBattle);
 t.UI.headless=true;t.UI.busy=false;s=fresh();a=s.armies[0];q=t.G.nb[a.p].find(q=>s.prov[q].o===0&&!t.armyAt(q));const safe=t.G.nb[a.p].find(x=>x!==q&&s.prov[x].o===0&&!t.armyAt(x));assert(safe!=null);foe=s.armies[1];foe.p=q;s.prov[q].o=1;t.declareWar(1,0);let ownUnits={...a.u};t.UI.headless=false;t.UI.busy=true;pending=t.moveArmy(foe,a.p);assert(t.UI.preBattle);assert(els.card.innerHTML.includes('Retreat before battle'));await click('prebattle',{choice:'retreat'});assert(await pending);assert.equal(a.p,safe);assert.deepEqual(a.u,ownUnits);assert.equal(a.mv,0);assert.equal(s.prov[0].o,1);assert.equal(foe.p,0);assert.equal(foe.mv,0);assert(!t.UI.preBattle);
 t.UI.headless=true;t.UI.busy=false;s=fresh();a=s.armies[0];q=t.G.nb[a.p][0];for(const p of t.G.nb[a.p])s.prov[p].o=1;foe=s.armies[1];foe.p=q;assert.equal(t.safeRetreats(a,q).length,0);assert(t.preBattleHtml(foe,a.p).includes('No empty friendly'));
 // End-season integration, legacy migration and per-site AI duplicate prevention.
 s=fresh();p=site(s);t.build(0,p,'farm');t.recruit(0,0,'mil');const count=s.armies[0].u.mil;await t.endTurn();assert.equal(s.turn,2);assert.equal(s.prov[p].b,'farm');assert.equal(t.armyAt(0).u.mil,count+1);
 delete s.construction;delete s.intel;delete s.spyAttempts;t.start({S:JSON.parse(JSON.stringify(s))});s=t.S;assert.deepEqual(s.construction,[]);assert(s.intel&&s.spyAttempts);
 s.fac[1].gold=500;t.aiBuild(1);assert.equal(new Set(s.construction.map(q=>q.p)).size,s.construction.length);
 console.log('Campaign expansion: timed construction/upgrades, cannon unlocks, progress/save/load, roads, spy success/capture, pre-battle cancellation/retreat, AI and end-season integration pass.');
})().catch(e=>{console.error(e);process.exitCode=1});
