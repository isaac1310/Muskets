/* ============ victory goals ============ */
const GOALS={
  land:{n:'Half the land',d:'Hold half of all provinces for 4 seasons. Land of your protectorates counts.'},
  capitals:{n:'Three capitals',d:'Hold three crowns’ capitals for 4 seasons. Yours counts, and so do captured ones and those of your protectorates.'},
  total:{n:'Total annihilation',d:'Destroy every other crown. Protectorates do not count: they must fall too.'},
};
const GOAL_HOLD=4;
const goalKey=()=>GOALS[S.goal]?S.goal:'total';
const landTotal=()=>S.prov.filter(t=>t.t!=='water').length||1;
const realmOf=f=>[f,...vassalsOf(f)];
const realmLand=f=>realmOf(f).reduce((n,x)=>n+owned(x),0);
function realmCapitals(f){
  const realm=realmOf(f),held=new Set();
  S.prov.forEach(t=>{if(!realm.includes(t.o))return;if(t.b==='capital')held.add(t.o);if(t.fallenCapital!=null)held.add(t.fallenCapital)});
  return held.size;
}
function goalProgress(f){
  const k=goalKey();
  if(k==='land'){const need=Math.ceil(landTotal()/2),n=realmLand(f);return{n,need,text:`${n} of ${need} provinces`}}
  if(k==='capitals'){const n=realmCapitals(f);return{n,need:3,text:`${n} of 3 capitals`}}
  const n=S.fac.filter(F=>F.id!==f&&!F.alive).length;return{n,need:NN-1,text:`${n} of ${NN-1} crowns destroyed`};
}
function tickGoals(){
  if(goalKey()==='total'||S.over)return;
  for(const F of S.fac){
    if(!F.alive||lordOf(F.id)!=null){F.hold=0;continue}
    const g=goalProgress(F.id),had=F.hold||0;
    if(g.n<g.need){if(had)log(`${F.name} no longer meets the victory goal.`,true);F.hold=0;continue}
    F.hold=had+1;const left=GOAL_HOLD-F.hold;
    if(left>0){log(F.id===0?`You hold ${g.text}. Keep them for ${left} more season${left===1?'':'s'} to win the campaign.`:`${F.name} holds ${g.text} and wins in ${left} season${left===1?'':'s'} unless someone stops it.`,true);continue}
    S.over=F.id===0?{win:true,why:`In ${year()} ${F.name} holds ${g.text}. Europe accepts your rule.`}
      :{win:false,why:`In ${year()} ${F.name} holds ${g.text} and rules Europe.${lordOf(0)===F.id?' You were its protectorate.':''}`};
    return;
  }
}

/* ============ protectorates ============ */
const TITHE=.25;
function lordOf(f){const l=S.fac[f]?.lord;return l!=null&&S.fac[l]?.alive?l:null}
function vassalsOf(f){return S.fac.filter(F=>F.alive&&F.lord===f).map(F=>F.id)}
function sameRealm(a,b){if(a===b||!real(a)||!real(b))return false;const la=lordOf(a),lb=lordOf(b);return la===b||lb===a||(la!=null&&la===lb)}
// A crown that signs away its war while its capital is lost gets a new, smaller capital instead of a countdown.
function settleCapital(f){
  const F=S.fac[f],rc=F.recovery;if(!rc)return;
  const free=i=>T(i).o===f&&T(i).b!=='city',p=free(rc.refuge)?rc.refuge:S.prov.findIndex((t,i)=>free(i));
  const at=p>=0?p:S.prov.findIndex(t=>t.o===f);if(at<0)return;
  S.construction=(S.construction||[]).filter(q=>q.p!==at||q.kind==='road');{const t=T(at);if(BLD[t.b]&&t.b!=='palisade')(t.x=t.x||[]).push({b:t.b,level:t.level||1});t.b='capital';t.level=1}delete T(at).fallenCapital;F.recovery=null;
  log(`${F.name} moves its court to ${placeName(at)}, its new capital.`,true);
}
function makeVassal(v,l){
  if(v===l||!S.fac[v].alive||!S.fac[l].alive||lordOf(l)!=null)return false;
  for(const x of vassalsOf(v)){S.fac[x].lord=null;setRel(x,v,'peace')}
  settleCapital(v);const V=S.fac[v];V.lord=l;V.lordSince=S.turn;V.hold=0;
  setRel(v,l,'alliance');R(v,l).score=Math.max(5,R(v,l).score);rememberRelation(v,l,`${fname(v)} became a protectorate of ${fname(l)}.`);
  for(const F of S.fac){const x=F.id;if(!F.alive||x===v||x===l)continue;
    if(sameRealm(x,l)){if(R(v,x).st!=='peace')setRel(v,x,'peace');continue}
    if(atWar(l,x)&&!atWar(v,x)){setRel(v,x,'war');R(v,x).trade=false}
    else if(!atWar(l,x)&&atWar(v,x))setRel(v,x,'peace');
    else if(allied(v,x))setRel(v,x,'peace')}
  log(`${fname(v)} surrenders and becomes a protectorate of ${fname(l)}. It keeps its land, pays a quarter of its income and follows ${fname(l)} to war.`,true);
  return true;
}
function freeVassal(v){const l=lordOf(v);if(l==null)return false;S.fac[v].lord=null;setRel(v,l,'peace');addRel(v,l,20,'freed');log(`${fname(l)} releases ${fname(v)} from its protection.`,v===0||l===0);return true}

/* ============ diplomacy ============ */
// An opinion is a sum of named reasons (r.op). Standing reasons grow toward what the situation deserves; memories fade.
const opSum=r=>clamp(Object.values(r.op).reduce((n,v)=>n+v,0),-100,100);
function opOf(r){r.op=r.op||{};const s=opSum(r);if(s!==r.score)r.op.past=(r.op.past||0)+Math.round(r.score-s);return r.op}
function addRel(a,b,d,key='past'){if(!real(a)||!real(b)||a===b)return;const r=R(a,b),op=opOf(r);op[key]=clamp((op[key]||0)+Math.round(d),-100,60);r.score=opSum(r)}
const married=(a,b)=>!!R(a,b)?.married;
const weddings=f=>S.fac.filter(F=>F.id!==f&&F.alive&&married(f,F.id)).length;
const claims=(f,o)=>S.prov.filter(t=>t.o===o&&t.was===f).length;
// What crown f thinks of crown o right now, reason by reason.
function views(f,o){
  const r=R(f,o),L=leader(),st=S.fac[f].strat,v={};if(r.st==='war')return{war:-60};
  const set=(k,n)=>{if(n)v[k]=n},near=r.st!=='alliance'&&bordering(f,o),bond=lordOf(f)===o||lordOf(o)===f;
  set('liking',r.aff||0);set('treaty',bond?5:r.st==='alliance'?45:r.st==='peace'?18:0);set('trade',r.trade?st==='economist'?20:15:0);set('marriage',r.married?20:0);
  if(near){set('border',-12);const n=S.armies.filter(a=>a.f===o&&nbrs(a.p).some(j=>T(j).o===f)).length;set('armies',n>2?-10:n>1?-6:0)}
  set('land',-Math.min(20,5*claims(f,o)));if(commonEnemy(f,o))set('foe',25);
  let side=0,friend=0;for(const F of S.fac){const x=F.id;if(!F.alive||x===f||x===o)continue;
    if(atWar(f,x)&&!atWar(o,x))side=Math.min(side,allied(o,x)?-15:R(o,x).trade?-6:0);
    if(atWar(o,x)&&(allied(f,x)||married(f,x)))friend=-12}
  if(!bond){set('side',side);set('friend',friend)}
  if(L!=null&&!sameRealm(f,o)){if(L===o)set('fear',-40);else if(L!==f)set('fear',12);else set('fear',-40)}
  if(o===0)set('word',-Math.round((1-trust())*15));
  if(st==='militarist'){const k=realmPower(o)/(realmPower(f)||1);set('might',k>1.5?6:k<.6?-6:0)}
  return v;
}
function opTargets(a,b){
  if(a===0||b===0)return views(a||b,0);
  const x=views(a,b),y=views(b,a),v={};for(const k of new Set([...Object.keys(x),...Object.keys(y)]))v[k]=Math.round(((x[k]||0)+(y[k]||0))/2);return v;
}
const STANDING=new Set(['war','liking','treaty','trade','marriage','border','armies','land','foe','side','friend','fear','word','might']);
// Seasons a memory needs to lose one point. A broken word is remembered longest.
const FADE={betray:3,betrayer:3,attack:2,ultimatum:2,left:2,helped:2,amends:2,freed:2};
function tickOpinion(a,b){
  const r=R(a,b),op=opOf(r),want=opTargets(a,b);
  for(const k of new Set([...Object.keys(op),...Object.keys(want)])){const v=op[k]||0,to=STANDING.has(k)?want[k]||0:0,gap=to-v;
    if(gap){const step=STANDING.has(k)?2:Math.abs(v)>30&&!FADE[k]?2:S.turn%(FADE[k]||1)===0?1:0;op[k]=v+Math.sign(gap)*Math.min(Math.abs(gap),step)}if(!op[k])delete op[k]}
  r.score=opSum(r);
}
// Older saves know only the number: explain what can be explained, the rest is history.
function seedOpinions(){for(let a=0;a<NN;a++)for(let b=a+1;b<NN;b++){const r=R(a,b);if(r.op||!S.fac[a].alive||!S.fac[b].alive)continue;r.op=opTargets(a,b);opOf(r)}}
const WHYS={war:'You are at war',liking:v=>v>0?'They like you':'They dislike you',treaty:(v,f)=>lordOf(f)===0||lordOf(0)===f?'Your bond':R(0,f).st==='alliance'?'Your alliance':'Your treaty',trade:'Trade between you',marriage:'Royal marriage',border:'You share a border',armies:'Your armies at their border',land:'You hold their old land',foe:'You fight the same enemy',side:'You side with their enemy',friend:'You fight their friend',fear:(v,f)=>v>0?`You both fear ${fname(leader()??f)}`:leader()===f?'You fear their power':'They fear your power',word:'You break your word',might:v=>v>0?'They respect your strength':'They see you as weak',
  gifts:'Your gifts',envoys:'Your envoys',theirs:'Envoys they sent',deals:'Treaties signed',peace:'Peace was made',helped:'You helped them',aid:'They helped you',amends:'You gave land back',freed:'You set them free',paid:'You paid them',betray:(v,f)=>R(0,f).by===f?'They broke a treaty':'You broke a treaty',attack:(v,f)=>R(0,f).by===f?'The war they started':'The war you started',betrayer:'You betrayed others',tribute:'You demanded tribute',refused:'You refused them',left:'You left them in a war',spy:'Your spy was caught',road:'You closed the trade road',cities:'You attacked free cities',insult:'Insults',ultimatum:'Your ultimatum',respect:'You backed down',past:'Older events'};
const whyText=(k,v,f)=>typeof WHYS[k]==='function'?WHYS[k](v,f):WHYS[k]||WHYS.past;
function reasonsOf(f){const r=R(0,f),op=opOf(r),want=opTargets(0,f);
  return Object.entries(op).filter(([,v])=>v).map(([k,v])=>({k,v,text:whyText(k,v,f),to:STANDING.has(k)?want[k]||0:0})).sort((x,y)=>Math.abs(y.v)-Math.abs(x.v))}
const opTrend=f=>{const r=R(0,f),w=opTargets(0,f),op=opOf(r);let n=0;for(const k of new Set([...Object.keys(op),...Object.keys(w)]))n+=(STANDING.has(k)?w[k]||0:0)-(op[k]||0);return n>4?1:n<-4?-1:0};
const tradeTone=(a,b)=>{const s=R(a,b).score;return s>=60?2:s>=30?1:s<=-10?-1:0};

/* ----- marriages, insults and ultimatums ----- */
function makeMarriage(a,b){R(a,b).married=S.turn;addRel(a,b,5,'deals');log(`The courts of ${fname(a)} and ${fname(b)} celebrate a royal marriage.`,a===0||b===0)}
const canMarry=(a,b)=>['peace','alliance'].includes(R(a,b).st)&&!married(a,b)&&weddings(a)<2&&weddings(b)<2;
const INSULT_WAIT=4,THREAT_WAIT=8;
// An insult gives the insulted crown four seasons in which it may strike without breaking its word.
const hasCause=(a,b)=>(R(a,b).cause?.[a]||0)>=S.turn;
function giveCause(a,b){const r=R(a,b);(r.cause=r.cause||{})[a]=S.turn+4}
function provoked(f,o){const r=R(f,o),odds=warOdds(f,o),st=S.fac[f].strat;return lordOf(f)!=null||S.turn<Dz().warFrom?0:clamp((odds-.6)*.5*(st==='militarist'?1.5:st==='diplomat'?.5:1)*(r.score<-20?1.3:1)*(r.st==='alliance'?.2:r.st==='peace'?.5:1),0,.65)}
function insult(f){
  const r=R(0,f);if(r.st==='war'||(r.insulted||-99)+INSULT_WAIT>S.turn)return'wait';
  r.insulted=S.turn;const p=provoked(f,0);addRel(0,f,-20,'insult');giveCause(f,0);for(const F of S.fac)if(F.alive&&F.id&&F.id!==f)addRel(0,F.id,allied(F.id,f)||married(F.id,f)?-6:-2,'insult');
  if(Math.random()<p){declareWar(f,0);return'war'}log(`You insult ${NF(f).ruler.n} before all of Europe.`);return'angry';
}
const bluffs=()=>S.bluff?Math.max(0,S.bluff.n-Math.floor((S.turn-S.bluff.t)/8)):0;
function backDown(f){S.bluff={n:bluffs()+1,t:S.turn};for(const F of S.fac)if(F.alive&&F.id)addRel(0,F.id,F.id===f?-6:-8,'respect');log(`You threatened ${fname(f)} and backed down. Europe takes note.`,true)}
const demandText=d=>d.k==='gold'?`${d.n} gold`:d.k==='land'?placeName(d.p):`peace with ${fname(d.x)}`;
function demandsOn(f){
  const out=[50,100].filter(n=>S.fac[f].gold>=n).map(n=>({k:'gold',n}));
  tradableLand(f,0).sort((a,b)=>(T(b).was===0)-(T(a).was===0)||landWorth(b)-landWorth(a)).slice(0,3).forEach(p=>out.push({k:'land',p}));
  S.fac.forEach(X=>{const x=X.id;if(x&&X.alive&&x!==f&&atWar(f,x)&&!atWar(0,x)&&R(0,x).score>=10)out.push({k:'peace',x})});return out;
}
// Above 0 the crown gives in.
function yields(f,d){const st=S.fac[f].strat;return (warOdds(0,f)-1.3)*55+(st==='militarist'?-15:st==='diplomat'?10:0)+(anyWar(f)?10:0)-(d.k==='gold'?d.n/8:d.k==='land'?landWorth(d.p)/(T(d.p).was===0?14:7):6)-bluffs()*20}
const canThreaten=f=>lordOf(0)==null&&lordOf(f)==null&&!['war','alliance'].includes(R(0,f).st)&&(R(0,f).threat??-99)+THREAT_WAIT<=S.turn;
function ultimatum(f,d){
  if(!canThreaten(f))return'wait';const r=R(0,f);r.threat=S.turn;addRel(0,f,-20,'ultimatum');
  if(yields(f,d)+(Math.random()*24-12)>0){meetDemand(f,0,d);S.fac.forEach(F=>{if(F.id&&F.id!==f&&F.alive)addRel(0,F.id,-3,'ultimatum')});log(`${fname(f)} gives in to your ultimatum: ${demandText(d)}.`,true);return'yes'}
  S.inbox.unshift({type:'defied',from:f,d});return'no';
}
function meetDemand(from,to,d){
  if(d.k==='gold'){const n=Math.min(d.n,Math.floor(S.fac[from].gold));S.fac[from].gold-=n;S.fac[to].gold+=n}
  else if(d.k==='land'){moveLand(d.p,to)}
  else if(atWar(from,d.x))makePeace(from,d.x);
}
const validDemand=(from,to,d)=>d.k==='gold'?S.fac[from].gold>=1:d.k==='land'?tradableLand(from,to).includes(d.p):S.fac[d.x]?.alive&&atWar(from,d.x);
// A rival that is ready for war may first try to get what it wants with a letter.
function threatenPlayer(ai){
  const r=R(0,ai);if((r.threatened??-99)+THREAT_WAIT>S.turn||r.score<=-60||Math.random()<.35||lordOf(0)!=null||S.inbox.some(m=>m.from===ai&&m.type==='ultimatum'))return false;
  const lands=tradableLand(0,ai),old=lands.filter(p=>T(p).was===ai),friend=S.fac.find(F=>F.id&&F.id!==ai&&F.alive&&atWar(0,F.id)&&(allied(ai,F.id)||married(ai,F.id))),gold=Math.min(100,Math.floor(S.fac[0].gold*.4/10)*10);
  const d=old.length?{k:'land',p:old[0]}:friend?{k:'peace',x:friend.id}:gold>=30?{k:'gold',n:gold}:lands.length?{k:'land',p:lands.sort((a,b)=>landWorth(a)-landWorth(b))[0]}:null;
  if(!d)return false;r.threatened=S.turn;S.inbox.push({type:'ultimatum',from:ai,d});return true;
}
// Once a season the courts act on what they think: help, warn, ask, close roads or insult.
function courtsTurn(){
  const calm=S.fac[0].alive;
  for(let a=0;a<NN;a++)for(let b=a+1;b<NN;b++){const r=R(a,b);if(!S.fac[a].alive||!S.fac[b].alive){delete r.married;continue}
    if(r.trade&&r.score<=-35&&Math.random()<.4){r.trade=false;log(`${fname(b)} closes its trade road to ${fname(a)}.`,a===0)}}
  if(!calm)return;let asked=(S.asked??-9)>S.turn-2;
  for(const F of S.fac.slice(1)){const f=F.id,r=R(0,f);if(!F.alive||r.st==='war')continue;
    const last=k=>S.turn-((r.did||(r.did={}))[k]??-99),done=k=>{r.did[k]=S.turn};
    if(r.score>=30&&last('warn')>=6){const x=S.fac.find(X=>X.id&&X.id!==f&&X.alive&&!atWar(0,X.id)&&!allied(0,X.id)&&lordOf(X.id)==null&&!anyWar(X.id)&&bordering(0,X.id)&&S.turn>=Dz().warFrom&&warOdds(X.id,0)>warNeed(X.id,0)*.92);
      if(x&&!((S.warned||(S.warned={}))[x.id]>S.turn-6)){done('warn');S.warned[x.id]=S.turn;log(`${F.name} warns you: ${x.name} is getting ready for war against you.`,true)}}
    if(r.score>=60&&anyWar(0)&&F.gold>140&&last('aid')>=8&&Math.random()<.5){done('aid');F.gold-=30;S.fac[0].gold+=30;log(`Your friend ${F.name} sends you 30 gold for the war.`,true)}
    if(asked||lordOf(0)!=null||lordOf(f)!=null||S.inbox.some(m=>m.from===f))continue;
    if(last('ask')>=8&&Math.random()<.22){
      const back=r.score>-60&&r.score<30?tradableLand(0,f).filter(p=>T(p).was===f)[0]:null,x=S.fac.find(X=>X.id&&X.alive&&atWar(f,X.id)&&!atWar(0,X.id)&&(R(0,X.id).trade||allied(0,X.id)));
      const m=back!=null?{type:'askland',p:back}:x&&r.score>=0?{type:'askcut',x:x.id}:r.score>=20&&anyWar(f)&&F.gold<120?{type:'askaid',amount:25}:null;
      if(m){done('ask');S.asked=S.turn;asked=true;S.inbox.push({...m,from:f});continue}}
    if(r.score<=-25&&last('insult')>=10&&Math.random()<.1){done('insult');S.asked=S.turn;asked=true;giveCause(0,f);S.inbox.push({type:'insult',from:f})}}
}
function setRel(a,b,st){const r=R(a,b);r.st=st;r.since=S.turn;S.inbox=S.inbox.filter(validEnvoy)}
const TREATIES=['peace','alliance','truce'];
// War after a broken treaty opens one season later, so nobody can be struck by a guest army.
const openWar=(a,b)=>atWar(a,b)&&(R(a,b).open||0)<=S.turn;
function sendHome(a,b){
  for(const [f,host] of[[a,b],[b,a]])for(const m of S.armies.filter(m=>m.f===f&&T(m.p).o===host)){
    const home=S.prov.map((t,i)=>i).filter(i=>T(i).o===f&&!armyAt(i)).sort((x,y)=>hop(x,m.p)-hop(y,m.p))[0];
    if(home==null)continue;m.p=home;m.mv=0;if(f===0)log(`${m.name} leaves ${fname(host)} and returns to ${placeName(home)}.`,true)}
}
function declareWar(a,b,opt={}){
  if(atWar(a,b)||!S.fac[a].alive||!S.fac[b].alive)return false;
  const lord=lordOf(a),rebel=lord===b;
  if(lord!=null&&!rebel&&!opt.joined)return false;
  const r=R(a,b),wed=r.married,bound=TREATIES.includes(r.st)||r.trade||!!wed,betray=bound&&!opt.joined&&!rebel&&(!hasCause(a,b)||!!wed);if(r.cause)delete r.cause;
  if(rebel)S.fac[a].lord=null;if(lordOf(b)===a)S.fac[b].lord=null;
  sendHome(a,b);setRel(a,b,'war');r.trade=false;r.by=a;r.open=bound&&!opt.joined?S.turn+1:S.turn;
  delete r.married;addRel(a,b,betray?wed?-80:-50:opt.joined?-15:-25,betray?'betray':'attack');
  rememberRelation(a,b,rebel?`${fname(a)} rebelled against ${fname(b)}.`:betray?`${fname(a)} broke a treaty with ${fname(b)}.`:opt.joined?`${fname(a)} joined the war against ${fname(b)}.`:`${fname(a)} declared war on ${fname(b)}.`);
  if(betray&&a===0){M.grievances=M.grievances||[];M.grievances.unshift(`As ${fname(0)}, you broke a treaty with ${fname(b)} in ${year()}.`);M.grievances=M.grievances.slice(0,5);store(MKEY,M)}
  if(betray){S.fac.forEach(F=>{if(F.alive&&F.id!==a&&F.id!==b)addRel(a,F.id,wed?-20:-10,'betrayer')});if(a===0)S.pBetray+=wed?2:1}
  if(a===0&&!opt.joined&&S.firstWar==null)S.firstWar=S.turn;
  log(rebel?`${fname(a)} throws off the protection of ${fname(b)}. It is war!`:betray?`${fname(a)} tears up its treaties and declares war on ${fname(b)}! The fighting starts next season.`:opt.joined?`${fname(a)} joins the war against ${fname(b)}.`:`${fname(a)} declares war on ${fname(b)}.`,a===0||b===0);
  S.fac.forEach(F=>{const c=F.id;if(!F.alive||c===a||c===b)return;
    if(sameRealm(c,b)&&!sameRealm(c,a)){declareWar(c,a,{joined:true});return}
    if(lordOf(c)===a){declareWar(c,b,{joined:true});return}
    if(!allied(c,b)||allied(c,a)||lordOf(c)!=null)return;
    if(c===0){if(!atWar(0,a))S.inbox.push({type:'join',from:b,target:a})}
    else if(R(c,b).score>25){log(`${fname(c)} honours its alliance with ${fname(b)}.`,a===0);declareWar(c,a,{joined:true})}
    else{addRel(c,b,-20,'refused');setRel(c,b,'peace');log(`${fname(c)} abandons its alliance with ${fname(b)}.`,b===0)}});
  return true;
}
// Peace between two crowns covers their protectorates.
function acrossRealms(a,b,fn){for(const x of realmOf(a))for(const y of realmOf(b))if((x!==a||y!==b)&&x!==y&&atWar(x,y))fn(x,y)}
function endLostCapital(a,b){for(const [f,o] of[[a,b],[b,a]]){const rc=S.fac[f].recovery;if(rc&&realmOf(o).includes(T(rc.p).o))settleCapital(f)}}
// A crown you brought into a war resents it when you leave the war without it.
function leftBehind(a,b){if(a!==0&&b!==0)return;const x=a||b;for(const F of S.fac)if(F.alive&&F.id&&R(0,F.id).pulled===x){delete R(0,F.id).pulled;if(atWar(F.id,x)&&!sameRealm(F.id,0))addRel(0,F.id,-15,'left')}}
function makePeace(a,b){if(atWar(a,b))leftBehind(a,b);acrossRealms(a,b,(x,y)=>{setRel(x,y,'peace');endLostCapital(x,y)});setRel(a,b,'peace');addRel(a,b,8,'peace');rememberRelation(a,b,'A peace treaty was signed.');log(`${fname(a)} and ${fname(b)} sign a treaty of peace.`,a===0||b===0);endLostCapital(a,b)}
function makeTruce(a,b,len=TRUCE_LEN){const stop=(x,y)=>{setRel(x,y,'truce');R(x,y).until=S.turn+len};acrossRealms(a,b,stop);stop(a,b);leftBehind(a,b);addRel(a,b,4,'peace');log(`${fname(a)} and ${fname(b)} agree a cease-fire for ${len} seasons.`,a===0||b===0)}
function makeAlliance(a,b){setRel(a,b,'alliance');addRel(a,b,10,'deals');log(`${fname(a)} and ${fname(b)} form an alliance.`,a===0||b===0)}
function makeTrade(a,b){const r=R(a,b);r.trade=true;r.tradeSince=S.turn;addRel(a,b,6,'deals');rememberRelation(a,b,'A trade road was opened.');log(`${fname(a)} and ${fname(b)} sign a trade pact. Caravans open a road between their capitals.`,a===0||b===0)}
function commonEnemy(a,b){return S.fac.some(F=>F.alive&&F.id!==a&&F.id!==b&&atWar(a,F.id)&&atWar(b,F.id))}
function realmPower(f){return facPower(f)+vassalsOf(f).reduce((n,v)=>n+facPower(v)*.6,0)}
// The crown everyone should fear: it holds much of the map and outguns the next realm.
let leaderCache=null,leaderKey='';
function leader(){
  const key=S.seed+'|'+S.turn+'|'+S.fac.map(F=>F.alive?owned(F.id)+':'+(F.lord??''):'x').join(',');if(key===leaderKey)return leaderCache;
  const top=S.fac.filter(F=>F.alive&&lordOf(F.id)==null).map(F=>({f:F.id,land:realmLand(F.id)/landTotal(),p:realmPower(F.id)})).sort((a,b)=>b.p-a.p);
  leaderKey=key;return leaderCache=top.length>1&&top[0].land>=(Dz().fear||.3)&&top[0].p>top[1].p*1.2?top[0].f:null;
}
function lostShare(f){const F=S.fac[f],peak=Math.max(F.peak||0,owned(f));return peak?1-owned(f)/peak:0}
// How a crown feels about a proposal: above 0 it signs. The same number prices a deal.
function stance(ai,from,type){
  const A=S.fac[ai],r=R(ai,from),pa=facPower(ai)||1,pf=facPower(from)||1,tr=from===0?trust():1,g=A.genome||{agg:1,trade:1},st=A.strat;
  const lord=lordOf(ai),fronts=S.fac.filter(F=>F.alive&&atWar(ai,F.id)).length,L=leader(),shared=L!=null&&L!==ai&&L!==from&&!sameRealm(L,ai)&&!sameRealm(L,from);
  let v=r.score;
  if(['peace','truce'].includes(type)&&lord!=null&&lord!==from&&atWar(lord,from))return -99;
  if(type==='peace')return v+Dz().peace+(pf/pa-1)*40+(S.turn-r.since)*2+(st==='militarist'?-15:0)+(st==='diplomat'?15:0)-(1-tr)*25-(g.agg-1)*20+(fronts>1?12:0)+(shared?15:0)+(A.recovery?20:0)-5;
  if(type==='truce'||type==='truce8')return v+Dz().peace+(pf/pa-1)*40+(S.turn-r.since)*2+15-(g.agg-1)*15-(1-tr)*15+(fronts>1?18:0)+(shared?15:0)+(A.recovery?20:0)-(type==='truce8'?10:0);
  if(type==='pact')return v+10+(st==='diplomat'?20:0)-(st==='militarist'?15:0)+(pf/pa>1.3?15:0)-(1-tr)*40+(shared?10:0)-12-(from!==0&&!shared&&S.fac[ai].ai&&preyOf(ai)===from?25:0);
  if(type==='alliance')return lord!=null||lordOf(from)!=null?-99:v+(commonEnemy(ai,from)?30:0)+(shared?20:0)+(st==='diplomat'?15:0)-(1-tr)*50-40;
  if(type==='tradepact')return atWar(ai,from)?-99:v+12+(st==='economist'?20:0)+(st==='militarist'?-10:0)+(g.trade-1)*25-(1-tr)*30-8;
  if(type==='marriage')return canMarry(ai,from)?v-25+(st==='diplomat'?15:0)-(1-tr)*30:-99;
  // ai joins the war of from against x
  if(type.startsWith('war:')){const x=+type.slice(4);if(!real(x)||!S.fac[x].alive||atWar(ai,x)||allied(ai,x)||married(ai,x)||sameRealm(ai,x)||lord!=null||S.turn<Dz().warFrom)return -99;
    return v-45-R(ai,x).score*.5+(allied(ai,from)?10:0)+clamp((warOdds(ai,x)-1)*25,-25,25)+(bordering(ai,x)?0:-15)-(fronts?40:0)+(st==='militarist'?10:st==='diplomat'?-10:0)-(1-tr)*30}
  // ai becomes the protectorate of from
  if(type==='vassal')return lord!=null||lordOf(from)!=null||!atWar(ai,from)?-99:(Math.min(4,realmPower(from)/pa)-2)*35+(A.recovery?45:0)+lostShare(ai)*60-(st==='militarist'?12:0)+(st==='diplomat'?8:0)-(1-tr)*20;
  // ai takes from under its protection
  if(type==='submit')return lord!=null||lordOf(from)!=null||!atWar(ai,from)?-99:(pa/pf-.8)*30+5;
  return -99;
}
function willing(ai,from,type){return stance(ai,from,type)>0}
function propose(ai,o,type,extra){
  if(o===0){
    const r=R(0,ai),asked=r.offers||(r.offers={}),wait=type==='peace'||type==='truce'?3:type==='vassal'||type==='submit'?4:8;
    if(asked[type]!=null&&S.turn-asked[type]<wait||S.inbox.some(m=>m.from===ai&&m.type===type))return;
    asked[type]=S.turn;S.inbox.push({type,from:ai,...extra});return;
  }
  if(['tribute','deal'].includes(type))return;
  let gold=extra?.gold||0;const mood=stance(o,ai,type);
  if(mood<=0&&['peace','truce'].includes(type)){const price=Math.ceil(-mood*3);if(price>S.fac[ai].gold*.4)return;gold=Math.max(gold,price)}
  if(mood>0||gold){
    if(gold){S.fac[ai].gold-=gold;S.fac[o].gold+=gold;log(`${fname(ai)} pays ${fname(o)} ${gold} gold for ${type==='peace'?'peace':'a cease-fire'}.`)}
    if(type==='alliance')makeAlliance(ai,o);else if(type==='marriage')makeMarriage(ai,o);else if(type==='tradepact')makeTrade(ai,o);else if(type==='truce')makeTruce(ai,o);else if(type==='vassal')makeVassal(ai,o);else makePeace(ai,o);
  }
}
function relationDrift(){
  for(let a=0;a<NN;a++)for(let b=a+1;b<NN;b++){
    if(!S.fac[a].alive||!S.fac[b].alive)continue;const r=R(a,b);
    if(r.st==='truce'&&S.turn>=r.until){
      if(a!==0&&willing(a,b,'peace')&&willing(b,a,'peace'))makePeace(a,b);
      else{setRel(a,b,'war');r.open=S.turn;log(`The cease-fire between ${fname(a)} and ${fname(b)} expires. The war resumes.`,a===0||b===0)}}
    tickOpinion(a,b);
    // Only a treaty that is kept for two years earns trust.
    if(a===0){const since=Math.min(['peace','alliance'].includes(r.st)?r.since:1e9,r.trade?r.tradeSince??r.since:1e9);
      if(S.turn-Math.max(since,r.kept??-99)>=8){r.kept=S.turn;S.pTreat++}}
  }
  S.fac.forEach(F=>{F.peak=Math.max((F.peak||0)*.98,owned(F.id))});
}
let borderCache=null,borderKey='';
function bordering(a,b){
  const key=S.seed+'|'+S.prov.map(t=>t.o??'').join(',');
  if(key!==borderKey){borderKey=key;borderCache=new Set();S.prov.forEach((t,i)=>{if(t.o!=null)for(const j of nbrs(i)){const o=T(j).o;if(o!=null&&o!==t.o)borderCache.add(rk(t.o,o))}})}
  return borderCache.has(rk(a,b));
}

/* ============ deals: gold, land and treaties on one table ============ */
const DEALN={truce:'4-season cease-fire',truce8:'8-season cease-fire',peace:'Peace treaty',pact:'Non-aggression pact',tradepact:'Trade pact',alliance:'Alliance',vassal:'They become your protectorate',submit:'You become their protectorate',marriage:'Royal marriage'};
const dealName=t=>t.startsWith('war:')?`War on ${fname(+t.slice(4))}`:DEALN[t];
const foesToShare=f=>lordOf(0)!=null||lordOf(f)!=null?[]:S.fac.filter(X=>X.id&&X.id!==f&&X.alive&&lordOf(X.id)==null&&atWar(0,X.id)&&!atWar(f,X.id)&&!allied(f,X.id)).map(X=>'war:'+X.id);
function dealTreaties(f){
  const r=R(0,f);if(r.st==='war')return lordOf(0)!=null?[]:['truce','truce8','peace',...(lordOf(f)==null?['vassal','submit']:[])];
  if(r.st==='truce')return['peace'];
  return[...(r.st==='neutral'?['pact']:[]),...(r.st==='peace'&&lordOf(0)==null&&lordOf(f)==null?['alliance']:[]),...(!r.trade?['tradepact']:[]),...(canMarry(0,f)?['marriage']:[]),...foesToShare(f)];
}
function landWorth(p){const t=T(p);return 20+10*(TER[t.t].gold*G.size[p]+(t.r?1:0)+buildingGold(t,G.size[p])+(t.b==='village'?3:t.b==='town'?7:0))}
// Ordinary border land can change hands; capitals, former capitals, forts under siege and free cities cannot.
function tradableLand(from,to){return S.prov.map((t,i)=>i).filter(i=>{const t=T(i);return t.o===from&&!['capital','city'].includes(t.b)&&t.fallenCapital==null&&S.fac[from].recovery?.refuge!==i&&!(armyAt(i)&&armyAt(i).f!==from)&&nbrs(i).some(j=>T(j).o===to)})}
const freshDeal=()=>({treaty:'',giveGold:0,askGold:0,giveLand:null,askLand:null});
// Verdict of crown f on a deal the player puts on the table. need: gold still missing.
function judgeDeal(f,d){
  const F=S.fac[f],r=R(0,f),none=!d.treaty&&!d.giveGold&&!d.askGold&&d.giveLand==null&&d.askLand==null,no=why=>({ok:false,why});
  if(!F?.alive)return no('This crown has fallen.');
  if(none)return no('Put something on the table.');
  if(d.treaty&&!dealTreaties(f).includes(d.treaty))return no('That treaty is not possible now.');
  if(r.st==='war'&&!d.treaty)return no('At war they only talk about ending the war.');
  if(d.giveGold>S.fac[0].gold)return no('You do not have that much gold.');
  if(d.askGold>F.gold)return no(`Their treasury holds only ${Math.floor(F.gold)} gold.`);
  if(d.giveLand!=null&&!tradableLand(0,f).includes(d.giveLand)||d.askLand!=null&&!tradableLand(f,0).includes(d.askLand))return no('That province cannot change hands.');
  if(r.dealt===S.turn)return no('You already signed a deal with them this season.');
  if(!d.treaty&&r.score<-30)return no('They distrust you too much to trade. Improve relations first.');
  let v=d.giveGold-d.askGold+(d.giveLand!=null?landWorth(d.giveLand)*.7:0)-(d.askLand!=null?landWorth(d.askLand)*clamp(1.6-r.score/200,1.3,2):0);
  if(d.treaty){const m=stance(f,0,d.treaty);
    if(m<-45)return no(d.treaty==='vassal'?'They will not bow to you. Beat them in the field first.':'They refuse, whatever you offer.');
    // A beaten crown pays for peace; other treaties are never worth much gold to it.
    v+=m<=0?m*3-1:['peace','truce','truce8'].includes(d.treaty)?Math.min(peaceGoldLimit(f),m*2):d.treaty==='submit'?Math.min(20,m):d.treaty==='marriage'||d.treaty.startsWith('war:')?0:Math.min(8,m*.3)}
  if(v>=0)return{ok:true,v,why:v>25?'They like this deal very much.':'They will sign.'};
  const need=Math.ceil(-v/5)*5;return{ok:false,need,why:`They want ${need} more gold in value.`};
}
function moveLand(p,to){const from=T(p).o,a=armyAt(p);loseRecruitment(p,from);loseConstruction(p,from);T(p).o=to;delete T(p).was;
  if(a&&a.f===from){const home=S.prov.map((t,i)=>i).filter(i=>T(i).o===from&&!armyAt(i)).sort((x,y)=>hop(x,p)-hop(y,p))[0];if(home!=null)a.p=home;else removeArmy(a)}
  log(`${placeName(p)} passes from ${fname(from)} to ${fname(to)} by treaty.`,from===0||to===0)}
function signDeal(f,d){
  const P=S.fac[0],F=S.fac[f];
  if(d.giveGold||d.askGold){P.gold+=d.askGold-d.giveGold;F.gold+=d.giveGold-d.askGold}
  if(d.giveLand!=null)moveLand(d.giveLand,f);if(d.askLand!=null)moveLand(d.askLand,0);
  const t=d.treaty;if(t==='truce')makeTruce(0,f);else if(t==='truce8')makeTruce(0,f,8);else if(t==='peace'||t==='pact')makePeace(0,f);else if(t==='tradepact')makeTrade(0,f);else if(t==='alliance')makeAlliance(0,f);else if(t==='vassal')makeVassal(f,0);else if(t==='submit')makeVassal(0,f);else if(t==='marriage')makeMarriage(0,f);else if(t?.startsWith('war:')){const x=+t.slice(4);if(declareWar(f,x,{joined:true}))R(0,f).pulled=x}
  R(0,f).dealt=S.turn;const parts=dealParts(d);log(`Deal with ${fname(f)}: you give ${parts.give}; you get ${parts.get}.`);
}
function dealParts(d){const list=a=>a.filter(Boolean).join(' and ')||'nothing';
  return{give:list([d.giveGold&&`${d.giveGold} gold`,d.giveLand!=null&&placeName(d.giveLand)]),get:list([d.askGold&&`${d.askGold} gold`,d.askLand!=null&&placeName(d.askLand),d.treaty&&(d.treaty.startsWith('war:')?'their '+dealName(d.treaty).replace('War','war'):dealName(d.treaty).toLowerCase())])}}
function validDeal(m){const d=m.deal,f=m.from;if(!d||R(0,f).st==='war'&&!d.treaty)return false;
  return(!d.treaty||dealTreaties(f).includes(d.treaty))&&S.fac[f].gold>=d.askGold&&(d.giveLand==null||tradableLand(0,f).includes(d.giveLand))&&(d.askLand==null||tradableLand(f,0).includes(d.askLand))}
function dealHtml(){
  const {f,d}=UI.deal,F=S.fac[f],v=judgeDeal(f,d),btn=(k,val,label)=>`<button class="btn sm ${d[k]===val?'brass':''}" data-act="dealset" data-k="${k}" data-v="${val??''}">${label}</button>`;
  const land=(k,list,empty)=>list.length?`<select data-dealland="${k}" class="pick"><option value="">No land</option>${list.sort((a,b)=>landWorth(b)-landWorth(a)).map(p=>`<option value="${p}" ${d[k]===p?'selected':''}>${esc(placeName(p))} · ${T(p).b==='village'?'village':T(p).b==='town'?'town':T(p).b?BLD[T(p).b].n.toLowerCase():TER[T(p).t].n.toLowerCase()} · worth ${Math.round(landWorth(p))}</option>`).join('')}</select>`:`<p>${empty}</p>`;
  return `<h2>Talks with ${esc(F.name)}</h2><p>${relWord(R(0,f).score)} (${R(0,f).score}) · you have ${S.fac[0].gold} gold · they have about ${Math.round(F.gold/25)*25}</p>
  <div class="lbl">Treaty</div><div class="row">${btn('treaty','','None')}${dealTreaties(f).map(t=>btn('treaty',t,dealName(t))).join('')}</div>
  <div class="lbl">You give</div><div class="row">${[...new Set([0,25,50,100,200,d.giveGold])].sort((a,b)=>a-b).map(n=>btn('giveGold',n,n?n+' gold':'No gold')).join('')}</div>${land('giveLand',tradableLand(0,f),'You have no land beside theirs to offer.')}
  <div class="lbl">You ask for</div><div class="row">${[...new Set([0,25,50,100,200,d.askGold])].sort((a,b)=>a-b).map(n=>btn('askGold',n,n?n+' gold':'No gold')).join('')}</div>${land('askLand',tradableLand(f,0),'They have no land beside yours to ask for.')}
  <div class="dealfoot"><div class="verdict ${v.ok?'good':'bad'}" role="status"><b>${esc(v.why)}</b>${v.need&&v.need+d.giveGold<=S.fac[0].gold?`<button class="btn sm" data-act="dealadd" data-n="${v.need}">Add ${v.need} gold</button>`:''}</div><button class="btn brass" data-act="dealsign" ${v.ok?'':'disabled'}>Sign the deal</button></div><button class="btn" data-act="close">Leave the talks</button>`;
}

