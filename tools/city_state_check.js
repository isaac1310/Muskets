// City states: character, guard, league, protection, letters, favours, memory, old saves; and the territory card.
const fs=require('fs'),assert=require('assert'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),els={},storage={};
const noop=new Proxy(function(){},{get:(_,k)=>k==='measureText'?()=>({width:40}):noop,apply:()=>noop});
const el=id=>els[id]||(els[id]={id,innerHTML:'',textContent:'',hidden:true,style:{},dataset:{},disabled:false,clientWidth:400,clientHeight:700,value:'gold',classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},getContext:()=>noop,getBoundingClientRect:()=>({left:0,top:0})});
const ctx={console,Math,Date,Set,Map,Promise,Uint8Array,Blob,URL,atob,setTimeout:()=>0,clearTimeout(){},clearInterval(){},setInterval:()=>0,document:{getElementById:el,createElement:()=>el('g'+Math.random()),addEventListener(){}},window:{},location:{hash:'',protocol:'file:'},innerWidth:400,innerHeight:800,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>Date.now()},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]}};
const part=f=>fs.readFileSync(path.join(root,'game',f),'utf8');
const src=part('script.js').replace('/*__BATTLE__*/',()=>part('battle.js')).replace('/*__DIPLOMACY__*/',()=>part('diplomacy.part.js')).replace('/*__CITIES__*/',()=>part('cities.part.js')+part('unrest.part.js')).replace('/*__SOUND__*/',()=>part('sound.part.js')).replace('/*__TEST__*/','globalThis.g=x=>eval(x);UI.headless=true;');
vm.createContext(ctx);vm.runInContext(src,ctx);const g=ctx.g;
const fresh=()=>g(`newGame('normal',0,'balanced',false,'land');S.inbox=[];S.fac.forEach(F=>F.gold=500);S.cities.forEach(c=>{c.league=false;c.grudge.fill(0);c.aff.fill(0)});globalThis.C=S.cities[0];globalThis.D=S.cities[1];1`);
(async()=>{
 fresh();assert.equal(g('new Set(S.cities.map(c=>c.mind)).size'),4,'All four characters appear');assert(g('S.cities.every(c=>cnt(garrisonOf(T(c.p)))===cnt(c.g))'));
 // guards and treasury grow, up to a limit
 g('for(let i=0;i<60;i++){S.turn++;S.fac.forEach(F=>F.gold=0);S.inbox=[];citiesTurn()}1');assert(g('S.cities.filter(cityFree).every(c=>UT.every(u=>c.g[u]<=Math.max(mindOf(c).cap[u]||0,7))&&c.gold<=250&&c.gold>=0)'));assert(g('Math.max(...S.cities.map(c=>cnt(c.g)))')>7);
 // a repulsed attack weakens the guard and is remembered
 fresh();g(`cityWar(0,C);{const q=nbrs(C.p).find(i=>T(i).t!=='water'&&!armyAt(i)&&T(i).b!=='city');const a=S.armies.find(a=>a.f===0);a.p=q;a.u={...zeroU(),mil:2};a.mv=2}1`);const before=g('cnt(C.g)');await g('moveArmy(S.armies.find(a=>a.f===0),C.p)');assert(g('cityFree(C)'));assert(g('cnt(C.g)')<=before&&g('C.g.mil')>=1);assert(g('C.grudge[0]')>=30);assert(g('cityTarget(C,0)')===0);
 // the league answers together and makes peace together
 fresh();g('C.league=D.league=true;D.trade[0]=true;cityWar(0,C);1');assert(g('D.war[0]')&&!g('D.trade[0]'));assert.equal(g('cityPeacePrice(0,C)'),35);assert(g('cityPeace(0,C)'));assert(!g('C.war[0]')&&!g('D.war[0]'));
 // protection ends other wars against the city and passes the fight to the protector
 fresh();g('cityWar(1,C);cityPatron(C,0);1');assert(!g('C.war[1]')&&g('C.patron')===0);assert(!g('cityOpen(1,C)'));g("setRel(0,1,'war');R(0,1).open=0;1");assert(g('cityOpen(1,C)'));
 // neglect and trade
 fresh();g('C.mind="trader";D.mind="trader";C.patron=0;C.rel[0]=40;D.patron=0;D.rel[0]=40;D.trade[0]=true;for(let i=0;i<20;i++){S.turn++;S.inbox=[];cityTurn(C);cityTurn(D)}1');assert.equal(g('C.patron'),null);assert.equal(g('D.patron'),0);
 // letters: protection, peace, gold with a promise
 fresh();g('S.inbox=[];cityMail("cprotect",C,{x:1});1');assert(g('validEnvoy(S.inbox[0])')&&g('inboxText(S.inbox[0])').includes('protection')&&g('msgHtml(S.inbox[0],0)').includes('Protect them'));g('answer(0,true);1');assert.equal(g('C.patron'),0);
 fresh();g("setRel(0,1,'war');C.gold=80;cityMail('cfund',C,{gold:25,x:1});answer(0,true);1");assert.equal(g('S.fac[0].gold'),525);assert.equal(g('C.gold'),55);g('C.rel[0]=40;makePeace(0,1);S.turn++;cityTurn(C);1');assert(g('C.rel[0]')<20,'A broken promise costs goodwill');
 fresh();g('cityWar(0,C);C.gold=60;cityMail("cpeace",C,{gold:30});answer(0,true);1');assert(!g('C.war[0]'));assert.equal(g('S.fac[0].gold'),530);
 // favours follow goodwill, cost what they say, and are limited to one a season
 fresh();assert(!g('cityAnswer(0,C,"guards").ok'));g('C.rel[0]=60;C.g.inf=5;1');const inf=g('armyAt(capitalOf(0)).u.inf');assert(g('cityFavour(0,C,"guards")'));assert.equal(g('armyAt(capitalOf(0)).u.inf'),inf+2);assert.equal(g('S.fac[0].gold'),460);assert.equal(g('C.g.inf'),3);assert(!g('cityFavour(0,C,"news",1)'));
 g('S.turn++;1');assert(g('cityFavour(0,C,"news",1)'));assert(g('!!spyReport(S.armies.find(a=>a.f===1))'));
 g('S.turn++;C.rel[0]=60;C.trade[1]=true;1');assert(g('cityFavour(0,C,"embargo",1)'));assert(!g('C.trade[1]')&&g('C.rel[0]')===45&&!g('canCityTrade(1,C)'));
 g('S.turn++;C.rel[0]=60;C.gold=60;1');const gold=g('S.fac[0].gold');assert(g('cityFavour(0,C,"gold")'));assert.equal(g('S.fac[0].gold'),gold+30);
 fresh();g('C.rel[0]=0;cityGift(0,C);S.turn++;cityGift(0,C);1');assert.equal(g('C.rel[0]'),24,'Presents wear off');
 // screens
 g('UI.city={i:0,x:null};1');const talk=g('cityTalkHtml()');for(const k of['trade','protect','guards','gold','news','embargo'])assert(talk.includes(`data-k="${k}"`));assert(!/undefined|NaN/.test(talk+g('diploPanel()')));
 for(const p of g('S.prov.map((t,i)=>i)')){g(`S.sel=${p};1`);const h=g('tilePanel()');assert(!/undefined|NaN|\[object/.test(h),'Card '+p);assert.equal((h.match(/<div/g)||[]).length,(h.match(/<\/div>/g)||[]).length,'Balanced card '+p)}
 fresh();g('S.sel=capitalOf(0);UI.card=null;UI.cardFor=null;1');let card=g('tilePanel()');assert(/data-k="army" aria-selected="true"/.test(card));g('UI.card="train";1');card=g('tilePanel()');assert(/data-k="train" aria-selected="true"/.test(card)&&card.includes('data-u="inf"'));
 // saves from before 1.10
 fresh();g(`{const old=JSON.parse(JSON.stringify(S));for(const c of old.cities)for(const k of['mind','g','gold','league','grudge','aff','ban','last','warTurn'])delete c[k];start({S:old})}1`);assert(g('S.cities.every(c=>MINDS[c.mind]&&c.g.inf===3&&c.ban.length===6)'));g('citiesTurn();1');
 for(let i=0;i<30&&!g('S.over');i++){while(g('S.inbox.length'))g('answer(0,S.turn%2===0)');await g('endTurn()')}assert(g('S.cities.every(c=>c.rel.every(x=>x>=0&&x<=100)&&UT.every(u=>c.g[u]>=0)&&(c.patron==null||!c.league))'));
 console.log('City state checks passed: characters, guards, league, protection, letters, favours, memory, territory card, old saves.');
})().catch(e=>{console.error(e);process.exit(1)});
