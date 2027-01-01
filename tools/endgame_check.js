// How a campaign ends: fallen crowns, peace, victory, defeat, ruling on, and the letters the crowns write.
const fs=require('fs'),assert=require('assert'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),els={},storage={};const handlers={};
const noop=new Proxy(function(){},{get:(_,k)=>k==='measureText'?()=>({width:40}):noop,apply:()=>noop});
const el=id=>els[id]||(els[id]={id,innerHTML:'',textContent:'',hidden:true,style:{},dataset:{},disabled:false,clientWidth:400,clientHeight:700,value:'gold',classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},getContext:()=>noop,getBoundingClientRect:()=>({left:0,top:0})});
const read=n=>fs.readFileSync(path.join(root,'game',n),'utf8');
const ctx={console,Math,Date,Set,Map,Promise,Uint8Array,Blob,URL,atob,setTimeout:()=>0,clearTimeout(){},clearInterval(){},setInterval:()=>0,document:{getElementById:el,createElement:()=>el('g'+Math.random()),addEventListener:(n,f)=>{handlers[n]=f}},window:{},location:{hash:'',protocol:'file:'},innerWidth:400,innerHeight:800,devicePixelRatio:1,addEventListener(){},matchMedia:()=>({matches:false}),performance:{now:()=>0},requestAnimationFrame(){},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v}};
let src=read('script.js').replace('/*__BATTLE__*/',()=>read('battle.js')).replace('/*__DIPLOMACY__*/',()=>read('diplomacy.part.js')).replace('/*__CITIES__*/',()=>read('cities.part.js')+read('unrest.part.js')).replace('/*__SOUND__*/',()=>read('sound.part.js')).replace('/*__MODELS__*/',()=>read('models.part.js')).replace('/*__TEST__*/','globalThis.g=x=>eval(x);');
vm.createContext(ctx);vm.runInContext(src,ctx);const g=ctx.g;g('UI.headless=true');
const fresh=(goal='land')=>g(`newGame('normal',0,'balanced',false,'${goal}');S.inbox=[];S.fac.forEach(F=>F.gold=500);1`);
const fell=f=>g(`S.fac[${f}].recoveryUsed=true;capture(0,capitalOf(${f}));checkOver();1`),N=()=>g('NN');
(async()=>{
 // Nobody has fallen: friends alone are no victory.
 fresh();for(let f=1;f<N();f++)g(`makeAlliance(0,${f})`);g('checkOver()');assert(!g('concord()')&&!g('S.choice'));
 // One crown falls, the rest are bound: the player is asked once, may play on, and may end it later.
 fresh();fell(1);assert.equal(g('S.mourning.length'),1);assert(g('fallenHtml(S.mourning[0])').includes('is dead'));for(let f=2;f<N();f++)g(f%2?`setRel(0,${f},'peace');makeMarriage(0,${f})`:`makeAlliance(0,${f})`);g('checkOver()');assert(g('S.choice')&&g('choiceHtml()').includes('data-act="endpeace"'));
 g('delete S.choice;checkOver()');assert(!g('S.choice'),'Asked once');assert(g('goalHtml()').includes('endpeace'));assert(!g('S.over'));
 g(`setRel(0,2,'war');checkOver()`);assert(!g('concord()'));g(`makeAlliance(0,2);checkOver()`);assert(g('S.choice'),'Asked again after the peace was broken and mended');
 assert(g('endInPeace()'));assert(g('S.over.win')&&g('verdict().good')&&g('verdict().title').includes('Peacemaker'));assert(g('overHtml()').includes('ruleon'));
 // History forgives even a treaty breaker who ends in peace.
 g('S.pBetray=4');assert(g('verdict().good'));
 // Ruling on: no goal ends the campaign any more, the last rival does.
 assert(g('ruleOn()'));assert(!g('S.over')&&!g('concord()'));for(let i=0;i<6;i++)g('S.prov.forEach(t=>{if(t.t!=="water"&&t.b!=="capital")t.o=0});tickGoals()');assert(!g('S.over'));for(let f=2;f<N();f++)fell(f);assert(g('S.over.win')&&g('S.over.kind')==='total');assert(!g('canRuleOn()'));
 // A protectorate counts like an ally, except when everyone must be destroyed.
 for(const [goal,counts] of[['land',true],['capitals',true],['total',false]]){fresh(goal);fell(1);g(`setRel(0,2,'war');makeVassal(2,0)`);for(let f=3;f<N();f++)g(`makeAlliance(0,${f})`);g('checkOver()');assert.equal(g('concord()'),counts,goal);
  if(!counts){g('freeVassal(2);makeAlliance(0,2);checkOver()');assert(g('S.choice'),'Total annihilation may end among allies')}}
 // Under a protector, or with your capital lost, there is no such end.
 fresh();fell(1);for(let f=2;f<N();f++)g(`makeAlliance(0,${f})`);g('S.fac[0].lord=2');assert(!g('concord()'));
 // Defeat names who did it.
 fresh();g('S.fac[0].recoveryUsed=true;capture(2,capitalOf(0));checkOver()');assert(!g('S.over.win')&&g('S.over.by')===2&&g('S.over.kind')==='fallen');assert(g('overHtml()').includes('Defeat')&&!g('overHtml()').includes('ruleon'));
 // A result saved by an older version still opens.
 fresh();g(`S.over={win:true,why:'Old'};delete S.tally;S.fac.forEach(F=>delete F.fell)`);assert(g('overHtml()').includes('Old'));g(`S.over={win:false,why:'Old'}`);assert(g('overHtml()').includes('Old'));
 // Every letter can be read and answered, and says something back; poverty keeps the letter.
 const d={beaten:{where:'Ulm'},won:{where:'Ulm'},cheer:{where:'Ulm',x:2},took:{p:-1},mourn:{x:3,by:0},mediate:{x:2},plea:{x:2},march:{x:2,n:40}},war=new Set(['beaten','won','took','declared','betrayed']);
 for(const k of Object.keys(g('WORDS')))for(const by of k==='mourn'?[0,2]:[0])for(let c=0;c<2;c++)for(const gold of[500,0]){fresh();g(`setRel(0,1,'${war.has(k)?'war':'neutral'}')`);if(k==='cheer')g("setRel(0,2,'war')");if(['mediate','plea','march'].includes(k))g("setRel(1,2,'war')");
  let x={...d[k]};if(k==='mourn')x.by=by;if(k==='took')x.p=g(`(()=>{const p=S.prov.findIndex((t,i)=>t.o===1&&t.b!=='capital'&&nbrs(i).length);T(p).o=0;return tradableLand(0,1)[0]??-1})()`);if(k==='took'&&x.p<0)continue;
  g(`S.fac[0].gold=${gold};S.inbox=[{type:'word',from:1,k:'${k}',t:S.turn,v:${c},...${JSON.stringify(x)}}];1`);assert(g('validEnvoy(S.inbox[0])'),k);assert(g('msgHtml(S.inbox[0],0)').includes('data-act="word"'));assert(!/undefined|NaN|null/.test(g('msgHtml(S.inbox[0],0)')),k);
  const h=g(`answerWord(S.inbox[0],${c})`);assert(h===false?gold===0&&g('S.inbox.length')===1:typeof h==='string'&&h.length>5&&!/undefined|NaN/.test(h),k+c+h);if(h!==false)assert(!g("S.inbox.some(m=>m.type==='word')"),k)}
 // A vow binds, a firm word from the stronger makes a crown careful.
 fresh();g('vow(1)');const b=g('S.pBetray');g('declareWar(0,1)');assert.equal(g('S.pBetray'),b+1);fresh();const need=g('warNeed(1,0)');g('S.armies.find(a=>a.f===0).u.inf=60;standFirm(1)');assert(g('warNeed(1,0)')>need);
 // Letters never block the season and lapse by themselves; demands still get an answer.
 fresh();g(`S.inbox=[{type:'word',from:1,k:'idle',t:S.turn,v:0},{type:'tribute',from:2,amount:5}];leaveLetters()`);assert.equal(g('S.inbox.length'),1);g('S.turn+=3');assert(!g('validEnvoy(S.inbox[0])'));
 // A season brings a few letters, not a flood, and no more than three wait.
 let n=0,seasons=0;for(let k=0;k<6;k++){fresh();for(let i=0;i<24&&!g('S.over');i++){const was=g("S.inbox.filter(m=>m.type==='word'&&m.t===S.turn).length");await g('endTurn()');seasons++;const w=g("S.inbox.filter(m=>m.type==='word')");n+=w.filter(m=>m.t===g('S.turn')).length;assert(w.length<=3);g('S.mourning=[]')}}
 assert(n/seasons>.25&&n/seasons<1.3,'letters a season '+n/seasons);
 // Lands, Train: every land that can train and only those, its buttons ready, and a few taps in a row train a few.
 {fresh();g("S.fac[0].gold=300;S.fac[0].pop=6;UI.landShow='train';UI.tab='lands'");const html=()=>g('landsPanel()'),want=g('myLands().filter(trainsHere)').length,rows=(html().match(/landrow camp/g)||[]).length;assert(want>0&&rows===want,rows+' of '+want);assert(!/data-act="build"/.test(html()));
  const p=g('myLands().filter(trainsHere)[0]'),k=html().match(/data-act="recruit" data-u="(\w+)"/)[1];for(let i=0;i<3;i++)g(`recruit(0,${p},'${k}')`);assert(/in training">\+3</.test(html()),'three in training');g("S.fac[0].pop=0");assert(/No people left/.test(html()));g("UI.landShow='all'")}
 console.log('End game: fallen crowns, peace, victory, defeat, ruling on and',Object.keys(g('WORDS')).length,'kinds of letters pass.',(n/seasons).toFixed(2),'letters a season');
})().catch(e=>{console.error(e);process.exit(1)});
