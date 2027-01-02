// Rules of 1.31: reasons for war, promises, threats, help in wars, blockades, the contest for free cities, barter, sums of gold, events, popularity list.
const fs=require('fs'),assert=require('assert'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),els={},storage={};
const noop=new Proxy(function(){},{get:(_,k)=>k==='measureText'?()=>({width:40}):noop,apply:()=>noop});
const el=id=>els[id]||(els[id]={id,innerHTML:'',textContent:'',hidden:true,style:{},dataset:{},disabled:false,clientWidth:400,clientHeight:700,value:'gold',classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},getContext:()=>noop,getBoundingClientRect:()=>({left:0,top:0})});
const ctx={console,Math,Date,Set,Map,Promise,Uint8Array,Blob,URL,atob,setTimeout:()=>0,clearTimeout(){},clearInterval(){},setInterval:()=>0,document:{getElementById:el,createElement:()=>el('g'+Math.random()),addEventListener(){}},window:{},location:{hash:'',protocol:'file:'},innerWidth:400,innerHeight:800,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>Date.now()},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]}};
const part=f=>fs.readFileSync(path.join(root,'game',f),'utf8');
const src=part('script.js').replace('/*__BATTLE__*/',()=>part('battle.js')).replace('/*__DIPLOMACY__*/',()=>part('diplomacy.part.js')).replace('/*__CITIES__*/',()=>part('cities.part.js')+part('unrest.part.js')).replace('/*__SOUND__*/',()=>part('sound.part.js')).replace('/*__TEST__*/','globalThis.g=x=>eval(x);UI.headless=true;');
vm.createContext(ctx);vm.runInContext(src,ctx);const g=ctx.g;
const fresh=()=>g(`newGame('normal',0,'balanced',false,'land');S.inbox=[];S.report=[];S.promises=[];S.backs=[];S.block=null;S.fac.forEach(F=>F.gold=500);for(const k in S.rel){S.rel[k].op={};S.rel[k].score=0;S.rel[k].st='neutral';S.rel[k].trade=false}1`);
const op=(a,b)=>JSON.parse(g(`JSON.stringify(R(${a},${b}).op||{})`)),js=x=>JSON.parse(g(`JSON.stringify(${x})`));let real=Math.random;const rnd=v=>{Math.random=v==null?real:()=>v};
// ---- reasons for war
fresh();g('declareWar(0,1)');assert.equal(op(0,2).unjust<0,true,'No reason: the others are angry');assert(g("S.fac[0].mood.some(x=>x.k==='unjust'&&x.v===-5)"));assert(g("S.report.some(x=>x.includes('without a reason'))"));
fresh();g("giveCause(0,1,'promise',8);globalThis.P0=S.fac[0].popl;declareWar(0,1)");assert(!op(0,2).unjust);assert.equal(g('S.fac[0].popl'),g('P0'));assert(g("S.report.some(x=>x.includes('a broken promise'))"));
fresh();g("makePeace(0,1);giveCause(0,1,'refusal',8);declareWar(0,1)");assert.equal(g('S.pBetray'),0,'A cause frees you from the treaty');
fresh();g("R(0,1).cause={0:S.turn+3}");assert.deepEqual(js('causesOf(0,1)').slice(0,1),['insult'],'Causes of older campaigns still count');
fresh();g("S.prov.find(t=>t.o===1&&t.b!=='capital').was=0");assert(js('causesOf(0,1)').includes('land')&&!g('hasCause(0,1)'),'An old claim is a reason, but breaks no treaty');
fresh();rnd(.5);g('declareWar(2,3)');rnd();assert(op(1,2).unjust<0,'The same rule for rivals');
// a city that is stormed
fresh();g("{const c=S.cities[0];c.rel[0]=60;takeCity(2,c.p)}");assert(js('causesOf(0,2)').includes('city'));
// ---- promises
fresh();g('R(0,1).score=90;R(0,1).op={past:90}');rnd(.5);assert.equal(g("askPromise(1,{w:'spy'})"),'yes');assert(g("promised(1,0,{w:'spy'})"));assert.equal(g("askPromise(1,{w:'spy'})"),'wait');
g("breakPromise(S.promises[0])");assert(js('causesOf(0,1)').includes('promise'));assert(op(0,1).promise<0);assert.equal(g('promises().length'),0);rnd();
fresh();g('R(0,1).score=-90;R(0,1).op={past:-90}');rnd(.5);assert.equal(g("askPromise(1,{w:'city',c:0})"),'no');assert(js('causesOf(0,1)').includes('refusal'));rnd();
// armies leave the border, and a rival keeps off while it promised
fresh();{const ok=g(`{const p=S.prov.findIndex((t,i)=>t.o===1&&t.b!=='capital');for(const q of nbrs(p))if(T(q).t!=='water'&&T(q).b!=='capital'&&T(q).b!=='city'){T(q).o=0;globalThis.Q=q;break}S.armies.push({id:900,f:1,p,u:{...zeroU(),inf:20},mv:1,gen:null});borderArmies(1,0).length}`);assert(ok>=1);
  g("makePromise(1,0,{w:'armies'})");assert.equal(g('borderArmies(1,0).length'),0,'They step back');assert(g('keepsOff(1,nbrs(Q).find(q=>T(q).o===1))'));g("breakPromise(S.promises[0])");assert(!g('keepsOff(1,nbrs(Q).find(q=>T(q).o===1)??0)'))}
// your own word
fresh();{g("makePromise(0,1,{w:'city',c:0});S.cities[0].rel[0]=30;S.turn++;improveRelations(0,S.cities[0],true)");assert.equal(g('S.pWord'),1);assert(js('causesOf(1,0)').includes('promise'));assert(g("S.fac[0].mood.some(x=>x.k==='oath')"));assert(g('trust()')<1)}
fresh();g("makePromise(0,1,{w:'spy'});S.turn+=8;tickPromises()");assert.equal(g('promises().length'),0);assert.equal(op(0,1).promise,6,'A promise kept');
fresh();g(`{const p=S.prov.findIndex((t,i)=>t.o===1&&t.b!=='capital'),q=nbrs(p).find(q=>T(q).t!=='water'&&T(q).b!=='capital'&&T(q).b!=='city');T(q).o=0;S.armies=S.armies.filter(a=>a.f);S.armies.push({id:901,f:0,p:q,u:{...zeroU(),inf:5},mv:1,gen:null});makePromise(0,1,{w:'armies'})}S.turn++;tickPromises()`);assert.equal(g('promises().length'),1,'One warning first');g('S.turn++;tickPromises()');assert.equal(g('promises().length'),0);assert.equal(g('S.pWord'),1);
// ---- threats with a reason
fresh();g("S.cities[0].rel[0]=40;S.cities[0].patron=null;S.turn=9;improveRelations(1,S.cities[0],true)");assert(js('harms(0,1)').some(h=>h.w==='city'&&h.c===0));assert(g("S.report.some(x=>x.includes('court '))"),'You hear of it');
assert(js('demandsOn(1)')[0].k==='stop');assert(g('threatHtml(1)').includes('Leave '+g('S.cities[0].name')+' alone'));
rnd(.5);g('S.armies.filter(a=>a.f===0).forEach(a=>a.u.inf=80)');assert.equal(g('ultimatum(1,demandsOn(1)[0])'),'yes');assert(g("promisedCity(1,S.cities[0])"));assert(!js('harms(0,1)').some(h=>h.w==='city'));
fresh();g("S.cities[0].rel[0]=40;S.turn=9;improveRelations(1,S.cities[0],true);S.armies.filter(a=>a.f===1).forEach(a=>a.u.inf=80)");assert.equal(g('ultimatum(1,demandsOn(1)[0])'),'no');assert(js('causesOf(0,1)').includes('refusal'));rnd();
// rivals ask and threaten for the same reasons
fresh();g("S.cities[0].rel[1]=40;S.turn=9;improveRelations(0,S.cities[0],true)");assert(js('harms(1,0)').some(h=>h.w==='city'));g("S.inbox=[{type:'askstop',from:1,d:{k:'stop',w:'city',c:0}}]");assert(g('validEnvoy(S.inbox[0])'));assert(g('msgHtml(S.inbox[0],0)').includes('Promise it'));g('answer(0,true)');assert(g("promisedCity(0,S.cities[0])"));
rnd(.9);fresh();g("S.cities[0].rel[1]=40;S.turn=9;improveRelations(0,S.cities[0],true)");assert(g('threatenPlayer(1)'));assert.equal(g('S.inbox.at(-1).d.k'),'stop');assert(!/undefined|NaN/.test(g('msgHtml(S.inbox.at(-1),0)')));rnd();
// ---- help in a war
fresh();g('giveCause(1,2);declareWar(1,2);S.backs=[]');assert(g('canBack(0,1,2)'));assert(g('backSide(0,1,2)'));assert.equal(g('S.fac[0].gold'),470);assert(js('harms(2,0)').some(h=>h.w==='back'&&h.x===1));assert(js('causesOf(2,0)').includes('back'));
g('S.turn+=12');g('S.backs.forEach(q=>q.until=S.turn+3)');assert(g('moodAims(1).war')>g('moodAims(2).war'),'The side with help tires slower');assert.equal(g('moodAims(1).war'),0);assert.equal(g('moodAims(2).war'),-10);g('makePeace(1,2);tickBacking()');assert.equal(g('backs().length'),0);
// ---- a trade blockade
fresh();g("for(const f of[0,2,3])makeTrade(f,1);globalThis.T0=tradeIncome(1)");assert(g('startBlockade(1,[0,2,3])'));assert(!g('R(0,1).trade')&&!g('R(2,1).trade'));assert(!js('dealTreaties(1)').includes('tradepact'));assert.equal(g("stance(2,1,'tradepact')"),-99);assert(js('causesOf(1,2)').includes('block'));
g('leaveBlockade(2);leaveBlockade(3)');assert.equal(g('S.block'),null,'One alone is no blockade');assert(js('dealTreaties(1)').includes('tradepact'));
fresh();g('startBlockade(0,[1,2,3])');assert(js('harms(0,1)').some(h=>h.w==='block'));g("makePromise(1,0,{w:'block'})");assert(!g('blocking(1,0)'));g('S.turn+=8;tickBlockade()');assert.equal(g('S.block'),null);
fresh();g("S.inbox=[{type:'askblock',from:2,x:1,by:[3]}]");assert(!/undefined|NaN/.test(g('msgHtml(S.inbox[0],0)')));g('answer(0,true)');assert(g('blocking(0,1)&&blocking(2,1)&&blocking(3,1)'));
// ---- the contest for a free city
fresh();{g("{const c=S.cities[0];c.league=false;c.mind='trader';c.patron=null;c.rel=c.rel.map(()=>0);c.rel[0]=45;c.rel[1]=60}");assert(!g("cityAnswer(0,S.cities[0],'protect').ok")&&g("cityAnswer(0,S.cities[0],'protect').why").includes('more influence'));rnd(.9);g('cityContest(S.cities[0])');assert.equal(g('S.cities[0].patron'),1,'The most influence wins');
  const a=g('income(1).ward');assert(a>=6);assert(g("S.report.some(x=>x.includes('more influence'))"));rnd()}
fresh();g("{const c=S.cities[0];c.league=false;c.mind='loyal';c.patron=null;c.rel=c.rel.map(()=>0);c.rel[0]=60;c.rel[1]=30;cityContest(c)}");assert.equal(g('S.inbox[0].type'),'cprotect');g('answer(0,true)');assert.equal(g('S.cities[0].patron'),0);assert.equal(g('moodAims(0).ward'),3);assert(g('cityTalkHtml.length')>=0);
// ---- barter: what they would take instead is really taken
let met=0,kinds=new Set();for(let i=0;i<14;i++){fresh();g(`S.fac[1].gold=${60+i*40};R(0,1).score=${i*6-20};R(0,1).op={past:${i*6-20}};{const p=S.prov.findIndex(t=>t.o===1&&t.b!=='capital');for(const q of nbrs(p))if(!['water'].includes(T(q).t)&&!['capital','city'].includes(T(q).b)){T(q).o=0;break}}`);
  for(const d of[`{askLand:tradableLand(1,0)[0]}`,`{askGold:80}`,`{treaty:'alliance'}`,`{askGold:40,askLand:tradableLand(1,0)[0]}`]){const L=js(`counterOffers(1,{...freshDeal(),...${d}})`);for(const o of L){met++;kinds.add(o.text.split(' ').slice(0,2).join(' '));assert(g(`judgeDeal(1,${JSON.stringify(o.d)}).ok`),o.text);assert(!/undefined|NaN/.test(o.text))}}}
assert(met>40&&kinds.size>=3,`${met} counter-offers of ${kinds.size} kinds`);if(process.env.SHOW)console.log([...kinds]);
{let n=0;for(let i=0;i<40;i++){fresh();g(`S.fac[1].gold=${[30,90,200,400][i%4]};{const p=S.prov.findIndex(t=>t.o===1&&t.b!=='capital');for(const q of nbrs(p))if(T(q).t!=='water'&&!['capital','city'].includes(T(q).b)){T(q).o=0;break}}`);const d=js('barterIdea(1)');if(!d)continue;n++;assert(g(`judgeDeal(1,${JSON.stringify(d)}).ok`));g(`S.inbox=[{type:'deal',from:1,deal:${JSON.stringify(d)}}]`);assert(g('validEnvoy(S.inbox[0])'));const h=g('msgHtml(S.inbox[0],0)');assert(h.includes('data-act="haggle"')&&!/undefined|NaN/.test(h))}assert(n>25,n+' barters')}
// ---- any sum of gold
assert.deepEqual([g('stepGold(80,-5,0,200)'),g('stepGold(83,-5,0,200)'),g('stepGold(83,5,0,200)'),g('snapGold(66,0,80)'),g('snapGold(80,0,83)'),g('snapGold(83,0,83)')],[75,80,85,65,80,83]);
fresh();rnd(.5);g("S.inbox=[{type:'tribute',from:1,amount:80}]");const h=g('msgHtml(S.inbox[0],0)');assert(h.includes('value="80"')&&h.includes('max="80"')&&h.includes('data-act="paysum"'));assert(!g('paySum(0,20)'));assert(g('S.inbox[0].reply').includes('It would take '+g('S.inbox[0].least')));const least=g('S.inbox[0].least');assert(least<80);assert(g(`paySum(0,${least})`));assert.equal(g('S.fac[0].gold'),500-least);assert.equal(g('S.inbox.length'),0);
g("S.inbox=[{type:'ultimatum',from:1,d:{k:'gold',n:60}}]");assert(g('paySum(0,60)'));assert.equal(g('S.fac[0].gold'),440-least);rnd();
// ---- events: every one can be shown and answered both ways
for(const k of js('Object.keys(EVENTS)'))for(const c of[0,1]){fresh();g(`S.tally={won:2,lost:0};globalThis.EV={type:'event',from:200,k:'${k}',t:S.turn,p:S.prov.findIndex(t=>t.o===0),x:2};S.inbox=[EV];`);assert(g('validEnvoy(EV)'));assert(!/undefined|NaN|null/.test(g('msgHtml(EV,0)')),k);assert.equal(g('demands().length'),0,'It never blocks the season');const t=g(`answerEvent(EV,${c})`);assert(typeof t==='string'&&t.length>5,k+c);assert.equal(g('S.inbox.length'),0);assert(!/undefined|NaN/.test(g('popHtml()')))}
fresh();g("S.fac[0].gold=3;S.inbox=[{type:'event',from:200,k:'school',t:S.turn}]");assert.equal(g('answerEvent(S.inbox[0],0)'),false,'Without gold the letter stays');assert.equal(g('S.inbox.length'),1);
// ---- popularity: the list explains the number and its change
const adds=()=>{const L=js('popRows(0)'),now=g('S.fac[0].popl');assert.equal(55+L.reduce((n,x)=>n+x.v,0),now);assert.equal(L.reduce((n,x)=>n+x.d,0),g('income(0).popl'));return L};
fresh();g("feel(0,'won',5,'Ulm');feel(0,'won',4,'Linz')");const L=adds();assert(L.filter(x=>x.d<0).length>=2,'Good news that fades shows a minus');assert(g('popHtml()').includes('next season')&&g('popHtml()').includes('class="neg">−1'));
g("for(let i=0;i<8;i++)feel(0,'event',9,'Joy '+i)");assert.equal(g('S.fac[0].popl'),100);assert(adds().some(x=>x.cap));for(let i=0;i<30;i++){g('tickMood(0)');adds()}
fresh();for(let i=0;i<25;i++){g(`S.turn++;if(${i}===3){giveCause(0,1);declareWar(0,1)}if(${i}===17)makePeace(0,1);tickMood(0)`);adds()}
// great victories and defeats
fresh();g("globalThis.B=S.fac[0].popl;feelBattle(0,1,5,true,{...zeroU(),inf:2},{...zeroU(),inf:9},[12,12])");assert.equal(g('S.fac[0].popl-B'),12);assert(g("S.fac[1].mood.some(x=>x.k==='rout'&&x.v===-12)"));let n=0;while(g("S.fac[0].mood.some(x=>x.k==='great')")){g('tickMood(0)');n++}assert.equal(n,9,'Forgotten in nine seasons');
fresh();g("feelBattle(0,1,5,true,{...zeroU(),inf:4},{...zeroU(),inf:9},[12,12])");assert(!g("S.fac[0].mood.some(x=>x.k==='great')"),'A close victory is an ordinary one');
// a long war leaves a memory
fresh();g("giveCause(0,1);declareWar(0,1);S.turn+=20;for(let i=0;i<4;i++)tickMood(0)");assert(g("S.fac[0].mood.find(x=>x.k==='war').v")<=-12);g('makePeace(0,1);tickMood(0)');assert(g("S.fac[0].mood.some(x=>x.k==='weary')&&!S.fac[0].mood.some(x=>x.k==='war')"));
// ---- every screen draws in every state
for(const st of['war','neutral','peace','alliance','truce'])for(const more of['','makeVassal(1,0)','makeVassal(0,1)','R(0,1).trade=true','startBlockade(0,[1,2,3])','S.block={t:1,by:[0,2],until:S.turn+4}']){fresh();g(`if(${st==='alliance'||st==='peace'})R(0,1).married=S.turn;setRel(0,1,'${more.includes('Vassal')?'war':st}');R(0,1).until=S.turn+2;${more};setRel(1,2,'war');S.cities[0].rel[1]=44;1`);
  for(const html of[g('crownScreen(1)'),g('crownHtml(1)'),g('threatHtml(1)'),g('diploPanel()'),g('UI.city={i:0,x:1};cityTalkHtml()'),g("UI.deal={f:1,d:freshDeal()};dealHtml()")])assert(!/undefined|NaN|\[object/.test(html),st+more+' '+(html.match(/.{60}(undefined|NaN|\[object).{40}/)||[''])[0])}
fresh();g("makeTrade(0,1)");assert(g('crownScreen(1)').includes('data-op="endtrade"'));g("R(0,1).trade=false");assert(!g('crownScreen(1)').includes('data-op="endtrade"'),'Ended trade has no button left');
// a church fits in every kind of land
assert.deepEqual(js('BLD.church.on').sort(),['forest','hills','plains']);
console.log(`Statecraft: causes, promises, threats, help, blockades, city contest, ${met} counter-offers, sums, ${js('Object.keys(EVENTS)').length} events and the popularity list pass.`);
