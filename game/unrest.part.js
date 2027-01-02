/* ============ popularity: a mood that settles ============ */
// Popularity is a sum of named reasons, like an opinion: 55 to begin with, what taxes, churches and a long war do to it
// for as long as they last, and what happened lately, which is slowly forgotten.
const POP_BASE=55,POP_TAX=[20,10,0,-20],LONG_WAR=8,REVOLT_AT=20;
const POP_STAND={tax:'Taxes',church:'Churches',war:'Long war',ward:'A faithful city looks up to us'},LONG_MAX=15;
const POP_WHY={great:n=>`Great victory at ${n}`,rout:n=>`Great defeat at ${n}`,weary:'The long war',unjust:n=>`War on ${n} without a reason`,event:n=>n,reign:'A new reign',won:n=>`Victory at ${n}`,lost:n=>`Defeat at ${n}`,losses:n=>`Heavy losses at ${n}`,regain:n=>`${n} is ours again`,land:n=>`Lost ${n}`,capital:n=>`Lost our capital, ${n}`,wed:n=>`Royal marriage with ${n}`,peace:n=>`Peace with ${n}`,cheer:'Proud words and feasts',levy:'Militia called up',oath:n=>`Broken promise to ${n}`,caught:'Caught sparking an uprising',joined:n=>`${n} joined us`,wages:'Unpaid wages',past:'Older events'};
// Each church adds less than the one before it.
const churchLift=n=>Math.min(20,[0,8,13,16,18,19][Math.min(5,n)]+(n>5?1:0));
const moodSum=L=>clamp(POP_BASE+L.reduce((n,x)=>n+x.v,0),0,100);
// Old campaigns, and anything that sets the number by hand, keep their number: what has no reason is history.
function moodOf(F){const L=F.mood=F.mood||[],gap=F.popl-moodSum(L);if(gap){const x=L.find(x=>x.k==='past');if(x)x.v+=gap;else L.push({k:'past',v:gap});
  if(moodSum(L)!==F.popl){const o=L.find(x=>x.k==='past');o.v+=F.popl-(POP_BASE+L.reduce((n,x)=>n+x.v,0))}}return L}
function feel(f,k,v,n){
  const F=S.fac[f];if(!F||!v)return;const L=moodOf(F);
  // The third victory in a row excites nobody: one kind of news moves the people by 15 at most.
  const same=L.filter(x=>x.k===k&&(k!=='event'||x.n===n)).reduce((s,x)=>s+x.v,0),room=(k==='levy'?24:15)-Math.abs(same);if(Math.sign(same)===Math.sign(v)&&Math.abs(v)>room)v=Math.sign(v)*Math.max(1,room);
  const x=L.find(x=>x.k===k&&x.n===n);if(x)x.v+=v;else L.unshift(n==null?{k,v}:{k,v,n});F.popl=moodSum(L);
}
function moodAims(f){
  const F=S.fac[f];let churches=0,age=0;for(const t of S.prov)if(t.o===f)churches+=lvlB(t,'church');
  for(const O of S.fac)if(O.alive&&atWar(f,O.id))age=Math.max(age,warAge(f,O.id));
  return{tax:POP_TAX[F.tax],church:churchLift(churches),war:-clamp(Math.round(age)-LONG_WAR,0,LONG_MAX),ward:S.cities.some(c=>c.patron===f&&c.mind==='loyal'&&T(c.p).o==null)?3:0};
}
// Big events shake the people, and the first shock passes fast.
const BIG=new Set(['great','rout','weary']);
// The mood one season later: lasting reasons grow to what they deserve, 4 points a season; news fades.
function nextMood(f){
  const F=S.fac[f],aim=moodAims(f),out=[];
  for(const x of moodOf(F)){if(POP_STAND[x.k])continue;const a=Math.abs(x.v),v=Math.sign(x.v)*Math.max(0,a-(a>20||BIG.has(x.k)&&a>6?2:x.k==='oath'&&S.turn%2?0:1));if(v)out.push({...x,v})}
  for(const k in POP_STAND){const v=F.mood.find(x=>x.k===k)?.v||0,w=v+clamp(aim[k]-v,-4,4);if(w)out.push({k,v:w})}
  return out;
}
const popNext=f=>moodSum(nextMood(f));
function tickMood(f){const F=S.fac[f],was=F.mood?.find(x=>x.k==='war')?.v||0;F.mood=nextMood(f);F.popl=moodSum(F.mood);
  const now=F.mood.find(x=>x.k==='war')?.v||0;if(f===0&&!was&&now)log('The war has gone on for two years. Your people are tired of it.',true);
  // Once the war is over, what it cost the people is one more memory that fades.
  if(was&&!anyWar(f)){F.mood=F.mood.filter(x=>x.k!=='war');if(now){F.mood.unshift({k:'weary',v:now});F.popl=moodSum(F.mood)}}}
const popWhy=x=>POP_STAND[x.k]||(typeof POP_WHY[x.k]==='function'?POP_WHY[x.k](x.n||'the front'):POP_WHY[x.k])||POP_WHY.past;
const popSettles=f=>{const a=moodAims(f);return clamp(POP_BASE+Object.values(a).reduce((n,v)=>n+v,0),0,100)};
// Every reason with its size now and what it does next season. Both columns add up to the numbers the player sees.
function popRows(f){const F=S.fac[f],aim=moodAims(f),L=[...moodOf(F)],N=nextMood(f);for(const k in POP_STAND)if(aim[k]&&!L.some(x=>x.k===k))L.push({k,v:0});
  const next=x=>N.find(y=>y.k===x.k&&y.n===x.n)?.v||0,rows=L.map(x=>({text:popWhy(x),v:x.v,d:next(x)-x.v,to:POP_STAND[x.k]?aim[x.k]:0,lasts:!!POP_STAND[x.k]}))
    .sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)||Math.abs(b.d)-Math.abs(a.d));
  // It cannot go above 100 or below 0: what does not count is a row of its own.
  const raw=POP_BASE+L.reduce((n,x)=>n+x.v,0),to=POP_BASE+N.reduce((n,x)=>n+x.v,0),cut=clamp(raw,0,100)-raw,cut2=clamp(to,0,100)-to;if(cut||cut2)rows.push({text:cut<0||cut2<0?'More than 100 does not count':'It cannot fall below 0',v:cut,d:cut2-cut,to:0,lasts:true,cap:true});
  return rows}
function popHtml(){
  const P=S.fac[0],all=popRows(0),cap=all.filter(x=>x.cap),list=all.filter(x=>!x.cap),MAX=11,L=list.slice(0,list.length>MAX?MAX-1:MAX),rest=list.slice(L.length),end=popSettles(0),d=popNext(0)-P.popl;
  if(rest.length)L.push({text:`${rest.length} smaller things`,v:rest.reduce((n,x)=>n+x.v,0),d:rest.reduce((n,x)=>n+x.d,0)});
  const num=n=>`<b class="${n>0?'pos':n<0?'neg':''}">${n?signed(n):'0'}</b>`;
  return `<div class="meter"><i style="width:${P.popl}%;background:${P.popl<30?'var(--danger)':P.popl<50?'var(--warn)':'var(--good)'}"></i></div>
  <div class="whys pop"><span></span><i>now</i><i>next season</i><span>The people, to begin with</span><b>${POP_BASE}</b><b></b>${[...L,...cap].map(x=>`<span>${esc(x.text)}</span>${num(x.v)}${x.d?num(x.d):'<b></b>'}`).join('')}<span class="sum">Popularity</span><b class="sum">${P.popl}</b><b class="sum ${d>0?'pos':d<0?'neg':''}">${d?signed(d):'0'}</b></div>
  <p class="fine">${list.some(x=>!x.lasts&&x.v>0&&x.d<0)?'Good news is forgotten a little every season. ':''}With time it settles at ${end}. From 60 people come faster, below 40 few come, below ${REVOLT_AT} a land may revolt.</p>`}
// What a battle does to the mood at home.
// A great victory: a real battle in which the other side lost more than half of its men and at least three times yours.
const GREAT=12,greatWin=(won,lost,men)=>lost>=8&&lost>=(men||0)*.55&&won*3<=lost;
function feelBattle(af,df,p,aw,aL,dL,men=[0,0]){
  const n=placeName(p),size=clamp(2+Math.round((cnt(aL)+cnt(dL))/3),2,6),wL=cnt(aw?aL:dL),lL=cnt(aw?dL:aL),big=greatWin(wL,lL,men[aw?1:0]);
  for(const [f,won,L] of[[af,aw,aL],[df,!aw,dL]]){if(!real(f))continue;
    if(big){feel(f,won?'great':'rout',won?GREAT:-GREAT,n);if(af===0||df===0){if(f===0)log(won?`A great victory at ${n}! The bells ring in every town.`:`A terrible defeat at ${n}. The whole country mourns.`,true)}continue}
    feel(f,won?'won':'lost',won?size:-size,n);if(cnt(L)>=5)feel(f,'losses',-Math.min(5,Math.floor(cnt(L)/3)),n)}
}

/* ============ ties that run out ============ */
// A treaty holds for a time and must then be agreed again. Protectorates and trade roads have no end.
const TIE={peace:16,alliance:28,marriage:48},TIE_NAME={peace:'peace treaty',alliance:'alliance',marriage:'royal marriage'};
// Rivals do not all sign for the same number of seasons, so that Europe never changes its mind in one day.
function tieFrom(a,b,k){const r=R(a,b),len=TIE[k]+(a&&b?Math.floor(Math.random()*7)-3:0);if(k==='marriage')r.wedEnds=S.turn+len;else r.ends=S.turn+len;delete r.told}
const tieKind=r=>r.st==='alliance'?'alliance':r.st==='peace'?'peace':null;
const tieLeft=(a,b,k)=>{const r=R(a,b);return Math.max(0,((k==='marriage'?r.wedEnds:r.ends)??S.turn)-S.turn)};
const tieRuns=(a,b)=>lordOf(a)==null&&lordOf(b)==null;
// Once a treaty has run out, the courts let some seasons pass before they offer a new one.
const COOL=8,cooling=(a,b)=>(R(a,b).cool||0)>S.turn;
// Two rivals who get on well renew more often than not, but never as a matter of course.
const renewOdds=(a,b,k)=>{const m=Math.min(renewMood(a,b,k),renewMood(b,a,k));return m<=0?0:clamp(.2+m/120,.2,.65)};
// Would ai sign again? The treaty itself is no reason to renew the treaty.
function renewMood(ai,o,k){
  const r=R(ai,o),op=opOf(r),tr=o===0?trust():1,st=S.fac[ai].strat;
  if(k==='marriage')return r.score-(op.marriage||0)-12+(st==='diplomat'?12:0)-(1-tr)*30;
  const v=r.score-(op.treaty||0),hungry=restless(ai)&&weakTo(ai,o)?40:0;
  if(k==='alliance')return v-8-hungry+(commonEnemy(ai,o)?25:0)+(st==='diplomat'?15:0)-(1-tr)*40;
  return v+4+(st==='diplomat'?18:st==='militarist'?-10:0)+(facPower(o)>facPower(ai)*1.3?12:0)-(1-tr)*40-hungry-(o!==0&&preyOf(ai)===o?15:0);
}
function renewTie(a,b,k,gold=0){const r=R(a,b);if(gold){S.fac[a].gold-=gold;S.fac[b].gold+=gold}
  if(k==='marriage')r.wedEnds=S.turn+tieLeft(a,b,k)+TIE.marriage;else r.ends=S.turn+tieLeft(a,b,k)+TIE[k];delete r.told;addRel(a,b,4,'deals');
  log(`${fname(a)} and ${fname(b)} renew their ${TIE_NAME[k]}.`,a===0||b===0);S.inbox=S.inbox.filter(validEnvoy)}
function endTie(a,b,k){const r=R(a,b),mine=a===0||b===0;
  if(k==='marriage'){delete r.married;delete r.wedEnds}else{if(k==='alliance')sendHome(a,b);setRel(a,b,'neutral');delete r.ends}
  delete r.told;r.cool=S.turn+COOL;S.inbox=S.inbox.filter(validEnvoy);
  log(mine?`Your ${TIE_NAME[k]} with ${fname(a||b)} has ended.`:`The ${TIE_NAME[k]} between ${fname(a)} and ${fname(b)} has ended.`,mine)}
function tickTies(){
  for(let a=0;a<NN;a++)for(let b=a+1;b<NN;b++){if(!S.fac[a].alive||!S.fac[b].alive)continue;const r=R(a,b);
    // While one of them serves a protector, its treaties follow the protector and do not run out.
    if(!tieRuns(a,b)){if(r.ends!=null)r.ends=Math.max(r.ends,S.turn+8);if(r.wedEnds!=null)r.wedEnds=Math.max(r.wedEnds,S.turn+8);continue}
    for(const k of['marriage',tieKind(r)]){if(!k||k==='marriage'&&!r.married)continue;
      if((k==='marriage'?r.wedEnds:r.ends)==null)tieFrom(a,b,k);const left=tieLeft(a,b,k);
      if(a===0&&left<=2&&left>0&&!r.told?.[k]&&S.fac[0].alive)askRenew(b,k);
      if(left>0)continue;
      if(a!==0&&Math.random()<renewOdds(a,b,k))renewTie(a,b,k);else endTie(a,b,k)}}
}
// Two seasons before the end the other crown writes: it offers to renew, names a price, or says no.
function askRenew(f,k){const r=R(0,f),m=renewMood(f,0,k),price=m>0?0:Math.ceil(-m*3/5)*5;(r.told=r.told||{})[k]=S.turn;
  if(m<-45)log(`${fname(f)} will not renew your ${TIE_NAME[k]}. It ends in ${seasonsText(tieLeft(0,f,k))}.`,true);
  else{S.inbox.push({type:'renew',from:f,k,price});log(`Your ${TIE_NAME[k]} with ${fname(f)} ends in ${seasonsText(tieLeft(0,f,k))}. There is a letter.`,true)}}
const validRenew=m=>{const r=R(0,m.from);return tieRuns(0,m.from)&&(m.k==='marriage'?!!r.married&&r.wedEnds>S.turn:tieKind(r)===m.k&&r.ends>S.turn)};
// Campaigns from before this rule: old ties get a last term each, one after the other.
function seedTies(){let n=0;for(let a=0;a<NN;a++)for(let b=a+1;b<NN;b++){const r=R(a,b);if(!S.fac[a].alive||!S.fac[b].alive)continue;
    const last=(from,len)=>{const e=(from||1)+len;return e>S.turn+4?e:S.turn+5+2*n++};
    if(r.married&&r.wedEnds==null)r.wedEnds=last(r.married,TIE.marriage);const k=tieKind(r);if(k&&r.ends==null)r.ends=last(r.since,TIE[k])}
  S.fac.forEach((F,i)=>{if(F.warAt==null)F.warAt=Math.max(1,S.turn-12)+2*i})}

/* ============ restless crowns ============ */
// After four years without a war a court looks for a weak neighbour. It attacks only if it finds one.
const RESTLESS_AFTER=16,CALM=f=>S.turn-(S.fac[f].warAt??1);
const restless=f=>f!==0&&S.fac[f].alive&&lordOf(f)==null&&!anyWar(f)&&CALM(f)>=RESTLESS_AFTER;
// Drastically weaker: less than half the power. Power is the strength of the armies; land adds only a little.
function weakTo(a,b){const x=lordOf(b)??b;return x!==a&&realmPower(a)>12&&realmPower(x)<realmPower(a)*.5}
// In a long peace most courts grow careless: soldiers go home and the gold goes into buildings. A militarist never does, and nobody does
// beside a strong player or an open enemy. This is where weak neighbours come from.
const PEACE_ARMY={militarist:9,turtle:.62,diplomat:.5,economist:.42},CARELESS=6;
function peaceArmy(f){
  const F=S.fac[f],k=PEACE_ARMY[F.strat]*clamp(F.genome?.spend||1,.8,1.3);if(f===0||k>5||CALM(f)<CARELESS||lordOf(f)!=null||restless(f)&&weakNeighbours(f).length)return Infinity;
  let top=0,cap=14;for(const O of S.fac){const o=O.id;if(!O.alive||o===f||!bordering(f,o))continue;if(R(f,o).score<=-20||hasCause(f,o))return Infinity;
    top=Math.max(top,realmPower(o));if(o===0)cap=Math.max(cap,realmPower(0)*(Dz().war<1?1.2:.95))}
  return Math.max(cap,top*k);
}
function aiStandDown(f){
  if(facPower(f)<=peaceArmy(f))return false;const F=S.fac[f],home=capitalOf(f);let n=Math.max(1,Math.round(cnt(unitsOf(f))*.06));
  for(const a of S.armies.filter(a=>a.f===f&&cnt(a.u)>(a.p===home?6:2)).sort((x,y)=>cnt(y.u)-cnt(x.u)))for(const t of['inf','cav','mil'])while(n>0&&a.u[t]>1){a.u[t]--;n--;if(F.pop<F.popCap)F.pop++}
  return true;
}
const weakNeighbours=f=>S.fac.filter(O=>O.alive&&O.id!==f&&!sameRealm(f,O.id)&&bordering(f,O.id)&&weakTo(f,O.id)).map(O=>O.id);
function aiRestless(f){
  if(!restless(f)||S.turn<Dz().warFrom)return false;const F=S.fac[f];
  const o=weakNeighbours(f).filter(o=>!TREATIES.includes(R(f,o).st)&&!married(f,o)&&R(f,o).score<30&&warOdds(f,o)>1.5).sort((a,b)=>warOdds(f,b)-warOdds(f,a))[0];
  if(o==null)return false;
  // The player hears of it one season before it can happen.
  if(o===0&&!(S.turn-(F.eyed??-99)<=6)){F.eyed=S.turn;log(`${F.name} has had no war for years and looks at your weak army.`,true);return false}
  if(o===0&&F.eyed===S.turn||Math.random()>.4)return false;
  if(o===0&&threatenPlayer(f))return true;
  const r=R(f,o);if(r.trade){r.trade=false;log(`${F.name} closes its trade road to ${fname(o)}.`,o===0)}
  return declareWar(f,o);
}
function tickCalm(){for(const F of S.fac)if(F.alive&&anyWar(F.id))F.warAt=S.turn}

/* ============ uprisings ============ */
// Gold and muskets for the people of a land across the border. They rise against a weak crown and hold the land for two seasons.
const RISE_WAIT=8,RISE_HOLD=2,RISE_SEEN=1/3,RISE_HIGH=65,RISE_LOW=40;
const riseMen=p=>{const t=T(p);return clamp(2*G.size[p]+(['village','town','city'].includes(t.b)?1:0)-(G.size[p]>2?1:0),2,6)};
function riseCost(p){const n=150+62.5*(riseMen(p)-2);return Math.round(n*(wallsOf(T(p))?1.5:1)/5)*5}
const rebelsAt=p=>T(p)?.rise||null;
// Lands of crown o that border crown f and could rise at all.
const riseLand=(f,p)=>{const t=T(p);return real(t.o)&&t.o!==f&&!t.rise&&t.b!=='capital'&&t.t!=='water'&&!S.fac.some(F=>F.recovery?.p===p||F.recovery?.refuge===p)&&nbrs(p).some(q=>T(q).o===f)};
const coldTo=(f,o)=>!sameRealm(f,o)&&!married(f,o)&&(atWar(f,o)||R(f,o).st==='neutral'&&R(f,o).score<10);
// Why it cannot be done now: null when the land is no case for it at all, '' when it can.
function riseWhy(f,p){
  if(!riseLand(f,p))return null;const o=T(p).o,F=S.fac[f],wait=(F.sparked??-99)+RISE_WAIT-S.turn;
  if(!coldTo(f,o)||!weakTo(f,o))return null;
  if(wait>0)return `Wait ${seasonsText(wait)}`;const a=armyAt(p);if(a)return a.f===o?'Their army is there':'An army is there';
  const miss=riseCost(p)-F.gold;return miss>0?`Need ${miss} more gold`:'';
}
const riseFate=popl=>popl>=RISE_HIGH?'join':popl>=RISE_LOW?'ward':'free';
const riseFateText=popl=>({join:'the land joins you',ward:'it becomes a free city under your protection',free:'it goes free and owes you nothing'})[riseFate(popl)];
function spark(f,p){
  if(riseWhy(f,p)!=='')return false;const t=T(p),o=t.o,F=S.fac[f],n=riseMen(p);F.gold-=riseCost(p);F.sparked=S.turn;
  loseRecruitment(p,o);loseConstruction(p,o);if(t.was==null)t.was=o;t.o=CITYF;
  // The crown it rises against gets two seasons to answer, whoever's turn it was.
  t.rise={by:f,from:o,n,until:S.turn+RISE_HOLD+(f===0?0:1)};delete t.grow;
  log(`Uprising in ${placeName(p)}! ${n} militia take up arms against ${fname(o)}${wallsOf(t)?' behind its walls':''}.`,f===0||o===0);if(f===0)campaignEffect(p,'Uprising!');
  if(Math.random()<RISE_SEEN){t.rise.seen=true;addRel(f,o,-25,'sparked');if(!atWar(f,o))giveCause(o,f,'sparked');feel(f,'caught',-6);
    for(const X of S.fac)if(X.alive&&X.id!==f&&X.id!==o)addRel(f,X.id,-4,'sparked');
    log(f===0?`${fname(o)} found your gold among the rebels. It now has a cause for war.`:`The rebels were paid by ${fname(f)}.${o===0?' You now have a cause for war.':''}`,f===0||o===0);return'seen'}
  return true;
}
function endRising(p,o){const t=T(p);delete t.rise;t.o=o;if(t.was===o)delete t.was}
function crushRising(f,p){const t=T(p),x=t.rise;endRising(p,S.fac[x.from].alive?x.from:f);log(`${cap1(fname(f))} puts down the uprising in ${placeName(p)}.`,x.by===0||x.from===0)}
// The free city that grows out of an uprising keeps its name and its own guard.
function foundCity(p,f,n){
  const t=T(p),name=placeName(p);let c=cityAt(p);
  if(!c){S.construction=(S.construction||[]).filter(q=>q.p!==p);if(BLD[t.b])(t.x=t.x||[]).push({b:t.b,level:t.level||1});t.b='city';t.level=1;
    c={p,name,rel:Array(NN).fill(0),patron:null,war:Array(NN).fill(false),trade:Array(NN).fill(false),improved:Array(NN).fill(0)};S.cities.push(c);fillCity(c,Object.keys(MINDS)[p%4])}
  c.war=Array(NN).fill(false);c.league=false;c.unrest=null;c.g={...zeroU(),mil:n,inf:1,art:1};t.o=null;delete t.rise;
  if(f!=null){c.patron=null;c.rel[f]=Math.max(c.rel[f],55);cityPatron(c,f)}else c.patron=null;return c;
}
function tickRisings(){
  S.prov.forEach((t,p)=>{const x=t.rise;if(!x||S.turn<x.until&&S.fac[x.from].alive)return;
    const by=S.fac[x.by],name=placeName(p),fate=by.alive?riseFate(by.popl):'free',mine=x.by===0||x.from===0;
    if(fate==='join'){endRising(p,x.by);if(t.was==null)t.was=x.from;feel(x.by,'joined',4,name);feel(x.from,'land',-3,name);log(`The uprising has won. ${name} joins ${fname(x.by)}.`,mine)}
    else if(fate==='ward'&&lordOf(x.by)==null){feel(x.from,'land',-3,name);log(`The uprising has won. ${name} is a free city now.`,mine);foundCity(p,x.by,x.n)}
    else{feel(x.from,'land',-3,name);if(cityAt(p))foundCity(p,null,x.n);else{delete t.rise;t.o=null}log(`The uprising has won. ${name} is free and belongs to nobody.`,mine)}
    if(x.by===0)campaignEffect(p,fate==='join'?'Joins you':fate==='ward'?'Free city':'Free')});
}
// A rival pays for an uprising only when the player has become drastically weak.
function aiSpark(f){
  const F=S.fac[f];if(f===0||!S.fac[0].alive||lordOf(f)!=null||S.turn<Dz().warFrom||F.gold<200||!coldTo(f,0)||!weakTo(f,0)||S.prov.some(t=>t.rise?.from===0)||Math.random()>.2)return false;
  const mine=S.armies.filter(a=>a.f===0),far=p=>Math.min(9,...mine.map(a=>hop(a.p,p)));
  const p=S.prov.map((t,i)=>i).filter(i=>T(i).o===0&&riseWhy(f,i)==='').sort((a,b)=>far(b)-far(a)||G.size[b]-G.size[a])[0];return p!=null&&!!spark(f,p);
}
function riseHtml(p){
  const x=rebelsAt(p);
  if(x){const left=Math.max(0,x.until-S.turn),end=x.by===0?`In ${seasonsText(Math.max(1,left))} ${riseFateText(S.fac[0].popl)}.`:x.from===0?`Take it back within ${seasonsText(Math.max(1,left))}.`:'';
    return `<div class="sec"><div class="fine">${x.n} militia rose against ${x.from===0?'you':esc(fname(x.from))}. ${end}</div></div>`}
  const why=riseWhy(0,p);if(why==null)return'';
  const cost=riseCost(p),n=riseMen(p),sure=UI.confirm==='rise'+p,popl=S.fac[0].popl;
  return `<div class="sec rising"><button class="btn ${why?'off':sure?'red':''}" data-act="rise" data-p="${p}" ${why?`data-why="Uprising: ${esc(why[0].toLowerCase()+why.slice(1))}."`:''}>${sure?'Confirm uprising':'Spark an uprising'} · ${why||cost+' gold'}</button>
    <div class="fine">${n} militia rise${wallsOf(T(p))?' behind walls':''}. If they hold ${RISE_HOLD} seasons, ${riseFateText(popl)} (popularity ${popl}).${sure?' One time in three they find out who paid.':''}</div></div>`}
