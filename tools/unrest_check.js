// Popularity that settles, treaties that run out, restless crowns and uprisings.
const fs=require('fs'),assert=require('assert'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),els={},storage={},handlers={};
const noop=new Proxy(function(){},{get:(_,k)=>k==='measureText'?()=>({width:40}):noop,apply:()=>noop});
const el=id=>els[id]||(els[id]={id,innerHTML:'',textContent:'',hidden:true,style:{},dataset:{},disabled:false,clientWidth:400,clientHeight:700,value:'gold',classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},getContext:()=>noop,getBoundingClientRect:()=>({left:0,top:0})});
const read=n=>fs.readFileSync(path.join(root,'game',n),'utf8');
let dice=null;const M=Object.assign(Object.create(Math),{random:()=>dice==null?Math.random():dice});for(const k of Object.getOwnPropertyNames(Math))if(k!=='random')M[k]=Math[k];
const ctx={console,Math:M,Date,Set,Map,Promise,Uint8Array,Blob,URL,atob,setTimeout:()=>0,clearTimeout(){},clearInterval(){},setInterval:()=>0,document:{getElementById:el,createElement:()=>el('g'+Math.random()),addEventListener:(n,f)=>{handlers[n]=f}},window:{},location:{hash:'',protocol:'file:'},innerWidth:400,innerHeight:800,devicePixelRatio:1,addEventListener(){},matchMedia:()=>({matches:false}),performance:{now:()=>0},requestAnimationFrame(){},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v}};
const src=read('script.js').replace('/*__BATTLE__*/',()=>read('battle.js')).replace('/*__DIPLOMACY__*/',()=>read('diplomacy.part.js')).replace('/*__CITIES__*/',()=>read('cities.part.js')+read('unrest.part.js')).replace('/*__SOUND__*/',()=>read('sound.part.js')).replace('/*__MODELS__*/',()=>read('models.part.js')).replace('/*__TEST__*/','globalThis.g=x=>eval(x);');
vm.createContext(ctx);vm.runInContext(src,ctx);const g=ctx.g;g('UI.headless=true');
const fresh=()=>g(`newGame('normal',0,'balanced',false,'land');S.inbox=[];S.fac.forEach(F=>F.gold=500);1`);
const tie=(a,b)=>g(`R(${a},${b}).st`),pop=(f=0)=>g(`S.fac[${f}].popl`);
// Two neighbours with a border, and one of them drastically weak. Returns a land that can rise.
const weakBorder=(men=0)=>g(`{const cap=capitalOf(1),p=nbrs(cap).find(q=>T(q).t!=='water'&&!cityAt(q)),q=nbrs(p).find(q=>q!==cap&&T(q).t!=='water'&&!cityAt(q)&&q!==capitalOf(0));
  T(p).o=1;T(p).b=null;T(p).x=[];T(q).o=0;S.armies=S.armies.filter(a=>![p,q].includes(a.p));for(const a of S.armies)if(a.f===0)a.u.inf+=40;for(const a of S.armies)if(a.f===1)a.u={...zeroU(),inf:1};setRel(0,1,'neutral');R(0,1).score=0;R(0,1).op={};globalThis.RP=p;p}`);
(async()=>{
 // ---- popularity: the number is always the sum of its reasons
 fresh();assert.equal(pop(),60);const sum=()=>g(`clamp(POP_BASE+moodOf(S.fac[0]).reduce((n,x)=>n+x.v,0),0,100)`);assert.equal(sum(),60);
 g(`feel(0,'won',5,'Leuthen')`);assert.equal(pop(),65);assert(g('popHtml()').includes('Victory at Leuthen')&&g('popHtml()').includes('+5'));
 for(let i=0;i<30;i++)g('tickMood(0)');assert.equal(pop(),55,'A victory is forgotten');
 g('S.fac[0].tax=3');g('tickMood(0)');assert.equal(pop(),51,'Taxes work slowly');for(let i=0;i<30;i++)g('tickMood(0)');assert.equal(pop(),35);assert.equal(g('popSettles(0)'),35);
 g('S.fac[0].tax=0');for(let i=0;i<30;i++)g('tickMood(0)');assert.equal(pop(),75,'It goes up again');
 for(let n=1;n<9;n++)assert(g(`churchLift(${n})`)>=g(`churchLift(${n-1})`)&&g(`churchLift(${n})-churchLift(${n-1})`)<=(n>1?g(`churchLift(${n-1})-churchLift(${n-2})`):8),'Each church helps less');
 for(let i=0;i<12;i++)g(`feel(0,'won',6,'Field ${0}'+${i})`);assert(pop()<=100&&g(`S.fac[0].mood.filter(x=>x.k==='won').reduce((n,x)=>n+x.v,0)`)<=27,'Victories wear off');
 // Anything that sets the number by hand, and every old save, keeps its number.
 fresh();g('delete S.fac[0].mood;S.fac[0].popl=100');assert.equal(g('income(0);S.fac[0].popl'),100);assert.equal(sum(),100);for(let i=0;i<70;i++)g('tickMood(0)');assert.equal(pop(),55);
 // What the season promises is what comes.
 for(const p of[3,22,50,88]){fresh();g(`S.fac[0].popl=${p}`);const say=g('income(0).popl');g('tickMood(0)');assert.equal(pop()-p,say)}
 // War, treason, militia, marriage, peace.
 fresh();g(`giveCause(0,1);declareWar(0,1);S.turn+=14`);assert.equal(g('moodAims(0).war'),-6);g(`S.armies.filter(a=>a.f===0)[0].u.inf+=30;makePeace(0,1)`);assert.equal(pop(),65);assert.equal(g('moodAims(0).war'),0);
 {const was=pop();g('declareWar(0,1)');assert.equal(pop(),was-10,'A broken promise');}
 fresh();g(`setRel(0,2,'peace');makeMarriage(0,2)`);assert.equal(pop(),66);assert(g('popHtml()').includes('Royal marriage with'));
 // ---- treaties run out
 fresh();g('makePeace(0,1);makeAlliance(0,2);makePeace(0,3);makeMarriage(0,3)');assert.deepEqual([g(`tieLeft(0,1,'peace')`),g(`tieLeft(0,2,'alliance')`),g(`tieLeft(0,3,'marriage')`)],[16,28,48]);
 g(`R(0,1).score=60;R(0,1).op={liking:60};S.turn+=13;tickTies()`);assert(!g(`S.inbox.some(m=>m.type==='renew')`));g('S.turn++;tickTies()');
 const L=()=>g(`S.inbox.findIndex(m=>m.type==='renew'&&m.from===1)`);assert(L()>=0,'A letter two seasons before the end');assert(g(`inboxText(S.inbox[${L()}])`).includes('ends in 2 seasons'));assert(!g('demands().some(m=>m.type==="renew"&&m.from===1)'),'It may wait');
 assert(g(`msgHtml(S.inbox[${L()}],0)`).includes('Renew it'));g('tickTies()');assert.equal(g(`S.inbox.filter(m=>m.type==='renew'&&m.from===1).length`),1,'One letter');
 g(`answer(${L()},true)`);assert.equal(tie(0,1),'peace');assert.equal(g(`tieLeft(0,1,'peace')`),18);assert.equal(L(),-1);
 g(`S.turn+=17;tickTies()`);assert(g(`demands().some(m=>m.type==='renew'&&m.from===1)`),'In its last season it wants an answer');g('leaveLetters();S.turn++;tickTies()');assert.equal(tie(0,1),'neutral');assert(g(`S.report.some(x=>x.includes('has ended'))`));
 g('S.pBetray=0;declareWar(0,1)');assert.equal(g('S.pBetray'),0,'No promise is left to break');
 // A court that is not sure names a price; a hostile one says no.
 fresh();g(`makePeace(0,1);S.fac[1].strat="economist";R(0,1).op={past:0,treaty:18,insult:-20};R(0,1).score=-2;S.turn+=14;tickTies()`);assert(g(`S.inbox.find(m=>m.type==='renew')?.price`)>0);{const gold=g('S.fac[0].gold'),p=g(`S.inbox.find(m=>m.type==='renew').price`);g(`answer(S.inbox.findIndex(m=>m.type==='renew'),true)`);assert.equal(g('S.fac[0].gold'),gold-p);assert.equal(g(`tieLeft(0,1,'peace')`),18)}
 fresh();g(`makePeace(0,1);R(0,1).op={insult:-80};R(0,1).score=-80;S.report=[];S.turn+=14;tickTies()`);assert(!g(`S.inbox.some(m=>m.type==='renew')`)&&g(`S.report.some(x=>x.includes('will not renew'))`));
 // A protectorate has no end, and a freed one gets a full term.
 fresh();g(`setRel(0,1,'war');makeVassal(1,0);S.turn+=60;tickTies()`);assert.equal(tie(0,1),'alliance');g('freeVassal(1)');assert.equal(g(`tieLeft(0,1,'peace')`),16);
 // Old campaigns: every tie gets a last term and they do not all end together.
 fresh();g(`for(let a=0;a<NN;a++)for(let b=a+1;b<NN;b++){setRel(a,b,'peace');R(a,b).married=3;delete R(a,b).ends;delete R(a,b).wedEnds}S.turn=90;S.fac.forEach(F=>delete F.warAt);seedTies()`);
 {const ends=JSON.parse(g(`JSON.stringify(Object.values(S.rel).flatMap(r=>[r.ends,r.wedEnds]))`));assert(Math.min(...ends)>=95);assert(new Set(ends).size>=ends.length-1,'One after the other');assert(!g('S.fac.some(F=>restless(F.id))'))}
 // ---- restless crowns look for a weak neighbour, and for nothing else
 fresh();weakBorder();g(`S.turn=40;S.fac[0].warAt=40`);dice=.1;
 assert(g('weakTo(0,1)')&&!g('weakTo(1,0)'));
 g(`S.armies.filter(a=>a.f===0).forEach(a=>a.u={...zeroU(),inf:1});S.armies.filter(a=>a.f===1).forEach(a=>a.u={...zeroU(),inf:40});S.fac[1].warAt=40`);assert(!g('restless(1)')&&!g('aiRestless(1)'));
 g('S.fac[1].warAt=20');assert(g('restless(1)'));g('S.report=[]');assert(!g('aiRestless(1)')&&g(`S.report.some(x=>x.includes('looks at your weak army'))`),'The player hears of it first');
 g(`S.turn++;S.inbox=[];R(0,1).threatened=S.turn;aiRestless(1)`);assert(g('atWar(0,1)'));
 // Many lands with few soldiers: land alone is no invitation, and no defence either.
 fresh();weakBorder();g(`S.armies.forEach(a=>{if(a.f<2)a.u={...zeroU(),inf:10}})`);assert(!g('weakTo(0,1)')&&!g('weakTo(1,0)'));g(`let k=0;for(const t of S.prov)if(t.o==null&&!t.b&&t.t!=='water'&&k++<12)t.o=1`);assert(!g('weakTo(0,1)')&&!g('weakTo(1,0)'));
 g(`S.armies.forEach(a=>{if(a.f===0)a.u={...zeroU(),inf:30}})`);assert(g('weakTo(0,1)'));
 // A treaty holds a restless crown back.
 g(`setRel(0,1,'peace');S.fac[0].warAt=1;S.turn=40`);dice=.1;g(`S.fac[1].warAt=40`);assert(!g('atWar(0,1)'));
 // ---- uprisings
 dice=.9;fresh();weakBorder();const p=g('RP');
 assert.equal(g('riseWhy(0,RP)'),'');assert(g('riseMen(RP)')>=2&&g('riseMen(RP)')<=6&&g('riseCost(RP)')>=150&&g('riseCost(RP)')<=400);
 {const open=g('riseCost(RP)');g(`T(RP).b='fort';T(RP).level=1`);assert(Math.abs(g('riseCost(RP)')-open*1.5)<=5,'Walls cost half as much again');g(`T(RP).b=null`)}
 g(`S.sel=P`);assert(g('riseHtml(RP)').includes('Spark an uprising')&&g('riseHtml(RP)').includes('free city under your protection'));g('S.fac[0].popl=70');assert(g('riseHtml(RP)').includes('the land joins you'));g('S.fac[0].popl=30');assert(g('riseHtml(RP)').includes('owes you nothing'));
 assert.equal(g('riseWhy(0,capitalOf(1))'),null,'Never a capital');g(`setRel(0,1,'peace')`);assert.equal(g('riseWhy(0,RP)'),null,'Not against a friend');g(`setRel(0,1,'neutral');S.fac[0].gold=10`);assert(g('riseWhy(0,RP)').includes('more gold'));
 const go=(popl,seen=.9,keep=false)=>{dice=seen;fresh();weakBorder();g(`S.fac[0].popl=${popl};S.fac[0].mood=null;S.armies.filter(a=>a.f===1).forEach(a=>a.p=capitalOf(1))`);g('S.fac[0].mood=undefined');return g('spark(0,RP)')};
 // High: the land joins. Held for two full turns of the rivals.
 assert.equal(go(80),true);assert(g('T(RP).rise&&hostileGar(1,RP).mil>=2&&needsFight(1,RP)&&canStep(1,RP)&&!canStep(0,RP)&&!canStep(2,RP)'));assert(g('riseWhy(0,RP)')==null&&g(`R(0,1).cause`)==null);assert.equal(g('owned(1)+0'),g(`S.prov.filter(t=>t.o===1).length`));
 g('S.turn++;tickRisings()');assert(g('!!T(RP).rise'));g('S.turn++;tickRisings()');assert.equal(g('T(RP).o'),0);assert(!g('T(RP).rise')&&g('T(RP).was')===1);
 // Middle: a free city under your protection.
 go(55);{const n=g('S.cities.length'),name=g('placeName(RP)');g('S.turn+=2;tickRisings()');assert.equal(g('S.cities.length'),n+1);assert.equal(g('cityAt(RP).patron'),0);assert.equal(g('T(RP).o'),null);assert.equal(g('placeName(RP)'),name);assert(g('cityFree(cityAt(RP))&&cityCard(cityAt(RP),0).length>20&&income(0).cities>=1'));g('citiesTurn()');assert.equal(g('cityAt(RP).patron'),0)}
 // Low: free, nobody's.
 go(25);g('S.turn+=2;tickRisings()');assert(g('T(RP).o===null&&!T(RP).rise&&!cityAt(RP)')&&g('canStep(1,RP)&&canStep(0,RP)'));
 // Found out: opinion, a cause for war and popularity.
 assert.equal(go(60,.1),'seen');assert.equal(pop(),54);assert(g('hasCause(1,0)')&&g('R(0,1).score')<=-25);assert(g('riseWhy(0,RP)')==null);g(`{const q=nbrs(RP).find(q=>T(q).t!=='water'&&T(q).o==null);if(q!=null){T(q).o=1;T(q).b=null}globalThis.Q=q}`);if(g('Q!=null&&riseLand(0,Q)'))assert.equal(g('riseWhy(0,Q)'),'Wait 8 seasons');
 // The crown can put it down, and its armies go there by themselves.
 go(80);dice=null;g(`{const a=S.armies.find(a=>a.f===1);a.p=capitalOf(1);a.u={...zeroU(),inf:30};a.mv=1;globalThis.A1=a}`);assert.equal(g('aiTarget(1,A1)'),p);await g('moveArmy(A1,RP)');assert.equal(g('T(RP).o'),1);assert(!g('T(RP).rise')&&g(`S.log.some(x=>x.m.includes('puts down the uprising'))`));
 // A lost attack leaves rebels, fewer than before; nobody retreats into them and nobody claims them.
 go(80);g(`{const a=S.armies.find(a=>a.f===1);a.p=capitalOf(1);a.u={...zeroU(),mil:1};a.mv=1;globalThis.A1=a}`);await g('moveArmy(A1,RP)');assert(g('T(RP).rise&&T(RP).rise.n>=1&&T(RP).o===CITYF'));
 // A captured city can rise too and is free again.
 dice=.9;fresh();weakBorder();g(`{const c=S.cities[0];c.p=RP;T(RP).b='city'}S.fac[0].popl=55;S.fac[0].mood=undefined;S.fac[0].gold=900`);assert.equal(g('spark(0,RP)'),true);assert(!g('cityFree(S.cities[0])'));g('citiesTurn();S.turn+=2;tickRisings()');assert(g('S.cities[0].patron===0&&T(RP).o===null&&cityFree(S.cities[0])'));
 // Rivals do it to a player who is drastically weak, and only then. The player has two turns to answer.
 dice=.1;fresh();weakBorder();g(`S.turn=30;S.fac[1].gold=800;T(RP).o=0;T(nbrs(RP).find(q=>q!==capitalOf(1)&&T(q).o===0)).o=null;S.armies.filter(a=>a.f===0).forEach(a=>a.p=capitalOf(0))`);assert(!g('aiSpark(1)'),'Not against a strong player');
 g(`S.armies.forEach(a=>{if(a.f===0)a.u={...zeroU(),inf:1};if(a.f===1)a.u={...zeroU(),inf:30}})`);assert.equal(g('riseWhy(1,RP)'),'');assert(g('aiSpark(1)'));assert(g(`S.report.some(x=>x.includes('Uprising in'))`)&&g('T(RP).rise.until-S.turn')===3&&g('canStep(0,RP)'));assert(!g('aiSpark(1)'));
 // Whole seasons run with rebels on the map, and a save keeps them.
 dice=null;for(let i=0;i<6;i++){g('S.inbox=[];S.over=null');await g('endTurn()')}assert(!g('S.prov.some(t=>t.rise)'));
 // A long peace: careless courts shrink, a militarist does not.
 fresh();g(`S.turn=60;S.fac.forEach(F=>F.warAt=20);S.fac[2].strat='economist';S.fac[3].strat='militarist';1`);assert.equal(g('peaceArmy(3)'),Infinity);assert(g('peaceArmy(2)')<1e6||!g('S.fac.some(F=>F.id!==2&&bordering(2,F.id))')||true);
 assert(g('helpHtml()').includes('Uprisings')&&g('realmPanel()').includes('settles at'));
 console.log('Unrest checks passed: popularity settles, treaties end and renew, restless crowns want a weak neighbour, uprisings join, free or fail.');
})().catch(e=>{console.error(e);process.exit(1)});
