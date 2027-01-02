/* ============ victory goals ============ */
const GOALS={
  land:{n:'Half the land',d:'Hold half of all provinces for 4 seasons. Land of your protectorates counts.'},
  capitals:{n:'Three capitals',d:'Hold three crowns’ capitals for 4 seasons. Yours counts, and so do captured ones and those of your protectorates.'},
  total:{n:'Total annihilation',d:'Destroy every other crown. Protectorates must fall too. If only allies and royal marriages are left, you may end in peace.'},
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
  if(goalKey()==='total'||S.over||S.crowned)return;
  for(const F of S.fac){
    if(!F.alive||lordOf(F.id)!=null){F.hold=0;continue}
    const g=goalProgress(F.id),had=F.hold||0;
    if(g.n<g.need){if(had)log(`${F.name} no longer meets the victory goal.`,true);F.hold=0;continue}
    F.hold=had+1;const left=GOAL_HOLD-F.hold;
    if(left>0){log(F.id===0?`You hold ${g.text}. Keep them for ${left} more season${left===1?'':'s'} to win the campaign.`:`${F.name} holds ${g.text} and wins in ${left} season${left===1?'':'s'} unless someone stops it.`,true);continue}
    S.over=F.id===0?{win:true,kind:goalKey(),t:S.turn,why:`In ${year()} ${F.name} holds ${g.text}. Europe accepts your rule.`}
      :{win:false,kind:'rival',by:F.id,t:S.turn,why:`In ${year()} ${F.name} holds ${g.text} and rules Europe.${lordOf(0)===F.id?' You were its protectorate.':''}`};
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
  if(blocking(f,o)||blocking(o,f))set('block',-10);if(backs().some(q=>q.f===o&&atWar(f,q.a)&&q.x===f))set('back',-15);else if(backs().some(q=>q.f===o&&q.a===f))set('back',15);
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
const STANDING=new Set(['war','liking','treaty','trade','marriage','border','armies','land','foe','side','friend','fear','word','might','block','back']);
// Seasons a memory needs to lose one point. A broken word is remembered longest.
const FADE={sparked:2,betray:3,betrayer:3,attack:2,ultimatum:2,left:2,helped:2,amends:2,freed:2,promise:3};
function tickOpinion(a,b){
  const r=R(a,b),op=opOf(r),want=opTargets(a,b);
  for(const k of new Set([...Object.keys(op),...Object.keys(want)])){const v=op[k]||0,to=STANDING.has(k)?want[k]||0:0,gap=to-v;
    if(gap){const step=STANDING.has(k)?2:Math.abs(v)>30&&!FADE[k]?2:S.turn%(FADE[k]||1)===0?1:0;op[k]=v+Math.sign(gap)*Math.min(Math.abs(gap),step)}if(!op[k])delete op[k]}
  r.score=opSum(r);
}
// Older saves know only the number: explain what can be explained, the rest is history.
function seedOpinions(){for(let a=0;a<NN;a++)for(let b=a+1;b<NN;b++){const r=R(a,b);if(r.op||!S.fac[a].alive||!S.fac[b].alive)continue;r.op=opTargets(a,b);opOf(r)}}
const WHYS={war:'You are at war',liking:v=>v>0?'They like you':'They dislike you',treaty:(v,f)=>lordOf(f)===0||lordOf(0)===f?'Your bond':R(0,f).st==='alliance'?'Your alliance':'Your treaty',trade:'Trade between you',marriage:'Royal marriage',border:'You share a border',armies:'Your armies at their border',land:'You hold their old land',foe:'You fight the same enemy',side:'You side with their enemy',friend:'You fight their friend',fear:(v,f)=>v>0?`You both fear ${fname(leader()??f)}`:leader()===f?'You fear their power':'They fear your power',word:'You break your word',might:v=>v>0?'They respect your strength':'They see you as weak',
  gifts:'Your gifts',envoys:'Your envoys',theirs:'Envoys they sent',deals:'Treaties signed',peace:'Peace was made',helped:'You helped them',aid:'They helped you',amends:'You gave land back',freed:'You set them free',paid:'You paid them',betray:(v,f)=>R(0,f).by===f?'They broke a treaty':'You broke a treaty',attack:(v,f)=>R(0,f).by===f?'The war they started':'The war you started',betrayer:'You betrayed others',tribute:'You demanded tribute',refused:'You refused them',left:'You left them in a war',spy:'Your spy was caught',road:'You closed the trade road',cities:'You attacked free cities',insult:'Insults',sparked:'An uprising you paid for',ultimatum:'Your ultimatum',respect:'You backed down',unjust:(v,f)=>R(0,f).by===f?'They started a war without a reason':'Your war without a reason',promise:(v,f)=>v<0?'A broken promise':'A promise kept',kept:'You did what they asked',block:'A trade blockade between you',back:(v,f)=>v>0?'You help them in their war':'You help their enemy',barter:'A good bargain',past:'Older events'};
const whyText=(k,v,f)=>typeof WHYS[k]==='function'?WHYS[k](v,f):WHYS[k]||WHYS.past;
function reasonsOf(f){const r=R(0,f),op=opOf(r),want=opTargets(0,f);
  return Object.entries(op).filter(([,v])=>v).map(([k,v])=>({k,v,text:whyText(k,v,f),to:STANDING.has(k)?want[k]||0:0})).sort((x,y)=>Math.abs(y.v)-Math.abs(x.v))}
const opTrend=f=>{const r=R(0,f),w=opTargets(0,f),op=opOf(r);let n=0;for(const k of new Set([...Object.keys(op),...Object.keys(w)]))n+=(STANDING.has(k)?w[k]||0:0)-(op[k]||0);return n>4?1:n<-4?-1:0};
const tradeTone=(a,b)=>{const s=R(a,b).score;return s>=60?2:s>=30?1:s<=-10?-1:0};

/* ----- marriages, insults and ultimatums ----- */
function makeMarriage(a,b){if(a===0||b===0)buzz('joy',a||b,{wed:true});R(a,b).married=S.turn;tieFrom(a,b,'marriage');feel(a,'wed',6,fname(b));feel(b,'wed',6,fname(a));addRel(a,b,5,'deals');log(`The courts of ${fname(a)} and ${fname(b)} celebrate a royal marriage.`,a===0||b===0)}
const canMarry=(a,b)=>['peace','alliance'].includes(R(a,b).st)&&!married(a,b)&&weddings(a)<2&&weddings(b)<2;
const INSULT_WAIT=4,THREAT_WAIT=8;
// A reason for war that Europe understands. Some are remembered for some seasons (r.cause), others last as long as the harm does.
const CAUSE={insult:'They insulted you',sparked:'They paid rebels in your lands',promise:'They broke a promise',city:'They took a city that trusted you',refusal:'They refused your warning',back:'They help your enemy',block:'They take part in a blockade against you',land:'They hold land that was yours',fear:'They grow too strong for everyone'};
function giveCause(a,b,key='insult',len=4){if(!real(a)||!real(b)||a===b)return;const r=R(a,b),c=r.cause=r.cause||{},o=c[a]&&typeof c[a]==='object'?c[a]:c[a]?{insult:c[a]}:{};o[key]=Math.max(o[key]||0,S.turn+len);c[a]=o}
function causesOf(a,b){
  if(!real(a)||!real(b)||a===b)return[];const c=R(a,b).cause?.[a],o=typeof c==='number'?{insult:c}:c||{},L=Object.keys(o).filter(k=>CAUSE[k]&&o[k]>=S.turn);
  for(const h of harms(a,b))if((h.w==='back'||h.w==='block')&&!L.includes(h.w))L.push(h.w);
  if(claims(a,b))L.push('land');if(leader()===b&&!sameRealm(a,b))L.push('fear');return L}
// Only what the other crown did sets you free from your word. Old claims and fear do not.
const hasCause=(a,b)=>causesOf(a,b).some(k=>k!=='land'&&k!=='fear');
function provoked(f,o){const r=R(f,o),odds=warOdds(f,o),st=S.fac[f].strat;return lordOf(f)!=null||S.turn<Dz().warFrom?0:clamp((odds-.6)*.5*(st==='militarist'?1.5:st==='diplomat'?.5:1)*(r.score<-20?1.3:1)*(r.st==='alliance'?.2:r.st==='peace'?.5:1),0,.65)}
function insult(f){
  const r=R(0,f);if(r.st==='war'||(r.insulted||-99)+INSULT_WAIT>S.turn)return'wait';
  r.insulted=S.turn;const p=provoked(f,0);addRel(0,f,-20,'insult');giveCause(f,0);for(const F of S.fac)if(F.alive&&F.id&&F.id!==f)addRel(0,F.id,allied(F.id,f)||married(F.id,f)?-6:-2,'insult');
  if(Math.random()<p){declareWar(f,0);return'war'}log(`You insult ${NF(f).ruler.n} before all of Europe.`);return'angry';
}
const bluffs=()=>S.bluff?Math.max(0,S.bluff.n-Math.floor((S.turn-S.bluff.t)/8)):0;
function backDown(f){S.bluff={n:bluffs()+1,t:S.turn};for(const F of S.fac)if(F.alive&&F.id)addRel(0,F.id,F.id===f?-6:-8,'respect');log(`You threatened ${fname(f)} and backed down. Europe takes note.`,true)}
const demandText=d=>d.k==='stop'?stopText(d):d.k==='gold'?`${d.n} gold`:d.k==='land'?placeName(d.p):`peace with ${fname(d.x)}`;
function demandsOn(f){
  const out=[...harms(0,f).map(h=>({k:'stop',...h})),...(S.fac[f].gold>=10?[{k:'gold',n:Math.min(Math.floor(S.fac[f].gold),Math.max(10,Math.round(S.fac[f].gold*.3/5)*5))}]:[])];
  tradableLand(f,0).sort((a,b)=>(T(b).was===0)-(T(a).was===0)||landWorth(b)-landWorth(a)).slice(0,3).forEach(p=>out.push({k:'land',p}));
  S.fac.forEach(X=>{const x=X.id;if(x&&X.alive&&x!==f&&atWar(f,x)&&!atWar(0,x)&&R(0,x).score>=10)out.push({k:'peace',x})});return out;
}
// Above 0 the crown gives in.
function yields(f,d){const st=S.fac[f].strat;return (warOdds(0,f)-1.3)*55+(st==='militarist'?-15:st==='diplomat'?10:0)+(anyWar(f)?10:0)-(d.k==='stop'?-12:d.k==='gold'?d.n/8:d.k==='land'?landWorth(d.p)/(T(d.p).was===0?14:7):6)-bluffs()*20}
const canThreaten=f=>lordOf(0)==null&&lordOf(f)==null&&!['war','alliance'].includes(R(0,f).st)&&(R(0,f).threat??-99)+THREAT_WAIT<=S.turn;
function ultimatum(f,d){
  if(!canThreaten(f))return'wait';const r=R(0,f);r.threat=S.turn;addRel(0,f,d.k==='stop'?-10:-20,'ultimatum');
  if(yields(f,d)+(Math.random()*24-12)>0){meetDemand(f,0,d);if(d.k!=='stop')S.fac.forEach(F=>{if(F.id&&F.id!==f&&F.alive)addRel(0,F.id,-3,'ultimatum')});log(`${fname(f)} gives in to your ultimatum: ${demandText(d)}.`,true);return'yes'}
  if(d.k==='stop')giveCause(0,f,'refusal',8);S.inbox.unshift({type:'defied',from:f,d});return'no';
}
function meetDemand(from,to,d){
  if(d.k==='stop')makePromise(from,to,d);
  else if(d.k==='gold'){const n=Math.min(d.n,Math.floor(S.fac[from].gold));S.fac[from].gold-=n;S.fac[to].gold+=n}
  else if(d.k==='land'){moveLand(d.p,to)}
  else if(atWar(from,d.x))makePeace(from,d.x);
}
const validDemand=(from,to,d)=>d.k==='stop'?harms(to,from).some(h=>sameHarm(h,d)):d.k==='gold'?S.fac[from].gold>=1:d.k==='land'?tradableLand(from,to).includes(d.p):S.fac[d.x]?.alive&&atWar(from,d.x);
// A rival that is ready for war may first try to get what it wants with a letter.
function threatenPlayer(ai){
  const r=R(0,ai);if((r.threatened??-99)+THREAT_WAIT>S.turn||r.score<=-60||Math.random()<.35||lordOf(0)!=null||S.inbox.some(m=>m.from===ai&&m.type==='ultimatum'))return false;
  const lands=tradableLand(0,ai),old=lands.filter(p=>T(p).was===ai),friend=S.fac.find(F=>F.id&&F.id!==ai&&F.alive&&atWar(0,F.id)&&(allied(ai,F.id)||married(ai,F.id))),gold=Math.min(100,Math.floor(S.fac[0].gold*.4/10)*10);
  const harm=harms(ai,0)[0],d=harm?{k:'stop',...harm}:old.length?{k:'land',p:old[0]}:friend?{k:'peace',x:friend.id}:gold>=30?{k:'gold',n:gold}:lands.length?{k:'land',p:lands.sort((a,b)=>landWorth(a)-landWorth(b))[0]}:null;
  if(!d)return false;r.threatened=S.turn;S.inbox.push({type:'ultimatum',from:ai,d});return true;
}
// Once a season the courts act on what they think: help, warn, ask, close roads or insult.
function courtsTurn(){
  const calm=S.fac[0].alive;
  for(let a=0;a<NN;a++)for(let b=a+1;b<NN;b++){const r=R(a,b);if(!S.fac[a].alive||!S.fac[b].alive){delete r.married;continue}
    if(r.trade&&r.score<=-35&&Math.random()<.4){r.trade=false;log(`${fname(b)} closes its trade road to ${fname(a)}.`,a===0)}}
  // The crowns ask the same things of each other.
  for(const A of S.fac.slice(1))for(const B of S.fac.slice(1)){const a=A.id,b=B.id;if(a===b||!A.alive||!B.alive||Math.random()>.05)continue;const h=harms(a,b)[0];if(!h)continue;
    if(promiseMood(b,a,h)>0)makePromise(b,a,h);else{addRel(a,b,-5,'refused');giveCause(a,b,'refusal',6)}}
  if(!calm)return;let asked=(S.asked??-9)>S.turn-2;
  for(const F of S.fac.slice(1)){const f=F.id,r=R(0,f);if(!F.alive||r.st==='war')continue;
    const last=k=>S.turn-((r.did||(r.did={}))[k]??-99),done=k=>{r.did[k]=S.turn};
    if(r.score>=30&&last('warn')>=6){const x=S.fac.find(X=>X.id&&X.id!==f&&X.alive&&!atWar(0,X.id)&&!allied(0,X.id)&&lordOf(X.id)==null&&!anyWar(X.id)&&bordering(0,X.id)&&S.turn>=Dz().warFrom&&warOdds(X.id,0)>warNeed(X.id,0)*.92);
      if(x&&!((S.warned||(S.warned={}))[x.id]>S.turn-6)){done('warn');S.warned[x.id]=S.turn;log(`${F.name} warns you: ${x.name} is getting ready for war against you.`,true)}}
    if(r.score>=60&&anyWar(0)&&F.gold>140&&last('aid')>=8&&Math.random()<.5){done('aid');F.gold-=30;S.fac[0].gold+=30;log(`Your friend ${F.name} sends you 30 gold for the war.`,true)}
    if(asked||lordOf(0)!=null||lordOf(f)!=null||S.inbox.some(m=>m.from===f))continue;
    if(last('ask')>=8&&Math.random()<.22){
      const back=r.score>-60&&r.score<30?tradableLand(0,f).filter(p=>T(p).was===f)[0]:null,x=S.fac.find(X=>X.id&&X.alive&&atWar(f,X.id)&&!atWar(0,X.id)&&(R(0,X.id).trade||allied(0,X.id)));
      const harm=harms(f,0)[0],m=harm?{type:'askstop',d:{k:'stop',...harm}}:back!=null?{type:'askland',p:back}:x&&r.score>=0?{type:'askcut',x:x.id}:r.score>=20&&anyWar(f)&&F.gold<120?{type:'askaid',amount:25}:null;
      if(m){done('ask');S.asked=S.turn;asked=true;S.inbox.push({...m,from:f});continue}}
    if(S.turn>6&&r.score<12&&bordering(0,f)&&last('spy')>=8&&!promised(f,0,{w:'spy'})&&Math.random()<.09){done('spy');(r.spied||(r.spied={}))[f]=S.turn;log(`Your guards catch a spy of ${F.name}. You can demand that it stops spying.`,true)}
    if(r.score<=-25&&last('insult')>=10&&Math.random()<.1){done('insult');S.asked=S.turn;asked=true;giveCause(0,f);S.inbox.push({type:'insult',from:f})}}
}
function setRel(a,b,st){const r=R(a,b);r.st=st;r.since=S.turn;delete r.ends;if(TIE[st])tieFrom(a,b,st);S.inbox=S.inbox.filter(validEnvoy)}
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
  const r=R(a,b),wed=r.married,bound=TREATIES.includes(r.st)||r.trade||!!wed||a===0&&r.vow>=S.turn,betray=bound&&!opt.joined&&!rebel&&(!hasCause(a,b)||!!wed);const why=causesOf(a,b),unjust=!opt.joined&&!rebel&&!betray&&!why.length&&lordOf(b)!==a;if(r.cause)delete r.cause;if(a===0)delete r.vow;
  if(rebel)S.fac[a].lord=null;if(lordOf(b)===a)S.fac[b].lord=null;
  sendHome(a,b);setRel(a,b,'war');r.trade=false;r.by=a;r.open=bound&&!opt.joined?S.turn+1:S.turn;
  delete r.married;delete r.wedEnds;if(betray)feel(a,'oath',wed?-16:-10,fname(b));addRel(a,b,betray?wed?-80:-50:opt.joined?-15:-25,betray?'betray':'attack');
  rememberRelation(a,b,rebel?`${fname(a)} rebelled against ${fname(b)}.`:betray?`${fname(a)} broke a treaty with ${fname(b)}.`:opt.joined?`${fname(a)} joined the war against ${fname(b)}.`:`${fname(a)} declared war on ${fname(b)}.`);
  if(betray&&a===0){M.grievances=M.grievances||[];M.grievances.unshift(`As ${fname(0)}, you broke a treaty with ${fname(b)} in ${year()}.`);M.grievances=M.grievances.slice(0,5);store(MKEY,M)}
  if(betray){S.fac.forEach(F=>{if(F.alive&&F.id!==a&&F.id!==b)addRel(a,F.id,wed?-20:-10,'betrayer')});if(a===0)S.pBetray+=wed?2:1}
  // To attack without a reason costs the good opinion of everyone who has nothing against the victim.
  if(unjust){feel(a,'unjust',-5,fname(b));S.fac.forEach(F=>{const x=F.id;if(!F.alive||x===a||x===b||atWar(x,b)||sameRealm(x,a))return;addRel(a,x,allied(x,b)||married(x,b)?-12:F.strat==='militarist'&&x?-4:-8,'unjust')})}
  // What was promised to each other, and help from outside, ends with the war.
  S.promises=promises().filter(q=>!(q.by===a&&q.to===b||q.by===b&&q.to===a));S.backs=backs().filter(q=>!(q.f===a&&(q.a===b||q.x===b)||q.f===b&&(q.a===a||q.x===a)));
  if(a===0&&!opt.joined&&S.firstWar==null)S.firstWar=S.turn;
  if(b===0)buzz(rebel?'':opt.joined?'':'declared',a);if(a===0&&betray)buzz('betrayed',b);
  log(rebel?`${fname(a)} throws off the protection of ${fname(b)}. It is war!`:betray?`${fname(a)} tears up its treaties and declares war on ${fname(b)}! The fighting starts next season.`:opt.joined?`${fname(a)} joins the war against ${fname(b)}.`:`${fname(a)} declares war on ${fname(b)}${unjust?' without a reason. The other crowns are angry':why.length&&!opt.joined?`. The reason: ${causeSay(why[0],a,b)}`:''}.`,a===0||b===0);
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
function makePeace(a,b){if(atWar(a,b)){leftBehind(a,b);for(const [x,y]of[[a,b],[b,a]])if(facPower(x)>=facPower(y)*.8)feel(x,'peace',5,fname(y))}acrossRealms(a,b,(x,y)=>{setRel(x,y,'peace');endLostCapital(x,y)});setRel(a,b,'peace');addRel(a,b,8,'peace');rememberRelation(a,b,'A peace treaty was signed.');log(`${fname(a)} and ${fname(b)} sign a treaty of peace.`,a===0||b===0);endLostCapital(a,b)}
function makeTruce(a,b,len=TRUCE_LEN){const stop=(x,y)=>{setRel(x,y,'truce');R(x,y).until=S.turn+len};acrossRealms(a,b,stop);stop(a,b);leftBehind(a,b);addRel(a,b,4,'peace');log(`${fname(a)} and ${fname(b)} agree a cease-fire for ${len} seasons.`,a===0||b===0)}
function makeAlliance(a,b){if(a===0||b===0)buzz('joy',a||b);setRel(a,b,'alliance');addRel(a,b,10,'deals');log(`${fname(a)} and ${fname(b)} form an alliance.`,a===0||b===0)}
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
  let v=r.score+(['peace','truce','truce8'].includes(type)?Math.round((warTire(ai,from)-1)*24):0);if(type==='tradepact'&&(blocking(ai,from)||blocking(from,ai)))return -99;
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
  if(type==='tradepact'&&(blocking(ai,o)||blocking(o,ai)))return;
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
  return[...(r.st==='neutral'?['pact']:[]),...(r.st==='peace'&&lordOf(0)==null&&lordOf(f)==null?['alliance']:[]),...(!r.trade&&!blocking(0,f)&&!blocking(f,0)?['tradepact']:[]),...(canMarry(0,f)?['marriage']:[]),...foesToShare(f)];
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
    v+=m<=0?m*3-1:['peace','truce','truce8'].includes(d.treaty)?Math.min(peaceGoldLimit(f),m*2):d.treaty==='submit'?Math.min(20,m):d.treaty==='marriage'||d.treaty.startsWith('war:')?0:Math.min(12,m*.35)}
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
function dealFoot(){
  const {f,d}=UI.deal,v=judgeDeal(f,d),L=counterOffers(f,d);UI.deal.offers=L;
  return `<div class="verdict ${v.ok?'good':'bad'}" role="status"><b>${esc(v.why)}</b>${L.length?`<small>${esc(fname(f))} would sign for:</small><div class="counter">${L.slice(0,3).map((o,i)=>`<button class="btn sm" data-act="counter" data-i="${i}">${esc(o.text)}</button>`).join('')}</div>`:''}</div><button class="btn brass" data-act="dealsign" ${v.ok?'':'disabled'}>Sign the deal</button>`}
function dealHtml(){
  const {f,d,letter}=UI.deal,F=S.fac[f],btn=(k,val,label)=>`<button class="btn sm ${d[k]===val?'brass':''}" data-act="dealset" data-k="${k}" data-v="${val??''}">${label}</button>`;
  const land=(k,list,empty)=>list.length?`<select data-dealland="${k}" class="pick"><option value="">No land</option>${list.sort((a,b)=>landWorth(b)-landWorth(a)).map(p=>`<option value="${p}" ${d[k]===p?'selected':''}>${esc(placeName(p))} · ${T(p).b==='village'?'village':T(p).b==='town'?'town':T(p).b?BLD[T(p).b].n.toLowerCase():TER[T(p).t].n.toLowerCase()} · worth ${Math.round(landWorth(p))}</option>`).join('')}</select>`:`<p>${empty}</p>`;
  return `<h2>Barter with ${esc(F.name)}</h2><p>${letter?`${esc(NF(f).ruler.n)} made this offer. Change what you like.`:`${relWord(R(0,f).score)} (${R(0,f).score})`} · you have ${Math.floor(S.fac[0].gold)} gold · they have ${Math.floor(F.gold)}</p>
  ${dealTreaties(f).length?`<div class="lbl">Treaty</div><div class="row">${btn('treaty','','None')}${dealTreaties(f).map(t=>btn('treaty',t,dealName(t))).join('')}</div>`:''}
  <div class="lbl">You give · gold</div>${goldSlider('giveGold',d.giveGold,S.fac[0].gold)}${land('giveLand',tradableLand(0,f),'You have no land beside theirs to offer.')}
  <div class="lbl">You ask for · gold</div>${goldSlider('askGold',d.askGold,F.gold)}${land('askLand',tradableLand(f,0),'They have no land beside yours to ask for.')}
  <div class="dealfoot">${dealFoot()}</div><button class="btn" data-act="${UI.court!=null?'court':'close'}" data-f="${f}">Leave the talks</button>`;
}

/* ============ statecraft: reasons, promises, help, blockades, barter ============ */
// What crown f does right now that hurts crown me: each of these can be asked to stop, threatened about, and promised away.
// w: city (courts a city that leans to me), back (helps my enemy x), block (takes part in a blockade), armies (stands at my border), spy.
const sameHarm=(a,b)=>a.w===b.w&&(a.w!=='city'||a.c===b.c)&&(a.w!=='back'||a.x===b.x);
const borderArmies=(f,o)=>S.armies.filter(a=>a.f===f&&T(a.p).b!=='capital'&&nbrs(a.p).some(j=>T(j).o===o));
function harms(me,f){
  const L=[];if(!real(me)||!real(f)||me===f||!S.fac[me]?.alive||!S.fac[f]?.alive||atWar(me,f)||sameRealm(me,f))return L;
  for(const q of backs())if(q.f===f&&q.x===me&&atWar(me,q.a))L.push({w:'back',x:q.a});
  if(blocking(f,me))L.push({w:'block'});
  S.cities.forEach((c,i)=>{if(cityFree(c)&&c.patron!==f&&(c.patron===me||c.patron==null&&c.rel[me]>=15)&&S.turn-(c.court?.[f]??-99)<=3)L.push({w:'city',c:i})});
  const near=allied(me,f)?[]:borderArmies(f,me);if(near.length>=2&&near.reduce((n,a)=>n+armyStr(a),0)>facPower(me)*.25)L.push({w:'armies'});
  if(S.turn-(R(me,f).spied?.[f]??-99)<=6)L.push({w:'spy'});
  return L.filter(h=>!promised(f,me,h));
}
const stopText=d=>({armies:'move the armies off the border',spy:'stop spying',city:`leave ${S.cities[d.c]?.name||'the city'} alone`,back:`stop helping ${real(d.x)?fname(d.x):'the enemy'}`,block:'end its part in the blockade'})[d.w];
const causeSay=(k,a,b)=>({insult:'an insult',sparked:'gold for rebels',promise:'a broken promise',city:'a city that was taken',refusal:'a warning that was refused',back:'help for the enemy',block:'the trade blockade',land:'land that was taken',fear:`${fname(b)} has grown too strong`})[k];
const nameList=L=>{const n=L.map(f=>f===0?'you':fname(f));return n.length>1?`${n.slice(0,-1).join(', ')} and ${n.at(-1)}`:n[0]||'nobody'};
const anyEnemy=f=>S.fac.find(X=>X.alive&&X.id!==0&&atWar(f,X.id)&&!atWar(0,X.id))?.id??null;

/* ----- promises ----- */
const PROMISE=8,ASK_WAIT=4;
const promises=()=>S.promises||(S.promises=[]);
const promised=(by,to,h)=>promises().some(q=>q.by===by&&q.to===to&&q.until>=S.turn&&sameHarm(q,h));
const promisedCity=(f,c)=>promises().some(q=>q.by===f&&q.w==='city'&&q.until>=S.turn&&S.cities[q.c]===c);
const keepsOff=(f,p)=>!!S.promises?.length&&!anyWar(f)&&promises().some(q=>q.by===f&&q.w==='armies'&&q.until>=S.turn&&nbrs(p).some(j=>T(j).o===q.to));
// Armies of f leave the border of o for the nearest own land behind it.
function stepBack(f,o){for(const a of borderArmies(f,o)){const home=S.prov.map((t,i)=>i).filter(i=>T(i).o===f&&!armyAt(i)&&!nbrs(i).some(j=>T(j).o===o)).sort((x,y)=>hop(x,a.p)-hop(y,a.p))[0];if(home!=null){a.p=home;a.mv=0}}}
function makePromise(by,to,d){
  const q={by,to,w:d.w,until:S.turn+PROMISE,t:S.turn};if(d.c!=null)q.c=d.c;if(d.x!=null)q.x=d.x;
  S.promises=promises().filter(x=>!(x.by===by&&x.to===to&&sameHarm(x,q)));S.promises.push(q);
  if(q.w==='back')S.backs=backs().filter(x=>!(x.f===by&&x.x===to));
  if(q.w==='block')leaveBlockade(by);
  if(q.w==='city'){const c=S.cities[q.c];if(c){if(c.court)delete c.court[by];if(c.patron!==by)c.rel[by]=Math.max(0,c.rel[by]-8)}}
  if(q.w==='spy'&&R(by,to).spied)delete R(by,to).spied[by];
  if(q.w==='armies'&&by!==0)stepBack(by,to);return q}
// Above 0 the crown promises what it is asked for, without a threat.
function promiseMood(f,to,h){const st=S.fac[f].strat;return R(f,to).score*.5+clamp(realmPower(to)/(realmPower(f)||1)-1,-1,1.5)*25+(st==='diplomat'?12:st==='militarist'?-14:0)-(to===0?(1-trust())*25:0)+12-({armies:6,spy:-4,city:10,back:16,block:14}[h.w]||0)}
const askWait=f=>Math.max(0,(R(0,f).asks??-99)+ASK_WAIT-S.turn);
function askPromise(f,h){
  const r=R(0,f);if(askWait(f)||r.st==='war')return'wait';r.asks=S.turn;
  if(promiseMood(f,0,h)+(Math.random()*16-8)>0){makePromise(f,0,h);log(`${fname(f)} promises you to ${stopText(h)} for ${PROMISE} seasons.`,true);return'yes'}
  addRel(0,f,-2,'refused');giveCause(0,f,'refusal',6);return'no'}
function breakPromise(q){
  const {by,to}=q,c=S.cities[q.c],what={armies:'its armies are back at the border',spy:'its spies are at work again',city:`its envoys are back in ${c?.name}`,back:`it helps ${real(q.x)?fname(q.x):'the enemy'} again`,block:'it has closed its roads again'}[q.w];
  S.promises=promises().filter(x=>x!==q);giveCause(to,by,'promise',8);addRel(by,to,-18,'promise');
  for(const F of S.fac)if(F.alive&&F.id!==by&&F.id!==to)addRel(by,F.id,by===0?-5:-3,'betrayer');
  if(by===0){S.pWord=(S.pWord||0)+1;feel(0,'oath',-6,fname(to));log(`You have broken your promise to ${fname(to)}. It now has a cause for war.`,true);return}
  if(q.w==='city'&&c){c.rel[by]=Math.min(100,c.rel[by]+10);(c.court||(c.court={}))[by]=S.turn}
  if(q.w==='spy')(R(by,to).spied||(R(by,to).spied={}))[by]=S.turn;
  if(q.w==='back'&&canBack(by,q.x,to))backSide(by,q.x,to);
  log(`${fname(by)} breaks its promise to ${to===0?'you':fname(to)}: ${what}.${to===0?' You now have a cause for war.':''}`,to===0)}
function tickPromises(){
  for(const q of[...promises()]){
    if(!S.fac[q.by].alive||!S.fac[q.to].alive||atWar(q.by,q.to)||q.w==='city'&&!cityFree(S.cities[q.c])){S.promises=promises().filter(x=>x!==q);continue}
    if(q.until<=S.turn){S.promises=promises().filter(x=>x!==q);addRel(q.by,q.to,6,'promise');if(q.by===0||q.to===0)log(q.by===0?`You kept your promise to ${fname(q.to)}.`:`${fname(q.by)} kept its promise to you.`,q.by===0);continue}
    if(q.by===0){if(q.w==='armies'&&S.turn>q.t&&borderArmies(0,q.to).length){if(!q.told){q.told=true;log(`Your army still stands at the border of ${fname(q.to)}. Move it next season, or you break your promise.`,true)}else breakPromise(q)}continue}
    // Most keep their word. A warlike crown that dislikes you may not.
    if(S.turn-q.t>=2&&Math.random()<({militarist:.07,economist:.03,turtle:.02,diplomat:.012}[S.fac[q.by].strat]||.03)*(R(q.by,q.to).score<-10?1.7:1))breakPromise(q)}
}

/* ----- help from outside in a war ----- */
// Crown f backs crown a against crown x: gold now, and for six seasons the people of a stay keen while those of x tire faster.
const BACK_COST=30,BACK_LEN=6;
const backs=()=>S.backs||(S.backs=[]);
const canBack=(f,a,x)=>real(a)&&real(x)&&S.fac[a].alive&&S.fac[x].alive&&f!==a&&f!==x&&atWar(a,x)&&!atWar(f,a)&&!atWar(f,x)&&!allied(f,x)&&!sameRealm(f,a)&&!sameRealm(f,x)&&lordOf(f)==null&&!backs().some(q=>q.f===f&&(q.a===a&&q.x===x||q.a===x&&q.x===a));
function backSide(f,a,x,paid=false){
  if(!canBack(f,a,x))return false;const F=S.fac[f];if(!paid){if(F.gold<BACK_COST)return false;F.gold-=BACK_COST;S.fac[a].gold+=BACK_COST}
  const q=promises().find(q=>q.by===f&&q.to===x&&q.w==='back'&&q.x===a);if(q)breakPromise(q);
  backs().push({f,a,x,until:S.turn+BACK_LEN});if(!paid)addRel(f,a,12,'helped');addRel(f,x,-6,'back');
  log(`${cap1(fname(f))} backs ${fname(a)} in the war against ${fname(x)}.${x===0?' Your people will tire faster. You may demand that it stops.':a===0?' Your people take heart.':''}`,a===0||x===0);return true}
const warTire=(f,o)=>(backs().some(q=>q.a===f&&q.x===o)?.5:1)*(backs().some(q=>q.a===o&&q.x===f)?1.5:1);
// How long a war feels at home.
const warAge=(f,o)=>(S.turn-R(f,o).since)*warTire(f,o);
function tickBacking(){
  S.backs=backs().filter(q=>{const on=S.turn<q.until&&S.fac[q.f].alive&&S.fac[q.a].alive&&S.fac[q.x].alive&&atWar(q.a,q.x)&&!atWar(q.f,q.a)&&!atWar(q.f,q.x);if(!on&&(q.a===0||q.x===0||q.f===0)&&atWar(q.a,q.x))log(`${q.f===0?'Your help':`The help of ${fname(q.f)}`} for ${q.a===0?'you':fname(q.a)} has ended.`,q.f===0);return on});
  for(const F of S.fac.slice(1)){const f=F.id;if(!F.alive||F.gold<130||anyWar(f)||lordOf(f)!=null||Math.random()>.14)continue;
    let best=null,bs=24;for(const A of S.fac)for(const X of S.fac){const a=A.id,x=X.id;if(a===x||!canBack(f,a,x)||promised(f,x,{w:'back',x:a}))continue;
      const s=R(f,a).score-R(f,x).score+(leader()===x?25:0)+(commonEnemy(f,a)?8:0);if(R(f,a).score>=8&&s>bs){bs=s;best=[a,x]}}
    if(best)backSide(f,...best)}
}

/* ----- trade blockades ----- */
const BLOCK_LEN=8,BLOCK_WAIT=10;
const blocking=(f,t)=>!!S.block&&S.block.t===t&&S.block.by.includes(f);
// The crown that has grown too strong for its neighbours' comfort.
function tooStrong(){const l=leader();if(l!=null)return l;if(S.turn<12)return null;const L=S.fac.filter(F=>F.alive&&lordOf(F.id)==null).map(F=>[realmPower(F.id),F.id]).sort((a,b)=>b[0]-a[0]);return L.length>2&&L[0][0]>L[1][0]*1.35?L[0][1]:null}
const mayBlock=(f,t)=>f!==t&&S.fac[f].alive&&lordOf(f)==null&&!sameRealm(f,t)&&!allied(f,t)&&!married(f,t);
const blockWish=(f,t)=>!mayBlock(f,t)||promised(f,t,{w:'block'})?-99:-R(f,t).score+(leader()===t?35:12)-(R(f,t).trade?S.fac[f].strat==='economist'?22:12:0)-14;
const blockNeed=()=>Math.min(3,Math.max(2,livingRivals().length-1));
function startBlockade(t,by){
  by=[...new Set(by)].filter(f=>mayBlock(f,t));if(S.block||by.length<2)return false;S.block={t,by,until:S.turn+BLOCK_LEN};S.blockAt=S.turn;
  for(const f of by){const r=R(f,t);if(r.trade)r.trade=false;addRel(f,t,-8,'block')}
  for(const a of by)for(const b of by)if(a<b)addRel(a,b,3,'helped');S.inbox=S.inbox.filter(validEnvoy);
  log(`A trade blockade: ${cap1(nameList(by))} stop trading with ${t===0?'you':fname(t)}, which has grown too strong.`.replace('with you, which has grown too strong','with you. They think you have grown too strong'),true);return true}
function leaveBlockade(f){const b=S.block;if(!b||!b.by.includes(f))return false;b.by=b.by.filter(x=>x!==f);if(b.by.length<2){log(`The trade blockade against ${b.t===0?'you':fname(b.t)} falls apart.`,true);S.block=null}return true}
function tickBlockade(){
  const b=S.block;if(b){b.by=b.by.filter(f=>S.fac[f].alive&&!allied(f,b.t)&&!sameRealm(f,b.t));if(S.turn>=b.until||b.by.length<2||!S.fac[b.t].alive){log(`The trade blockade against ${b.t===0?'you':fname(b.t)} is over.`,true);S.block=null}return}
  if(S.over||S.turn-(S.blockAt??-99)<BLOCK_WAIT||Math.random()>.22)return;const t=tooStrong();if(t==null)return;
  const L=S.fac.filter(F=>F.id&&blockWish(F.id,t)>0).map(F=>F.id).sort((a,b)=>realmPower(b)-realmPower(a)),need=blockNeed();
  if(t!==0&&L.length>=need-1&&L.length&&mayBlock(0,t)&&S.fac[0].alive&&R(0,L[0]).st!=='war'){S.blockAt=S.turn;S.inbox.push({type:'askblock',from:L[0],x:t,by:L.slice(1)});return}
  if(L.length>=need)startBlockade(t,L)}
const mayCall=t=>lordOf(0)==null&&!S.block&&mayBlock(0,t)&&(tooStrong()===t||realmPower(t)>realmPower(0)*1.2);
function callBlockade(t){
  const wait=(S.calledAt??-99)+BLOCK_WAIT-S.turn;if(!mayCall(t)||wait>0)return{ok:false,why:'wait'};S.calledAt=S.turn;
  const L=S.fac.filter(F=>F.id&&F.id!==t&&!atWar(0,F.id)&&blockWish(F.id,t)+R(0,F.id).score*.3>0).map(F=>F.id);addRel(0,t,-8,'block');
  if(L.length<2)return{ok:false,why:L.length?`Only ${fname(L[0])} would join. You need two crowns.`:'Nobody else dares to join.'};return{ok:startBlockade(t,[0,...L]),by:L}}

/* ----- the contest for free cities ----- */
function courts(f,c){(c.court||(c.court={}))[f]=S.turn;
  if(f===0){const q=promises().find(q=>q.by===0&&q.w==='city'&&S.cities[q.c]===c&&q.until>=S.turn);if(q)breakPromise(q);return}
  if(cityFree(c)&&(c.patron===0||c.patron==null&&c.rel[0]>=15)&&S.turn-(c.toldCourt??-99)>=6&&S.fac[0].alive){c.toldCourt=S.turn;log(`Envoys of ${fname(f)} court ${c.name}, where you have influence. You can tell ${fname(f)} to stop.`,true)}}
const suitors=c=>S.fac.filter(F=>F.alive&&!c.war[F.id]).map(F=>[c.rel[F.id],F.id]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]);
const topFriend=c=>suitors(c)[0]?.[1]??null;
// The crown with the most influence becomes the protector, and the city shows its thanks.
function cityContest(c){
  if(c.patron!=null&&cityFree(c)){const p=c.patron;
    if(c.mind==='proud'&&c.g.inf>2&&cityReady(c,'gives',4)&&sendTroops(p,{inf:1}))log(`${c.name} sends its protector ${fname(p)} a battalion.`,p===0);
    if(c.mind==='schemer'&&p===0&&cityReady(c,'gives',4)){const x=livingRivals().filter(F=>!allied(0,F.id)).sort((a,b)=>realmPower(b.id)-realmPower(a.id))[0];if(x){const n=cityReport(c,x.id);if(n)log(`The ears of ${c.name}: ${n} arm${n===1?'y':'ies'} of ${fname(x.id)} counted for you. Tap them on the map.`,true)}}
    return}
  if(!cityAlone(c)||c.league)return;const L=suitors(c).filter(x=>lordOf(x[1])==null&&wardsOf(x[1])<MAX_WARDS),[a,b]=L;if(!a||a[0]<Math.max(protectNeed(a[1]),c.mind==='proud'?55:0)||b&&a[0]-b[0]<4||!cityReady(c,'prize',3))return;
  const f=a[1];if(f===0){cityMail('cprotect',c,{x:null});return}
  if(promisedCity(f,c)||Math.random()<.35)return;const lost=c.rel[0]>=25;cityPatron(c,f);if(lost)log(`${fname(f)} had more influence in ${c.name} than you.`,true)}
function influenceHtml(c){const L=suitors(c).filter(x=>x[0]>0).slice(0,4);if(!cityFree(c)||L.length<2&&L[0]?.[1]===0)return'';if(!L.some(x=>x[1]===0))L.push([c.rel[0],0]);
  return `<div class="infl"><div class="fine">Influence${c.patron==null?wardsOf(0)>=MAX_WARDS?` · you already protect ${MAX_WARDS} cities`:` · from ${protectNeed(0)}, whoever has the most protects the city`:''}</div>${L.map(([n,f])=>`<span>${f===0?'You':esc(fname(f))}</span><i><u style="width:${n}%;background:${NF(f).col}"></u></i><b>${n}</b>`).join('')}<div class="fine">The protector gets ${mindOf(c).gives}.</div></div>`}

/* ----- barter ----- */
// What the crown would sign instead: a little more, a little less, a land, or another treaty.
function counterOffers(f,d){
  const P=S.fac[0],F=S.fac[f],v=judgeDeal(f,d),out=[];if(v.ok||!F?.alive)return out;
  const add=(x,text)=>{if(out.length<4&&judgeDeal(f,x).ok&&!out.some(o=>o.text===text))out.push({d:x,text})},n=v.need;
  if(n){
    if(d.askGold>=n)add({...d,askGold:d.askGold-n},d.askGold-n?`You get ${d.askGold-n} gold, not ${d.askGold}`:'You ask for no gold');
    else if(P.gold>=d.giveGold+n-d.askGold)add({...d,askGold:0,giveGold:d.giveGold+n-d.askGold},`You give ${d.giveGold+n-d.askGold} gold${d.giveGold?`, not ${d.giveGold}`:''}`);
    if(d.giveLand==null){const all=tradableLand(0,f).sort((a,b)=>landWorth(b)-landWorth(a)),big=all[0];if(big!=null&&landWorth(big)*.7<n){const g=Math.ceil((n-landWorth(big)*.7)/5)*5+d.giveGold-d.askGold;if(g>0&&g<=P.gold)add({...d,giveLand:big,askGold:0,giveGold:g},`You give ${placeName(big)} and ${g} gold`)}
      const L=tradableLand(0,f).filter(p=>landWorth(p)*.7>=n).sort((a,b)=>landWorth(a)-landWorth(b))[0];
      if(L!=null){const back=Math.min(Math.floor(F.gold-d.askGold),Math.floor((landWorth(L)*.7-n)/5)*5),x={...d,giveLand:L};if(back>=10&&!d.giveGold)x.askGold=d.askGold+back;else if(back>=10)x.giveGold=Math.max(0,d.giveGold-back);add(x,`You give ${placeName(L)}${x.askGold>d.askGold?` and get ${x.askGold} gold`:x.giveGold<d.giveGold?` and only ${x.giveGold} gold`:''}`)}}
    if(d.askLand!=null){const q=tradableLand(f,0).filter(p=>p!==d.askLand&&landWorth(p)<landWorth(d.askLand)).sort((a,b)=>landWorth(b)-landWorth(a)).find(p=>judgeDeal(f,{...d,askLand:p}).ok);if(q!=null)add({...d,askLand:q},`${placeName(q)} instead of ${placeName(d.askLand)}`)}
    if(!d.treaty)for(const t of['tradepact','pact','alliance','marriage'])if(dealTreaties(f).includes(t)&&willing(f,0,t))add({...d,treaty:t},`Also sign: ${dealName(t).toLowerCase()}`)}
  else if(d.treaty)for(const t of dealTreaties(f).filter(t=>t!==d.treaty&&!['submit','vassal'].includes(t)&&!t.startsWith('war:')).sort((a,b)=>stance(f,0,b)-stance(f,0,a)))add({...d,treaty:t},`${dealName(t)} instead`);
  return out}
// Once in a while a rival opens a barter itself. It starts below what it would really pay.
function barterIdea(f){
  const P=S.fac[0],F=S.fac[f],five=n=>Math.floor(n/5)*5,mine=tradableLand(0,f),its=tradableLand(f,0),ok=d=>judgeDeal(f,d).ok?d:null,L=[],add=d=>{d={...freshDeal(),...d};if(ok(d))L.push(d)};
  const back=mine.filter(p=>T(p).was===f)[0];if(back!=null&&F.gold>=30)add({giveLand:back,askGold:Math.max(10,five(Math.min(F.gold*.6,landWorth(back)*.55)))});
  if(F.gold>=140&&mine.length){const p=[...mine].sort((a,b)=>landWorth(b)-landWorth(a))[0];add({giveLand:p,askGold:Math.max(10,five(Math.min(F.gold*.5,landWorth(p)*.55)))})}
  if(F.gold<70&&its.length){const p=[...its].sort((a,b)=>landWorth(a)-landWorth(b))[0],k=judgeDeal(f,{...freshDeal(),askLand:p}).need;if(k&&P.gold>=k*1.15)add({askLand:p,giveGold:Math.ceil(k*1.15/5)*5})}
  if(mine.length&&its.length){const a=[...mine].sort((x,y)=>landWorth(y)-landWorth(x))[0];const b=[...its].sort((x,y)=>landWorth(y)-landWorth(x)).find(q=>ok({...freshDeal(),giveLand:a,askLand:q}));if(b!=null)add({giveLand:a,askLand:b})}
  if(!R(0,f).trade&&dealTreaties(f).includes('tradepact')&&P.gold>=30)add({treaty:'tradepact',giveGold:F.strat==='economist'?0:10,...(willing(f,0,'tradepact')&&F.gold>90?{giveGold:0,askGold:5}:{})});
  return L[(Math.random()*L.length)|0]||null}
function crownsBarter(){
  if(S.over||!S.fac[0].alive||lordOf(0)!=null||S.turn-(S.bartered??-99)<2)return;
  const L=S.fac.slice(1).filter(F=>F.alive&&lordOf(F.id)==null&&R(0,F.id).st!=='war'&&R(0,F.id).score>-25&&S.turn-(R(0,F.id).offers?.deal??-99)>=8&&!S.inbox.some(m=>m.from===F.id));
  for(const F of L){if(Math.random()>.14)continue;const deal=barterIdea(F.id);if(!deal)continue;propose(F.id,0,'deal',{deal});S.bartered=S.turn;return}}

/* ----- any sum of gold ----- */
// One slider for every sum: it starts where the other side started, and the small buttons move it by 5.
const SUMS={};
function goldSlider(id,v,max,min=0){max=Math.max(min,Math.floor(max));v=clamp(Math.round(v),min,max);if(id!=='giveGold'&&id!=='askGold')SUMS[id]=v;
  return `<div class="gold" data-gold="${id}"><button class="btn sm" data-act="goldstep" data-id="${id}" data-d="-5" aria-label="5 gold less">−</button><input type="range" min="${min}" max="${max}" step="1" value="${v}" data-goldid="${id}" aria-label="Gold"><button class="btn sm" data-act="goldstep" data-id="${id}" data-d="5" aria-label="5 gold more">+</button><output>${v}</output></div>`}
// Dragged by a finger it goes in steps of 5; both ends can be reached exactly.
const snapGold=(v,min,max)=>v>=max?max:v<=min?min:clamp(Math.round(v/5)*5,min,max);
const stepGold=(v,d,min,max)=>clamp(d<0?Math.ceil(v/5)*5-5:Math.floor(v/5)*5+5,min,max);
// A lower sum than the other side asked for: every crown has a smallest sum it still takes, and says so.
const SUM_OF={tribute:m=>m.amount,askaid:m=>m.amount,renew:m=>m.price,ultimatum:m=>m.d.k==='gold'?m.d.n:0};
const sumAsked=m=>Math.max(0,Math.floor(SUM_OF[m.type]?.(m)||0));
function leastSum(m){if(m.least==null){const r=R(0,m.from),W=sumAsked(m);m.asked=W;m.least=m.type==='askaid'?Math.min(5,W):clamp(Math.ceil(W*clamp(.8-r.score/250+(S.fac[m.from].strat==='militarist'?.08:0)+(Math.random()-.5)*.16,.5,.95)/5)*5,1,W)}return m.least}
function paySum(i,n){
  const m=S.inbox[i],P=S.fac[0];if(!m||!SUM_OF[m.type]||!(n>0))return false;const W=m.asked??sumAsked(m),least=leastSum(m);
  if(P.gold<n){m.reply='You do not have that much gold.';return false}
  if(n<least){m.reply=`${fname(m.from)} does not take ${n}. It would take ${least} gold.`;save();return false}
  if(m.type==='ultimatum')m.d={...m.d,n};else if(m.type==='renew')m.price=n;else m.amount=n;
  if(m.type==='askaid')addRel(0,m.from,Math.round(14*(Math.min(1.5,n/(W||1))-1)),'helped');
  answer(i,true);return true}

/* ----- small and large events at home ----- */
const pay=(n,fn)=>{const P=S.fac[0];if(P.gold<n)return null;P.gold-=n;return fn()};
const people=(v,why)=>feel(0,'event',v,why),folk=n=>{const P=S.fac[0];P.pop=Math.max(1,P.pop+n)};
const someLand=()=>{const L=S.prov.map((t,i)=>i).filter(i=>T(i).o===0);return L[(Math.random()*L.length)|0]};
const someCrown=()=>{const L=livingRivals().filter(F=>!atWar(0,F.id));return L[(Math.random()*L.length)|0]?.id};
// say: what the council reports. re: the choices [label, what it does, effect]. An effect returns what happens, or null when the gold is missing.
const EVENTS={
  harvest:{ok:()=>season()===2,say:()=>'The barns are full to the roof. What shall we do with the grain?',re:()=>[['Sell it','+30 gold',()=>{S.fac[0].gold+=30;return'The merchants pay well.'}],['Feed the poor','+6 popularity',()=>{people(6,'Bread for the poor');return'They bless your name.'}]]},
  flood:{land:1,say:m=>`The river took a bridge and three mills at ${placeName(m.p)}.`,re:()=>[['Rebuild them · 25 gold','+4 popularity',()=>pay(25,()=>{people(4,'The mills turn again');return'The mills turn again before winter.'})],['They must wait','−5 popularity',()=>{people(-5,'The flood');return'They wait, and grumble.'}]]},
  fever:{land:1,say:m=>`A fever runs through ${placeName(m.p)}.`,re:()=>[['Send doctors · 30 gold','Nobody is lost',()=>pay(30,()=>{people(2,'Your doctors');return'The fever passes.'})],['Close the gates','−3 people, −3 popularity',()=>{folk(-3);people(-3,'The fever');return'It burns out by itself.'}]]},
  deserters:{crown:1,say:m=>`Soldiers of ${fname(m.x)} have crossed the border. They want to serve you.`,re:m=>[['Take them in',`+1 infantry, −6 with ${esc(fname(m.x))}`,()=>{if(!sendTroops(0,{inf:1}))return'There was no room for them at the capital.';addRel(0,m.x,-6,'refused');return'They join at your capital.'}],['Send them back',`+8 with ${esc(fname(m.x))}`,()=>{addRel(0,m.x,8,'helped');return`${fname(m.x)} thanks you.`}]]},
  charter:{say:()=>'A rich company wants to be the only one that sells salt.',re:()=>[['Sell them the right','+45 gold, −5 popularity',()=>{S.fac[0].gold+=45;people(-5,'Dear salt');return'The gold is counted twice.'}],['Salt is for everyone','+3 popularity',()=>{people(3,'Cheap salt');return'The cooks drink to you.'}]]},
  inventor:{say:()=>'A clockmaker has drawn a gun that loads twice as fast. He needs money to cast it.',re:()=>[['Pay him · 35 gold','Two in three: a new field gun',()=>pay(35,()=>Math.random()<.67&&sendTroops(0,{art:1})?'It works! One gun more stands at your capital.':'It explodes. He is sorry, and a little deaf.')],['Show him the door','Nothing happens',()=>'He goes home and builds a very good clock.']]},
  bandits:{land:1,say:m=>`Bandits rob travellers on the road to ${placeName(m.p)}.`,re:()=>[['Hunt them · 15 gold','+4 popularity',()=>pay(15,()=>{people(4,'Safe roads');return'The road is safe again.'})],['Pay them to leave · 5 gold','−2 popularity',()=>pay(5,()=>{people(-2,'Gold for bandits');return'They leave. They may come back.'})]]},
  comet:{say:()=>'A comet stands over the capital. The people want to know what it means.',re:()=>[['It means victory!','Half the time +7, otherwise −4',()=>{const g=Math.random()<.5;people(g?7:-4,'The comet');return g?'They cheer in the streets.':'Then it rains for two weeks. They laugh at you.'}],['It is only a star','+1 popularity',()=>{people(1,'The comet');return'The scholars nod.'}]]},
  refugees:{crown:1,ok:()=>S.fac.some(F=>F.id&&F.alive&&anyWar(F.id)),say:()=>'Families who fled from the war stand at the border with their carts.',re:()=>[['Let them in · 15 gold','+3 people',()=>pay(15,()=>{folk(3);return'They build a street of their own.'})],['Send them on','−3 popularity',()=>{people(-3,'Families turned away');return'The carts turn around.'}]]},
  play:{say:()=>'A new play makes fun of you. The theatre is full every night.',re:()=>[['Go and laugh','+4 popularity',()=>{people(4,'You laughed at the play');return'You laugh the loudest. They love it.'}],['Close the theatre','−5 popularity',()=>{people(-5,'The closed theatre');return'Now everyone wants to read it.'}]]},
  chest:{land:1,say:m=>`Workers at ${placeName(m.p)} dug up a chest of old silver.`,re:()=>[['It belongs to the crown','+40 gold',()=>{S.fac[0].gold+=40;return'It shines nicely in the treasury.'}],['Let the town keep it','+6 popularity',()=>{people(6,'The silver chest');return'They mend the church and name a pig after you.'}]]},
  wolves:{ok:()=>isWinter(),land:1,say:m=>`It is so cold that wolves come into ${placeName(m.p)}.`,re:()=>[['Send hunters · 10 gold','+3 popularity',()=>pay(10,()=>{people(3,'The wolf hunt');return'The village has new fur hats.'})],['Lock the doors','−3 popularity',()=>{people(-3,'The wolves');return'They lock the doors, and count the sheep.'}]]},
  song:{ok:()=>(S.tally?.won||0)>0,say:()=>'Everyone sings about your last victory. Young men want to join.',re:()=>[['Give them muskets','+2 militia at the capital',()=>sendTroops(0,{mil:2})?'They march in time, nearly.':'There was no room for them at the capital.'],['Sing with them','+3 popularity',()=>{people(3,'The victory song');return'You know all the verses.'}]]},
  smugglers:{crown:1,say:m=>`Smugglers carry brandy over the border of ${fname(m.x)}. They offer you a share.`,re:m=>[['Take the share',`+30 gold, −7 with ${esc(fname(m.x))}`,()=>{S.fac[0].gold+=30;addRel(0,m.x,-7,'refused');return'The brandy is good, too.'}],['Stop them',`+7 with ${esc(fname(m.x))}`,()=>{addRel(0,m.x,7,'helped');return`${fname(m.x)} thanks you.`}]]},
  horses:{say:()=>'At the horse fair a dealer offers fine animals, riders included.',re:()=>[['Buy them · 25 gold','+1 dragoons at the capital',()=>pay(25,()=>sendTroops(0,{cav:1})?'They trot into your capital.':'There was no room for them at the capital.')],['Only look','Nothing happens',()=>'You look at horses all day. It was a good day.']]},
  envoy:{crown:1,say:m=>`Your envoy danced on the table at the court of ${fname(m.x)}.`,re:m=>[['Say sorry · 10 gold',`+5 with ${esc(fname(m.x))}`,()=>pay(10,()=>{addRel(0,m.x,5,'helped');return'They laugh about it now.'})],['He is a good dancer',`−6 with ${esc(fname(m.x))}`,()=>{addRel(0,m.x,-6,'insult');return'He sends you the table.'}]]},
  tax:{ok:()=>S.fac[0].tax>=2,say:()=>'A tax collector was thrown into a pond.',re:()=>[['Forgive the village','+4 popularity',()=>{people(4,'The pond');return'He learns to swim.'}],['Fine the village','+20 gold, −4 popularity',()=>{S.fac[0].gold+=20;people(-4,'The pond');return'They pay in wet coins.'}]]},
  school:{say:()=>'The bishop asks for a school in the capital.',re:()=>[['Build it · 40 gold','+8 popularity',()=>pay(40,()=>{people(8,'The new school');return'The first lesson is your name.'})],['Not now','Nothing happens',()=>'He says he will ask again. He will.']]},
};
const eventText=m=>EVENTS[m.k].say(m);
function seasonEvent(){
  if(S.over||!S.fac[0].alive)return;const E=S.events||(S.events={last:0,used:[]});
  // Life goes on at the other courts as well.
  if(Math.random()<.12){const F=livingRivals()[(Math.random()*livingRivals().length)|0];if(F){const good=Math.random()<.5;if(Math.random()<.5){F.gold=Math.max(0,F.gold+(good?25:-20));log(good?`A rich harvest fills the barns of ${F.name}.`:`Floods cost ${F.name} a fortune.`)}else{feel(F.id,'event',good?5:-5,good?'A feast':'A hard year');log(good?`${F.name} celebrates: the people love their ruler.`:`Bread is dear in ${F.name}, and the people are angry.`)}}}
  if(S.turn<3||S.turn-E.last<3||S.inbox.some(m=>m.type==='event')||Math.random()>.5)return;
  const can=k=>{const e=EVENTS[k];return(!e.ok||e.ok())&&(!e.crown||someCrown()!=null)};let L=Object.keys(EVENTS).filter(k=>!E.used.includes(k)&&can(k));if(!L.length){E.used=[];L=Object.keys(EVENTS).filter(can)}
  const k=L[(Math.random()*L.length)|0];if(!k)return;E.used.push(k);E.last=S.turn;const e=EVENTS[k],m={type:'event',from:200,k,t:S.turn};if(e.land)m.p=someLand();if(e.crown)m.x=someCrown();if(e.land&&m.p==null)return;S.inbox.push(m);
  log(`<b>Your council:</b> ${e.say(m)}`,true)}
function answerEvent(m,c){const i=S.inbox.indexOf(m);if(i<0)return null;const e=EVENTS[m.k].re(m)[c];if(!e)return null;const t=e[2]();if(t==null)return false;S.inbox.splice(i,1);checkOver();save();return t}
function eventHtml(m){return `<div class="msg word"><div class="lbl">Your council</div><p class="lead">${esc(eventText(m))}</p><div class="answers">${EVENTS[m.k].re(m).map((r,c)=>`<button class="btn" data-act="event" data-k="${m.k}" data-c="${c}"><b>${r[0]}</b><small>${r[1]}</small></button>`).join('')}</div></div>`}

/* ============ the end of a campaign ============ */
// A crown that still stands is won over when it is bound to you. Protectorates count like allies, except when the goal is to destroy everyone.
const COUNTS={protectorate:()=>goalKey()!=='total',ally:()=>true,marriage:()=>true};
function bondOf(f){const l=lordOf(f);if(l===0)return'protectorate';if(l!=null)return bondOf(l);return atWar(0,f)?null:allied(0,f)?'ally':married(0,f)?'marriage':null}
const wonOver=f=>{const b=bondOf(f);return !!b&&COUNTS[b]()};
const livingRivals=()=>S.fac.slice(1).filter(F=>F.alive);
// Peace in Europe: at least one crown has bowed or fallen, and every crown that still stands is won over.
function concord(){
  const me=S.fac[0],L=livingRivals();
  return !S.over&&!S.crowned&&me.alive&&!me.recovery&&lordOf(0)==null&&L.length>0&&(L.length<NN-1||L.some(F=>lordOf(F.id)===0))&&L.every(F=>wonOver(F.id));
}
function tickConcord(){if(!concord()){delete S.choice;delete S.offered;return}if(!S.offered){S.offered=S.turn;S.choice=true}}
function endInPeace(){
  if(!concord())return false;const n=livingRivals().map(F=>F.name);delete S.choice;
  S.over={win:true,kind:'concord',t:S.turn,why:`In ${year()} every crown that still stands is bound to ${S.fac[0].name}: ${n.join(', ')}. You lay down the sword, and Europe is at peace.`};
  learnFromGame('win');return true;
}
// After a victory the player may rule on. The campaign then ends only when every rival falls, or the player does.
const canRuleOn=()=>!!S.over?.win&&S.fac[0].alive&&livingRivals().length>0;
function ruleOn(){if(!canRuleOn())return false;S.crowned={t:S.turn,kind:S.over.kind||goalKey()};S.over=null;S.fac.forEach(F=>{F.hold=0});
  log(`${NF(0).ruler.n} has won the campaign and rules on.`,true);for(const F of livingRivals())buzz('crowned',F.id);return true}
// What the history books will say. Ending in peace is always judged well.
function verdict(){
  const o=S.over,t=S.tally||{},broke=S.pBetray||0,fallen=S.fac.filter(F=>F.id&&!F.alive).length,mine=S.fac.filter(F=>F.id&&F.fell?.by===0).length,name=NF(0).ruler.n,who=NF(0).ruler.female?'She':'He';
  if(!o.win){
    if(o.kind==='rival')return{title:`${name} the Overshadowed`,good:false,text:`A fair ruler in the age of someone greater. ${mine?'The books remember the crown that fell to this reign, and little more.':'The books give this reign half a page.'}`};
    return broke>1?{title:`${name} the Faithless`,good:false,text:`${who} broke every promise, and nobody came when it mattered.`}
      :t.won>t.lost?{title:`${name} the Unlucky`,good:false,text:`${who} won most battles and lost the last one. Old soldiers still drink to the name.`}
      :{title:`${name} the Last`,good:false,text:`The crown was lost, but not for want of courage. A small statue stands where the palace was.`}}
  if(o.kind==='concord')return{title:`${name} the Peacemaker`,good:true,text:`${broke?'The early years were hard, but history forgives a ruler who stops in time.':'A ruler who kept a promise and knew when to stop.'} Children learn this name as the one that brought Europe peace. History judges this reign well.`};
  if(broke>1)return{title:`${name} the Terrible`,good:false,text:`Europe obeyed, and never forgave. ${broke} broken treaties fill a book of their own.`};
  if(o.kind==='capitals')return{title:`${name} the Magnificent`,good:true,text:'Three courts danced to one tune. Painters and poets were well paid, and say so.'};
  if(fallen===NN-1)return broke?{title:`${name} the Conqueror`,good:false,text:`No rival crown was left. Historians admire the campaigns and are glad they did not live through them.`}
    :{title:`${name} the Conqueror`,good:true,text:'No rival crown was left. The wars were hard, but the word was kept, and the books call it a just rule.'};
  return{title:`${name} the Great`,good:true,text:'Half of Europe was governed from one desk. The roads were good, and the clocks were on time.'};
}
const rulerWord=f=>{const r=NF(f).ruler;return/Empress/.test(r.t)?'empress':r.female?'queen':'king'};
// What became of every rival crown.
function fateOf(f){const F=S.fac[f];if(!F.alive){const w=F.fell;return w?`Fell in ${1740+Math.floor((w.t-1)/4)}${w.by===0?' to you':real(w.by)&&w.by!==f?` to ${fname(w.by)}`:''}`:'Fallen'}
  const l=lordOf(f);if(l!=null&&l!==0)return`Serves ${fname(l)}`;return{protectorate:'Your protectorate',ally:married(0,f)?'Ally and family':'Your ally',marriage:'Royal marriage'}[bondOf(f)]||(atWar(0,f)?'At war with you':R(0,f).st==='neutral'?'No treaty':'At peace')}

/* ============ the crowns speak ============ */
// Crowns write about what happens, each in its own voice. A letter never blocks the season: unanswered, it lapses after three.
const WORD_LIFE=3,WORD_MAX=3;
function buzz(k,f,d={}){if(!k||!S||!real(f)||f===0)return;const Q=S.buzz||(S.buzz=[]);if(Q.some(b=>b.k===k&&b.f===f))return;Q.push({k,f,...d});if(Q.length>16)Q.shift()}
const pickLine=(m,L)=>{const i=((m.v||0)%L.length+L.length)%L.length;pickLine.last=i;pickLine.of=L.length;return L[i]};
// A line that any crown used lately waits until the others had their turn. The last sixty are remembered with the campaign.
function freshLine(m){
  const said=S.said||(S.said=[]),key=()=>`${m.k}${['hello','idle'].includes(m.k)?S.fac[m.from].strat[0]:''}${pickLine.of}:${pickLine.last}`;pickLine.of=0;WORDS[m.k].say(m);const n=pickLine.of;if(!n)return m;
  let best=[],rank=1e9;for(let v=0;v<n;v++){m.v=v;WORDS[m.k].say(m);const q=said.lastIndexOf(key());if(q<rank){rank=q;best=[v]}else if(q===rank)best.push(v)}
  m.v=best[(Math.random()*best.length)|0];WORDS[m.k].say(m);said.push(key());if(said.length>60)said.shift();return m}
const mood=f=>{const s=R(0,f).score;return s>=20?'warm':s<=-20?'cold':'cool'};
// A firm answer from the stronger side makes a crown think twice for six seasons. From the weaker side it only annoys.
const WARY=6;
function standFirm(f){const r=R(0,f);if(realmPower(0)>=realmPower(f)){r.wary=S.turn+WARY;return`${NF(f).ruler.n} reads it twice and keeps the army at home for now.`}addRel(0,f,-6,'respect');return`They laugh at it in the ${NF(f).court}. You are not strong enough to talk like that.`}
function vow(f){R(0,f).vow=S.turn+8;addRel(0,f,10,'deals');return`${fname(f)} breathes again. You promised peace for 8 seasons; breaking it counts as a broken treaty.`}
function mock(f){addRel(0,f,-8,'insult');const glad=S.fac.filter(F=>F.alive&&F.id&&F.id!==f&&atWar(F.id,f)).map(F=>{addRel(0,F.id,4,'helped');return F.name});return`${NF(f).ruler.n} will remember that.${glad.length?` ${glad.join(' and ')} laughed.`:''}`}
const kind=(f,n,text)=>{addRel(0,f,n,'helped');return text||`${NF(f).ruler.n} is pleased.`};
const fee=(f,n,gain,text)=>{const P=S.fac[0];if(P.gold<n)return null;P.gold-=n;return kind(f,gain,text)};
const cheer=n=>feel(0,'cheer',n);
const LINES={
  hello:{militarist:['We share a border. I inspect my side of it every morning. I suggest you do the same.','I have heard you own an army. I look forward to seeing it, from whichever side.'],economist:['Our merchants could both grow fat. Shall we begin well?','War is expensive and wine is not. Let us talk before we shoot.'],turtle:['I ask for nothing but quiet on my border. My walls are high, and so are my hopes.','Stay on your side, and I will send you plums every autumn.'],diplomat:['I hope for a long friendship, or at least a long correspondence.','Every good peace begins with a letter. Here is mine.']},
  idle:{militarist:['My guards marched past for three hours today. I thought of you.','Peace makes my officers fat. How do you keep yours busy?','I have had my boots polished for a war that does not come. Any news?','My drummers have learned a new march. It is loud. You may hear it from there.','A horse stepped on my foot this morning. I have promoted the horse.'],economist:['The price of wool is up, the price of powder is down. A good year.','My treasurer smiled today. I have ordered a painting of it.','A merchant offered me a tulip for the price of a house. I bought the house.','We have a new coin. My nose looks too big on it, but it buys bread.','The harvest is in and the barns are full. I sleep like a miller.'],turtle:['We have finished another bastion. It is beautiful, and it points at nobody in particular.','It has rained for a month and nobody has attacked me. A perfect season.','I counted my cannons again. All of them are still here.','My gardener wants roses on the ramparts. I said yes, if they have thorns.','A stranger asked for the way to my fortress. I gave him the way to yours.'],diplomat:['My envoys say your court has the better cook. I demand an investigation.','Four treaties this year and not one of them broken yet. I am almost bored.','I have learned to say no in nine languages. I still say perhaps.','My ambassador has lost his wig at your court. He asks for it back, quietly.','Somebody wrote a play about us. You are the tall one.']},
};
// say: the letter. re: the answers [label, what it does, effect]. ok: whether it still makes sense. An effect returns what you hear back, or null when it cannot be done.
const WORDS={
  hello:{say:m=>pickLine(m,LINES.hello[S.fac[m.from].strat]||LINES.hello.diplomat),ok:m=>!atWar(0,m.from),
    re:[['Write back warmly','+6 opinion',f=>kind(f,6,`${NF(f).ruler.n} keeps your letter.`)],['Show your teeth','They think twice, if you are stronger',standFirm]]},
  idle:{say:m=>pickLine(m,LINES.idle[S.fac[m.from].strat]||LINES.idle.diplomat),ok:m=>!atWar(0,m.from),
    re:[['Answer with a joke','+4 opinion',f=>kind(f,4,'Your joke is repeated at dinner.')],['Ask for news','Hear what they know',f=>gossip(f)]]},
  invite:{say:m=>pickLine(m,['We hold a ball in your honour. Bring your dancing shoes and leave the cannons outside.','The stags are fat this year. Come and hunt with us.','A new opera opens. The tenor is terrible, so we need your company.','My daughter plays the harpsichord tonight. Come, and be brave.','The lake has frozen, and the whole court skates. I fall every time. Come and watch.','We open the old wine this week. It would be rude to do it without you.','There will be fireworks over the river. Only fireworks, I promise.','My cook has made a castle out of sugar. Help me to take it.','We race horses on Sunday. I need somebody to lose to who will be polite about it.']),ok:m=>!atWar(0,m.from),
    re:[['Go · 10 gold','+9 opinion, and you hear the gossip',f=>{const t=fee(f,10,9,'A fine evening.');return t&&t+' '+gossip(f)}],['Send regrets','−1 opinion',f=>kind(f,-1,'They are a little hurt.')]]},
  beaten:{say:m=>mood(m.from)==='cold'?pickLine(m,[`You were lucky at ${m.where}. Luck runs out.`,`I have burned the map of ${m.where}. I have others.`,`Enjoy ${m.where}. I am already on the road again.`]):pickLine(m,[`You won at ${m.where}. I do not enjoy writing that.`,`Your men fought well at ${m.where}. Mine are still walking home.`,`At ${m.where} I lost a battle and my best hat. Keep the hat.`]),ok:m=>atWar(0,m.from),
    re:[['Honour their dead','+6 opinion',f=>kind(f,6,`${NF(f).ruler.n} did not expect that from you.`)],['Boast','−8 opinion, their enemies enjoy it',mock]]},
  won:{say:m=>pickLine(m,[`Your soldiers ran well at ${m.where}. Very fast. We could not keep up.`,`${m.where} was a fine morning for us. Shall we do it again?`,`We found your camp kettle at ${m.where}. The soup was still warm.`,`They already sing about ${m.where} here. You are in the second verse.`]),ok:m=>atWar(0,m.from),
    re:[['Salute the victor','+5 opinion',f=>kind(f,5,'A gracious answer. They read it aloud.')],['Swear revenge','+2 popularity at home, −3 opinion',f=>{cheer(2);addRel(0,f,-3,'insult');return'Your people cheer in the streets.'}]]},
  cheer:{say:m=>pickLine(m,[`News of ${m.where} reached us. ${fname(m.x)} had it coming.`,`We opened a good bottle for ${m.where}. Do give ${fname(m.x)} our worst.`,`The bells rang here for ${m.where}. Nobody told them to. Nobody stopped them.`]),ok:m=>!atWar(0,m.from)&&S.fac[m.x].alive&&atWar(0,m.x),
    re:[['Drink with them','+5 opinion',f=>kind(f,5,'To your health!')],['Ask them to join the war','They may say no',(f,m)=>{if(atWar(f,m.x))return kind(f,3,`${fname(f)} is already fighting ${fname(m.x)}. They promise to hit harder.`);if(stance(f,0,'war:'+m.x)>-12&&declareWar(f,m.x,{joined:true})){R(0,f).pulled=m.x;return`${fname(f)} joins your war against ${fname(m.x)}!`}addRel(0,f,-2,'refused');return`${fname(f)} would rather watch.`}]]},
  took:{say:m=>pickLine(m,[`${placeName(m.p)} belonged to my grandfather. I want it back.`,`My cook comes from ${placeName(m.p)}. Dinner has been sad since you took it.`]),ok:m=>atWar(0,m.from)&&tradableLand(0,m.from).includes(m.p),
    re:[['Give it back for peace','You lose the land, the war ends',(f,m)=>{if(stance(f,0,'peace')+35<=0){addRel(0,f,4,'amends');return`${fname(f)} wants more than ${placeName(m.p)}. The war goes on.`}moveLand(m.p,f);makePeace(0,f);addRel(0,f,15,'amends');return`${fname(f)} takes ${placeName(m.p)} and signs the peace.`}],['It is mine now','They think twice, if you are stronger',standFirm]]},
  declared:{say:m=>leader()===0?'Europe cannot have one master. I have no quarrel with you, only with your size.':({militarist:'My army is ready, and yours is in the way. Nothing personal.',economist:'I have done the sums. You are worth more conquered than as a customer.',turtle:'I have waited behind my walls long enough. It is your turn to be nervous.',diplomat:'I tried letters. I tried patience. Now I am trying grenadiers.'})[S.fac[m.from].strat],ok:m=>atWar(0,m.from),
    re:[['We meet in the field','+3 popularity at home',()=>{cheer(3);return'Your people stand behind you.'}],['Buy a cease-fire · 40 gold','They may take it',(f,m)=>{const P=S.fac[0];if(P.gold<40)return null;if(lordOf(f)!=null||lordOf(0)!=null||stance(f,0,'truce')+22<=0)return`${NF(f).ruler.n} sends the gold back. It must be war.`;P.gold-=40;S.fac[f].gold+=40;makeTruce(0,f);return`${fname(f)} takes the gold. The guns stay silent for ${TRUCE_LEN} seasons.`}]]},
  betrayed:{say:m=>pickLine(m,['Your seal is worth less than its wax.','I kept your treaty in a silver box. I now keep the box.','My children asked what a promise is. I showed them your letter, and then the fire.']),ok:m=>atWar(0,m.from),
    re:[['Explain yourself to Europe · 30 gold','+4 opinion at every other court',f=>{const P=S.fac[0];if(P.gold<30)return null;P.gold-=30;S.fac.forEach(F=>{if(F.id&&F.id!==f&&F.alive)addRel(0,F.id,4,'amends')});return'Some courts nod. Some pretend to.'}],['Say nothing','Nothing changes',()=>'Silence is an answer too.']]},
  mourn:{say:m=>m.by===0?(mood(m.from)==='warm'?pickLine(m,[`So ${fname(m.x)} is gone. I drink to you, and I have changed the locks.`,`${NF(m.x).ruler.n} danced at my wedding. Tell me I am not next.`]):pickLine(m,[`You have ended ${fname(m.x)}. We are all counting our soldiers tonight.`,`Europe had one more crown last season. I can guess who will miss the next.`])):pickLine(m,[`Today ${fname(m.x)}, tomorrow one of us. ${fname(m.by)} must be watched.`,`${NF(m.x).ruler.n} is dead, and ${fname(m.by)} is already measuring the curtains.`]),ok:m=>!atWar(0,m.from)&&(m.by===0||S.fac[m.by].alive&&m.by!==m.from),
    re:m=>m.by===0?[['You are safe with me','+10 opinion. You promise 8 seasons of peace',vow],['Let it be a lesson','They think twice, if you are stronger',standFirm]]
      :[['Stand together','+10 opinion here, −5 with '+esc(fname(m.by)),(f,m)=>{addRel(0,m.by,-5,'refused');return kind(f,10,`${fname(f)} and you now watch ${fname(m.by)} together.`)}],['Not my affair','−3 opinion',f=>kind(f,-3,`${NF(f).ruler.n} expected better.`)]]},
  fear:{say:m=>S.fac[0].hold?pickLine(m,['You mean to rule us all. We will not kneel, we have bad knees.','A few more seasons and every clock in Europe shows your time. We intend to stop them.']):pickLine(m,['My map needs more of your colour every year. Where does it end?','My ministers speak of you in whispers now. I do not like whispers.']),ok:m=>!atWar(0,m.from),
    re:[['Promise them peace','+10 opinion. You may not attack them for 8 seasons',vow],['Let them fear','They think twice, if you are stronger',standFirm]]},
  joy:{say:m=>m.wed?'Two families, one table. Your cousin has already broken a vase.':'Allies at last. I have told my generals to stop aiming at you.',ok:m=>!atWar(0,m.from),
    re:[['Hold a feast · 15 gold','+12 opinion, +2 popularity',f=>{const t=fee(f,15,12,'They sing until morning.');if(t)cheer(2);return t}],['Thank them','+3 opinion',f=>kind(f,3)]]},
  mediate:{say:m=>`I am tired of fighting ${fname(m.x)}, and too proud to say so. Would you speak to them for me?`,ok:m=>!atWar(0,m.from)&&S.fac[m.x].alive&&atWar(m.from,m.x)&&!atWar(0,m.x)&&lordOf(m.from)==null&&lordOf(m.x)==null,
    re:[['Speak for peace · 15 gold','If they listen, both thank you',(f,m)=>{const P=S.fac[0];if(P.gold<15)return null;P.gold-=15;if(stance(m.x,f,'peace')+20+R(0,m.x).score/2<=0){addRel(0,f,4,'helped');return`${fname(m.x)} will not hear of it. ${fname(f)} thanks you for trying.`}makePeace(f,m.x);addRel(0,m.x,8,'helped');return kind(f,14,`${fname(f)} and ${fname(m.x)} sign a peace at your table.`)}],['Let them fight','−3 opinion',f=>kind(f,-3,'They fight on.')]]},
  plea:{say:m=>`${fname(m.x)} is at my gates and I have nobody left to ask. Take my crown under your hand, and let my people live.`,ok:m=>!atWar(0,m.from)&&S.fac[m.x].alive&&atWar(m.from,m.x)&&lordOf(0)==null&&lordOf(m.from)==null,
    re:[['Protect them','They become your protectorate. The attacker is furious',(f,m)=>{const x=m.x;if(!makeVassal(f,0))return null;addRel(0,f,20,'helped');if(!sameRealm(x,0))addRel(0,x,-25,'refused');return`${fname(f)} kneels, and is saved. ${fname(x)} must stop, and will not forgive you.`}],['Turn them away','−10 opinion',f=>{addRel(0,f,-10,'refused');return'The door closes.'}]]},
  march:{say:m=>`I am fighting ${fname(m.x)} from one side. There is a second side, and it is yours. I pay ${m.n} gold.`,ok:m=>!atWar(0,m.from)&&S.fac[m.x].alive&&atWar(m.from,m.x)&&R(0,m.x).st==='neutral'&&!R(0,m.x).trade&&!married(0,m.x)&&lordOf(0)==null&&S.fac[m.from].gold>=m.n,
    re:m=>[[`March · +${m.n} gold`,`War with ${esc(fname(m.x))}. +15 opinion`,(f,m)=>{if(!declareWar(0,m.x))return null;S.fac[f].gold-=m.n;S.fac[0].gold+=m.n;return kind(f,15,`The gold is here. You are at war with ${fname(m.x)}.`)}],['Not this time','−3 opinion',f=>kind(f,-3,'They will manage alone.')]]},
  taunt:{say:m=>pickLine(m,['I can hear your drums from here. They sound thin.','My youngest officer asked who you are. I had to look it up.','Your flag would make a fine tablecloth.','I asked my generals about your army. They asked me which one of the two soldiers I meant.','My parrot has learned your name. It laughs when it says it.','Your walls look very fine. I have drawn a small cross where they will open.']),ok:()=>true,
    re:[['Laugh it off','+4 opinion',f=>kind(f,4,'They did not expect you to have humour.')],['Warn them','They think twice, if you are stronger',standFirm]]},
  crowned:{say:m=>mood(m.from)==='warm'?'Europe is yours, and I am glad it is you. Do sleep well.':'So you have won. Enjoy it. Crowns are heavy, and we are patient.',ok:m=>!atWar(0,m.from),
    re:[['Be generous · 20 gold','+12 opinion',f=>fee(f,20,12,'They did not expect a gift.')],['Remind them who won','They think twice, if you are stronger',standFirm]]},
};
const wordReplies=m=>{const r=WORDS[m.k].re;return typeof r==='function'?r(m):r};
// What a friendly court lets slip: who is preparing something, or who is weak.
function gossip(f){
  const eye=S.fac.find(F=>F.id&&F.id!==f&&F.alive&&lordOf(F.id)==null&&!atWar(0,F.id)&&!allied(0,F.id)&&preyOf(F.id)===0);
  if(eye)return`You hear that ${eye.name} studies maps of your border.`;
  const poor=S.fac.filter(F=>F.id&&F.id!==f&&F.alive).sort((a,b)=>facPower(a.id)-facPower(b.id))[0];
  return poor?`You hear that ${poor.name} has the weakest army now, and ${Math.floor(poor.gold)} gold.`:'There is no news.'}
function answerWord(m,c){
  const i=S.inbox.indexOf(m);if(i<0)return null;if(!validEnvoy(m)){S.inbox.splice(i,1);return null}
  const r=wordReplies(m)[c];if(!r)return null;S.inbox.splice(i,1);const heard=r[2](m.from,m);
  if(heard==null){S.inbox.splice(i,0,m);return false}
  checkOver();save();return heard}
// Once a season the best one or two letters are sent. What just happened comes first, small talk last.
const LOUD={plea:9,declared:8,betrayed:8,mourn:7,crowned:7,march:6,mediate:6,joy:5,took:5,fear:5,won:4,beaten:4,cheer:3,hello:3,taunt:2,invite:2,idle:1};
function crownsSpeak(){
  const Q=S.buzz||[];S.buzz=[];if(!S.fac[0].alive||S.over)return;
  const last=k=>S.turn-((S.spoke||(S.spoke={}))[k]??-99),add=(k,f,d={})=>{if(!Q.some(q=>q.k===k&&q.f===f))Q.push({k,f,...d})},rivals=livingRivals().filter(F=>lordOf(F.id)==null||lordOf(F.id)===0);
  const share=realmLand(0)/landTotal(),step=S.fac[0].hold?9:share>=.42?3:share>=.32?2:share>=.22?1:0;
  if(step>(S.feared||0)){const x=rivals.filter(F=>!atWar(0,F.id)&&!allied(0,F.id)&&lordOf(F.id)==null).sort((a,b)=>realmPower(b.id)-realmPower(a.id))[0];if(x){S.feared=step;add('fear',x.id)}}else if(step<(S.feared||0))S.feared=step;
  for(const F of rivals){const f=F.id,r=R(0,f);if(r.st==='war'){if(last('taunt')>=4&&Math.random()<.2)add('taunt',f);continue}
    if(S.turn<=4&&bordering(0,f)&&!r.greeted)add('hello',f);
    const x=S.fac.find(X=>X.id&&X.id!==f&&X.alive&&atWar(f,X.id)&&!atWar(0,X.id)&&lordOf(X.id)==null);
    if(x&&lordOf(f)==null){const age=S.turn-R(f,x.id).since,losing=warOdds(f,x.id);
      if(lostShare(f)>.35&&losing<.7&&r.score>=-10&&last('plea')>=12&&realmPower(0)>facPower(f)*1.2)add('plea',f,{x:x.id});
      else if(age>=5&&losing<1.1&&r.score>=0&&last('mediate')>=6&&Math.random()<.35)add('mediate',f,{x:x.id});
      else if(r.score>=5&&F.gold>=90&&S.turn>=Dz().warFrom&&bordering(0,x.id)&&last('march')>=8&&Math.random()<.25)add('march',f,{x:x.id,n:Math.min(80,Math.floor(F.gold*.4/10)*10)})}
    if(r.score<=-20&&last('taunt')>=4&&Math.random()<.35)add('taunt',f);
    if(r.score>=5&&last('invite')>=5&&Math.random()<.35)add('invite',f);
    if(r.score>-20&&last('idle')>=3&&Math.random()<.3)add('idle',f)}
  const had=new Set(S.inbox.map(m=>m.from));let room=Math.min(2,WORD_MAX-S.inbox.filter(m=>m.type==='word').length);
  Q.sort((a,b)=>LOUD[b.k]-LOUD[a.k]||Math.random()-.5);let sent=0;
  for(const q of Q){if(room<=0||sent&&LOUD[q.k]<5)break;const {k,f,...d}=q,r=R(0,f);
    if(!S.fac[f]?.alive||had.has(f)||LOUD[k]<7&&S.turn-(r.wrote??-99)<3)continue;
    const m={type:'word',from:f,k,t:S.turn,v:(Math.random()*60)|0,...d};if(!validEnvoy(m))continue;
    S.inbox.push(freshLine(m));had.add(f);r.wrote=S.turn;S.spoke[k]=S.turn;if(k==='hello')r.greeted=true;room--;sent++;
    log(`<b>${NF(f).ruler.n}</b> writes: “${WORDS[k].say(m)}”`,true)}
}
function wordHtml(m){return `<div class="msg word">${courtHtml(m.from,48,'')}<blockquote>“${WORDS[m.k].say(m)}”</blockquote><div class="answers">${wordReplies(m).map((r,c)=>`<button class="btn" data-act="word" data-from="${m.from}" data-k="${m.k}" data-c="${c}"><b>${r[0]}</b><small>${r[1]}</small></button>`).join('')}</div></div>`}
