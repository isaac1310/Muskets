// Opinions of the crowns: named reasons that add up, fading memories, and what opinions decide; marriages, ultimatums and insults.
const fs=require('fs'),assert=require('assert'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),els={},storage={};
const noop=new Proxy(function(){},{get:(_,k)=>k==='measureText'?()=>({width:40}):noop,apply:()=>noop});
const el=id=>els[id]||(els[id]={id,innerHTML:'',textContent:'',hidden:true,style:{},dataset:{},disabled:false,clientWidth:400,clientHeight:700,value:'gold',classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},getContext:()=>noop,getBoundingClientRect:()=>({left:0,top:0})});
const ctx={console,Math,Date,Set,Map,Promise,Uint8Array,Blob,URL,atob,setTimeout:()=>0,clearTimeout(){},clearInterval(){},setInterval:()=>0,document:{getElementById:el,createElement:()=>el('g'+Math.random()),addEventListener(){}},window:{},location:{hash:'',protocol:'file:'},innerWidth:400,innerHeight:800,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},performance:{now:()=>Date.now()},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]}};
const part=f=>fs.readFileSync(path.join(root,'game',f),'utf8');
const src=part('script.js').replace('/*__BATTLE__*/',()=>part('battle.js')).replace('/*__DIPLOMACY__*/',()=>part('diplomacy.part.js')).replace('/*__CITIES__*/',()=>part('cities.part.js')+part('unrest.part.js')).replace('/*__SOUND__*/',()=>part('sound.part.js')).replace('/*__TEST__*/','globalThis.g=x=>eval(x);UI.headless=true;');
vm.createContext(ctx);vm.runInContext(src,ctx);const g=ctx.g;
const fresh=(goal='land')=>{Math.random=keep;return g(`newGame('normal',0,'balanced',false,'${goal}');S.inbox=[];S.fac.forEach(F=>F.gold=500);1`)};
const judge=d=>JSON.parse(g(`JSON.stringify(judgeDeal(1,{...freshDeal(),...${JSON.stringify(d)}}))`));
const keep=Math.random;
const rnd=v=>g(`Math.random=()=>${v};1`),op=f=>JSON.parse(g(`JSON.stringify(R(0,${f}).op)`)),score=f=>g(`R(0,${f}).score`),sum=f=>Object.values(op(f)).reduce((a,b)=>a+b,0);
(async()=>{
 // The number is always the sum of its reasons, through events and seasons.
 fresh();g(`S.fac.forEach(F=>{for(let i=0;i<NN;i++)if(i!==F.id)R(F.id,i).aff=0});1`);
 g(`addRel(0,1,20,'gifts');makeTrade(0,1);makePeace(0,1);1`);assert.equal(score(1),sum(1));for(let i=0;i<20;i++){g('S.turn++;relationDrift();1');assert.equal(score(1),sum(1))}
 {const o=op(1);assert([15,20].includes(o.trade));assert.equal(o.treaty,18);assert(!o.gifts,'Gifts are forgotten');assert(g(`reasonsOf(1).every(x=>x.text&&x.text.length<34)`));assert(['Your treaty','Trade between you'].includes(g('reasonsOf(1)[0].text')))}
 // A direct change of the number stays consistent, and limits hold.
 g(`R(0,1).score=-20;addRel(0,1,5,'envoys');1`);assert.equal(score(1),-15);assert.equal(sum(1),-15);g(`addRel(0,1,500,'gifts');1`);assert(score(1)<=100);
 // A broken marriage costs more than a broken treaty, and lasts longer than a gift.
 fresh();g('makePeace(0,1);declareWar(0,1);1');const plain=op(1).betray,other=op(2).betrayer;assert.equal(plain,-50);assert.equal(g('S.pBetray'),1);
 fresh();g('makePeace(0,1);makeMarriage(0,1);1');assert(g('married(0,1)')&&!g('canMarry(0,1)'));g('declareWar(0,1);1');assert.equal(op(1).betray,-80);assert(op(2).betrayer<other);assert.equal(g('S.pBetray'),2);assert(!g('married(0,1)'));
 for(let i=0;i<30;i++)g('S.turn++;tickOpinion(0,2);1');assert(op(2).betrayer<-5,'Betrayal is remembered for years');
 // Marriages: at most two for each crown, only in peace, and they hold a war back.
 fresh();g(`for(const f of[1,2,3])setRel(0,f,'peace');makeMarriage(0,1);makeMarriage(0,2);1`);assert(!g('canMarry(0,3)')&&!g('canMarry(0,4)'));
 {const a=g('warNeed(1,0)');g('delete R(0,1).married;1');assert(g('warNeed(1,0)')<a)}
 // Attacking a friend hurts, fighting an enemy helps, sides matter.
 fresh();g(`setRel(1,2,'alliance');setRel(0,2,'war');1`);assert.equal(g('views(1,0).friend'),-12);
 fresh();g(`setRel(1,2,'war');setRel(0,2,'war');1`);assert.equal(g('views(1,0).foe'),25);fresh();g(`setRel(1,2,'war');setRel(0,2,'alliance');1`);assert.equal(g('views(1,0).side'),-15);
 // Lost land is remembered until it returns.
 fresh();g(`setRel(0,1,'war');{const p=S.prov.findIndex(t=>t.o===1&&t.b!=='capital');globalThis.LP=p;capture(0,p)}setRel(0,1,'peace');1`);assert.equal(g('views(1,0).land'),-5);g('moveLand(LP,1);1');assert.equal(g('views(1,0).land'),undefined);
 // Insults: a cause for war without betrayal, no answer twice in a row, and strong crowns strike.
 fresh();g(`makePeace(0,1);S.turn=20;1`);rnd(.99);assert.equal(g('insult(1)'),'angry');assert.equal(g('insult(1)'),'wait');assert(g('hasCause(1,0)')&&!g('hasCause(0,1)'));
 g(`S.inbox=[{type:'insult',from:2}];giveCause(0,2);setRel(0,2,'peace');declareWar(0,2);1`);assert.equal(g('S.pBetray'),0,'An insult frees you from your word');
 fresh();g(`S.turn=20;S.armies.filter(a=>a.f===1).forEach(a=>a.u.inf=40);1`);rnd(0);assert.equal(g('insult(1)'),'war');assert.equal(g('R(0,1).by'),1,'They start the war');
 // Ultimatums: a weak crown pays, a strong one refuses; backing down costs respect everywhere.
 fresh();rnd(.5);g(`S.armies.filter(a=>a.f===0).forEach(a=>a.u.inf=60);globalThis.G0=S.fac[0].gold;1`);assert.equal(g(`ultimatum(1,{k:'gold',n:50})`),'yes');assert.equal(g('S.fac[0].gold-G0'),50);assert(!g('canThreaten(1)'));
 fresh();g(`S.armies.filter(a=>a.f===1).forEach(a=>a.u.inf=60);1`);assert.equal(g(`ultimatum(1,{k:'gold',n:50})`),'no');assert.equal(g('S.inbox[0].type'),'defied');g('answer(0,false);1');assert.equal(op(3).respect,-8);assert(!g('atWar(0,1)'));assert.equal(g('bluffs()'),1);g('S.turn+=8;1');assert.equal(g('bluffs()'),0);
 fresh();g(`S.inbox=[{type:'defied',from:1,d:{k:'gold',n:50}}];answer(0,true);1`);assert(g('atWar(0,1)'));
 // Theirs: giving in pays, refusing brings war, silence is a refusal.
 fresh();g(`S.inbox=[{type:'ultimatum',from:1,d:{k:'gold',n:60}}];answer(0,true);1`);assert.equal(g('S.fac[1].gold'),560);
 fresh();rnd(.1);g(`S.inbox=[{type:'ultimatum',from:1,d:{k:'gold',n:60}}];leaveLetters();1`);assert(g('atWar(0,1)')&&g('R(0,1).by')===1);
 // Requests and friends.
 fresh();rnd(.1);g(`setRel(1,2,'war');makeTrade(0,2);S.inbox=[{type:'askcut',from:1,x:2}];1`);assert(g('validEnvoy(S.inbox[0])'));g('answer(0,true);1');assert(!g('R(0,2).trade'));assert.equal(op(1).helped,14);
 fresh();g(`S.turn=20;setRel(0,3,'war');setRel(0,1,'peace');R(0,1).score=95;R(1,3).score=-40;1`);const before=g('S.fac[1].alive');assert(before&&g(`dealTreaties(1).includes('war:3')`));
 if(g(`stance(1,0,'war:3')`)>0){g(`signDeal(1,{...freshDeal(),treaty:'war:3'});1`);assert(g('atWar(1,3)'));g('makePeace(0,3);1');assert.equal(op(1).left,-15,'Leaving a friend alone in a war hurts')}
 fresh();g(`R(0,1).trade=true;R(0,1).score=-70;1`);rnd(.1);g('courtsTurn();1');assert(!g('R(0,1).trade'),'Hostile courts close the road');
 assert.equal(g('[-70,-40,-20,0,20,40,80].map(relWord).join()'),'Hateful,Hostile,Cold,Neutral,Warm,Friendly,Devoted');
 // Older saves without reasons keep their number.
 fresh();g(`makePeace(0,1);R(0,1).score=37;for(const k in S.rel)delete S.rel[k].op;start({S:JSON.parse(JSON.stringify(S))});1`);assert.equal(score(1),37);assert.equal(sum(1),37);
 // The screen draws every state.
 fresh();g(`setRel(0,2,'war');makePeace(0,3);makeMarriage(0,3);S.fac[4].alive=false;1`);for(const f of [1,2,3,4])assert(g(`UI.court=${f};crownHtml(${f}).length`)>100);assert(g('threatHtml(1)').includes('Ultimatum'));assert(g('diploPanel().length')>1000);
 console.log('Opinions: reasons add up, fade, decide; marriages, insults, ultimatums, requests and old saves pass.');
})().catch(e=>{console.error(e);process.exit(1)});
