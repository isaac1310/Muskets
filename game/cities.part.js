/* ============ city states: free cities that think for themselves ============ */
const MINDS={
  trader:{n:'Merchant city',d:'Lives from trade. Rich, with a small guard.',cap:{inf:4,mil:4,art:2},gold:7,ask:10,sway:0},
  proud:{n:'Fortress city',d:'Trusts its walls and keeps a large guard. Slow to ask for help.',cap:{inf:6,mil:5,art:3},gold:5,ask:30,sway:0},
  schemer:{n:'Scheming city',d:'Plays the crowns against each other and leaves its protector for a better friend.',cap:{inf:5,mil:4,art:2},gold:6,ask:10,sway:1},
  loyal:{n:'Faithful city',d:'Never forgets a friend or an enemy. Sends volunteers to those it loves.',cap:{inf:5,mil:5,art:2},gold:5,ask:15,sway:0}};
const CITY_GUARD=()=>({...zeroU(),inf:3,mil:3,art:1});
// Older saves and new maps both pass through here.
function fillCity(c,mind){
  c.mind=c.mind||mind;c.g=c.g||CITY_GUARD();c.gold=c.gold??20;c.league=!!c.league;c.grudge=c.grudge||Array(NN).fill(0);
  c.aff=c.aff||Array.from({length:NN},()=>Math.floor(Math.random()*13));c.ban=c.ban||Array(NN).fill(0);c.last=c.last||{};c.warTurn=c.warTurn||{};return c;
}
function fillCities(){const kinds=Object.keys(MINDS),k0=(S.seed>>>0||0)%4;S.cities.forEach((c,i)=>fillCity(c,kinds[(i+k0)%4]))}
const cityFree=c=>T(c.p).o==null,cityAlone=c=>cityFree(c)&&c.patron==null;
const mindOf=c=>MINDS[c.mind]||MINDS.trader;
const guardPower=c=>strength(c.g||CITY_GUARD(),GENERIC);
const leagueOf=c=>c.league?S.cities.filter(o=>o.league&&cityAlone(o)):[c];
function cityReady(c,key,wait){if(S.turn-(c.last[key]??-99)<wait)return false;c.last[key]=S.turn;return true}
function cityGrudge(c,f,n){if(real(f))c.grudge[f]=clamp((c.grudge[f]||0)+n*(c.mind==='loyal'?1.5:1),0,80)}

/* What a city sees around it. */
function cityThreat(c){
  let best=null;for(const F of S.fac){const f=F.id;if(!F.alive||c.patron!=null&&sameRealm(f,c.patron))continue;
    const war=c.war[f]&&c.patron==null||c.patron!=null&&atWar(f,c.patron);
    const near=S.armies.some(a=>a.f===f&&hop(a.p,c.p)<=2&&armyStr(a)>guardPower(c)*.7);
    const d=(war?2:0)+(near?1:0)+(leader()===f?.7:0)+c.grudge[f]/30-c.rel[f]/40;
    if(!best||d>best.d)best={f,d}}
  return best&&best.d>=1?best:null;
}
// Goodwill a crown deserves. Presents lift it for a while; trade, common enemies and good conduct keep it.
function cityTarget(c,f){
  const th=c.threat;return clamp((c.aff[f]||0)+(c.trade[f]?c.mind==='trader'?35:25:0)+(th!=null&&th!==f&&atWar(f,th)?15:0)-(leader()===f?10:0)-c.grudge[f],0,60);
}
function cityMood(c){
  if(!cityFree(c))return `Occupied by ${fname(T(c.p).o)}.`;const wars=S.fac.filter(F=>F.alive&&c.war[F.id]&&c.patron==null).map(F=>fname(F.id)),mates=leagueOf(c).filter(o=>o!==c).map(o=>o.name),s=[];
  if(c.patron!=null)s.push(`Protected by ${c.patron===0?'you':fname(c.patron)}.`);
  if(wars.length)s.push(`At war with ${wars.join(', ')}.`);else if(c.threat!=null&&S.fac[c.threat].alive)s.push(c.threat===0?'It fears you.':`It fears ${fname(c.threat)}.`);
  if(c.league&&mates.length)s.push(`In the City League with ${mates.join(', ')}: attack one and you fight them all.`);
  if(c.pledge?.f===0&&S.turn<c.pledge.until)s.push(`It paid you to keep fighting ${fname(c.pledge.x)} for ${c.pledge.until-S.turn} more season${c.pledge.until-S.turn===1?'':'s'}.`);
  return s.join(' ')||'It wants peace and open roads.';
}
const guardText=c=>lossStr(c.g);

/* Things that happen between a city and a crown. */
function cityPatron(c,f){
  for(let x=0;x<NN;x++)if(c.war[x]){c.war[x]=false;if(x!==f&&S.fac[x].alive){addRel(x,f,-15);if(x===0)S.report.push(`${c.name} is now protected by ${fname(f)}. To attack it you must fight ${fname(f)}.`)}}
  c.patron=f;c.patronSince=S.turn;c.league=false;c.rel[f]=Math.max(c.rel[f],30);log(`The free city of ${c.name} places itself under the protection of ${fname(f)}.`,true);return true;
}
function cityEndWar(c,f,gold=0){
  for(const o of leagueOf(c))if(o.war[f]){o.war[f]=false;o.rel[f]=Math.max(o.rel[f],5)}c.war[f]=false;c.rel[f]=Math.max(c.rel[f],5);
  if(gold){c.gold-=gold;S.fac[f].gold+=gold}
  log(`${cap1(fname(f))} makes peace with the free city of ${c.name}${c.league&&leagueOf(c).length>1?' and its league':''}${gold?`, which pays ${gold} gold`:''}.`,f===0);
}
const cityPeacePrice=(f,c)=>25+10*leagueOf(c).filter(o=>o!==c&&o.war[f]).length;
function leagueAnswers(c,f){
  const mates=leagueOf(c).filter(o=>o!==c&&!o.war[f]);if(!mates.length)return;
  for(const o of mates){o.war[f]=true;o.warTurn[f]=S.turn;o.rel[f]=0;o.trade[f]=false;cityGrudge(o,f,10);if(o.g.inf>2){o.g.inf--;c.g.inf++}}
  log(`The City League stands by ${c.name}: ${mates.map(o=>o.name).join(', ')} go to war with ${fname(f)} and send troops.`,true);
}
function sendTroops(f,u){
  const cap=capitalOf(f);if(cap<0)return false;let a=armyAt(cap);if(a&&a.f!==f)return false;
  if(!a){a={id:S.nextId++,f,p:cap,u:zeroU(),mv:0,gen:null};S.armies.push(a);armyRecord(a)}mixArmy(a,{...zeroU(),...u});for(const k of UT)a.u[k]+=u[k]||0;return true;
}
function cityReport(c,x){let n=0;for(const a of S.armies)if(a.f===x){(S.intel||(S.intel={}))[a.id]={f:a.f,p:a.p,turn:S.turn,u:{...a.u},strength:Math.round(armyStr(a))};n++}return n}

/* What a crown can ask of a city. The same rules serve the player and the rivals. */
const CITY_ASKS={
  trade:{n:'Open a trade road',d:()=>'2 to 6 gold each season while the road is safe.',need:()=>20},
  protect:{n:'Take it under protection',d:()=>'It pays you 3 gold a season. Attacking it means war with you.',need:f=>protectNeed(f)},
  guards:{n:'Hire its guards',d:()=>'2 battalions of infantry march to your capital now. No people needed.',need:()=>30,gold:40},
  news:{n:'Ask for news',x:true,d:x=>`Its merchants report every army of ${fname(x)}.`,need:()=>25,gold:10},
  embargo:{n:'Ask it to stop trading',x:true,d:x=>`It closes its road to ${fname(x)} for 8 seasons. Costs 15 goodwill.`,need:()=>45},
  gold:{n:'Ask for gold',d:(x,c)=>`About ${Math.min(40,Math.floor(c.gold/2))} gold. Costs 25 goodwill.`,need:()=>55}};
function cityAnswer(f,c,key,x){
  const A=CITY_ASKS[key],no=why=>({ok:false,why}),need=A.need(f);
  if(!cityPeaceful(f,c))return no('You are at war.');
  if(key==='trade'&&c.trade[f])return no('Your road is already open.');
  if(key==='protect'&&c.patron!=null)return no(c.patron===f?'Already yours to protect.':`${fname(c.patron)} protects it.`);
  if(key==='protect'&&c.league&&c.threat==null)return no('The City League keeps it safe.');
  if(key==='embargo'&&!c.trade[x])return no(`It does not trade with ${fname(x)}.`);
  if(key==='embargo'&&c.patron===x)return no('It will not turn on its protector.');
  if(c.rel[f]<need)return no(`Needs ${need} goodwill. You have ${c.rel[f]}.`);
  if(key==='trade'&&c.ban[f]>S.turn)return no('It has closed its gates to your traders for now.');
  if(key==='trade'&&!landRoute(capitalOf(f),c.p))return no('There is no land road.');
  if(key==='guards'&&c.g.inf<4)return no('It needs every guard itself.');
  if(key==='gold'&&c.gold<20)return no('Its treasury is almost empty.');
  if(['guards','news','embargo','gold'].includes(key)&&c.asked?.[f]===S.turn)return no('One favour each season.');
  if(A.gold&&S.fac[f].gold<A.gold)return no(`Costs ${A.gold} gold.`);
  return{ok:true,why:A.gold?`${A.gold} gold`:'It agrees.'};
}
function cityFavour(f,c,key,x){
  if(!cityAnswer(f,c,key,x).ok)return false;const F=S.fac[f],A=CITY_ASKS[key];
  if(key==='trade')return cityTrade(f,c);if(key==='protect')return cityProtect(f,c);
  if(key==='guards'&&!sendTroops(f,{inf:2}))return false;
  if(A.gold){F.gold-=A.gold;c.gold+=A.gold}(c.asked||(c.asked={}))[f]=S.turn;
  if(key==='guards'){c.g.inf-=2;log(`${c.name} lends ${fname(f)} two battalions of its guard.`,false)}
  if(key==='news'){c.rel[f]-=3;const n=cityReport(c,x);if(f===0)log(`Merchants of ${c.name} report on ${n} arm${n===1?'y':'ies'} of ${fname(x)}. Tap them on the map to read the report.`)}
  if(key==='embargo'){c.rel[f]-=15;c.trade[x]=false;c.ban[x]=S.turn+8;addRel(x,f,-10);log(`${c.name} closes its trade road to ${fname(x)} at the request of ${fname(f)}.`,x===0)}
  if(key==='gold'){const n=Math.min(40,Math.floor(c.gold/2));c.rel[f]-=25;c.gold-=n;F.gold+=n;log(`${c.name} lends its friend ${fname(f)} ${n} gold.`)}
  return true;
}

/* A city's own turn, once each season. */
function cityMail(type,c,extra){if(S.inbox.some(m=>m.from===100+S.cities.indexOf(c)))return;S.inbox.push({type,city:S.cities.indexOf(c),from:100+S.cities.indexOf(c),...extra})}
function cityTurn(c){
  if(!cityFree(c)){c.league=false;return}
  const M_=mindOf(c),cap=M_.cap,th=cityThreat(c);c.threat=th?th.f:null;
  // Money and guards
  c.gold=Math.min(250,c.gold+M_.gold+2*c.trade.filter((t,f)=>t&&S.fac[f].alive).length-(c.patron!=null?3:0)-(season()===3?2:0));
  for(let k=th?2:1;k--;){const want=[['inf',14],['art',30],['mil',8]].filter(([u,g])=>c.g[u]<cap[u]&&c.gold>=g+(th?0:25)).sort((a,b)=>c.g[a[0]]/cap[a[0]]-c.g[b[0]]/cap[b[0]])[0];if(want){c.g[want[0]]++;c.gold-=want[1]}}
  // Memory
  for(let f=0;f<NN;f++){if(c.grudge[f]>0&&S.turn%(c.mind==='loyal'?3:1)===0)c.grudge[f]--;
    if(c.war[f]&&!S.fac[f].alive)c.war[f]=false;
    const gap=cityTarget(c,f)-c.rel[f];if(gap&&!(c.war[f]&&gap>0))c.rel[f]=clamp(c.rel[f]+(gap>0?1:c.patron===f?-2:-1),0,100)}
  if(c.pledge&&c.pledge.until>S.turn&&S.fac[c.pledge.x].alive&&!atWar(c.pledge.f,c.pledge.x)){const {f,x}=c.pledge;c.rel[f]=Math.max(0,c.rel[f]-25);cityGrudge(c,f,15);log(`${c.name} paid ${fname(f)} to fight ${fname(x)} and feels cheated by the peace.`,f===0);c.pledge=null}
  if(c.pledge&&c.pledge.until<=S.turn)c.pledge=null;
  // Protector
  if(c.patron!=null){
    const p=c.patron;if(!S.fac[p].alive){c.patron=null}
    else if(c.rel[p]<15){log(`${c.name} feels neglected and leaves the protection of ${fname(p)}.`,p===0);c.patron=null}
    else if(c.mind==='proud'&&!th&&S.turn-(c.patronSince??S.turn)>=10&&cityReady(c,'sway',10)){log(`${c.name} feels safe again and thanks ${fname(p)}. It stands alone once more.`,p===0);c.patron=null}
    else if(M_.sway){const o=S.fac.filter(F=>F.alive&&F.id!==p&&!atWar(F.id,p)&&c.rel[F.id]>=40&&c.rel[F.id]>c.rel[p]+15).sort((a,b)=>c.rel[b.id]-c.rel[a.id])[0];
      if(o&&cityReady(c,'sway',10)){log(`${c.name} leaves the protection of ${fname(p)} for a better friend.`,p===0);addRel(p,o.id,-10);if(o.id===0){c.patron=null;cityMail('cprotect',c,{x:null})}else cityPatron(c,o.id)}}
  }
  if(c.patron==null&&th){
    // Ask the strongest friend for protection, or close ranks with other cities
    const need=M_.ask,friends=S.fac.filter(F=>F.alive&&F.id!==th.f&&!c.war[F.id]&&!sameRealm(F.id,th.f)&&lordOf(F.id)==null&&c.rel[F.id]>=need).map(F=>[c.rel[F.id]+Math.min(40,25*realmPower(F.id)/(realmPower(th.f)||1))+(hop(capitalOf(F.id),c.p)<=4?10:0),F.id]).sort((a,b)=>b[0]-a[0]);
    // Proud and faithful cities trust other cities first; merchants and schemers look for a crown.
    const banded=c.mind==='proud'||c.mind==='loyal',lone=!S.cities.some(o=>o!==c&&cityAlone(o));
    if(friends.length&&th.d>=(c.league?3:banded&&!lone?2.4:1.3)&&cityReady(c,'protect',5)){const f=friends[0][1];
      if(f===0)cityMail('cprotect',c,{x:th.f});else if(aiGuardsCity(f,c,th.f))cityPatron(c,f)}
    if(c.patron==null&&!c.league&&Math.random()<(c.mind==='schemer'?.12:banded?.6:.3)){
      const mates=S.cities.filter(o=>o!==c&&cityAlone(o)),in_=mates.filter(o=>o.league);
      const mate=in_[0]||mates.filter(o=>o.mind!=='schemer'||o.threat!=null).sort((a,b)=>hop(a.p,c.p)-hop(b.p,c.p))[0];
      if(mate){const fresh=!mate.league;c.league=mate.league=true;log(fresh?`${c.name} and ${mate.name} found a City League. An attack on one is an attack on all.`:`${c.name} joins the City League.`,true);
        for(const [a,b] of [[c,mate],[mate,c]])for(let f=0;f<NN;f++)if(a.war[f]&&!b.war[f])leagueAnswers(a,f)}}
  }
  if(c.league&&(leagueOf(c).length<2||c.mind==='schemer'&&!th&&Math.random()<.04)){c.league=false;log(`${c.name} leaves the City League.`)}
  if(c.patron==null)for(const F of S.fac){const f=F.id;if(!c.war[f]||!F.alive)continue;const age=S.turn-(c.warTurn[f]??S.turn),pay=Math.floor(Math.min(40,c.gold)/5)*5;
    if((guardPower(c)<strength(CITY_GUARD(),GENERIC)*.7||age>=8)&&cityReady(c,'peace',4)){if(f===0)cityMail('cpeace',c,{gold:pay});else if(pay>=20&&Math.random()<.6||age>=12)cityEndWar(c,f,pay)}}
  // Gold for the enemies of its enemy
  if(th&&th.d>=1.5&&c.gold>=45){const b=S.fac.filter(F=>F.alive&&atWar(F.id,th.f)&&!c.war[F.id]&&c.patron!==F.id&&c.rel[F.id]>=5).sort((a,b)=>c.rel[b.id]-c.rel[a.id])[0];
    if(b&&cityReady(c,'fund',6)){if(b.id===0)cityMail('cfund',c,{gold:25,x:th.f});else{c.gold-=25;b.gold+=25;c.rel[b.id]=Math.min(100,c.rel[b.id]+8);c.pledge={f:b.id,x:th.f,until:S.turn+6};log(`${c.name} pays ${fname(b.id)} 25 gold to keep fighting ${fname(th.f)}.`,th.f===0)}}}
  // Friends: trade, news and volunteers
  if(!c.trade[0]&&canCityTrade(0,c)&&Math.random()<(c.mind==='trader'?.5:.2)&&cityReady(c,'offer',8))cityMail('ctrade',c);
  if((c.rel[0]>=40||c.patron===0)&&!c.war[0]&&S.fac[0].alive){const x=S.fac.filter(F=>F.id&&F.alive&&(atWar(0,F.id)||bordering(0,F.id)&&!allied(0,F.id))).sort((a,b)=>(atWar(0,b.id)?1:0)-(atWar(0,a.id)?1:0)||facPower(b.id)-facPower(a.id))[0];
    if(x&&S.turn-(S.newsTurn??-9)>=3&&cityReady(c,'news',6)){S.newsTurn=S.turn;const n=cityReport(c,x.id),plan=!atWar(0,x.id)&&x.ai&&preyOf(x.id)===0;log(`News from ${c.name}: ${n} arm${n===1?'y':'ies'} of ${fname(x.id)} seen and counted.${plan?` Its court speaks of you as an easy target.`:''}`,plan)}}
  if(c.mind==='loyal'&&c.g.inf>3){const f=S.fac.filter(F=>F.alive&&c.rel[F.id]>=60&&anyWar(F.id)).sort((a,b)=>c.rel[b.id]-c.rel[a.id])[0];if(f&&cityReady(c,'help',10)&&sendTroops(f.id,{inf:1})){c.g.inf--;log(`${c.name} sends a battalion of volunteers to help ${fname(f.id)}.`,f.id===0)}}
}
function citiesTurn(){S.cities.forEach(cityTurn)}

/* Letters from cities */
function cityLetter(m){const c=S.cities[m.city],n=c.name;
  if(m.type==='cprotect')return m.x!=null?`${n} fears ${fname(m.x)} and asks for your protection. It would pay you 3 gold a season. Attacking it would mean war with you.`:`${n} has left its old protector and wants yours. It would pay you 3 gold a season.`;
  if(m.type==='ctrade')return `${n} offers to open a trade road with you. It pays 2 to 6 gold each season while the road is safe.`;
  if(m.type==='cpeace')return `${n} asks you to end the war${m.gold?` and offers ${m.gold} gold`:''}.${leagueOf(c).filter(o=>o.war[0]).length>1?' Peace would cover its whole league.':''}`;
  return `${n} offers you ${m.gold} gold to keep fighting ${fname(m.x)} for 6 more seasons. If you make peace before that, it will feel cheated.`}
function validLetter(m){const c=S.cities[m.city];if(!c||!cityFree(c))return false;if(m.gold)m.gold=Math.min(m.gold,Math.floor(c.gold));
  if(m.type==='cprotect')return c.patron==null&&!c.war[0]&&(m.x==null||S.fac[m.x].alive);if(m.type==='ctrade')return canCityTrade(0,c);if(m.type==='cpeace')return !!c.war[0]&&c.patron==null;
  return m.type==='cfund'&&m.gold>0&&!c.war[0]&&atWar(0,m.x)}
function answerLetter(m,yes){const c=S.cities[m.city];
  if(!yes){if(m.type!=='cpeace')c.rel[0]=Math.max(0,c.rel[0]-(m.type==='cprotect'?8:2));return}
  if(m.type==='cprotect')cityPatron(c,0);else if(m.type==='ctrade')cityTrade(0,c);else if(m.type==='cpeace')cityEndWar(c,0,m.gold||0);
  else{c.gold-=m.gold;S.fac[0].gold+=m.gold;c.rel[0]=Math.min(100,c.rel[0]+8);c.pledge={f:0,x:m.x,until:S.turn+6};log(`${c.name} pays you ${m.gold} gold to keep fighting ${fname(m.x)}.`,true)}}

/* Rival crowns and the cities */
function aiGuardsCity(f,c,x){const A=S.fac[f];return atWar(f,x)||realmPower(f)>realmPower(x)*(A.strat==='diplomat'?.55:A.strat==='militarist'?.7:.85)}
function aiCities(f){
  const F=S.fac[f],g=F.genome;if(S.turn%2!==f%2)return;const kind=F.strat==='economist'||F.strat==='diplomat',cap=capitalOf(f);
  const near=c=>S.prov.some((t,i)=>t.o===f&&hop(i,c.p)<=3),free=S.cities.filter(cityAlone),calm=free.filter(c=>!c.war[f]);
  for(const c of S.cities)if(c.patron===f&&cityFree(c)&&c.rel[f]<28&&F.gold>40){if(!cityFavour(f,c,'trade'))improveRelations(f,c,true)}
  // Court the most useful city: near, already friendly, guarded by a league or worth protecting
  const want=calm.map(c=>[c.rel[f]+(near(c)?15:0)+(c.trade[f]?-10:0)+(c.league?8:0)-c.grudge[f],c]).sort((a,b)=>b[0]-a[0])[0]?.[1];
  if(want&&F.gold>(kind?70:160)&&(kind||g.trade>1.1||want.league)){if(F.gold>110)cityGift(f,want);else improveRelations(f,want,true);cityFavour(f,want,'trade');if(kind&&near(want)&&S.cities.filter(c=>c.patron===f).length<2)cityFavour(f,want,'protect')}
  if(anyWar(f)){const c=S.cities.find(c=>cityFree(c)&&c.rel[f]>=30);if(c){const x=S.fac.find(O=>O.alive&&atWar(f,O.id)&&c.trade[O.id]);if(x&&c.rel[f]>=45)cityFavour(f,c,'embargo',x.id);else if(F.gold>90)cityFavour(f,c,'guards')}}
  for(const c of free)if(c.war[f]&&S.turn-(c.warTurn[f]??0)>16&&F.gold>60)cityPeace(f,c);
  // Storm a city only when its guard, its league and its friends make it worth the price
  if((F.strat==='militarist'||g.expand>1.15)&&!free.some(c=>c.war[f])&&!(anyWar(f)&&F.strat!=='militarist')){
    const pw=armyPower(f),cost=c=>guardPower(c)*2.2+leagueOf(c).filter(o=>o!==c).reduce((n,o)=>n+guardPower(o)*.35,0);
    const c=calm.filter(c=>near(c)&&c.rel[f]<35&&pw>cost(c)).sort((a,b)=>cost(a)-cost(b))[0];
    if(c&&Math.random()<.2)cityWar(f,c)}
}

/* Screens */
function cityMeter(c){return `<div class="meter"><i style="width:${c.rel[0]}%;background:var(--brass)"></i></div><div class="fine">${relWord2(c.rel[0])} · goodwill ${c.rel[0]} of 100${c.patron===0?' · leaves you below 15':''}</div>`}
const relWord2=n=>n<10?'Distant':n<25?'Polite':n<45?'Friendly':n<70?'Warm':'Devoted';
function cityButtons(c,i){
  const P=S.fac[0],b=[];if(c.war[0]&&c.patron==null){const n=cityPeacePrice(0,c);return `<button class="btn sm brass" data-act="cpeace" data-c="${i}" ${P.gold>=n?'':'disabled'}>Make peace · ${n} gold</button>`}
  if(!cityPeaceful(0,c))return '';
  b.push(`<button class="btn sm brass" data-act="ctalk" data-c="${i}">Talks and favours…</button>`);
  b.push(`<button class="btn sm" data-act="cimprove" data-c="${i}" ${canImproveRelations(0,c,true)?'':'disabled'}>${c.improved?.[0]===S.turn?'Envoy returns next season':`Envoy · 10 gold · +${cityEnvoyGain(0,c)}`}</button>`);
  b.push(`<button class="btn sm" data-act="cgift" data-c="${i}" ${c.gifted?.[0]===S.turn||P.gold<25?'disabled':''}>${c.gifted?.[0]===S.turn?'Gift sent this season':`Gift · 25 gold · +${cityGiftGain(0,c)}`}</button>`);
  if(c.trade[0])b.push(`<button class="btn sm" data-act="ctradeend" data-c="${i}">End trade pact</button>`);
  return b.join('');
}
function cityCard(c,i){
  if(!cityFree(c))return`<div class="rival"><div class="rhead"><b>${c.name}</b><span class="spacer"></span><span class="pill st-neutral">Held by ${fname(T(c.p).o)}</span></div></div>`;
  const warB=c.patron==null&&!c.war[0]?`<button class="btn sm red" data-act="cwar" data-c="${i}">${UI.confirm==='cwar'+i?(leagueOf(c).length>1?'Confirm war on the whole league':'Confirm war on '+c.name):'Declare war'}</button>`:'';
  return`<div class="rival"><div class="rhead"><span class="sw" style="background:${CITYNAT.col}"></span><div><b>${c.name}</b><div class="fine">${mindOf(c).n}</div></div><span class="spacer"></span>${c.trade[0]?'<span class="pill st-trade">Trade pact</span>':''}${c.war[0]&&c.patron==null?'<span class="pill st-war">At war with you</span>':c.patron!=null?`<span class="pill st-alliance">Protected by ${c.patron===0?'you':fname(c.patron)}</span>`:c.league?'<span class="pill st-peace">City League</span>':'<span class="pill st-neutral">Independent</span>'}</div>
    <p>${esc(cityMood(c))}</p>${c.war[0]?'':cityMeter(c)}${c.trade[0]?`<p class="note">Trade pact · ${!cityPeaceful(0,c)?'suspended by war':routes().find(r=>r.city===c.p&&r.a===0)?.blocked?'caravans raided':'2–6 gold each season while the road is open'}</p>`:''}
    <div class="row">${cityButtons(c,i)}${warB}</div></div>`;
}
function cityTalkHtml(){
  const {i}=UI.city,c=S.cities[i],rivals=S.fac.filter(F=>F.id&&F.alive);if(!rivals.some(F=>F.id===UI.city.x))UI.city.x=(rivals.find(F=>atWar(0,F.id))||rivals[0])?.id;const x=UI.city.x;
  const line=k=>{const A=CITY_ASKS[k],v=cityAnswer(0,c,k,x);return `<button class="opt ask" data-act="cask" data-k="${k}" ${v.ok?'':'disabled'}><b>${A.n}</b><span>${A.d(x,c)}</span><em class="${v.ok?'yes':''}">${v.ok&&A.gold?`Costs ${v.why}`:v.why}</em></button>`};
  return `<h2>${c.name}</h2><p><b>${mindOf(c).n}.</b> ${mindOf(c).d}</p><p>${esc(cityMood(c))}</p>${cityMeter(c)}<div class="fine">Guard: ${guardText(c)} · treasury about ${Math.round(c.gold/10)*10} gold</div>
  <div class="row">${cityButtons(c,i).replace(/<button class="btn sm brass" data-act="ctalk".*?<\/button>/,'')}</div>
  <div class="lbl">Treaties</div>${line('trade')}${line('protect')}<div class="lbl">Favours · one each season</div>${line('guards')}${line('gold')}
  <div class="lbl">About a rival</div><div class="row">${rivals.map(F=>`<button class="btn sm ${F.id===x?'brass':''}" data-act="cabout" data-f="${F.id}">${esc(F.name)}</button>`).join('')}</div>${line('news')}${line('embargo')}<button class="btn" data-act="close">Leave the city</button>`;
}
