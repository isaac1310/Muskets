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
  S.construction=(S.construction||[]).filter(q=>q.p!==at||q.kind==='road');T(at).b='capital';T(at).level=1;delete T(at).fallenCapital;F.recovery=null;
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
function freeVassal(v){const l=lordOf(v);if(l==null)return false;S.fac[v].lord=null;setRel(v,l,'peace');addRel(v,l,20);log(`${fname(l)} releases ${fname(v)} from its protection.`,v===0||l===0);return true}

/* ============ diplomacy ============ */
function addRel(a,b,d){if(!real(a)||!real(b)||a===b)return;const r=R(a,b);r.score=clamp(Math.round(r.score+d),-100,100)}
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
  const r=R(a,b),bound=TREATIES.includes(r.st)||r.trade,betray=bound&&!opt.joined&&!rebel;
  if(rebel)S.fac[a].lord=null;if(lordOf(b)===a)S.fac[b].lord=null;
  sendHome(a,b);setRel(a,b,'war');r.trade=false;r.by=a;r.open=bound&&!opt.joined?S.turn+1:S.turn;
  addRel(a,b,betray?-50:opt.joined?-15:-25);
  rememberRelation(a,b,rebel?`${fname(a)} rebelled against ${fname(b)}.`:betray?`${fname(a)} broke a treaty with ${fname(b)}.`:opt.joined?`${fname(a)} joined the war against ${fname(b)}.`:`${fname(a)} declared war on ${fname(b)}.`);
  if(betray&&a===0){M.grievances=M.grievances||[];M.grievances.unshift(`As ${fname(0)}, you broke a treaty with ${fname(b)} in ${year()}.`);M.grievances=M.grievances.slice(0,5);store(MKEY,M)}
  if(betray){S.fac.forEach(F=>{if(F.alive&&F.id!==a&&F.id!==b)addRel(a,F.id,-10)});if(a===0)S.pBetray++}
  if(a===0&&!opt.joined&&S.firstWar==null)S.firstWar=S.turn;
  log(rebel?`${fname(a)} throws off the protection of ${fname(b)}. It is war!`:betray?`${fname(a)} tears up its treaties and declares war on ${fname(b)}! The fighting starts next season.`:opt.joined?`${fname(a)} joins the war against ${fname(b)}.`:`${fname(a)} declares war on ${fname(b)}.`,a===0||b===0);
  S.fac.forEach(F=>{const c=F.id;if(!F.alive||c===a||c===b)return;
    if(sameRealm(c,b)&&!sameRealm(c,a)){declareWar(c,a,{joined:true});return}
    if(lordOf(c)===a){declareWar(c,b,{joined:true});return}
    if(!allied(c,b)||allied(c,a)||lordOf(c)!=null)return;
    if(c===0){if(!atWar(0,a))S.inbox.push({type:'join',from:b,target:a})}
    else if(R(c,b).score>25){log(`${fname(c)} honours its alliance with ${fname(b)}.`,a===0);declareWar(c,a,{joined:true})}
    else{addRel(c,b,-20);setRel(c,b,'peace');log(`${fname(c)} abandons its alliance with ${fname(b)}.`,b===0)}});
  return true;
}
// Peace between two crowns covers their protectorates.
function acrossRealms(a,b,fn){for(const x of realmOf(a))for(const y of realmOf(b))if((x!==a||y!==b)&&x!==y&&atWar(x,y))fn(x,y)}
function endLostCapital(a,b){for(const [f,o] of[[a,b],[b,a]]){const rc=S.fac[f].recovery;if(rc&&realmOf(o).includes(T(rc.p).o))settleCapital(f)}}
function makePeace(a,b){acrossRealms(a,b,(x,y)=>{setRel(x,y,'peace');endLostCapital(x,y)});setRel(a,b,'peace');addRel(a,b,8);rememberRelation(a,b,'A peace treaty was signed.');log(`${fname(a)} and ${fname(b)} sign a treaty of peace.`,a===0||b===0);endLostCapital(a,b)}
function makeTruce(a,b,len=TRUCE_LEN){const stop=(x,y)=>{setRel(x,y,'truce');R(x,y).until=S.turn+len};acrossRealms(a,b,stop);stop(a,b);addRel(a,b,4);log(`${fname(a)} and ${fname(b)} agree a cease-fire for ${len} seasons.`,a===0||b===0)}
function makeAlliance(a,b){setRel(a,b,'alliance');addRel(a,b,10);log(`${fname(a)} and ${fname(b)} form an alliance.`,a===0||b===0)}
function makeTrade(a,b){const r=R(a,b);r.trade=true;r.tradeSince=S.turn;addRel(a,b,6);rememberRelation(a,b,'A trade road was opened.');log(`${fname(a)} and ${fname(b)} sign a trade pact. Caravans open a road between their capitals.`,a===0||b===0)}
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
  if(type==='tribute'||type==='deal')return;
  let gold=extra?.gold||0;const mood=stance(o,ai,type);
  if(mood<=0&&['peace','truce'].includes(type)){const price=Math.ceil(-mood*3);if(price>S.fac[ai].gold*.4)return;gold=Math.max(gold,price)}
  if(mood>0||gold){
    if(gold){S.fac[ai].gold-=gold;S.fac[o].gold+=gold;log(`${fname(ai)} pays ${fname(o)} ${gold} gold for ${type==='peace'?'peace':'a cease-fire'}.`)}
    if(type==='alliance')makeAlliance(ai,o);else if(type==='tradepact')makeTrade(ai,o);else if(type==='truce')makeTruce(ai,o);else if(type==='vassal')makeVassal(ai,o);else makePeace(ai,o);
  }
}
// Relations drift toward what the situation deserves, so bought friendship fades.
function relationTarget(a,b){
  const r=R(a,b),L=leader();if(r.st==='war')return -60;
  let v=(r.aff||0)+(lordOf(a)===b||lordOf(b)===a?5:r.st==='alliance'?45:r.st==='peace'?18:0)+(r.trade?15:0);
  if(r.st!=='alliance'&&bordering(a,b))v-=12;if(commonEnemy(a,b))v+=25;
  if(L!=null&&!sameRealm(a,b)){if(L===a||L===b)v-=40;else v+=12}
  return clamp(v,-60,70);
}
function relationDrift(){
  for(let a=0;a<NN;a++)for(let b=a+1;b<NN;b++){
    if(!S.fac[a].alive||!S.fac[b].alive)continue;const r=R(a,b);
    if(r.st==='truce'&&S.turn>=r.until){
      if(a!==0&&willing(a,b,'peace')&&willing(b,a,'peace'))makePeace(a,b);
      else{setRel(a,b,'war');r.open=S.turn;log(`The cease-fire between ${fname(a)} and ${fname(b)} expires. The war resumes.`,a===0||b===0)}}
    const gap=relationTarget(a,b)-r.score;if(gap)addRel(a,b,Math.sign(gap)*(Math.abs(gap)>30?2:1));
    // Only a treaty that is kept for two years earns trust.
    if(a===0){const since=Math.min(['peace','alliance'].includes(r.st)?r.since:1e9,r.trade?r.tradeSince??r.since:1e9);
      if(S.turn-Math.max(since,r.kept??-99)>=8){r.kept=S.turn;S.pTreat++}}
  }
  S.fac.forEach(F=>{F.peak=Math.max((F.peak||0)*.98,owned(F.id))});
  S.cities.forEach(c=>{for(let f=0;f<NN;f++)if(c.rel[f]>0)c.rel[f]=Math.max(0,c.rel[f]-(c.patron===f?2:1));
    if(c.patron!=null&&c.rel[c.patron]<15&&T(c.p).o==null){log(`${c.name} feels neglected and leaves the protection of ${fname(c.patron)}.`,c.patron===0);c.patron=null}});
}
let borderCache=null,borderKey='';
function bordering(a,b){
  const key=S.seed+'|'+S.prov.map(t=>t.o??'').join(',');
  if(key!==borderKey){borderKey=key;borderCache=new Set();S.prov.forEach((t,i)=>{if(t.o!=null)for(const j of nbrs(i)){const o=T(j).o;if(o!=null&&o!==t.o)borderCache.add(rk(t.o,o))}})}
  return borderCache.has(rk(a,b));
}

/* ============ deals: gold, land and treaties on one table ============ */
const DEALN={truce:'4-season cease-fire',truce8:'8-season cease-fire',peace:'Peace treaty',pact:'Non-aggression pact',tradepact:'Trade pact',alliance:'Alliance',vassal:'They become your protectorate',submit:'You become their protectorate'};
function dealTreaties(f){
  const r=R(0,f);if(r.st==='war')return lordOf(0)!=null?[]:['truce','truce8','peace',...(lordOf(f)==null?['vassal','submit']:[])];
  if(r.st==='truce')return['peace'];
  return[...(r.st==='neutral'?['pact']:[]),...(r.st==='peace'&&lordOf(0)==null&&lordOf(f)==null?['alliance']:[]),...(!r.trade?['tradepact']:[])];
}
function landWorth(p){const t=T(p);return 20+10*(TER[t.t].gold*G.size[p]+(t.r?1:0)+buildingGold(t,G.size[p],false)+(t.b==='village'?3:t.b==='town'?7:0))}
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
  let v=d.giveGold-d.askGold+(d.giveLand!=null?landWorth(d.giveLand)*.7:0)-(d.askLand!=null?landWorth(d.askLand)*1.6:0);
  if(d.treaty){const m=stance(f,0,d.treaty);
    if(m<-45)return no(d.treaty==='vassal'?'They will not bow to you. Beat them in the field first.':'They refuse, whatever you offer.');
    // A beaten crown pays for peace; other treaties are never worth much gold to it.
    v+=m<=0?m*3-1:['peace','truce','truce8'].includes(d.treaty)?Math.min(peaceGoldLimit(f),m*2):d.treaty==='submit'?Math.min(20,m):Math.min(8,m*.3)}
  if(v>=0)return{ok:true,v,why:v>25?'They like this deal very much.':'They will sign.'};
  const need=Math.ceil(-v/5)*5;return{ok:false,need,why:`They want ${need} more gold in value.`};
}
function moveLand(p,to){const from=T(p).o,a=armyAt(p);loseRecruitment(p,from);loseConstruction(p,from);T(p).o=to;
  if(a&&a.f===from){const home=S.prov.map((t,i)=>i).filter(i=>T(i).o===from&&!armyAt(i)).sort((x,y)=>hop(x,p)-hop(y,p))[0];if(home!=null)a.p=home;else removeArmy(a)}
  log(`${placeName(p)} passes from ${fname(from)} to ${fname(to)} by treaty.`,from===0||to===0)}
function signDeal(f,d){
  const P=S.fac[0],F=S.fac[f];
  if(d.giveGold||d.askGold){P.gold+=d.askGold-d.giveGold;F.gold+=d.giveGold-d.askGold}
  if(d.giveLand!=null)moveLand(d.giveLand,f);if(d.askLand!=null)moveLand(d.askLand,0);
  const t=d.treaty;if(t==='truce')makeTruce(0,f);else if(t==='truce8')makeTruce(0,f,8);else if(t==='peace'||t==='pact')makePeace(0,f);else if(t==='tradepact')makeTrade(0,f);else if(t==='alliance')makeAlliance(0,f);else if(t==='vassal')makeVassal(f,0);else if(t==='submit')makeVassal(0,f);
  R(0,f).dealt=S.turn;const parts=dealParts(d);log(`Deal with ${fname(f)}: you give ${parts.give}; you get ${parts.get}.`);
}
function dealParts(d){const list=a=>a.filter(Boolean).join(' and ')||'nothing';
  return{give:list([d.giveGold&&`${d.giveGold} gold`,d.giveLand!=null&&placeName(d.giveLand)]),get:list([d.askGold&&`${d.askGold} gold`,d.askLand!=null&&placeName(d.askLand),d.treaty&&DEALN[d.treaty].toLowerCase()])}}
function validDeal(m){const d=m.deal,f=m.from;if(!d||R(0,f).st==='war'&&!d.treaty)return false;
  return(!d.treaty||dealTreaties(f).includes(d.treaty))&&S.fac[f].gold>=d.askGold&&(d.giveLand==null||tradableLand(0,f).includes(d.giveLand))&&(d.askLand==null||tradableLand(f,0).includes(d.askLand))}
function dealHtml(){
  const {f,d}=UI.deal,F=S.fac[f],v=judgeDeal(f,d),btn=(k,val,label)=>`<button class="btn sm ${d[k]===val?'brass':''}" data-act="dealset" data-k="${k}" data-v="${val??''}">${label}</button>`;
  const land=(k,list,empty)=>list.length?`<select data-dealland="${k}" class="pick"><option value="">No land</option>${list.sort((a,b)=>landWorth(b)-landWorth(a)).map(p=>`<option value="${p}" ${d[k]===p?'selected':''}>${esc(placeName(p))} · ${T(p).b==='village'?'village':T(p).b==='town'?'town':T(p).b?BLD[T(p).b].n.toLowerCase():TER[T(p).t].n.toLowerCase()} · worth ${Math.round(landWorth(p))}</option>`).join('')}</select>`:`<p>${empty}</p>`;
  return `<h2>Talks with ${esc(F.name)}</h2><p>${relWord(R(0,f).score)} (${R(0,f).score}) · you have ${S.fac[0].gold} gold · they have about ${Math.round(F.gold/25)*25}</p>
  <div class="lbl">Treaty</div><div class="row">${btn('treaty','','None')}${dealTreaties(f).map(t=>btn('treaty',t,DEALN[t])).join('')}</div>
  <div class="lbl">You give</div><div class="row">${[...new Set([0,25,50,100,200,d.giveGold])].sort((a,b)=>a-b).map(n=>btn('giveGold',n,n?n+' gold':'No gold')).join('')}</div>${land('giveLand',tradableLand(0,f),'You have no land beside theirs to offer.')}
  <div class="lbl">You ask for</div><div class="row">${[...new Set([0,25,50,100,200,d.askGold])].sort((a,b)=>a-b).map(n=>btn('askGold',n,n?n+' gold':'No gold')).join('')}</div>${land('askLand',tradableLand(f,0),'They have no land beside yours to ask for.')}
  <div class="dealfoot"><div class="verdict ${v.ok?'good':'bad'}" role="status"><b>${esc(v.why)}</b>${v.need&&v.need+d.giveGold<=S.fac[0].gold?`<button class="btn sm" data-act="dealadd" data-n="${v.need}">Add ${v.need} gold</button>`:''}</div><button class="btn brass" data-act="dealsign" ${v.ok?'':'disabled'}>Sign the deal</button></div><button class="btn" data-act="close">Leave the talks</button>`;
}

