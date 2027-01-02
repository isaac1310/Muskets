(()=>{
"use strict";
/* ============ rules ============ */
const CITYF=99;
// The size of the campaign map: how wide and high it is, how many crowns, free cities and villages it holds.
const WORLDS={
  small:{n:'Small',d:'4 crowns. A quick campaign.',w:11,h:13,crowns:4,cities:4,villages:8,slots:[[2,2.4],[9,2.6],[2.2,10.4],[8.8,10.2]]},
  medium:{n:'Medium',d:'6 crowns.',w:14,h:16,crowns:6,cities:6,villages:12,slots:[[7.2,5.6],[1.8,2.4],[2.3,11.6],[9,13.2],[12.4,7],[9.9,1.7]]},
  large:{n:'Large',d:'All 8 crowns. A long war.',w:16,h:20,crowns:8,cities:8,villages:16,slots:[[2,2.4],[8.2,2.1],[13.9,3],[2.6,9],[8.4,8.4],[13.7,10.4],[4.2,16.6],[11.2,17]]}};
let WORLD=WORLDS.medium,MW=14,MH=16,NN=6;
function setWorld(k){WORLD=WORLDS[k]||WORLDS.medium;MW=WORLD.w;MH=WORLD.h;NN=WORLD.crowns}
const SEASONS=['Spring','Summer','Autumn','Winter'];
const TER={plains:{n:'Plains',def:1,c:'#b7b07c',gold:1.2},forest:{n:'Forest',def:1.2,c:'#72845a',gold:.8},hills:{n:'Hills',def:1.3,c:'#a98c62',gold:1},water:{n:'Lake',def:1,c:'#6f8ea2',gold:0}};
const SIZEN=['','Small','Middling','Large'];
// Each building has one purpose. Discounts add up across the realm, to 30% at most.
const BLD={
  farm:{n:'Farm',cost:20,on:['plains'],d:'People grow faster, half the gold in winter',gold:(sz,t)=>2+(t.r?2:0)},
  sawmill:{n:'Sawmill',cost:20,on:['forest'],d:'All building 10% cheaper',gold:()=>1},
  mine:{n:'Iron mine',cost:30,on:['hills'],d:'Troops and guns 10% cheaper',gold:()=>2},
  market:{n:'Market',cost:45,on:['plains','hills'],d:'Most gold, more with trade',gold:sz=>3+sz},
  house:{n:'Houses',cost:20,on:['plains','forest'],d:'Room for 10 people, 12 with a farm. Militia',gold:()=>0},
  church:{n:'Church',cost:50,on:['plains','forest','hills'],d:'Lifts popularity. Each one more adds less',gold:()=>0},
  barracks:{n:'Barracks',cost:65,on:['plains','forest','hills'],d:'Infantry and dragoons',gold:()=>0},
  foundry:{n:'Cannon foundry',cost:95,on:['plains','hills'],d:'Guns and howitzers',gold:()=>0},
  trench:{n:'Trenches',cost:18,on:['plains','forest','hills'],d:'Your foot fight from cover here',gold:()=>0},
  palisade:{n:'Wooden fort',cost:35,on:['plains','forest','hills'],d:'Log walls and 1 gun',gold:()=>0},
  fort:{n:'Stone fort',cost:70,on:['plains','forest','hills'],d:'Stone walls and 2 guns',gold:()=>0},
};
const UT=['mil','inf','cav','hus','art','how','war'];
const zeroU=()=>({mil:0,inf:0,cav:0,hus:0,art:0,how:0,war:0});
const UNIT={
  mil:{n:'Militia',s:'Militia',cost:3,popularity:2,up:.15,at:['capital','house','town','village','city'],d:'Civilian levy. Costs 2 popularity; fragile under fire'},
  inf:{n:'Line infantry',s:'Infantry',cost:10,up:.3,at:['capital','barracks','town'],d:'Volleys and bayonets. Braced lines resist frontal horse attacks'},
  cav:{n:'Dragoons',s:'Dragoons',cost:20,up:.5,at:['barracks'],d:'Charge or shoot carbines. Ride down guns'},
  hus:{n:'Russian hussars',s:'Hussars',cost:30,up:1,at:[],d:'Mercenary light horse. Fast, deadly to guns'},
  art:{n:'Field guns',s:'Guns',cost:26,up:.5,at:['foundry'],d:'Roundshot and canister beat infantry'},
  war:{n:'Native warriors',s:'Warriors',cost:24,up:.8,at:[],d:'Mercenaries. Masters of the forest, weaker in the open. They can lie in ambush'},
  how:{n:'Howitzers',s:'Howitzers',cost:42,up:.6,at:['foundry'],d:'Travel on a wagon, deploy to fire. Shells wreck walls'},
};
const BUILD_TIME={farm:1,sawmill:1,mine:2,market:2,house:1,church:2,barracks:2,foundry:3,trench:1,palisade:1,fort:2};
const TRAINING={mil:1,inf:2,cav:3,art:3,how:4};
const BASE={mil:1.8,inf:3,cav:4,hus:4.5,art:4,how:3.5,war:2.9};
const BEATS={war:['art','how','mil'],mil:[],inf:['cav','hus','mil'],cav:['art','how','mil'],hus:['art','how','mil'],art:['inf','mil'],how:['mil']};
const BEATEN={war:['cav','hus'],mil:['inf','art','cav','hus'],inf:['art'],cav:['inf'],hus:['inf'],art:['cav','hus'],how:['cav','hus']};
const TAXG=[0,.3,.55,.85],TAXN=['None','Low','Fair','Harsh'];
const NATIONS=[
  {name:'Prussia',col:'#2a4a8c',col2:'#152a57',coat:'#223a6e',facing:'#c9a55c',txt:'#fff',court:'Court of Berlin',
   ruler:{n:'Frederick II',t:'King in Prussia',coat:'#223a6e',sash:'#e0892b',trim:'#c9a55c',wig:'queue'},gens:['Schwerin','Zieten','Seydlitz','Keith','Leopold of Dessau']},
  {name:'Britain',col:'#b8372c',col2:'#7a1f18',coat:'#b3261e',facing:'#2b4c9b',txt:'#fff',court:'Court of St James',
   ruler:{n:'George II',t:'King of Great Britain',coat:'#9b2a22',sash:'#2b4c9b',trim:'#d9b45a',wig:'queue'},gens:['Cumberland','Ligonier','Wolfe','Granby','Stair']},
  {name:'France',col:'#7fb2e0',col2:'#3f74a8',coat:'#8fb9e2',facing:'#b3261e',txt:'#10202e',court:'Court of Versailles',
   ruler:{n:'Louis XV',t:'King of France',coat:'#27336b',sash:'#5b8fd6',trim:'#d9b45a',wig:'full'},gens:['Saxe','Belle-Isle','Broglie','Soubise','Chevert']},
  {name:'Austria',col:'#9a9ea6',col2:'#5d6168',coat:'#e2e1db',facing:'#b3261e',txt:'#16181c',court:'Court of Vienna',
   ruler:{n:'Maria Theresa',t:'Queen of Hungary and Bohemia, Archduchess of Austria',gown:'#d9d4c6',sash:'#b3261e',trim:'#d9b45a',female:true},gens:['Daun','Browne','Laudon','Lacy','Khevenhüller']},
  {name:'Russia',col:'#3f7a3a',col2:'#24491f',coat:'#2f5e2c',facing:'#b3261e',txt:'#fff',court:'Court of St Petersburg',
   ruler:{n:'Elizabeth',t:'Empress of All the Russias',gown:'#c9b27a',sash:'#3a7bd5',trim:'#e0c46a',female:true,crown:true},gens:['Saltykov','Apraksin','Fermor','Rumyantsev','Münnich']},
  {name:'Sweden',col:'#e2b53a',col2:'#2a5aa8',coat:'#2a5aa8',facing:'#e2b53a',txt:'#16223a',court:'Court of Stockholm',
   ruler:{n:'Frederick I',t:'King of Sweden',coat:'#2a5aa8',sash:'#7fb2e0',trim:'#e2b53a',wig:'full'},gens:['Lewenhaupt','Buddenbrock','Ehrensvärd','Lantingshausen','Hamilton']},
  {name:'Spain',col:'#6f4b94',col2:'#432a60',coat:'#ece7d8',facing:'#7b4a9c',txt:'#fff',court:'Court of Madrid',
   ruler:{n:'Philip V',t:'King of Spain',coat:'#5d3a7c',sash:'#c23b36',trim:'#e0c46a',wig:'full'},gens:['Montemar','Gages','Lede','Glimes','Eslava']},
  {name:'Poland',col:'#17b0a2',col2:'#0a5a55',coat:'#147f78',facing:'#f1ebdc',txt:'#04211e',court:'Court of Warsaw',
   ruler:{n:'Augustus III',t:'King of Poland',coat:'#14756f',sash:'#b3263e',trim:'#e0c46a',wig:'queue'},gens:['Rutowski','Poniatowski','Branicki','Potocki','Radziwiłł']},
];
// One small strength for each crown. The troops are the same for all.
const PERKS={
  Prussia:{k:'reload',d:'Infantry reloads faster'},Britain:{k:'volley',d:'Stronger volleys'},France:{k:'charge',d:'Stronger charges'},Austria:{k:'guns',d:'Cheaper cannons'},
  Russia:{k:'levy',d:'Cheaper infantry'},Sweden:{k:'march',d:'Marches faster in battle'},Spain:{k:'firm',d:'Infantry holds longer before it flees'},Poland:{k:'horse',d:'Stronger cavalry'}};
const perkOf=f=>f===CITYF?null:PERKS[NF(f).name]?.k||null;
// Painted figures exist for the first six crowns; the others borrow the nearest coat where no 3D figure can be drawn.
const artIdx=N=>{const i=NATIONS.indexOf(N);return N===CITYNAT?6:i===6?3:i===7?1:Math.max(0,i)};
const REALISTIC_ART=/*__REALISTIC_ART__*/null;
const PORTRAIT_IMAGES=REALISTIC_ART?REALISTIC_ART.portraits.map(uri=>{
  const bytes=Uint8Array.from(atob(uri.slice(uri.indexOf(',')+1)),c=>c.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));
}):null;
const CITYNAT={name:'Free City',col:'#8a5a32',col2:'#5a3a1e',coat:'#6b4a2e',facing:'#e8e0cc',txt:'#fff'};
const CITY_NAMES=['Danzig','Hamburg','Nuremberg','Lübeck','Bremen','Augsburg','Cologne','Geneva'];
const PLACES=['Mollwitz','Chotusitz','Hohenfriedberg','Soor','Kesselsdorf','Lobositz','Kolin','Rossbach','Leuthen','Zorndorf','Hochkirch','Kunersdorf','Minden','Torgau','Liegnitz','Fontenoy','Dettingen','Lauffeld','Krefeld','Bergen','Warburg','Prague','Breslau','Olmütz','Freiberg','Reichenberg','Maxen','Landeshut','Striegau','Burkersdorf','Glatz','Schweidnitz','Neisse','Brieg','Oppeln','Glogau','Crossen','Frankfurt','Küstrin','Stettin','Colberg','Magdeburg','Halle','Leipzig','Dresden','Pirna','Bautzen','Görlitz','Zittau','Kassel','Münster','Wesel','Cleves','Ansbach','Bayreuth','Erfurt','Weimar','Gotha','Fulda','Marburg','Hanau','Mainz','Trier','Worms','Aachen','Bonn','Koblenz','Mannheim','Heidelberg','Speyer','Ulm','Regensburg','Passau','Linz','Brünn','Pressburg','Kaschau','Ofen','Pest','Temesvar','Graz','Laibach','Innsbruck','Salzburg','Eger','Pilsen','Budweis','Königgrätz','Pardubitz','Tabor','Iglau','Troppau','Teschen','Krakau','Posen','Thorn','Elbing','Königsberg','Memel','Tilsit','Riga','Reval','Narva','Pskov','Smolensk','Stralsund','Wismar','Rostock','Schwerin','Lüneburg','Celle','Hanover','Brunswick','Hildesheim','Göttingen','Paderborn','Osnabrück','Emden','Lille','Namur','Liège','Maastricht','Dunkirk','Metz','Nancy','Strasbourg','Colmar','Besançon','Dijon','Reims','Verdun','Sedan','Arras','Ypres','Tournai','Mons','Ostend','Bruges','Ghent','Antwerp','Uppsala','Göteborg','Kalmar','Karlskrona','Malmö','Åbo','Viborg'];
const STRATS={
  militarist:{n:'Militarist',spend:.8,garrison:3,war:1.1,mix:{mil:.05,inf:.4,cav:.3,hus:0,art:.15,how:.1,war:0}},
  economist:{n:'Merchant',spend:.4,garrison:3,war:1.45,mix:{mil:.15,inf:.45,cav:.2,hus:0,art:.15,how:.05,war:0}},
  turtle:{n:'Fortifier',spend:.6,garrison:6,war:1.6,mix:{mil:.15,inf:.4,cav:.1,hus:0,art:.25,how:.1,war:0}},
  diplomat:{n:'Diplomat',spend:.5,garrison:4,war:1.5,mix:{mil:.1,inf:.45,cav:.25,hus:0,art:.15,how:.05,war:0}},
};
const DIFF={
  easy:{n:'Cadet',d:'Rivals arm slowly, avoid war until 1744 and make peace readily. Their brains are raw recruits.',fear:.4,inc:.75,warFrom:16,war:1.15,spend:.7,start:.8,pBonus:60,peace:15,garrison:0,brain:'raw'},
  normal:{n:'Colonel',d:'A fair fight. Rivals attack weaker neighbours, form alliances and gang up on the leader, using brains that keep evolving.',fear:.3,inc:1,warFrom:6,war:1,spend:1,start:1,pBonus:0,peace:0,garrison:0,brain:'evolve'},
  hard:{n:'Field Marshal',d:'Rivals out-earn you, strike from 1740 and play their best evolved brains.',fear:.27,inc:1.25,warFrom:3,war:.85,spend:1.15,start:1.25,pBonus:0,peace:-15,garrison:2,brain:'elite'},
};
const GENES=['agg','spend','fort','expand','trade'];
const GENEN={agg:'Aggression',spend:'War spending',fort:'Fortifying',expand:'Expansion',trade:'Commerce'};
const GEN_COST=60,TOWN_COST=60,TRUCE_LEN=4;
const OPENINGS={
  balanced:{n:'Combined arms',d:'4 infantry, 1 dragoon, 1 militia · 120 gold. A flexible force; marches one province per season.',gold:120,u:{mil:1,inf:4,cav:1,hus:0,art:0,how:0,war:0}},
  mounted:{n:'Cavalry column',d:'3 dragoons · 125 gold. March two provinces while all mounted; no infantry to hold the line and vulnerable to enemy infantry.',gold:125,u:{mil:0,inf:0,cav:3,hus:0,art:0,how:0,war:0}},
  battery:{n:'Gun train',d:'4 infantry, 1 militia, 2 field guns · 88 gold. Early bombardment; no cavalry to pursue or reach enemy guns.',gold:88,u:{mil:1,inf:4,cav:0,hus:0,art:2,how:0,war:0}}
};
/*__DEFAULT_POP__*/const DEFAULT_POP=[];

/* ============ storage (optional, never required) ============ */
const MKEY='musket-crown-memory-v2',SKEY='musket-crown-save-v4',PKEY='musket-crown-prefs-v1';
function load(k){try{const v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return null}}
let WIPED=false;
function store(k,v){if(WIPED)return;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function freshMemory(){return{games:0,aiWins:0,playerWins:0,gen:0,mix:{mil:.1,inf:.4,cav:.25,hus:0,art:.2,how:.05,war:0},firstWar:[],treaties:0,betrayals:0,
  strat:Object.fromEntries(Object.keys(STRATS).map(k=>[k,{n:0,score:0}])),pop:DEFAULT_POP.map(x=>({g:{...x.g},fit:x.fit,n:1}))}}
let M=load(MKEY)||freshMemory();for(const t of UT)if(M.mix[t]==null)M.mix[t]=0;
const GAME_VERSION=/*__VERSION__*/'dev';
const PREFS=Object.assign({watch:'all',sound:true,speed:1,musicVol:65,effectsVol:75},load(PKEY)||{});
if(PREFS.battlePaceVersion!==2){PREFS.speed=1;PREFS.battlePaceVersion=2;store(PKEY,PREFS)}

/* ============ helpers ============ */
let S=null,G=null;
const UI={tab:'tile',part:null,confirm:null,busy:false,headless:false,zoom:1,pick:{nat:0,diff:'normal',opening:'balanced',goal:'land'},deal:null};
const Dz=()=>DIFF[S.diff]||DIFF.normal;
// A practice battle may put any two crowns in the field, whoever leads the campaign.
let PRACTICE_NATS=null;
const NF=f=>f===CITYF?CITYNAT:NATIONS[PRACTICE_NATS?.[f]??S.order[f]];
const T=p=>S.prov[p];
const nbrs=p=>G.nb[p];
const hop=(a,b)=>G.hop[a][b];
const armyAt=p=>S.armies.find(a=>a.p===p);
const cnt=u=>u.mil+u.inf+u.cav+u.hus+u.art+u.how+(u.war||0);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rk=(a,b)=>a<b?a+'-'+b:b+'-'+a;
const R=(a,b)=>S.rel[rk(a,b)];
const real=f=>f!=null&&f<NN;
const atWar=(a,b)=>a!==b&&real(a)&&real(b)&&R(a,b).st==='war';
const allied=(a,b)=>a!==b&&real(a)&&real(b)&&R(a,b).st==='alliance';
const season=()=>(S.turn-1)%4,year=()=>1740+Math.floor((S.turn-1)/4);
const dateStr=()=>`${SEASONS[season()]} ${year()}`;
const fname=f=>f===CITYF?BV?.o?.rebels?'the rebels':'the free city':PRACTICE_NATS?.[f]!=null?NATIONS[PRACTICE_NATS[f]].name:S.fac[f].name;
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
const addU=(a,b)=>{const o=zeroU();for(const t of UT)o[t]=(a[t]||0)+(b[t]||0);return o};
const owned=f=>S.prov.filter(t=>t.o===f).length;
const land=f=>S.prov.reduce((s,t,i)=>s+(t.o===f?G.size[i]:0),0);
const capitalOf=f=>{const p=S.prov.findIndex(t=>t.o===f&&t.b==='capital');return p>=0?p:(S.fac[f].recovery?.refuge??-1)};
const unitsOf=f=>S.armies.filter(a=>a.f===f).reduce((s,a)=>addU(s,a.u),zeroU());
// A town, city or fort of the player with an enemy army beside it that could take it.
const anyWar=f=>S.fac.some(F=>F.alive&&atWar(f,F.id));
const cityAt=p=>S.cities.find(c=>c.p===p);
const placeName=p=>{const c=cityAt(p);return c?c.name:S.names[p]};
const lvlOf=g=>g?Math.min(5,1+Math.floor(g.xp/2)):0;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function service(){return{battles:0,wins:0,retreats:0,defences:0,places:[]}}
function armyRecord(a){if(!a.name)a.name=`${fname(a.f)} Army ${a.id}`;return a.record||(a.record=service())}
function generalRecord(a){
  if(!a.gen)return null;S.generalHistory=S.generalHistory||{};const key=a.f+':'+a.gen.name;
  return S.generalHistory[key]||(S.generalHistory[key]={...service(),name:a.gen.name,f:a.f,status:'Serving',since:S.turn});
}
function archiveArmy(a,status='Disbanded'){
  armyRecord(a);S.armyArchive=S.armyArchive||[];
  S.armyArchive.push({name:a.name,f:a.f,...a.record,status});if(S.armyArchive.length>40)S.armyArchive.shift();
  const g=generalRecord(a);if(g&&g.status==='Serving')g.status=status;
}
function recordEngagement(a,p,won,defended,died){
  if(!a)return;const records=[armyRecord(a),generalRecord(a)].filter(Boolean);
  for(const r of records){r.battles++;if(won)r.wins++;if(!won&&cnt(a.u)>0&&(r===a.record||!died))r.retreats++;if(won&&defended)r.defences++;
    r.places.unshift(`${won?'Victory':'Defeat'} at ${placeName(p)} · ${dateStr()}`);r.places=r.places.slice(0,5)}
  if(died&&a.gen)generalRecord(a).status=`Fell at ${placeName(p)}`;
}
function serviceText(r){return`${r.battles} battles · ${r.wins} victories · ${r.retreats} retreats survived · ${r.defences} successful defences`}
// A land holds up to three buildings beside its settlement, and a fort on top of them. t.b is the settlement or the first building, t.x the others.
const LAND_ROOM=3;
// Three defences, from the weakest to the strongest. A land has one of them; a stronger one takes its place for a lower price.
const WALL_RANK={trench:1,palisade:2,fort:3},isWall=b=>b in WALL_RANK,wallIn=t=>bldsOf(t).find(x=>isWall(x.b))?.b||'';
function bldsOf(t){const x=t.x||[];return BLD[t.b]?[{b:t.b,level:t.level||1},...x]:x}
const civilOf=t=>bldsOf(t).filter(x=>!isWall(x.b));
function lvlB(t,b){return bldsOf(t).find(x=>x.b===b)?.level||0}
function addB(t,b,level=1){
  if(isWall(b)&&wallIn(t))dropB(t,wallIn(t));
  if(!t.b){t.b=b;t.level=level}
  else if(isWall(b)&&BLD[t.b]){(t.x=t.x||[]).unshift({b:t.b,level:t.level||1});t.b=b;t.level=level}
  else(t.x=t.x||[]).push({b,level});
}
function dropB(t,b){if(t.b===b){const n=t.x?.shift();t.b=n?n.b:null;if(n)t.level=n.level;else delete t.level}else if(t.x)t.x=t.x.filter(x=>x.b!==b)}
function canBuild(p,b){const t=T(p),B=BLD[b];if(!t||!B||!B.on.includes(t.t))return false;const L=bldsOf(t);
  if(isWall(b))return WALL_RANK[b]>(WALL_RANK[wallIn(t)]||0)&&(b==='fort'||t.b!=='capital'&&t.b!=='city'); // a capital has walls already
  return civilOf(t).length<LAND_ROOM&&!L.some(x=>x.b===b)}
// Anything left to build here, apart from the fort.
const canGrow=p=>Object.keys(BLD).some(b=>!isWall(b)&&canBuild(p,b));
function saving(f,b){let n=0;for(const t of S.prov)if(t.o===f&&t.b)n+=lvlB(t,b);return Math.min(.3,n*.1)}
function buildCost(f,p,b,cut=saving(f,'sawmill')){const t=T(p);return Math.ceil((isWall(b)?BLD[b].cost-({trench:10,palisade:30}[wallIn(t)]||0):BLD[b].cost*(1+civilOf(t).length))*(1-cut))}
function unitCost(f,k){if(k==='mil'||k==='hus'||k==='war')return UNIT[k].cost;const p=perkOf(f);return Math.round(UNIT[k].cost*(1-saving(f,'mine'))*(p==='guns'&&(k==='art'||k==='how')||p==='levy'&&k==='inf'?.82:1))}
function recruitHere(f,p,type){const t=T(p);if(!t||!UNIT[type])return false;
  const at=UNIT[type].at;return at.includes(t.b)||(t.x||[]).some(x=>at.includes(x.b))||(S.fac[f].recovery?.refuge===p&&at.includes('capital'))}
function buildingGold(t,sz){return bldsOf(t).reduce((g,x)=>g+BLD[x.b].gold(sz,t)*(x.level>1?1.5:1),0)}
function projectAt(p){return(S.construction||[]).find(q=>q.p===p)}
function recoveryText(f){const r=S.fac[f].recovery;return r?`Retake ${placeName(r.p)} within ${r.left} more season${r.left===1?'':'s'}. The court at ${placeName(r.refuge)} can recruit infantry and militia. This crown has one recovery chance per campaign.`:''}
function rememberRelation(a,b,text){const r=R(a,b);r.reasons=r.reasons||[];r.reasons.unshift(`${dateStr()}: ${text}`);r.reasons=r.reasons.slice(0,3)}
function hexA(h,a){const n=parseInt(h.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`}
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash(i,k){let h=(i*374761393+k*668265263)|0;h=(h^h>>>13)*1274126177;return((h^h>>>16)>>>0)/4294967296}

/* ============ auto-resolved combat (rival against rival) ============ */
function strength(u,en){
  const E=cnt(en);let p=0;
  for(const t of UT){if(!u[t])continue;let m=1;
    if(E){for(const b of BEATS[t])m+=.6*en[b]/E;for(const b of BEATEN[t])m-=.3*en[b]/E}
    p+=u[t]*BASE[t]*m}
  return p;
}
const GENERIC={mil:1,inf:1,cav:1,hus:1,art:1,how:1,war:0};
// ---- the health of an army ----
// 100 is fresh. Battles wear it down, standing still brings it back, and a worn army fights less well. The same for every crown.
const health=a=>a?.health??100;
const vigour=a=>.7+.3*health(a)/100;
const HEALTH_WORDS=[[80,'Fresh'],[60,'Tired'],[35,'Worn out'],[0,'Exhausted']];
// An army in camp stays where it is for the season and recovers almost twice as fast as by standing still.
const CAMP=1.8,inCamp=a=>a.camp===S.turn&&!a.marched&&a.fought!==S.turn,canCamp=a=>!S.over&&a.mv>0&&!a.marched&&a.fought!==S.turn&&health(a)<100,campGain=a=>Math.min(100-health(a),Math.round(restGain(a)*CAMP));
function makeCamp(a){if(inCamp(a)){a.camp=null;a.mv=movementAllowance(a);return false}if(!canCamp(a))return false;a.camp=S.turn;a.mv=0;return true}
const healthWord=h=>HEALTH_WORDS.find(([k])=>h>=k)[1];
const healthCol=h=>h>=80?'#7fae52':h>=60?'#d9b24c':h>=35?'#e08a3c':'#d2452f';
const isWinter=()=>season()===3;
// What a battle costs: more for the beaten side and with every loss.
function wearArmy(a,won,lost,had){if(!a)return;a.health=clamp(Math.round(health(a)-(won?12:20)-45*Math.min(1,lost/Math.max(1,had))),5,100);a.fought=S.turn}
// New arrivals share their health and their experience with the army they join. Recruits bring no experience, but learn from the others, so they count for a third.
function mixArmy(a,u,from){const n=cnt(a.u),m=cnt(u),w=from?m:m/3;a.health=n+m?Math.round((health(a)*n+(from?health(from):100)*m)/(n+m)):100;
  a.xp=n+m?Math.round((skill(a)*n+(from?skill(from):0)*w)/(n+w)):0;if(from?.gren&&!a.gren&&m>=n&&a.xp>=GREN_OFF)a.gren=true;rankArmy(a)}
// ---- the experience of an army ----
// Every battle teaches it something, a victory more, a strong enemy most. At 50 its infantry become grenadiers and its militia rangers, and they stay so until recruits have thinned them out below 35.
const GREN_AT=50,GREN_OFF=35,skill=a=>a?.xp||0;
function rankArmy(a){const was=!!a.gren;a.gren=was?skill(a)>=GREN_OFF:skill(a)>=GREN_AT;if(a.f===0&&was!==a.gren&&(a.u.inf||a.u.mil))log(a.gren?`In ${armyRecord(a).name||a.name}, ${[a.u.inf?'the infantry are now grenadiers':'',a.u.mil?'the militia are now rangers':''].filter(Boolean).join(' and ')}.`:`${a.name} has many recruits. Its soldiers are ordinary troops again.`,true)}
// What the next step is called: it depends on who serves in the army.
const eliteName=a=>[a.u.inf||!a.u.mil?'grenadiers':'',a.u.mil?'rangers':''].filter(Boolean).join(', ');
function learn(a,won,own,foe){if(!a||!cnt(a.u))return;a.xp=Math.min(100,skill(a)+Math.round((won?22:12)*clamp(foe/Math.max(1,own),.5,1.3)));rankArmy(a)}
// What grenadiers add to the strength of their army.
const mettle=a=>a?.gren?1+(.12*a.u.inf*BASE.inf+.3*a.u.mil*BASE.mil)/Math.max(1,UT.reduce((n,t)=>n+(a.u[t]||0)*BASE[t],0)):1;
const armyForm=a=>vigour(a)*mettle(a);
// What standing still gives at the end of this season: most in an own town or city, less on foreign land and in the snow.
function restGain(a,p=a.p){const t=T(p),own=t.o===a.f||t.o!=null&&allied(a.f,t.o),g=own?['capital','city','town'].includes(t.b)||fortIn(t)?26:t.b==='village'?20:15:9;return Math.round(g*(isWinter()?.5:1))}
// Its experience, under the health: how far to the next step.
function skillHtml(a){const x=skill(a);return`<div class="health skill"><div><span><b>${a.gren?cap1(eliteName(a)):x>=25?'Seasoned':'New troops'}</b><small>Experience ${x}${a.gren?'':` · ${eliteName(a)} at ${GREN_AT}`}</small></span><i role="meter" aria-label="Experience" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${x}"><u style="width:${x}%;background:#c9a24e"></u>${a.gren?'':`<s style="left:${GREN_AT}%"></s>`}</i></div></div>`}
// The bar on an army's card: how it is, what that does in battle, and what rest gives.
function healthHtml(a,own=true){const h=health(a),less=Math.round((1-vigour(a))*100),pic=own&&h<80?woundedPic(h):'';
  return`<div class="health">${pic?`<img src="${pic}" alt="">`:''}<div><span><b>${healthWord(h)}</b><small>Health ${h}</small></span><i role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${h}"><u style="width:${h}%;background:${healthCol(h)}"></u></i>${h<100?`<small>${less>1?`Fights ${less}% weaker. `:''}${own?a.fought===S.turn?'Fought this season, so no rest yet.':a.marched?'Marched: little rest this season.':inCamp(a)?`In camp: +${campGain(a)} this season${isWinter()?', less because of the snow':''}.`:`Standing still: +${Math.min(100-h,restGain(a))} this season${isWinter()?', half because of the snow':''}.`:''}</small>`:''}</div></div>`}
function restArmies(){for(const a of S.armies){if(a.fought===S.turn)continue;const g=a.marched?Math.round(restGain(a)*.25):inCamp(a)?Math.round(restGain(a)*CAMP):restGain(a);if(health(a)<100)a.health=Math.min(100,health(a)+g)}}
function armyStr(a){return strength(a.u,GENERIC)*(1+.06*lvlOf(a.gen))*armyForm(a)}
function armyPower(f){return S.armies.filter(a=>a.f===f).reduce((s,a)=>s+armyStr(a),0)}
function facPower(f){return armyPower(f)+land(f)*.3}
// A fort may stand beside a village, a town or the capital; its guns join whatever guard the place has.
const fortIn=t=>lvlB(t,'fort')>0,palIn=t=>lvlB(t,'palisade')>0,trenchIn=t=>lvlB(t,'trench')>0;
function garrisonOf(t){const g=baseGuard(t);const n=fortIn(t)?2:palIn(t)?1:0;return n?{...(g||zeroU()),art:(g?.art||0)+n}:g}
function baseGuard(t){
  const z=zeroU();if(t.rise)return{...z,mil:t.rise.n};
  if(t.b==='capital')return{...z,mil:3,art:1};
  if(t.b==='city'){if(t.o!=null)return{...z,mil:2,art:1};const c=S.cities.find(c=>S.prov[c.p]===t);return c?.g?{...c.g}:{...z,inf:3,mil:3,art:1}}
  if(t.b==='town'&&t.o!=null)return{...z,mil:2};
  return null;
}
function wallsOf(t){return t.b==='capital'||t.b==='city'?'capital':fortIn(t)?'fort':palIn(t)?'palisade':''}
function defMult(p,attU){
  const t=T(p);let m=TER[t.t].def;
  const wall=fortIn(t)?1.6:(t.b==='capital'||t.b==='city')?1.4:palIn(t)?1.3:trenchIn(t)?1.2:t.b==='town'?1.1:1;
  const cut=attU?Math.min(.6,(attU.how||0)*.15):0;
  m*=1+(wall-1)*(1-cut);if(t.r)m*=1.25;return m;
}
function fight(attU,defU,p,am,dm){
  const a=strength(attU,defU)*am*(.85+Math.random()*.3);
  const d=strength(defU,attU)*dm*defMult(p,attU)*(.85+Math.random()*.3);
  const aw=a>d,w=aw?a:d,l=aw?d:a,r=l/(w||1);
  return{aw,attLoss:aw?.45*r:Math.min(1,.55+.45*(1-r)),defLoss:aw?Math.min(1,.55+.45*(1-r)):.45*r};
}
function applyLoss(u,f){
  const lost=zeroU();
  for(const t of UT){const k=f>=.999?u[t]:Math.min(u[t],Math.round(u[t]*f));lost[t]=k;u[t]-=k}
  if(cnt(lost)===0&&f>.2&&cnt(u)>0){const t=UT.reduce((b,t)=>u[t]>u[b]?t:b,'inf');u[t]--;lost[t]++}
  return lost;
}
const lossStr=l=>cnt(l)?UT.filter(t=>l[t]).map(t=>`${l[t]} ${l[t]===1&&(t==='art'||t==='how')?UNIT[t].s.toLowerCase().slice(0,-1):UNIT[t].s.toLowerCase()}`).join(', '):'no one';

/*__BATTLE__*/

/* ============ map: irregular provinces ============ */
function genSites(r,caps){
  const pts=caps.map(c=>({x:c[0],y:c[1],r:1.6}));
  for(let k=0;k<16000&&pts.length<150;k++){
    const p={x:.35+r()*(MW-.7),y:.35+r()*(MH-.7),r:.95+r()*1.05};
    if(pts.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>=(q.r+p.r)/2*1.04))pts.push(p);
  }
  return pts.map(p=>[+p.x.toFixed(3),+p.y.toFixed(3)]);
}
function nearestSite(sites,x,y){let b=0,bd=1e9;for(let i=0;i<sites.length;i++){const d=(sites[i][0]-x)**2+(sites[i][1]-y)**2;if(d<bd){bd=d;b=i}}return b}
function buildGeo(sites,landOf){
  const n=sites.length,polys=[];
  for(let i=0;i<n;i++){
    let poly=[[0,0],[MW,0],[MW,MH],[0,MH]];const[xi,yi]=sites[i];
    for(let j=0;j<n&&poly.length;j++){if(j===i)continue;const[xj,yj]=sites[j];if(Math.abs(xj-xi)>5||Math.abs(yj-yi)>5)continue;
      const dx=xj-xi,dy=yj-yi,mx=(xi+xj)/2,my=(yi+yj)/2,out=[];
      for(let k=0;k<poly.length;k++){const A=poly[k],B=poly[(k+1)%poly.length],fa=(A[0]-mx)*dx+(A[1]-my)*dy,fb=(B[0]-mx)*dx+(B[1]-my)*dy;
        if(fa<=0)out.push(A);if((fa<0&&fb>0)||(fa>0&&fb<0)){const t=fa/(fa-fb);out.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t])}}
      poly=out.filter((P,k)=>{const Q=out[(k+1)%out.length];return Math.hypot(P[0]-Q[0],P[1]-Q[1])>1e-7})}
    polys.push(poly);
  }
  const onB=(P,i,j)=>{const[xi,yi]=sites[i],[xj,yj]=sites[j],dx=xj-xi,dy=yj-yi;return Math.abs(((P[0]-(xi+xj)/2)*dx+(P[1]-(yi+yj)/2)*dy)/Math.hypot(dx,dy))<1e-6};
  const edgeCache={},nb=[...Array(n)].map(()=>[]),outline=[],edges=[],area=[],c=[];
  for(let i=0;i<n;i++){
    const poly=polys[i],out=[],eds=[];
    for(let k=0;k<poly.length;k++){const A=poly[k],B=poly[(k+1)%poly.length];
      let j=-1;for(let q=0;q<n;q++)if(q!==i&&Math.abs(sites[q][0]-sites[i][0])<5&&Math.abs(sites[q][1]-sites[i][1])<5&&onB(A,i,q)&&onB(B,i,q)){j=q;break}
      let pts;
      if(j<0)pts=[A,B];
      else{
        const key=i<j?i+'-'+j:j+'-'+i,len=Math.hypot(B[0]-A[0],B[1]-A[1]);
        if(len>.06&&!nb[i].includes(j))nb[i].push(j);
        const canon=(A[0]<B[0]-1e-9||(Math.abs(A[0]-B[0])<1e-9&&A[1]<B[1]));
        if(!edgeCache[key]){const P=canon?A:B,Q=canon?B:A,px=-(Q[1]-P[1])/len,py=(Q[0]-P[0])/len,amp=Math.min(.14,len*.12),hk=(Math.min(i,j)*131+Math.max(i,j)*7919)|0,list=[P];
          for(let s=1;s<6;s++){const t=s/6,o=amp*(hash(hk,s)*2-1)*Math.sin(Math.PI*t);list.push([P[0]+(Q[0]-P[0])*t+px*o,P[1]+(Q[1]-P[1])*t+py*o])}
          list.push(Q);edgeCache[key]=list}
        pts=canon?edgeCache[key]:edgeCache[key].slice().reverse();
      }
      eds.push({j,pts});for(let s=0;s<pts.length-1;s++)out.push(pts[s]);
    }
    outline.push(out);edges.push(eds);
    let A2=0,cx=0,cy=0;for(let k=0;k<poly.length;k++){const[x0,y0]=poly[k],[x1,y1]=poly[(k+1)%poly.length],f=x0*y1-x1*y0;A2+=f;cx+=(x0+x1)*f;cy+=(y0+y1)*f}
    area.push(Math.abs(A2/2));c.push(A2?[cx/(3*A2),cy/(3*A2)]:[...sites[i]]);
  }
  for(let i=0;i<n;i++)nb[i]=nb[i].filter(j=>nb[j].includes(i));
  const hopM=[];
  for(let i=0;i<n;i++){const d=new Array(n).fill(99);if(landOf&&!landOf[i]){hopM.push(d);continue}d[i]=0;const q=[i];
    while(q.length){const x=q.shift();for(const y of nb[x]){if(d[y]<99||(landOf&&!landOf[y]))continue;d[y]=d[x]+1;q.push(y)}}hopM.push(d)}
  const landA=area.filter((a,i)=>!landOf||landOf[i]),mean=landA.reduce((s,a)=>s+a,0)/(landA.length||1);
  const size=area.map(a=>a<mean*.78?1:a>mean*1.28?3:2);
  const marks=[];
  for(let i=0;i<n;i++){const r=rng(i*7717+13),m=[],o=outline[i];let x0=9e9,x1=-9e9,y0=9e9,y1=-9e9;for(const[x,y]of o){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    const want=Math.round(area[i]*5);for(let k=0;k<want*6&&m.length<want;k++){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0);if(nearestSite(sites,x,y)===i&&Math.hypot(x-c[i][0],y-c[i][1])>.3)m.push([x,y])}marks.push(m)}
  const touchTop=edges.map(e=>e.some(ed=>ed.j<0&&ed.pts.every(P=>P[1]<1e-6))),touchBot=edges.map(e=>e.some(ed=>ed.j<0&&ed.pts.every(P=>P[1]>MH-1e-6)));
  return{n,sites,outline,edges,nb,hop:hopM,area,c,size,marks,touchTop,touchBot};
}
function genMap(seed){
  const r=rng(seed),slots=WORLD.slots.map(([x,y])=>[+(x+(r()-.5)*1.2).toFixed(2),+(y+(r()-.5)*1.2).toFixed(2)]);
  for(let i=slots.length-1;i>0;i--){const j=(r()*(i+1))|0;[slots[i],slots[j]]=[slots[j],slots[i]]}
  const sites=genSites(r,slots),G0=buildGeo(sites,null),n=sites.length;
  let t=sites.map(()=>{const v=r();return v<.08?'water':v<.36?'forest':v<.53?'hills':'plains'});
  t=t.map((k,i)=>{if(r()<.55)return k;const c={};G0.nb[i].forEach(j=>c[t[j]]=(c[t[j]]||0)+1);let best=k,bc=0;for(const q in c)if(c[q]>bc){bc=c[q];best=q}return best});
  for(let i=0;i<n;i++)if(t[i]==='water'&&(G0.touchTop[i]||G0.touchBot[i]))t[i]='plains';
  for(let cp=0;cp<NN;cp++){t[cp]='plains';G0.nb[cp].forEach(j=>{if(t[j]==='water')t[j]='plains'});
    const ring=G0.nb[cp];for(const k of['forest','hills'])if(!ring.some(j=>t[j]===k)){const c=ring.filter(j=>t[j]==='plains'&&j>=NN);if(c.length>1)t[c[(r()*c.length)|0]]=k}}
  const G1=buildGeo(sites,t.map(k=>k!=='water'));
  for(let cp=1;cp<NN;cp++)if(G1.hop[0][cp]>=99)return null;
  const rivers=[];
  for(let rv=0;rv<2;rv++){let river=[];
    for(let k=0;k<40&&river.length<7;k++){
      const q=MW/14,lo=(rv?7.5:2.5)*q,hi=(rv?12:6.5)*q,starts=[...Array(n).keys()].filter(i=>G1.touchTop[i]&&t[i]!=='water'&&i>=NN&&G1.c[i][0]>lo&&G1.c[i][0]<hi&&!rivers.flat().includes(i));if(!starts.length)break;
      river=[starts[(r()*starts.length)|0]];
      while(river.length<22&&!G1.touchBot[river[river.length-1]]){const cur=river[river.length-1];
        const opts=G1.nb[cur].filter(j=>!river.includes(j)&&j>=NN&&G1.c[j][1]>G1.c[cur][1]+.2);
        if(!opts.length)break;const w=opts.find(j=>t[j]==='water');if(w!=null){river.push(w);break}
        opts.sort((a,b)=>(G1.c[b][1]-G1.c[a][1])+(r()-.5)*.8);river.push(opts[0])}
    }
    if(river.length>=5)rivers.push(river);
  }
  return{sites,t,rivers,G:G1};
}

/* ============ memory, learning & the evolving brain ============ */
function trust(){const tr=M.treaties+(S?S.pTreat:0),b=M.betrayals+(S?S.pBetray+(S.pWord||0)*.5:0);return clamp(1-b*1.5/Math.max(3,tr),0,1)}
function avgFirstWar(){return M.firstWar.length?M.firstWar.reduce((a,b)=>a+b,0)/M.firstWar.length:null}
function earlyAggressor(){const a=avgFirstWar();return a!=null&&a<12}
function playerMix(){const cur=unitsOf(0),made=S.pmix,n=cnt(made)+cnt(cur),prior=4,out={};for(const t of UT)out[t]=((M.mix[t]||0)*prior+made[t]+cur[t])/(prior+n);return out}
function pickStrategy(taken){
  const keys=Object.keys(STRATS),total=keys.reduce((s,k)=>s+M.strat[k].n,0);
  const w=keys.map(k=>{const st=M.strat[k],avg=st.n?st.score/st.n:.5;return Math.max(.05,avg+.35*Math.sqrt(2*Math.log(total+2)/(st.n+1)))*(taken.filter(x=>x===k).length?.5:1)});
  let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<keys.length;i++){r-=w[i];if(r<=0)return keys[i]}return keys[0];
}
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)*.8;
function randomGenome(){const g={};for(const k of GENES)g[k]=+(.7+Math.random()*.6).toFixed(3);return g}
function mutate(g,s){const o={};for(const k of GENES)o[k]=+clamp(g[k]*(1+gauss()*s),.4,2).toFixed(3);return o}
function pickGenome(mode){
  const g=drawGenome(mode),pop=M.pop||[],mean=pop.length>=3&&mode!=='raw'?pop.reduce((n,p)=>n+p.g.agg,0)/pop.length:1;
  g.agg=+clamp(g.agg/mean,.7,1.5).toFixed(3);return g;
}
function drawGenome(mode){
  const pop=M.pop||[];
  if(mode==='raw'||pop.length<3)return mode==='elite'&&pop.length?{...pop[0].g}:randomGenome();
  if(mode==='elite')return mutate(pop[Math.floor(Math.random()*Math.min(2,pop.length))].g,.04);
  const a=pop[(Math.random()*pop.length)|0],b=pop[(Math.random()*pop.length)|0],c=pop[(Math.random()*pop.length)|0];
  return mutate([a,b,c].sort((x,y)=>y.fit-x.fit)[0].g,.14);
}
function fitness(F){const all=S.prov.filter(t=>t.o!=null).length||1,share=owned(F.id)/all,quick=S.over&&F.alive&&share>.9?Math.max(0,(160-S.turn)/500):0;return+(F.alive?.1+Math.min(1.2,share*2.4)*(lordOf(F.id)!=null?.5:1)+vassalsOf(F.id).length*.08+quick:0).toFixed(3)}
function learnFromGame(outcome){
  if(S.learned)return;S.learned=true;
  if(outcome==='win')M.playerWins++;else if(outcome==='loss')M.aiWins++;
  if(outcome!=='abandoned'||S.turn>5)M.games++;
  const tot=cnt(S.pmix);if(tot>=3)for(const t of UT)M.mix[t]=(M.mix[t]||0)*.6+.4*S.pmix[t]/tot;
  if(S.firstWar!=null){M.firstWar.push(S.firstWar);M.firstWar=M.firstWar.slice(-6)}
  M.treaties+=S.pTreat;M.betrayals+=S.pBetray;
  S.fac.forEach(F=>{if(!F.ai)return;const fit=fitness(F);M.strat[F.strat].n++;M.strat[F.strat].score+=Math.min(1,fit);M.pop.push({g:F.genome,fit,n:1})});
  M.pop.sort((a,b)=>b.fit-a.fit);M.pop=M.pop.slice(0,12);M.gen++;
  store(MKEY,M);
}

/* ============ setup ============ */
function newGame(diff,nat,opening='balanced',preview=false,goal='land',size='medium'){
  UI.mapFx=[];
  if(S&&!S.over&&S.started!==false)learnFromGame('abandoned');
  setWorld(size);
  let seed,map=null;
  for(let k=0;k<60&&!map;k++){seed=(Math.random()*1e9)|0;map=genMap(seed)}
  G=map.G;
  const nr=rng(seed^0x5bd1e995),names=PLACES.slice();for(let i=names.length-1;i>0;i--){const j=(nr()*(i+1))|0;[names[i],names[j]]=[names[j],names[i]]}
  const me=clamp(nat|0,0,NATIONS.length-1),rivals=NATIONS.map((N,i)=>i).filter(i=>i!==me);
  while(rivals.length>NN-1)rivals.splice((nr()*rivals.length)|0,1);const order=[me,...rivals];
  S={v:4,rules:2,size:Object.keys(WORLDS).find(k=>WORLDS[k]===WORLD),goal:GOALS[goal]?goal:'land',diff:DIFF[diff]?diff:'normal',seed,sites:map.sites,order,turn:1,prov:map.t.map(k=>({t:k,o:null,b:null,r:0})),rivers:map.rivers,names:names.slice(0,map.sites.length),
     armies:[],recruitment:[],construction:[],intel:{},spyAttempts:{},fac:[],rel:{},cities:[],log:[],inbox:[],report:[],scars:[],nextId:1,over:null,tally:{won:0,lost:0,since:1},sel:null,genUsed:[...Array(NN)].map(()=>[]),
     pmix:zeroU(),firstWar:null,pBetray:0,pTreat:0,learned:false,merc:null,started:!preview,opening:OPENINGS[opening]?opening:'balanced',tips:{},generalHistory:{},armyArchive:[]};
  map.rivers.flat().forEach(p=>{if(S.prov[p].t!=='water')S.prov[p].r=1});
  const taken=[];
  for(let i=0;i<NN;i++){
    const strat=i?pickStrategy(taken):null;if(strat)taken.push(strat);
    const m=i?DIFF[S.diff].start:1,b=i?0:DIFF[S.diff].pBonus;
    S.fac.push({id:i,name:NATIONS[order[i]].name,alive:true,ai:i>0,strat,genome:i?pickGenome(DIFF[S.diff].brain):null,gold:Math.round(120*m)+b,pop:8,popCap:12,popl:60,tax:2,mood:[{k:'reign',v:5}],warAt:1});
    S.prov[i].o=i;S.prov[i].b='capital';G.nb[i].forEach(j=>{if(S.prov[j].t!=='water'&&S.prov[j].o==null)S.prov[j].o=i});
    S.armies.push({id:S.nextId++,f:i,p:i,u:{...zeroU(),inf:4,cav:1,mil:1},mv:1,gen:null});
  }
  const free=p=>S.prov[p].t!=='water'&&S.prov[p].o==null&&!S.prov[p].b;
  const order2=[...Array(G.n).keys()].sort(()=>Math.random()-.5);
  for(const p of order2){if(S.cities.length>=WORLD.cities)break;
    if(!free(p)||[...Array(NN).keys()].some(c=>hop(p,c)<2)||S.cities.some(c=>hop(c.p,p)<3))continue;
    S.prov[p].b='city';if(S.prov[p].t==='forest')S.prov[p].t='plains';
    S.cities.push({p,name:CITY_NAMES[S.cities.length],rel:Array(NN).fill(0),patron:null,war:Array(NN).fill(false),trade:Array(NN).fill(false),improved:Array(NN).fill(0)})}
  fillCities();
  let v=0;for(const p of order2){if(v>=WORLD.villages)break;if(!free(p)||[...Array(NN).keys()].some(c=>hop(p,c)<2)||G.nb[p].some(j=>['village','city'].includes(S.prov[j].b)))continue;S.prov[p].b='village';v++}
  for(let a=0;a<NN;a++)for(let b=a+1;b<NN;b++)S.rel[rk(a,b)]={st:'neutral',score:0,since:1,ask:0,gifts:0,trade:false,until:0,op:{},aff:Math.round(Math.random()*24-12)};
  S.sel=0;UI.tab='tile';
  const op=OPENINGS[S.opening];S.fac[0].gold=op.gold+DIFF[S.diff].pBonus;S.armies[0].u={...op.u};
  S.armies.forEach(a=>armyRecord(a));resetMoves();
  log(`${dateStr()}. ${NF(0).ruler.n} of ${S.fac[0].name} takes the field. ${S.fac.slice(1).map(F=>F.name).join(', ')} watch, and the free cities of ${S.cities.map(c=>c.name).join(', ')} guard their walls. Your goal: ${GOALS[S.goal].n.toLowerCase()}.`);
  save();
}
function log(m,important){S.log.unshift({t:S.turn,m});S.log.length=Math.min(S.log.length,120);if(important)S.report.push(m)}
function save(){if(!UI.headless)store(SKEY,S)}

/* ============ movement & battles ============ */
function cityOpen(f,c){return c.patron!=null?openWar(f,c.patron):c.war[f]}
function canStep(f,p){
  const t=T(p);if(t.t==='water')return false;
  if(t.rise)return f===t.rise.from||sameRealm(f,t.rise.from); // only the crown they rose against may put rebels down
  if(f!==0&&keepsOff(f,p))return false;
  const a=armyAt(p);if(a&&a.f!==f&&!openWar(f,a.f))return false;
  if(t.o!=null&&t.o!==f&&!openWar(f,t.o)&&!allied(f,t.o))return false;
  if(t.o==null&&t.b==='city'&&!cityOpen(f,cityAt(p)))return false;
  return true;
}
function hostileGar(f,p){const t=T(p);if(t.rise)return garrisonOf(t);if(t.o==null)return t.b==='city'?garrisonOf(t):null;return t.o!==f&&atWar(f,t.o)?garrisonOf(t):null}
function needsFight(f,p){const a=armyAt(p);return(a&&a.f!==f)||!!hostileGar(f,p)}
function removeArmy(a,status){const i=S.armies.indexOf(a);if(i>=0){archiveArmy(a,status);S.armies.splice(i,1)}}
function retreat(a){
  const opts=nbrs(a.p).filter(q=>!armyAt(q)&&T(q).t!=='water'&&!(T(q).b==='city'&&T(q).o==null));
  const pick=opts.find(q=>T(q).o===a.f)??opts.find(q=>T(q).o==null);
  if(pick!=null){a.p=pick;a.mv=0}else{for(const r of[armyRecord(a),generalRecord(a)].filter(Boolean))r.retreats=Math.max(0,r.retreats-1);removeArmy(a,'Lost with no route of retreat')}
}
function watchBattle(af,df){return!UI.headless&&!UI.finishing&&(PREFS.watch==='all'?(af===0||df===0):PREFS.watch==='mine'?af===0:false)}
const cityOf=(p,walls)=>walls==='capital'?p+1:0;
// Night or day: the choice of whoever attacks a fort or a walled city. Whoever brings few guns gains most from the dark.
const nightSiege=(f,p)=>!!hostileGar(f,p)&&!!wallsOf(T(p));
const wantsNight=u=>Math.random()<(u.art+u.how<2?.65:.35);
async function battle(af,attA,df,defA,gar,p,night=false){
  const attU=attA.u,defArmyU=defA?defA.u:null;
  if(watchBattle(af,df)){const t=T(p),wk=gar?wallsOf(t):'';
    const gi=a=>a&&a.gen?{name:a.gen.name,lvl:lvlOf(a.gen)}:null;
    return await liveBattle({rebels:!!t.rise,night:night&&!!wk,light:!wk&&(season()===2||!!t.r)?'mist':'',trench:trenchIn(t)&&!wk,winter:isWinter(),health:[health(attA),health(defA)],gren:[!!attA?.gren,!!defA?.gren],att:attU,def:defArmyU,gar,terrain:t.t,fortKind:wk,city:cityOf(p,wk),river:!!t.r,af,df,p,gen:[gi(attA),gi(defA)]});
  }
  // Rivals against each other: settled at once from strength, ground, walls and generals.
  if(af!==0&&df!==0){
    const base=defA&&gar?addU(defA.u,gar):defA?{...defA.u}:{...gar},lv=a=>1+.06*lvlOf(a?.gen),o=fight(attU,base,p,lv(attA)*armyForm(attA),lv(defA)*(defA?armyForm(defA):1)),aL=applyLoss(attU,o.attLoss);
    const dL=defA?applyLoss(defA.u,o.defLoss):applyLoss({...gar},1),risk=x=>!!x?.gen&&Math.random()<.08;
    return{aw:o.aw,aL,dL,genDied:[risk(attA),risk(defA)],explanation:[]};
  }
  const tl=T(p),B=makeBattle({night:night&&!!gar,trench:trenchIn(tl),health:[health(attA),health(defA)],gren:[!!attA?.gren,!!defA?.gren],perk:[perkOf(af),perkOf(df)],att:attU,def:defArmyU,gar,terrain:tl.t,fortKind:gar?wallsOf(tl):'',city:cityOf(p,gar?wallsOf(tl):''),river:!!tl.r,
    gen:[attA.gen?{name:attA.gen.name,lvl:lvlOf(attA.gen)}:null,defA?.gen?{name:defA.gen.name,lvl:lvlOf(defA.gen)}:null]});
  if(UI.headless)runToEnd(B);else await runToEndAsync(B)
  return{aw:B.loser===1,aL:battleLosses(B,attU,0),dL:defArmyU?battleLosses(B,defArmyU,1):garLoss(B,gar),genDied:B.genDied,explanation:battleExplanation(B)};
}
function mergeGen(a,b){if(!b.gen)return;if(!a.gen||b.gen.xp>a.gen.xp){if(a.gen){generalRecord(a).status='Returned to court';if(a.f===0)log(`General ${a.gen.name} returns to court.`)}a.gen=b.gen}else{generalRecord(b).status='Returned to court';if(b.f===0)log(`General ${b.gen.name} returns to court.`)}}
function spyReport(a){const r=S.intel?.[a.id];return r&&r.f===a.f?r:null}
function canSpy(a){return !!a&&a.f!==0&&real(a.f)&&S.fac[a.f]?.alive&&S.fac[0].gold>=20&&S.spyAttempts?.[a.id]!==S.turn}
function spyArmy(a){if(!canSpy(a))return false;S.fac[0].gold-=20;(S.spyAttempts||(S.spyAttempts={}))[a.id]=S.turn;
  if(Math.random()<.25){addRel(0,a.f,-15,'spy');rememberRelation(0,a.f,`Our spy was caught: relations −15.`);log(`A spy sent to ${a.name} was captured. The 20 gold is lost; relations with ${fname(a.f)} fall by 15.`,true);return 'caught'}
  (S.intel||(S.intel={}))[a.id]={f:a.f,p:a.p,turn:S.turn,u:{...a.u},strength:Math.round(armyStr(a))};log(`A spy reports on ${a.name} at ${placeName(a.p)}: strength ${Math.round(armyStr(a))}.`,true);return 'success';
}
function intelligenceHtml(a,button=true){const r=spyReport(a),age=r?S.turn-r.turn:0,used=S.spyAttempts?.[a.id]===S.turn;
  return `<div class="sec">${r?`<div class="facts">${UT.filter(k=>r.u[k]).map(k=>`<span class="fact"><small>${UNIT[k].s}</small><b>${r.u[k]}</b></span>`).join('')}<span class="fact"><small>Strength</small><b>${r.strength}</b></span></div><div class="fine">Spy report from season ${r.turn}${age>=2?' · OUTDATED':''}</div>`:'<div class="fine">Strength unknown</div>'}${button?`<div class="row"><button class="btn sm" data-act="spy" data-a="${a.id}" ${canSpy(a)?'':'disabled'}>${used?'Spy sent this season':'Send a spy · 20 gold'}</button></div>`:''}</div>`;
}
function safeRetreats(a,from){if(!a)return[];return nbrs(a.p).filter(p=>p!==from&&T(p).o===a.f&&T(p).t!=='water'&&!armyAt(p))}
function preBattleHtml(a,p,part,night=false){const attacking=a.f===0,enemy=attacking?armyAt(p):a,mine=attacking?a:armyAt(p),safe=attacking?[]:safeRetreats(mine,a.p);
 const force=part||a.u,siege=attacking&&hostileGar(a.f,p)&&wallsOf(T(p));
 return `<h2>${attacking?'Attack':'Enemy at'} ${esc(placeName(p))}${attacking?'?':''}</h2><p>Your ${attacking?cnt(force):cnt(mine.u)} units against ${enemy?`${esc(enemy.name)} of ${fname(enemy.f)}`:T(p).rise?'the rebels':'the garrison'}.</p>${enemy?intelligenceHtml(enemy,false):''}${mine&&health(mine)<80?healthHtml(mine):''}${enemy?.gren&&(enemy.u.inf||enemy.u.mil)?`<p class="note">They have much experience: ${eliteName(enemy)}.</p>`:''}${enemy&&health(enemy)<80?`<p class="note">The enemy looks ${healthWord(health(enemy)).toLowerCase()}.</p>`:''}${siege?`<p class="note">Walls stand in the way. ${force.art+force.how?'Aim your guns at a wall section to open it.':'You have no guns to break them.'}</p>`:''}${siege?'<p class="note">At night they shoot worse from afar, but your guns hit the walls less. Morning comes during the battle.</p>':night&&!attacking?'<p class="note">They come in the dark.</p>':''}${attacking?'':`<p>${safe.length?`Retreating to ${esc(placeName(safe[0]))} saves the army and gives up this land.`:'No empty friendly land to retreat to.'}</p>`}${siege?'<button class="btn brass" data-act="prebattle" data-choice="night">Attack at night</button>':''}<div class="row two"><button class="btn brass" data-act="prebattle" data-choice="fight">${siege?'Attack by day':attacking?'Attack':'Stand and fight'}</button><button class="btn" data-act="prebattle" data-choice="${attacking?'cancel':'retreat'}" ${!attacking&&!safe.length?'disabled':''}>${attacking?'Cancel attack':'Retreat before battle'}</button></div>`;
}
function preBattleChoice(a,p,part,night){return new Promise(resolve=>{UI.preBattle={resolve,a,p,part,night};openModal(preBattleHtml(a,p,part,night))})}
function moveCost(a,p){return T(a.p).road&&T(p).road&&!needsFight(a.f,p)?0.5:1}
function canMove(a,p){return nbrs(a.p).includes(p)&&canStep(a.f,p)&&a.mv>=moveCost(a,p)}
async function moveArmy(a,p,part,night){
  if(!canMove(a,p))return false;
  night=nightSiege(a.f,p)&&(night??(a.f!==0&&wantsNight(part||a.u)));
  const origin=a.p;let abandoned=false;
  if(!UI.headless&&!UI.finishing&&needsFight(a.f,p)&&(a.f===0||armyAt(p)?.f===0)){
    const choice=await preBattleChoice(a,p,part,night);if(choice==='night')night=true;
    if(choice==='cancel'){a.mv=0;log(`${a.name} called off its attack on ${placeName(p)}.`,true);return false}
    if(choice==='retreat'){const defender=armyAt(p),safe=safeRetreats(defender,a.p)[0];if(safe!=null){defender.p=safe;defender.mv=0;armyRecord(defender).retreats++;const gr=generalRecord(defender);if(gr)gr.retreats++;log(`${defender.name} withdrew to ${placeName(safe)}, abandoning ${placeName(p)} and its garrison.`,true);abandoned=true}}
  }
  const live=needsFight(a.f,p)&&!abandoned&&(a.f===0||armyAt(p)?.f===0||T(p).o===0)&&!UI.headless;
  if(live){S.pending={a:a.id,p,part:part||null,f:a.f,night};save()}
  let m=a;
  if(part&&cnt(part)>0&&cnt(part)<cnt(a.u)){armyRecord(a);for(const t of UT)a.u[t]-=part[t];m={id:S.nextId++,f:a.f,p:a.p,u:zeroU(),mv:a.mv,marched:a.marched||0,gen:part.gen?a.gen:null,health:health(a),xp:skill(a),gren:!!a.gren};for(const t of UT)m.u[t]=part[t];if(part.gen)a.gen=null;armyRecord(m);m.name=`${fname(a.f)} Detachment ${m.id}`}
  const tl=T(p),other=armyAt(p);
  const cost=abandoned?1:moveCost(m,p);m.mv-=cost;m.marched=(m.marched||0)+cost;if(abandoned)m.mv=0;
  if(other&&other.f===m.f){armyRecord(other);mixArmy(other,m.u,m);if(m.fought===S.turn)other.fought=S.turn;for(const t of UT)other.u[t]+=m.u[t];other.marched=Math.max(other.marched||0,m.marched);other.mv=tl.r?0:Math.max(0,Math.min(other.mv,m.mv,movementAllowance(other)-other.marched));mergeGen(other,m);m.gen=null;if(m.f===0)campaignEffect(p,'Joined forces');if(m===a)removeArmy(a,`Joined ${other.name}`);return true}
  const gar=abandoned?null:hostileGar(m.f,p);
  if(live)S.pending=null;
  if(other||gar){
    const defF=other?other.f:tl.o==null?CITYF:tl.o;
    m.mv=0;const had=[cnt(m.u),other?cnt(other.u):0],own=strength(m.u,GENERIC),foe=(other?strength(other.u,GENERIC):0)+(gar?strength(gar,GENERIC):0),res=await battle(m.f,m,defF,other||null,gar,p,night);
    wearArmy(m,res.aw,cnt(res.aL),had[0]);if(other)wearArmy(other,!res.aw,had[1]-cnt(other.u),had[1]);
    learn(m,res.aw,own,foe);learn(other,!res.aw,foe,own);
    recordEngagement(m,p,res.aw,false,res.genDied?.[0]);recordEngagement(other,p,!res.aw,true,res.genDied?.[1]);
    noteBattle(m.f,defF,p,res.aw,res.aL,res.dL,!other,[had[0],had[1]+(gar?cnt(gar):0)]);
    if(res.genDied){if(res.genDied[0]&&m.gen){log(`General ${m.gen.name} of ${fname(m.f)} is killed at ${placeName(p)}.`,m.f===0||defF===0);m.gen=null}
      if(res.genDied[1]&&other&&other.gen){log(`General ${other.gen.name} of ${fname(other.f)} is killed at ${placeName(p)}.`,m.f===0||defF===0);other.gen=null}}
    const winner=res.aw?m:other;if(winner&&winner.gen)winner.gen.xp++;
    if(tl.rise){if(!res.aw)tl.rise.n=Math.max(1,tl.rise.n-(res.dL?.mil||0))}else if(defF===CITYF&&!res.aw){const c=cityAt(p);for(const t of UT)c.g[t]=Math.max(t==='mil'?1:0,(c.g[t]||0)-(res.dL?.[t]||0));cityGrudge(c,m.f,15)}
    if(!res.aw){m.mv=0;if(m!==a){mixArmy(a,m.u,m);if(cnt(m.u)>=cnt(a.u))a.fought=S.turn;for(const t of UT)a.u[t]+=m.u[t];if(m.gen){mergeGen(a,m);m.gen=null}archiveArmy(m,`Rejoined ${a.name}`)}if(cnt(a.u)===0)removeArmy(a);return true}
    if(other){if(cnt(other.u)>0)retreat(other);else removeArmy(other)}
  }
  if(cnt(m.u)===0){if(m===a)removeArmy(a);return true}
  if(m.f===0)campaignEffect(p,'Arrived',m.id,origin);
  if(m===a)a.p=p;else{m.p=p;S.armies.push(m)}
  if(tl.r)m.mv=0;
  if(tl.rise)crushRising(m.f,p);
  else if(tl.o!=null&&tl.o!==m.f&&atWar(m.f,tl.o))capture(m.f,p);
  else if(tl.o==null&&tl.b==='city')takeCity(m.f,p);
  return true;
}
function noteBattle(af,df,p,aw,aL,dL,garrison,men){
  const where=`Battle of ${placeName(p)}`;
  const dn=T(p).rise?`the rebels of ${placeName(p)}`:df===CITYF?`the garrison of ${placeName(p)}`:garrison?`the ${fname(df)} garrison`:fname(df);
  const m=aw?`${where}: ${fname(af)} defeated ${dn}. ${fname(af)} lost ${lossStr(aL)}; the defenders lost ${lossStr(dL)}.`
            :`${where}: ${fname(af)} was thrown back by ${dn}. ${fname(af)} lost ${lossStr(aL)}; the defenders lost ${lossStr(dL)}.`;
  log(m,af===0||df===0);S.scars.push({p,t:S.turn});feelBattle(af,df,p,aw,aL,dL,men);
  if(af===0||df===0)S.lastBattle=m;
  if(af===0||df===0){const won=aw===(af===0),foe=af||df,t=S.tally||(S.tally={won:0,lost:0,since:S.turn});t[won?'won':'lost']++;
    if(real(foe)){buzz(won?'beaten':'won',foe,{where:placeName(p)});if(won){const pal=S.fac.filter(F=>F.id&&F.id!==foe&&F.alive&&!atWar(0,F.id)&&R(F.id,foe).score<0).sort((a,b)=>R(a.id,foe).score-R(b.id,foe).score)[0];if(pal)buzz('cheer',pal.id,{x:foe,where:placeName(p)})}}}
}
function takeCity(f,p){const c=cityAt(p);T(p).o=f;c.trade=Array(NN).fill(false);S.fac[f].gold+=40;
  S.fac.forEach(F=>{if(F.id!==f&&F.alive){addRel(f,F.id,-4,'cities');if(c.patron===F.id||c.rel[F.id]>=40)giveCause(F.id,f,'city',8)}});c.patron=null;c.league=false;S.cities.forEach(o=>{if(o!==c){o.rel[f]=Math.max(0,o.rel[f]-20);cityGrudge(o,f,15)}});
  log(`${cap1(fname(f))} storms the free city of ${c.name} and plunders 40 gold. Other courts and cities are alarmed.`,true)}
function capture(f,p){
  const tl=T(p),prev=tl.o,home=tl.was===f,worth=['village','town','city'].includes(tl.b)||wallsOf(tl)?4:2;tl.o=f;if(home)feel(f,'regain',worth,placeName(p));feel(prev,tl.b==='capital'?'capital':'land',tl.b==='capital'?-15:-worth,placeName(p));if(tl.was===f)delete tl.was;else if(tl.was==null)tl.was=prev;loseRecruitment(p,prev);loseConstruction(p,prev);
  const recover=S.fac[f].recovery;
  if(recover&&recover.p===p){tl.b='capital';delete tl.fallenCapital;S.fac[f].recovery=null;log(`${fname(f)} retakes ${placeName(p)}. The crown is restored!`,true);return}
  if(tl.b==='capital'){
    tl.b='town';tl.fallenCapital=prev;const loot=Math.min(400,Math.floor(S.fac[prev].gold/2));S.fac[prev].gold-=loot;S.fac[f].gold+=loot;
    const refuge=S.prov.map((t,i)=>i).filter(i=>T(i).o===prev&&!(armyAt(i)&&armyAt(i).f!==prev))
      .sort((a,b)=>(['town','village','city'].includes(T(b).b)?1:0)-(['town','village','city'].includes(T(a).b)?1:0)||hop(a,p)-hop(b,p))[0];
    if(!S.fac[prev].recoveryUsed&&refuge!=null){S.fac[prev].recoveryUsed=true;S.fac[prev].recovery={p,refuge,left:3,since:S.turn,by:f};
      log(`${fname(prev)} loses its capital. ${fname(f)} takes ${loot} gold. ${recoveryText(prev)}`,true)}
    else eliminate(prev,f,loot);
  }
  else if(['village','town','city'].includes(tl.b))log(`${fname(f)} takes ${placeName(p)} from ${fname(prev)}.`,prev===0||f===0);
  if(f===0&&prev&&S.fac[prev]?.alive)buzz('took',prev,{p});
}
function tickRecoveries(){
  for(const F of S.fac){const r=F.recovery;if(!F.alive||!r)continue;
    if(T(r.refuge).o!==F.id){const p=S.prov.findIndex(t=>t.o===F.id);if(p>=0)r.refuge=p}
    if(r.since<S.turn)r.left--;
    if(r.left<=0||!owned(F.id)){const owner=T(r.p).o,by=real(owner)&&owner!==F.id?owner:r.by;
      log(`${F.name}'s recovery has ended. The lost capital was not retaken.`,true);eliminate(F.id,by,0)}
  }
}
function eliminate(p,by,loot){
  const P=S.fac[p],lands=owned(p);P.fell={by,t:S.turn};if(p)(S.mourning=S.mourning||[]).push({f:p,by,t:S.turn,lands,loot,freed:vassalsOf(p),seat:S.prov.findIndex(t=>t.fallenCapital===p)});
  for(const v of vassalsOf(p)){S.fac[v].lord=null;log(`${fname(v)} is free again: its protector is gone.`,true)}P.alive=false;P.recovery=null;P.lord=null;P.hold=0;S.recruitment=(S.recruitment||[]).filter(q=>q.f!==p);S.construction=(S.construction||[]).filter(q=>q.f!==p);
  S.prov.forEach(t=>{if(t.o===p)t.o=by});
  S.armies.filter(a=>a.f===p).forEach(a=>archiveArmy(a,'Crown defeated'));
  S.armies=S.armies.filter(a=>a.f!==p);
  S.fac.forEach(F=>{if(F.id!==p)R(F.id,p).trade=false});
  S.cities.forEach(c=>{if(c.patron===p)c.patron=null});
  log(`${P.name} has fallen. Its capital is taken by ${fname(by)}${loot?`, who seize ${loot} gold`:''}, and its provinces submit.`,true);
  if(p){const near=S.fac.filter(F=>F.alive&&F.id&&F.id!==by).sort((a,b)=>Math.abs(R(0,b.id).score)-Math.abs(R(0,a.id).score));near.slice(0,2).forEach(F=>buzz('mourn',F.id,{x:p,by}))}
}

/* ============ trade roads, free cities, generals, towns ============ */
function routePath(a,b){return landRoute(capitalOf(a),capitalOf(b))}
function landRoute(ca,cb){if(ca==null||cb==null||ca<0||cb<0)return null;
  const prev=new Array(G.n).fill(-1),q=[ca];prev[ca]=ca;
  while(q.length){const c=q.shift();if(c===cb)break;for(const j of nbrs(c)){if(prev[j]>=0||T(j).t==='water')continue;prev[j]=c;q.push(j)}}
  if(prev[cb]<0)return null;const path=[cb];let c=cb;while(c!==ca){c=prev[c];path.unshift(c)}return path;
}
let routeCache=null,routeKey='';
function routes(){
  const key=S.turn+'|'+S.armies.map(a=>a.f+':'+a.p).join(',')+'|'+Object.values(S.rel).map(r=>r.trade?1:0).join('')+S.fac.map(F=>F.alive?1:0).join('')+'|'+S.prov.map(t=>t.o+':'+t.b).join(',')+'|'+S.cities.map(c=>[c.patron,...(c.trade||[]),...c.war].join(':')).join(',')+'|'+Object.values(S.rel).map(r=>r.st).join(',');
  if(routeCache&&key===routeKey)return routeCache;
  const out=[];
  for(let a=0;a<NN;a++)for(let b=a+1;b<NN;b++){const r=R(a,b);if(!r.trade||!S.fac[a].alive||!S.fac[b].alive)continue;
    const path=routePath(a,b);if(!path)continue;
    out.push({a,b,path,blocked:path.some(i=>{const ar=armyAt(i);return ar&&(atWar(ar.f,a)||atWar(ar.f,b))})})}
  for(const c of S.cities)if(T(c.p).o==null)for(let f=0;f<NN;f++){
    if(!c.trade?.[f]||!S.fac[f].alive||!cityPeaceful(f,c))continue;const path=landRoute(capitalOf(f),c.p);if(!path)continue;
    out.push({a:f,b:null,city:c.p,path,blocked:path.some(p=>{const ar=armyAt(p);return ar&&(atWar(ar.f,f)||c.war[ar.f]||c.patron!=null&&atWar(ar.f,c.patron))})});
  }
  routeCache=out;routeKey=key;return out;
}
function tradeIncome(f){
  let g=0;const mk=S.prov.filter(t=>t.o===f&&lvlB(t,'market')).length;
  for(const r of routes())if(!r.blocked&&(r.a===f||r.b===f))g+=r.city!=null?2+Math.min(2,mk)+Math.min(2,Math.floor(r.path.length/2)):3+Math.min(3,mk)+Math.min(3,Math.floor(r.path.length/2))+tradeTone(r.a,r.b);
  return g;
}
function cityPeaceful(f,c){return !!(c&&T(c.p).o==null&&!c.war[f]&&(c.patron==null||!atWar(f,c.patron)))}
function canCityTrade(f,c){return !!(S.fac[f]?.alive&&cityPeaceful(f,c)&&!c.trade?.[f]&&c.rel[f]>=20&&!(c.ban?.[f]>S.turn)&&!!landRoute(capitalOf(f),c.p))}
function cityTrade(f,c){if(!canCityTrade(f,c))return false;c.trade=c.trade||Array(NN).fill(false);c.trade[f]=true;log(`${fname(f)} opens a trade road to the free city of ${c.name}.`,f===0);return true}
function endCityTrade(f,c){if(!c?.trade?.[f])return false;c.trade[f]=false;c.rel[f]=Math.max(0,c.rel[f]-5);return true}
function canImproveRelations(f,target,city=false){
  if(!S.fac[f]?.alive||S.fac[f].gold<10)return false;
  if(city)return cityPeaceful(f,target)&&target.rel[f]<100&&target.improved?.[f]!==S.turn;
  return real(target)&&f!==target&&S.fac[target].alive&&!atWar(f,target)&&R(f,target).score<100&&R(f,target).improved?.[f]!==S.turn;
}
// Repeated presents wear off: each recent one makes the next weaker, and one is forgotten every four seasons.
function favour(r,f,add){const v=r.favours||(r.favours={}),x=v[f]||{n:0,t:S.turn},n=Math.max(0,x.n-Math.floor((S.turn-x.t)/4));if(add)v[f]={n:n+add,t:S.turn};return n}
const envoyGain=(f,o)=>Math.max(2,10-2*favour(R(f,o),f)),giftGain=(f,o)=>Math.max(4,20-4*favour(R(f,o),f));
function improveRelations(f,target,city=false){
  if(!canImproveRelations(f,target,city))return false;S.fac[f].gold-=10;
  if(city){target.improved=target.improved||Array(NN).fill(0);target.improved[f]=S.turn;courts(f,target);target.rel[f]=Math.min(100,target.rel[f]+cityEnvoyGain(f,target));favour(target,f,1);log(`An envoy improves ${fname(f)}'s relations with ${target.name}.`,f===0)}
  else{const r=R(f,target);r.improved=r.improved||{};r.improved[f]=S.turn;addRel(f,target,envoyGain(f,target),target===0?'theirs':'envoys');favour(r,f,1);rememberRelation(f,target,`${fname(f)} sent an envoy to improve relations.`);log(`${fname(f)} improves relations with ${fname(target)}.`,f===0||target===0)}
  return true;
}
// Each further city trusts a great protector less, and nobody protects more than three.
const MAX_WARDS=3,wardsOf=f=>S.cities.filter(c=>c.patron===f&&T(c.p).o==null).length,protectNeed=f=>40+15*wardsOf(f);
const cityEnvoyGain=(f,c)=>Math.max(4,10-2*favour(c,f)),cityGiftGain=(f,c)=>Math.max(5,15-3*favour(c,f));
function cityPeace(f,c){const F=S.fac[f],price=c?cityPeacePrice(f,c):0;if(!c?.war[f]||T(c.p).o!=null||F.gold<price)return false;F.gold-=price;c.gold+=price;cityEndWar(c,f);return true}
// A larger present pleases more, but not as much more as it costs.
const bySum=(gain,n)=>Math.max(1,Math.round(gain*Math.sqrt(n/25)));
function cityGift(f,c,n=25){const F=S.fac[f];c.gifted=c.gifted||Array(NN).fill(0);if(!cityPeaceful(f,c)||F.gold<n||n<5||c.gifted[f]===S.turn)return false;c.gifted[f]=S.turn;courts(f,c);F.gold-=n;c.gold+=Math.round(n*.6);c.rel[f]=Math.min(100,c.rel[f]+bySum(cityGiftGain(f,c),n));favour(c,f,2);S.cities.forEach(o=>{if(o!==c)o.rel[f]=Math.min(100,o.rel[f]+3)});return true}
function cityProtect(f,c){if(wardsOf(f)>=MAX_WARDS||c.rel[f]<protectNeed(f)||topFriend(c)!==f||c.patron!=null||T(c.p).o!=null||c.war[f])return false;return cityPatron(c,f)}
function cityWar(f,c){if(c.war[f]||T(c.p).o!=null||c.patron!=null)return false;c.war[f]=true;(c.warTurn||(c.warTurn={}))[f]=S.turn;c.rel[f]=0;if(c.trade)c.trade[f]=false;S.cities.forEach(o=>{if(o!==c)o.rel[f]=Math.max(0,o.rel[f]-15)});S.fac.forEach(F=>{if(F.id!==f&&F.alive)addRel(f,F.id,-2,'cities')});
  cityGrudge(c,f,30);log(`${cap1(fname(f))} declares war on the free city of ${c.name}.`,true);leagueAnswers(c,f);return true}
// Five famous generals for each crown, and after them a new man every few seasons, for rivals as well.
const MORE_GENS={'Prussia': ['Winterfeldt', 'Hülsen', 'Wedell', 'Fouqué', 'Belling', 'Tauentzien'], 'Britain': ['Amherst', 'Clive', 'Howe', 'Hawley', 'Sackville', 'Conway'], 'France': ['Richelieu', 'Estrées', 'Contades', 'Montcalm', 'Noailles', 'Löwendal'], 'Austria': ['Hadik', 'Nádasdy', 'Batthyány', 'Neipperg', 'Traun', 'Beck'], 'Russia': ['Buturlin', 'Chernyshov', 'Lacy', 'Panin', 'Golitsyn', 'Suvorov'], 'Sweden': ['Fersen', 'Rosen', 'Stackelberg', 'Löwen', 'Cronstedt', 'Sprengtporten'], 'Spain': ['Castelar', 'La Mina', 'Cevallos', 'Sarria', 'Aranda', 'Ricla'], 'Poland': ['Sapieha', 'Ogiński', 'Mokronowski', 'Bielinski', 'Rzewuski', 'Massalski']},GEN_WAIT=6;
function nextGeneral(f){const used=S.genUsed[f],N=NF(f),free=N.gens.find(n=>!used.includes(n));if(free)return free;if(genWait(f)>0)return null;
  const L=MORE_GENS[N.name]||N.gens,i=used.length-N.gens.length,name=L[i%L.length],again=Math.floor(i/L.length);return again?`${name} ${['II','III','IV','V','VI'][Math.min(4,again-1)]}`:name}
// Seasons until the next one is ready. Saves from before this rule have no date, so their next general is ready at once.
function genWait(f){return S.genUsed[f].length<NF(f).gens.length?0:Math.max(0,(S.genAt?.[f]??-99)+GEN_WAIT-S.turn)}
function generalHtml(a){
  if(a.gen)return '';const t=T(a.p),w=genWait(0),gold=S.fac[0].gold,why=t.o!==0?'Only on your own land':w?`Next general in ${seasonsText(w)}`:gold<GEN_COST?`Need ${GEN_COST-gold} more gold`:'';
  return `<button class="btn sm ${why?'off':''}" data-act="appoint" ${why?`data-why="Add general: ${why[0].toLowerCase()+why.slice(1)}."`:''}>Add general · ${why||GEN_COST+' gold'}</button>`}
function appointGeneral(f,a){
  const F=S.fac[f];if(a.gen||F.gold<GEN_COST||T(a.p).o!==f)return null;
  const name=nextGeneral(f);if(!name)return null;
  F.gold-=GEN_COST;S.genUsed[f].push(name);(S.genAt||(S.genAt={}))[f]=S.turn;a.gen={name,xp:0};generalRecord(a);log(`${cap1(fname(f))} appoints General ${name}.`,f!==0&&atWar(f,0));return name;
}

/* ============ economy: money and people ============ */
function income(f){
  const r=ownIncome(f);r.tithe=lordOf(f)!=null?Math.floor(Math.max(0,r.gold)*TITHE):0;
  r.vassals=vassalsOf(f).reduce((n,v)=>n+Math.floor(Math.max(0,ownIncome(v).gold)*TITHE),0);
  r.gold+=r.vassals-r.tithe;return r;
}
// Houses give room for 10 people, or 12 where a farm in the same land feeds them.
const houseRoom=t=>lvlB(t,'farm')?12:10;
function ownIncome(f){
  const F=S.fac[f],r={gold:0,popCap:0,popl:0,food:0,vpop:0,villages:0,towns:0,land:0,bld:0,cities:0};
  S.prov.forEach((t,i)=>{if(t.o!==f)return;const sz=G.size[i];
    r.land+=TER[t.t].gold*sz+(t.r?1:0);
    for(const x of bldsOf(t)){r.bld+=BLD[x.b].gold(sz,t)*(x.level>1?1.5:1)*(x.b==='farm'&&isWinter()?.5:1);if(x.b==='house')r.popCap+=houseRoom(t)*x.level;else if(x.b==='farm')r.food+=x.level;}
    switch(t.b){case'capital':r.bld+=8;r.popCap+=12;break;
      case'village':r.bld+=3;r.popCap+=4;r.vpop++;r.villages++;break;case'town':r.bld+=7;r.popCap+=8;r.vpop++;r.towns++;break;
      case'city':r.bld+=8;r.popCap+=8;r.vpop++;break}});
  S.cities.forEach(c=>{if(c.patron===f&&T(c.p).o==null)r.cities++});
  if(F.recovery&&T(F.recovery.refuge).o===f){r.bld+=8;r.popCap+=12}
  r.land=Math.round(r.land);r.bld=Math.round(r.bld);
  const u=unitsOf(f);
  r.tax=Math.round(F.pop*TAXG[F.tax]);r.popl=popNext(f)-F.popl;
  r.trade=tradeIncome(f);
  r.wage=Math.ceil(UT.reduce((s,t)=>s+u[t]*UNIT[t].up,0));
  r.ward=S.cities.reduce((n,c)=>n+(c.patron===f&&T(c.p).o==null?wardGold(c):0),0);r.gold=r.land+r.bld+r.tax+r.trade+r.ward-r.wage;
  return r;
}
function desert(f,frac,why){
  // Round at crown level: splitting into tiny detachments must not cancel unpaid losses.
  const armies=S.armies.filter(a=>a.f===f),total=unitsOf(f),quotas=applyLoss({...total},frac);
  if(!cnt(quotas)&&cnt(total)&&frac>0){const type=UT.reduce((best,t)=>total[t]>total[best]?t:best,'inf');quotas[type]=1}
  const lost=cnt(quotas);
  for(const type of UT)for(let n=0;n<quotas[type];n++){const a=armies.filter(a=>a.u[type]>0).sort((a,b)=>b.u[type]-a.u[type])[0];if(a)a.u[type]--}
  for(const a of armies)if(!cnt(a.u))removeArmy(a);
  if(lost)log(`${lost} ${fname(f)} soldiers deserted over ${why}.`,f===0);
}
// How many people come or go this season: popularity sets the pace, a village and up to three farms add to it, and the room for people is the limit.
function peopleGrowth(F,r,popl=F.popl){
  const vb=(r.vpop?1:0)+Math.min(isWinter()?1:3,r.food),pace=popl>=60?2+vb:popl>=40?1+vb:popl>=30&&vb?1:0;
  return F.pop>r.popCap?-1:pace?Math.min(pace,r.popCap-F.pop):popl<25&&F.pop>2?-1:0}
// The People number in one or two short lines: what is free, what comes next season, and what would raise it.
function peopleText(){
  const F=S.fac[0],r=income(0),popl=clamp(F.popl+r.popl,0,100),room=r.popCap-F.pop,g=peopleGrowth(F,r,popl);
  return `${F.pop} free to train. ${room>0?`Room for ${room} more`:'No room for more'}${g?`, ${g>0?'+':'−'}${Math.abs(g)} next season`:room>0?', but nobody comes':''}.\n${room<=0?'Houses make room.':popl<40?'Raise popularity to 40 and they come.':r.food<3||popl<60?`${[r.food<3?'Farms':'',popl<60?'popularity 60':''].filter(Boolean).join(' and ').replace(/^p/,'P')} bring them faster, houses make room.`:'Houses make more room.'}`}
function applyEconomy(f){
  const F=S.fac[f],r=income(f);F.popCap=r.popCap;
  let g=r.gold-r.vassals;if(F.ai&&g>0)g=Math.round(g*Dz().inc);
  F.gold+=g;tickMood(f);
  // Rival courts spend part of a very large hoard.
  if(F.ai&&F.gold>600)F.gold-=Math.floor((F.gold-600)*.15);
  if(r.tithe)S.fac[lordOf(f)].gold+=r.tithe;
  if(F.gold<0){F.gold=0;feel(f,'wages',-6);
    const paid=S.armies.filter(a=>a.f===f&&(a.u.hus||a.u.war));
    if(paid.length){for(const k of['hus','war']){const n=paid.reduce((s,a)=>s+a.u[k],0);if(n)log(`Unpaid, ${bandText(k,n)} ${n===1?'leaves':'leave'} ${F.name}.`,f===0)}paid.forEach(a=>{a.u.hus=a.u.war=0;if(!cnt(a.u))removeArmy(a)})}
    else desert(f,.08,'unpaid wages')}
  F.pop+=peopleGrowth(F,r);
  if(F.popl<REVOLT_AT&&Math.random()<(REVOLT_AT-F.popl)*.06){const cap=capitalOf(f);if(cap<0)return;
    const c=S.prov.map((t,i)=>i).filter(i=>T(i).o===f&&T(i).b!=='capital'&&!armyAt(i));
    if(c.length){c.sort((a,b)=>hop(b,cap)-hop(a,cap));T(c[0]).o=null;log(`Revolt in ${F.name}! ${placeName(c[0])} throws off the crown.`,f===0)}}
}
function beginConstruction(f,p,b,level,cost,time,kind,from=null){
  const F=S.fac[f],t=T(p);if(!F?.alive||!t||t.o!==f||projectAt(p)||F.gold<cost||(armyAt(p)&&armyAt(p).f!==f))return false;
  F.gold-=cost;(S.construction||(S.construction=[])).push({id:S.nextId++,f,p,b,level,kind,from,fromLevel:from?lvlB(t,from)||1:1,started:S.turn,ready:S.turn+time});return true;
}
function build(f,p,b){return canBuild(p,b)&&beginConstruction(f,p,b,1,buildCost(f,p,b),BUILD_TIME[b],'build')}
function buildRoad(f,p){const t=T(p);return !!t&&!t.road&&t.t!=='water'&&beginConstruction(f,p,'road',1,20,1,'road')}
function loseConstruction(p,f){const lost=(S.construction||[]).filter(q=>q.p===p&&q.f===f);if(!lost.length)return;
  S.construction=S.construction.filter(q=>!lost.includes(q));log(`Construction at ${placeName(p)} is lost with the province.`,f===0);
}
// A village that stays in the same hands grows into a town by itself.
const TOWN_AFTER=8;
function growTowns(){S.prov.forEach((t,p)=>{if(t.b!=='village'){delete t.grow;return}const a=armyAt(p);if(t.o==null||a&&a.f!==t.o){t.grow=0;return}
  if((t.growFor??t.o)!==t.o)t.grow=0;t.growFor=t.o;t.grow=(t.grow||0)+1;if(t.grow>=TOWN_AFTER){t.b='town';delete t.grow;delete t.growFor;log(`${placeName(p)} grows into a town.`,t.o===0);if(t.o===0)campaignEffect(p,'A new town')}})}
function tickConstruction(){const waiting=[];for(const q of S.construction||[]){const t=T(q.p);
  if(!S.fac[q.f]?.alive||t.o!==q.f){if(q.f===0)log(`Construction at ${placeName(q.p)} was lost when the province changed hands.`,true);continue}
  if(q.kind==='build'&&!canBuild(q.p,q.b))continue;
  if(q.kind==='upgrade'&&(BLD[q.from]&&!isWall(q.from)?lvlB(t,q.from)!==q.fromLevel:t.b!==q.from))continue;
  if(q.ready>S.turn||(armyAt(q.p)&&armyAt(q.p).f!==q.f)){waiting.push(q);continue}
  if(q.kind==='road')t.road=true;else if(q.kind==='build')addB(t,q.b,q.level);else if(t.b===q.from){t.b=q.b;t.level=q.level}else t.x.find(x=>x.b===q.b).level=q.level;
  if(q.f===0)campaignEffect(q.p,'Completed');
  log(`${q.b==='road'?'Road':q.b==='town'?'Town':BLD[q.b].n+(q.level>1?' level '+q.level:'')} completed at ${placeName(q.p)}.`,q.f===0);
 }S.construction=waiting;
}
function progressHtml(q,label){const total=Math.max(1,q.ready-q.started),done=clamp(S.turn-q.started,0,total),percent=Math.round(100*done/total),left=Math.max(0,q.ready-S.turn);
 return `<div class="project"><div class="row" style="justify-content:space-between"><b>${esc(label)}</b><span>${left?left+' season'+(left===1?'':'s')+' left':'Ready · site occupied'}</span></div><div class="meter" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-valuetext="${done} of ${total} seasons complete"><i style="width:${percent}%;background:var(--brass)"></i></div></div>`;
}
function constructionHtml(p=null){const queue=(S.construction||[]).filter(q=>q.f===0&&(p==null||q.p===p));if(!queue.length)return '';
 return `<div class="sec"><div class="lbl">Building now</div>${queue.map(q=>progressHtml(q,(q.b==='road'?'Road':q.b==='town'?'Town':BLD[q.b].n)+(q.level>1?' · level '+q.level:'')+(p==null?' · '+placeName(q.p):''))).join('')}</div>`;
}
// One short chip for each troop type this land cannot train: where to train it, or what it still needs.
const TROOP_NEEDS={inf:'barracks',cav:'barracks',art:'a foundry',how:'a foundry'};
function lockedTroopsHtml(p=null){
  const L=Object.keys(TROOP_NEEDS).filter(k=>p==null||!recruitHere(0,p,k));if(!L.length)return'';
  return `<div class="locks">${L.map(k=>{const at=sitesFor(0,k)[0];return at!=null?`<button class="btn sm" data-act="site" data-p="${at}" data-card="train">${UNIT[k].s} at ${esc(placeName(at))} ›</button>`:`<span class="lock">${UNIT[k].s}: ${TROOP_NEEDS[k]}</span>`}).join('')}</div>`;
}
function recruit(f,p,type){
  const F=S.fac[f],t=T(p),unit=UNIT[type];if(!F?.alive||!t||!unit||!TRAINING[type]||t.o!==f||!recruitHere(f,p,type)||F.pop<1||F.gold<unitCost(f,type)||F.popl<(unit.popularity||0))return false;
  const a=armyAt(p);if(a&&a.f!==f)return false;F.gold-=unitCost(f,type);F.pop--;if(unit.popularity)feel(f,'levy',-unit.popularity);
  S.recruitment=S.recruitment||[];S.recruitment.push({id:S.nextId++,f,p,type,started:S.turn,ready:S.turn+TRAINING[type]});
  if(f===0)S.pmix[type]++;return true;
}
function loseRecruitment(p,f){
  const lost=(S.recruitment||[]).filter(q=>q.p===p&&q.f===f);if(!lost.length)return;
  S.recruitment=S.recruitment.filter(q=>!lost.includes(q));log(`${lost.length} units in training were lost when ${placeName(p)} fell.`,f===0);
}
function tickRecruitment(){
  const waiting=[];for(const q of S.recruitment||[]){
    if(!S.fac[q.f]?.alive||T(q.p).o!==q.f){if(q.f===0)log(`Recruitment at ${placeName(q.p)} was lost when the province changed hands.`,true);continue}
    let a=armyAt(q.p);if(q.ready>S.turn||a&&a.f!==q.f){waiting.push(q);continue}
    if(!a){a={id:S.nextId++,f:q.f,p:q.p,u:zeroU(),mv:0,gen:null};S.armies.push(a)}
    mixArmy(a,{...zeroU(),[q.type]:1});a.u[q.type]++;armyRecord(a);if(!isHorse(q.type))a.mv=Math.min(a.mv,Math.max(0,1-(a.marched||0)));
    log(`${UNIT[q.type].n} finish training at ${placeName(q.p)} and join ${a.name}.`,q.f===0);
  }S.recruitment=waiting;
}
function recruitmentHtml(p=null){
 const queue=(S.recruitment||[]).filter(q=>q.f===0&&(p==null||q.p===p));if(!queue.length)return '';
 const groups=new Map();for(const q of queue){const k=[q.p,q.type,q.started,q.ready].join();groups.has(k)?groups.get(k).n++:groups.set(k,{q,n:1})}
 return `<div class="sec"><div class="lbl">In training</div>${[...groups.values()].map(({q,n})=>progressHtml(q,(n>1?n+' × ':'')+UNIT[q.type].n+(p==null?' · '+placeName(q.p):''))).join('')}</div>`;
}
// On the open map one line is enough; it unfolds into the full list.
function underWayHtml(){const n=(S.recruitment||[]).filter(q=>q.f===0).length,m=(S.construction||[]).filter(q=>q.f===0).length;
  return n||m?`<details class="sec"><summary>${[n?`${n} in training`:'',m?`${m} being built`:''].filter(Boolean).join(' · ')}</summary>${recruitmentHtml()}${constructionHtml()}</details>`:''}
// Two bands sell their service: Russian hussars, and native warriors from across the sea. Each waits at the border for a year.
const BANDS={hus:{key:'merc',price:30,one:'squadron',many:'squadrons of Russian hussars',come:n=>`A band of ${n} squadrons of Russian hussars offers its sabres`},
  war:{key:'braves',price:24,one:'band',many:'bands of Native American warriors',come:n=>`${n} bands of Native American warriors have crossed the sea and offer to fight for a crown`}};
const bandText=(k,n)=>n===1?BANDS[k].many.replace(BANDS[k].one+'s','1 '+BANDS[k].one):`${n} ${BANDS[k].many}`;
const until=o=>`${SEASONS[(o.until-1)%4].toLowerCase()} ${1740+Math.floor((o.until-1)/4)}`;
function hireHussars(f,n,kind='hus'){
  const key=BANDS[kind].key,F=S.fac[f],cap=capitalOf(f);if(!S[key]||cap<0)return 0;
  let a=armyAt(cap);if(a&&a.f!==f)return 0;
  n=Math.min(n,S[key].n,Math.floor(F.gold/S[key].price));if(n<=0)return 0;
  F.gold-=n*S[key].price;S[key].n-=n;
  if(!a){a={id:S.nextId++,f,p:cap,u:zeroU(),mv:0,gen:null};S.armies.push(a)}
  mixArmy(a,{...zeroU(),[kind]:n});a.u[kind]+=n;if(f===0)S.pmix[kind]+=n;
  log(`${bandText(kind,n)} ${n===1?'enters':'enter'} ${F.name}'s pay.`,f!==0&&atWar(f,0));
  if(!S[key].n)S[key]=null;return n;
}
function mercSeason(){
  if(S.merc&&S.turn>S.merc.until)S.merc=null;
  if(S.braves&&S.turn>S.braves.until)S.braves=null;
  const come=kind=>{const b=BANDS[kind],o=S[b.key]={n:3+Math.floor(Math.random()*3),price:b.price,until:S.turn+4};log(`${b.come(o.n)}, at ${o.price} gold each. They wait until ${until(o)}.`,true)};
  if(!S.merc&&Math.random()<.18)come('hus');
  // The first warriors come early, so that everybody gets to know them.
  if(!S.braves&&Math.random()<(S.bravesSeen?.16:S.turn>2?.5:0)){S.bravesSeen=true;come('war')}
}
const sitesFor=(f,type)=>S.prov.map((t,i)=>i).filter(i=>T(i).o===f&&recruitHere(f,i,type)&&!(armyAt(i)&&armyAt(i).f!==f));

/*__DIPLOMACY__*/
/*__CITIES__*/
/* ============ AI ============ */
function threat(f){
  const cap=capitalOf(f);if(cap<0)return false;
  const g=armyAt(cap),gp=(g&&g.f===f?armyStr(g):0)+strength(garrisonOf({b:'capital'}),GENERIC)*1.4;
  return S.armies.some(a=>atWar(f,a.f)&&hop(a.p,cap)<=2&&armyStr(a)>gp*.7);
}
// A crown builds the army its own temper asks for. It does not look at what anybody else has.
function desiredMix(f){
  const out={...STRATS[S.fac[f].strat].mix};if(anyWar(f)){out.how+=.04;out.art+=.03}if(S.fac[f].gold<60)out.mil+=.15;return out;
}
// Guns are a small part of any army: two to begin with, and one more for every nine troops.
const gunsOf=u=>u.art+u.how,gunLimit=n=>2+Math.min(Math.floor(n/9),10+Math.floor(n/40));
// Crowns from before this rule may own far too many guns. Each season some of those gunners take up muskets instead.
function aiRetrain(f){
  const u=unitsOf(f),over=gunsOf(u)-Math.ceil(gunLimit(cnt(u))*1.15);if(over<=0)return 0;
  let left=Math.min(over,Math.max(1,Math.ceil(over*.18))),done=0;
  for(const a of S.armies.filter(a=>a.f===f).sort((x,y)=>gunsOf(y.u)/cnt(y.u)-gunsOf(x.u)/cnt(x.u)))for(const t of['art','how'])while(left&&a.u[t]&&gunsOf(a.u)>1){a.u[t]--;a.u.inf++;left--;done++}
  return done;
}
function aiSite(f,b){
  const cap=capitalOf(f);if(cap<0)return null;
  const rivals=S.fac.filter(F=>F.alive&&F.id!==f).map(F=>capitalOf(F.id)).filter(c=>c>=0);
  const c=S.prov.map((t,i)=>i).filter(i=>T(i).o===f&&!projectAt(i)&&canBuild(i,b));
  if(!c.length)return null;
  if(isWall(b)){const near=c.filter(i=>i!==cap&&hop(i,cap)<=1);if(!near.length)return null;const d=i=>Math.min(...rivals.map(r=>hop(i,r)));near.sort((a,b)=>d(a)-d(b));return near[0]}
  if(b==='farm'){const rv=c.filter(i=>T(i).r);if(rv.length)return rv[0]}
  const crowd=Object.fromEntries(c.map(i=>[i,civilOf(T(i)).length*1.6]));c.sort((a,b)=>(G.size[b]-G.size[a])*.7+hop(a,cap)-hop(b,cap)+crowd[a]-crowd[b]);return c[0];
}
function bestEcon(f){
  const F=S.fac[f],cut=saving(f,'sawmill'),full=F.pop>=F.popCap-2,extra={farm:!full&&S.prov.filter(t=>t.o===f&&lvlB(t,'farm')).length<3?5:0,sawmill:cut<.3?3:0,mine:saving(f,'mine')<.3?3:0,market:0};let best=null,bv=0;
  S.prov.forEach((t,i)=>{if(t.o!==f||projectAt(i))return;for(const b of['farm','sawmill','mine','market']){if(!canBuild(i,b))continue;const cost=buildCost(f,i,b,cut),v=(BLD[b].gold(G.size[i],t)+extra[b])/cost;if(v>bv){bv=v;best={p:i,b,cost}}}});
  return best;
}
function aiBuild(f){
  const F=S.fac[f],st=F.strat,g=F.genome;
  const rich=F.gold>300;const has=b=>S.prov.some(t=>t.o===f&&lvlB(t,b)>0)||(S.construction||[]).some(q=>q.f===f&&q.b===b),count=b=>S.prov.filter(t=>t.o===f&&lvlB(t,b)>0).length+(S.construction||[]).filter(q=>q.f===f&&q.b===b).length;
  const fearPlayer=earlyAggressor()&&S.turn<16&&(bordering(f,0)||st==='turtle');
  const want=[];
  if(F.pop>=F.popCap-1||rich&&F.pop>=F.popCap-6)want.push('house');
  if(F.popl<58&&F.gold>90)want.push('church');
  if(!has('barracks')&&(S.turn>=3||st==='militarist'))want.push('barracks');
  const forts=(st==='turtle'?3:1)+(fearPlayer?1:0)+(g.fort>1.25?1:0)-(g.fort<.75?1:0);
  if((st==='turtle'||threat(f)||fearPlayer||g.fort>1.3||rich)&&count('fort')+count('palisade')+count('trench')<forts)want.push(F.gold>=BLD.fort.cost+15?'fort':F.gold>=BLD.palisade.cost+15?'palisade':'trench');
  if(!has('foundry')&&(S.turn>=10||(S.turn>=6&&st!=='diplomat')))want.push('foundry');
  let built=0;const maxB=F.gold>500?6:rich?4:F.gold>150?3:2;
  for(const b of want){if(built>=maxB)break;const s=aiSite(f,b);if(s!=null&&build(f,s,b))built++}
  const roadSite=S.prov.findIndex((t,p)=>t.o===f&&!t.road&&!projectAt(p)&&nbrs(p).some(q=>T(q).o===f&&(T(q).road||T(p).b==='capital')));if(roadSite>=0&&F.gold>160&&built<maxB&&buildRoad(f,roadSite))built++;
  while(built<maxB){const e=bestEcon(f);if(!e||F.gold<e.cost+20)break;build(f,e.p,e.b);built++}
}
function aiTax(f){const F=S.fac[f];if(F.popl>72&&F.tax<3)F.tax++;else if(F.popl<45&&F.tax>0)F.tax--;else if(F.strat==='economist'&&F.popl>60&&F.tax<2)F.tax++}
function aiRecruit(f){
  const F=S.fac[f],st=STRATS[F.strat],hot=anyWar(f)||threat(f),g=F.genome;aiRetrain(f);if(!hot&&aiStandDown(f))return;
  if(S.merc&&hot&&F.gold>110&&income(f).gold>4)hireHussars(f,Math.floor((F.gold-60)/S.merc.price));
  // Warriors are for crowns with woods to defend, or to fight through.
  if(S.braves&&F.gold>(hot?100:220)&&income(f).gold>4&&(unitsOf(f).war||0)<5&&S.prov.some((t,i)=>t.t==='forest'&&(t.o===f||nbrs(i).some(q=>T(q).o===f))))hireHussars(f,Math.min(3,Math.floor((F.gold-60)/S.braves.price)),'war');
  if(F.gold>140){const a=S.armies.filter(a=>a.f===f&&!a.gen&&cnt(a.u)>=6&&T(a.p).o===f).sort((x,y)=>cnt(y.u)-cnt(x.u))[0];if(a)appointGeneral(f,a)}
  let reserve=F.gold-Math.floor(F.gold*Math.min(1,(hot?Math.max(st.spend,.8):st.spend*.6)*Dz().spend*g.spend));
  if(F.gold>180)reserve=Math.min(reserve,60);
  const want=desiredMix(f),have=unitsOf(f);for(const q of S.recruitment||[])if(q.f===f)have[q.type]++;
  let net=income(f).gold;
  for(let i=0;i<(F.gold>180?14:9);i++){
    if(F.pop<=(hot?0:1)||net<-3-Math.max(0,F.gold-150)/25)break;
    const tot=cnt(have)+1;let best=null,bd=-9;
    for(const t of UT){if(!sitesFor(f,t).length||F.gold<unitCost(f,t)||F.popl<(UNIT[t].popularity||0)||F.gold-unitCost(f,t)<reserve||(t==='art'||t==='how')&&gunsOf(have)>=gunLimit(tot))continue;const d=want[t]-have[t]/tot;if(d>bd){bd=d;best=t}}
    if(!best)break;
    const cap=capitalOf(f),sites=sitesFor(f,best);
    sites.sort((a,b)=>(T(a).b==='capital'?0:1)-(T(b).b==='capital'?0:1)||hop(a,cap)-hop(b,cap));
    if(!recruit(f,sites[0],best))break;have[best]++;net-=UNIT[best].up;
  }
}
function bfs(f,src){
  const dist=new Array(G.n).fill(-1),prev=new Array(G.n).fill(-1),q=[src];dist[src]=0;
  while(q.length){const c=q.shift();if(c!==src&&needsFight(f,c))continue;
    for(const n of nbrs(c)){if(dist[n]>=0||!canStep(f,n))continue;dist[n]=dist[c]+1;prev[n]=c;q.push(n)}}
  return{dist,prev,src};
}
function firstStep(g,goal){let c=goal;while(g.prev[c]!==g.src){c=g.prev[c];if(c<0)return null}return c}
// What an attacking force needs, compared with its paper strength. Intact walls stop everyone without guns.
function assaultOdds(f,a,i,defU){
  const t=T(i),wall=wallsOf(t),guns=a.u.art+a.u.how*2,foe=armyAt(i),as=(1+.06*lvlOf(a.gen))*armyForm(a)/(foe&&foe.f!==f?armyForm(foe):1);let need=1.15;
  if(wall&&garrisonOf(t)){if(guns<(wall==='palisade'?1:2))return 0;need=t.o!==0&&armyAt(i)?.f!==0?1.1:wall==='palisade'?1.3:guns>=5?1.4:1.75}else if(trenchIn(t)&&foe)need*=1.12;
  return strength(a.u,defU)*as/(strength(defU,a.u)*defMult(i,a.u)*need||1);
}
function aiTarget(f,a,near=99){
  const g=bfs(f,a.p),cap=capitalOf(f),war=anyWar(f),ex=S.fac[f].genome.expand;
  if(cap>=0&&threat(f)&&a.p!==cap&&g.dist[cap]>0&&g.dist[cap]<=4)return firstStep(g,cap);
  const L=leader();let best=null,bs=0;
  for(let i=0;i<G.n;i++){if(g.dist[i]<=0||g.dist[i]>near)continue;
    const t=T(i),ha=armyAt(i);let val=0,defU=null;
    if(ha&&ha.f!==f){if(!atWar(f,ha.f))continue;val=2+cnt(ha.u)/3;defU=ha.u}
    if(t.o!=null&&t.o!==f&&atWar(f,t.o)){val=Math.max(val,(t.b==='capital'?16:t.b==='city'?6:t.fallenCapital!=null?9:t.b==='town'?5:t.b==='village'?4:t.b?3:1.4)+G.size[i]*.3);if(t.o===L)val*=1.2;const gg=garrisonOf(t);if(gg)defU=defU?addU(defU,gg):gg}
    else if(t.rise){if(t.rise.from===f&&!ha){val=9+G.size[i];defU=garrisonOf(t)}}
    else if(t.o==null&&!ha){
      if(t.b==='city'){val=(6+(S.fac[f].strat==='militarist'?2:0))*ex;defU=garrisonOf(t)}
      else if(!war||t.b==='village')val=((t.b==='village'?4:1)+G.size[i]*.35+(nbrs(i).some(j=>T(j).o===f)?.6:0))*ex;
    }
    if(S.fac[f].recovery?.p===i&&atWar(f,t.o))val+=24;
    if(!val)continue;
    if(defU&&assaultOdds(f,a,i,defU)<1)continue;
    const s=val/(g.dist[i]+1);if(s>bs){bs=s;best=i}
  }
  return best==null?null:firstStep(g,best);
}
async function aiMilitary(f){
  const F=S.fac[f],cap=capitalOf(f);if(cap<0)return;
  const fear=earlyAggressor()&&S.turn<15&&bordering(f,0)?2:0,war=anyWar(f);
  const gt=STRATS[F.strat].garrison+Dz().garrison+(threat(f)?3:0)+fear+Math.round((F.genome.fort-1)*3)+Math.floor(S.turn/20);
  const ca=armyAt(cap);
  if(ca&&ca.f===f&&ca.mv>0&&cnt(ca.u)>gt+1&&!threat(f)&&!stayToHeal(f,ca)){
    const part=zeroU();let left=cnt(ca.u)-gt;
    for(const t of['hus','cav','how','art','war','inf','mil']){const k=Math.min(left,t==='inf'||t==='mil'||t==='war'?ca.u[t]:Math.ceil(ca.u[t]*.8));part[t]=k;left-=k}
    const step=aiTarget(f,{...ca,u:part})??(war?aiJoin(f,{...ca,u:part}):null);if(step!=null){const moved=await moveArmy(ca,step,part);if(moved&&ca.gen&&S.armies.includes(ca)){const na=S.armies.find(x=>x.f===f&&x.p===step);if(na&&!na.gen&&cnt(na.u)>cnt(ca.u)){na.gen=ca.gen;ca.gen=null}}}
  }
  // At war the smaller armies march to the main one, unless there is an easy prize next door.
  const field=S.armies.filter(a=>a.f===f&&a.p!==cap).sort((a,b)=>armyStr(b)-armyStr(a)),main=field[0];
  for(const a of field){let guard=4;
    if(stayToHeal(f,a)){const home=wayHome(f,a);if(home!=null)await moveArmy(a,home);continue}
    while(guard--&&a.mv>0&&S.armies.includes(a)&&S.fac[f].alive&&!S.over){
      const s=war&&a!==main?aiTarget(f,a,1)??aiJoin(f,a):aiTarget(f,a);
      if(s==null||!(await moveArmy(a,s)))break;checkOver()}}
}
// A worn army of a rival rests until it is fit again, unless its capital is in danger. In the snow it is more careful.
function stayToHeal(f,a){const h=health(a);if(threat(f)){a.rests=false;return false}if(h<(isWinter()?55:45))a.rests=true;else if(h>=75)a.rests=false;if(a.rests&&!a.marched)a.camp=S.turn;return !!a.rests}
// One step back to own land, if it stands outside it.
function wayHome(f,a){if(T(a.p).o===f)return null;return nbrs(a.p).find(q=>T(q).o===f&&canStep(f,q)&&!needsFight(f,q)&&!armyAt(q))??null}
function aiJoin(f,a){
  const main=S.armies.filter(x=>x.f===f&&x.id!==a.id&&x.p!==capitalOf(f)).sort((x,y)=>armyStr(y)-armyStr(x))[0];if(!main||armyStr(main)<strength(a.u,GENERIC))return null;
  const g=bfs(f,a.p);if(g.dist[main.p]<=0||g.dist[main.p]>8)return null;const s=firstStep(g,main.p);return s!=null&&!needsFight(f,s)?s:null;
}
// Strength that would stand on each side of a war between a and o.
function warOdds(a,o){
  let mine=realmPower(a),theirs=realmPower(o);
  for(const F of S.fac){const x=F.id;if(!F.alive||x===a||x===o||sameRealm(x,a)||sameRealm(x,o))continue;
    if(atWar(x,o))mine+=facPower(x)*.5;else if(allied(x,o)&&!allied(x,a)&&R(x,o).score>25)theirs+=facPower(x)*.6}
  return mine/(theirs||1);
}
// How much stronger a crown wants to be before it attacks: friendship, treaties, trade and marriage all hold it back.
function warNeed(ai,o){const A=S.fac[ai],r=R(ai,o);return STRATS[A.strat].war*Dz().war/A.genome.agg*clamp(1+r.score/60,.75,2)*(TREATIES.includes(r.st)&&!hasCause(ai,o)?1.3:1)*(r.married?1.5:1)*(r.trade?1.12:1)*(causesOf(ai,o).length?.9:1.06)*(goalKey()==='total'&&lordOf(o)===ai?.9:1)*(o===0&&r.wary>=S.turn?1.25:1)}
function preyOf(ai){return S.fac.filter(F=>F.alive&&F.id!==ai&&!allied(ai,F.id)&&bordering(ai,F.id)).map(F=>[warOdds(ai,F.id),F.id]).filter(x=>x[0]>.95).sort((a,b)=>b[0]-a[0])[0]?.[1]??null}
function aiVassal(ai){
  const l=lordOf(ai),A=S.fac[ai],r=R(ai,l),odds=facPower(ai)/(realmPower(l)-facPower(ai)*.6||1),busy=S.fac.some(F=>F.alive&&F.id!==ai&&atWar(l,F.id));
  if(S.turn-(A.lordSince||0)>=8&&r.score<40&&odds>(busy?.4:.7)/A.genome.agg*clamp(1+r.score/60,.6,1.7)&&Math.random()<.25){declareWar(ai,l);return}
  S.fac.forEach(O=>{const o=O.id;if(o!==ai&&O.alive&&!R(ai,o).trade&&!atWar(ai,o)&&R(ai,o).score>0&&Math.random()<.12)propose(ai,o,'tradepact')});
}
function aiDiplomacy(ai){
  if(lordOf(ai)!=null)return aiVassal(ai);
  const A=S.fac[ai],st=STRATS[A.strat],g=A.genome,L=leader(),foes=()=>S.fac.filter(F=>F.alive&&F.id!==ai&&atWar(ai,F.id)).map(F=>F.id);
  // The neighbour it would beat most easily gets no friendly treaties.
  const prey=preyOf(ai);
  // Surrender to the strongest enemy rather than be wiped out.
  const worst=foes().filter(o=>lordOf(o)==null).sort((a,b)=>realmPower(b)-realmPower(a))[0];
  if(worst!=null&&stance(ai,worst,'vassal')>0&&Math.random()<.4){propose(ai,worst,'vassal');if(lordOf(ai)!=null)return}
  S.fac.forEach(O=>{const o=O.id;if(o===ai||!O.alive||lordOf(ai)!=null)return;
    const r=R(ai,o),pa=realmPower(ai),po=realmPower(o)||1,odds=warOdds(ai,o),mine=lordOf(o)===ai;
    if(r.st==='truce'){if(r.until-S.turn<=1&&willing(ai,o,'peace')&&Math.random()<.6)propose(ai,o,'peace');return}
    if(r.st==='war'){
      if(lordOf(o)!=null)return;
      const age=S.turn-r.since,fronts=foes().filter(x=>lordOf(x)==null).length,pay=Math.min(80,Math.floor(A.gold*.3/5)*5);
      if(o===0&&pa>po*1.8&&age>=2&&lordOf(0)==null&&Math.random()<.3){propose(ai,0,'submit');return}
      if(odds<.75&&age>=3&&Math.random()<.5/g.agg)propose(ai,o,'peace',odds<.5&&pay>=15?{gold:pay}:{});
      else if((odds<.95&&age>=2||fronts>1)&&Math.random()<.25)propose(ai,o,'truce',odds<.6&&pay>=15?{gold:Math.ceil(pay/2)}:{});
      else if(age>=14&&odds<1.4&&Math.random()<.15)propose(ai,o,'peace');
      return}
    // Everyone against the crown that is about to rule Europe.
    if(o===L&&!mine&&S.turn>=Dz().warFrom&&!allied(ai,o)){
      let sum=pa;for(const F of S.fac)if(F.alive&&F.id!==ai&&F.id!==L&&!sameRealm(F.id,L)&&!sameRealm(F.id,ai)&&(atWar(F.id,L)||allied(F.id,ai)))sum+=facPower(F.id);
      if(sum>po*(S.fac[L].hold?.6:.9)&&bordering(ai,o)&&Math.random()<(S.fac[L].hold?.7:.25)){for(const x of foes())propose(ai,x,'truce');declareWar(ai,o);return}}
    const busy=foes().length>0;
    const need=warNeed(ai,o);
    const distrust=o===0&&trust()<.5&&pa>po;
    if((odds>need||distrust)&&S.turn>=Dz().warFrom&&!busy&&(!allied(ai,o)||mine&&S.turn-(O.lordSince||0)>=(goalKey()==='total'?6:12)&&r.score<25)&&bordering(ai,o)&&Math.random()<(A.strat==='militarist'?.45:.28)*g.agg*(mine?goalKey()==='total'?.6:.3:1)){if(o!==0||!threatenPlayer(ai))declareWar(ai,o);return}
    if(o===prey)return;
    if(r.st==='neutral'&&r.score>4&&!cooling(ai,o)&&Math.random()<.3){propose(ai,o,'pact');return}
    if(!r.trade&&r.score>0&&Math.random()<(A.strat==='economist'?.35:.18)*g.trade){propose(ai,o,'tradepact');return}
    if(r.st==='peace'&&lordOf(o)==null&&stance(ai,o,'alliance')>0&&(commonEnemy(ai,o)||L!=null)&&Math.random()<.4){propose(ai,o,'alliance');return}
    if(canMarry(ai,o)&&r.score>=35&&!cooling(ai,o)&&Math.random()<.08){propose(ai,o,'marriage');return}
    if(o===0&&A.strat==='militarist'&&pa>po*1.8&&r.score<10&&!allied(ai,o)&&Math.random()<.2){propose(ai,o,'tribute',{amount:30});return}
    // A rich crown buys land on its border from the player.
    if(o===0&&A.gold>220&&r.score>-20&&Math.random()<.06){const p=tradableLand(0,ai).sort((a,b)=>landWorth(b)-landWorth(a))[0];if(p!=null)propose(ai,0,'deal',{deal:{...freshDeal(),giveLand:p,askGold:Math.min(Math.floor(A.gold*.6/5)*5,Math.ceil(landWorth(p)*1.5/5)*5)}})}
  });
  // One envoy a season to a useful friend: an enemy's enemy, a fellow victim of the leader, or a strong neighbour.
  if(A.gold>60&&lordOf(ai)==null){
    const friend=S.fac.filter(O=>O.alive&&O.id!==ai&&O.id!==L&&canImproveRelations(ai,O.id)&&R(ai,O.id).score<45).map(O=>{const o=O.id;return[(commonEnemy(ai,o)?3:0)+(L!=null&&L!==ai?2:0)+(bordering(ai,o)&&realmPower(o)>realmPower(ai)?1.5:0)+(A.strat==='diplomat'?1.5:0)+(R(ai,o).score>0?.8:0)+Math.random(),o]}).sort((a,b)=>b[0]-a[0])[0];
    if(friend&&friend[0]>2&&Math.random()<.5)improveRelations(ai,friend[1])}
}
async function aiTurn(f){const F=S.fac[f];if(!F.alive||S.over)return;if(!aiRestless(f))aiDiplomacy(f);aiSpark(f);aiTax(f);aiBuild(f);aiCities(f);aiRecruit(f);await aiMilitary(f)}

/* ============ turn ============ */
const movementAllowance=a=>a.u.mil+a.u.inf+a.u.art+a.u.how+(a.u.war||0)===0?2:1;
function resetMoves(){S.armies.forEach(a=>{a.mv=movementAllowance(a);a.marched=0})}
// Silence refuses a demand or an ally's call; other offers simply lapse.
// A personal letter is no demand: it waits.
// A treaty that runs out may also wait, until its last season.
const demands=()=>S.inbox.filter(m=>m.type!=='word'&&m.type!=='event'&&!(m.type==='renew'&&tieLeft(0,m.from,m.k)>1));
// One way to count letters everywhere: all of them, and how many want an answer before the season ends.
function letterText(){const all=S.inbox.length,n=demands().length;return n?all===1?'1 letter needs an answer':n===all?`${n} letters need an answer`:`${n} of ${all} letters need${n===1?'s':''} an answer`:`${all} letter${all===1?'':'s'} to read`}
function leaveLetters(){let m;while(m=demands()[0]){const i=S.inbox.indexOf(m);if(['tribute','join','ultimatum','defied'].includes(m.type))answer(i,false);else S.inbox.splice(i,1)}}
async function endTurn(from=1){
  if(UI.busy)return;
  S.inbox=S.inbox.filter(validEnvoy);
  if(S.over)return;
  // Letters never block the season: a second tap leaves them unanswered.
  if(from===1&&demands().length){if(!UI.headless&&UI.confirm!=='end'){UI.confirm='end';toast(`${letterText()}. Tap End season again to refuse.`);return}leaveLetters()}
  UI.busy=true;if(!UI.headless){$('endbtn').disabled=true;$('hint').textContent='Your rivals are moving…'}
  try{
    S.sel=null;if(from===1)S.report=[];S.lastBattle=null;UI.confirm=null;
    for(let f=from;f<NN;f++){await aiTurn(f);checkOver();if(S.over)break}
    if(!S.over){
      S.fac.forEach(F=>{if(F.alive)applyEconomy(F.id)});
      S.armies.forEach(a=>{const t=T(a.p);if(t.o==null&&t.b!=='city'){t.o=a.f;if(t.b==='village')log(`${cap1(fname(a.f))} claims the village of ${placeName(a.p)}.`,a.f===0)}});
      tickCalm();relationDrift();tickTies();tickPromises();tickBacking();tickBlockade();courtsTurn();citiesTurn();mercSeason();
      tickRecoveries();checkOver();tickGoals();
      restArmies();S.turn++;growTowns();tickConstruction();tickRecruitment();tickRisings();resetMoves();S.scars=S.scars.filter(s=>S.turn-s.t<6);crownsSpeak();crownsBarter();seasonEvent();
    }
    checkOver();save();
  }finally{UI.busy=false}
  if(!UI.headless){render();showMoments()||showNews()}
}
function checkOver(){
  if(S.over){learnFromGame(S.over.win?'win':'loss');return}
  for(const F of S.fac){const r=F.recovery;if(!F.alive||!r||T(r.refuge).o===F.id)continue;
    const next=S.prov.findIndex(t=>t.o===F.id);if(next>=0)r.refuge=next;else{const by=T(r.p).o;eliminate(F.id,real(by)?by:r.by,0)}}
  if(!S.fac[0].alive)S.over={win:false,kind:'fallen',by:S.fac[0].fell?.by,t:S.turn,why:`Your capital has fallen${real(S.fac[0].fell?.by)&&S.fac[0].fell.by?` to ${fname(S.fac[0].fell.by)}`:''}, and with it your crown.`};
  else if(S.fac.slice(1).every(F=>!F.alive))S.over={win:true,kind:'total',t:S.turn,why:`In ${year()} every rival crown has fallen to ${S.fac[0].name}.`};
  if(S.over)learnFromGame(S.over.win?'win':'loss');
  tickConcord();
}
// A battle left unfinished (the game was closed) is fought out by the officers.
async function finishPending(){
  const q=S.pending;if(!q)return;S.pending=null;const a=S.armies.find(a=>a.id===q.a);
  UI.finishing=true;try{if(a&&canMove(a,q.p))await moveArmy(a,q.p,q.part,!!q.night)}finally{UI.finishing=false}
  log(`The game was closed during the battle at ${placeName(q.p)}, so your officers fought it to the end.`,true);
  checkOver();save();if(q.f!==0&&!S.over)await endTurn(q.f+1);else{render();showMoments()||showNews()}
}

/* ============ inbox & player diplomacy ============ */
function inboxText(m){
  if(m.city!=null)return cityLetter(m);
  if(m.type==='word')return WORDS[m.k].say(m);
  if(m.type==='event')return eventText(m);
  const n=fname(m.from);
  switch(m.type){
    case'peace':return`${n} sues for peace${m.gold?` and offers ${m.gold} gold`:' and offers to end the war'}.`;
    case'truce':return`${n} proposes a cease-fire of ${TRUCE_LEN} seasons${m.gold?` and pays ${m.gold} gold for it`:''}. If no peace is signed by then, the war resumes.`;
    case'pact':return`${n} proposes a treaty of non-aggression for ${TIE.peace} seasons.`;
    case'renew':return`Our ${TIE_NAME[m.k]} ends in ${seasonsText(Math.max(1,tieLeft(0,m.from,m.k)))}. ${m.price?`We renew it for ${m.price} gold.`:'Shall we renew it?'}`;
    case'tradepact':return`${n} proposes a trade pact. A caravan road between your capitals would pay gold to both crowns every season.`;
    case'alliance':return`${n} proposes an alliance against your common enemies.`;
    case'tribute':return`${n} demands ${m.amount} gold in tribute. Refusal may mean war.`;
    case'vassal':return`${n} is beaten and offers to surrender. It would become your protectorate: it pays you a quarter of its income, follows you to war, and you must defend it.`;
    case'submit':return`${n} demands your surrender. You would keep your land and army, pay a quarter of your income and follow ${n} to war. You can revolt later.`;
    case'deal':{const d=dealParts(m.deal);return`${n} offers a deal. You give ${d.give}; you get ${d.get}.`}
    case'marriage':return`${n} offers a royal marriage. It binds your crowns; betrayal would cost far more.`;
    case'ultimatum':return`Ultimatum from ${n}: ${m.d.k==='stop'?demandText(m.d):m.d.k==='peace'?`make ${demandText(m.d)}`:`give us ${demandText(m.d)}`}, or it is war.`;
    case'askstop':return`${n} asks you to ${demandText(m.d)}. ${m.d.w==='armies'?`Every army of yours must leave their border and stay away for ${PROMISE} seasons.`:`Your promise would hold for ${PROMISE} seasons.`}`;
    case'askblock':return`${n} calls for a trade blockade against ${fname(m.x)}, which has grown too strong. ${nameList(m.by)} would stop trading with it for ${BLOCK_LEN} seasons. Will you join?`;
    case'defied':return`${n} refuses your ultimatum (${demandText(m.d)}). Go to war, or back down and lose respect?`;
    case'insult':return`${NF(m.from).ruler.n} insults you in front of all Europe. For 4 seasons you may go to war without breaking your word.`;
    case'askland':return`${n} wants ${placeName(m.p)} back. It was theirs.`;
    case'askcut':return`${n} asks you to ${allied(0,m.x)?'leave your alliance':'stop trading'} with ${fname(m.x)}, its enemy.`;
    case'askaid':return`${n} is at war and asks for ${m.amount} gold.`;
    case'join':return`Your ally ${n} has been attacked by ${fname(m.target)} and calls on you to join the war.`;
  }
}
function validEnvoy(m){
  if(m.city!=null)return validLetter(m);
  if(m.type==='event')return !!EVENTS[m.k]&&S.turn-m.t<WORD_LIFE;
  if(!S.fac[m.from]?.alive)return false;
  const r=R(0,m.from);
  if(m.type==='askstop')return r.st!=='war'&&validDemand(0,m.from,m.d);
  if(m.type==='askblock')return r.st!=='war'&&!S.block&&S.fac[m.x].alive&&!sameRealm(0,m.x);
  if(m.type==='word')return !!WORDS[m.k]&&S.turn-m.t<WORD_LIFE&&WORDS[m.k].ok(m);
  if(m.gold&&S.fac[m.from].gold<m.gold)m.gold=Math.floor(S.fac[m.from].gold);
  if(m.type==='vassal'||m.type==='submit')return r.st==='war'&&lordOf(0)==null&&lordOf(m.from)==null;
  if(m.type==='deal')return validDeal(m);
  if(m.type==='marriage')return canMarry(0,m.from);
  if(m.type==='ultimatum')return r.st!=='war'&&lordOf(0)==null&&validDemand(0,m.from,m.d);
  if(m.type==='defied'||m.type==='insult')return r.st!=='war';
  if(m.type==='askland')return r.st!=='war'&&tradableLand(0,m.from).includes(m.p);
  if(m.type==='askcut')return r.st!=='war'&&S.fac[m.x].alive&&atWar(m.from,m.x)&&!atWar(0,m.x)&&(R(0,m.x).trade||allied(0,m.x));
  if(m.type==='askaid')return r.st!=='war'&&!!anyWar(m.from);
  if(m.type==='renew')return validRenew(m);
  if(m.type==='peace'||m.type==='truce')return r.st==='war';
  if(m.type==='pact')return r.st==='neutral';
  if(m.type==='alliance')return r.st==='peace';
  if(m.type==='tradepact')return r.st!=='war'&&!r.trade;
  if(m.type==='join')return allied(0,m.from)&&S.fac[m.target]?.alive&&atWar(m.from,m.target)&&!atWar(0,m.target);
  if(m.type==='tribute')return r.st!=='war'&&r.st!=='alliance'&&lordOf(0)==null;
  return false;
}
function answer(i,yes){
  const m=S.inbox[i];if(!m)return;S.inbox.splice(i,1);
  const P=S.fac[0],f=m.from;if(!validEnvoy(m)){save();return}
  if(m.city!=null){answerLetter(m,yes);checkOver();save();return}
  if(m.type==='word'||m.type==='event'){save();return}
  if(yes){
    if(m.gold&&(m.type==='peace'||m.type==='truce')){S.fac[f].gold-=m.gold;P.gold+=m.gold;log(`${fname(f)} pays you ${m.gold} gold.`,true)}
    if(m.type==='vassal')makeVassal(f,0);else if(m.type==='submit')makeVassal(0,f);else if(m.type==='deal')signDeal(f,m.deal);
    else if(m.type==='peace'||m.type==='pact')makePeace(0,f);
    else if(m.type==='truce'){if(atWar(0,f))makeTruce(0,f)}
    else if(m.type==='alliance')makeAlliance(0,f);
    else if(m.type==='renew'){if(P.gold<m.price){toast('Not enough gold in the treasury.');S.inbox.splice(i,0,m);return}renewTie(0,f,m.k,m.price)}
    else if(m.type==='tradepact'){if(!atWar(0,f))makeTrade(0,f)}
    else if(m.type==='tribute'){if(P.gold>=m.amount){P.gold-=m.amount;S.fac[f].gold+=m.amount;addRel(0,f,10,'paid');log(`You pay ${m.amount} gold to ${fname(f)}.`)}else{toast('Not enough gold in the treasury.');S.inbox.splice(i,0,m);return}}
    else if(m.type==='join'){if(declareWar(0,m.target,{joined:true}))addRel(0,f,15,'helped')}
    else if(m.type==='marriage')makeMarriage(0,f);
    else if(m.type==='ultimatum'){meetDemand(0,f,m.d);addRel(0,f,8,m.d.k==='stop'?'kept':'paid');log(`You give in to ${fname(f)}: ${demandText(m.d)}.`,true)}
    else if(m.type==='defied')declareWar(0,f);
    else if(m.type==='askstop'){makePromise(0,f,m.d);addRel(0,f,8,'kept');log(`You promise ${fname(f)} to ${demandText(m.d)} for ${PROMISE} seasons.`)}
    else if(m.type==='askblock')startBlockade(m.x,[f,...m.by,0]);
    else if(m.type==='insult'){addRel(0,f,-10,'insult');log(`You answer ${NF(f).ruler.n} in kind.`)}
    else if(m.type==='askland'){moveLand(m.p,f);addRel(0,f,25,'amends')}
    else if(m.type==='askcut'){const q=R(0,m.x);if(allied(0,m.x)){setRel(0,m.x,'peace');addRel(0,m.x,-20,'refused')}if(q.trade){q.trade=false;addRel(0,m.x,-8,'road')}addRel(0,f,14,'helped');log(`You turn away from ${fname(m.x)} for ${fname(f)}.`)}
    else if(m.type==='askaid'){if(P.gold<m.amount){toast('Not enough gold in the treasury.');S.inbox.splice(i,0,m);return}P.gold-=m.amount;S.fac[f].gold+=m.amount;addRel(0,f,14,'helped');log(`You send ${m.amount} gold to ${fname(f)}.`);const x=anyEnemy(f);if(x!=null)backSide(0,f,x,true)}
  }else{
    if(m.type==='tribute'){addRel(0,f,-20,'refused');if(Math.random()<.45)declareWar(f,0);else log(`${fname(f)} is insulted by your refusal.`)}
    else if(m.type==='join'){addRel(0,f,-20,'refused');setRel(0,f,'peace');log(`You leave ${fname(f)} to fight alone. The alliance is over.`,true)}
    else if(m.type==='submit')addRel(0,f,-5,'refused');
    else if(m.type==='askstop'){addRel(0,f,-8,'refused');giveCause(f,0,'refusal',8)}
    else if(m.type==='askblock'){addRel(0,f,-4,'refused');if(m.by.length>1)startBlockade(m.x,[f,...m.by])}
    else if(m.type==='ultimatum'){addRel(0,f,-10,'refused');giveCause(f,0,'refusal',8);if(Math.random()<.8)declareWar(f,0);else log(`${fname(f)} threatened you, but does not dare to fight.`,true)}
    else if(m.type==='defied')backDown(f);
    else if(m.type==='insult'){}
    else if(m.type==='askland')addRel(0,f,-8,'refused');
    else if(m.type==='deal'||m.type==='renew'){}
    else addRel(0,f,-3,'refused');
  }
  checkOver();save();
}
const TRIBUTE_WAIT=8;
function tributeOffer(f){const F=S.fac[f],r=R(0,f),wait=Math.max(0,(r.tribute??-99)+TRIBUTE_WAIT-S.turn);return{wait,amount:Math.min(50,Math.floor(F.gold/4))}}
function diplo(op,f){
  const P=S.fac[0],r=R(0,f),F=S.fac[f];
  const asked=()=>{if(r.ask===S.turn){toast(`Your envoy is still at the ${NF(f).court}. Try next season.`);return true}r.ask=S.turn;return false};
  switch(op){
    case'war':if(UI.confirm!=='war'+f){UI.confirm='war'+f;break}UI.confirm=null;
      if(!declareWar(0,f)){toast(`As a protectorate of ${fname(lordOf(0))} you cannot start this war. Revolt first.`);break}
      toast(openWar(0,f)?`War is declared on ${F.name}.`:`War is declared on ${F.name}. The fighting starts next season.`);break;
    case'surrender':if(UI.confirm!=='surrender'+f){UI.confirm='surrender'+f;break}UI.confirm=null;if(asked())break;
      if(willing(f,0,'submit')){makeVassal(0,f);toast(`You are now a protectorate of ${F.name}.`)}else toast(`${F.name} does not accept: it is too weak to protect you.`);break;
    case'demandvassal':if(asked())break;if(willing(f,0,'vassal')){makeVassal(f,0);toast(`${F.name} surrenders and becomes your protectorate.`)}else{addRel(0,f,-3,'tribute');toast(`${F.name} will not surrender yet. Beat its armies or take its capital first.`)}break;
    case'release':if(UI.confirm!=='release'+f){UI.confirm='release'+f;break}UI.confirm=null;freeVassal(f);toast(`${F.name} is independent again.`);break;
    case'insult':if(UI.confirm!=='insult'+f){UI.confirm='insult'+f;break}UI.confirm=null;{const k=insult(f);toast(k==='war'?`${F.name} answers with war!`:k==='wait'?'You insulted them only lately.':`${F.name} is furious, but does not dare to fight.`)}break;
    case'threat':openScreen('threat',f);return;
    case'talks':openTalks(f);return;
    case'peace':if(asked())break;if(willing(f,0,'peace')){makePeace(0,f);toast(`${F.name} accepts peace.`)}else{addRel(0,f,-2);toast(`${F.name} rejects your terms. Try the talks: gold or land may help.`)}break;
    case'truce':if(asked())break;if(willing(f,0,'truce')){makeTruce(0,f);toast(`${F.name} agrees to a cease-fire.`)}else toast(`${F.name} will not lay down arms yet. Try the talks: gold or land may help.`);break;
    case'endtrade':if(!r.trade)break;r.trade=false;addRel(0,f,-8,'road');log(`You close the trade road to ${F.name}.`);toast(`Trade with ${F.name} ended.`);break;
    case'improve':{const n=envoyGain(0,f);toast(improveRelations(0,f)?`Relations improved by up to ${n}. The next envoy does a little less.`:'Cannot send an envoy: need 10 gold, peace, and no visit to this court this season.');break}
    case'gift':{const sum=clamp(SUMS['gift'+f]??25,5,500);if(P.gold<sum){toast(`You do not have ${sum} gold.`);break}if(r.gifted===S.turn){toast('One gift per season is enough for this court.');break}const n=bySum(giftGain(0,f),sum);P.gold-=sum;F.gold+=sum;r.gifted=S.turn;addRel(0,f,n,'gifts');favour(r,0,2);toast(`${F.name} accepts your gift: +${n}.`);break}
    case'tribute':{const t=tributeOffer(f);if(t.wait){toast(`${F.name} paid or refused tribute lately. Ask again in ${t.wait} season${t.wait===1?'':'s'}.`);break}if(asked())break;r.tribute=S.turn;const sum=Math.min(Math.floor(F.gold),SUMS['trib'+f]??t.amount),ratio=facPower(0)/(facPower(f)||1)/Math.sqrt(Math.max(1,sum/(t.amount||1)));t.amount=sum;
      if(t.amount<5){toast(`${F.name} has no gold to give.`);break}
      if(ratio>1.8&&!(F.strat==='militarist'&&ratio<2.5)){F.gold-=t.amount;P.gold+=t.amount;addRel(0,f,-15,'tribute');S.fac.forEach(O=>{if(O.id&&O.id!==f&&O.alive)addRel(0,O.id,-5,'tribute')});toast(`${F.name} pays ${t.amount} gold, resentfully.`);log(`${F.name} pays ${t.amount} gold in tribute. Other courts take note.`)}
      else{addRel(0,f,-20,'tribute');if(F.strat==='militarist'&&Math.random()<.5){declareWar(f,0);toast(`${F.name} answers your demand with war!`)}else toast(`${F.name} laughs at your demand.`)}break}
  }
  checkOver();save();render();
}

/*__SOUND__*/

/* ============ live battle view ============ */
let BV=null;
const bcv=$('bcv'),bctx=bcv.getContext('2d');
function sizeBattle(v){
  const field=bcv.parentElement,width=Math.max(120,field.clientWidth||innerWidth),height=Math.max(80,field.clientHeight||innerHeight-235);
  const s=height/FH,dpr=Math.min(2,devicePixelRatio||1);
  v.viewW=width/s;
  if(!v.ground){
    v.gk=clamp(s*dpr*1.5,1.6,2.6);
    v.ground=document.createElement('canvas');v.ground.width=Math.round(FW*v.gk);v.ground.height=Math.round(FH*v.gk);
    v.g=v.ground.getContext('2d');v.g.setTransform(v.gk,0,0,v.gk,0,0);v.terrainDirty=true;v.projectedGround=null;
  }
  if(Math.abs((v.s||0)-s)<.0005&&bcv.width===Math.round(width*dpr))return;
  v.s=s;bcv.width=Math.round(width*dpr);bcv.height=Math.round(height*dpr);bcv.style.width=width+'px';bcv.style.height=height+'px';
}
function setBattleExpanded(v,on){
  v.expanded=!!on;v.ordersOpen=false;$('battle').classList.toggle('expanded',v.expanded);$('battle').classList.remove('orders-open');
  refitBattle(v);
  if(v.expanded){v.savedCamera=v.manual?{...v.manual}:null;const troops=selOf(v),focus=troops.length?troops:v.B.regs.filter(r=>r.n&&!r.broken&&(v.ps<0||r.side===v.ps));v.manual={z:1.35,x:FW/2,y:focus.length?focus.reduce((n,r)=>n+P(r.x,r.y)[1],0)/focus.length:FH/2}}
  else{v.manual=v.savedCamera||null;v.savedCamera=null}
  $('bzauto').classList.toggle('brass',!v.manual);$('bzfort').classList.remove('brass');
  renderBattleUI(v);
}
function refitBattle(v){sizeBattle(v)}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{if(BV&&!BV.closed)refitBattle(BV)}).observe(bcv.parentElement);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&BV?.expanded&&!BV.closed){if(BV.ordersOpen){BV.ordersOpen=false;$('battle').classList.remove('orders-open');renderBattleUI(BV)}else setBattleExpanded(BV,false);return}if(e.code==='Space'&&!e.repeat&&BV&&!BV.closed&&!BV.B.done&&BV.B.routing<0&&!/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName)){e.preventDefault();BV.paused=!BV.paused;renderBattleUI(BV)}});
// Keep battlefield decoding out of the opening screen; limit concurrent decodes.
const battleArtQueue=[];let battleArtStarted=false,artRedrawPending=false,battleTerrainPending=0;
function lazyBattleImage(uri,terrain=false){
  const im=new Image();im.decoding='async';battleArtQueue.push({im,uri,terrain});return im;
}
function startBattleArt(){
  if(battleArtStarted||typeof Image==='undefined')return;battleArtStarted=true;
  battleArtQueue.sort((a,b)=>Number(b.terrain)-Number(a.terrain));
  battleTerrainPending=battleArtQueue.filter(job=>job.terrain).length;
  const next=()=>{const job=battleArtQueue.shift();if(!job)return;
    const done=()=>{job.im.onload=job.im.onerror=null;
      if(job.terrain)battleTerrainPending--;
      if(job.terrain&&BV&&!BV.closed&&BV.B.t<1)drawGround(BV);
      if(!artRedrawPending){artRedrawPending=true;requestAnimationFrame(()=>{artRedrawPending=false;if(S&&!UI.headless&&$('home').hidden&&!BV)draw()})}
      setTimeout(next,0);
    };job.im.onload=done;job.im.onerror=done;job.im.src=job.uri;
  };for(let i=0;i<4;i++)next();
}
const BATTLE_PAINTING=typeof Image==='undefined'||!REALISTIC_ART?.ground?null:lazyBattleImage(REALISTIC_ART.ground,true);
const loadUnitImage=uri=>lazyBattleImage(uri);
const UNIT_IMAGES=typeof Image==='undefined'||!REALISTIC_ART?.units?null:Object.fromEntries(
  Object.entries(REALISTIC_ART.units).map(([kind,uris])=>[kind,Array.isArray(uris)?uris.map(loadUnitImage):loadUnitImage(uris)]));
const lazyArtGroup=group=>typeof Image==='undefined'||!group?null:Object.fromEntries(Object.entries(group).map(([name,uri])=>[name,lazyBattleImage(uri,true)]));
const BUILDING_IMAGES=lazyArtGroup(REALISTIC_ART?.buildings);
const TREE_IMAGES=lazyArtGroup(REALISTIC_ART?.trees);
const EFFECT_IMAGES=lazyArtGroup(REALISTIC_ART?.effects);
const WALL_IMAGES=lazyArtGroup(REALISTIC_ART?.walls);
const SMOKE_STAMP=typeof document==='undefined'?null:(()=>{const a=document.createElement('canvas');a.width=a.height=96;const g=a.getContext('2d');
  for(const [x,y,r,k]of[[48,49,43,.85],[31,53,28,.46],[65,39,26,.38]]){const f=g.createRadialGradient(x,y,1,x,y,r);f.addColorStop(0,`rgba(245,243,236,${k})`);f.addColorStop(.48,`rgba(224,223,215,${k*.55})`);f.addColorStop(1,'rgba(182,184,176,0)');g.fillStyle=f;g.fillRect(0,0,96,96)}return a})();
const SMOKE_DARK=typeof document==='undefined'?null:(()=>{const a=document.createElement('canvas');a.width=a.height=96;const g=a.getContext('2d');
  for(const [x,y,r,k]of[[48,49,43,.8],[30,55,26,.5],[66,38,25,.4]]){const f=g.createRadialGradient(x,y,1,x,y,r);f.addColorStop(0,`rgba(38,34,31,${k})`);f.addColorStop(.5,`rgba(66,60,54,${k*.55})`);f.addColorStop(1,'rgba(90,84,76,0)');g.fillStyle=f;g.fillRect(0,0,96,96)}return a})();
const FLAME_STAMP=typeof document==='undefined'?null:(()=>{const a=document.createElement('canvas');a.width=48;a.height=72;const g=a.getContext('2d');
  for(const [w,h,c]of[[22,68,'rgba(226,70,18,.5)'],[16,54,'rgba(255,132,28,.75)'],[9,36,'rgba(255,214,96,.95)'],[4,18,'rgba(255,250,214,1)']]){g.fillStyle=c;g.shadowColor=c;g.shadowBlur=7;g.beginPath();g.moveTo(24,70);g.bezierCurveTo(24-w*1.25,64,24-w*.7,70-h*.5,24-w*.1,70-h);g.bezierCurveTo(24+w*.35,70-h*.62,24+w*1.25,60,24,70);g.fill()}return a})();
// Flames lick out of the roof while a house burns, and die down in the ruins.
function drawHouseFire(c,h,px,py,s,T){
  const age=h.fire,left=h.gone?Math.max(0,1-(T-h.goneT)/22):1,grow=Math.min(1,age/5)*left;if(grow<=.02||!FLAME_STAMP)return;const top=h.gone?5:h.kind==='church'?26:h.kind==='town'?25:19;
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.2*grow;c.fillStyle='#ff8a2a';c.beginPath();c.ellipse(px,py-top*.45*s,24*s,17*s,0,0,7);c.fill();c.restore();
  for(let k=0;k<6;k++){const a=k*2.4+h.x,flick=.72+.28*Math.sin(T*(8+k*1.7)+a*3),z=(8+(k*37%7))*grow*flick*s*1.5,x=px+((k+.5)/6-.5)*27*s+Math.sin(T*3+a)*.7*s,y=py-(top*(.35+.65*((k*53%10)/10))-1)*s;c.globalAlpha=.92;c.drawImage(FLAME_STAMP,x-z*.38,y-z,z*.76,z)}c.globalAlpha=1}
function drawHouse(c,v,h,px,py,s){
  const T=v.B.t,falling=h.gone?Math.min(1,(T-h.goneT)/.8):1;if(!M3D.house(c,h,px,py,s))return false;
  if(falling<1){c.save();c.translate(px,py);c.scale(1+falling*.12,Math.max(.04,1-falling*falling));c.globalAlpha=1-falling*.35;M3D.house(c,h,0,0,s,'ruin');c.restore()}
  if(h.fire)drawHouseFire(c,h,px,py,s,T);return true}
// Snow on the field: white ground with the grass showing faintly through, drifts, slush on the road.
const baseGround=o=>o.winter?'#e6ebef':o.terrain==='forest'?'#6a7b45':o.terrain==='hills'?'#86814f':'#7c8a4c';
const groundTint=o=>o.winter?o.terrain==='hills'?'rgba(232,237,242,.80)':'rgba(236,241,246,.82)':o.terrain==='forest'?'rgba(32,62,26,.28)':o.terrain==='hills'?'rgba(113,91,48,.18)':'rgba(71,91,39,.12)';
// A tree under snow: the light leaves and everything near the top turn white.
const snowTrees={};function treeImage(kind,winter){const im=TREE_IMAGES?.[kind];if(!winter||!im?.complete||!im.naturalWidth)return im;if(snowTrees[kind])return snowTrees[kind];
  const c=document.createElement('canvas'),k=Math.min(1,420/im.naturalHeight);c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);const g=c.getContext('2d');g.drawImage(im,0,0,c.width,c.height);
  try{const d=g.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const y=(i/4/c.width|0)/c.height,l=(a[i]*.3+a[i+1]*.59+a[i+2]*.11)/255,w=clamp((l-(.13+y*.2))*5.2,0,1)*clamp((1.02-y)*3,0,1)*.96,gray=l*190+22;a[i]=(a[i]*.55+gray*.45)*(1-w)+(214+l*60)*w;a[i+1]=(a[i+1]*.55+gray*.45)*(1-w)+(222+l*56)*w;a[i+2]=(a[i+2]*.5+gray*.55)*(1-w)+(232+l*50)*w}g.putImageData(d,0,0)}catch(e){return im}
  c.complete=true;c.naturalWidth=c.width;c.naturalHeight=c.height;return snowTrees[kind]=c}
function drawGround(v){
  const g=v.g,o=v.o,r=rng(o.p*977+S.turn);
  v.terrainDirty=true;
  v.trees=[];
  g.fillStyle=baseGround(o);g.fillRect(0,0,FW,FH);
  const textured=BATTLE_PAINTING&&BATTLE_PAINTING.complete&&BATTLE_PAINTING.naturalWidth;
  if(textured){g.globalAlpha=o.terrain==='forest'?.84:.91;g.drawImage(BATTLE_PAINTING,0,0,FW,FH);g.globalAlpha=1;
    g.fillStyle=groundTint(o);g.fillRect(0,0,FW,FH)}
  for(let k=0;k<(textured?35:200);k++){g.fillStyle=o.winter?r()<.5?'rgba(255,255,255,.35)':'rgba(120,150,178,.1)':r()<.5?'rgba(255,245,200,.045)':'rgba(30,40,10,.05)';g.beginPath();g.ellipse(r()*FW,r()*FH,10+r()*40,5+r()*16,r()*3,0,7);g.fill()}
  v.skirt=v.skirt||document.createElement('canvas');v.skirt.width=FW;v.skirt.height=FH;v.skirt.getContext('2d').drawImage(v.ground,0,0,FW,FH);
  const road=()=>{g.beginPath();g.moveTo(190,FH);g.bezierCurveTo(230,FH*.68,160,FH*.3,205,0)};
  g.strokeStyle='rgba(54,42,27,.36)';g.lineWidth=14;road();g.stroke();g.strokeStyle='rgba(170,144,95,.31)';g.lineWidth=10;road();g.stroke();
  g.strokeStyle='rgba(80,62,37,.18)';g.lineWidth=1.2;for(const dx of[-3,3]){g.save();g.translate(dx,0);road();g.stroke();g.restore()}
  g.strokeStyle='rgba(41,34,22,.14)';g.lineWidth=.55;for(const dx of[-5.2,5.2]){g.save();g.translate(dx,0);road();g.stroke();g.restore()}
  for(let k=0;k<48;k++){const x=185+(r()-.5)*28,y=r()*FH;g.fillStyle=k%3?'rgba(74,65,43,.15)':'rgba(191,174,124,.24)';g.beginPath();g.ellipse(x,y,1+r()*2,.35+r()*.8,r()*3,0,7);g.fill()}
  if(o.terrain==='hills'){g.save();g.translate(200,205);g.scale(1,.42);const slope=g.createRadialGradient(-35,-38,18,0,0,195);slope.addColorStop(0,'rgba(229,214,153,.19)');slope.addColorStop(.62,'rgba(117,104,62,.08)');slope.addColorStop(1,'rgba(50,44,29,.29)');g.fillStyle=slope;g.beginPath();g.arc(0,0,195,0,7);g.fill();g.restore();for(let k=0;k<4;k++){g.strokeStyle='rgba(70,55,30,.25)';g.lineWidth=1.2;g.beginPath();g.ellipse(200,205,190-k*38,82-k*16,0,0,7);g.stroke()}g.fillStyle='rgba(255,240,190,.08)';g.beginPath();g.ellipse(200,205,150,63,0,0,7);g.fill();for(let k=0;k<48;k++){const x=42+r()*316,y=130+r()*155;g.fillStyle=k%3?'rgba(59,54,39,.21)':'rgba(213,199,158,.27)';g.beginPath();g.ellipse(x,y,1+r()*2,.5+r(),r()*3,0,7);g.fill()}}
  const tree=(x,y,s,kind)=>{v.trees.push({x,y,s,kind});};
  // trees in clumps across the field: flanks beside each army and the ground between them,
  // keeping the road, the river, the fort and the battle lines clear
  const clear=(x,y)=>Math.abs(x-(200+Math.sin(y/90)*12))<26||(o.river&&y>270&&y<332)||(o.fortKind&&inside({fortKind:o.fortKind},x,y))||
    (o.fortKind==='fort'&&Math.hypot(x-200,y-120)<132)||(o.fortKind==='palisade'&&Math.hypot(x-200,y-125)<112)||(o.fortKind==='capital'&&x>28&&x<372&&y>18&&y<224)||
    (x>78&&x<322&&((y>140&&y<262)||(y>640&&y<785)));
  const grove=(cx,cy,n,spread)=>{for(let k=0;k<n;k++){const x=cx+(r()-.5)*spread,y=cy+(r()-.5)*spread*.7;if(x<6||x>FW-6||y<24||y>FH-20||clear(x,y))continue;tree(x,y,4+r()*5,r()<(o.terrain==='forest'?.34:.25)?'pine':'oak')}};
  const nt=o.terrain==='forest'?26:10;
  for(let k=0;k<nt;k++){const side=r()<.5;tree(side?7+r()*60:FW-7-r()*60,28+r()*(FH-56),4+r()*5,r()<.3?'pine':'oak')}
  if(o.terrain==='forest'){
    for(const[cx,cy,rx,ry]of v.B.groves||[]){
      g.fillStyle=o.winter?'rgba(88,118,136,.09)':'rgba(24,62,20,.24)';g.strokeStyle=o.winter?'rgba(255,255,255,.25)':'rgba(222,232,155,.38)';g.lineWidth=1;
      g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.fill();g.stroke();
      for(let k=0;k<18;k++){const a=r()*Math.PI*2,d=Math.sqrt(r())*.88,x=cx+Math.cos(a)*rx*d,y=cy+Math.sin(a)*ry*d;
        if(!(o.fortKind&&Math.hypot(x-200,y-120)<132))tree(x,y,4+r()*4,r()<.34?'pine':'oak')}
    }
  }else grove(r()<.5?110:290,312,4,40);
  if(o.terrain!=='forest')for(let k=0;k<7;k++){const side=k%2===0,x=side?48+r()*42:FW-48-r()*42,y=105+k*(FH-180)/7+r()*24;tree(x,y,5+r()*3,r()<.25?'pine':'oak')}
  if(o.river){
    g.fillStyle=o.winter?'#c3d0d9':'#4f6b45';g.beginPath();for(let x=0;x<=FW;x+=10)g.lineTo(x,286+Math.sin(x/37)*6);for(let x=FW;x>=0;x-=10)g.lineTo(x,316+Math.sin(x/41)*6);g.fill();
    g.fillStyle=o.winter?'#86a9bf':'#5d88a6';g.beginPath();for(let x=0;x<=FW;x+=10)g.lineTo(x,290+Math.sin(x/37)*6);for(let x=FW;x>=0;x-=10)g.lineTo(x,312+Math.sin(x/41)*6);g.fill();
    g.strokeStyle='rgba(216,207,163,.53)';g.lineWidth=1.4;for(const yy of[287,317]){g.beginPath();for(let x=0;x<=FW;x+=10){const y=yy+Math.sin(x/(yy===287?37:41))*6;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
    g.fillStyle='rgba(158,137,94,.45)';g.fillRect(185,287,26,28);
    g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=.8;for(let k=0;k<30;k++){const x=r()*FW,y=294+r()*18;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+4,y-1.1,x+8+r()*5,y);g.stroke()}
    if(o.winter)for(let k=0;k<26;k++){const x=r()*FW,y=293+r()*18,w=3+r()*9;g.fillStyle=k%3?'rgba(240,247,251,.82)':'rgba(206,225,236,.8)';g.beginPath();for(let i=0;i<6;i++){const a=i*1.05,q=.7+r()*.45;g.lineTo(x+Math.cos(a)*w*q,y+Math.sin(a)*w*.34*q)}g.closePath();g.fill()}
    for(let k=0;k<38;k++){const x=r()*FW,y=(r()<.5?286:317)+(r()-.5)*6;g.strokeStyle=k%3?'#68784a':'#a4a775';g.lineWidth=.65;g.beginPath();g.moveTo(x,y+3);g.lineTo(x+(r()-.5)*3,y-2-r()*4);g.stroke()}
  }
  for(let k=0;k<(o.terrain==='forest'?46:26);k++){const left=k%2===0,x=left?-12-r()*330:FW+12+r()*330;tree(x,30+r()*(FH-50),5+r()*4,r()<.35?'pine':'oak')}
  if(o.fortKind){const cap=o.fortKind==='capital';v.trees=v.trees.filter(t=>cap?!(t.x>22&&t.x<378&&t.y>14&&t.y<258):Math.hypot(t.x-200,t.y-124)>138)}
  v.houses=[];if(!o.fortKind)for(const [x,y,tile]of [[-62,205,true],[-108,232,false],[452,330,true],[-80,560,true],[470,600,false]])if(!o.river||Math.abs(y-300)>45)v.houses.push({x,y,w:26,h:12,tile});
  if(!o.fortKind)for(const [x,y,kind,yaw,vv]of [[-15,455,'stack',0,0],[-6,484,'stack',1,1],[414,452,'fence',2,1],[424,402,'barn',1,0],[412,640,'cart',1,0],[-12,300,'fence',3,2],[-48,420,'church',0,0],[-14,690,'fence',0,3]])if(!o.river||Math.abs(y-450)>70)v.houses.push({x:x-6,y,w:12,h:6,tile:true,kind,yaw,v:vv,prop:true});
  v.houses.forEach((h,i)=>{if(!h.kind){const k=Math.abs(Math.round(h.x*7+h.y*3))+i;h.kind=h.tile?(k%5===4?'barn':'cottage'):(k%7===3&&!v.houses.some(o=>o.kind==='church')?'church':'town');h.v=k%4;h.yaw=k%4}});
  if(o.fortKind){drawSiegeSite(g,o.fortKind,r,v.houses,v.B.regs,v.B.town);if(o.winter){const q=g.createLinearGradient(0,0,0,300);q.addColorStop(0,'rgba(236,241,246,.5)');q.addColorStop(.72,'rgba(236,241,246,.5)');q.addColorStop(1,'rgba(236,241,246,0)');g.fillStyle=q;g.fillRect(0,0,FW,300);for(let k=0;k<70;k++){g.fillStyle=k%3?'rgba(255,255,255,.3)':'rgba(110,128,144,.1)';g.beginPath();g.ellipse(40+r()*320,26+r()*186,5+r()*16,2+r()*6,0,0,7);g.fill()}}}
  airGround(v);
}
function drawSiegeSite(g,kind,r,houses=[],regs=[],town=null){
  const roof=(x,y,w,h,tile)=>{
    if(regs.some(r=>r.side===1&&r.men.some(m=>m.x>x-14&&m.x<x+w+14&&m.y>y-34&&m.y<y+h+8)))return;
    houses.push({x,y,w,h,tile});
    const im=BUILDING_IMAGES?.[tile?'timber-cottage':'stone-townhouse'];
    if(im?.complete&&im.naturalWidth)return;
    g.fillStyle='rgba(22,20,15,.35)';g.fillRect(x+2,y+4,w,h);
    g.fillStyle='#b9aa8e';g.fillRect(x,y,w,h);g.strokeStyle='#5b5549';g.lineWidth=.7;g.strokeRect(x,y,w,h);
    g.fillStyle=tile?'#824b3d':'#555b5b';g.beginPath();g.moveTo(x-2,y+h*.18);g.lineTo(x+w*.5,y-h*.35);g.lineTo(x+w+2,y+h*.18);g.lineTo(x+w*.5,y+h*.58);g.closePath();g.fill();
    g.strokeStyle='rgba(247,211,171,.34)';g.beginPath();g.moveTo(x+w*.5,y-h*.35);g.lineTo(x+w*.5,y+h*.58);g.stroke();
  };
  const gun=(x,y,a)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle='rgba(17,16,13,.3)';g.beginPath();g.ellipse(1,2,7,3,0,0,7);g.fill();
    g.fillStyle='#66472a';g.fillRect(-5,-2,9,4);g.fillStyle='#252521';g.fillRect(-2,-1.3,11,2.6);g.fillStyle='#8e8467';g.fillRect(-1,-1.3,9,.55);
    for(const yy of[-3,3]){g.fillStyle='#34291d';g.beginPath();g.arc(-2,yy,1.55,0,7);g.fill();g.fillStyle='#ad854d';g.beginPath();g.arc(-2,yy,.55,0,7);g.fill()}g.restore()};
  const yard=(x,y,rx,ry)=>{for(let k=0;k<420;k++){const a=r()*Math.PI*2,d=Math.sqrt(r());g.fillStyle=k%3?'rgba(64,56,34,.16)':'rgba(214,196,148,.17)';g.beginPath();g.ellipse(x+Math.cos(a)*rx*d,y+Math.sin(a)*ry*d,1.5+r()*5,.8+r()*2,0,0,7);g.fill()}};
  const stores=(x,y)=>{g.fillStyle='rgba(31,25,17,.3)';g.fillRect(x+2,y+3,11,8);g.fillStyle='#755937';g.fillRect(x,y,10,7);g.strokeStyle='#c49b60';g.lineWidth=.8;g.strokeRect(x,y,10,7);g.beginPath();g.moveTo(x,y);g.lineTo(x+10,y+7);g.moveTo(x+10,y);g.lineTo(x,y+7);g.stroke();
    g.fillStyle='#55402a';for(const xx of[x+12,x+15]){g.beginPath();g.arc(xx,y+5,1.5,0,7);g.fill()}};
  if(kind==='fort'){
    const star=(R1,R2)=>{g.beginPath();for(let k=0;k<10;k++){const rr=k%2?R2:R1,a=Math.PI/2+k*Math.PI/5;k?g.lineTo(200+Math.cos(a)*rr,120+Math.sin(a)*rr):g.moveTo(200+Math.cos(a)*rr,120+Math.sin(a)*rr)}g.closePath()};
    g.fillStyle='rgba(30,30,18,.3)';star(124,96);g.fill();g.fillStyle='rgba(118,102,70,.5)';star(98,70);g.fill();yard(200,122,64,56);
    roof(190,35,20,12,true);
    roof(62,237,31,22,true);roof(307,229,29,21,false);
    stores(221,46);gun(129,174,-.7);gun(270,174,Math.PI+.7);gun(137,68,-2.4);gun(262,68,2.4);
  }else if(kind==='palisade'){
    g.fillStyle='rgba(30,30,18,.28)';g.beginPath();g.arc(201,127,104,0,7);g.fill();g.fillStyle='rgba(118,102,66,.38)';g.beginPath();g.arc(200,125,94,0,7);g.fill();yard(200,128,78,70);
    roof(190,35,20,12,false);
    stores(221,46);gun(147,170,-.65);gun(250,169,Math.PI+.65);
  }else if(kind==='capital'){
    g.fillStyle='rgba(30,30,18,.3)';g.fillRect(28,20,344,204);g.fillStyle='rgba(134,120,92,.72)';g.fillRect(44,34,312,172);yard(200,120,150,80);
    // Cobbled streets, then a street of houses along the back wall, side lanes, and suburbs outside the walls.
    for(let k=0;k<900;k++){g.fillStyle=k%3?'rgba(74,64,46,.2)':'rgba(236,224,194,.2)';g.fillRect(48+r()*304,38+r()*164,1.6+r()*2,.9)}
    if(town)for(const h of town)houses.push(h);
    for(const [x,y,t]of[[-34,60,1],[-60,104,0],[-26,150,1],[408,70,0],[432,122,1],[404,172,1],[92,8,1],[150,4,0],[214,7,1],[276,4,1]])roof(x,y,26,12,!!t);
    stores(164,176);
  }
}
function paintCrater(g,x,y,rx,stone=false,deep=false){
  if(deep){g.save();g.translate(x,y);
    // thrown soil and scorched grass, a raised rim, then the hole: dark on the near side, sunlight on the far wall
    const ring=(k,j,seed)=>{g.beginPath();for(let i=0;i<=22;i++){const a=i/22*6.283,q=rx*k*(1+j*Math.sin(i%22*2.7+seed)+j*.6*Math.sin(i%22*5.1+seed*2));i?g.lineTo(Math.cos(a)*q,Math.sin(a)*q*.6):g.moveTo(Math.cos(a)*q,Math.sin(a)*q*.6)}g.closePath()},sd=Math.random()*9;
    const burn=g.createRadialGradient(0,0,rx*.5,0,0,rx*1.75);burn.addColorStop(0,'rgba(26,18,10,.75)');burn.addColorStop(.55,'rgba(52,38,22,.42)');burn.addColorStop(1,'rgba(40,30,18,0)');g.save();g.scale(1,.6);g.fillStyle=burn;g.fillRect(-rx*2,-rx*2,rx*4,rx*4);g.restore();
    for(let k=0;k<15;k++){const a=k*.42+Math.random()*.3,l=rx*(1.25+Math.random()*.75);g.strokeStyle=k%3?'rgba(74,54,32,.3)':'rgba(26,19,12,.28)';g.lineWidth=rx*(.05+Math.random()*.09);g.beginPath();g.moveTo(Math.cos(a)*rx*.9,Math.sin(a)*rx*.54);g.lineTo(Math.cos(a)*l,Math.sin(a)*l*.6);g.stroke()}
    for(let k=0;k<46;k++){const a=k*.137*6.283,d=rx*(.86+Math.random()*.24),w=rx*(.1+Math.random()*.13);g.fillStyle=['#5d452a','#745838','#8a6b43','#4a3621'][k%4];g.beginPath();g.ellipse(Math.cos(a)*d,Math.sin(a)*d*.6,w,w*.62,a,0,7);g.fill()}
    g.fillStyle='#4a3620';ring(.84,.09,sd);g.fill();const hole=g.createLinearGradient(0,-rx*.48,0,rx*.48);hole.addColorStop(0,'#1a120b');hole.addColorStop(.5,'#2c1f12');hole.addColorStop(1,'#7a5c38');g.fillStyle=hole;ring(.72,.08,sd+1);g.fill();
    g.fillStyle='rgba(8,5,3,.8)';g.save();g.translate(0,-rx*.09);ring(.42,.12,sd+2);g.fill();g.restore();
    g.strokeStyle='rgba(222,186,130,.3)';g.lineWidth=rx*.07;g.beginPath();g.ellipse(0,0,rx*.94,rx*.56,0,Math.PI*1.1,Math.PI*1.85);g.stroke();
    for(let k=0;k<rx*1.6;k++){const a=Math.random()*6.283,d=rx*(.85+Math.random()*.95),w=.6+Math.random()*rx*.11;g.fillStyle=k%3?'#5a4128':k%2?'#8a683f':'#2c2015';g.fillRect(Math.cos(a)*d,Math.sin(a)*d*.6,w,w*.65)}
    g.restore();return}
  g.save();g.translate(x,y);g.rotate((Math.random()-.5)*.8);
  const shadow=g.createRadialGradient(0,0,1,0,0,rx*1.4);shadow.addColorStop(0,stone?'rgba(28,27,25,.88)':'rgba(28,20,12,.82)');shadow.addColorStop(.55,stone?'rgba(68,64,55,.7)':'rgba(62,42,23,.7)');shadow.addColorStop(.82,stone?'rgba(167,155,134,.55)':'rgba(150,113,65,.48)');shadow.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=shadow;g.beginPath();g.ellipse(0,0,rx*1.45,rx*.83,0,0,7);g.fill();
  g.strokeStyle=stone?'rgba(224,211,185,.65)':'rgba(198,154,91,.58)';g.lineWidth=Math.max(.55,rx*.12);g.beginPath();g.ellipse(-rx*.1,-rx*.09,rx*.8,rx*.39,0,Math.PI*1.07,Math.PI*1.91);g.stroke();
  for(let k=0;k<Math.round(rx*1.5);k++){const a=Math.random()*7,d=rx*(.8+Math.random()*.9),xx=Math.cos(a)*d,yy=Math.sin(a)*d*.6;
    g.fillStyle=stone?(k%2?'#9d9280':'#625c4e'):(k%2?'#86613c':'#4d3827');g.fillRect(xx,yy,.7+Math.random()*rx*.16,.5+Math.random()*rx*.1)}
  for(let k=0;k<5;k++){const a=k*1.25+Math.random()*.3;g.strokeStyle='rgba(42,31,23,.45)';g.lineWidth=.4;g.beginPath();g.moveTo(Math.cos(a)*rx*.55,Math.sin(a)*rx*.28);g.lineTo(Math.cos(a)*rx*(1.15+Math.random()*.5),Math.sin(a)*rx*.65);g.stroke()}
  g.restore();
}
function paintDestroyedGun(g,x,y,how=false){
  g.save();g.translate(x,y);g.rotate((Math.random()-.5)*.6);paintCrater(g,0,0,how?12:10);
  g.fillStyle='rgba(21,18,14,.42)';g.beginPath();g.ellipse(2,3,14,4,0,0,7);g.fill();
  g.strokeStyle='#342618';g.lineWidth=2.6;g.beginPath();g.moveTo(-9,-3);g.lineTo(4,1);g.moveTo(-4,2);g.lineTo(11,5);g.stroke();
  for(const [wx,wy,rr]of[[-6,3,3.2],[9,-2,2.9]]){g.fillStyle='#281f17';g.beginPath();g.arc(wx+1,wy+1,rr+.8,0,7);g.fill();g.fillStyle='#76552f';g.beginPath();g.arc(wx,wy,rr,0,7);g.fill();g.strokeStyle='#2f2820';g.lineWidth=.9;g.stroke();g.strokeStyle='#aa834a';g.lineWidth=.6;for(let j=0;j<5;j++){const a=j*Math.PI*2/5;g.beginPath();g.moveTo(wx,wy);g.lineTo(wx+Math.cos(a)*rr*.85,wy+Math.sin(a)*rr*.85);g.stroke()}}
  g.save();g.translate(1,-2);g.rotate(-.5);g.fillStyle='#252a2a';g.fillRect(-8,-2,16,4);g.fillStyle='#85847b';g.fillRect(-8,-2,16,.8);g.fillStyle='#171817';g.fillRect(5,-2.3,3,4.6);g.restore();
  for(let i=0;i<9;i++){const xx=(Math.random()-.5)*29,yy=(Math.random()-.5)*12;g.fillStyle=i%2?'#795b37':'#494840';g.fillRect(xx,yy,1+Math.random()*3,.8+Math.random()*2)}
  g.restore();
}
function paintWallBreach(g,x,y,big,wood){
  // An ordinary hit only sheds rubble at the foot of the wall; the ground is not holed until the wall comes down.
  if(!big){for(let k=0;k<9;k++){const xx=x+(Math.random()-.5)*24,yy=y+(Math.random()-.5)*6,w=.8+Math.random()*1.9;g.fillStyle=wood?(k%2?'#6b4a2c':'#94724a'):(k%3?'#a79b84':'#7d7464');g.fillRect(xx,yy,w,w*.6);g.fillStyle='rgba(238,223,194,.3)';g.fillRect(xx,yy,w,.4)}return}
  const rx=26;paintCrater(g,x,y,rx,true);
  if(big){g.save();g.translate(x,y);g.fillStyle='rgba(24,24,22,.86)';g.beginPath();g.moveTo(-12,-3);g.lineTo(-7,-7);g.lineTo(-2,-5);g.lineTo(3,-8);g.lineTo(11,-4);g.lineTo(13,4);g.lineTo(5,6);g.lineTo(-5,5);g.lineTo(-13,3);g.closePath();g.fill();
    g.strokeStyle='rgba(230,218,190,.68)';g.lineWidth=1.4;g.beginPath();g.moveTo(-12,-3);g.lineTo(-7,-7);g.lineTo(-2,-5);g.moveTo(3,-8);g.lineTo(11,-4);g.stroke();g.restore()}
  for(let k=0;k<(big?22:8);k++){const a=Math.random()*7,d=rx*(.4+Math.random()*1.4),xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d*.55,w=1+Math.random()*(big?4:2);
    g.fillStyle=k%3?'#a79b84':'#686052';g.fillRect(xx,yy,w,w*.55);g.fillStyle='rgba(238,223,194,.48)';g.fillRect(xx,yy,w,.45)}
}
function paintHouseDamage(g,house){
  const {x,y,w,h,tile}=house;g.save();g.translate(x+w*.5,y+h*.1);g.rotate((Math.random()-.5)*.28);
  g.fillStyle='rgba(31,25,20,.7)';g.beginPath();g.moveTo(-w*.48,-h*.35);g.lineTo(-w*.15,-h*.8);g.lineTo(w*.2,-h*.28);g.lineTo(w*.48,-h*.65);g.lineTo(w*.47,h*.35);g.lineTo(-w*.38,h*.5);g.closePath();g.fill();
  g.strokeStyle='rgba(18,15,12,.85)';g.lineWidth=1.2;g.beginPath();g.moveTo(-w*.35,-h*.5);g.lineTo(w*.23,h*.3);g.moveTo(w*.33,-h*.55);g.lineTo(-w*.2,h*.4);g.stroke();
  for(let k=0;k<11;k++){const xx=(Math.random()-.5)*w*1.8,yy=(Math.random()-.5)*h*2;g.fillStyle=tile?(k%2?'#9a5e3d':'#5f3b2a'):(k%2?'#55575b':'#988b73');g.fillRect(xx,yy,1+Math.random()*3,.7+Math.random()*2)}
  g.restore();house.hit=true;
}
function placeFallen(v,d){
  // Keep casualties near their fall, but avoid identical piled-up silhouettes.
  const nearby=v.dead.slice(-180);let best={x:d.x,y:d.y},score=-1;
  for(let i=0;i<16;i++){const a=i*2.399963+((d.x+d.y)%7),radius=i?3+Math.sqrt(i)*2.6:0;
    const x=clamp(d.x+Math.cos(a)*radius,3,FW-3),y=clamp(d.y+Math.sin(a)*radius*.7,3,FH-3);
    let gap=100;for(const old of nearby)gap=Math.min(gap,Math.hypot((old.x-x)*.8,old.y-y));
    if(gap>score){score=gap;best={x,y}}if(gap>7)break;
  }
  v.dead.push({...d,...best,rot:(d.rot||0)+(Math.random()-.5)*.65});if(v.dead.length>1400)v.dead.shift();
}
// Short-lived material fragments share the battle clock and have a strict particle budget.
function impactFragments(v,x,y,material,count,dx=0,dy=0,force=1,z=2){
  v.debris=v.debris||[];
  for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,speed=(12+Math.random()*32)*force;
    v.debris.push({x,y,z,vx:Math.cos(a)*speed+dx*12,vy:Math.sin(a)*speed*.6+dy*12,vz:(18+Math.random()*24)*(z>4?.7:force),
      angle:a,spin:(Math.random()-.5)*15,l:0,max:1.5+Math.random()*.6,material,size:material==='dustchip'?.5+Math.random()*.5:material==='block'?1.3+Math.random()*1.7:1+Math.random()*1.5})}
  const cap=v.low?120:330;if(v.debris.length>cap)v.debris.splice(0,v.debris.length-cap);
}
// Splinters fly far and fast, and the hot ones draw a line of smoke behind them.
function splinters(v,x,y,count,force=1,z=3,material='wood'){v.debris=v.debris||[];for(let i=0;i<count;i++){const a=Math.random()*6.283,sp=(45+Math.random()*70)*force;
  v.debris.push({x,y,z,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.55,vz:26+Math.random()*44*force,angle:a,spin:(Math.random()-.5)*26,l:0,max:1.1+Math.random()*.8,material,size:material==='wood'?1.2+Math.random()*1.4:.7+Math.random()*.7,trail:i%(v.low?3:2)===0?1:0})}
  const cap=v.low?120:330;if(v.debris.length>cap)v.debris.splice(0,v.debris.length-cap)}
// A block of cut stone: lit on top, half lit in front, dark at the side.
function drawBlock(c,d,q){const s=d.size*q[2],t=d.angle,w=s*(1+.25*Math.sin(t)),h=s*(.8+.2*Math.cos(t*1.3)),e=s*.55;c.save();c.globalAlpha*=Math.min(1,(d.max-d.l)*6);c.translate(q[0],q[1]-d.z*q[2]);c.rotate(d.z>.2?Math.sin(t)*.7:Math.sin(t)*.2);
  c.fillStyle='#8f8670';c.fillRect(-w,-h,w*2,h*2);c.fillStyle='#d9cfb4';c.beginPath();c.moveTo(-w,-h);c.lineTo(-w+e,-h-e);c.lineTo(w+e,-h-e);c.lineTo(w,-h);c.fill();c.fillStyle='#5b5444';c.beginPath();c.moveTo(w,-h);c.lineTo(w+e,-h-e);c.lineTo(w+e,h-e);c.lineTo(w,h);c.fill();c.restore()}
// Where it comes to rest it stays, as rubble on the ground.
function layRubble(v,d){const g=v.g,w=d.size*1.05,h=d.size*.62;g.save();g.translate(d.x,d.y);g.rotate(Math.sin(d.angle)*.3);g.fillStyle='rgba(18,16,8,.34)';g.fillRect(-w*.8,-h*.1,w*2.4,h*1.5);g.fillStyle='#857b66';g.fillRect(-w,-h*.3,w*2,h*1.1);g.fillStyle='#cabfa4';g.fillRect(-w,-h,w*2,h*.75);g.restore();v.stained=true}
function drawFragment(c,d,project=P){
  const q=project(d.x,d.y);if(d.material==='block')return drawBlock(c,d,q);
  if(d.trail&&d.l<.75){const e=project(d.x-d.vx*.11,d.y-d.vy*.11),k=(1-d.l/.75);c.strokeStyle=`rgba(92,84,74,${.5*k})`;c.lineWidth=1.5*q[2]*(1.3-k*.5);c.lineCap='round';c.beginPath();c.moveTo(e[0],e[1]-Math.max(0,d.z-d.vz*.11)*q[2]);c.lineTo(q[0],q[1]-d.z*q[2]);c.stroke();c.lineCap='butt'}
  const wood=d.material==='wood',metal=d.material==='metal';
  c.save();c.globalAlpha*=Math.min(1,(d.max-d.l)*3);c.translate(q[0],q[1]-d.z*q[2]);c.rotate(d.angle);c.scale(q[2],q[2]);
  c.fillStyle=wood?'#684020':metal?'#343b3b':d.material==='stone'?'#8d8574':d.material==='dustchip'?'#c9bfa6':'#6c5032';
  c.strokeStyle=wood?'#e5ba77':metal?'#c7c7bb':d.material==='stone'?'#d7cbb4':d.material==='earth'?'#4a3b26':'#b99a6b';c.lineWidth=.45;
  c.beginPath();c.moveTo(-d.size,wood?-.4:-d.size*.55);c.lineTo(d.size*(wood?2:1),-.2);c.lineTo(d.size*.55,wood?.65:d.size*.8);c.lineTo(-d.size*.7,d.size*.45);c.closePath();c.fill();c.stroke();c.restore();
}
const NA3=o=>[NF(o.af),NF(o.df)];
// Turf thrown up by galloping hooves, dust behind a rout, and the kit that frightened men let go.
function runningFx(v,dt){const B=v.B;
  for(const r of B.regs){if(!r.n||!r.moving)continue;const flee=r.broken||r.routing,horse=isHorse(r.type),charge=horse&&r.mode==='charge';if(!flee&&!charge)continue;
    const rate=(charge?26:horse?16:9)*(v.low?.35:1)*dt*Math.min(1.6,r.n/14),n=Math.floor(rate+Math.random());
    for(let i=0;i<n;i++){const m=r.men[(Math.random()*r.men.length)|0];if(!m?.alive||(m.walk||0)<.3)continue;const vx=m.x-(m.px??m.x),vy=m.y-(m.py??m.y);
      v.dust.push({x:m.x-vx*4+(Math.random()-.5)*4,y:m.y-vy*4+1,r:horse?2:1.2,g:horse?13:6,a:horse?.4:.24,l:0,max:horse?1.15:.8,vx:-vx*8+(Math.random()-.5)*6,vy:-vy*8});
      if(charge&&(r.rush||0)>.55&&!v.low&&Math.random()<.35)clods(v,m.x,m.y,-vx,-vy,2)}
    if(flee&&isFoot(r.type))for(const m of r.men){if(!m.alive||m.role||m.dropped||!(m.fleeT>m.dropAt3))continue;m.dropped=true;(v.litter=v.litter||[]).push({x:m.x,y:m.y,a:Math.random()*6.3,hat:Math.random()<.45,mil:r.type==='mil'});if(v.litter.length>160)v.litter.shift()}}
  if(v.dust.length>(v.low?110:260))v.dust.splice(0,v.dust.length-(v.low?110:260))}
function clods(v,x,y,dx,dy,count){v.debris=v.debris||[];if(v.debris.length>220)return;for(let i=0;i<count;i++)v.debris.push({x,y,z:1,vx:dx*14+(Math.random()-.5)*16,vy:dy*14+(Math.random()-.5)*10,vz:14+Math.random()*16,angle:Math.random()*6,spin:(Math.random()-.5)*14,size:.5+Math.random()*.7,material:'earth',l:0,max:.7+Math.random()*.3})}
function drawLitter(c,v){for(const l of v.litter||[]){const q=P(l.x,l.y),s=q[2];c.save();c.translate(q[0],q[1]);
    c.save();c.scale(1,.62);c.rotate(l.a);c.lineCap='round';c.strokeStyle='rgba(18,18,8,.35)';c.lineWidth=1.3*s;c.beginPath();c.moveTo(-6.4*s,.9*s);c.lineTo(8*s,.9*s);c.stroke();c.strokeStyle='#6f4526';c.lineWidth=1.5*s;c.beginPath();c.moveTo(-7*s,.5*s);c.lineTo(-3.6*s,0);c.stroke();c.lineWidth=.9*s;c.lineTo(5*s,0);c.stroke();c.strokeStyle='#cfd3d3';c.lineWidth=.5*s;c.beginPath();c.moveTo(-3*s,-.25*s);c.lineTo((l.mil?6:9)*s,-.25*s);c.stroke();c.restore();
    if(l.hat){c.translate(6*s*Math.cos(l.a+1),4*s*Math.sin(l.a+1));c.fillStyle='rgba(18,18,8,.35)';c.beginPath();c.ellipse(.6*s,.5*s,2.6*s,1.4*s,0,0,7);c.fill();c.fillStyle=l.mil?'#5a4330':'#28231f';c.beginPath();c.ellipse(0,0,2.5*s,1.4*s,.2,0,7);c.fill();c.fillStyle=l.mil?'#6d533c':'#3a332d';c.beginPath();c.ellipse(0,-.5*s,1.3*s,.9*s,0,0,7);c.fill()}c.restore()}}
// Jets: earth or stone thrown out in tongues from the point of impact, up from the ground or out from the face of a wall.
function jet(v,x,y,z,k,tone,max=.8,wall=0){(v.jets=v.jets||[]).push({x,y,z,k,tone,wall,l:0,max,n:v.low?5:9,a:Math.random()*9});if(v.jets.length>(v.low?10:22))v.jets.shift()}
function drawJets(c,v){if(!v.jets?.length)return;for(const j of v.jets){const q=P(j.x,j.y),s=q[2]*j.k,p=j.l/j.max,out=1-Math.pow(1-p,2.6),y0=q[1]-j.z*q[2];
    for(let i=0;i<j.n;i++){const h=wallHash(i+3,j.a),u=(i+.5)/j.n,a=j.wall?u*6.283+h:-Math.PI*(.12+.76*u),L=(9+15*h)*s*out*(j.wall?.72:1),drop=p*p*(j.wall?15:13)*s,x1=q[0]+Math.cos(a)*L*(j.wall?1:.75),y1=y0+Math.sin(a)*L+drop,w=(1+2.6*p)*s*(.7+h*.6),nx=-Math.sin(a)*w,ny=Math.cos(a)*w,root=p*.35;
      const X=q[0]+(x1-q[0])*root,Y=y0+(y1-y0)*root;c.globalAlpha=Math.min(1,(1-p)*1.5)*.85;c.fillStyle=j.tone[i%j.tone.length];c.beginPath();c.moveTo(X-nx*.25,Y-ny*.25);c.quadraticCurveTo((X+x1)/2-nx*.8,(Y+y1)/2-ny*.8,x1-nx,y1-ny);c.quadraticCurveTo(x1+Math.cos(a)*w*1.4,y1+Math.sin(a)*w*1.4,x1+nx,y1+ny);c.quadraticCurveTo((X+x1)/2+nx*.8,(Y+y1)/2+ny*.8,X+nx*.25,Y+ny*.25);c.fill();
      for(let d=0;d<2;d++){const e=1.12+.22*d+.2*wallHash(i,d+j.a);c.fillRect(q[0]+(x1-q[0])*e,y0+(y1-y0)*e,.9*s,.8*s)}}}
  c.globalAlpha=1}
const EARTH_JET=['#4e3a24','#6b5233','#3b2c1b'],STONE_JET=['#d8cfb8','#b8ad94','#efe7d2'],WOOD_JET=['#a87c4a','#6b4826','#c89a62'];
// The fireball of a bursting shell: a flash, tongues of fire and burning splinters, gone in under a second.
function blast(v,x,y,k=1,z=0){(v.blasts=v.blasts||[]).push({x,y,z,k,l:0,max:.6+.26*k,a:Math.random()*6});if(v.blasts.length>14)v.blasts.shift();
  for(let i=0;i<(v.low?9:20)*k;i++){const a=Math.random()*6.283,sp=50+Math.random()*110;v.spray.push({x,y,z:z+4,vx:Math.cos(a)*sp*k,vy:Math.sin(a)*sp*.6*k,vz:30+Math.random()*60,l:.35+Math.random()*.45,fire:true})}
  if(v.spray.length>260)v.spray.splice(0,v.spray.length-260)}
function drawBlasts(c,v){if(!v.blasts?.length)return;c.save();c.globalCompositeOperation='lighter';
  for(const b of v.blasts){const q=P(b.x,b.y),s=q[2]*b.k,p=b.l/b.max,y0=q[1]-b.z*q[2],n=v.low?4:7;
    for(let i=0;i<n;i++){const a=b.a+i*2.399,out=(4+i%3*4)*Math.sqrt(p)*s*1.6,R=(5+(i*5)%6)*(.55+1.1*Math.sqrt(p))*s*(1-p*.35),x=q[0]+Math.cos(a)*out*1.25,y=y0-5*s-Math.abs(Math.sin(a))*out-p*13*s,f=Math.max(0,1-p*(1+.25*(i%3)));if(f<=0)continue;
      const g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,`rgba(255,${240-p*110|0},${190-p*170|0},${.85*f})`);g.addColorStop(.45,`rgba(255,${150-p*70|0},40,${.6*f})`);g.addColorStop(1,'rgba(190,50,10,0)');c.fillStyle=g;c.fillRect(x-R,y-R,R*2,R*2)}
    if(p<.25){const R=26*s*(.6+p*2),g=c.createRadialGradient(q[0],y0-6*s,0,q[0],y0-6*s,R);g.addColorStop(0,`rgba(255,250,220,${.95*(1-p*4)})`);g.addColorStop(1,'rgba(255,170,60,0)');c.fillStyle=g;c.fillRect(q[0]-R,y0-6*s-R,R*2,R*2)}}
  c.restore()}
// The ball leaves its hole exactly where it struck. Two hits close together make one larger hole.
function markWall(v,x,y,z,big){const plan=wallPlan(v.B.fortKind);let best=null,bd=1e9,bt=0;for(const w of plan){const dx=w.b[0]-w.a[0],dy=w.b[1]-w.a[1],t=clamp(((x-w.a[0])*dx+(y-w.a[1])*dy)/(dx*dx+dy*dy||1),0,1),d=Math.hypot(w.a[0]+dx*t-x,w.a[1]+dy*t-y);if(d<bd){bd=d;best=w;bt=t}}
  if(!best)return;const M=(v.marks=v.marks||{})[best.k]||(v.marks[best.k]=[]),t=clamp(bt+(Math.random()-.5)*.25,.14,.86),R=(big?4.5:3.3)*(.85+Math.random()*.35),old=M.find(m=>Math.hypot((m.t-t)*best.len,m.z-z)<m.R*.9);
  if(old)old.R=Math.min(6.4,old.R+R*.3);else{M.push({t,z,R,s:Math.floor(Math.random()*6),at:v.B.t});if(M.length>5)M.shift()}}
// A whole stretch comes down: it sinks into its own dust while the big blocks roll out on both sides.
function collapse(v,x,y,kind,seg){const wood=kind==='palisade',H=WALL_H[kind],cx=x-200,cy=y-(wood?125:120),L=Math.hypot(cx,cy)||1,nx=cx/L,ny=cy/L,plan=wallPlan(kind).filter(w=>segOf(v.B,w.mx,w.my)===seg);
  for(const w of plan){if(v.marks)delete v.marks[w.k];impactFragments(v,w.mx,w.my,wood?'wood':'block',v.low?5:13,nx*1.2,ny*1.2,.9,H*.55);impactFragments(v,w.mx,w.my,wood?'wood':'block',v.low?2:6,-nx,-ny,.7,H*.4);if(wood)splinters(v,w.mx,w.my,v.low?4:12,.9,H*.5);
    for(let k=0;k<(v.low?4:9);k++){const a=Math.random()*6.283;v.smoke.push({x:w.mx+(Math.random()-.5)*w.len,y:w.my+ny*3,up:Math.random()*H*.6,r:6,g:24+Math.random()*12,a:.85,l:-.06*k,max:4+Math.random()*2.5,vx:nx*18+Math.cos(a)*26,vy:ny*12+Math.sin(a)*9,rise:3+Math.random()*9,fade:.42,thick:1})}
    for(let k=0;k<(v.low?3:7);k++)v.dust.push({x:w.mx+(Math.random()-.5)*w.len,y:w.my+ny*4,r:5,g:30,a:.8,l:-.05*k,max:1.5+Math.random(),vx:nx*40+(Math.random()-.5)*40,vy:ny*26,tone:wood?'112,84,54':'196,186,162'})}}
// Struck timber smoulders and burns for a while, then goes out.
function kindle(v,x,y,z,seg,k=1){v.fires=v.fires||[];const near=v.fires.find(f=>f.seg===seg&&Math.hypot(f.x-x,f.y-y)<14);if(near){near.max=Math.min(near.l+11,near.max+4);return}
  v.fires.push({x,y,z:Math.min(z,20),seg,l:0,max:7+Math.random()*5,a:Math.random()*9,k});if(v.fires.length>(v.low?5:12))v.fires.shift()}
function drawWallFire(c,v,f){const q=P(f.x,f.y),s=q[2],T=v.B.t,k=Math.min(1,f.l/1.2)*clamp((f.max-f.l)/2.5,0,1),down=v.B.seg[f.seg]<=0,z=down?2:f.z,size=f.k||1;if(k<=.02||!FLAME_STAMP)return;
  {const g=c.createRadialGradient(q[0],q[1]-z*s-4*s*size,0,q[0],q[1]-z*s-4*s*size,15*s*size);g.addColorStop(0,`rgba(255,150,50,${.3*k*(.8+.2*Math.sin(T*13+f.a))})`);g.addColorStop(1,'rgba(255,120,30,0)');c.fillStyle=g;c.fillRect(q[0]-15*s*size,q[1]-z*s-19*s*size,30*s*size,30*s*size)}
  for(let i=0;i<4;i++){const h=(6.5+(i*37%5))*k*size*(.75+.25*Math.sin(T*(9+i*1.9)+f.a+i))*s*1.35,x=q[0]+(i-1.5)*4.2*s*size+Math.sin(T*3+i+f.a)*.5*s,y=q[1]-(z-(i%2)*4)*s;c.globalAlpha=.9;c.drawImage(FLAME_STAMP,x-h*.38,y-h,h*.76,h)}c.globalAlpha=1}
// ---- Gun teams: horses, limbers and an ammunition wagon for every battery. They are scenery: the rules know only the guns.
// Offsets are given in figure size (a man is 19 high); the ground is seen more from above than the figures are.
const teamAt=(o,f,along,side)=>({x:o.x+(f[0]*along-f[1]*side)/1.2,y:o.y+(f[1]*along+f[0]*side)*.47});
const HITCH=25,PAIR=27,REST=-68,SPAN=8.5; // SPAN: from the pole to each horse
function gunTeams(v){
  if(v.teams)return v.teams;v.teams=[];v.pieces=v.pieces||[];
  for(const r of v.B.regs){if(!isGun(r.type)||r.gar||r.side===1&&v.B.fortKind&&inside(v.B,r.x,r.y))continue;const f=[0,r.side?1:-1],road=r.type==='how'&&r.hs==='limber';
    const make=(o,at,extra)=>v.teams.push({r,...at,fx:f[0],fy:f[1],walk:0,dist:0,colours:[(r.id+v.teams.length)%2?0:2,v.teams.length%3?0:2],horses:[1,1],...o,...extra});
    for(const g of r.men)if(g.crew&&!g.noTeam){g.hitch=road?1:0;make({g},teamAt(g,f,road?HITCH:REST,0),{on:road})}
    if(r.men.some(g=>g.crew&&!g.noTeam)){const w={wagon:true};make(w,wagonSpot(r,f,false))}}
  return v.teams}
function wagonSpot(r,f,moving){const guns=r.men.filter(g=>g.crew&&g.alive),out=r.wagonSide||(r.wagonSide=r.x<199?-1:1),x=guns.length?Math.max(...guns.map(g=>g.x*out))*out:r.x,y=guns.length?guns.reduce((n,g)=>n+g.y,0)/guns.length:r.y;return teamAt({x:Math.max(14,Math.min(FW-14,x+(moving?16:24)*out)),y},f,moving?-72:-58,0)}
function moveTeams(v,dt){
  if(typeof M3D==='undefined'||!M3D.start())return;const B=v.B;
  for(const t of gunTeams(v)){const r=t.r;if(t.gone)continue;const back=r.side?-1:1,front=[0,-back];
    if(!t.flee&&(!r.n||r.broken||B.routing===r.side||t.g&&!t.g.alive)){t.flee=true;t.on=false;if(t.g)t.g.hitch=0;t.away=(Math.random()-.5)*.9}
    let tx,ty,sp=24,face=null;
    if(t.flee){tx=t.x+t.away*40;ty=t.y+back*60;sp=34+t.dist%7;if(t.y>FH+30||t.y<-40)t.gone=true}
    else if(t.g){const g=t.g,vx=g.x-(g.px??g.x),vy=g.y-(g.py??g.y),L=Math.hypot(vx,vy);if(r.moving&&L>.01){const k=Math.min(1,dt*4),d=t.way||(t.way=front.slice());d[0]+=(vx/L-d[0])*k;d[1]+=(vy/L-d[1])*k;t.last=B.t}
      const road=r.type==='how'?r.hs==='limber'||r.hs==='pack':r.moving||t.last!=null&&B.t-t.last<.7,way=road?t.way||front:front,n=Math.hypot(way[0],way[1])||1,f=[way[0]/n,way[1]/n],p=teamAt(g,f,road?HITCH:REST,0);tx=p.x;ty=p.y;face=f;
      if(!road){t.on=false;g.hitch=0}
      if(t.on){t.x=tx;t.y=ty}
      else{const along=((t.x-g.x)*f[0]+(t.y-g.y)*f[1]);
        // Round the gun, never through it.
        if((road?along<8:along>-20)&&Math.hypot(tx-t.x,ty-t.y)>14){const s=t.side||(t.side=t.x>=g.x?1:-1);if(Math.abs(t.x-g.x)<13)tx=g.x+s*18,ty=t.y+(road?-back:back)*6;else tx=g.x+s*18}
        else t.side=0;
        if(road&&Math.hypot(tx-t.x,ty-t.y)<2.5){t.on=true;g.hitch=1}}
      if(t.on)sp=0}
    else{const p=wagonSpot(r,front,r.moving);tx=p.x;ty=p.y;face=front;sp=14}
    const ox=t.x,oy=t.y;if(sp){const dx=tx-t.x,dy=ty-t.y,d=Math.hypot(dx,dy),k=Math.min(d,sp*dt);if(d>1.2){t.x+=dx/d*k;t.y+=dy/d*k}}
    const mx=t.on?t.g.x-(t.g.px??t.g.x):t.x-ox,my=t.on?t.g.y-(t.g.py??t.g.y):t.y-oy,m=t.on?(r.moving?Math.hypot(mx,my)*dt*30:0):Math.hypot(mx,my);t.dist+=m;t.walk+=((m>.02?1:0)-t.walk)*Math.min(1,dt*9);
    if(m>.02&&!t.on){const k=Math.min(1,dt*6);t.fx+=(mx/m-t.fx)*k;t.fy+=(my/m-t.fy)*k}else if(face){const k=Math.min(1,dt*4);t.fx+=(face[0]-t.fx)*k;t.fy+=(face[1]-t.fy)*k}}
  for(const p of v.pieces){p.l+=dt;if(p.kind==='wheel'&&p.l<p.roll){const k=1-p.l/p.roll;p.x+=p.vx*dt*k;p.y+=p.vy*dt*k;p.dist+=Math.hypot(p.vx,p.vy)*dt*k;p.vx+=p.bend*dt;if(Math.random()<dt*9)v.dust.push({x:p.x,y:p.y,r:1,g:5,a:.3,l:0,max:.5})}}}
const piece3=(v,kind,x,y,N,o={})=>{v.pieces=v.pieces||[];v.pieces.push({kind,x,y,N,l:0,fx:0,fy:1,...o});if(v.pieces.length>90)v.pieces.shift()};
function throwWheels(v,x,y,N,n){for(let i=0;i<n;i++){const s=(i%2?-1:1)*(Math.random()<.5?1:.8),a=s*(1.1+Math.random()*.7),sp=30+Math.random()*16;piece3(v,'wheel',x+s*5,y,N,{vx:Math.sin(a)*sp,vy:Math.abs(Math.cos(a))*sp*.7,fx:Math.sin(a),fy:Math.abs(Math.cos(a)),bend:(Math.random()-.5)*14,roll:1.5+Math.random()*.9,dist:0})}}
// One horse of a struck team goes down, the other tears loose and bolts; the limber stays where it was.
function breakTeam(v,t,N){if(!t||t.flee||t.gone)return;const f=[t.fx,t.fy],h=teamAt(t,f,PAIR,-SPAN);piece3(v,'horse',h.x,h.y,N,{fx:t.fx,fy:t.fy,colour:t.colours[0],v:Math.random()<.5?1:0});bloodSplat(v,h.x,h.y,4);
  if(!t.wagon)piece3(v,'limber',t.x,t.y,N,{fx:t.fx,fy:t.fy});const o=teamAt(t,f,PAIR,SPAN);t.x=o.x;t.y=o.y;t.horses=[0,1];t.bare=true;t.flee=true;t.on=false;t.away=(Math.random()-.5)*1.6;SND.panic?.(...SND.at(t.x,t.y))}
function gunWrecked(v,m){const N=NF(m.reg.side?v.o.df:v.o.af),how=m.reg.type==='how';if(typeof M3D==='undefined'||!M3D.start())return false;
  piece3(v,'wreck',m.x,m.y,N,{model:m.reg.type+'wreck',fx:Math.sin((m.dir3||0)*Math.PI/4),fy:Math.cos((m.dir3||0)*Math.PI/4)});throwWheels(v,m.x,m.y,N,1);blast(v,m.x,m.y,how?1.2:1);paintCrater(v.g,m.x,m.y,how?12:10,false,true);
  if(!m.reg.gar){const all=gunTeams(v);breakTeam(v,all.find(t=>t.g===m),N);if(!m.reg.men.some(g=>g.crew&&g.alive)&&Math.random()<.6)blowWagon(v,all.find(t=>t.wagon&&t.r===m.reg))}
  return true}
function blowWagon(v,t){if(!t||t.gone||t.bare)return;const N=NF(t.r.side?v.o.df:v.o.af),{x,y}=t;addShake(v,4);blast(v,x,y,2.1);v.boom.push({x,y,l:0,max:1.6,r:32});impactFragments(v,x,y,'wood',v.low?16:38,0,0,1.6);impactFragments(v,x,y,'metal',v.low?4:10,0,0,1.5);splinters(v,x,y,v.low?10:30,1.25,5);jet(v,x,y,0,2.3,EARTH_JET,1.2);
  for(let k=0;k<(v.low?5:11);k++)v.smoke.push({x:x+(Math.random()-.5)*12,y,up:3+k*2,r:7,g:20+k*1.6,a:.8,l:-.05*k,max:4.5+k*.35,vx:(Math.random()-.5)*(6+k*2),vy:0,rise:15+k*4.6,fade:.4,thick:1,dark:k%4!==3});throwWheels(v,x,y,N,v.low?2:3);paintCrater(v.g,x,y,17,false,true);v.terrainDirty=true;SND.explosion(1,SND.at(x,y)[0]);breakTeam(v,t,N);v.banners.push({t:'An ammunition wagon blows up!',l:0,max:2.4})}
function drawTeam(c,t,px,py,s,part){const N=NF(t.r.side?BV.o.df:BV.o.af);if(part==='cart'){if(!t.bare)M3D.piece(c,t.wagon?'caisson':'limber','roll',t,Math.floor(t.dist/2.2),N,px,py,s);return}
  const run=t.flee&&t.walk>.3,pose=run?'gallop':t.walk>.25?'trot':'idle',o=t['h'+part]||(t['h'+part]={});o.fx=t.fx;o.fy=t.fy;M3D.piece(c,'draft',pose,o,pose==='idle'?Math.floor(BV.B.t*2.4+part*3+t.r.id):Math.floor(t.dist/(run?1.8:1.13))+part*4,N,px,py,s,t.colours[part])}
function drawPiece(c,p,px,py,s){const k=p.kind;
  if(k==='horse')M3D.piece(c,'draft','fall',p,Math.min(M3D.FRAMES.fall-1,Math.floor(p.l/.8*M3D.FRAMES.fall)),p.N,px,py,s,p.colour,p.v);
  else if(k==='wreck')M3D.piece(c,p.model,'wreck',p,Math.min(7,Math.floor(p.l/.55*8)),p.N,px,py,s);
  else if(k==='limber')M3D.piece(c,'limber','roll',p,0,p.N,px,py,s);
  else if(p.l<p.roll)M3D.piece(c,'loosewheel','spin',p,Math.floor(p.dist*2.2),p.N,px,py,s);else M3D.piece(c,'loosewheel','topple',p,Math.min(5,Math.floor((p.l-p.roll)/.6*6)),p.N,px,py,s)}
function listTeams(v,list){const put=(x,y,o)=>{const q=P(x,y);list.push([q[1],null,o,null,null,q[0],q[2]])};
  for(const t of v.teams||[]){if(t.gone)continue;const f=[t.fx,t.fy];if(!t.bare)put(t.x,t.y,{team:t,part:'cart'});for(let i=0;i<2;i++)if(t.horses[i]){const p=t.bare?t:teamAt(t,f,t.wagon?PAIR+7:PAIR,i?SPAN:-SPAN);put(p.x,p.y,{team:t,part:i})}}
  for(const p of v.pieces||[])put(p.x,p.y,{piece:p})}
function addShake(v,a){if(!v.calm)v.shake=Math.min(4.5,(v.shake||0)+a)}
const SMOKE_VEIL=1.9;
const SMOKE_CAP=v=>v.low?420:1100;
function fxOf(v){
  const cap=(a,n)=>{if(a.length>n)a.splice(0,a.length-n)};
  return{
    crewDeath(m,source){body(v,m,source)},
    shot(m,side){const up=rampart(v.B,m.reg,m),dy=side?4:-4,wait=Math.random()*.32,x=m.x+(Math.random()-.5)*2;m.shotT+=wait;v.flash.push({x:m.x+(side?-1.5:1.5),y:m.y+dy*2.1,l:.1,r:2.2,wait,z:12.5+up});
      if(!v.low||Math.random()<.45)v.smoke.push({up,x,y:m.y+dy*1.6,r:3,g:12+Math.random()*7,a:.72,l:-wait,max:5.5+Math.random()*3.5,vy:dy*5.5,vx:(Math.random()-.5)*6});
      if(!v.low&&Math.random()<.6)v.smoke.push({up,x,y:m.y+dy*2.6,r:1.6,g:6+Math.random()*4,a:.85,l:-wait,max:2.2+Math.random()*1.4,vy:dy*11,vx:(Math.random()-.5)*4});cap(v.smoke,SMOKE_CAP(v));SND.musket(...SND.at(m.x,m.y))},
    volley(r,k){SND.volley(k,...SND.at(r.x,r.y));for(let i=0;i<Math.min(v.low?4:9,Math.ceil(k/3));i++){const w=r.wallPost!=null?r.men[(Math.random()*r.men.length)|0]:null;v.smoke.push({up:w?rampart(v.B,r,w):0,x:w?w.x:r.x+(Math.random()-.5)*Math.min(100,k*2.6),y:(w?w.y:r.y)+(r.side?10:-10),r:6,g:24+Math.random()*10,a:.36,l:-.2-Math.random()*.3,max:7+Math.random()*3,vy:r.side?15:-15,vx:(Math.random()-.5)*6})}},
    whistle(x=200){SND.shellWhistle(clamp((x-200)/200,-1,1))},
    cannon(gun,side,can,tg){const dy=side?8:-8,up=gun.reg?rampart(v.B,gun.reg,gun):0;addShake(v,gun.reg?.type==='how'?1.5:1.1);v.flash.push({x:gun.x,y:gun.y+dy,l:.14,r:5,z:up,dir:side?1:-1});for(let k=0;k<(v.low?4:7);k++)v.smoke.push({up,x:gun.x+(Math.random()-.5)*(6+k*2),y:gun.y+dy*(1.3+k*.55),r:6+k*.5,g:26+Math.random()*12,a:.82,l:-k*.03,max:8+Math.random()*4,vy:dy*(3+k*1.5),vx:(Math.random()-.5)*(10+k*2),fade:.75});
      // a white ring at the muzzle, a long tongue of smoke, dust from under the barrel and burning wads
      const how=gun.reg?.type==='how';for(let k=0;k<(v.low?3:7);k++)v.smoke.push({up:up+(how?8+k*4+Math.random()*3:1),x:gun.x+(Math.random()-.5)*(how?11:4+k*1.4),y:gun.y+dy*(how?.7+k*.16:1.2+k*.5),r:(how?5.5:4)+k*.9,g:19+k*1.7+Math.random()*6,a:1,thick:1,l:-k*.02,max:3.4+Math.random()*1.6,vy:dy*(4+k*(how?1:2.1)),vx:(Math.random()-.5)*(16+k*2),fade:.78,rise:how?9:2});
      if(!up)for(let k=0;k<(v.low?3:7);k++){const a=(k+.5)/7*6.283;v.dust.push({x:gun.x+Math.cos(a)*5,y:gun.y+dy*.6+Math.sin(a)*3,r:2,g:13,a:.5,l:0,max:.9,vx:Math.cos(a)*34,vy:Math.sin(a)*17})}
      for(let k=0;k<(v.low?5:13);k++){const a=(side?1:-1)*Math.PI/2+(Math.random()-.5)*.9,sp=90+Math.random()*130;v.spray.push({x:gun.x,y:gun.y+dy,z:up+9,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:10+Math.random()*34,l:.25+Math.random()*.4,fire:true})}
      cap(v.smoke,SMOKE_CAP(v));if(gun.reg?.type==='how'){const [pan,near]=SND.at(gun.x,gun.y);SND.howitzer(near,pan)}else{const [pan,near]=SND.at(gun.x,gun.y);SND.cannon(near,pan)}
      if(can&&tg)for(let k=0;k<16;k++){const a=Math.atan2(tg.y-gun.y,tg.x-gun.x)+(Math.random()-.5)*.6,sp=180+Math.random()*80;v.spray.push({x:gun.x,y:gun.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:.35})}},
    impact(m,dx,dy){impactFragments(v,m.x,m.y,isGun(m.reg.type)&&!m.role?'wood':'earth',v.low?5:10,dx,dy)},
    dust(x,y,big){if(big){impactFragments(v,x,y,'earth',v.low?9:22);jet(v,x,y,0,1,EARTH_JET,.85);v.smoke.push({x,y,r:4,g:14,a:.5,l:0,max:2.4,vy:-3,vx:(Math.random()-.5)*4,rise:7,dark:true})}else jet(v,x,y,0,.5,EARTH_JET,.45);v.dust.push({x,y,r:big?2:1,g:big?20:10,a:.6,l:0,max:big?.9:.5});if(big){v.boom.push({x,y,l:0,max:.22,r:12});paintCrater(v.g,x,y,9);v.terrainDirty=true}},
    shell(x,y){for(const t of v.teams||[])if(!t.flee&&!t.gone&&Math.hypot(t.x-x,t.y-y)<(t.wagon?20:13)&&Math.random()<.7)t.wagon?blowWagon(v,t):breakTeam(v,t,NF(t.r.side?v.o.df:v.o.af));addShake(v,3);impactFragments(v,x,y,'earth',v.low?14:30,0,0,1.25);impactFragments(v,x,y,'metal',v.low?5:12,0,0,1.5);impactFragments(v,x,y,'wood',v.low?4:9,0,0,1.4);splinters(v,x,y,v.low?7:20,1,4,'metal');splinters(v,x,y,v.low?4:10,.9,4);jet(v,x,y,0,1.9,EARTH_JET,1.15);
      v.boom.push({x,y,l:0,max:1.5,r:30});blast(v,x,y,1.5);v.dust.push({x,y,r:5,g:34,a:.6,l:0,max:1.3});
      for(let k=0;k<(v.low?2:3);k++)v.smoke.push({x:x+(Math.random()-.5)*10,y:y-k*3,r:5+k*2,g:15+Math.random()*7,a:k?.5:.62,l:-.1*k,max:3+Math.random()*1.6,vx:(Math.random()-.5)*9,vy:-7-k*4,dark:k<2});
      // the black column that climbs out of the crater and opens like a mushroom, over a low ring of grey
      for(let k=0;k<(v.low?4:9);k++)v.smoke.push({x:x+(Math.random()-.5)*(5+k),y:y-1,up:2+k*2,r:7+k*.7,g:19+k*2+Math.random()*6,a:.95,l:-.045*k,max:3.6+k*.28+Math.random(),vx:(Math.random()-.5)*(5+k*1.5),vy:0,rise:13+k*4.2,fade:.42,thick:1.5,dark:k%4!==3});
      for(let k=0;k<(v.low?4:9);k++){const a=k/9*6.283;v.smoke.push({x:x+Math.cos(a)*6,y:y+Math.sin(a)*4,r:5,g:19+Math.random()*7,a:.8,thick:.9,l:-.04,max:2.8+Math.random()*1.4,vx:Math.cos(a)*46,vy:Math.sin(a)*27,fade:.8})}cap(v.smoke,SMOKE_CAP(v));
      for(let i=0;i<(v.low?5:10);i++){const a=i*2.399,sp=25+Math.random()*45;v.dust.push({x,y,r:2,g:12,a:.65,l:0,max:.65+Math.random()*.45,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.6})}cap(v.dust,180);cap(v.boom,60);{const [pan,near]=SND.at(x,y);SND.howitzerImpact(near,pan)}
      paintCrater(v.g,x,y,19+Math.random()*5,false,true);v.terrainDirty=true;for(const h of v.houses||[])if(!h.max&&!h.hit&&Math.hypot(x-h.x-h.w*.5,y-h.y-h.h*.3)<Math.max(h.w,h.h)*1.2){paintHouseDamage(v.g,h);impactFragments(v,h.x+h.w*.5,h.y,'wood',v.low?8:18)}},
    spark(x,y){v.spark.push({x:x+(Math.random()-.5)*4,y:y+(Math.random()-.5)*4,l:.12});SND.clash(...SND.at(x,y))},
    breachOpen(x,y,kind){const seg=segOf(v.B,x,y);for(const d of v.dead)if(d.up&&(d.seg===seg||Math.hypot(d.x-x,d.y-y)<22)){d.up=0;d.slump=false;d.y+=6}for(const f of v.falls)if(f.rests&&f.dead.seg===seg){f.dead.up=0;f.dead.slump=false}(v.fell=v.fell||{})[seg]=v.B.t;collapse(v,x,y,kind,seg);const g=v.g,cy=kind==='palisade'?125:120,a=kind==='capital'?(Math.abs(y-210)<5||Math.abs(y-30)<5?0:Math.PI/2):Math.atan2(y-cy,x-200)+Math.PI/2;
      g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#6e6247';g.beginPath();g.ellipse(0,0,17,13,0,0,7);g.fill();
      g.fillStyle='rgba(30,26,20,.55)';g.fillRect(-17,-11,3,22);g.fillRect(14,-11,3,22);
      for(let k=0;k<34;k++){const xx=(Math.random()-.5)*36,yy=(Math.random()-.5)*30,w=1.5+Math.random()*4;g.fillStyle=kind==='palisade'?(k%2?'#5f4026':'#8a6a42'):(k%3?'#a39782':'#6a6252');g.fillRect(xx,yy,w,w*.6);g.fillStyle='rgba(240,228,200,.35)';g.fillRect(xx,yy,w,.4)}
      g.restore();const rubble=EFFECT_IMAGES?.['breach-rubble'];if(rubble?.complete&&rubble.naturalWidth){g.save();g.globalAlpha=.82;g.drawImage(rubble,x-22,y-14,44,28);g.restore()}v.terrainDirty=true;SND.explosion(1,SND.at(x,y)[0]);addShake(v,4)},
    breach(x,y,big){const B=v.B,wood=B.fortKind==='palisade',seg=segOf(B,x,y),H=WALL_H[B.fortKind],z=H*(.3+Math.random()*.5),cx=x-200,cy=y-(wood?125:120),L=Math.hypot(cx,cy)||1,nx=cx/L,ny=cy/L,down=B.seg[seg]<=0;
      addShake(v,big?2.6:1);(v.wallHit=v.wallHit||{})[seg]=B.t;
      // Chips fly off the face of the wall, away from it, and rain down at its foot.
      impactFragments(v,x,y,wood?'wood':'stone',v.low?(big?14:8):big?30:16,nx*1.6,ny*1.6,wood?1.5:1.1,z);if(!v.low&&!wood)impactFragments(v,x,y,'dustchip',16,nx,ny,.8,z);
      if(wood)splinters(v,x,y,v.low?5:big?20:12,.85,z);else{impactFragments(v,x+nx*2,y+ny*2,'block',v.low?(big?4:2):big?11:5,nx*1.1,ny*1.1,.5,z);markWall(v,x,y,z,big)}
      jet(v,x+nx*3,y+ny*3,z,big?1.25:.85,wood?WOOD_JET:STONE_JET,big?.95:.75,1);
      if(!wood)for(let k=0;k<(v.low?3:big?9:6);k++){const a=Math.random()*6.283;v.smoke.push({x:x+nx*3,y:y+ny*3,up:z+Math.sin(a)*5,r:3,g:(big?17:11)+Math.random()*6,a:.72,l:-.02*k,max:1.7+Math.random()*1.3,vx:nx*16+Math.cos(a)*19,vy:ny*9,rise:-4-Math.random()*6,fade:.8,thick:.95})}
      for(let k=0;k<(v.low?2:4);k++)v.dust.push({x:x+(Math.random()-.5)*8,y:y+ny*3,z,r:3,g:big?22:14,a:wood?.34:.55,l:-.03*k,max:.8+Math.random()*.6,vx:nx*22+(Math.random()-.5)*22,vy:ny*14,tone:wood?'112,84,54':'196,186,162'});
      if(big)blast(v,x,y,.75,z);else v.flash.push({x,y,l:.07,r:2.4,z:z-9});
      paintWallBreach(v.g,x+nx*6,y+ny*6,down,wood);v.terrainDirty=true;
      if(wood){v.smoke.push({x,y,up:z,r:4,g:13,a:.5,l:0,max:3.2,vx:2,vy:-4,dark:true});if(big||Math.random()<.7)kindle(v,x,y,z,seg)}
      else{v.smoke.push({x,y,up:z,r:4,g:12,a:.42,l:0,max:2.4,vx:nx*4,vy:-2,dark:big});if(Math.random()<(big?.6:.3))kindle(v,x+nx*(6+Math.random()*5)+(Math.random()-.5)*9,y+ny*(6+Math.random()*5),0,seg,.62)}
      SND.boom(SND.at(x,y)[0])},
    houseHit(h,x,y){addShake(v,1);impactFragments(v,x,h.y+h.h*.5,h.tile?'wood':'stone',v.low?8:20);v.dust.push({x,y:h.y+h.h,r:4,g:24,a:.7,l:0,max:1.3});v.smoke.push({x,y:h.y+h.h*.4,r:5,g:16,a:.6,l:0,max:5});SND.boom(SND.at(x,y)[0])},
    houseFall(h,x,y){addShake(v,3.4);impactFragments(v,x,y,h.tile?'wood':'stone',v.low?20:46);for(let k=0;k<(v.low?7:14);k++){const a=k*2.399;v.dust.push({x:x+(Math.random()-.5)*h.w,y:y+4,r:5,g:30,a:.75,l:0,max:1.6+Math.random()*1.2,vx:Math.cos(a)*(20+Math.random()*26),vy:Math.sin(a)*14})}
      for(let k=0;k<4;k++)v.smoke.push({x:x+(Math.random()-.5)*h.w,y,r:8,g:28,a:.7,l:-k*.12,max:9+Math.random()*4,vx:(Math.random()-.5)*8,vy:-3,dark:!!h.fire});SND.explosion(1,SND.at(x,y)[0]);v.banners.push({t:h.kind==='church'?'The church comes down!':'A house comes down',l:0,max:2.2})},
    panic(r){SND.panic?.(...SND.at(r.x,r.y))},
    ambush(r){if(v.B.player===r.side)this.banner(`${r.label} spring the ambush!`);else if(v.B.player>=0)this.banner(`Ambush! ${r.label} in the woods!`);addShake(v,2);SND.ambush(...SND.at(r.x,r.y),r.type==='war'?'warriors':'militia')},
    fallBack(r){if(v.B.player===r.side)this.banner(`${r.label} run back on purpose`)},
    lured(e,r){if(v.B.player===r.side)this.banner(`${e.label} run after them!`)},
    flagUp(m,old,r){const d=v.dead.find(d=>d.man===old);if(d)d.flag=null;if(v.B.player===r.side)this.banner(`${r.label}: the flag flies again`)},
    volleyOrder(n){this.banner(volleyText(n))},
    chargeHit(r,tg,x,y,dx,dy){addShake(v,3.2);SND.chargeHit?.(...SND.at(x,y));for(let i=0;i<(v.low?5:12);i++){const sx=x+(Math.random()-.5)*70;v.dust.push({x:sx,y:y+(Math.random()-.5)*10,r:3,g:22,a:.5,l:0,max:1.1,vx:dx*26+(Math.random()-.5)*24,vy:dy*26+(Math.random()-.5)*14});if(!v.low)clods(v,sx,y,dx*2,dy*2,3)}},
    dig(r){const g=v.g,back=r.side===0?1:-1;let x0=1e9,x1=-1e9;for(const m of r.men)if(m.alive){x0=Math.min(x0,m.x);x1=Math.max(x1,m.x)}
      const y=r.y-8*back,mid=(x0+x1)/2;g.fillStyle='rgba(28,24,15,.3)';g.beginPath();g.moveTo(x0-5,y+3);g.quadraticCurveTo(mid,y+1,x1+5,y+3);g.lineTo(x1+5,y+8);g.quadraticCurveTo(mid,y+6,x0-5,y+8);g.fill();
      g.strokeStyle='#5f4a2c';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(x0-4,y);g.quadraticCurveTo(mid,y-3,x1+4,y);g.stroke();
      g.strokeStyle='#ad8d5d';g.lineWidth=1.25;g.stroke();for(let x=x0;x<x1;x+=7){const yy=y-2.5+Math.abs(x-mid)/Math.max(1,x1-x0)*3;g.strokeStyle='rgba(41,34,23,.5)';g.lineWidth=.6;g.beginPath();g.moveTo(x,yy+1);g.lineTo(x+.5,yy-2);g.stroke();g.fillStyle='rgba(110,125,66,.62)';g.fillRect(x+1,yy-1,2,.8)}g.lineCap='butt';v.terrainDirty=true;v.banners.push({t:`${r.label} has dug in`,l:0,max:2})},
    death(m,source){body(v,m,source);if(!isGun(m.reg.type))SND.wounded(...SND.at(m.x,m.y));if(isGun(m.reg.type)&&!m.role){v.boom.push({x:m.x,y:m.y,l:0,max:1.7,r:24});v.smoke.push({x:m.x,y:m.y,r:8,g:22,a:.85,l:0,max:8});SND.explosion(1);splinters(v,m.x,m.y,v.low?7:20,1.1,5);for(let k=0;k<(v.low?3:6);k++)v.smoke.push({x:m.x+(Math.random()-.5)*8,y:m.y,up:3+k*3,r:6,g:17+k*2,a:.75,l:-.05*k,max:4+k*.3,vx:(Math.random()-.5)*8,vy:0,rise:12+k*4,fade:.45,thick:1,dark:k%3!==2});
      impactFragments(v,m.x,m.y,'wood',v.low?12:26);impactFragments(v,m.x,m.y,'metal',v.low?4:10);if(!gunWrecked(v,m))paintDestroyedGun(v.g,m.x,m.y,m.reg.type==='how');v.terrainDirty=true;
      for(let k=0;k<22;k++){const a=Math.random()*7,sp=40+Math.random()*90;v.spray.push({x:m.x,y:m.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:.5,fire:true})}}},
    banner(t){const said=t;t=t.split(' — ')[0].replace(/\.$/,'');v.banners.push({t,l:0,max:3.4});if(/breached/i.test(said))SND.signal('breach');else if(/breaks|wavering/i.test(t))SND.signal('morale');else if(/deployed and ready/i.test(t))SND.signal('ready')},
    rout(){const lost=v.ps>=0&&v.B.routing===v.ps;lost?SND.dismay():SND.cheer();SND.retreatCall();v.slowT=reducedMotion()?0:1.4}
  };
}
function figureScale(r,m){return isGun(r.type)&&!m.role?2.15:r.type==='gen'?2:isHorse(r.type)?2.2:FOOT_SCALE}
const FOOT_SCALE=1.22,HORSE_SCALE=2.1;
function body(v,m,source){
  const N=NF(m.reg.side?v.o.df:v.o.af),t=m.reg.type;
  if(isGun(t)&&!m.role)return;
  const idx=t==='mil'||N===CITYNAT?6:artIdx(N),blast=source?.kind==='shell'||source?.kind==='roundshot';
  const angle=blast?Math.atan2(m.y-source.y,m.x-source.x):(m.ox+m.rank)%2?-.5:2.6;
  const a=Number.isFinite(angle)?angle:0,travel=blast?16+Math.random()*16:2+Math.random()*2;
  // A ball or a shell often takes a leg, sometimes an arm as well: what flies off is missing on the man who falls.
  const tear=blast&&(isFoot(t)||isGun(t))?Math.random()/(source.kind==='shell'?1:.8):1,torn=tear<.3?2:tear<.85?1:0;
  const d={x:m.x+Math.cos(a)*travel,y:m.y+Math.sin(a)*travel*.65,kind:isHorse(t)||t==='gen'?'horse':'foot',scale:m.reg.displayScale||1,idx,hus:t==='hus',flip:Math.cos(a)<0,rot:(Math.random()-.5)*.18,flag:m.role==='flag'?N:null,man:m.role==='flag'?m:null,col:t==='mil'?'#6d5238':N.coat,blood:blast?1.35:1,age:0,m3:typeof M3D!=='undefined'?M3D.remember(m,m.reg,N,torn):null};
  // From the wall a man drops over the parapet, or back into the yard, or he stays lying on the walkway.
  const up=isGun(t)?0:rampart(v.B,m.reg,m),n=m.post?[m.post.nx,m.post.ny]:[0,1],how=Math.random(),rests=up>4&&source?.kind!=='wall'&&how<.17,out=how<.84||source?.kind==='wall',
    front=m.post&&m.rank===0&&!blast,slump=rests&&front&&!torn&&n[1]>.3,mode=!up||rests||isHorse(t)?null:source?.kind==='wall'?'sink':blast?'blown':!out?'back':front&&source?.kind!=='wall'&&Math.random()<.16?'cling':'dive',when=mode&&FALL_TIMES[mode];
  if(up>4&&!rests){const depth=m.post?Math.hypot(m.x-m.post.x,m.y-m.post.y):0,go=out?depth+13+Math.random()*9:-(15-depth*.5)-Math.random()*8;d.x=m.x+n[0]*go+(Math.random()-.5)*5;d.y=m.y+n[1]*go+Math.random()*3}
  if(rests){d.x=m.x;d.y=m.y;d.up=up;if(slump){const depth=Math.hypot(m.x-m.post.x,m.y-m.post.y);d.slump=true;d.x+=n[0]*(depth-3);d.y+=n[1]*(depth-3)}d.seg=m.post?.i;v.dead.push(d)}else
  // Reserve a resting position now, but reveal the body only after the fall.
  if(mode==='blown'){const far=18+Math.random()*26;d.x+=n[0]*(out?far:-far*.3)+(Math.random()-.5)*16;d.y+=n[1]*(out?far:-far*.3)+(Math.random()-.5)*8}
  placeFallen(v,d);const dead=v.dead.pop();
  const steel=source?.kind==='melee';
  bloodBurst(v,m.x,m.y,blast?30:steel?18:up?9:13,Math.cos(a),Math.sin(a),(blast?9:steel?8:6)+up,blast?16:steel?9:7);
  if(!up)bloodMist(v,m.x,m.y,blast?1.5:.8);if(!up)bloodSplat(v,m.x,m.y,blast?4.5:2.4);
  // His hat and his musket go over the edge before him.
  if(mode&&!v.low){const put=(t,k)=>(v.gibs=v.gibs||[]).push({t,clean:true,x:m.x,y:m.y,z:up+15,vx:n[0]*(18+Math.random()*16)*k+(Math.random()-.5)*14,vy:n[1]*(18+Math.random()*14)*k,vz:12+Math.random()*12,a:Math.random()*6,spin:(Math.random()-.5)*12,drip:0,k:t==='musket'?1:.95});put('hat',out?1:-1);if(isFoot(t)&&!m.role)put('musket',out?.7:-.7)}
  if(blast)tearApart(v,m,d.kind,N,Math.cos(a),Math.sin(a),source.kind==='shell'?1:.7,torn);
  v.falls.push({x:m.x,y:m.y,l:0,up,rests,out,mode,n,depth:m.post?Math.max(0,(m.post.x-m.x)*n[0]+(m.post.y-m.y)*n[1]):0,hit:!up||rests,max:mode?when[0]+when[1]+when[2]+when[3]:up&&!rests?1.25:blast?1.15:.85,blast,trail:0,dead,N,dir:m.reg.side?1:-1,turn:Math.cos(a)<0?-1:1,
    m:{...m,walk:0,shotT:null},r:{...m.reg,moving:false,melee:false,bayonet:false,broken:false,reload:0,fixUntil:0}});
  if(v.falls.length>100){const old=v.falls.shift();v.dead.push(old.dead)}
}
function bloodBurst(v,x,y,count,dx=0,dy=0,z=0,force=5){
  v.blood=v.blood||[];if(v.low)count=Math.ceil(count*.5);
  for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=2+Math.random()*force,big=Math.random()<.18;
    v.blood.push({x,y,z,vx:dx*force*(.4+Math.random())+Math.cos(a)*s,vy:dy*force*.55*(.4+Math.random())+Math.sin(a)*s*.6,vz:5+Math.random()*13,l:0,max:1.15,size:(big?1.6+Math.random()*1.1:.6+Math.random()*.9)*(z>14?.6:1)})}
  const cap=v.low?180:640;if(v.blood.length>cap)v.blood.splice(0,v.blood.length-cap);
}
// A red haze where a ball strikes.
function bloodMist(v,x,y,k){(v.mist=v.mist||[]).push({x,y,z:8,r:2.2*k,g:6.5*k,l:0,max:.42+.2*k,a:.62});if(v.mist.length>60)v.mist.shift()}
// Stains stay in the ground picture, so they last all battle and cost nothing afterwards.
function bloodSplat(v,x,y,size){
  const g=v.g;if(!g||!Number.isFinite(x+y))return;g.save();g.translate(x,y+2);const wet=Math.random();
  g.fillStyle=wet<.5?'rgba(92,12,10,.5)':'rgba(70,10,9,.55)';g.beginPath();
  for(let i=0;i<=11;i++){const a=i/11*6.283,q=size*(.62+Math.random()*.55);i?g.lineTo(Math.cos(a)*q,Math.sin(a)*q*.6):g.moveTo(Math.cos(a)*q,Math.sin(a)*q*.6)}g.closePath();g.fill();
  for(let i=0;i<5;i++){const a=Math.random()*6.283,q=size*(1.1+Math.random()*1.5);g.beginPath();g.ellipse(Math.cos(a)*q,Math.sin(a)*q*.6,size*(.08+Math.random()*.16),size*(.05+Math.random()*.08),a,0,7);g.fill()}
  g.restore();v.stained=true}
// A dragged body leaves a smear behind it.
function bloodTrail(v,x0,y0,x1,y1,w){const g=v.g;if(!g)return;const mx=(x0+x1)/2+(Math.random()-.5)*4,my=(y0+y1)/2;g.save();g.lineCap='round';for(let k=0;k<3;k++){g.strokeStyle=`rgba(88,13,11,${.3-.06*k})`;g.lineWidth=w*(1-.28*k);g.beginPath();g.moveTo(x0+k-1,y0+2);g.quadraticCurveTo(mx,my+2,x1,y1+2);g.stroke()}g.restore();v.stained=true}
// Round shot and shell take men and horses apart.
function tearApart(v,m,kind,N,dx,dy,k,torn=0){
  const parts=v.gibs=v.gibs||[],horse=kind==='horse',coat=m.reg.look==='ranger'?'#2f5a36':m.reg.type==='mil'?'#6d5238':N.coat||'#5a4a3a',list=horse?['leg4','leg4','meat','meat','meat']:[...['leg','arm'].slice(0,torn),'meat','meat','hat'];
  for(const t of list){if(t!=='leg'&&t!=='arm'&&Math.random()>k*.85+.1)continue;const a=Math.random()*6.283,s=7+Math.random()*20;
    parts.push({t,x:m.x,y:m.y,z:7+Math.random()*6,vx:dx*16+Math.cos(a)*s,vy:dy*10+Math.sin(a)*s*.6,vz:20+Math.random()*26,a:Math.random()*6.283,spin:(Math.random()-.5)*17,coat,drip:0,k:.85+Math.random()*.3})}
  const cap=v.low?70:200;if(parts.length>cap)parts.splice(0,parts.length-cap)}
function drawGib(c,q,g){
  const s=q[2]*1.15*g.k*clamp(1.2-(BV?.view?.z||1)*.05,.72,1);c.save();c.translate(q[0],q[1]-g.z*q[2]);c.rotate(g.a);c.scale(s,s);c.lineCap='round';
  if(g.t==='meat'){c.fillStyle='#6e1512';c.beginPath();c.ellipse(0,0,1.25,.8,.3,0,7);c.fill();c.fillStyle='#b23a30';c.beginPath();c.ellipse(-.25,-.25,.6,.32,.3,0,7);c.fill()}
  else if(g.t==='musket'){c.strokeStyle='#4a2f1b';c.lineWidth=1.05;c.beginPath();c.moveTo(-4.6,.5);c.lineTo(1.6,0);c.stroke();c.strokeStyle='#b9bcc0';c.lineWidth=.55;c.beginPath();c.moveTo(-1.6,-.1);c.lineTo(5.6,-.35);c.stroke()}
  else if(g.t==='hat'){c.fillStyle='#17130f';c.beginPath();c.ellipse(0,0,1.9,.95,0,0,7);c.fill();c.fillStyle='#2f2822';c.beginPath();c.ellipse(0,-.35,1,.6,0,0,7);c.fill()}
  else{const arm=g.t==='arm',horse=g.t==='leg4',L=horse?3.6:arm?2.5:3.1,w=horse?1.25:arm?1.15:1.35;
    c.lineWidth=w+.6;c.strokeStyle='rgba(20,14,10,.75)';c.beginPath();c.moveTo(-L,0);c.quadraticCurveTo(0,.9,L,.1);c.stroke();
    c.lineWidth=w;c.strokeStyle=horse?'#6b3f22':arm?g.coat:'#e6dcc4';c.beginPath();c.moveTo(-L*.8,0);c.quadraticCurveTo(0,.9,L*.6,.2);c.stroke();
    c.strokeStyle=arm?'#dba885':'#1d1815';c.beginPath();c.moveTo(L*.72,.15);c.lineTo(L,.1);c.stroke();
    c.fillStyle='#8f1a15';c.beginPath();c.arc(-L*.95,0,w*.72,0,7);c.fill();c.fillStyle='#e9d9c0';c.beginPath();c.arc(-L*1.02,0,w*.26,0,7);c.fill()}
  c.restore()}
// A soft puff of dust in the colour of what was struck.
const PUFFS=new Map();
function dustPuff(tone){let im=PUFFS.get(tone);if(im||typeof document==='undefined')return im;im=document.createElement('canvas');im.width=im.height=64;const g=im.getContext('2d');for(const [x,y,r,a]of[[32,32,31,.75],[23,27,17,.45],[41,29,16,.4],[33,40,16,.35]]){const q=g.createRadialGradient(x,y,1,x,y,r);q.addColorStop(0,`rgba(${tone},${a})`);q.addColorStop(.55,`rgba(${tone},${a*.6})`);q.addColorStop(1,`rgba(${tone},0)`);g.fillStyle=q;g.fillRect(0,0,64,64)}PUFFS.set(tone,im);return im}
let GORE_STAMPS=null;
function goreStamps(){
  if(GORE_STAMPS||typeof document==='undefined')return GORE_STAMPS;const mk=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return c};
  const pool=[0,1,2,3,4].map(()=>mk(128,72,g=>{g.translate(64,36);const N=16,rs=Array.from({length:N},()=>.62+Math.random()*.38),shape=k=>{g.beginPath();for(let i=0;i<=N;i++){const a=i/N*6.283,b=(i+.5)/N*6.283,q=rs[i%N]*k,n=(rs[i%N]+rs[(i+1)%N])/2*k;i?g.quadraticCurveTo(Math.cos(a)*50*q,Math.sin(a)*26*q,Math.cos(b)*50*n,Math.sin(b)*26*n):g.moveTo(Math.cos(b)*50*n,Math.sin(b)*26*n)}g.closePath();g.fill()};
    g.fillStyle='rgba(52,7,7,.62)';shape(1);g.fillStyle='rgba(104,12,11,.78)';shape(.84);g.fillStyle='rgba(134,20,17,.55)';shape(.5);
    g.fillStyle='rgba(232,150,130,.28)';g.beginPath();g.ellipse(-13,-7,11,2.4,-.2,0,7);g.fill();
    for(let i=0;i<9;i++){const a=Math.random()*6.283,q=.98+Math.random()*.25;g.fillStyle='rgba(88,11,10,.7)';g.beginPath();g.ellipse(Math.cos(a)*50*q,Math.sin(a)*27*q,1.4+Math.random()*3,.9+Math.random()*1.3,0,0,7);g.fill()}}));
  const mist=mk(64,64,g=>{const q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(150,18,14,.95)');q.addColorStop(.45,'rgba(140,20,16,.5)');q.addColorStop(1,'rgba(120,16,12,0)');g.fillStyle=q;g.fillRect(0,0,64,64)});
  return GORE_STAMPS={pool,mist}}
function drawBlood(c,b,project=P){
  const q=project(b.x,b.y),alpha=Math.min(1,(b.max-b.l)*3),h=Math.max(0,b.z)*q[2];c.save();c.globalAlpha*=alpha;c.lineCap='round';c.strokeStyle='#a01c16';c.fillStyle='#7d130f';c.lineWidth=b.size*.7*q[2];
  c.beginPath();c.moveTo(q[0]-b.vx*.035*q[2],q[1]-h+b.vz*.035*q[2]);c.lineTo(q[0],q[1]-h);c.stroke();c.beginPath();c.arc(q[0],q[1]-h,b.size*.55*q[2],0,7);c.fill();c.restore();
}
// The whole spray in a few strokes: one path for each thickness, fresh drops and fading ones apart.
function drawAllBlood(c,list){if(!list.length)return;const sets=new Map();
  for(const b of list){const old=b.max-b.l<.2?1:0,key=Math.min(4,b.size*2|0)*2+old;(sets.get(key)||sets.set(key,[]).get(key)).push(b)}
  c.save();c.lineCap='round';for(const [key,l]of sets){c.globalAlpha=key%2?.45:1;c.strokeStyle=(key>>1)%2?'#a01c16':'#86150f';c.lineWidth=((key>>1)+.5)*.5*P(l[0].x,l[0].y)[2];c.beginPath();
    for(const b of l){const q=P(b.x,b.y),y=q[1]-Math.max(0,b.z)*q[2];c.moveTo(q[0]-b.vx*.035*q[2],y+b.vz*.035*q[2]);c.lineTo(q[0]+.01,y)}c.stroke()}
  c.restore()}
function drawMist(c,v){const st=goreStamps();if(!st)return;for(const m of v.mist||[]){const q=P(m.x,m.y),k=m.l/m.max,r=(m.r+m.g*Math.sqrt(k))*q[2];c.globalAlpha=m.a*Math.pow(1-k,1.2);c.drawImage(st.mist,q[0]-r,q[1]-m.z*q[2]-r,r*2,r*2)}c.globalAlpha=1}
// Down from the wall, in seconds: struck and reeling, over the edge (or clinging to it), the drop, and lying still.
const FALL_TIMES={blown:[0,0,1.15,.7],sink:[.08,.14,.95,.5],dive:[.34,.3,.72,.55],back:[.3,.22,.7,.4],cling:[.32,1.45,.5,.5]};
// Thrown off the wall by a ball or a shell: up in a high arc, turning over, then hard on the ground, one bounce and a slide.
function blownOff(f){
  const air=FALL_TIMES.blown[2],s=f.toss||(f.toss={up:20+Math.random()*24,spin:(Math.random()<.5?-1:1)*(4.5+Math.random()*4)}),l=f.l,k=.86;
  if(l<air){const u=l/air,h=f.up+4*s.up*u*(1-u)-f.up*u*u;return{x:f.x+(f.dead.x-f.x)*k*u,y:f.y+(f.dead.y-f.y)*k*u,lift:Math.max(0,h),frame:5+Math.floor(l*13)%6,v:0,p:0,land:u,spin:s.spin*u,over:f.out||u<.5}}
  const u=clamp((l-air)/(f.max-air),0,1),q=k+(1-k)*(1-(1-u)**2);return{x:f.x+(f.dead.x-f.x)*q,y:f.y+(f.dead.y-f.y)*q,lift:Math.sin(Math.min(1,u*1.9)*Math.PI)*7,p:.7+.3*u,down:true}}
function wallFall(f){
  if(f.mode==='blown')return blownOff(f);
  const [a,b,d]=FALL_TIMES[f.mode],l=f.l,cling=f.mode==='cling',to=(x,y,lift,frame,v,more)=>({x,y,lift,frame,v,p:clamp(l/f.max,0,1),...more}),dx=f.dead.x-f.x,dy=f.dead.y-f.y,
    // where he goes over the edge: just outside the wall, or just inside it
    go=f.mode==='back'?-7:(f.depth||0)+(cling?2.5:4),ex=f.x+f.n[0]*go,ey=f.y+f.n[1]*go,sill=f.mode==='back'||f.mode==='sink'?0:8.5;
  if(l<a){const u=l/a;return cling?to(f.x+(ex-f.x)*u*u,f.y+(ey-f.y)*u*u,f.up+sill*Math.sin(u*Math.PI*.8)-13*u*u*u,Math.min(4,1+Math.floor(u*4)),0,{over:u>.55}):to(f.x+(ex-f.x)*u*.22,f.y+(ey-f.y)*u*.22,f.up+u*1.5,Math.floor(u*2.99),f.mode==='back'?1:0)}
  if(l<a+b){const u=(l-a)/b;return cling?to(ex,ey,f.up-15-Math.abs(Math.sin(u*9))*.9-u*1.5,Math.floor(u*22)%8,2,{over:true,about:true}):to(f.x+(ex-f.x)*(.22+.78*u),f.y+(ey-f.y)*(.22+.78*u),f.up+1.5+sill*Math.sin(u*Math.PI*.6),3+Math.floor(u*1.99),f.mode==='back'?1:0,{over:f.mode!=='back'})}
  if(l<a+b+d){const u=(l-a-b)/d,h=cling?f.up-16.5:f.up+1.5+sill*Math.sin(Math.PI*.6);return to(ex+(f.dead.x-ex)*u,ey+(f.dead.y-ey)*u,h*(1-u*u),cling?8+Math.floor(u*3.99):5+Math.floor(u*6.99),cling?2:f.mode==='back'?1:0,{over:f.mode!=='back',about:cling,land:u})}
  // The ground: he bounces once and lies still.
  const u=clamp((l-a-b-d)/(f.max-a-b-d),0,1);const roll=(1-Math.min(1,u*1.6))**2*(cling?0:4);return{x:f.dead.x-Math.sign(dx)*roll,y:f.dead.y-Math.sign(dy)*roll*.6,lift:Math.sin(Math.min(1,u*2.2)*Math.PI)*(cling?.6:4)+(u>.5&&!cling?Math.sin(Math.min(1,(u-.5)*3)*Math.PI)*.9:0),p:cling?.35+.65*u:.72+.28*u,down:true}}
function fallPose(f){if(f.mode)return wallFall(f);const p=clamp(f.l/f.max,0,1),slide=1-Math.pow(1-p,2);
  if(f.up){if(f.rests)return{x:f.x,y:f.y,lift:f.up,p};
    // He reels at the edge, tips over, and drops faster and faster.
    const e=clamp(p/.3,0,1),t=clamp((p-.3)/.7,0,1),k=e*.22+t*.78;return{x:f.x+(f.dead.x-f.x)*k,y:f.y+(f.dead.y-f.y)*k,lift:f.up*(1-t*t)+Math.sin(Math.PI*Math.min(1,p/.45))*2.2,p:t>0?.42+t*.58:e*.42,spin:t<1?t*(f.out?1:-1)*.9:0}}return{x:f.x+(f.dead.x-f.x)*slide,y:f.y+(f.dead.y-f.y)*slide,lift:f.blast?Math.sin(Math.PI*p)*(f.dead.kind==='horse'?16:26):0,p}}
function drawFall(c,f,px,py,s){
  const pose=fallPose(f),p=pose.p;
  if(f.dead.slump&&p>.42){c.save();if(p<.6)c.translate(0,(.6-p)*-9*s);drawDead(c,f.dead,px,py,s);c.restore();return}
  if(pose.frame!=null){if(pose.land>.15&&typeof M3D!=='undefined'){const g=P(f.dead.x,f.dead.y);c.fillStyle=`rgba(18,15,10,${.3*pose.land})`;c.beginPath();c.ellipse(g[0],g[1],7*g[2]*(1.5-.6*pose.land),2.6*g[2]*(1.5-.6*pose.land),0,0,7);c.fill()}
    if(typeof M3D!=='undefined'&&M3D.drawPlunge(c,f,px,py,s*(f.r.displayScale||1),pose.frame,pose.v,pose.lift,pose.about,pose.spin))return}
  if(typeof M3D!=='undefined'&&M3D.drawFall(c,f,px,py,s*(f.r.displayScale||1),p,pose.lift,pose.spin))return;
  const blend=clamp((p-.65)/.35,0,1),sc=figureScale(f.r,f.m)*s*(f.r.displayScale||1);
  c.save();c.translate(px,py);c.fillStyle='rgba(20,17,13,.2)';c.beginPath();c.ellipse(0,0,(3+p*5)*s,1.4*s,0,0,7);c.fill();c.restore();
  c.save();c.translate(px,py-pose.lift*s);c.rotate(f.turn*(p*p*1.45));c.scale(f.dir>0?-sc:sc,sc);c.translate(0,3*p);c.globalAlpha=1-blend;
  if(!drawPaintedFig(c,f.m,f.r,f.N,f.dir,(f.m.hitT||0)+f.l))drawFig(c,f.m,f.r,f.N,f.dir,0);
  c.fillStyle='#8e2420';c.beginPath();c.ellipse(.25,-1.7,.85,1.15,-.35,0,7);c.fill();c.restore();
  if(blend){c.save();c.globalAlpha=blend;drawDead(c,f.dead,px,py,s);c.restore()}
}
function drawWounds(c,d,px,py,sc){if(!d.blood)return;const n=d.blood>1?4:2;for(let i=0;i<n;i++){const h=Math.sin(d.x*12.9+d.y*7.7+i*3.1)*.5+.5,g=Math.sin(d.x*5.3+i*9.4)*.5;c.fillStyle=i%2?'rgba(150,22,18,.85)':'rgba(104,12,11,.85)';c.beginPath();c.ellipse(px+(h-.5)*4.6*sc,py-(.5+(g+.5)*1.5)*sc,(.45+h*.65)*sc,(.32+h*.3)*sc,g,0,7);c.fill()}}
function drawDead(c,d,px,py,s){
  const sc=(d.kind==='foot'?FOOT_SCALE:HORSE_SCALE)*s*(d.scale||1);const model=typeof M3D!=='undefined'&&M3D.ready(d);c.save();c.translate(px,py);if(!model){c.rotate(d.rot);if(d.flip)c.scale(-1,1)}
  // On the wall there is no pool: the blood runs down the stones.
  if(d.slump&&d.blood){const t=clamp((d.age??6)/6,0,1);c.lineCap='round';for(let i=0;i<4;i++){const h=Math.abs(Math.sin(d.x*3.7+i*2.3));c.strokeStyle=i%2?'rgba(122,16,13,.85)':'rgba(84,10,9,.8)';c.lineWidth=(.5+h*.7)*s;c.beginPath();c.moveTo((i-1.5)*1.9*s,-(d.up+1)*s);c.lineTo((i-1.5)*1.9*s+(h-.5)*s,-(d.up+1)*s+(3+13*h)*t*s);c.stroke()}}
  if(d.blood&&!d.up){const t=clamp((d.age??6)/6,0,1),spread=.3+.7*(1-Math.pow(1-t,2)),st=goreStamps(),w=(d.kind==='foot'?6.6:6.2)*(.8+.35*d.blood)*sc*spread;
    if(st)c.drawImage(st.pool[Math.abs(Math.round(d.x*7+d.y))%5],-w*.92,-w*.46,w*2,w*1.12);else{c.fillStyle='rgba(84,20,16,.6)';c.beginPath();c.ellipse(.7*sc,.1*sc,w,w*.45,0,0,7);c.fill()}}
  if(model){c.restore();M3D.drawDead(c,d,px,py,s*(d.scale||1));if(!d.up)drawWounds(c,d,px,py,sc);return}
  c.fillStyle='rgba(20,17,13,.22)';c.beginPath();c.ellipse(0,0,7*sc,1.3*sc,0,0,7);c.fill();
  if(d.kind==='foot'){const set=UNIT_IMAGES?.['fallen-infantry'],im=Array.isArray(set)?set[d.idx]:set;
    if(im?.complete&&im.naturalWidth){const w=14.5*sc,h=w*im.naturalHeight/im.naturalWidth;c.drawImage(im,-w/2,-h*.8,w,h)}
    else{c.fillStyle=d.col||'#65503b';c.fillRect(-5*sc,-1.5*sc,10*sc,2*sc)}
    if(d.flag){c.strokeStyle='#463624';c.lineWidth=.5*sc;c.beginPath();c.moveTo(-6*sc,1*sc);c.lineTo(7*sc,-1.6*sc);c.stroke();c.fillStyle=d.flag.col;c.beginPath();c.moveTo(3.4*sc,-1.1*sc);c.lineTo(7.4*sc,-2.6*sc);c.lineTo(7.6*sc,.4*sc);c.closePath();c.fill()}}
  else{const im=UNIT_IMAGES?.[d.hus?'fallen-hussar':'fallen-horse'];
    if(im?.complete&&im.naturalWidth){const w=10.5*sc,h=w*im.naturalHeight/im.naturalWidth;c.globalAlpha*=.92;c.drawImage(im,-w/2,-h*.8,w,h)}
    else{const set=UNIT_IMAGES?.[d.hus?'hussar':'cavalry'],old=Array.isArray(set)?set[d.idx]:set;if(old?.complete&&old.naturalWidth){const w=9.5*sc,h=w*old.naturalHeight/old.naturalWidth;c.translate(0,-1.6*sc);c.rotate(-1.42);c.globalAlpha*=.92;c.drawImage(old,-w/2,-h/2,w,h)}else{c.fillStyle='#58402b';c.fillRect(-5*sc,-2*sc,10*sc,3*sc);c.fillStyle=d.col||'#65503b';c.fillRect(-2*sc,-3*sc,4*sc,2*sc)}}}
  if(d.blood){c.fillStyle='rgba(117,24,20,.85)';c.beginPath();c.ellipse(.8*sc,-1.2*sc,1.8*sc,.8*sc,.22,0,7);c.fill()}
  c.restore();
}
function bodyFlat(v,m,N,t,coat){
  const g=v.g;g.save();g.translate(m.x,m.y);g.rotate(Math.random()*Math.PI*2);
  if(m.role==='flag'){g.fillStyle='#5a4128';g.fillRect(-6,-.3,12,.6);g.fillStyle=N.col;g.fillRect(-6,-.3,5,4);g.fillStyle='#f1ead8';g.fillRect(-4.2,-.3,1.4,4)}
  if(isFoot(t)||m.role==='officer'){g.fillStyle=coat;g.fillRect(-1.7,-.9,3.4,1.8);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-1.7,-.9,3.4,1.8);g.fillStyle='#e0d2b6';g.fillRect(1.7,-.6,1,1.2);g.fillStyle='#2a2420';g.fillRect(-3,1.2,4.5,.5)}
  else{g.fillStyle=t==='hus'?'#7a5b3a':'#4a301c';g.fillRect(-3.4,-1.5,6.8,3);g.fillStyle=t==='hus'?'#2f6b3a':coat;g.fillRect(-1,1.5,2.2,1.6)}
  g.restore();
}
let BTF=[1,0,0];
function drawMan(c,m,r,N,dir,T0,px,py,sc){const a=BTF[0];
  if(typeof M3D!=='undefined'){c.setTransform(a,0,0,a,BTF[1],BTF[2]);if(M3D.draw(c,m,r,N,dir,T0,px,py,sc/figureScale(r,m)))return}
  const h=1+Math.sin((m.ox||0)*12.9+(m.rank||0)*7.3)*.035,mounted=isHorse(r.type)||r.type==='gen';
  c.setTransform(a*sc,0,0,a*sc,BTF[1]+px*a,BTF[2]+py*a);
  c.fillStyle='rgba(16,18,10,.3)';c.beginPath();c.ellipse(mounted?2.4:2.1,3.05,mounted?5:isGun(r.type)&&!m.role?5.4:3.3,mounted?1:.72,-.1,0,7);c.fill();
  c.setTransform(dir>0?-a*sc*h:a*sc*h,0,0,a*sc*h,BTF[1]+px*a,BTF[2]+py*a);
  if(!drawPaintedFig(c,m,r,N,dir,T0)){drawFig(c,m,r,N,dir,T0);drawFigDetails(c,m,r,N,dir,T0);drawUniformDetails(c,m,r,N,-5,8,5.8)}}
function drawBattleFlag(c,N,horse,T0,seed,moving=0){
  const w=horse?5:7.2,h=horse?2.8:4.4,top=horse?-9.7:-12.7,wave=Math.sin(T0*(4+moving*4)+seed*.12)*(.65+moving*1.25);
  c.strokeStyle='#4c3625';c.lineWidth=.42;c.beginPath();c.moveTo(1.9,2);c.lineTo(1.9,top-.7);c.stroke();
  c.fillStyle='#d6bb72';c.beginPath();c.arc(1.9,top-.7,.38,0,7);c.fill();
  c.save();c.translate(2,top);if(typeof FLAG_TEAR!=='undefined'&&FLAG_TEAR)tearClip(c,w,h,FLAG_TEAR,seed);
  const edge=y=>Math.sin(y*1.7+T0*(5+moving*4)+seed*.12)*(.4+moving*.65)+wave*y/h;
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(w*.45,-.35,w,edge(0));
  if(horse){c.lineTo(w-1.1,h*.35+edge(h*.35));c.lineTo(w-.65,h*.5+edge(h*.5));c.lineTo(w-1.1,h*.65+edge(h*.65))}
  else{c.lineTo(w-.45+wave*.65,h*.53+edge(h*.53));c.lineTo(w,h+edge(h))}
  c.quadraticCurveTo(w*.52,h-.25,0,h);c.closePath();
  c.fillStyle=N.name==='Prussia'||N.name==='Austria'||N.name==='France'?'#eee9d9':N.name==='Russia'?'#315b38':N.name==='Sweden'?'#26599a':N.name==='Britain'?'#263c76':N.name==='Spain'?'#f1ede0':N.name==='Poland'?'#14857d':'#b39261';c.fill();c.clip();
  if(N.name==='Britain'){
    c.strokeStyle='#eee8d7';c.lineWidth=1.45;c.beginPath();c.moveTo(0,0);c.lineTo(w,h);c.moveTo(w,0);c.lineTo(0,h);c.stroke();
    c.fillStyle='#efe9d9';c.fillRect(w*.39,0,w*.22,h);c.fillRect(0,h*.35,w,h*.3);
    c.fillStyle='#ab3934';c.fillRect(w*.44,0,w*.12,h);c.fillRect(0,h*.42,w,h*.16);
  }else if(N.name==='Spain'){c.strokeStyle='#b52f2b';c.lineWidth=.8;c.beginPath();c.moveTo(0,0);c.lineTo(w,h);c.moveTo(w,0);c.lineTo(0,h);c.stroke();
  }else if(N.name==='Poland'){c.fillStyle='#f3efe4';c.beginPath();c.ellipse(w*.5,h*.5,w*.2,h*.3,0,0,7);c.fill();
  }else if(N.name==='Sweden'){
    c.fillStyle='#e0ba4a';c.fillRect(w*.38,0,w*.2,h);c.fillRect(0,h*.41,w,h*.2);
  }else if(N.name==='France'){
    c.fillStyle='#96a9c1';c.fillRect(w*.43,0,w*.12,h);c.fillRect(0,h*.43,w,h*.14);
    c.fillStyle='#be9e4f';for(const x of[w*.16,w*.75])for(const y of[h*.18,h*.75]){c.beginPath();c.arc(x,y,.2,0,7);c.fill();c.fillRect(x-.06,y-.38,.12,.35)}
  }else if(N.name==='Prussia'||N.name==='Austria'||N.name==='Russia'){
    if(N.name==='Austria'){c.fillStyle='#d7b950';c.fillRect(0,0,w,.3);c.fillRect(0,h-.3,w,.3)}
    c.fillStyle='#25221d';const x=w*.53,y=h*.5;
    c.beginPath();c.moveTo(x,y-.45);c.lineTo(x-1.1,y-.95);c.lineTo(x-1.8,y-.45);c.lineTo(x-.9,y-.1);c.lineTo(x-.45,y+.75);c.lineTo(x,y+.4);c.lineTo(x+.45,y+.75);c.lineTo(x+.9,y-.1);c.lineTo(x+1.8,y-.45);c.lineTo(x+1.1,y-.95);c.closePath();c.fill();
    c.beginPath();c.arc(x,y-.55,.43,0,7);c.fill();
    if(N.name!=='Prussia'){c.beginPath();c.arc(x-.42,y-.9,.25,0,7);c.arc(x+.42,y-.9,.25,0,7);c.fill()}
    c.fillStyle='#c4a34b';c.fillRect(x-.48,y-.98,.96,.18);
  }else{c.fillStyle='#453322';c.beginPath();c.arc(w*.5,h*.5,.7,0,7);c.fill()}
  const fold=c.createLinearGradient(0,0,w,0);fold.addColorStop(0,'rgba(255,255,255,.16)');fold.addColorStop(.28,'rgba(35,30,25,.22)');fold.addColorStop(.55,'rgba(255,255,255,.2)');fold.addColorStop(.78,'rgba(40,32,25,.18)');fold.addColorStop(1,'rgba(255,255,255,.14)');c.fillStyle=fold;c.fillRect(0,0,w,h);
  c.strokeStyle='rgba(40,33,26,.19)';c.lineWidth=.13;for(const x of[w*.28,w*.72]){c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x-.38,h*.5,x+.16,h);c.stroke()}
  c.restore();c.strokeStyle='rgba(45,36,25,.65)';c.lineWidth=.18;c.beginPath();c.moveTo(2,top);c.lineTo(2+w,top+edge(0));c.stroke();
}
// Presentation state uses simulation time, so blends stop exactly when battle is paused.
/*__MODELS__*/
function figurePose(m,kind,time){
  let p=m.paintPose;if(!p||time<p.changed){p=m.paintPose={kind,from:null,changed:time,duration:.24}}
  if(p.kind!==kind){p.from=p.kind;p.kind=kind;p.changed=time;p.duration=/walk|gallop/.test(kind)&&/walk|gallop/.test(p.from)?.085:/howitzer/.test(kind)?.45:.24}
  const linear=clamp((time-p.changed)/p.duration,0,1),mix=linear*linear*(3-2*linear);if(linear===1)p.from=null;
  return{from:p.from,mix:p.from?mix:1};
}
function figureMotion(m,r,time){const walk=m.walk??(r.moving?1:0),targets={walk,charge:walk>.1&&!r.broken&&!r.routing&&(r.bayonet||r.mode==='charge')?1:0,work:!r.moving&&m.shotT!=null&&time-m.shotT>.4&&(isGun(r.type)?(m.cd||0):r.reload)>0?1:0,drum:r.roll?1:r.forming||r.moving?.5:0};
  let v=m.paintMotion;if(!v||time<v.time)v=m.paintMotion={...targets,time,drumPhase:time*12};
  const dt=clamp(time-v.time,0,.25),blend=1-Math.exp(-dt*10);for(const key of Object.keys(targets))v[key]+=(targets[key]-v[key])*blend;
  v.drumPhase+=dt*(12+v.drum*10);v.time=time;return v;
}
function uniformStyle(N){
  const styles=uniformStyle.styles||(uniformStyle.styles={
    Prussia:{lapel:'#b93b35',vest:'#eee2c5',belt:'#fff2d3',trim:'#e7dac0',plume:'#eee8d5',cross:false,label:'Dark navy · red cuffs · ivory waistcoat'},
    Britain:{lapel:'#203e79',vest:'#e9d6b7',belt:'#fff4dc',trim:'#e9d7b1',plume:'#c93630',cross:true,label:'Scarlet · navy lapels · white crossbelts'},
    France:{lapel:'#b02c38',vest:'#ecf0eb',belt:'#f5eee0',trim:'#f0f0e7',plume:'#f4eee1',cross:false,label:'Sky blue · crimson lapels · silver hat trim'},
    Austria:{lapel:'#b92c32',vest:'#cdb991',belt:'#3a2b24',trim:'#d7af54',plume:'#181b1b',cross:true,label:'Ivory · red lapels · dark crossbelts'},
    Russia:{lapel:'#dc4434',vest:'#b9342b',belt:'#e8d3aa',trim:'#d7ae4d',plume:'#d74930',cross:true,label:'Forest green · red waistcoat · gold trim'},
    Sweden:{lapel:'#f4cf44',vest:'#e8bd36',belt:'#efdcac',trim:'#f6d75b',plume:'#f5d044',cross:false,label:'Royal blue · yellow waistcoat and cuffs'},
    Spain:{lapel:'#7b4a9c',vest:'#b8323a',belt:'#f3ead2',trim:'#e6c65c',plume:'#c93630',cross:false,label:'White · violet lapels · red waistcoat'},
    Poland:{lapel:'#f1ebdc',vest:'#f1ebdc',belt:'#fff4dc',trim:'#f1ebdc',plume:'#f1ebdc',cross:true,label:'Turquoise · white lapels and waistcoat'},
    'Free City':{lapel:'#e9d9b9',vest:'#947351',belt:'#d7c9ab',trim:'#bba889',plume:'#f0e6ce',cross:false,label:'Brown · cream cuffs · buff belts'}
  });return styles[N.name]||styles.Prussia;
}
function drawUniformDetails(c,m,r,N,y,h,w){
  if(isGun(r.type)&&!m.role)return;
  const u=uniformStyle(N),horse=isHorse(r.type)||r.type==='gen',mil=r.type==='mil';
  c.save();c.translate(0,y);c.scale(w,h);
  // Small tailored surfaces preserve the painted shading and animated body silhouette.
  const top=horse?.18:.27,bottom=horse?.35:.47,half=horse?.10:.16;
  c.fillStyle=mil?N.col:u.vest;c.globalAlpha*=.86;c.beginPath();c.moveTo(-half*.6,top);c.lineTo(half*.6,top);c.lineTo(half,bottom);c.lineTo(-half,bottom);c.closePath();c.fill();
  c.fillStyle=u.lapel;for(const side of [-1,1]){c.beginPath();c.moveTo(side*half,top);c.lineTo(side*half*.35,top+.05);c.lineTo(side*half*.55,bottom);c.lineTo(side*half*1.25,bottom-.025);c.closePath();c.fill()}
  c.strokeStyle=u.belt;c.lineWidth=horse?.025:.035;c.beginPath();c.moveTo(-half*1.3,top+.005);c.lineTo(half,bottom);if(u.cross){c.moveTo(half*1.3,top+.005);c.lineTo(-half,bottom)}c.stroke();
  if(!horse){c.fillStyle=u.lapel;c.fillRect(-.32,.43,.12,.035);c.fillRect(.22,.51,.12,.035)}
  c.strokeStyle=u.trim;c.lineWidth=.014;c.beginPath();c.moveTo(-half*1.7,horse?.095:.15);c.quadraticCurveTo(0,horse?.06:.11,half*1.7,horse?.095:.15);c.stroke();
  c.fillStyle=u.plume;c.beginPath();c.ellipse(half*.75,horse?.07:.105,.027,N.name==='Sweden'?.065:.025,-.25,0,7);c.fill();
  if(m.role==='sergeant'||m.role==='officer'||m.role==='general'){
    c.strokeStyle=m.role==='sergeant'?'#f1cf70':'#ffdd87';c.lineWidth=m.role==='general'?.055:.035;c.beginPath();c.moveTo(-half,top+.03);c.lineTo(half,bottom-.01);c.stroke();
  }
  if(m.role==='sergeant'){c.strokeStyle='#e4d6b0';c.lineWidth=.018;c.beginPath();c.moveTo(.40,.78);c.lineTo(.40,.06);c.stroke();c.fillStyle='#d4d5c8';c.beginPath();c.moveTo(.40,.01);c.lineTo(.35,.075);c.lineTo(.45,.075);c.closePath();c.fill()}
  c.restore();
}
function drawPolearm(c,y,h,w){
  c.strokeStyle='#5a4128';c.lineWidth=.34;c.beginPath();c.moveTo(w*.42,y+h);c.lineTo(w*.42,y-h*.12);c.stroke();
  c.fillStyle='#dfe0d6';c.beginPath();c.moveTo(w*.42,y-h*.24);c.lineTo(w*.36,y-h*.1);c.lineTo(w*.48,y-h*.1);c.closePath();c.fill();
}
function drawPaintedFig(c,m,r,N,dir,T0){
  if(!UNIT_IMAGES)return false;
  const t=r.type,gait=m.gait??(T0*7+m.ox),walking=(m.walk??(r.moving?1:0))>.12,phase=Math.sin(gait),fleeing=r.broken||r.routing,charging=walking&&!fleeing&&(r.bayonet||r.mode==='charge');
  const since=m.shotT!=null&&T0>=m.shotT?T0-m.shotT:99,reloadLen=isGun(t)?(t==='how'?BT.howReload:BT.artReload)*1.25:isHorse(t)?3.2:BT.infReload*1.35;
  let kind=m.role==='drum'&&isFoot(t)?'drummer':m.role==='general'?'general':m.role==='aide'?'aide':m.role==='officer'?(isHorse(t)?'aide':'officer'):m.role==='flag'&&t==='inf'?'infantry':t==='mil'?'militia':t==='hus'?'hussar':isFoot(t)||isGun(t)&&m.role?'infantry':isHorse(t)||t==='gen'?'cavalry':t==='how'&&r.hs!=='ready'?'howitzer-limbered':t==='how'?'howitzer-deployed':'artillery';
  if(t==='inf'&&!m.role){if(fleeing)kind='infantry-flee';else if(r.bayonet||r.melee)kind='infantry-charge';else if(since<.32)kind='infantry-fire';else if(since<reloadLen&&r.reload>0)kind='infantry-reload';else if(r.bayonetsFixed&&!walking)kind='infantry-charge'}
  if(t==='mil'&&!m.role){if(fleeing)kind='militia-flee';else if(r.bayonet||r.melee)kind='militia-charge';else if(since<.32)kind='militia-fire';else if(since<reloadLen&&r.reload>0)kind='militia-reload';else if(r.bayonetsFixed&&!walking)kind='militia-charge'}
  if(isHorse(t)&&!m.role&&r.melee)kind=t==='hus'?'hussar-melee':'cavalry-melee';
  if(walking){const frame=((Math.floor(gait/1.57)%4)+4)%4+1;
    if(kind==='infantry'||kind==='militia')kind+='-walk'+frame;
    else if(kind==='cavalry'||kind==='hussar'){const frame=[0,1,2,1][((Math.floor(gait/1.57)%4)+4)%4];if(frame)kind+='-gallop'+(frame===2?'2':'')}}
  const nation=artIdx(N);
  const index=N===CITYNAT?6:nation;
  const images=UNIT_IMAGES[kind],image=Array.isArray(images)?images[index]:images;
  if(!image||!image.complete||!image.naturalWidth)return false;
  const travellingGun=isGun(t)&&!m.role&&walking;
  const pose=figurePose(m,kind,T0),motion=figureMotion(m,r,T0);
  c.save();const hitAge=m.hitT==null?99:T0-m.hitT,hit=hitAge>=0&&hitAge<.32?Math.sin(Math.PI*hitAge/.32):0;
  if(hit){c.translate((m.hitDX||0)*hit*1.8,(m.hitDY||0)*hit*.9);c.rotate(((m.hitDX||0)<0?-1:1)*hit*.22)}
  if(motion.charge>.001){c.translate(Math.sin(gait)*.3*motion.charge,-Math.abs(Math.sin(gait))*.8*motion.charge);c.rotate((dir*.15+Math.sin(gait)*.055)*motion.charge)}
  if(isGun(t)&&!m.role){c.translate(0,-Math.abs(Math.sin(gait*1.8))*.16*motion.walk);c.rotate(Math.sin(gait)*.018*motion.walk)}
  const bob=Math.abs(Math.sin(gait))*(isHorse(t)||t==='gen'?.35:.2)*motion.walk+Math.sin(T0*2+m.ox)*.045*(1-motion.walk);
  const baseKind=kind.startsWith('infantry-')?'infantry':kind.startsWith('militia-')?'militia':kind.startsWith('cavalry-')?'cavalry':kind.startsWith('hussar-')?'hussar':kind,baseSet=UNIT_IMAGES[baseKind],baseImage=Array.isArray(baseSet)?baseSet[index]:baseSet;
  const baseWidth=baseKind==='infantry'||baseKind==='militia'||baseKind==='drummer'||baseKind==='officer'?5.8:baseKind==='colour-bearer'?7.5:baseKind==='general'?11.5:baseKind==='aide'?10:baseKind==='cavalry'||baseKind==='hussar'?(t==='gen'?10.5:9.5):baseKind==='howitzer-limbered'?13:baseKind==='howitzer-deployed'?10.5:10.3;
  const height=baseWidth*(baseImage?.naturalHeight||image.naturalHeight)/(baseImage?.naturalWidth||image.naturalWidth),width=height*image.naturalWidth/image.naturalHeight;
  const recoil=since<.3?(.3-since)*(isGun(t)&&!m.role?9:2.2):0,crouch=isFoot(t)&&since>.3&&since<reloadLen?.035:0;
  const figY=3.5-height*(1-crouch)-bob+recoil*(dir>0?-1:1)*.4,figH=height*(1-crouch);
  const drawBody=(im,alpha)=>{if(!im?.complete||!im.naturalWidth||alpha<=0)return;const w=figH*im.naturalWidth/im.naturalHeight;c.save();c.globalAlpha*=alpha;
    const articulated=(isFoot(t)&&(m.role||charging||/-(flee|reload|fire)$/.test(kind))||t==='gen'||isHorse(t)&&(m.role||charging))&&motion.walk>.01;
    if(articulated){const cut=.72,legH=figH*(1-cut),legs=isHorse(t)||t==='gen'?4:2,stride=Math.sin(gait)*(charging?2.2:.65)*motion.walk;
      c.drawImage(im,0,0,im.naturalWidth,im.naturalHeight*cut,-w/2,figY,w,figH*cut);
      for(let leg=0;leg<legs;leg++){const sign=leg%2?1:-1,hip=-w/2+(leg+.5)*w/legs,hipY=figY+figH*cut;c.save();c.translate(hip+sign*stride*.3,hipY-Math.max(0,sign*stride)*.4);c.rotate(sign*stride*(charging?.24:.08));c.translate(-hip,-hipY);
        c.drawImage(im,leg*im.naturalWidth/legs,im.naturalHeight*cut,im.naturalWidth/legs,im.naturalHeight*(1-cut),-w/2+leg*w/legs,figY+figH*cut,w/legs,legH);c.restore()}
    }else c.drawImage(im,-w/2,figY,w,figH);c.restore();
  };
  const previousSet=pose.from&&UNIT_IMAGES[pose.from],previousImage=Array.isArray(previousSet)?previousSet[index]:previousSet,blending=previousImage?.complete&&previousImage.naturalWidth;
  if(blending)drawBody(previousImage,1-pose.mix);drawBody(image,blending?pose.mix:1);
  if(m.role==='sergeant')drawPolearm(c,figY,figH,baseWidth);
  if(isHorse(t)&&!m.role&&!fleeing&&!r.melee&&since>=0&&since<reloadLen){
    // Carbines and pistols use the same shot clock as the volley and recoil.
    const firing=since<.32,loading=!firing&&r.reload>0,reach=firing?1:Math.sin(T0*7+m.ox)*.25;
    if(firing||loading){c.save();c.translate(1,-5.1);c.rotate(firing?(dir>0?1.25:-1.25):-.3+reach);
      c.strokeStyle='#d9b18e';c.lineWidth=.65;c.beginPath();c.moveTo(-.5,1);c.lineTo(.3,-.2-reach*.3);c.stroke();
      c.strokeStyle='#654c31';c.lineWidth=.48;c.beginPath();c.moveTo(0,.8);c.lineTo(0,t==='hus'?-1.4:-3.4);c.stroke();
      c.strokeStyle='#ddd3ba';c.lineWidth=.2;c.beginPath();c.moveTo(.12,0);c.lineTo(.12,t==='hus'?-1.8:-3.8);c.stroke();
      if(firing){c.fillStyle=`rgba(255,225,145,${1-since/.32})`;c.beginPath();c.arc(.12,t==='hus'?-1.9:-3.9,.7,0,7);c.fill()}c.restore();
    }
  }
  if(isFoot(t)&&!m.role&&(r.bayonetsFixed||r.fixUntil>T0)){
    const fixing=r.fixUntil>T0,progress=fixing?clamp((T0-r.fixStarted)/3,0,1):1;
    c.save();c.translate(1.45,-3.2);c.rotate(fixing?-.12+Math.sin(T0*8+m.rank)*.035:dir>0?2.5:-.25);
    c.strokeStyle='#654c31';c.lineWidth=.34;c.beginPath();c.moveTo(0,2);c.lineTo(0,-3.3);c.stroke();
    c.strokeStyle='#eee8d6';c.lineWidth=.2;c.beginPath();c.moveTo(0,-3.3);c.lineTo(.18,-3.3-1.8*progress);c.stroke();
    if(fixing){c.fillStyle='#d9b18e';c.beginPath();c.arc(.1,-1.2-progress*1.8+Math.sin(T0*8)*.18,.34,0,7);c.fill()}c.restore();
  }
  if(hit&&!isGun(t)){c.fillStyle=`rgba(193,71,47,${hit*.7})`;c.beginPath();c.ellipse(.2,-2.1,1.05,1.5,-.3,0,7);c.fill()}
  if(isGun(t)&&!m.role){
    // Rotate each wheel's inner texture inside its fixed rim, preserving the painted art.
    const wheels=kind==='howitzer-limbered'?[[.748,.69,.052,.18],[.924,.64,.058,.19]]:t==='how'?[[.18,.36,.145,.25],[.532,.605,.195,.315]]:[[.135,.697,.096,.215],[.499,.541,.087,.165]];
    for(const [wx,wy,rx,ry]of wheels){c.save();c.translate((wx-.5)*width,figY+wy*figH);c.scale(rx*width,ry*figH);c.beginPath();c.arc(0,0,.88,0,Math.PI*2);c.clip();c.rotate(gait*.55);c.drawImage(image,(wx-rx)*image.naturalWidth,(wy-ry)*image.naturalHeight,rx*2*image.naturalWidth,ry*2*image.naturalHeight,-1,-1,2,2);c.restore()}
  }
  if(isGun(t)&&!m.role){const set=UNIT_IMAGES['gun-crew'],crew=Array.isArray(set)?set[index]:set;if(crew?.complete&&crew.naturalWidth){for(let i=0;i<3;i++){if(m.crew&&!m.crew[i].alive)continue;
    const ph=since/reloadLen,work=Math.max(0,Math.sin((ph*2-i*.45)*Math.PI))*motion.work;
    const x=[-5.1,5.2,.4][i]+(i===0?work*1.15:i===1?-work*.8:0),y=[2.6,3.1,-1][i]+work*.3,h=7.4,w=h*crew.naturalWidth/crew.naturalHeight;
    c.save();c.translate(x,y);c.rotate(Math.sin(gait+i)*.06*motion.walk+(i===0?.2:-.15)*work*(1-motion.walk));
    if(motion.walk>.01){const split=.65,stride=Math.sin(gait+i*1.7)*.55*motion.walk;c.drawImage(crew,0,0,crew.naturalWidth,crew.naturalHeight*split,-w*.5,-h,w,h*split);
      for(let leg=0;leg<2;leg++){const step=(leg?1:-1)*stride;c.drawImage(crew,leg*crew.naturalWidth/2,crew.naturalHeight*split,crew.naturalWidth/2,crew.naturalHeight*(1-split),-w*.5+leg*w*.5+step*.25,-h*(1-split)-Math.max(0,step)*.35,w*.5,h*(1-split))}}
    else c.drawImage(crew,-w*.5,-h,w,h);c.restore()}}}
  if(isFoot(t)&&!m.role&&!/^(infantry|militia)-(fire|reload|charge|flee)$/.test(kind)){
    if(since<.3){c.fillStyle='#4a3626';c.save();c.translate(1.1,-4.1);c.rotate(dir>0?2.9:-.25);c.fillRect(-.22,-5.8,.44,5.8);c.restore();
      c.fillStyle=`rgba(255,226,140,${1-since/.3})`;c.beginPath();c.arc(dir>0?1.6:1.4,dir>0?.6:-9.2,.9*(1.2-since*2),0,7);c.fill()}
    else if(since<reloadLen){const ph=(since-.3)/(reloadLen-.3),ram=ph>.35&&ph<.8?Math.abs(Math.sin(T0*9+m.ox))*1.6:0;
      c.strokeStyle='#4a3626';c.lineWidth=.42;c.beginPath();c.moveTo(1.4,-1.2);c.lineTo(1.75,-7.6);c.stroke();
      if(ram){c.strokeStyle='#cfc6b4';c.lineWidth=.2;c.beginPath();c.moveTo(1.75,-7.6-ram);c.lineTo(1.65,-5.4-ram);c.stroke()}
      if(ph<.3){c.fillStyle='#e9e1cf';c.fillRect(.2,-5.2,.5,.3)}}}
  if(isGun(t)&&!m.role&&!travellingGun&&since<reloadLen&&since>.4){const sw=Math.sin(T0*5+m.ox)*1.4;c.strokeStyle='#6d5134';c.lineWidth=.42;c.beginPath();c.moveTo(-1.2+sw*.4,-2.8);c.lineTo(.3+sw,dir>0?2.5:-5.6);c.stroke();
    c.fillStyle='#3b3328';c.beginPath();c.arc(.3+sw,dir>0?2.5:-5.6,.5,0,7);c.fill()}
  if(m.role==='flag'){
    drawBattleFlag(c,N,isHorse(t),T0,m.ox||0,motion.walk);
  }else if(m.role==='drum'){
    const beat=Math.sin(motion.drumPhase+m.ox)*(.8+motion.drum*.4),x=1.45;c.fillStyle='#4c3022';c.beginPath();c.moveTo(x-.78,-.95);c.quadraticCurveTo(x,-.72,x+.78,-.95);c.lineTo(x+.78,.55);c.quadraticCurveTo(x,.94,x-.78,.55);c.closePath();c.fill();
    c.fillStyle='#8b5633';c.beginPath();c.moveTo(x-.65,-.75);c.quadraticCurveTo(x,-.58,x+.65,-.75);c.lineTo(x+.65,.48);c.quadraticCurveTo(x,.71,x-.65,.48);c.closePath();c.fill();
    c.fillStyle=N.col;c.fillRect(x-.64,-.38,1.28,.3);c.strokeStyle='#d9c29b';c.lineWidth=.12;c.beginPath();for(let xx=x-.55;xx<x+.66;xx+=.4){c.moveTo(xx,-.67);c.lineTo(xx+.2,.5)}c.stroke();
    c.fillStyle='#e9ddc6';for(const yy of[-.88,.58]){c.beginPath();c.ellipse(x,yy,.79,.23,0,0,7);c.fill()}
    c.strokeStyle='#c6a878';c.lineWidth=.18;c.beginPath();c.moveTo(.95,-2.35+beat);c.lineTo(x,-.88);c.moveTo(1.95,-2.35-beat);c.lineTo(x+.16,-.88);c.stroke();
  }else if((m.role==='officer'||m.role==='general')&&!['officer','general','aide'].includes(kind)){
    c.strokeStyle='#e1b85c';c.lineWidth=.32;c.beginPath();c.moveTo(-1.2,-4);c.lineTo(1.15,-1.2);c.stroke();
  }
  if(t==='gen'&&Math.sin(T0*1.5)>.45){c.strokeStyle='#d8b66c';c.lineWidth=.34;c.beginPath();c.moveTo(.5,-5);c.lineTo(3.6,-7);c.stroke()}
  if(t==='mil'){c.strokeStyle=N.col;c.lineWidth=.48;c.beginPath();c.moveTo(-1.3,-4.3);c.lineTo(1.15,-1.55);c.stroke()}
  c.restore();return true;
}
function drawFigDetails(c,m,r,N,dir,T0){
  const t=r.type,role=m.role,move=r.moving?Math.sin(T0*7+m.ox):0;
  if(isFoot(t)){
    const Y=-Math.abs(move)*.3,coat=t==='mil'?'#6d5238':N.coat;
    c.fillStyle='rgba(12,10,8,.25)';c.beginPath();c.moveTo(-1.2,Y+.8);c.lineTo(-1.55,Y+2.1);c.lineTo(-.25,Y+1.65);c.lineTo(0,Y+.85);c.fill();c.beginPath();c.moveTo(1.2,Y+.8);c.lineTo(1.55,Y+2.1);c.lineTo(.25,Y+1.65);c.lineTo(0,Y+.85);c.fill();
    c.strokeStyle='rgba(15,13,11,.5)';c.lineWidth=.15;c.beginPath();c.moveTo(-1.3,Y-1.8);c.lineTo(-1.3,Y+.95);c.moveTo(1.3,Y-1.8);c.lineTo(1.3,Y+.95);c.stroke();
    c.fillStyle='rgba(255,244,216,.24)';c.fillRect(-1.13,Y-1.85,.22,2.55);
    c.fillStyle=coat;c.beginPath();c.moveTo(-1.2,Y-1.8);c.lineTo(-2,Y-.95);c.lineTo(-1.7,Y+.2);c.lineTo(-1.18,Y+.15);c.closePath();c.fill();
    c.fillStyle='#d4ae89';c.beginPath();c.ellipse(0,Y-2.48,.65,.63,0,0,7);c.fill();
    c.fillStyle='#312a22';c.fillRect(-.8,Y-2.68,.19,.14);c.fillRect(.6,Y-2.68,.19,.14);
    if(t==='mil'){
      c.fillStyle='#403323';c.beginPath();c.ellipse(0,Y-3.15,1.65,.37,0,0,7);c.fill();c.fillStyle='#5b4730';c.beginPath();c.ellipse(0,Y-3.55,.84,.55,0,0,Math.PI*2);c.fill();
    }else{
      c.fillStyle='#171715';c.beginPath();c.moveTo(-1.8,Y-3.15);c.lineTo(-.95,Y-3.83);c.lineTo(0,Y-3.34);c.lineTo(.95,Y-3.83);c.lineTo(1.8,Y-3.15);c.closePath();c.fill();
      c.strokeStyle='#c4aa6c';c.lineWidth=.13;c.beginPath();c.moveTo(-1.55,Y-3.15);c.lineTo(0,Y-3.34);c.lineTo(1.55,Y-3.15);c.stroke();
      c.fillStyle='#e8e4d6';c.fillRect(-.58,Y-2.05,1.16,.34);
    }
    if(role==='flag'){c.fillStyle='rgba(245,232,204,.85)';c.beginPath();c.arc(4.9,Y-8.5,.55,0,7);c.fill();return}
    if(role==='drum'){c.strokeStyle='#ead8b4';c.lineWidth=.18;c.beginPath();c.arc(1.7,Y+.35,1.42,0,7);c.stroke();return}
    if(role==='officer'){c.strokeStyle='#d9b46a';c.lineWidth=.25;c.beginPath();c.moveTo(1.25,Y-1.2);c.lineTo(2.1,Y+1.4);c.stroke();return}
    c.strokeStyle='#3b2c20';c.lineWidth=.48;c.lineCap='round';c.beginPath();c.moveTo(1.46,Y+.2);c.lineTo(1.63,Y-4.7);c.stroke();c.strokeStyle='#a4a29a';c.lineWidth=.2;c.beginPath();c.moveTo(1.63,Y-4.7);c.lineTo(1.66,Y-5.65);c.stroke();c.lineCap='butt';
  }else if(isHorse(t)||t==='gen'){
    const Y=-Math.abs(move)*.4,h=t==='gen'?1.08:1;
    c.fillStyle=t==='hus'?'#94734e':t==='gen'?'#d0c5ae':'#69472d';
    c.beginPath();c.ellipse(0,Y-.12,1.5*h,3.25*h,0,0,7);c.fill();
    c.beginPath();c.moveTo(-.62,Y-dir*2.4);c.quadraticCurveTo(-1.15,Y-dir*4.6,-.43,Y-dir*4.9);c.lineTo(.78,Y-dir*4.7);c.quadraticCurveTo(1.4,Y-dir*3.7,.7,Y-dir*2.4);c.fill();
    c.fillStyle='#3b2c22';c.beginPath();c.ellipse(0,Y-dir*4.65,.9,.72,0,0,7);c.fill();
    c.strokeStyle='#292018';c.lineWidth=.34;c.beginPath();c.moveTo(-1.25,Y+dir*2);c.quadraticCurveTo(-2.4,Y+dir*4.3,-1.65,Y+dir*5.1);c.stroke();
    c.strokeStyle='#d7b77c';c.lineWidth=.17;c.beginPath();c.moveTo(-.8,Y-dir*3.7);c.lineTo(.8,Y-dir*2.1);c.stroke();
    c.fillStyle=t==='hus'?'#2e6241':N.coat;c.beginPath();c.ellipse(0,Y-1.05,1.15,1.18,0,0,7);c.fill();
    c.fillStyle='#d9b18e';c.beginPath();c.arc(0,Y-2.75,.62,0,7);c.fill();
    c.fillStyle='#1b1916';c.beginPath();c.moveTo(-1.3,Y-3.1);c.lineTo(-.65,Y-3.8);c.lineTo(0,Y-3.35);c.lineTo(.7,Y-3.8);c.lineTo(1.35,Y-3.1);c.fill();
    if(role==='officer'||role==='general'){c.strokeStyle='#c9aa69';c.lineWidth=.24;c.beginPath();c.moveTo(-1.05,Y-.5);c.lineTo(1.05,Y+1);c.stroke()}
  }else if(isGun(t)&&!role){
    c.strokeStyle='#251f19';c.lineWidth=.43;
    for(const wx of[-2.4,2.4]){c.beginPath();c.arc(wx,.5,1.12,0,7);c.stroke();for(let i=0;i<6;i++){const a=i*Math.PI/3;c.beginPath();c.moveTo(wx,.5);c.lineTo(wx+Math.cos(a)*.92,.5+Math.sin(a)*.92);c.stroke()}}
    c.fillStyle='#9b875d';c.fillRect(-.9,dir>0?-1.6:-3.4,1.8,4.5);
    c.fillStyle='#baa87c';c.beginPath();c.ellipse(0,dir>0?2.9:-3.5,1,.48,0,0,7);c.fill();
  }
}
function drawFig(c,m,r,N,dir,T0){
  const x=0,y=0,t=r.type,role=m.role,coat=t==='mil'?'#6d5238':N.coat;
  if(t==='gen'){
    const gal=r.moving?Math.sin(T0*6+m.ox):0,big=role==='general',k=big?1.35:1,hy=y-Math.abs(gal)*.4;
    c.save();c.scale(k,k);
    c.fillStyle='#2a1c12';for(const[lx,ly,ph]of[[-1.3,-2.6,1],[.7,-2.6,-1],[-1.3,1.6,-1],[.7,1.6,1]])c.fillRect(x+lx,y+ly+gal*.4*ph,.6,1.7);
    c.fillStyle=big?'#dcd6ca':'#6b4a30';c.fillRect(x-1.5,hy-3.2,3,6.4);c.fillStyle=big?'#cfc8ba':'#583c26';c.fillRect(x-.85,dir>0?hy+2.8:hy-4.8,1.7,2);
    c.fillStyle=N.col;c.fillRect(x-1.7,hy-1,3.4,1.8);c.fillStyle='#e7c35a';c.fillRect(x-1.7,hy+.65,3.4,.25);c.fillRect(x-1.7,hy-1,3.4,.2);
    c.fillStyle='#efe8d6';c.fillRect(x-1.3,hy-1.6,.6,1.4);c.fillRect(x+.7,hy-1.6,.6,1.4);
    c.fillStyle=N.coat;c.fillRect(x-1.3,hy-4.2,2.6,3);c.fillStyle='#e7c35a';c.fillRect(x-1.3,hy-4.2,.35,3);c.fillRect(x+.95,hy-4.2,.35,3);c.fillRect(x-1.3,hy-1.5,2.6,.3);
    if(big){c.fillStyle='#e7c35a';c.fillRect(x-1.6,hy-4.3,.5,.5);c.fillRect(x+1.1,hy-4.3,.5,.5);c.strokeStyle='#3a6fc4';c.lineWidth=.4;c.beginPath();c.moveTo(x-1.2,hy-4);c.lineTo(x+1.2,hy-1.8);c.stroke()}
    c.fillStyle='#e6c3a0';c.fillRect(x-.6,hy-5.3,1.2,1.1);
    c.fillStyle='#15120f';c.fillRect(x-1.6,hy-5.8,3.2,.75);c.fillRect(x-.8,hy-6.3,1.6,.55);c.fillStyle='#e7c35a';c.fillRect(x-1.6,hy-5.1,3.2,.18);
    if(big){c.fillStyle='#fff';c.beginPath();c.ellipse(x-.2,hy-6.7,.9,.55,-.4,0,7);c.fill();c.fillStyle='#e7c35a';c.fillRect(x+1.3,hy-3.6,.35,2.2);
      const lv=BV&&BV.B.gen[r.side]?BV.B.gen[r.side].lvl:0;for(let q=0;q<Math.max(1,lv);q++){c.fillStyle='#f3d58a';c.beginPath();const sx=x-(Math.max(1,lv)-1)*.7+q*1.4,sy=hy-8.2;for(let i=0;i<10;i++){const rr=i%2?.28:.65,a=-Math.PI/2+i*Math.PI/5;c.lineTo(sx+Math.cos(a)*rr,sy+Math.sin(a)*rr)}c.fill()}}
    else if(m.ox<0){const w=Math.sin(T0*5)*.5;c.fillStyle='#5a4128';c.fillRect(x+1.3,hy-10,.35,7);c.fillStyle=N.col;c.beginPath();c.moveTo(x+1.65,hy-10);c.lineTo(x+5.5,hy-9+w);c.lineTo(x+1.65,hy-7.8);c.fill();c.fillStyle=N.col2;c.fillRect(x+1.65,hy-9.2,2.2,.5)}
    c.restore();return}
  if(role==='officer'&&!isHorse(t)){
    const st=r.moving?Math.sin(T0*7+m.ox):0,Y=y-(r.moving?Math.abs(st)*.3:0),sash=N.name==='Prussia'?'#c9c9c9':N.name==='Sweden'?'#e2b53a':'#b3261e';
    c.fillStyle='#15120f';c.fillRect(x-1,y+1.2+(st>0?-.35:0),.85,2.5);c.fillRect(x+.15,y+1.2+(st<0?-.35:0),.85,2.5);
    c.fillStyle='#efe8d6';c.fillRect(x-1.05,Y+.7,2.1,.8);
    c.fillStyle=N.coat;c.fillRect(x-1.35,Y-2.1,2.7,3.1);c.fillRect(x-1.6,Y+.4,3.2,.9);
    c.fillStyle=N.facing;c.fillRect(x-.75,Y-2.1,.35,2.2);c.fillRect(x+.4,Y-2.1,.35,2.2);
    c.fillStyle='#e7c35a';c.fillRect(x-1.6,Y+1.15,3.2,.18);c.fillRect(x-1.35,Y-2.1,.18,3);c.fillRect(x+1.17,Y-2.1,.18,3);c.fillRect(x+.9,Y-2.3,.7,.45);
    c.fillStyle=sash;c.fillRect(x-1.35,Y-.25,2.7,.45);c.fillRect(x+.8,Y+.15,.35,.9);
    c.fillStyle='#e7c35a';c.beginPath();c.ellipse(x,Y-2.05,.55,.3,0,0,Math.PI);c.fill();
    c.fillStyle='#e6c3a0';c.fillRect(x-.6,Y-3.1,1.2,1.05);
    c.fillStyle='#15120f';c.fillRect(x-1.55,Y-3.6,3.1,.8);c.fillRect(x-.8,Y-4.05,1.6,.5);c.fillStyle='#e7c35a';c.fillRect(x-1.55,Y-2.86,3.1,.2);c.fillStyle='#f1ede2';c.fillRect(x-1.1,Y-3.5,.45,.45);
    if(r.moving||r.bayonet){c.fillStyle='#e6ebf0';c.save();c.translate(x+1.3,Y-1.5);c.rotate(dir>0?2.6:-.5);c.fillRect(-.15,-4.2,.3,4.2);c.fillStyle='#e7c35a';c.fillRect(-.45,-.1,.9,.25);c.restore()}
    else{c.fillStyle='#5a4128';c.fillRect(x+1.35,Y-6.2,.3,7.4);c.fillStyle='#d6dbe0';c.beginPath();c.moveTo(x+1.5,Y-7.5);c.lineTo(x+1.95,Y-6.2);c.lineTo(x+1.05,Y-6.2);c.fill();c.fillStyle='#e7c35a';c.fillRect(x+1.1,Y-6.3,.8,.2)}
    return}
  if(role==='drum'&&isFoot(t)){
    const st=r.moving?Math.sin(T0*7+m.ox):0,Y=y-(r.moving?Math.abs(st)*.3:0),beat=Math.sin(T0*(r.moving?16:8));
    c.fillStyle='#1c1916';c.fillRect(x-1,y+1.3+(st>0?-.35:0),.8,2.3);c.fillRect(x+.2,y+1.3+(st<0?-.35:0),.8,2.3);
    c.fillStyle='#efe8d6';c.fillRect(x-1.05,Y+.9,2.1,.6);
    c.fillStyle=t==='mil'?'#6d5238':N.facing;c.fillRect(x-1.3,Y-1.95,2.6,3);c.fillRect(x-1.5,Y+.4,3,.75);
    c.fillStyle=t==='mil'?N.col:N.coat;c.fillRect(x-.7,Y-1.95,.3,1.9);c.fillRect(x+.4,Y-1.95,.3,1.9);
    c.fillStyle='#f4f0e6';for(let q=0;q<3;q++){c.fillRect(x-1.45,Y-1.6+q*.55,.4,.18);c.fillRect(x+1.05,Y-1.6+q*.55,.4,.18)}
    c.fillStyle='#e6c3a0';c.fillRect(x-.6,Y-2.9,1.2,1.05);
    c.fillStyle='#15120f';c.fillRect(x-1.45,Y-3.35,2.9,.75);c.fillRect(x-.75,Y-3.8,1.5,.5);c.fillStyle='#f4f0e6';c.fillRect(x-1.45,Y-2.66,2.9,.16);
    const dx=x+1.7,dy=Y+.2;c.fillStyle=N.col;c.fillRect(dx-1.3,dy-.9,2.6,1.8);c.fillStyle='#f1ead8';c.beginPath();c.ellipse(dx,dy-.9,1.3,.45,0,0,7);c.fill();
    c.fillStyle=N.col2;c.fillRect(dx-1.3,dy-.95,2.6,.3);c.fillRect(dx-1.3,dy+.65,2.6,.3);
    c.strokeStyle='#f4f0e6';c.lineWidth=.14;c.beginPath();for(let q=0;q<5;q++){const xx=dx-1.2+q*.6;c.moveTo(xx,dy-.65);c.lineTo(xx+.3,dy+.65)}c.stroke();
    c.strokeStyle='#caa46a';c.lineWidth=.22;c.beginPath();c.moveTo(dx-.7,dy-2.2+beat*.5);c.lineTo(dx-.2,dy-1);c.moveTo(dx+.8,dy-2.2-beat*.5);c.lineTo(dx+.2,dy-1);c.stroke();
    return}
  if(isFoot(t)){
    const mil=t==='mil',st=r.moving?Math.sin(T0*7+m.ox*1.7+m.oy):0,bob=r.moving?Math.abs(st)*.3:0,Y=y-bob;
    // Equipment is drawn before the coat so the pack and cartridge box sit behind the figure.
    if(!mil){c.fillStyle='#65472f';c.fillRect(x-1.65,Y-1.5,.7,2.2);c.fillStyle='#3b3024';c.fillRect(x-1.8,Y+.2,.8,.8);c.fillStyle='#b69a72';c.fillRect(x-1.62,Y-1.45,.16,1.9)}
    c.fillStyle=mil?'#3a2e22':'#1c1916';c.fillRect(x-1,y+1.3+(st>0?-.35:0),.8,2.3);c.fillRect(x+.2,y+1.3+(st<0?-.35:0),.8,2.3);
    c.fillStyle=mil?'#8a7a5c':'#d9d2c0';c.fillRect(x-1,Y+1,2,.55);
    c.fillStyle=coat;c.fillRect(x-1.3,Y-1.95,2.6,3);c.fillRect(x-1.5,Y+.4,3,.75);
    if(mil){c.fillStyle=N.col;c.fillRect(x-1.25,Y-.2,2.5,.45);c.fillStyle='#c9b694';c.fillRect(x-1.2,Y+.53,.45,.18);c.fillRect(x+.75,Y+.53,.45,.18)}
    else{c.fillStyle=N.facing;c.fillRect(x-.7,Y-1.95,.28,1.9);c.fillRect(x+.42,Y-1.95,.28,1.9);c.fillRect(x-1.3,Y+.9,2.6,.25);
      c.fillStyle=N.facing;c.fillRect(x-1.52,Y-.22,.38,.6);c.fillRect(x+1.14,Y-.22,.38,.6);
      c.fillStyle='#e2c16d';for(let q=0;q<3;q++){c.fillRect(x-.3,Y-1.55+q*.7,.2,.2);c.fillRect(x+.12,Y-1.55+q*.7,.2,.2)}
      c.strokeStyle='rgba(240,236,226,.78)';c.lineWidth=.17;c.beginPath();c.moveTo(x-1.1,Y-1.7);c.lineTo(x+1.1,Y+.6);c.moveTo(x+1.1,Y-1.7);c.lineTo(x-1.1,Y+.6);c.stroke();c.fillStyle='#dfd8c7';c.fillRect(x-.96,y+2.15,.16,.2);c.fillRect(x+.75,y+2.15,.16,.2)}
    c.fillStyle='#e6c3a0';c.fillRect(x-.6,Y-2.9,1.2,1.05);
    if(mil){c.fillStyle='#2e241a';c.fillRect(x-1.5,Y-3.05,3,.45);c.fillRect(x-.7,Y-3.6,1.4,.6)}
    else{c.fillStyle='#d5d0c4';c.fillRect(x-.75,Y-3.05,.35,.28);c.fillRect(x+.4,Y-3.05,.35,.28);c.fillStyle='#15120f';c.fillRect(x-1.45,Y-3.35,2.9,.75);c.fillRect(x-.75,Y-3.8,1.5,.5);c.fillStyle='#e9dcae';c.fillRect(x-1.45,Y-2.66,2.9,.16);c.fillStyle=N.col;c.fillRect(x-.16,Y-3.48,.32,.35)}
    if(role==='flag'){const w=Math.sin(T0*5+m.x)*.8;c.fillStyle='#5a4128';c.fillRect(x+1.2,Y-11,.55,12.5);c.fillStyle='#d9b45a';c.fillRect(x+1.05,Y-11.6,.85,.7);
      c.fillStyle=N.col;c.beginPath();c.moveTo(x+1.8,Y-10.8);c.quadraticCurveTo(x+5,Y-11.4+w,x+8.4,Y-10.6+w);c.lineTo(x+8.4,Y-6.2+w);c.quadraticCurveTo(x+5,Y-7+w,x+1.8,Y-6.4);c.fill();
      c.fillStyle=N.col2;c.fillRect(x+4.2,Y-10.5+w*.5,1.1,4);c.fillRect(x+2.2,Y-9+w*.5,5.6,1);return}
    if(role==='drum'){c.fillStyle='#ece4d0';c.beginPath();c.ellipse(x+1.5,Y+.4,1.5,1.05,0,0,7);c.fill();c.fillStyle=N.col;c.fillRect(x+.05,Y-.05,2.9,.45);c.fillStyle='#3a2a1a';c.fillRect(x+1.9,Y-1.2+Math.sin(T0*14)*.5,.25,1.2);return}
    if(r.bayonet){c.fillStyle='#5a4128';c.fillRect(x+.6,dir>0?Y-.3:Y-4,.45,4.2);c.fillStyle='#e6ebf0';c.fillRect(x+.62,dir>0?Y+3.9:Y-5.9,.4,1.9)}
    else if(r.fired||(r.reload>BT.infReload*.8&&!r.moving)){c.fillStyle='#5a4128';c.fillRect(x+.5,dir>0?Y-.6:Y-3.6,.45,3.4);c.fillStyle='#9aa0a6';c.fillRect(x+.52,dir>0?Y+2.6:Y-4.4,.4,.9)}
    else{c.fillStyle='#5a4128';c.fillRect(x+1.2,Y-4,.45,4.4);c.fillStyle='#9aa0a6';c.fillRect(x+1.22,Y-4.8,.4,.9)}
  }else if(t==='art'){
    if(role){c.fillStyle=N.coat;c.fillRect(x-1.1,y-1.4,2.2,2.8);c.fillStyle='#e7c35a';c.fillRect(x-1.1,y-1.4,2.2,.5);c.fillStyle='#1d1a16';c.fillRect(x-1.3,y-2.6,2.6,.9);return}
    c.fillStyle='#5a3f25';c.fillRect(x-2,y-2.5,4,5);c.fillStyle='#9a7545';c.fillRect(x-1.8,y-2.35,.35,4.7);c.fillRect(x+1.45,y-2.35,.35,4.7);c.fillStyle='#2e2b28';c.fillRect(x-.9,dir>0?y:y-7,1.8,7);c.fillStyle='#8c7960';c.fillRect(x-.95,dir>0?y:y-7,1.9,.5);
    c.fillStyle='#3a2a1a';c.fillRect(x-3,y-.8,1.2,2.6);c.fillRect(x+1.8,y-.8,1.2,2.6);
    c.strokeStyle='#ae8954';c.lineWidth=.16;c.beginPath();c.arc(x-2.4,y+.5,.65,0,7);c.moveTo(x+2.4,y+.5);c.arc(x+2.4,y+.5,.65,0,7);c.stroke();
    for(let k=1;k<m.hp;k++){const a=k*1.3,cx=x+Math.cos(a)*4.5,cy=y-dir*3+Math.sin(a)*2;c.fillStyle=N.coat;c.fillRect(cx-.9,cy-1,1.8,2.2);c.fillStyle='#1d1a16';c.fillRect(cx-1,cy-1.9,2,.7)}
  }else if(t==='how'){
    if(role){c.fillStyle=N.coat;c.fillRect(x-1.1,y-1.4,2.2,2.8);c.fillStyle='#e7c35a';c.fillRect(x-1.1,y-1.4,2.2,.5);c.fillStyle='#1d1a16';c.fillRect(x-1.3,y-2.6,2.6,.9);return}
    const lim=r.hs==='limber'||r.hs==='pack';
    if(lim){c.fillStyle='#6b4a2e';c.fillRect(x-2.6,dir>0?y+4:y-10,2,5);c.fillRect(x+.6,dir>0?y+4:y-10,2,5);
      c.fillStyle='#7a5a36';c.fillRect(x-2.4,y-2,4.8,4);c.fillStyle='#3a2a1a';c.fillRect(x-3.2,y-1,.9,2.6);c.fillRect(x+2.3,y-1,.9,2.6);
      c.fillStyle='#2e2b28';c.fillRect(x-.9,dir>0?y-6:y+2,1.8,4)}
    else{c.fillStyle='#7a5a36';c.fillRect(x-2,y-dir*6-1.5,4,3);c.fillStyle='#5a3f25';c.fillRect(x-2.2,y-2,4.4,4);
      c.fillStyle='#2e2b28';c.save();c.rotate(dir>0?.5:-.5);c.fillRect(-1.4,dir>0?0:-4.5,2.8,4.5);c.restore();
      if(r.hs==='deploy'){c.fillStyle='#f3d58a';c.fillRect(x-2,y+3,4*(1-r.ht/5),.6)}}
    for(let k=1;k<m.hp;k++){const a=k*1.3,cx=x+Math.cos(a)*4.5,cy=y-dir*3+Math.sin(a)*2;c.fillStyle=N.coat;c.fillRect(cx-.9,cy-1,1.8,2.2);c.fillStyle='#1d1a16';c.fillRect(cx-1,cy-1.9,2,.7)}
  }else{
    const hus=t==='hus',gal=r.moving?Math.sin(T0*(r.mode==='charge'?14:7)+m.ox):0,y2=y-Math.abs(gal)*.5;
    c.fillStyle='#2a1c12';c.fillRect(x-1.3,y-2.6+gal*.4,.6,1.6);c.fillRect(x+.7,y-2.6-gal*.4,.6,1.6);c.fillRect(x-1.3,y+1.6-gal*.4,.6,1.6);c.fillRect(x+.7,y+1.6+gal*.4,.6,1.6);
    c.fillStyle=hus?'#8a6a45':'#5b3b22';c.fillRect(x-1.4,y2-3,2.8,6);c.fillStyle=hus?'#6d5033':'#43291a';c.fillRect(x-.8,dir>0?y2+2.6:y2-4.4,1.6,1.8);c.fillStyle='#d0ae7a';c.fillRect(x-1.35,y2+2.35,2.7,.18);
    c.fillStyle=N.col;c.fillRect(x-1.45,y2-.8,2.9,1.4);
    c.fillStyle=hus?'#2f6b3a':N.coat;c.fillRect(x-1.2,y2-2.2,2.4,2.4);c.fillStyle='#e6c3a0';c.fillRect(x-.55,y2-3.1,1.1,.9);
    if(role==='officer'){c.fillStyle='#e7c35a';c.fillRect(x-1.2,y-1.6,2.4,.6);c.fillStyle='#fff';c.fillRect(x-.3,y-3.6,.8,1)}
    if(role==='flag'){const w=Math.sin(T0*6+m.x)*.8;c.fillStyle='#5a4128';c.fillRect(x+1,y-10,.5,9);c.fillStyle=N.col;c.fillRect(x+1.5,y-10+w*.3,5,3.4)}
    if(hus){c.fillStyle=N.col;c.fillRect(x-1.2,y+.3,2.4,.6);c.fillStyle='#2a1a10';c.fillRect(x-1,y-3,2,1.4);c.fillStyle='#e2c16d';for(let q=0;q<3;q++)c.fillRect(x-.85+q*.7,y-1.8,.4,.17);c.fillRect(x+1.2,y-3.3,.45,.75)}else{c.fillStyle='#1d1a16';c.fillRect(x-1.2,y-2.4,2.4,.8);c.fillStyle=N.facing;c.fillRect(x-.95,y-1.5,.3,.7);c.fillRect(x+.65,y-1.5,.3,.7)}
    if(r.mode==='charge'){c.fillStyle='#dfe4ea';c.fillRect(x+1.2,dir>0?y:y-3.5,.5,3.5)}
  }
}
// low-angle camera: the field recedes toward the enemy side, figures stand upright and shrink with distance
const PK=.68,PHX=1.2;
const HILL_Y=205,HILL_RY=82;
function hillHeight(x,y){const dx=(x-200)/190,dy=(y-HILL_Y)/HILL_RY,t=Math.max(0,1-dx*dx-dy*dy);return 23*t*t}
function P(x,y){const u=clamp((FH-y)/FH,-.3,1.3),s=1/(1+PK*u),lift=BV?.o.terrain==='hills'?hillHeight(x,y)*s:0;return[FW/2+(x-FW/2)*s*PHX,FH*(1-(1+PK)*u/(1+PK*u))-lift,s]}
function UP(vx,vy){const t=1-vy/FH,u=t/(1+PK-PK*t),s=1/(1+PK*u);let x=FW/2+(vx-FW/2)/(s*PHX),y=FH-u*FH;
  if(BV?.o.terrain==='hills')for(let i=0;i<5;i++){const q=P(x,y),dy=P(x,y+1)[1]-q[1]||1;y=clamp(y+(vy-q[1])/dy,0,FH);const ss=P(x,y)[2];x=FW/2+(vx-FW/2)/(ss*PHX)}return{x,y}}
function projectHillGround(v,k){
  if(!v.projectedGround){v.projectedGround=document.createElement('canvas')}
  const cv=v.projectedGround;if(cv.width!==v.ground.width||cv.height!==v.ground.height){cv.width=v.ground.width;cv.height=v.ground.height}
  const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);
  const tri=(a,b,d,sa,sb,sd)=>{const ax=sb[0]-sa[0],ay=sb[1]-sa[1],bx=sd[0]-sa[0],by=sd[1]-sa[1],det=ax*by-ay*bx;
    const A=((b[0]-a[0])*by-(d[0]-a[0])*ay)/det,B=((b[1]-a[1])*by-(d[1]-a[1])*ay)/det;
    const C=((d[0]-a[0])*ax-(b[0]-a[0])*bx)/det,D=((d[1]-a[1])*ax-(b[1]-a[1])*bx)/det;
    const E=a[0]-A*sa[0]-C*sa[1],F=a[1]-B*sa[0]-D*sa[1];
    c.save();c.setTransform(k,0,0,k,0,0);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.closePath();c.clip();c.setTransform(k*A,k*B,k*C,k*D,k*E,k*F);c.drawImage(v.ground,0,0,FW,FH);c.restore()};
  for(let y=0;y<300;y+=12)for(let x=0;x<FW;x+=16){const x1=Math.min(FW,x+16),y1=Math.min(300,y+12),a=P(x,y),b=P(x1,y),d=P(x,y1),e=P(x1,y1);
    tri(a,b,d,[x,y],[x1,y],[x,y1]);tri(e,d,b,[x1,y1],[x,y1],[x1,y])}
  c.setTransform(k,0,0,k,0,0);for(let y=300;y<FH;y+=5){const a=P(0,y),b=P(0,y+5),s=(a[2]+b[2])/2,w=FW*s*PHX;c.drawImage(v.ground,0,y*k,FW*k,5*k,FW/2-w/2,a[1],w,b[1]-a[1]+.7)}
  v.terrainDirty=false;
}
function drawHillCrest(c,v){
  if(!v.projectedGround)return;
  c.save();c.beginPath();let first=true;
  for(let x=10;x<=390;x+=10){const q=P(x,HILL_Y);first?(c.moveTo(q[0],q[1]),first=false):c.lineTo(q[0],q[1])}
  for(let x=390;x>=10;x-=10){const dx=(x-200)/190,y=HILL_Y+HILL_RY*Math.sqrt(Math.max(0,1-dx*dx)),q=P(x,y);c.lineTo(q[0],q[1])}
  c.closePath();c.clip();c.drawImage(v.projectedGround,0,0,FW,FH);c.restore();
}
// The river runs on past the edges of the painted field, to the edges of the screen.
function drawRiverBanks(c,left,right){
  const bank=(x,y,far,amp)=>P(x,y+Math.sin(x/far)*amp),strip=(x0,x1,y0,y1,col)=>{c.fillStyle=col;c.beginPath();for(let x=x0;x<=x1;x+=8){const q=bank(x,y0,37,6);x===x0?c.moveTo(q[0],q[1]):c.lineTo(q[0],q[1])}for(let x=x1;x>=x0;x-=8){const q=bank(x,y1,41,6);c.lineTo(q[0],q[1])}c.closePath();c.fill()};
  const reach=Math.ceil(Math.max(FW/2-left,right-FW/2)/P(FW/2,286)[2]/PHX/8)*8+16;
  for(const [x0,x1]of[[FW/2-reach,8],[FW-8,FW/2+reach]])if(x1>x0){strip(x0,x1,286,316,BV?.o.winter?'#c3d0d9':'#4f6b45');strip(x0,x1,290,312,BV?.o.winter?'#86a9bf':'#5d88a6')}
}
function drawRiverMotion(c,v){
  if(!v.o.river)return;const t=v.B.t;c.save();c.lineWidth=.55;
  for(let i=0;i<(v.low?20:42);i++){const x=(i*47.3+t*(2+i%3*.4))%FW;if(x>182&&x<214)continue;
    const y=295+i%4*3.4+Math.sin(x/41)*3,a=P(x,y),b=P(x+5+Math.sin(t+i)*2,y+.4);
    c.strokeStyle=`rgba(232,240,222,${.13+.12*(.5+.5*Math.sin(t*1.7+i))})`;c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo((a[0]+b[0])*.5,a[1]-.5,b[0],b[1]);c.stroke()}
  for(const r of v.B.regs)if(r.moving&&Math.abs(r.y-300)<20)for(let i=0;i<r.men.length;i+=4){const m=r.men[i];if(!m.alive||Math.abs(m.y-300)>12)continue;
    const q=P(m.x,m.y),w=(2+(t*3+i)%3)*q[2];c.strokeStyle='rgba(229,238,220,.3)';c.beginPath();c.ellipse(q[0],q[1],w,w*.3,0,0,Math.PI);c.stroke()}
  c.restore();
}
// Heights beside a man of about 19: walls twice his height, a parapet up to his chest and merlons he can duck behind.
const WALL_H={fort:36,palisade:31,capital:42},SILL=8.5,MERLON=6.5;
const wallCentre=k=>k==='palisade'?[200,125]:[200,120];
// Precompute the plan of each fortification once; projection and damage are read live.
function wallPlan(kind){
  const cache=wallPlan.cache||(wallPlan.cache={});if(cache[kind])return cache[kind];
  const pts=[],segs=[],[cx,cy]=wallCentre(kind);
  if(kind==='fort')for(let k=0;k<=40;k++){const a=Math.PI/2+k/40*Math.PI*2,kk=k/4,f=kk-Math.floor(kk),rr=80+29*Math.abs(1-2*f);pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr])}
  else if(kind==='palisade')for(let k=0;k<=48;k++){const a=k/48*Math.PI*2;pts.push([cx+Math.cos(a)*96,cy+Math.sin(a)*96])}
  else for(const [a,b,n]of[[[40,30],[360,30],16],[[360,30],[360,210],9],[[360,210],[40,210],16],[[40,210],[40,30],9]])for(let j=0;j<n+(a[0]===40&&a[1]===210?1:0);j++)pts.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);
  const inner=([x,y])=>kind==='capital'?[clamp(x,54,346),clamp(y,44,y>209?183:189)]:kind==='fort'?[cx+(x-cx)*.75,cy+(y-cy)*.75]:[cx+(x-cx)*.77,cy+(y-cy)*.77];
  for(let k=0;k<pts.length-1;k++){const a=pts[k],b=pts[k+1],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;let nx=b[1]-a[1],ny=a[0]-b[0];const L=Math.hypot(nx,ny)||1;nx/=L;ny/=L;if(nx*(mx-cx)+ny*(my-cy)<0){nx=-nx;ny=-ny}
    segs.push({a,b,ia:inner(a),ib:inner(b),mx,my,nx,ny,front:ny>.05,len:L,k})}
  return cache[kind]=segs;
}
function wallParts(v){
  const B=v.B,kind=B.fortKind,H=WALL_H[kind],out=[];
  for(const w of wallPlan(kind)){const a=P(...w.a),b=P(...w.b),ia=P(...w.ia),ib=P(...w.ib);const it={wall:w,a,b,ia,ib,H,seg:segOf(B,w.mx,w.my),broken:B.seg[segOf(B,w.mx,w.my)]<=0};out.push([Math.max(a[1],b[1],ia[1],ib[1])-.5,null,it]);
    // On the side that faces the viewer the parapet is drawn after the men, so it hides them to the chest.
    if(w.front&&!it.broken)out.push([Math.max(a[1],b[1])-.5,null,{...it,parapet:true},null,null,0,1,Math.max(a[1],b[1])+19*Math.max(a[2],b[2])])}
  const tower=(x,y,rad,h,roof,flag)=>{const q=P(x,y);out.push([q[1]+rad*q[2]*.4,null,{tower:{x,y,rad,h,roof,flag,q}}])};
  if(kind==='capital'){for(const [x,y]of[[40,30],[360,30],[40,210],[360,210]])tower(x,y,14,62,true);tower(181,210,10,56,true,true);tower(219,210,10,56,true);out.push([P(200,210)[1]+.4,null,{gate:{x:200,y:210,w:18,h:33}}])}
  else if(kind==='fort'){tower(200,44,9,56,true,true);out.push([P(200,229)[1]+.4,null,{gate:{x:200,y:229,w:17,h:29}}])}
  else for(const [x,y,f]of[[180,220,0],[220,220,0],[200,30,1]])tower(x,y,7.5,43,false,!!f);
  for(const f of wallFlags(kind)){const q=P(f.x,f.y);out.push([q[1]+(f.cloth?.1:.2),null,{wallFlag:f}])}
  if(kind==='palisade')out.push([P(200,221)[1]+.4,null,{gate:{x:200,y:221,w:18,h:25}}]);
  return out;
}
// Poles along the wall fly the colours of the crown that holds it; long cloths hang down the front of a city wall.
function wallFlags(kind){
  const cache=wallFlags.cache||(wallFlags.cache={});if(cache[kind])return cache[kind];const out=[],pole=(x,y)=>out.push({x,y}),[cx,cy]=wallCentre(kind);
  if(kind==='capital'){for(const x of[72,126,274,328])pole(x,209);for(const x of[104,168,232,296])pole(x,31);for(const x of[41,359])for(const y of[80,130,175])pole(x,y);for(const x of[99,150,250,301])out.push({x,y:210,cloth:true})}
  else for(let i=0;i<10;i++){const a=Math.PI/2+(i+(kind==='fort'?0:.5))*Math.PI/5,q=kind==='fort'?105:95;if(kind==='fort'&&!i)continue;pole(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}
  return cache[kind]=out}
function drawWallFlag(c,B,f,N,time){
  if(B.seg[segOf(B,f.x,f.y)]<=0)return;const [x,y,s]=P(f.x,f.y),H=WALL_H[B.fortKind]*s;
  if(!f.cloth){c.save();c.translate(x-3.4*s,y-H-5*s);c.scale(1.8*s,1.8*s);FLAG_TEAR=wallTear(B,f.x,f.y);drawBattleFlag(c,N,false,time,f.x*3+f.y,.35);FLAG_TEAR=0;c.restore();return}
  const w=5.4*s*PHX,t=y-H*.97,h=H*.66,sway=Math.sin(time*1.5+f.x)*.9*s,cut=(k,d)=>{c.beginPath();c.moveTo(x-w*k,t);c.lineTo(x+w*k,t);c.quadraticCurveTo(x+w*k+sway*.3,t+h*.5,x+w*k+sway,t+h-d);c.lineTo(x+sway,t+h+w*.75-d);c.lineTo(x-w*k+sway,t+h-d);c.quadraticCurveTo(x-w*k+sway*.3,t+h*.5,x-w*k,t);c.closePath();c.fill()};
  c.fillStyle='rgba(20,16,10,.3)';c.fillRect(x-w+1.6*s,t+1.5*s,w*2,h);c.fillStyle='#d6b45a';cut(1,0);c.fillStyle=N.col;cut(.84,1.1*s);c.fillStyle=N.col2;cut(.3,2*s);
  c.fillStyle='#ecd07a';const q=w*.5,o=t+h*.36;c.beginPath();c.moveTo(x-q,o+q*.55);c.lineTo(x-q*1.1,o-q*.5);c.lineTo(x-q*.5,o);c.lineTo(x,o-q*.85);c.lineTo(x+q*.5,o);c.lineTo(x+q*1.1,o-q*.5);c.lineTo(x+q,o+q*.55);c.closePath();c.fill();
  c.strokeStyle='#4c3625';c.lineWidth=1*s;c.beginPath();c.moveTo(x-w*1.2,t);c.lineTo(x+w*1.2,t);c.stroke()}
const shade=(rgb,f)=>`rgb(${rgb.map(c=>clamp(Math.round(c*f),0,255)).join(',')})`;
const quad=(c,...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath()};
// ---- the fabric of the walls: painted once, then set into the picture like stickers ----
// Every piece is kept for a few strengths of light, so a frame needs only one stroke for a whole stretch of wall.
const fabric=new Map(),FABRIC_PX=()=>{const z=typeof BTF==='undefined'||!BV?2:BTF[0];return z>5?BV.low?7:9:z>2.7?5.5:3.4};
const snowy=()=>typeof BV!=='undefined'&&!!BV?.o?.winter,CAP=()=>snowy()?[238,243,248]:[214,204,180];
// Snow lies on every ledge of a painted piece, and hangs over its edge in soft lumps.
function snowCap(g,key,w,h){g.save();g.globalCompositeOperation='source-atop';const lie=(x0,x1,y,d)=>{g.fillStyle='#f4f8fb';g.beginPath();g.moveTo(x0,y-3);g.lineTo(x1,y-3);g.lineTo(x1,y+d);for(let x=x1,i=0;x>x0;i++){const s=Math.min(1.6,x-x0);g.quadraticCurveTo(x-s/2,y+d*(1.1+wallHash(i,Math.round(w))*1.1),x-s,y+d*(.55+wallHash(i,7)*.5));x-=s}g.closePath();g.fill();g.fillStyle='rgba(120,150,178,.28)';g.fillRect(x0,y+d*.95,x1-x0,.3)};
  if(key.startsWith('sstrip')){const n=+key.split('|')[2],b=w/n;for(let i=0;i<n;i++){lie((i+.24)*b,(i+.76)*b,0,1.5);lie(i*b,(i+.24)*b,MERLON+.6,1.3);lie((i+.76)*b,(i+1)*b,MERLON+.6,1.3)}}
  else if(key.startsWith('smerlon')||key.startsWith('sbreast'))lie(0,w,0,1.4);
  else if(key.startsWith('wlog')){g.fillStyle='#f4f8fb';g.fillRect(0,0,w,3.1)}
  else if(/^s(fort|capital|palisade)/.test(key)){for(let i=0;i<9;i++){const x=w*wallHash(i,w),y=h*(.2+.7*wallHash(i,5));g.fillStyle='rgba(244,248,252,.55)';g.fillRect(x,y,1.5+3*wallHash(i,2),.5)}g.fillStyle='#eef3f7';g.beginPath();g.moveTo(0,h+1);g.lineTo(0,h-2);for(let x=0,i=0;x<w;x+=3,i++)g.quadraticCurveTo(x+1.5,h-2.4-2.6*wallHash(i,w),x+3,h-1.6);g.lineTo(w,h+1);g.fill()}
  g.restore()}
function fabricOf(key,w,h,paint){
  const tex=WALL_IMAGES?.[key[0]==='w'?'timber':'stone'],ok=!!(tex?.complete&&tex.naturalWidth),K=FABRIC_PX(),id=key+(ok?'+':'-')+K+(snowy()?'*':'');let im=fabric.get(id);if(im)return im;if(typeof document==='undefined')return null;
  im=document.createElement('canvas');im.width=Math.max(2,Math.ceil(w*K));im.height=Math.max(2,Math.ceil(h*K));const g=im.getContext?.('2d');if(!g)return null;g.scale(im.width/w,im.height/h);paint(g,ok?tex:null);if(snowy())snowCap(g,key,w,h);fabric.set(id,im);if(fabric.size>150)fabric.delete(fabric.keys().next().value);return im}
const LIGHTS=[.5,.62,.74,.86,.98],lightStep=l=>clamp(Math.round((l-.5)/.12),0,4);
// Courses of cut stone. Every second course runs on past the edge, so neighbouring pieces join without a seam.
function masonry(g,x0,y0,w,h,rgb,l,seed,course=3.5,tex=null){
  g.fillStyle=shade(rgb,l*.62);g.fillRect(x0,y0,w,h);const rows=Math.max(1,Math.round(h/course)),rh=h/rows;
  for(let r=0;r<rows;r++){const y=y0+h-(r+1)*rh;let x=x0,i=0;const first=r%2?2.6:0;
    while(x<x0+w-.05){let len=i===0&&first?first:4.4+wallHash(seed+r*3,i)*3.4;if(x+len>x0+w-2.4)len=x0+w-x;const edge=r%2&&(i===0||x+len>=x0+w-.05),t=edge?.98:.86+wallHash(seed+r,i+9)*.24,warm=edge?0:(wallHash(seed+r,i+31)-.5)*12,q=[rgb[0]+warm,rgb[1]+warm*.4,rgb[2]-warm*.6];
      const a=x+(edge&&i===0?0:.16),b=x+len-(edge&&i>0?0:.16);g.fillStyle=shade(q,l*t);g.fillRect(a,y+.16,b-a,rh-.32);g.fillStyle=`rgba(255,246,220,${.2*l})`;g.fillRect(a,y+.16,b-a,.34);g.fillStyle='rgba(22,18,12,.3)';g.fillRect(a,y+rh-.66,b-a,.5);g.fillRect(b-.34,y+.3,.34,rh-.6);g.fillStyle=`rgba(255,246,220,${.14*l})`;g.fillRect(a,y+.3,.3,rh-.7);
      if(!edge&&wallHash(seed+r*5,i+77)>.82){g.fillStyle='rgba(18,14,8,.34)';g.fillRect(a+.5,y+rh-.3,b-a,.75);g.fillRect(b,y+.6,.6,rh-.5);g.fillStyle=shade(q,l*t*1.13);g.fillRect(a,y+.1,b-a,rh-.4);g.fillStyle=`rgba(255,248,226,${.34*l})`;g.fillRect(a,y+.1,b-a,.45)}
      if(wallHash(seed+r,i+55)>.8){g.fillStyle='rgba(30,25,17,.2)';g.beginPath();g.ellipse(a+(b-a)*wallHash(r,i+3),y+rh*.5,.5+wallHash(i,r)*.7,.35,0,0,7);g.fill()}x+=len;i++}}
  if(tex){g.save();g.globalAlpha=.3;g.beginPath();g.rect(x0,y0,w,h);g.clip();const sx=(seed*97)%Math.max(1,tex.naturalWidth*.6);g.drawImage(tex,sx,0,tex.naturalWidth*.35,tex.naturalHeight*.6,x0,y0,w,h);g.restore()}}
function arrowSlit(g,x,y,h,l,rgb){g.fillStyle=shade(rgb,l*1.12);g.fillRect(x-1.5,y-h/2-.9,3,h+1.8);g.fillStyle='rgba(24,19,12,.35)';g.fillRect(x+.9,y-h/2-.9,.6,h+1.8);g.fillStyle='#14100b';g.fillRect(x-.42,y-h/2,.84,h);g.fillRect(x-1.05,y-.45,2.1,.8)}
// The outer face of one stretch: a sloping foot, courses of stone, now and then a buttress or an arrow slit, moss below and rain streaks above.
function wallPanel(kind,what,len,l,seed,quoin){
  const H=WALL_H[kind],rgb=kind==='capital'?[186,172,144]:[160,152,134],L=LIGHTS[l];len=Math.round(len);
  return fabricOf(`s${kind}|${what}|${len}|${l}|${seed}|${quoin}`,len,H,(g,tex)=>{
    masonry(g,0,0,len,H,rgb,L,seed*13+1,kind==='capital'?3.5:4.2,tex);if(what==='in'){const aw=len*.3,ax=len/2,ay=H*.46;g.fillStyle=shade(rgb,L*1.2);g.beginPath();g.moveTo(ax-aw-1.5,H);g.lineTo(ax-aw-1.5,ay);g.arc(ax,ay,aw+1.5,Math.PI,0);g.lineTo(ax+aw+1.5,H);g.fill();for(let i=1;i<9;i++){const a=Math.PI*(1+i/9);g.strokeStyle='rgba(22,18,12,.5)';g.lineWidth=.3;g.beginPath();g.moveTo(ax+Math.cos(a)*aw,ay+Math.sin(a)*aw);g.lineTo(ax+Math.cos(a)*(aw+1.5),ay+Math.sin(a)*(aw+1.5));g.stroke()}
      const dark=g.createLinearGradient(ax-aw,0,ax+aw,0);dark.addColorStop(0,'#17120c');dark.addColorStop(.6,'#2b241a');dark.addColorStop(1,'#5a503d');g.fillStyle=dark;g.beginPath();g.moveTo(ax-aw,H);g.lineTo(ax-aw,ay);g.arc(ax,ay,aw,Math.PI,0);g.lineTo(ax+aw,H);g.fill();
      const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba(12,9,5,.4)');q.addColorStop(.2,'rgba(12,9,5,0)');q.addColorStop(.75,'rgba(12,9,5,0)');q.addColorStop(1,'rgba(12,9,5,.4)');g.fillStyle=q;g.fillRect(0,0,len,H);return}
    const foot=H*.2,fy=H-foot;masonry(g,0,fy,len,foot,rgb.map(q=>q*.94),L,seed*17+5,foot/2,tex);g.fillStyle=shade(rgb,L*1.26);g.fillRect(0,fy-.7,len,.8);g.fillStyle='rgba(20,16,10,.3)';g.fillRect(0,fy+.1,len,.5);
    for(let i=0;i<5;i++){const x=len*wallHash(seed,i+3),w=.5+wallHash(seed,i+4)*1.3,h=6+wallHash(seed,i+5)*13,q=g.createLinearGradient(0,3,0,3+h);q.addColorStop(0,'rgba(34,29,20,.32)');q.addColorStop(1,'rgba(34,29,20,0)');g.fillStyle=q;g.fillRect(x,3,w,h)}
    if(what==='b'){const x=len/2-2.6,w=5.2;g.fillStyle='rgba(18,14,8,.38)';g.beginPath();g.moveTo(x+w,9);g.lineTo(x+w+2.6,13);g.lineTo(x+w+2.6,H);g.lineTo(x+w,H);g.fill();masonry(g,x,9,w,H-9,rgb,L*1.1,seed*5+2,3.5,tex);masonry(g,x-.9,H*.62,w+1.8,H*.38,rgb,L*1.06,seed*7+3,3.5,tex);
      g.fillStyle=shade(rgb,L*1.36);g.beginPath();g.moveTo(x-.3,9.4);g.lineTo(x+w/2,6.6);g.lineTo(x+w+.3,9.4);g.fill();g.fillRect(x-1.2,H*.62-.9,w+2.4,1);g.fillStyle='rgba(20,16,10,.3)';g.fillRect(x+w-1,9.4,1,H*.62-10.3);g.fillRect(x+w-.1,H*.62+.1,1,H)}
    if(what==='s')arrowSlit(g,len/2,H*.44,7,L,rgb);
    for(const [on,x,d]of[[quoin&1,0,1],[quoin&2,len,-1]])if(on)for(let i=0,y=H;y>0;i++){const h=3.6,w=i%2?4.4:2.8;y-=h;g.fillStyle=shade([206,196,170],L*(.96+wallHash(i,seed)*.12));g.fillRect(d>0?x:x-w,y+.15,w,h-.3);g.fillStyle='rgba(24,19,12,.28)';g.fillRect(d>0?x:x-w,y+h-.55,w,.4)}
    for(let i=0;i<13;i++){const x=len*wallHash(seed+3,i),y=H-foot*1.15*Math.pow(wallHash(seed+4,i),1.6);g.fillStyle=`rgba(${72+i%3*10},${88+i%4*7},44,.2)`;g.beginPath();g.ellipse(x,y,1+wallHash(i,seed)*2.4,.6+wallHash(seed,i+70)*1.1,0,0,7);g.fill()}
    const q=g.createLinearGradient(0,H-5,0,H);q.addColorStop(0,'rgba(12,10,6,0)');q.addColorStop(1,'rgba(12,10,6,.42)');g.fillStyle=q;g.fillRect(0,H-5,len,5);
    const under=g.createLinearGradient(0,0,0,LEDGE+9);under.addColorStop(0,'rgba(12,9,5,.62)');under.addColorStop(LEDGE/(LEDGE+9),'rgba(12,9,5,.5)');under.addColorStop(1,'rgba(12,9,5,0)');g.fillStyle=under;g.fillRect(0,0,len,LEDGE+9);
    const fall=g.createLinearGradient(0,LEDGE,0,H);fall.addColorStop(0,'rgba(255,240,205,.1)');fall.addColorStop(.45,'rgba(255,240,205,0)');fall.addColorStop(1,'rgba(24,20,16,.26)');g.fillStyle=fall;g.fillRect(0,LEDGE,len,H-LEDGE)})}
// The breast wall stands out on a ledge over a row of stone brackets. LEDGE is how far it hangs down the face.
const LEDGE=6.4;
const breastPanel=(kind,l,seed)=>{const rgb=kind==='capital'?[196,183,154]:[170,162,143],L=LIGHTS[l],H=SILL+LEDGE;return fabricOf(`sbreast${kind}|${l}|${seed}`,11,H,(g,tex)=>{
  for(let i=0;i<4;i++){const x=.5+i*2.75;g.fillStyle='rgba(16,12,7,.42)';g.fillRect(x+1.5,SILL+2.6,1.2,LEDGE-3.4);g.fillStyle=shade(rgb,L*.98);g.beginPath();g.moveTo(x,SILL+2.4);g.lineTo(x+1.6,SILL+2.4);g.lineTo(x+1.6,SILL+4.6);g.quadraticCurveTo(x+.8,H,x,SILL+4.6);g.fill();g.fillStyle='rgba(255,244,216,.25)';g.fillRect(x,SILL+2.5,.4,2.4)}
  masonry(g,0,.9,11,SILL-.9,rgb,L,seed*11+4,3.6,tex);g.fillStyle=shade(rgb,L*1.3);g.fillRect(0,0,11,1.05);g.fillStyle='rgba(20,16,10,.3)';g.fillRect(0,1.05,11,.45);
  g.fillStyle=shade(rgb,L*1.16);g.fillRect(0,SILL,11,2.5);g.fillStyle=shade(rgb,L*1.36);g.fillRect(0,SILL,11,.6);g.fillStyle='rgba(20,16,10,.4)';g.fillRect(0,SILL+2,11,.6)})};
const merlonPanel=(kind,l,seed)=>{const rgb=kind==='capital'?[200,187,158]:[174,166,146],L=LIGHTS[l];return fabricOf(`smerlon${kind}|${l}|${seed}`,7.4,MERLON+1.3,(g,tex)=>{
  masonry(g,.4,1.6,6.6,MERLON-.3,rgb,L,seed*19+7,3.1,tex);arrowSlit(g,3.7,4.9,3.2,L,rgb);g.fillStyle='rgba(20,16,10,.35)';g.fillRect(.4,1.6,6.6,.6);g.fillRect(6.2,1.6,.8,MERLON);
  g.fillStyle=shade(rgb,L*1.12);g.fillRect(0,.5,7.4,1.2);g.fillStyle=shade(rgb,L*1.38);g.beginPath();g.moveTo(0,.6);g.lineTo(1.2,0);g.lineTo(6.2,0);g.lineTo(7.4,.6);g.fill()})};
// An unhurt stretch of parapet, ledge, breast wall and merlons in one piece.
const parapetStrip=(kind,len,n,l,seed)=>{const T=MERLON+.6,H=T+SILL+LEDGE;len=Math.round(len);return fabricOf(`sstrip${kind}|${len}|${n}|${l}|${seed}`,len,H,g=>{const b=len/n;
  for(let i=0;i<n;i++){const a=breastPanel(kind,l,(seed+i)%3),m=merlonPanel(kind,l,(seed+i)%2);if(!a||!m)return;g.drawImage(a,i*b,T,b+.05,SILL+LEDGE);g.drawImage(m,(i+.24)*b,0,b*.52,T)}})};
// A trunk of the palisade with its bark, knots and sharpened head; a broken one ends in splinters.
const LOG_H=10;
const logPanel=(l,i,torn)=>fabricOf(`wlog${l}|${i}|${torn}`,3.6,WALL_H.palisade+3.4,(g,tex)=>{const H=WALL_H.palisade+3.4,L=LIGHTS[l]*(.92+i*.08),rgb=[[134,96,58],[118,84,50],[146,108,68]][i%3];g.beginPath();
  if(torn){g.moveTo(0,H);g.lineTo(0,4);g.lineTo(.6,1.4);g.lineTo(1.1,4.4);g.lineTo(1.8,0);g.lineTo(2.3,3.6);g.lineTo(3,1.8);g.lineTo(3.6,5);g.lineTo(3.6,H)}else{g.moveTo(0,H);g.lineTo(0,3.8);g.lineTo(1.7,0);g.lineTo(3.6,3.8);g.lineTo(3.6,H)}g.closePath();g.save();g.clip();
  const q=g.createLinearGradient(0,0,3.6,0);q.addColorStop(0,shade(rgb,L*.78));q.addColorStop(.3,shade(rgb,L*1.3));q.addColorStop(.62,shade(rgb,L));q.addColorStop(1,shade(rgb,L*.42));g.fillStyle=q;g.fillRect(0,0,3.6,H);
  if(tex){g.globalAlpha=.28;g.drawImage(tex,(i*61)%Math.max(1,tex.naturalWidth-40),0,36,tex.naturalHeight,0,0,3.6,H);g.globalAlpha=1}
  for(let k=0;k<5;k++){g.strokeStyle=k%2?'rgba(34,20,9,.42)':'rgba(255,222,164,.16)';g.lineWidth=.16;const x=.5+k*.62;g.beginPath();g.moveTo(x,3);g.bezierCurveTo(x+.4*wallHash(i,k),H*.3,x-.4*wallHash(k,i),H*.6,x+.1,H);g.stroke()}
  for(let k=0;k<2;k++){const x=1+1.5*wallHash(i+3,k),y=8+(H-14)*wallHash(i+5,k);g.fillStyle='rgba(40,23,10,.6)';g.beginPath();g.ellipse(x,y,.42,.7,0,0,7);g.fill();g.strokeStyle='rgba(226,180,120,.35)';g.lineWidth=.14;g.beginPath();g.ellipse(x,y,.62,.95,0,0,7);g.stroke()}
  g.fillStyle=torn?shade([206,164,106],L*1.1):shade([190,150,98],L*1.12);g.beginPath();if(torn){g.rect(0,0,3.6,3)}else{g.moveTo(0,3.8);g.lineTo(1.7,0);g.lineTo(3.6,3.8);g.lineTo(1.8,4.6)}g.globalAlpha=torn?.5:.85;g.fill();g.globalAlpha=1;
  const e=g.createLinearGradient(0,H-6,0,H);e.addColorStop(0,'rgba(20,14,6,0)');e.addColorStop(1,'rgba(20,14,6,.55)');g.fillStyle=e;g.fillRect(0,H-6,3.6,6);g.fillStyle='rgba(84,98,44,.22)';g.fillRect(0,H-3.4*wallHash(i,8)-1,3.6,5);g.restore()});
// Set a painted piece onto the wall between two points, from height z0 to z1.
function setPiece(c,im,p,q,z0,z1,sy=0,sh=1){const f=q[0]<p[0],L=f?q:p,R=f?p:q,w=R[0]-L[0];if(w<.5)return;c.save();c.transform(1,(R[1]-z0*R[2]-L[1]+z0*L[2])/w,0,1,L[0],L[1]-z0*L[2]);c.drawImage(im,0,im.height*sy,im.width,im.height*sh,0,-(z1-z0)*L[2],w+.35,(z1-z0)*L[2]);c.restore()}
// What stands in this stretch: buttresses and slits keep clear of the hanging cloths and the gate.
function wallFeature(kind,w){if(kind==='fort')return w.k%4===1||w.k%4===2?'s':'p';const x=w.mx;return[70,130,270,330].some(q=>Math.abs(q-x)<4)?'b':[90,110,150,170,230,250,290,310].some(q=>Math.abs(q-x)<4)?'p':'s'}
// Flagstones between the outer edge (u=0) and the inner edge (u=1) of the walkway.
function paving(c,w,a,b,ia,ib,H,v){const at=(t,u)=>{const x0=a[0]+(b[0]-a[0])*t,y0=a[1]-H*a[2]+(b[1]-H*b[2]-a[1]+H*a[2])*t,x1=ia[0]+(ib[0]-ia[0])*t,y1=ia[1]-H*ia[2]+(ib[1]-H*ib[2]-ia[1]+H*ia[2])*t;return[x0+(x1-x0)*u,y0+(y1-y0)*u]},box=(t0,t1,u0,u1)=>{const p=at(t0,u0),q=at(t1,u0),r=at(t1,u1),s=at(t0,u1);c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.lineTo(r[0],r[1]);c.lineTo(s[0],s[1]);c.closePath()};
  if(BTF[0]>2.8){const n=Math.max(2,Math.round(w.len/5)),rows=[.24,.5,.76,1];for(const tone of[0,1,2]){c.fillStyle=['rgba(60,50,34,.17)','rgba(255,248,226,.16)','rgba(40,34,24,.34)'][tone];c.beginPath();for(let j=0;j<3;j++)for(let i=0;i<n;i++){const h=wallHash(w.k*3+j,i+5),o=j%2?.5/n:0,t0=Math.max(0,i/n-o),t1=Math.min(1,(i+1)/n-o);if(tone===2){box(t0,t0+.035,rows[j],rows[j+1]);if(j)box(t0,t1,rows[j]-.018,rows[j]+.018)}else if(tone?h>.72:h<.3)box(t0,t1,rows[j],rows[j+1])}c.fill()}}
  const sun=.5+w.nx*.35+w.ny*.35;if(sun<.5){c.fillStyle='rgba(20,17,10,.34)';c.beginPath();box(0,1,.2,.2+(.5-sun)*1.05);c.fill()}
  c.fillStyle='rgba(20,17,10,.22)';c.beginPath();box(0,1,.2,.29);c.fill();c.fillStyle='rgba(255,248,226,.5)';c.beginPath();box(0,1,.955,1);c.fill()}
// A stretch of wall gives way: the top breaks off in blocks that tumble outward, a moment later the foot of it sinks into the rubble. Timber topples trunk by trunk.
function crumble(c,it,kind,light,t,wood,stone){
  const {wall:w,a,b,H}=it;if(Math.abs(b[0]-a[0])<2)return;const n=wood?Math.max(2,Math.round(w.len/3.6)):Math.max(2,Math.round(w.len/8)),l=lightStep(light),at=q=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q],out=(w.front?1:-1);
  for(let i=0;i<n;i++){const h1=wallHash(w.k*5+i,3),h2=wallHash(w.k*5+i,9),p=at(i/n),q=at((i+1)/n),s=p[2],mid=(p[0]+q[0])/2,base=(p[1]+q[1])/2,T=t-h1*.28;
    if(wood){const u=clamp(T/1.05,0,1);if(u>=1)continue;const im=logPanel(l,(i+w.k)%3,0),th=(h2<.5?-1:1)*(.25+h2*.9)*u*u*1.5,z=H*Math.max(.12,1-u*u*.85);c.save();c.translate(mid,base+u*u*5*s*out);c.rotate(th);if(im)c.drawImage(im,-(q[0]-p[0])*.5,-z*s,q[0]-p[0]+.4,z*s);else{c.fillStyle=shade(stone,light);c.fillRect(-(q[0]-p[0])*.5,-z*s,q[0]-p[0],z*s)}c.restore();continue}
    const im=wallPanel(kind,'p',w.len,l,w.k%3,0),cut=.45+h2*.2,lowU=clamp((T-.35)/.95,0,1),topU=clamp(T/.8,0,1);
    if(lowU<1){const z=H*cut*(1-lowU*lowU),u=[p[0],p[1]+lowU*3*s,s],x=[q[0],q[1]+lowU*3*s,q[2]];if(im)setPiece(c,im,u,x,0,z,1-z/H,z/H);else{c.fillStyle=shade(stone,light);quad(c,u[0],u[1],x[0],x[1],x[0],x[1]-z*s,u[0],u[1]-z*s);c.fill()}c.fillStyle=shade([120,106,82],light);quad(c,u[0],u[1]-z*s,x[0],x[1]-z*s,x[0]-1*s,x[1]-(z+1.6+h1*2)*s,u[0]+1*s,u[1]-(z+1+h2*2)*s);c.fill()}
    if(topU<1){const hh=H*(1-cut),W=q[0]-p[0],drop=Math.max(0,topU-.12)/.88,cy=base-(H*cut+hh/2)*s+drop*drop*(H*cut+hh*.3)*s+drop*9*s*out,cx=mid+(h1-.5)*9*s*drop;c.save();c.translate(cx,cy);c.rotate((h2-.5)*2.4*drop*drop+(h1-.5)*.12*topU);
      if(im)c.drawImage(im,im.width*i/n,0,im.width/n,im.height*(1-cut),-W/2,-hh*s/2,W+.3,hh*s);else{c.fillStyle=shade(stone,light);c.fillRect(-W/2,-hh*s/2,W,hh*s)}
      c.fillStyle=shade(snowy()?CAP():[206,190,156],light);c.fillRect(-W/2,-hh*s/2-1.4*s,W,1.6*s);c.restore()}}}
function drawWall(c,B,it,v){
  const {wall:w,a,b,ia,ib,H,broken,parapet}=it,whole=B.seg[it.seg]/B.segHp,kind=B.fortKind,wood=kind==='palisade',stone=wood?[122,86,50]:kind==='capital'?[176,164,140]:[166,158,138];
  // Sun from the upper left: faces turned left are bright, faces turned right fall into shade.
  const light=.78-w.nx*.2+(w.front?.06:-.1),f0=w.front?a:ia,f1=w.front?b:ib,o0=w.front?ia:a,o1=w.front?ib:b;
  if(broken){
    c.fillStyle='rgba(30,26,18,.35)';quad(c,a[0],a[1],b[0],b[1],ib[0],ib[1],ia[0],ia[1]);c.fill();
    const since=B.t-(v?.fell?.[it.seg]??-9)-.1*(w.k%3);if(since>-.3&&since<1.5)crumble(c,it,kind,light,since,wood,stone);
    const plan=wallPlan(kind),near=d=>{const n=plan[(w.k+d+plan.length)%plan.length];return B.seg[segOf(B,n.mx,n.my)]>0};
    // The torn ends of the wall still stand on both sides of the gap, step by step down to the rubble.
    if(Math.abs(b[0]-a[0])>2)for(const [on,p,q]of[[near(-1),a,b],[near(1),b,a]]){if(!on)continue;const l=lightStep(light),steps=wood?3:4;
      for(let i=0;i<steps;i++){const t0=i*(wood?.18:.1),t1=(i+1)*(wood?.18:.1),z=H*(wood?[.7,.42,.2]:[.74,.5,.3,.14])[i]*(.86+.28*wallHash(w.k,i)),u=[p[0]+(q[0]-p[0])*t0,p[1]+(q[1]-p[1])*t0,p[2]],r=[p[0]+(q[0]-p[0])*t1,p[1]+(q[1]-p[1])*t1,p[2]],im=wood?logPanel(l,(i+w.k)%3,1):wallPanel(kind,'p',w.len,l,w.k%2,0);
        if(im)setPiece(c,im,u,r,0,z,wood?0:1-z/H,wood?1:z/H);if(!wood){c.fillStyle=shade(snowy()?CAP():[206,190,156],light);quad(c,u[0],u[1]-z*p[2],r[0],r[1]-z*p[2],r[0],r[1]-(z+1.6)*p[2],u[0],u[1]-(z+2.6)*p[2]);c.fill()}}}
    for(let i=0;i<13;i++){const t=wallHash(w.k,i+11),u=wallHash(w.k,i+23),x=(a[0]+(b[0]-a[0])*t)*(1-u)+(ia[0]+(ib[0]-ia[0])*t)*u,y=(a[1]+(b[1]-a[1])*t)*(1-u)+(ia[1]+(ib[1]-ia[1])*t)*u,z=(1.1+wallHash(w.k,i+37)*2.3)*a[2],rot=(wallHash(i,w.k)-.5)*.9;
      if(wood){c.strokeStyle=shade(stone,i%2?.62:1);c.lineWidth=1.5*a[2];c.beginPath();c.moveTo(x-z*2.2,y);c.lineTo(x+z*2.2,y-z*rot*2);c.stroke();continue}
      c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=shade(stone,.58);c.fillRect(-z,-z*.7,z*2,z*.95);c.fillStyle=shade(stone,i%2?1.12:.94);quad(c,-z,-z*.7,z,-z*.7,z*.62,-z*1.25,-z*.7,-z*1.2);c.fill();c.restore()}
    return;
  }
  // A struck section shivers for a moment.
  const since=B.t-(v?.wallHit?.[it.seg]??-9),jolt=since>=0&&since<.22?Math.sin(since*70)*(1-since/.22)*1.5*a[2]:0;if(jolt){c.save();c.translate(jolt*.6,jolt)}
  if(parapet){drawParapet(c,B,it,light,stone,whole);if(jolt)c.restore();return}
  const h0=H*f0[2],h1=H*f1[2],g0=H*o0[2],g1=H*o1[2],deck=wood?.62:1;
  if(w.front)for(const k of[3.5,7.5,12]){c.fillStyle='rgba(14,16,8,.15)';quad(c,a[0],a[1]-1,b[0],b[1]-1,b[0]+k*b[2],b[1]+k*.52*b[2],a[0]+k*a[2],a[1]+k*.52*a[2]);c.fill()}
  // Walkway first, then the face that turns towards the viewer.
  c.fillStyle=shade(snowy()?[226,232,238]:wood?[139,104,64]:[190,180,156],w.front?.98:.9);quad(c,f0[0],f0[1]-h0*deck,f1[0],f1[1]-h1*deck,o1[0],o1[1]-g1*deck,o0[0],o0[1]-g0*deck);c.fill();if(!wood)paving(c,w,a,b,ia,ib,H,v);
  const face=(p,q,hp,hq,l)=>{c.fillStyle=shade(stone,l);quad(c,p[0],p[1],q[0]+.25,q[1],q[0]+.25,q[1]-hq,p[0],p[1]-hp);c.fill()};
  const tex=WALL_IMAGES?.[wood?'timber':'stone'],paint=(p,q,hp,hq,l)=>{
    if(!wood&&Math.abs(q[0]-p[0])>.8){const flip=q[0]<p[0],tip=kind==='fort'&&w.front?(w.k%4===0?1:w.k%4===3?2:0):0,quoin=flip&&tip?3-tip:tip,im=wallPanel(kind,w.front?wallFeature(kind,w):'in',w.len,lightStep(l),w.k%3,quoin);if(im){setPiece(c,im,p,q,0,H);return}}
    face(p,q,hp,hq,l);
    if(tex?.complete&&tex.naturalWidth&&Math.abs(q[0]-p[0])>.8){const flip=q[0]<p[0],L=flip?q:p,R=flip?p:q,hl=flip?hq:hp,ww=R[0]-L[0],sh=(R[1]-L[1])/ww,px=w.len*(wood?5:6.5),sx=(w.k*px)%Math.max(1,tex.naturalWidth-px);
      c.save();c.transform(1,sh,0,1,L[0],L[1]);c.globalAlpha=wood?.55:.5;c.drawImage(tex,sx,0,px,tex.naturalHeight*(wood?1:.62),0,-hl,ww+.3,hl);c.globalAlpha=clamp((.98-l)*1.1,0,.6);c.fillStyle='#17130c';c.fillRect(0,-hl,ww+.3,hl);c.restore()}
    c.fillStyle='rgba(12,10,6,.22)';quad(c,p[0],p[1],q[0],q[1],q[0],q[1]-hq*.2,p[0],p[1]-hp*.2);c.fill()};
  if(wood){
    // Planks laid across the walkway, from the palisade to its inner edge.
    if(BTF[0]>2){const m=Math.max(3,Math.round(w.len/2.6));c.strokeStyle=snowy()?'rgba(96,120,146,.3)':'rgba(44,26,10,.42)';c.lineWidth=.45*a[2];c.beginPath();for(let i=0;i<m;i++){const t=i/m,q=[a[0]+(b[0]-a[0])*t,a[1]-H*deck*a[2]+(b[1]-H*deck*b[2]-a[1]+H*deck*a[2])*t],u=[ia[0]+(ib[0]-ia[0])*t,ia[1]-H*deck*ia[2]+(ib[1]-H*deck*ib[2]-ia[1]+H*deck*ia[2])*t];c.moveTo(q[0],q[1]);c.lineTo(u[0],u[1])}c.stroke();
      c.strokeStyle=snowy()?'rgba(255,255,255,.8)':'rgba(196,150,96,.7)';c.lineWidth=.8*a[2];c.beginPath();c.moveTo(ia[0],ia[1]-H*deck*ia[2]);c.lineTo(ib[0],ib[1]-H*deck*ib[2]);c.stroke()}
    const outer0=a,outer1=b,n=Math.max(2,Math.round(w.len/3.6));if(!w.front)paint(ia,ib,H*deck*ia[2],H*deck*ib[2],light*.8);
    drawLogs(c,w,a,b,n,H,whole,light,w.front?0:deck*.55);
    if(w.front)logBeam(c,w,a,b,H*.3,light);
    scars(c,w,f0,f1,H*deck,whole,true);if(jolt)c.restore();return;
  }
  paint(f0,f1,h0,h1,light);scars(c,w,f0,f1,H,whole,false,w.front?v?.marks?.[w.k]?.length||0:0);if(w.front)shotHoles(c,v,B,w,f0,f1,light);
  // Pale coping course, then battlements standing on the outer edge.
  c.fillStyle=shade(CAP(),light+.12);quad(c,f0[0],f0[1]-h0,f1[0],f1[1]-h1,f1[0],f1[1]-h1+1.3*f1[2],f0[0],f0[1]-h0+1.3*f0[2]);c.fill();
  if(!w.front)drawParapet(c,B,it,light,stone,whole);if(jolt)c.restore();
}
// Shot holes, cracks and lost stones grow as a section weakens.
const wallHash=(k,i)=>{const x=Math.sin(k*127.1+i*311.7)*43758.5453;return x-Math.floor(x)};
const postHeight=(i,k,whole)=>(1+((i*7+k*5)%5-2)*.018)*(whole<.95&&wallHash(k,i+3)>whole+.12?.52+wallHash(k,i)*.25:1);
// One of six holes: broken edge, lit on the far side, dark in the depth, loose stones in it and cracks running out.
const holeFabric=(k,l)=>fabricOf(`shole${k}|${l}`,20,20,g=>{const L=LIGHTS[l],x=10,y=10,ring=(q,j,dx=0,dy=0)=>{g.beginPath();for(let i=0;i<11;i++){const a=i/11*6.283,u=q*(.74+.5*wallHash(k*7+j,i));i?g.lineTo(x+dx+Math.cos(a)*u,y+dy+Math.sin(a)*u):g.moveTo(x+dx+Math.cos(a)*u,y+dy+Math.sin(a)*u)}g.closePath();g.fill()};
  const dust=g.createRadialGradient(x,y,2,x,y,9.5);dust.addColorStop(0,'rgba(232,222,198,.75)');dust.addColorStop(.55,'rgba(226,216,192,.34)');dust.addColorStop(1,'rgba(226,216,192,0)');g.fillStyle=dust;g.fillRect(0,0,20,20);
  for(let i=0;i<7;i++){const a=i*.9+wallHash(k,i)*.7,u=5+4.4*wallHash(k,i+20),b=a+(wallHash(k,i+40)-.5)*.6;for(const [o,col,w]of[[.25,'rgba(246,238,216,.5)',.3],[0,'rgba(24,19,12,.8)',.42]]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x+Math.cos(a)*3+o,y+Math.sin(a)*3+o);g.lineTo(x+Math.cos(b)*u*.65+o,y+Math.sin(b)*u*.65+o);g.lineTo(x+Math.cos(a)*u+o,y+Math.sin(a)*u+o);g.stroke()}}
  g.fillStyle=shade([226,214,186],L*1.08);ring(4.9,1);g.fillStyle=shade([150,138,112],L);ring(4.1,2,.25,.25);g.fillStyle=shade([196,182,150],L*1.02);ring(3.5,3,.55,.6);g.fillStyle='#2c251a';ring(3.3,3,-.2,-.3);g.fillStyle='#120e09';ring(2.1,4,-.5,-.7);
  for(let i=0;i<4;i++){const u=x-2.4+i*1.5+wallHash(k,i+60)*.5,w=1.3+wallHash(k,i+61),h=.9+wallHash(k,i+62)*.7,d=y+1.9+wallHash(k,i+63)*.9;g.fillStyle='rgba(8,6,3,.6)';g.fillRect(u+.2,d+.2,w,h);g.fillStyle=shade([164,150,122],L);g.fillRect(u,d,w,h);g.fillStyle=shade([222,208,178],L);g.fillRect(u,d,w,.35)}});
function shotHoles(c,v,B,w,p,q,light){const M=v?.marks?.[w.k];if(!M)return 0;const flip=q[0]<p[0],dx=q[0]-p[0];if(Math.abs(dx)<1)return M.length;const fl=clamp(Math.abs(dx)/(w.len*p[2]),.25,1.35),slope=(q[1]-p[1])/dx;
  for(const m of M){const im=holeFabric(m.s,lightStep(light));if(!im)continue;const t=m.t,s=p[2]+(q[2]-p[2])*t,x=p[0]+dx*t,y=p[1]+(q[1]-p[1])*t-m.z*s,u=m.R*2.35*s*Math.min(1,.55+(B.t-m.at)*9);c.save();c.transform(fl,slope*fl,0,1,x,y);c.drawImage(im,-u,-u,u*2,u*2);c.restore()}return M.length}
function scars(c,w,p,q,H,whole,wood,hits=0){
  if(whole>=.99)return;const n=Math.max(0,Math.round((1-whole)*w.len*(wood?.42:.3))-hits*2);
  for(let i=0;i<n;i++){const t=.06+.88*wallHash(w.k,i),z=H*(.14+.72*wallHash(w.k,i+40)),s=p[2]+(q[2]-p[2])*t,x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t-z*s,R=(1.2+2*wallHash(w.k,i+80))*s*(1.25-whole*.6),fl=clamp(Math.abs(q[0]-p[0])/(w.len*s),.25,1);
    c.fillStyle=wood?'rgba(24,14,7,.75)':'rgba(38,32,24,.72)';c.beginPath();for(let k=0;k<7;k++){const a=k*.9,u=R*(.7+.5*wallHash(i,k));k?c.lineTo(x+Math.cos(a)*u*fl,y+Math.sin(a)*u):c.moveTo(x+u*fl,y)}c.closePath();c.fill();
    c.strokeStyle=wood?'rgba(214,166,104,.6)':'rgba(240,230,204,.6)';c.lineWidth=.35*s;c.beginPath();c.arc(x,y+.2*s,R*.85*fl,.3,2.4);c.stroke();
    if(!wood&&i%2){c.strokeStyle='rgba(30,25,18,.6)';c.lineWidth=.3*s;c.beginPath();c.moveTo(x,y);c.lineTo(x+(wallHash(i,1)-.5)*5*s*fl,y+R*1.6);c.lineTo(x+(wallHash(i,2)-.5)*7*s*fl,y+R*3);c.stroke()}}
}
function drawLogs(c,w,a,b,n,H,whole,light,from){
  for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,p=[a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0,a[2]+(b[2]-a[2])*t0],q=[a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1,a[2]+(b[2]-a[2])*t1],k=postHeight(i,w.k,whole),z=H*k+3.4,torn=k<.9,base=H*from;if(z<=base+4)continue;const im=logPanel(lightStep(light*(.76+.24*whole)),(i+w.k)%3,torn?1:0);
    if(im)setPiece(c,im,p,q,base,z,0,1-base/z);else{c.fillStyle=shade([122,86,50],light);quad(c,p[0],p[1]-base*p[2],q[0],q[1]-base*q[2],q[0],q[1]-z*q[2],p[0],p[1]-z*p[2]);c.fill()}}}
// A squared beam pegged across the trunks, with rope at the joints.
function logBeam(c,w,a,b,z,light){const top=snowy()?[240,245,249]:[168,126,80];c.fillStyle='rgba(18,10,4,.4)';quad(c,a[0],a[1]-(z-.9)*a[2],b[0],b[1]-(z-.9)*b[2],b[0],b[1]-z*b[2],a[0],a[1]-z*a[2]);c.fill();c.fillStyle=shade([104,72,42],light);quad(c,a[0],a[1]-z*a[2],b[0],b[1]-z*b[2],b[0],b[1]-(z+1.9)*b[2],a[0],a[1]-(z+1.9)*a[2]);c.fill();c.fillStyle=shade(top,light);quad(c,a[0],a[1]-(z+1.4)*a[2],b[0],b[1]-(z+1.4)*b[2],b[0],b[1]-(z+1.9)*b[2],a[0],a[1]-(z+1.9)*a[2]);c.fill();
  if(w.k%2){const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,s=a[2],f=clamp(Math.abs(b[0]-a[0])/(w.len*s),.2,1);c.strokeStyle=shade([196,172,120],light);c.lineWidth=.5*s;c.beginPath();for(const d of[-.7,0,.7]){c.moveTo(x+(d-.5)*s*f,y-(z-.5)*s);c.lineTo(x+(d+.5)*s*f,y-(z+2.4)*s)}c.stroke()}}
// The breast-high wall on the outer edge with its merlons; a palisade simply rises above the walkway.
function drawParapet(c,B,it,light,stone,whole){
  const {wall:w,a,b,ia,ib,H}=it,at=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];
  if(B.fortKind==='palisade'){const n=Math.max(2,Math.round(w.len/3.6)),deck=.62;
    drawLogs(c,w,a,b,n,H,whole,light,deck-.1);logBeam(c,w,a,b,H*.7,light);return}
  const thick=.2,top=shade(CAP(),light+.12),side=shade(stone,light+.05),guns=B.regs.filter(r=>r.gar&&r.n&&isGun(r.type)).flatMap(r=>r.men.filter(m=>m.alive&&m.crew)),
    // one block of the parapet from t0 to t1, between two heights above the walkway
    block=(t0,t1,z0,z1)=>{const p=at(a,b,t0),q=at(a,b,t1),u=at(ia,ib,t0),v=at(ia,ib,t1),pi=[p[0]+(u[0]-p[0])*thick,p[1]+(u[1]-p[1])*thick],qi=[q[0]+(v[0]-q[0])*thick,q[1]+(v[1]-q[1])*thick],P0=w.front?p:pi,Q0=w.front?q:qi,lo=(H+z0),hi=(H+z1);
      c.fillStyle=top;quad(c,p[0],p[1]-hi*p[2],q[0],q[1]-hi*q[2],qi[0],qi[1]-hi*q[2],pi[0],pi[1]-hi*p[2]);c.fill();
      const l=lightStep(light+.05),up=z0>0,im=up?merlonPanel(B.fortKind,l,w.k%2):breastPanel(B.fortKind,l,w.k%3),A=[P0[0],P0[1],p[2]],Z=[Q0[0],Q0[1],q[2]];
      if(!im){c.fillStyle=side;quad(c,P0[0],P0[1]-lo*p[2],Q0[0]+.2,Q0[1]-lo*q[2],Q0[0]+.2,Q0[1]-hi*q[2],P0[0],P0[1]-hi*p[2]);c.fill();return}
      if(up)setPiece(c,im,A,Z,lo,hi+.6);else{const all=SILL+LEDGE,d=w.front?LEDGE:0;setPiece(c,im,A,Z,lo-d,hi,z1<SILL?0:0,z1<SILL?1:(SILL+d)/all)}};
  const n=Math.max(1,Math.round(w.len/11)),there=i=>whole>.95||wallHash(w.k,i+7)<whole+.15,mount=t=>{const x=w.a[0]+(w.b[0]-w.a[0])*t,y=w.a[1]+(w.b[1]-w.a[1])*t;return guns.some(g=>Math.hypot(g.x-x,g.y-y)<13)};
  const strip=whole>.95&&!(Math.abs(w.nx)>.8&&B.fortKind==='capital')&&!Array.from({length:n},(_,i)=>mount((i+.5)/n)).some(Boolean)&&parapetStrip(B.fortKind,w.len,n,lightStep(light+.05),w.k%3);
  if(strip){const pi=at(a,ia,thick),qi=at(b,ib,thick),lid=(t0,t1,z)=>{const p=at(a,b,t0),q=at(a,b,t1),u=at(pi,qi,t0),v=at(pi,qi,t1);z+=H;c.moveTo(p[0],p[1]-z*p[2]);c.lineTo(q[0],q[1]-z*q[2]);c.lineTo(v[0],v[1]-z*q[2]);c.lineTo(u[0],u[1]-z*p[2]);c.closePath()};
    c.fillStyle=top;c.beginPath();lid(0,1,SILL);for(let i=0;i<n;i++)lid((i+.24)/n,(i+.76)/n,SILL+MERLON);c.fill();const all=MERLON+.6+SILL+LEDGE,d=w.front?LEDGE:0;setPiece(c,strip,w.front?a:[pi[0],pi[1],a[2]],w.front?b:[qi[0],qi[1],b[2]],H-d,H+SILL+MERLON+.6,0,(all-LEDGE+d)/all);return}
  if(Math.abs(w.nx)>.8&&B.fortKind==='capital'){const far=a[1]<b[1],T=.24,bx=(t0,t1,z0,z1,cap)=>{if(!far){const q=1-t0;t0=1-t1;t1=q}const A=far?a:b,Z=far?b:a,iA=far?ia:ib,iZ=far?ib:ia,p=at(A,Z,t0),q=at(A,Z,t1),u=at(iA,iZ,t0),x=at(iA,iZ,t1),pi=[p[0]+(u[0]-p[0])*T,p[1]+(u[1]-p[1])*T],qi=[q[0]+(x[0]-q[0])*T,q[1]+(x[1]-q[1])*T],lo=H+z0,hi=H+z1;
      c.fillStyle=shade(stone,w.nx>0?1.02:.6);quad(c,pi[0],pi[1]-lo*p[2],qi[0],qi[1]-lo*q[2],qi[0],qi[1]-hi*q[2],pi[0],pi[1]-hi*p[2]);c.fill();c.fillStyle=shade(stone,w.nx>0?.62:1.04);quad(c,p[0],p[1]-lo*p[2],q[0],q[1]-lo*q[2],q[0],q[1]-hi*q[2],p[0],p[1]-hi*p[2]);c.fill();
      c.fillStyle=top;quad(c,p[0],p[1]-hi*p[2],q[0],q[1]-hi*q[2],qi[0],qi[1]-hi*q[2],pi[0],pi[1]-hi*p[2]);c.fill();if(cap){c.fillStyle=shade(stone,.82);quad(c,q[0],q[1]-lo*q[2],qi[0],qi[1]-lo*q[2],qi[0],qi[1]-hi*q[2],q[0],q[1]-hi*q[2]);c.fill();c.fillStyle='rgba(20,16,10,.3)';quad(c,q[0],q[1]-lo*q[2],qi[0],qi[1]-lo*q[2],qi[0],qi[1]-(lo+1)*q[2],q[0],q[1]-(lo+1)*q[2]);c.fill()}};
    for(let i=0;i<n;i++){const id=far?i:n-1-i,low=SILL*(there(id+20)?1:.45);bx(i/n,(i+1)/n,0,low,i===n-1);if(there(id))bx((i+.24)/n,(i+.76)/n,low,low+MERLON,true)}return}
  for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,m=(t0+t1)/2,low=mount(m)?SILL*.35:SILL*(there(i+20)?1:.45);block(t0,t1,0,low);
    if(!mount(m)&&there(i))block(t0+.24/n,t0+.76/n,low,low+MERLON)}
}
const towerFabric=(kind,rad,h,roof,down)=>{const wood=kind==='palisade',H=(down?h*.42:h)+(roof&&!down?rad*2.1:3)+6,W=rad*PHX*2.9,rgb=wood?[132,96,58]:kind==='capital'?[190,177,150]:[166,158,140];return fabricOf(`${wood?'w':'s'}tower${kind}|${rad}|${h}|${roof}|${down}`,W,H+rad*.5,(g,tex)=>{
  const R=rad*PHX,e=R*.36,x=W/2,y=H,T=down?h*.42:h,body=(r,y0,y1,l=1)=>{g.beginPath();g.moveTo(x-r,y-y1);g.lineTo(x-r,y-y0);g.ellipse(x,y-y0,r,r*.36,0,Math.PI,0,true);g.lineTo(x+r,y-y1);g.closePath();g.fillStyle=shade(rgb,l);g.fill()};
  // courses that run round the tower
  const drum=(r,y0,y1,c0)=>{body(r,y0,y1,.6);const rows=Math.max(1,Math.round((y1-y0)/c0)),rh=(y1-y0)/rows,n=wood?13:11;for(let i=0;i<rows;i++)for(let k=0;k<n;k++){const a0=Math.PI*(1-(k+(i%2?.5:0)-(i%2?.5:0))/n),off=i%2?.5/n:0,u0=Math.max(0,k/n-off),u1=Math.min(1,(k+1)/n-(k===n-1?0:off)),A0=Math.PI*(1-u0),A1=Math.PI*(1-u1),m=(u0+u1)/2,l=(.62+.62*Math.pow(Math.max(0,Math.cos((m-.27)*2.1)),1.4))*(.93+wallHash(i+3,k)*.15),z=y0+i*rh;void a0;
      g.fillStyle=shade(rgb,l);g.beginPath();const X0=x+Math.cos(A0)*r,X1=x+Math.cos(A1)*r,Y0=Math.sin(A0)*r*.36,Y1=Math.sin(A1)*r*.36,j=wood?0:.14;g.moveTo(X0+j,y-z+Y0-j);g.lineTo(X1-j,y-z+Y1-j);g.lineTo(X1-j,y-z-rh+Y1+j);g.lineTo(X0+j,y-z-rh+Y0+j);g.fill();if(!wood){g.fillStyle='rgba(255,246,220,.16)';g.beginPath();g.moveTo(X0+j,y-z-rh+Y0+j);g.lineTo(X1-j,y-z-rh+Y1+j);g.lineTo(X1-j,y-z-rh+Y1+j+.35);g.lineTo(X0+j,y-z-rh+Y0+j+.35);g.fill()}}
    g.save();g.beginPath();g.moveTo(x-r,y-y1);g.lineTo(x-r,y-y0);g.ellipse(x,y-y0,r,r*.36,0,Math.PI,0,true);g.lineTo(x+r,y-y1);g.closePath();g.clip();if(tex){g.globalAlpha=.24;g.drawImage(tex,0,0,tex.naturalWidth*.4,tex.naturalHeight*.6,x-r,y-y1,r*2,y1-y0+r*.4);g.globalAlpha=1}g.restore()};
  drum(R*1.1,0,T*.14,3.4);g.strokeStyle=shade(rgb,1.25);g.lineWidth=.8;g.beginPath();g.ellipse(x,y-T*.14,R*1.09,e*1.09,0,Math.PI,0,true);g.stroke();drum(R,T*.14,T,wood?12:3.6);
  if(wood){g.strokeStyle='#4b3018';g.lineWidth=1.5;for(const z of[.36,.7]){g.beginPath();g.ellipse(x,y-T*z,R*1.02,e*1.02,0,Math.PI,0,true);g.stroke()}}
  for(const [u,z]of[[-.32,.6],[.34,.6],[0,.36]])if(!down)arrowSlit(g,x+R*u,y-T*z+e*Math.sqrt(1-u*u),5,.95,rgb);
  for(let i=0;i<10;i++){g.fillStyle='rgba(78,94,44,.2)';const u=(wallHash(i,4)-.5)*1.7;g.beginPath();g.ellipse(x+R*u,y+e*Math.sqrt(Math.max(0,1-u*u))-1-3*wallHash(i,9),1.8,1,0,0,7);g.fill()}
  if(down){g.fillStyle=shade(rgb,.45);g.beginPath();g.ellipse(x,y-T,R,e,0,0,7);g.fill();for(let i=0;i<9;i++){const a=Math.PI*(i+.5)/9,w=R*.3,h=1.5+5*wallHash(i,rad);g.fillStyle=shade(rgb,.8+.3*wallHash(i,2));g.beginPath();g.moveTo(x-Math.cos(a)*R-w/2,y-T+Math.sin(a)*e+.4);g.lineTo(x-Math.cos(a)*R-w*.3,y-T+Math.sin(a)*e-h);g.lineTo(x-Math.cos(a)*R+w*.2,y-T+Math.sin(a)*e-h*.7);g.lineTo(x-Math.cos(a)*R+w/2,y-T+Math.sin(a)*e+.4);g.fill()}return}
  // The head of the tower stands out on brackets.
  const r2=R*1.17,e2=r2*.36,top=y-T;for(let i=0;i<9;i++){const a=Math.PI*(.06+i*.11),X=x-Math.cos(a)*R*1.04,Y=top+Math.sin(a)*e*1.04;g.fillStyle='rgba(16,12,7,.4)';g.fillRect(X+.7,Y+.4,1,3.2);g.fillStyle=shade(rgb,.98-.3*(i/9));g.beginPath();g.moveTo(X-.8,Y);g.lineTo(X+.8,Y);g.lineTo(X+.8,Y+2);g.quadraticCurveTo(X,Y+4.4,X-.8,Y+2);g.fill()}
  if(roof){drum(r2,T,T+3.6,3.6);const t2=top-3.6,rh=R*1.85,ro=r2*1.1;const rg=g.createLinearGradient(x-ro,0,x+ro,0);const R4=snowy()?['#c9d5de','#fbfdff','#dbe4eb','#8b9cab']:['#56636f','#8b9ba8','#5a6874','#232b32'];[0,.32,.6,1].forEach((k,i)=>rg.addColorStop(k,R4[i]));g.fillStyle=rg;g.beginPath();g.moveTo(x-ro,t2);g.quadraticCurveTo(x-ro*.42,t2-rh*.42,x,t2-rh);g.quadraticCurveTo(x+ro*.42,t2-rh*.42,x+ro,t2);g.ellipse(x,t2,ro,ro*.36,0,0,Math.PI);g.closePath();g.fill();g.save();g.clip();
    for(let i=1;i<11;i++){const k=1-i/11,w=ro*(k*.62+k*k*.38),Y=t2-rh*(1-k)*.99;g.strokeStyle='rgba(18,24,30,.5)';g.lineWidth=.3;g.beginPath();g.ellipse(x,Y,w,w*.36,0,0,Math.PI);g.stroke();for(let j=0;j<12;j++){const a=Math.PI*(j+(i%2)*.5)/12;g.beginPath();g.moveTo(x+Math.cos(a)*w,Y+Math.sin(a)*w*.36);g.lineTo(x+Math.cos(a)*w*1.06,Y+Math.sin(a)*w*.38+rh/12);g.stroke()}}g.restore();
    g.fillStyle='rgba(16,12,7,.4)';g.beginPath();g.ellipse(x,t2+.5,ro,ro*.36,0,0,Math.PI);g.ellipse(x,t2-.6,ro,ro*.36,0,Math.PI,0,true);g.fill();g.fillStyle='#e2bd58';g.beginPath();g.arc(x,t2-rh,.9,0,7);g.fill()}
  else{g.fillStyle=shade(rgb,1.02);g.beginPath();g.ellipse(x,top,r2,e2,0,0,7);g.fill();g.fillStyle=shade(rgb,.5);g.beginPath();g.ellipse(x,top,r2*.84,e2*.84,0,0,7);g.fill();for(let i=0;i<7;i++){const a=-Math.PI*(.07+i*.143),X=x+Math.cos(a)*r2*.92,Y=top+Math.sin(a)*e2*.92;g.fillStyle=shade(rgb,.72);g.fillRect(X-1,Y-3.4,2,3.4)}
    for(let i=0;i<6;i++){const a=Math.PI*(.08+i*.168),X=x-Math.cos(a)*r2*.97,Y=top+Math.sin(a)*e2*.97,w=2.3*Math.max(.5,Math.sin(a));g.fillStyle=shade(rgb,1.12-.5*i/6);g.fillRect(X-w/2,Y-4,w,4.4);g.fillStyle=shade(rgb,1.4-.5*i/6);g.fillRect(X-w/2-.2,Y-4.4,w+.4,.8)}}})};
function drawTower(c,B,t,N,time){
  const down=B.seg[segOf(B,t.x,t.y)]<=0&&!(B.fortKind==='fort'),[x,y,s]=t.q,R=t.rad*s*PHX,h=t.h*s*(down?.42:1),e=R*.36,im=towerFabric(B.fortKind,t.rad,t.h,!!t.roof,down);
  for(const k of[1,.78,.56]){c.fillStyle='rgba(14,16,8,.14)';c.beginPath();c.ellipse(x+R*.9*k,y+e*.3,R*1.9*k,e*1.3*k,-.06,0,7);c.fill()}
  if(B.fortKind==='capital'&&!down&&t.y>200&&t.x<300&&B.seg[segOf(B,t.x+t.rad+8,t.y)]>0&&t.x!==181){const H=WALL_H.capital*s,W=R*1.5,q=c.createLinearGradient(x+R*.9,0,x+R*.9+W,0);q.addColorStop(0,'rgba(14,11,6,.46)');q.addColorStop(.55,'rgba(14,11,6,.3)');q.addColorStop(1,'rgba(14,11,6,0)');c.fillStyle=q;quad(c,x+R*.9,y,x+R*.9+W,y,x+R*.9+W*.8,y-H*.95,x+R*.9,y-H*.95);c.fill()}
  if(im){const H=(down?t.h*.42:t.h)+(t.roof&&!down?t.rad*2.1:3)+6,W=t.rad*PHX*2.9;c.drawImage(im,x-W*s/2,y-H*s,W*s,(H+t.rad*.5)*s)}
  else{c.fillStyle='#a69a84';c.fillRect(x-R,y-h,R*2,h)}
  const top=y-h-(t.roof&&!down?R*1.85+3.6*s:0);
  if(!down){const k=t.flag?2.7:2.2;c.save();c.translate(x-2*k*s,top+1);c.scale(k*s,k*s);FLAG_TEAR=wallTear(B,t.x,t.y);drawBattleFlag(c,N,false,time,t.x,.5);FLAG_TEAR=0;c.restore()}
}
// The gate: dressed stones round the arch, oak doors with iron straps and studs, and the arms of the crown above.
const gateFabric=(kind,w,h,N,open)=>fabricOf(`${kind==='palisade'?'w':'s'}gate${kind}|${N.name}|${open}`,w*PHX*1.6,h*1.42,g=>{const W=w*PHX,x=W*.8,y=h*1.42,sp=y-h*.6,wood=kind==='palisade',arch=(r,b=0)=>{g.beginPath();g.moveTo(x-r,y-b);g.lineTo(x-r,sp);if(wood){g.lineTo(x-r,sp-r*.6);g.lineTo(x+r,sp-r*.6)}else g.arc(x,sp,r,Math.PI,0);g.lineTo(x+r,y-b);g.closePath()};
  if(wood){for(const d of[-1,1]){g.fillStyle='#6f4a28';g.fillRect(x+d*W*.6-1.6,sp-W*.42,3.2,y-sp+W*.42);g.fillStyle='rgba(255,220,160,.22)';g.fillRect(x+d*W*.6-1.6,sp-W*.42,1,y-sp+W*.42)}g.fillStyle='#7d5630';g.fillRect(x-W*.74,sp-W*.42,W*1.48,2.8);g.fillStyle='rgba(255,220,160,.25)';g.fillRect(x-W*.74,sp-W*.42,W*1.48,.8)}
  else{g.fillStyle='#6d6350';arch(W*.68);g.fill();const n=11;for(let i=0;i<n;i++){const a0=Math.PI+Math.PI*i/n+.02,a1=Math.PI+Math.PI*(i+1)/n-.02,key=i===5,o=key?W*.76:W*.675;g.fillStyle=shade([208,195,165],.8+.24*wallHash(i,3));g.beginPath();g.arc(x,sp,o,a0,a1);g.arc(x,sp,W*.5,a1,a0,true);g.closePath();g.fill()}
    for(let i=0;i<5;i++)for(const d of[-1,1]){const hh=(y-sp)/5,ww=i%2?W*.21:W*.175;g.fillStyle=shade([208,195,165],(d<0?1:.8)*(.88+.18*wallHash(i,d+5)));g.fillRect(d<0?x-W*.5-ww:x+W*.5,y-(i+1)*hh+.15,ww,hh-.3)}}
  g.save();arch(W*.5);g.clip();g.fillStyle=open?'#120c07':'#4e341e';g.fillRect(0,0,W*2,y);
  const leaf=(x0,x1)=>{const n=4;for(let i=0;i<n;i++){g.fillStyle=['#5d3f24','#543820','#664629','#4d331d'][i%4];g.fillRect(x0+(x1-x0)*i/n+.12,0,(x1-x0)/n-.24,y);g.fillStyle='rgba(255,214,150,.12)';g.fillRect(x0+(x1-x0)*i/n+.12,0,.4,y)}for(const z of[.2,.5,.8]){const Y=y-h*z;g.fillStyle='#23211f';g.fillRect(x0,Y-.8,x1-x0,1.6);g.fillStyle='rgba(210,214,220,.35)';g.fillRect(x0,Y-.8,x1-x0,.4);g.fillStyle='#9a958a';for(let i=0;i<4;i++){g.beginPath();g.arc(x0+(x1-x0)*(i+.5)/4,Y,.36,0,7);g.fill()}}};
  if(open){leaf(x-W*.5,x-W*.36);leaf(x+W*.36,x+W*.5)}else{leaf(x-W*.5,x-.2);leaf(x+.2,x+W*.5);g.strokeStyle='#b89a5a';g.lineWidth=.5;for(const d of[-1,1]){g.beginPath();g.arc(x+d*1.9,y-h*.38,.9,0,7);g.stroke()}}
  const q=g.createLinearGradient(0,sp-W*.5,0,sp+3);q.addColorStop(0,'rgba(8,5,2,.7)');q.addColorStop(1,'rgba(8,5,2,0)');g.fillStyle=q;g.fillRect(0,0,W*2,sp+3);g.restore();
  // the arms of the crown
  const S=W*.17,Y=wood?sp-W*.36:sp-W*.78;g.fillStyle='#d6b45a';g.beginPath();g.moveTo(x-S*1.2,Y-S*1.2);g.lineTo(x+S*1.2,Y-S*1.2);g.lineTo(x+S*1.2,Y+S*.3);g.quadraticCurveTo(x+S*.9,Y+S*1.3,x,Y+S*1.8);g.quadraticCurveTo(x-S*.9,Y+S*1.3,x-S*1.2,Y+S*.3);g.fill();g.save();g.beginPath();g.moveTo(x-S*.9,Y-S*.9);g.lineTo(x+S*.9,Y-S*.9);g.lineTo(x+S*.9,Y+S*.25);g.quadraticCurveTo(x+S*.7,Y+S*1,x,Y+S*1.4);g.quadraticCurveTo(x-S*.7,Y+S*1,x-S*.9,Y+S*.25);g.clip();g.fillStyle=N.col;g.fillRect(x-S,Y-S,S*2,S*3);g.fillStyle=N.col2;g.fillRect(x-S*.28,Y-S,S*.56,S*3);g.restore()});
function drawGate(c,B,g,N){
  if(B.seg[segOf(B,g.x-1,g.y)]<=0||B.seg[segOf(B,g.x+1,g.y)]<=0)return;const [x,y,s]=P(g.x,g.y),w=g.w*s*PHX,h=g.h*s;
  // The defenders' own troops go in and out here: the doors stand open while they pass.
  const open=B.player===1&&B.regs.some(r=>r.side===1&&r.n&&r.moving&&!r.broken&&Math.hypot(r.x-g.x,r.y-g.y)<46),im=gateFabric(B.fortKind,g.w,g.h,N||{name:'-',col:'#456',col2:'#ddd'},open);
  if(im)c.drawImage(im,x-w*.8,y-h*1.42,w*1.6,h*1.42);
}
// Garrison on the ramparts stands on the walkway, not behind the wall.
const deckH=B=>WALL_H[B.fortKind]*(B.fortKind==='palisade'?.62:1);
function rampart(B,r,m){if(!B.fortKind)return 0;if(m.high>0)return deckH(B)*(m.high*m.high*(3-2*m.high));
  return r.gar&&isGun(r.type)&&B.fortKind!=='palisade'&&nearWall(B,m.x,m.y)&&B.seg[segOf(B,m.x,m.y)]>0?deckH(B):0}
// The meadow continues beyond the playable field: the bare ground repeats, mirrored, to both sides.
function drawSkirt(c,v,left,right){
  if(!v.skirt)return;const kx=v.skirt.width/FW,ky=v.skirt.height/FH;
  for(let y=0;y<FH;y+=10){const a=P2(y),b=P2(y+10),w=FW*(a[1]+b[1])/2*PHX,h=b[0]-a[0]+.8;
    for(let i=1;i<=4;i++)for(const side of[-1,1]){const x=FW/2-w/2+side*i*w;if(x>right||x+w<left)continue;
      if(i%2){c.save();c.translate(x+w,0);c.scale(-1,1);c.drawImage(v.skirt,0,y*ky,FW*kx,10*ky,-.4,a[0],w+.8,h);c.restore()}
      else c.drawImage(v.skirt,0,y*ky,FW*kx,10*ky,x-.4,a[0],w+.8,h)}}
}
// Close to the ground: blades of grass, pebbles and small flowers, always in the same places.
function drawMeadow(c,v,L,Tp,vw,vh,alpha){
  const a=UP(L,Math.max(0,Tp)),b=UP(L+vw,Tp+vh),a2=UP(L+vw,Math.max(0,Tp)),b2=UP(L,Tp+vh),G=6.5,x0=Math.floor(Math.min(a.x,b2.x)/G)-1,x1=Math.ceil(Math.max(a2.x,b.x)/G)+1,y0=Math.max(0,Math.floor(a.y/G)-1),y1=Math.min(Math.ceil(FH/G),Math.ceil(b.y/G)+1),dry=v.o.terrain==='hills',far=vw>120,snow=v.o.winter,cols=snow?['#a89a6c','#bcb189','#8d8a78']:dry?['#8c8450','#a49a62','#6f6b3d']:v.o.terrain==='forest'?['#5c7238','#7a8d4a','#46592c']:['#6d7f3c','#8a9650','#55692f'];
  c.lineCap='round';const blades=[[],[],[]],stones=[],bloom=[];
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const h=Math.abs(Math.sin(i*127.1+j*311.7)*43758.5453)%1,h2=Math.abs(Math.sin(i*269.5+j*183.3)*24634.6345)%1;if(far&&h<.4||snow&&h<.56)continue;const x=(i+h)*G,y=(j+h2)*G;if(v.o.river&&Math.abs(y-300)<32)continue;if(Math.abs(x-200)<13&&h<.8)continue;
    const q=P(x,y);if(h<.8)blades[Math.floor(h2*2.999)].push([q[0],q[1],q[2]*(.7+h2*.8),h]);else if(h<.93)stones.push([q[0],q[1],q[2]*(.35+h2*.55)]);else if(!dry&&!snow)bloom.push([q[0],q[1],q[2],h2])}
  c.globalAlpha=alpha*.75;for(let k=0;k<3;k++){c.strokeStyle=cols[k];c.lineWidth=.32;c.beginPath();for(const [x,y,s,h]of blades[k]){for(let n=-2;n<=2;n++){c.moveTo(x+n*.42*s,y);c.quadraticCurveTo(x+n*.5*s,y-1.5*s,x+n*(.85+h*.4)*s+h*.5,y-(3.1-Math.abs(n)*.5)*s)}}c.stroke()}
  c.fillStyle='rgba(30,28,16,.35)';c.beginPath();for(const [x,y,s]of stones){c.moveTo(x+1.3*s,y+.25*s);c.ellipse(x+.25*s,y+.25*s,1.25*s,.7*s,0,0,7)}c.fill();c.fillStyle='#a39c88';c.beginPath();for(const [x,y,s]of stones){c.moveTo(x+s,y);c.ellipse(x,y,s,.62*s,0,0,7)}c.fill();
  for(const [x,y,s,h]of bloom){c.fillStyle=h<.4?'#e9e2c8':h<.7?'#d9b64a':'#b9493f';for(let n=0;n<3;n++){c.beginPath();c.arc(x+(n-1)*1.1*s,y-(1.4+(n%2)*.8)*s,.42*s,0,7);c.fill()}}
  c.globalAlpha=1;
}
/*__AIR__*/
function P2(y){const u=(FH-y)/FH;return[FH*(1-(1+PK)*u/(1+PK*u)),1/(1+PK*u)]}
// Falling snow, near and far, over the whole picture; light enough to fight by.
function drawSnowfall(c,v){if(v.calm)return;const T=v.B.t+performance.now()*.00012,W=bcv.width,H=bcv.height,n=v.low?34:80,u=Math.min(2,devicePixelRatio||1);c.setTransform(1,0,0,1,0,0);c.fillStyle='#fff';
  for(const [from,to,r,sp,al]of[[0,n*.55,1,34,.5],[n*.55,n*.88,1.7,58,.65],[n*.88,n,2.7,92,.55]]){c.globalAlpha=al;c.beginPath();for(let i=Math.ceil(from);i<to;i++){const h=wallHash(i,3),x=((h*W+Math.sin(T*.9+i)*16*u+T*9*u)%W+W)%W,y=((wallHash(i,8)*H+T*sp*u*(.8+h*.4))%(H+20))-10,q=r*u*(.8+h*.5);c.moveTo(x+q,y);c.arc(x,y,q,0,6.3)}c.fill()}c.globalAlpha=1}
// One piece of the breastwork: an earth bank held by wicker baskets, sandbags on top, sharpened stakes towards the enemy.
function drawBank(c,i,w,x,y,s){
  const W=w*s*PHX*.5,h=k=>wallHash(i*3+k,17),snow=snowy();c.save();c.translate(x,y);
  c.fillStyle='rgba(18,14,7,.34)';c.beginPath();c.ellipse(0,1.5*s,W*1.25,3.2*s,0,0,7);c.fill();
  c.fillStyle='#6d5433';c.beginPath();c.moveTo(-W*1.15,2.4*s);c.quadraticCurveTo(-W,-5*s,-W*.3,-6.2*s-h(1)*s);c.quadraticCurveTo(W*.7,-6.6*s,W*1.15,2.4*s);c.closePath();c.fill();
  c.fillStyle=snow?'#e9eff4':'#8d7046';c.beginPath();c.moveTo(-W*1.05,-1*s);c.quadraticCurveTo(-W*.9,-5.4*s,-W*.3,-6.6*s-h(1)*s);c.quadraticCurveTo(W*.7,-7*s,W*1.05,-1*s);c.quadraticCurveTo(0,-4.4*s,-W*1.05,-1*s);c.fill();
  if(i%2){const b=W*.62,t=-8.6*s;c.fillStyle='#8a6a3c';c.fillRect(-b,t,b*2,10*s);c.fillStyle='rgba(30,18,6,.3)';c.fillRect(b*.25,t,b*.75,10*s);c.strokeStyle='rgba(54,34,14,.7)';c.lineWidth=.5*s;c.beginPath();for(let k=1;k<6;k++){c.moveTo(-b,t+k*1.75*s);c.lineTo(b,t+k*1.75*s+(k%2?.4:-.4)*s)}for(let k=0;k<5;k++){const u=-b+b*2*(k+.5)/5;c.moveTo(u,t-1*s);c.lineTo(u,t+10*s)}c.stroke();c.fillStyle=snow?'#eef3f7':'#a58757';c.beginPath();c.ellipse(0,t,b,1.5*s,0,0,7);c.fill()}
  else for(const [u,v]of[[-.5,-6.6],[.45,-6.8],[0,-8.6]]){c.fillStyle='rgba(20,14,6,.35)';c.beginPath();c.ellipse(W*u,(v+.7)*s,W*.52,1.7*s,0,0,7);c.fill();c.fillStyle=snow?'#e3e6e4':['#c3ad7c','#b59f6e'][u>0?1:0];c.beginPath();c.ellipse(W*u,v*s,W*.5,1.5*s,0,0,7);c.fill()}
  c.lineCap='round';for(const k of[-.55,.35]){const u=W*k+(h(4)-.5)*2*s;c.strokeStyle='#4b331b';c.lineWidth=1.15*s;c.beginPath();c.moveTo(u,1*s);c.lineTo(u+(h(k*10+5)-.5)*3*s,6.6*s);c.stroke();c.strokeStyle='#d3b27c';c.lineWidth=.6*s;c.beginPath();c.moveTo(u+(h(k*10+5)-.5)*2.4*s,5.5*s);c.lineTo(u+(h(k*10+5)-.5)*3*s,6.8*s);c.stroke()}
  c.restore()}
// The enemy's men in ambush are not shown before they fire.
const unseen=(v,r)=>!!r.hidden&&v.ps>=0&&r.side!==v.ps;
function drawBattle(v){
  const c=bctx,B=v.B,k=v.s*Math.min(2,devicePixelRatio||1),o=v.o,NA=NF(o.af),ND=NF(o.df),holder=B.done&&B.loser===1?NA:ND; // a taken place changes its flags
 
  const list=[];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  // The follow camera frames the fighting: both front lines and what stands close behind them.
  let f0=1e9,f1=-1e9;for(const r of B.regs)if(r.n&&!r.broken&&r.type!=='gen'){if(r.side)f1=Math.max(f1,r.y);else f0=Math.min(f0,r.y)}
  const contact=f0<1e9&&f1>-1e9?(f0+f1)/2:null,reach=contact==null?0:Math.max(150,Math.abs(f0-f1)/2+75);
  for(const r of B.regs){if(!r.n||unseen(v,r))continue;const N=r.side?ND:NA,dir=r.side?1:-1,tall=isHorse(r.type)||r.type==='gen'?28:22,home=B.fortKind&&r.side===1&&!r.broken;
    for(const m of r.men)if(m.alive){const alpha=v.paused||B.done?1:clamp((v.acc||0)*30,0,1),q=P((m.px??m.x)+(m.x-(m.px??m.x))*alpha,(m.py??m.y)+(m.y-(m.py??m.y))*alpha);const up=B.fortKind&&r.side===1?rampart(B,r,m)*q[2]:0;list.push([q[1]-up,m,r,N,r.square&&!r.moving?m.oy>1?1:-1:dir,q[0],q[2]*(r.displayScale||1),q[1]+(up?(17+.82*(m.patrol?m.edge:m.edge0)||17)*q[2]:0)]);
      // whole men, heads included; whoever stands in or behind a fort counts too
      if(!r.broken&&(contact==null||Math.abs(m.y-contact)<reach||home&&m.y<contact&&m.y>-10)){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]-up-tall*q[2]<y0)y0=q[1]-up-tall*q[2];if(q[1]>y1)y1=q[1]}}}
  if(x0>x1){x0=0;x1=FW;y0=0;y1=FH}
  // the buttons cover a strip at the top: nobody is framed beneath them
  const bar=50/v.s,zmin=1,zt=clamp(Math.min((v.viewW||FW)/Math.max(150,x1-x0+34),(FH-bar)/Math.max(200,y1-y0+30)),zmin,3),cam=v.cam||(v.cam={z:zt,x:(x0+x1)/2,y:(y0+y1)/2});
  if(v.manual)v.manual.z=Math.max(v.manual.z,zmin);
  const cdt=v.frameDt||1/60,ease=rate=>1-Math.exp(-cdt*rate);
  if(v.manual){const e=ease(22);cam.z+=(v.manual.z-cam.z)*e;cam.x+=(v.manual.x-cam.x)*e;cam.y+=(v.manual.y-cam.y)*e}
  else{const e=ease(2.6);cam.z+=(zt-cam.z)*e;cam.x+=((x0+x1)/2-cam.x)*e;cam.y+=((y0+y1+8)/2-bar/cam.z/2-cam.y)*e}
  const vw=(v.viewW||FW)/cam.z,vh=FH/cam.z,L=vw>=FW?(FW-vw)/2:clamp(cam.x-vw/2,0,FW-vw),sky=-Math.max(v.fortCam?100:0,34+bar/cam.z),Tp=clamp(cam.y-vh/2,sky,FH-vh);v.view={L,Tp,z:cam.z};const jx=v.shake>.05?Math.sin(performance.now()*.09)*v.shake/cam.z:0,jy=v.shake>.05?Math.cos(performance.now()*.073)*v.shake/cam.z:0;
  if(v.manual){v.manual.x=vw>=FW?FW/2:clamp(v.manual.x,vw/2,FW-vw/2);v.manual.y=clamp(v.manual.y,vh/2+sky,FH-vh/2)}
  c.setTransform(1,0,0,1,0,0);c.fillStyle=baseGround(o);c.fillRect(0,0,bcv.width,bcv.height);
  if(BATTLE_PAINTING&&BATTLE_PAINTING.complete&&BATTLE_PAINTING.naturalWidth){c.globalAlpha=o.terrain==='forest'?.84:.91;c.drawImage(BATTLE_PAINTING,0,0,bcv.width,bcv.height);c.globalAlpha=1;
    c.fillStyle=groundTint(o);c.fillRect(0,0,bcv.width,bcv.height)}
  BTF=[k*cam.z,(jx-L)*k*cam.z,(jy-Tp)*k*cam.z];c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);drawSkirt(c,v,L-3,L+vw+3);if(o.river)drawRiverBanks(c,L-3,L+vw+3);
  if(o.terrain==='hills'){if(!v.projectedGround||(v.terrainDirty&&performance.now()-(v.groundProjectedAt||0)>250)){projectHillGround(v,v.gk);v.groundProjectedAt=performance.now()}c.drawImage(v.projectedGround,0,0,FW,FH)}
  else{const gk=v.gk,st=cam.z>3.5?1:5,g0=st===1?Math.max(0,Math.floor(UP(0,Tp-4).y)):0,g1=st===1?Math.min(FH,Math.ceil(UP(0,Tp+vh+4).y)):FH;for(let y=g0;y<g1;y+=st){const a=P(0,y),b=P(0,y+st),s=(a[2]+b[2])/2,w=FW*s*PHX;c.globalAlpha=Tp<0?Math.min(1,(y+2)/18):1;c.drawImage(v.ground,0,y*gk,FW*gk,st*gk,FW/2-w/2,a[1],w,b[1]-a[1]+(st===1?.25:.7))}}c.globalAlpha=1;
  drawRiverMotion(c,v);if(cam.z>3.5)drawMeadow(c,v,L,Tp,vw,vh,Math.min(1,(cam.z-3.5)/1.5));
  const hzTop=Math.min(0,Tp),hz=c.createLinearGradient(0,hzTop,0,FH*.28);hz.addColorStop(0,'rgba(190,200,190,.42)');hz.addColorStop(1,'rgba(190,200,190,0)');c.fillStyle=hz;c.fillRect(L-5,hzTop-5,vw+10,FH*.28-hzTop+5);
  if(B.fortKind&&B.seg)for(const w of wallParts(v))list.push(w);
  if(B.trench){const t=B.trench,n=Math.round((t.x1-t.x0)/13),W=(t.x1-t.x0)/n;for(let i=0;i<n;i++){const q=P(t.x0+(i+.5)*W,t.y);list.push([q[1],null,{bank:i,w:W},null,null,q[0],q[2]])}}
  for(const t of v.trees||[]){const q=P(t.x,t.y);list.push([q[1],null,{tree:t},null,null,q[0],q[2]])}
  for(const h of v.houses||[]){const q=P(h.x+h.w*.5,h.y+h.h);list.push([q[1],null,{house:h},null,null,q[0],q[2]])}
  for(const d of v.dead){const q=P(d.x,d.y);list.push([q[1]-1.5,null,{dead:d},null,null,q[0],q[2],q[1]-1.5+(d.slump?26:d.up?15:0)*q[2]])}
  for(const f of v.falls){const pose=fallPose(f),q=P(pose.x,pose.y);list.push([q[1],null,{fall:f},null,null,q[0],q[2],q[1]+(f.mode?pose.over?26*q[2]:0:f.up&&(pose.lift>2||f.rests)&&(f.out||f.rests)?(f.dead.slump?pose.p>.42?26:-3:17)*q[2]:0)])}
  listTeams(v,list);
  for(const f of v.fires||[]){const q=P(f.x,f.y);list.push([q[1],null,{wallFire:f},null,null,q[0],q[2],q[1]+21*q[2]])}
  airItems(v,list);
  if(o.terrain==='hills')list.push([P(200,HILL_Y)[1],null,{hill:true}]);
  list.sort((a,b)=>(a[7]??a[0])-(b[7]??b[0]));
  c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);
  for(const r of B.regs){if(!r.n||!isGun(r.type))continue;const own=r.side===v.ps,show=v.showRanges||(own&&selOf(v).includes(r));if(!show)continue;
    for(const[R,dash,alpha]of[[r.type==='how'?BT.howRange:BT.artRange,[6,4],.07],[r.type==='how'?0:BT.canRange,[2,3],.1]]){if(!R)continue;
      c.beginPath();for(let k=0;k<=64;k++){const a=k/64*Math.PI*2,q=P(r.x+Math.cos(a)*R,r.y+Math.sin(a)*R);k?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}
      c.fillStyle=own?`rgba(243,213,138,${alpha})`:`rgba(224,83,63,${alpha})`;c.fill();c.setLineDash(dash);c.lineWidth=1.2/v.view.z;c.strokeStyle=own?'rgba(243,213,138,.75)':'rgba(224,83,63,.75)';c.stroke();c.setLineDash([])}}
  for(const r of selOf(v)){if(!r.forming)continue;c.strokeStyle='rgba(246,217,143,.7)';c.lineWidth=.6;
    for(const m of r.men){if(!m.alive||m.role)continue;const q=P(r.x+m.ox,r.y+m.oy);c.beginPath();c.ellipse(q[0],q[1],2.2*q[2],.9*q[2],0,0,7);c.stroke()}}
  const cull=v.view,cl=cull.L-12,cr=cull.L+(v.viewW||FW)/cull.z+12,ct=cull.Tp-30,cb=cull.Tp+FH/cull.z+20;
  drawLitter(c,v);for(const g of v.gibs||[])if(g.down)drawGib(c,P(g.x,g.y),g);M3D.begin(B.t,BTF[0]);airShadows(c,v,list);
  for(const it of list){const[py,m,r,N,dir,px,s]=it;if(m&&(px<cl||px>cr||py<ct||py>cb))continue;
    if(r?.air){if(py>ct-60&&py<cb+60)airItem(c,v,r.air,px,py,s);continue}
    if(r?.hill){c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);drawHillCrest(c,v);continue}
    if(r&&(r.tree||r.house||r.dead||r.fall))c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);
    if(r?.fall){drawFall(c,r.fall,px,py,s);continue}
    if(r&&r.dead){if(px>=cl-20&&px<=cr+20&&py>=ct&&py<=cb)drawDead(c,r.dead,px,py,s);continue}
    if(r&&r.tree){if(px<cl-40||px>cr+40||py<ct-80||py>cb+20)continue;const t=r.tree,im=treeImage(t.kind,o.winter),h=(26+t.s*(t.kind==='pine'?5.6:4.6))*s;c.fillStyle='rgba(12,20,6,.2)';c.beginPath();c.ellipse(px+h*.14,py-h*.045,h*.4,h*.085,-.06,0,7);c.fill();c.beginPath();c.ellipse(px+h*.05,py-h*.04,h*.2,h*.05,0,0,7);c.fill();
      c.save();if(selOf(v).some(u=>{const q=P(u.x,u.y);return Math.abs(q[0]-px)<h*.55&&q[1]<py&&q[1]>py-h}))c.globalAlpha=.25;
      if(im?.complete&&im.naturalWidth){const w=h*im.naturalWidth/im.naturalHeight;c.drawImage(im,px-w*.5,py-h,w,h)}
      else{c.fillStyle='#3c5732';c.beginPath();c.arc(px,py-h*.6,h*.36,0,7);c.fill();c.fillStyle='#59442c';c.fillRect(px-.7*s,py-h*.5,1.4*s,h*.5)}c.restore();continue}
    if(r&&r.house&&typeof M3D!=='undefined'&&drawHouse(c,v,r.house,px,py,s))continue;if(r?.house?.prop)continue;
    if(r&&r.house){const h=r.house,base=h.tile?'timber-cottage':'stone-townhouse',im=BUILDING_IMAGES?.[h.hit?base+'-destroyed':base];if(im?.complete&&im.naturalWidth){const ht=(h.tile?40:54)*s,w=ht*im.naturalWidth/im.naturalHeight;
      c.fillStyle='rgba(14,16,8,.34)';c.beginPath();c.moveTo(px-w*.36,py-ht*.03);c.lineTo(px+w*.42,py-ht*.17);c.lineTo(px+w*.98,py-ht*.1);c.lineTo(px+w*.62,py+ht*.07);c.lineTo(px-w*.05,py+ht*.05);c.closePath();c.fill();
      c.drawImage(im,px-w*.5,py-ht*.96,w,ht)}continue}
    if(r&&(r.team||r.piece)){if(px<cl-20||px>cr+20||py<ct-20||py>cb+20)continue;c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);c.globalAlpha=1;r.team?drawTeam(c,r.team,px,py,s,r.part):drawPiece(c,r.piece,px,py,s);continue}
    if(r?.bank!=null){if(px<cl-10||px>cr+10||py<ct||py>cb)continue;c.globalAlpha=1;c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);drawBank(c,r.bank,r.w,px,py,s);continue}
    if(r?.wallFire){c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);drawWallFire(c,v,r.wallFire);continue}
    if(r&&(r.wall||r.tower||r.gate||r.wallFlag)){c.globalAlpha=1;c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);if(r.wall)drawWall(c,B,r,v);else if(r.tower)drawTower(c,B,r.tower,holder,B.t);else if(r.wallFlag)drawWallFlag(c,B,r.wallFlag,holder,B.t);else drawGate(c,B,r.gate,holder);continue}
    c.globalAlpha=!operational(m)?.35:r.hidden?.62:1;drawMan(c,m,r,N,dir,B.t,px,py,figureScale(r,m)*s)}
  c.globalAlpha=1;c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);
  for(const r of selOf(v).length===1?selOf(v):[]){const q=P(r.x,r.y),z=v.view.z,text=unitStatus(B,r);c.font=`600 ${12/z}px ui-sans-serif,sans-serif`;const w=Math.max(84/z,c.measureText(text).width+14/z),h=27/z,x=q[0]-w/2,y=q[1]-16-h;
    c.fillStyle='rgba(17,22,18,.9)';c.fillRect(x,y,w,h);c.fillStyle='#f2e5c8';c.textAlign='center';c.textBaseline='middle';c.fillText(text,q[0],y+9.5/z);
    c.fillStyle='#513f34';c.fillRect(x+5/z,y+19/z,w-10/z,4/z);c.fillStyle=r.mor<30?'#e68b64':'#b8ce8d';c.fillRect(x+5/z,y+19/z,(w-10/z)*clamp(r.mor/100,0,1),4/z)}
  for(const b of B.balls){const q=P(b.x,b.y);let lift=0;if(b.fly>0&&b.L){const pr=1-b.fly/b.L;lift=Math.sin(Math.PI*pr)*Math.min(40,b.L*.18)*q[2]}
    c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(q[0],q[1],1.6*q[2],.8*q[2],0,0,7);c.fill();
    if(b.fly>0){const tail=P(b.x-b.dx*7,b.y-b.dy*7);c.strokeStyle='rgba(231,216,180,.48)';c.lineWidth=.7*q[2];c.beginPath();c.moveTo(tail[0],tail[1]-lift);c.lineTo(q[0],q[1]-lift);c.stroke()}
    c.fillStyle='#141210';c.beginPath();c.arc(q[0],q[1]-lift,1.7*q[2],0,7);c.fill()}
  for(const sh of B.shells){const q=P(sh.x,sh.y),lift=Math.sin(Math.PI*Math.min(1,sh.pr))*Math.min(125,sh.L*.55)*q[2];
    c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(q[0],q[1],2*q[2],1*q[2],0,0,7);c.fill();
    const tail=P(sh.x-(sh.tx-sh.sx)/Math.max(1,sh.L)*9,sh.y-(sh.ty-sh.sy)/Math.max(1,sh.L)*9);c.strokeStyle='rgba(185,165,135,.55)';c.lineWidth=1.15*q[2];c.beginPath();c.moveTo(tail[0],tail[1]-lift-2*q[2]);c.lineTo(q[0],q[1]-lift);c.stroke();
    c.fillStyle='#1c1814';c.beginPath();c.arc(q[0],q[1]-lift,3*q[2],0,7);c.fill();c.fillStyle='#ffb44a';c.beginPath();c.arc(q[0]+1.6*q[2],q[1]-lift-2.6*q[2],.9*q[2],0,7);c.fill()}
  for(const sp of v.spray){const q=P(sp.x,sp.y);c.fillStyle=sp.fire?`rgba(255,${125+((sp.l*130)|0)},50,${Math.min(1,sp.l*3)})`:'rgba(40,35,30,.8)';if(sp.vz!=null){const e=P(sp.x-sp.vx*.025,sp.y-sp.vy*.025),z=Math.max(0,sp.z);c.strokeStyle=c.fillStyle;c.lineWidth=.9*q[2];c.beginPath();c.moveTo(e[0],e[1]-(z-sp.vz*.025)*q[2]);c.lineTo(q[0],q[1]-z*q[2]);c.stroke();continue}c.fillRect(q[0],q[1]-(sp.fire?(.5-sp.l)*30*q[2]:0),1.4*q[2],1.4*q[2])}
  for(const r of B.regs)if(drumming(B,r)){const m=r.drummer,q=P(m.x,m.y),beat=(B.t*2)%1;
    c.strokeStyle=`rgba(246,213,119,${.7*(1-beat)})`;c.lineWidth=1.3*q[2];c.beginPath();c.ellipse(q[0],q[1],(5+beat*15)*q[2],(2+beat*5)*q[2],0,0,Math.PI*2);c.stroke();}

  for(const d of v.dust){if(d.l<0)continue;const q=P(d.x,d.y),kk=d.l/d.max;const im=dustPuff(d.tone||'120,95,60'),R=(d.r+d.g*kk)*q[2]*1.25,Y=q[1]-(kk*6+(d.z||0)*(1-kk*.7))*q[2];if(im){c.globalAlpha=clamp(d.a*(1-kk)*1.15,0,1);c.drawImage(im,q[0]-R,Y-R*.8,R*2,R*1.6);c.globalAlpha=1}}
  for(const b of v.boom){const q=P(b.x,b.y),kk=b.l/b.max,im=EFFECT_IMAGES?.['impact-dust'];if(im?.complete&&im.naturalWidth){const w=b.r*(1.5+kk)*q[2],h=w*im.naturalHeight/im.naturalWidth;c.globalAlpha=(1-kk)*.9;c.drawImage(im,q[0]-w*.5,q[1]-h*.85,w,h);c.globalAlpha=1}
    else{c.fillStyle=`rgba(255,${200-kk*120|0},80,${.85*(1-kk)})`;c.beginPath();c.arc(q[0],q[1]-b.r*.4*q[2],b.r*(.4+kk)*q[2],0,7);c.fill()}}
  for(const b of v.boom){const q=P(b.x,b.y),p=b.l/b.max;
    if(p<.65){c.strokeStyle=`rgba(187,165,125,${.32*(1-p/.65)})`;c.lineWidth=(2-p)*q[2];c.beginPath();c.ellipse(q[0],q[1],b.r*(.25+p*1.8)*q[2],b.r*(.1+p*.6)*q[2],0,0,Math.PI*2);c.stroke()}
    for(let j=0;j<(v.low?3:6);j++){const delay=j*.035,t=Math.max(0,p-delay);if(!t)continue;const a=j*2.4+b.x,rr=b.r*(.12+t*.35)*q[2],xx=q[0]+Math.cos(a)*b.r*t*.55*q[2],yy=q[1]-Math.sin(t*Math.PI*.75)*(10+j*2)*q[2];
      const cloud=c.createRadialGradient(xx,yy,0,xx,yy,rr);cloud.addColorStop(0,`rgba(78,67,53,${.52*(1-p)})`);cloud.addColorStop(.5,`rgba(139,118,87,${.38*(1-p)})`);cloud.addColorStop(1,'rgba(153,130,97,0)');c.fillStyle=cloud;c.fillRect(xx-rr,yy-rr,rr*2,rr*2)}
    if(p<.18){const rr=b.r*(.2+p*2)*q[2],glow=c.createRadialGradient(q[0],q[1]-rr*.5,0,q[0],q[1]-rr*.5,rr);glow.addColorStop(0,`rgba(255,243,190,${1-p/.18})`);glow.addColorStop(.4,'rgba(248,146,54,.5)');glow.addColorStop(1,'rgba(220,89,28,0)');c.fillStyle=glow;c.fillRect(q[0]-rr,q[1]-rr*1.5,rr*2,rr*2)}
    c.globalAlpha=Math.min(1,(1-p)*2);for(let i=0;i<(v.low?4:9);i++){const a=i*2.399+b.x*.03,dist=b.r*p*(.45+(i%3)*.25),x=q[0]+Math.cos(a)*dist*q[2],y=q[1]+Math.sin(a)*dist*.4*q[2]-Math.sin(p*Math.PI)*(7+i%4*3)*q[2];
      c.save();c.translate(x,y);c.rotate(a+p*5);c.fillStyle=i%3?'#70604b':'#b4a085';c.fillRect(-.8*q[2],-.5*q[2],(1.3+i%3*.5)*q[2],q[2]);c.restore()}c.globalAlpha=1}
  drawJets(c,v);drawBlasts(c,v);
  c.fillStyle='#ffe8a0';for(const f of v.flash){if(f.wait>0)continue;const q=P(f.x,f.y);if(f.z)q[1]-=f.z*q[2];const im=f.r>=5?EFFECT_IMAGES?.['cannon-flash']:null;if(im?.complete&&im.naturalWidth){const w=f.r*5*q[2],h=w*im.naturalHeight/im.naturalWidth;c.save();c.translate(q[0],q[1]-7*q[2]);c.rotate((f.dir||1)*Math.PI/2);c.drawImage(im,-w*.06,-h*.5,w,h);c.restore()}
    else{const fy=q[1]-9*q[2];c.fillStyle='rgba(255,170,70,.45)';c.beginPath();c.arc(q[0],fy,f.r*2*q[2],0,7);c.fill();c.fillStyle='#fff3c4';c.beginPath();c.arc(q[0],fy,f.r*.9*q[2],0,7);c.fill()}}
  c.fillStyle='#f4f6f8';for(const sp of v.spark){const q=P(sp.x,sp.y);c.fillRect(q[0],q[1]-5*q[2],1.3,1.3)}
  // From close by the smoke is thinner, so the soldiers stay in sight.
  const thin=clamp(1.3-cam.z*.12,.2,1);
  // A shot gives a thick puff for a moment, then a light veil. Where many units fire, the veils share a limit, so the field stays visible.
  const veil=new Map(),cellOf=sm=>Math.floor(sm.x/36)*64+Math.floor(sm.y/36);
  for(const sm of v.smoke){if(sm.l<0)continue;const kk=sm.l/sm.max,R=sm.r+sm.g*Math.sqrt(kk);sm.veil=sm.a*.62*(1-kk);const id=cellOf(sm);veil.set(id,(veil.get(id)||0)+sm.veil*Math.min(1,R*R/500))}
  for(const sm of v.smoke){if(sm.l<0)continue;const q=P(sm.x,sm.y),kk=sm.l/sm.max,a=(sm.a*(sm.thick||.68)*Math.exp(-sm.l*(sm.fade||1.1))+sm.veil/(1+veil.get(cellOf(sm))/SMOKE_VEIL))*Math.min(1,sm.l*6)*thin,radius=(sm.r+sm.g*Math.sqrt(kk))*q[2],y=q[1]-(9+kk*9+(sm.up||0)*(1-kk*.6))*q[2];
    c.globalAlpha=Math.min(1,a);c.drawImage(sm.dark?SMOKE_DARK:SMOKE_STAMP,q[0]-radius*1.15,y-radius*.9,radius*2.3,radius*1.8)}c.globalAlpha=1;
  drawMist(c,v);for(const g of v.gibs||[])if(!g.down)drawGib(c,P(g.x,g.y),g);
  drawAllBlood(c,v.blood||[]);
  for(const d of v.debris||[])drawFragment(c,d);
  drawAir(c,v,L,Tp,vw,vh);
  if(o.winter)drawSnowfall(c,v);
  drawCommandOverlay(v,c);
  if(v.dragUnit&&v.dragTo&&v.dragUnit.n){c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);const q=P(v.dragUnit.x,v.dragUnit.y),tx=v.dragTo.x,ty=v.dragTo.y;
    c.setLineDash([5/v.view.z,4/v.view.z]);c.lineWidth=1.6/v.view.z;c.strokeStyle='#f3d58a';c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(tx,ty);c.stroke();c.setLineDash([]);
    c.beginPath();c.ellipse(tx,ty,26*q[2],9*q[2],0,0,7);c.stroke();c.fillStyle='rgba(243,213,138,.18)';c.fill()}
  c.setTransform(k,0,0,k,0,0);
  if(B.wallHp>0&&B.wallHp<B.wallMax){const hp=B.wallHp/B.wallMax;c.fillStyle='rgba(20,18,14,.75)';c.fillRect(7,7,73,9);c.strokeStyle='#c6aa72';c.lineWidth=.8;c.strokeRect(7.5,7.5,72,8);c.fillStyle=hp>.5?'#b9ad92':hp>.25?'#cb9564':'#cf6050';c.fillRect(9,9,69*hp,5);c.fillStyle='#efe5cf';c.font='9px ui-sans-serif,sans-serif';c.textAlign='left';c.textBaseline='top';c.fillText('Walls',83,6)}
  c.textAlign='center';c.textBaseline='middle';
  const bn=v.banners[v.banners.length-1],notice=v.artWait?'Preparing battlefield art…':B.routing>=0?cap1(`${fname(B.routing?o.df:o.af)} breaks and flees!`):bn?.t||'';
  const noticeEl=$('bnotice');if(noticeEl&&(notice?noticeEl.textContent!==notice||!noticeEl.classList.contains('on'):noticeEl.classList.contains('on'))){if(notice)noticeEl.textContent=notice;noticeEl.classList.toggle('on',!!notice)}
  $('battle').classList.toggle('is-paused',!!v.paused&&!B.done);
}
function drawCommandOverlay(v,c){
  const B=v.B,sel=selOf(v),z=v.view.z,markers=new Set();c.save();c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);if(v.acks?.length)drawAcks(v,c);if(v.shout)drawShout(v,c);
  if(v.wallAimMode&&B.seg){for(let i=0;i<B.seg.length;i++){if(B.seg[i]<=0)continue;const p=segPoint(B,i),q=P(p.x,p.y);c.fillStyle='#171a15';c.strokeStyle='#ffe49d';c.lineWidth=1.5/z;c.beginPath();c.arc(q[0],q[1],9/z,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#ffe49d';c.font=`bold ${10/z}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(String(i+1),q[0],q[1])}}
  // Where the own men lie hidden: the trees cover them, so a small sign stands over each wood.
  if(B.groves?.length)for(const r of B.regs){if(!r.hidden||!r.n||unseen(v,r)||sel.length===1&&sel[0]===r)continue;const q=P(r.x,r.y-(r.side?34:30)),t=`${r.type==='war'?'Warriors':'Militia'} hidden`;c.font=`600 ${11/z}px ui-sans-serif,sans-serif`;const w=c.measureText(t).width+14/z,h=19/z;c.fillStyle='rgba(20,28,18,.82)';c.strokeStyle='rgba(190,214,150,.8)';c.lineWidth=1/z;c.beginPath();c.roundRect?c.roundRect(q[0]-w/2,q[1]-h/2,w,h,5/z):c.rect(q[0]-w/2,q[1]-h/2,w,h);c.fill();c.stroke();c.fillStyle='#e4efcf';c.textAlign='center';c.textBaseline='middle';c.fillText(t,q[0],q[1]+.5/z)}
  for(let i=0;i<sel.length;i++){
    const r=sel[i],q=P(r.x,r.y),points=r.men.filter(m=>m.alive).map(m=>P(m.x,m.y));if(!points.length)continue;
    const live=r.men.filter(m=>m.alive),bx0=Math.min(...live.map(m=>m.x))-6,bx1=Math.max(...live.map(m=>m.x))+6,by0=Math.min(...live.map(m=>m.y))-5,by1=Math.max(...live.map(m=>m.y))+7,c0=P(bx0,by0),c1=P(bx1,by0),c2=P(bx1,by1),c3=P(bx0,by1);
    c.beginPath();c.moveTo(c0[0],c0[1]);c.lineTo(c1[0],c1[1]);c.lineTo(c2[0],c2[1]);c.lineTo(c3[0],c3[1]);c.closePath();c.fillStyle=sel.length>1?'rgba(255,222,130,.2)':'rgba(255,222,130,.13)';c.fill();if(sel.length>1){c.beginPath();const f=r.side===0?[c0,c1]:[c3,c2];c.moveTo(...f[0].slice(0,2));c.lineTo(...f[1].slice(0,2))}else{c.strokeStyle='rgba(20,18,12,.55)';c.lineWidth=2.6/z;c.stroke()}c.strokeStyle='#ffe49d';c.lineWidth=2.2/z;c.stroke();
    if(isFoot(r.type)&&sel.length===1){const f=frontVector(r),tip=P(r.x+f.x*30,r.y+f.y*30),left=P(r.x+f.x*22-f.y*6,r.y+f.y*22+f.x*6),right=P(r.x+f.x*22+f.y*6,r.y+f.y*22-f.x*6);
      c.strokeStyle='#ffe49d';c.lineWidth=3/z;c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(tip[0],tip[1]);c.moveTo(left[0],left[1]);c.lineTo(tip[0],tip[1]);c.lineTo(right[0],right[1]);c.stroke();}
    const target=r.forced?.n?r.forced:r.target?.n?r.target:null,person=personnelTarget(r),wallAim=r.wallTarget!=null&&ordOf(B,r)==='walls'?segPoint(B,r.wallTarget):null,dest=r.goal||wallAim||r.wallDest||r.houseTarget&&!r.houseTarget.gone&&{x:r.houseTarget.x+r.houseTarget.w/2,y:r.houseTarget.y+r.houseTarget.h,house:true}||person||(sel.length===1||r.forced?target:null);if(!dest)continue;const d=P(dest.x,dest.y),col=r.goal?'#ffe49d':'#ff9880';
    c.setLineDash([5/z,4/z]);c.lineWidth=2/z;c.strokeStyle=col;c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(d[0],d[1]);c.stroke();c.setLineDash([]);
    const marker=wallAim?`breach:${r.wallTarget}`:r.wallPost!=null?`wall:${r.wallPost}`:r.goal||dest.house?`move:${dest.x}:${dest.y}`:`target:${target?.id}:${person?.role||''}`;if(markers.has(marker))continue;markers.add(marker);
    c.beginPath();c.ellipse(d[0],d[1],12/z,6/z,0,0,Math.PI*2);c.stroke();c.beginPath();c.moveTo(d[0],d[1]);c.lineTo(d[0],d[1]-23/z);c.stroke();
    const tag=wallAim?(B.seg[r.wallTarget]>0?'BREACH HERE':'BREACHED'):r.wallPost!=null?'WALL POST':r.goal?'MOVE':dest.house?'FIRE HERE':person?PERSONNEL[person.role].toUpperCase():r.forced?'ATTACK':'TARGET';
    c.font=`bold ${12/z}px ui-sans-serif,sans-serif`;const tw=c.measureText(tag).width+14/z;c.fillStyle='#171a15';c.fillRect(d[0]-tw/2,d[1]-41/z,tw,19/z);c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(tag,d[0],d[1]-31/z);
  }
  c.restore();
}
function tickFx(v,dt){
  if(dt>0)moveTeams(v,dt);
  if(typeof airTick==='function')airTick(v,dt);
  const age=a=>{for(const p of a)p.l+=dt;return a.filter(p=>p.l<p.max)};
  v.smoke=age(v.smoke);if(v.smoke.length>SMOKE_CAP(v))v.smoke.splice(0,v.smoke.length-SMOKE_CAP(v));v.dust=age(v.dust);v.boom=age(v.boom);v.banners=age(v.banners);
  for(const f of v.falls){f.l+=dt;
    // The moment he strikes the ground.
    if(f.mode&&!f.hit){const w=FALL_TIMES[f.mode];if(f.l>=w[0]+w[1]+w[2]){f.hit=true;const{x,y}=f.dead;bloodSplat(v,x,y,3.4);bloodBurst(v,x,y,12,0,0,2,7);for(let k=0;k<3;k++)v.dust.push({x:x+(k-1)*4,y:y+1,r:2,g:13,a:.5,l:0,max:.7,vx:(k-1)*22,vy:3});SND.thud?.(...SND.at(x,y))}}
    if(dt>0&&f.l<f.max*.8&&!(f.mode&&f.hit)){f.trail+=dt;if(f.trail>=.07){f.trail%=.07;const p=fallPose(f);bloodBurst(v,p.x,p.y,f.blast?5:3,(f.dead.x-f.x)/f.max*.08,(f.dead.y-f.y)/f.max*.08,p.lift+3,3)}}
    if(f.l>=f.max){bloodBurst(v,f.dead.x,f.dead.y,f.blast?12:6,0,0,1,4);if(f.blast)bloodTrail(v,(f.x+f.dead.x)/2,(f.y+f.dead.y)/2,f.dead.x,f.dead.y,3.2);v.dead.push(f.dead);if(v.dead.length>1400)v.dead.shift();v.dust.push({x:f.dead.x,y:f.dead.y,r:1,g:f.blast?9:4,a:.3,l:0,max:.45})}}
  v.falls=v.falls.filter(f=>f.l<f.max);
  if(dt>0)for(const d of v.dead)d.age=Math.min(6,(d.age??6)+dt);
  for(const d of v.debris||[]){d.l+=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.vz-=65*dt;d.angle+=d.spin*dt;
    if(d.z<0){d.z=0;d.vz=Math.abs(d.vz)*.22;d.vx*=Math.exp(-dt*10);d.vy*=Math.exp(-dt*10);d.spin*=Math.exp(-dt*8)}}
  if(v.debris)v.debris=v.debris.filter(d=>{if(d.l<d.max)return true;if(d.material==='block')layRubble(v,d);return false});
  for(const b of v.blood||[]){b.l+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vz-=34*dt;if(b.z<0){if(!b.hit){b.hit=true;if(b.size>1.1||Math.random()<.3)bloodSplat(v,b.x,b.y,b.size*.75)}b.z=0;b.vz=0;b.vx*=Math.exp(-dt*14);b.vy*=Math.exp(-dt*14)}}
  v.blood=(v.blood||[]).filter(b=>b.l<b.max);
  if(v.mist?.length)v.mist=age(v.mist);
  if(dt>0)for(const g of v.gibs||[]){if(g.down)continue;g.x+=g.vx*dt;g.y+=g.vy*dt;g.z+=g.vz*dt;g.vz-=62*dt;g.a+=g.spin*dt;g.drip+=dt;if(g.z>0&&!g.clean&&g.drip>.06){g.drip=0;bloodBurst(v,g.x,g.y,1,0,0,g.z,2)}
    if(g.z<0){g.z=0;if(g.vz<-16&&!g.hop){g.hop=true;g.vz*=-.28;g.vx*=.45;g.vy*=.45;g.spin*=.5}else g.down=true;if(!g.clean)bloodSplat(v,g.x,g.y,1.7)}}
  // Hill ground is a warped copy, so refresh it for new stains only now and then.
  if(v.stained&&(v.stainT=(v.stainT||0)+dt)>1.2){v.stainT=0;v.stained=false;v.terrainDirty=true}
  if(dt>0)for(const d of v.dust){d.x+=(d.vx||0)*dt;d.y+=(d.vy||0)*dt;if(d.vx!=null){d.vx*=Math.exp(-dt*3);d.vy*=Math.exp(-dt*3)}}
  for(const s of v.smoke){if(s.l<0)continue;if(s.vy!=null){s.x+=s.vx*dt||0;s.y+=s.vy*dt;const k=Math.exp(-dt*3.2);s.vy*=k;if(s.vx)s.vx*=k}s.x+=(.65+Math.sin(v.B.t*.12)*.25)*dt;s.y-=.18*dt;if(s.rise){s.up=(s.up||0)+s.rise*dt;s.rise*=Math.exp(-dt*.9)}}
  if(dt>0)for(const h of v.houses||[]){if(!h.fire||h.gone&&v.B.t-h.goneT>30)continue;h.puff=(h.puff||0)+dt*(h.gone?1.1:Math.min(1,h.fire/4)*(v.low?1.6:3));while(h.puff>1){h.puff--;v.smoke.push({x:h.x+Math.random()*h.w,y:h.y+h.h*.2,r:4,g:22+Math.random()*12,a:.6,l:0,max:6+Math.random()*4,vx:2+Math.random()*3,vy:-9-Math.random()*5,dark:true})}}
  for(const f of v.flash)if(f.wait>0)f.wait-=dt;else f.l-=dt;v.flash=v.flash.filter(f=>f.l>0);
  for(const s of v.spark)s.l-=dt;v.spark=v.spark.filter(s=>s.l>0);
  for(const s of v.spray){s.x+=s.vx*dt;s.y+=s.vy*dt;s.l-=dt;if(s.vz!=null){s.z+=s.vz*dt;s.vz-=120*dt}}
  for(const b of v.blasts||[])b.l+=dt;if(v.jets?.length){for(const j of v.jets)j.l+=dt;v.jets=v.jets.filter(j=>j.l<j.max)}if(v.blasts)v.blasts=v.blasts.filter(b=>b.l<b.max);
  if(dt>0&&v.fires){for(const f of v.fires){f.l+=dt;f.puff=(f.puff||0)+dt*(v.low?.8:1.5);if(f.puff>1){f.puff=0;v.smoke.push({x:f.x+(Math.random()-.5)*6,y:f.y,up:f.z+5,r:2.5,g:10+Math.random()*5,a:.42,l:0,max:3+Math.random()*1.5,vx:2+Math.random()*2,vy:-6,dark:true})}}v.fires=v.fires.filter(f=>f.l<f.max)}v.spray=v.spray.filter(s=>s.l>0);
}
function selOf(v){return(v.sel||[]).filter(r=>r.n&&!r.broken)}
// A great army is drawn with fewer figures than it has men; the numbers on the screen count them all.
const headcount=(B,rs)=>Math.round(rs.reduce((n,r)=>n+r.n*(isGun(r.type)?1:B?.each||1),0));
function sideMen(B,s){return headcount(B,B.regs.filter(r=>r.side===s&&r.type!=='gen'&&!r.broken&&!(r.hidden&&B.player>=0&&B.player!==s)))}
function statHtml(v){const B=v.B,a=B.routing===0?0:sideStr(B,0),d=B.routing===1?0:sideStr(B,1),p=Math.round(100*a/Math.max(.01,a+d));
  return `<div class="tug" role="img" aria-label="Strength ${p} to ${100-p}"><i style="width:${p}%;background:${NF(v.o.af).col}"></i><i style="width:${100-p}%;background:${NF(v.o.df).col}"></i></div>`+[0,1].map(s=>{const f=s?v.o.df:v.o.af;return`<span><i class="sw" style="background:${NF(f).col}"></i>${cap1(fname(f)).replace(/^The /,'')} ${sideMen(v.B,s)}</span>`}).join('')}
function unitStatus(B,r){
  if(r.wallPost!=null&&!r.broken)return r.moving?'Moving to walls':'Garrisoning walls';
  if(r.broken||B.routing===r.side)return 'Routing';
  if(r.wallTarget!=null&&ordOf(B,r)==='walls')return B.seg[r.wallTarget]>0?`Targeting wall section ${r.wallTarget+1}`:'Breach opened';
  if(fixingBayonets(B,r))return `Fixing bayonets · ${Math.ceil(r.fixUntil-B.t)}s`;
  if(r.square)return r.forming?'Forming a square':'In square';
  if(bayonetBraced(B,r))return 'Bayonets braced';
  if(r.hidden)return 'Hidden in the woods';
  if(r.fallT!=null)return 'Running back on purpose';
  if(r.ord==='ambush')return 'Going into the woods';
  if(r.forming)return `Forming ${r.form} · ${Math.round((r.formProgress||0)*100)}%`;
  if(r.target?.n&&flees(B,r.target)&&r.moving&&pursues(B,r))return 'Chasing them';
  if(r.moving&&(r.bayonet||r.mode==='charge'))return 'Charging';
  if(drumming(B,r)&&!r.moving&&!r.melee)return 'Drums rally';
  if(isGun(r.type)&&!r.men.some(m=>!m.role&&operational(m)))return 'Abandoned';
  if(r.type==='how'&&r.hs!=='ready')return r.hs==='deploy'?'Deploying':'Limbered';
  if(r.moving)return 'Moving';
  if(r.dug)return 'Dug in';
  if(r.mor<30)return 'Wavering';
  return ORDN[ordOf(B,r)]||'Ready';
}
function reloadStatus(r){const guns=r.men.filter(m=>m.crew&&operational(m));const left=isGun(r.type)?Math.max(0,...guns.map(m=>m.cd||0)):Math.max(0,r.reload||0);return left>.1?`Reloading · ${Math.ceil(left)}s nominal`:'Ready to fire'}
function battleSelectionText(v){
  const sel=selOf(v),r=sel[0];if(!r)return 'Select a formation to inspect it and give orders.';
  return sel.length===1?`${r.label} · ${unitStatus(v.B,r)} · ${reloadStatus(r)} · range ${firingRange(r)} paces · morale ${Math.round(r.mor)} · fatigue ${Math.round(r.fat)}`:`${sel.length} formations selected · ${sel.reduce((n,r)=>n+r.n,0)} figures · range ${[...new Set(sel.map(firingRange))].sort((a,b)=>a-b).join('/')} paces · morale ${Math.round(sel.reduce((n,r)=>n+r.mor,0)/sel.length)} · fatigue ${Math.round(sel.reduce((n,r)=>n+r.fat,0)/sel.length)}`;
}
// When every chosen unit has fled or fallen, the choice ends. A tap on an order in that moment does not go to the whole army by surprise.
function lostPick(v){if(!v.sel?.length||selOf(v).length)return false;const gone=v.sel;v.sel=[];v.group=null;v.addMode=false;v.moveMode=false;v.lostAt=performance.now();v.B.fx?.banner(`${gone.length===1?gone[0].label:'Your chosen units'} ${gone.length===1?'is':'are'} out of the fight`);return true}
function pickUnits(v,list,group=null){v.sel=list;v.group=group;v.wallAimMode=false;v.moveMode=false;if(!list.length)v.addMode=false}
function refreshBattleStatus(v){
  if(lostPick(v)){renderBattleUI(v);return}
  $('bstat').innerHTML=statHtml(v);
  const sel=selOf(v),status=$('bunitstatus'),advice=$('badvice');
  if(status)status.textContent=battleSelectionText(v);
  const troops=troopsOf(v),all=q=>[...($('bctl').querySelectorAll?.(q)||[]),...($('bbar')?.querySelectorAll?.(q)||[])],put=(b,t)=>{if(b.textContent!==t)b.textContent=t};
  for(const b of all('[data-act="bpersonnel"]')){const role=b.dataset.v,on=troops.length>0&&troops.every(r=>role==='clear'?!personnelTarget(r):personnelTarget(r)?.role===role),n=role==='clear'?0:new Set(troops.flatMap(r=>personnelOptions(v.B,r,role))).size;b.disabled=v.B.routing>=0||v.B.done||role!=='clear'&&!n;if(role!=='clear')put(b,b.dataset.again?HIT[role]:n?`Target ${PERSONNEL[role].toLowerCase()} · ${n}`:`${PERSONNEL[role]} · none alive`);b.setAttribute('aria-pressed',String(on));b.classList.toggle('brass',on)}
  if(advice){const lines=sel.length===1?battleAdvice(v.B,sel[0]):[...new Set(sel.flatMap(r=>battleAdvice(v.B,r).filter(x=>!/Ready\.|Target is|Attack order/.test(x))))];
    advice.textContent=lines.slice(0,v.more?4:1).join(' ')}
  const pause=$('bpause');if(pause){pause.textContent=v.paused?'Resume':'Pause';pause.setAttribute('aria-pressed',String(!!v.paused));pause.disabled=v.B.routing>=0}
  const siege=$('bsiegestatus');if(siege){const aimed=sel.filter(r=>r.wallTarget!=null&&ordOf(v.B,r)==='walls');siege.textContent=v.wallAimMode?'Tap a piece of the wall, or a gap to hit the men in it.':aimed.length?[...new Set(aimed.map(r=>v.B.seg[r.wallTarget]>0?`Section ${r.wallTarget+1}: ${Math.ceil(v.B.seg[r.wallTarget]/v.B.segHp*100)}% wall strength`:`Section ${r.wallTarget+1} breached — guns hold fire`))].join(' · '):'Choose the point where you want to open a breach.'}
  const point=$('bwallpoint');if(point)point.disabled=v.B.done||v.B.routing>=0||!v.B.seg?.some(hp=>hp>0)||!(sel.length?sel:v.B.regs.filter(r=>r.side===v.ps)).some(r=>isGun(r.type)&&r.n&&!r.broken);
  const wall=$('bwall');if(wall){const troops=sel.length?sel:v.B.regs.filter(r=>r.side===v.ps);wall.disabled=!troops.some(r=>r.wallPost!=null||wallSlots(v.B,r).length);wall.classList?.toggle('brass',troops.some(r=>r.wallPost!=null))}
  // Update the bar in place: rebuilding buttons while a finger is down would swallow the tap.
  for(const b of ($('bbar')?.querySelectorAll?.('.bcard')||[])){const g=b.dataset.g,rs=v.B.regs.filter(r=>r.side===v.ps&&r.n&&r.type!=='gen'&&(g==='all'||grp(r.type)===g)),left=headcount(v.B,rs),mor=moraleOf(rs),on=g==='all'?!sel.length||v.group==='all':v.group===g;
    const num=b.querySelector('small'),strip=b.querySelector('i');if(num.textContent!==String(left))num.textContent=left;strip.style.width=Math.round(mor)+'%';strip.style.background=moraleTint(mor);b.disabled=!left||v.B.routing>=0;b.classList.toggle('brass',on);b.setAttribute('aria-pressed',String(on))}
  const pick=$('bpick');if(pick?.querySelector&&sel.length){const mor=moraleOf(sel),t=pick.querySelector('small'),strip=pick.querySelector('i'),men=pickedText(sel,v.B)[1];if(t.textContent!==men)t.textContent=men;strip.style.width=Math.round(mor)+'%';strip.style.background=moraleTint(mor)}
  const wide=$('bline');if(wide){const f=troops.filter(r=>isFoot(r.type)),on=f.length>0&&f.every(r=>inLine(v.B,r));wide.classList?.toggle('brass',on);wide.setAttribute('aria-pressed',String(on));wide.disabled=v.B.routing>=0||v.B.done||!f.length}
  const vol=$('bvolley');if(vol){const wait=Math.max(0,Math.ceil((v.B.volleyReady?.[v.ps]||0)-v.B.t)),armed=!!v.B.volleyArmed?.[v.ps],text=armed?'Ready…':wait?`Volley ${wait}s`:'Volley!';if(vol.textContent!==text)vol.textContent=text;vol.disabled=!canVolley(v.B,v.ps);vol.classList?.toggle('brass',armed);vol.setAttribute?.('aria-pressed',String(armed))}
  const rally=$('brally');if(rally){const wait=Math.max(0,Math.ceil((v.rallyAt||0)-v.B.t));rally.textContent=wait?`Rally ${wait}s`:'Rally';rally.disabled=v.B.routing>=0||wait>0||!v.B.general[v.ps]?.alive}
}
// Whom an order reaches: the selected troops, or the whole army when nobody is selected.
const troopsOf=v=>{const s=selOf(v);return s.length?s:v.B.regs.filter(r=>r.side===v.ps&&r.n&&r.type!=='gen'&&!r.broken)};
const ORDER_HELP={attack:'Close in, fire, and charge when the time is right',ready:'Stay in line and fire when loaded',square:'Safe from horsemen on every side. Stands still, fires less, easy to hit for cannons',advance:'Go toward the enemy and fire',charge:'Run in and fight hand to hand',flank:'Go around the enemy’s side',wait:'Stay here',stand:'Stay here and fire',shoot:'Fire carbines, and draw swords up close',fire:'Fire at enemy troops',counter:'Fire at enemy guns',walls:'Fire at the walls to open a gap',houses:'Fire over the walls at the houses'};
// The third row: special orders for the selection or the whole army. It slides sideways.
const HIT={general:'Hit general'};
// Orders that only some can carry out: militia and native warriors in the woods, and the false flight of the militia.
const wildOnes=(v,o,troops)=>troops.filter(r=>o==='ambush'?canAmbush(v.B,r):canFallBack(v.B,r));
// Whoever lies in ambush or leads the enemy on keeps at it when the whole army, or all the foot, gets an order. Picked by hand, they obey.
const busyWild=(v,r)=>WILD_ORDS.includes(r.ord)&&(!v.sel?.length||!!v.group);
function wildButton(v,troops,o,label,dis){const L=wildOnes(v,o,troops);if(!L.length)return'';const on=L.some(r=>r.ord===o);return `<button id="b${o}" class="btn ${on?'brass':''}" data-act="bwild" data-v="${o}" aria-pressed="${on}" ${dis}>${label}</button>`}
function orderWild(v,o){const B=v.B,all=wildOnes(v,o,troopsOf(v)),busy=all.filter(r=>r.ord===o),on=busy.length>0,L=on?busy:all;if(!L.length)return;v.moveMode=v.wallAimMode=false;
  if(on){for(const r of L){heed(B,r);r.ord='ready'}obeyed(v,L,'ready');orderBanner(v,o==='ambush'?'Out of the woods, and form a line':'Stay and fire');SND.command();return}
  const went=L.filter(r=>{heed(B,r);r.wallTarget=r.houseTarget=r.gap=null;r.manualFace=false;r.flanked=false;r.flankPoint=null;r.dug=false;return o==='ambush'?orderAmbush(B,r):orderFallBack(B,r)});
  if(!went.length){B.fx.banner('No wood is free of the enemy');return}obeyed(v,went,o==='ambush'?'ready':'advance');SND.command();
  const n=went.length,who=n===1?went[0].label:`${n} units`;orderBanner(v,o==='ambush'?went.every(r=>r.hidden)?`${who}: hidden in the woods. They fire when the enemy is close`:`${who}: into the woods, and wait`:`${who}: fire, then run back behind the line`)}
function toolRow(v,troops,dis){
  const foot=troops.filter(r=>isFoot(r.type));
  return `<div class="btools" id="btools" role="group" aria-label="Special orders"><button class="btn ${v.moveMode?'brass':''}" data-act="bmove" ${dis}>Move to</button>${wildButton(v,troops,'ambush','Ambush',dis)}${wildButton(v,troops,'fallback','Fire and fall back',dis)}${foot.length?`<button id="bline" class="btn" data-act="bline" ${dis}>Advance in line</button>`:''}<button class="btn" data-act="bpersonnel" data-v="general" data-again="clear" ${dis}>${HIT.general}</button>${v.ps===1&&v.B.seg&&foot.length?`<button id="bwall" class="btn" data-act="bwall" ${dis}>To the walls</button>`:''}${v.ps===0&&v.B.seg&&troops.some(r=>isGun(r.type))?`<button id="bwallpoint" class="btn ${v.wallAimMode?'brass':''}" data-act="bwallpoint" ${dis}>Aim at wall</button>`:''}</div>`;
}
// Who (tap to select, tap again to release) and what (applies to the selection, or to the whole army).
const BAR_ORDERS={foot:[['attack','Attack!'],['charge','Charge!'],['ready','Hold & fire'],['flank','Flank'],['square','Square']],horse:[['charge','Charge!'],['flank','Flank'],['shoot','Shoot'],['wait','Hold']],guns:[['fire','Bombard'],['counter','Hit guns'],['walls','Hit walls'],['houses','Hit houses'],['stand','Hold & fire']]};
const ALL_ORDERS=[['attack','Attack!'],['hold','Hold & fire'],['charge','All charge!'],['retreat','Retreat']];
// Walls and houses are targets only for the besieger, and only while there are any.
// A square is against horsemen: it is offered while the enemy has any.
const gunOrderFits=(v,o)=>o==='square'?v.B.regs.some(r=>r.side!==v.ps&&r.n&&!r.broken&&isHorse(r.type)&&!(r.hidden))&&troopsOf(v).some(r=>r.type==='inf'&&!r.gar&&r.wallPost==null&&!(v.B.fortKind&&inside(v.B,r.x,r.y))):o==='walls'?v.ps===0&&!!v.B.seg:o==='houses'?v.ps===0&&!!v.B.town:true;
// The first row says who gets the next order: everybody, one kind of troops, or the units that were tapped, by name.
const whoIs=(v,g)=>v.B.regs.filter(r=>r.side===v.ps&&r.n&&!r.broken&&r.type!=='gen'&&(!g||grp(r.type)===g));
const wholeGroup=(v,sel,g)=>{const all=whoIs(v,g);return sel.length>0&&all.length===sel.length&&all.every(r=>sel.includes(r))};
const pickedText=(sel,B)=>sel.length===1?[sel[0].label,`${headcount(B,sel)} ${isGun(sel[0].type)?'gun'+(sel[0].n===1?'':'s'):isHorse(sel[0].type)?'riders':'men'}`]:[`${sel.length} units`,`${headcount(B,sel)} men`];
const moraleOf=rs=>rs.reduce((n,r)=>n+(r.broken?0:r.mor)*r.n,0)/Math.max(1,rs.reduce((n,r)=>n+r.n,0)),moraleTint=m=>m<30?'var(--danger)':m<60?'var(--warn)':'var(--good)';
function commandBar(v,sel,groups,dis){
  const B=v.B,names={foot:'Foot',horse:'Horse',guns:'Guns'},kinds=['foot','horse','guns'].filter(g=>B.regs.some(r=>r.side===v.ps&&r.n&&grp(r.type)===g)),kind=kinds.find(g=>wholeGroup(v,sel,g)),picked=sel.length&&!v.group;
  const card=(g,name,rs,on)=>{const m=moraleOf(rs);return `<button class="btn bcard ${on?'brass':''}" data-act="bselg" data-g="${g}" aria-pressed="${!!on}" ${dis}><b>${name}</b><small>${headcount(B,rs)}</small><i style="width:${Math.round(m)}%;background:${moraleTint(m)}"></i></button>`};
  const [who,men]=picked?pickedText(sel,B):[],m=moraleOf(sel);
  const cards=picked?`<button class="btn" data-act="bdesel" ${dis}>‹ All</button><div class="bpick" id="bpick"><b>${esc(who)}</b><small>${men}</small><i style="width:${Math.round(m)}%;background:${moraleTint(m)}"></i></div><button class="btn ${v.addMode?'brass':''}" data-act="badd" aria-pressed="${!!v.addMode}" ${dis}>${v.addMode?'Done':'+ Add'}</button>`
    :card('all','All',whoIs(v),!sel.length||v.group==='all')+kinds.map(g=>card(g,names[g],B.regs.filter(r=>r.side===v.ps&&r.n&&grp(r.type)===g),v.group===g||kind===g)).join('');
  const one=groups.length===1?groups[0]:null,list=one?BAR_ORDERS[one].filter(([o])=>gunOrderFits(v,o)):ALL_ORDERS;
  const orders=list.map(([o,label])=>{const active=one&&sel.every(r=>doing(B,r)===o);
    return one?`<button class="btn ${active?'brass':''}" data-act="bo" data-g="sel-${one}" data-v="${o}" aria-pressed="${!!active}" ${dis}>${label}</button>`:`<button class="btn ${o==='retreat'?'red':planOn(v,o,troopsOf(v))?'brass':''}" data-act="ball" data-v="${o}" aria-pressed="${planOn(v,o,troopsOf(v))}" ${dis}>${label}</button>`}).join('');
  return `<div class="bwho ${picked?'picked':''}">${cards}</div><div class="bwhat ${list.length>4?'many':''}">${orders}</div>${toolRow(v,troopsOf(v),dis)}`;
}
// One tap fires at once when a line has the enemy in reach. Otherwise the men load, hold their fire, and shoot together when he comes close.
const volleyText=n=>`${n} battalion${n===1?'':'s'}: present… FIRE!`;
function orderVolley(v){
  const B=v.B;if(B.volleyArmed?.[v.ps]){readyVolley(B,v.ps,false);B.fx.banner('Fire at will');SND.command();return}
  const foot=B.regs.filter(r=>r.side===v.ps&&isFoot(r.type));obeyed(v,foot,'fire');
  const n=massVolley(B,v.ps);if(n){followVolley(B,v.ps);B.fx.banner(volleyText(n));SND.command();return}
  if(!readyVolley(B,v.ps))return;SND.command();
  B.fx.banner(B.t<(B.volleyReady?.[v.ps]||0)?'Load! The next volley comes when every musket is ready':'Make ready! Hold your fire until they are close')}
// Foot that goes forward side by side: slower than in column, but every musket is ready on arrival.
const inLine=(B,r)=>isFoot(r.type)&&r.formOrder==='line'&&ordOf(B,r)==='advance';
function lineAdvance(v){
  const B=v.B,sel=selOf(v),foot=troopsOf(v).filter(r=>isFoot(r.type)&&!busyWild(v,r)),stop=foot.length&&foot.every(r=>inLine(B,r));if(!foot.length)return;
  if(!sel.length)B.orders[v.ps].foot='advance';v.moveMode=v.wallAimMode=false;v.trainedOrder=true;
  for(const r of foot){leaveWallPost(r);r.wallTarget=r.houseTarget=r.gap=null;r.manualFace=false;r.ord=sel.length?'advance':null;r.goal=r.forced=r.focusMan=null;r.flanked=false;r.flankPoint=null;r.dug=false;r.digT=0}
  if(!stop)spreadLine(B,foot);for(const r of foot){orderFormation(r,stop?'auto':'line');heed(B,r)}obeyed(v,foot,'advance');
  orderBanner(v,stop?'Forward in column: faster, but no fire on the way':'Forward in line: slower, with every musket ready');SND.command(true);
}
// What a unit is doing, as the buttons call it.
const doing=(B,r)=>r.square?'square':ordOf(B,r);
const PLANS={attack:{foot:'attack',horse:'auto',guns:'fire'},hold:{foot:'ready',horse:'wait',guns:'stand'},charge:{foot:'charge',horse:'charge',guns:'fire'}};
// The army order everybody is following now, so that its button stays lit.
const planOn=(v,kind,troops)=>{const plan=PLANS[kind];troops=troops.filter(r=>!busyWild(v,r));return !!plan&&troops.length>0&&troops.every(r=>{const o=doing(v.B,r),w=plan[grp(r.type)];return !r.goal&&(o===w||w!=='walls'&&o==='walls')})};
// Every order is answered at once: the units it reaches light up with a sign of what they will do, also while the battle is paused.
const ACK_TIME=1500;
function obeyed(v,units,kind){const t=performance.now(),L=units.filter(r=>r.n&&!r.broken);if(v.sel?.length&&!v.group)for(const r of L)r.relief=v.B.t; // chosen by hand: it goes now, also from the second line
  if(L.length)v.acks=[...(v.acks||[]).filter(a=>!L.includes(a.r)&&t-a.t<ACK_TIME),...L.map(r=>({r,kind,t}))];
  if(L.length)generalShouts(v,kind)}
// The general calls every order out loud, in the language of his crown: heard, and written over his head.
const SHOUT_TIME=1700,SHOUT_OF=k=>k==='charge'?'charge':['attack','advance','flank','auto','move'].includes(k)?'forward':['fire','counter','walls','houses','shoot'].includes(k)?'fire':'hold';
function generalShouts(v,kind){
  const g=v.B.regs.find(r=>r.type==='gen'&&r.side===v.ps),m=g?.men.find(m=>m.role==='general'&&m.alive),t=performance.now();if(!m||t-(v.shout?.t??-1e9)<700)return;
  const cmd=SHOUT_OF(kind),crown=NF(v.ps?v.o.df:v.o.af).name,say=SHOUTS[crown]?.[cmd];if(!say)return;g.shoutT=v.B.t;g.shoutAt=t;v.shout={m,t,text:say[0]};SND.shout(crown,cmd)}
function drawShout(v,c){
  const q=v.shout,u=q?(performance.now()-q.t)/SHOUT_TIME:1;if(u>=1||!q.m.alive){v.shout=null;return}
  const z=v.view.z,p=P(q.m.x,q.m.y),a=u<.08?u/.08:u>.75?(1-u)/.25:1,size=17/z;c.save();c.globalAlpha=a;c.font=`italic 700 ${size}px Georgia,serif`;const w=c.measureText(q.text).width+size*.9,h=size*1.55,x=clamp(p[0],v.view.L+w/2+4/z,v.view.L+(v.viewW||FW)/z-w/2-4/z),y=p[1]-34-h;
  c.fillStyle='rgba(247,239,216,.95)';c.strokeStyle='#4a3520';c.lineWidth=1.4/z;c.beginPath();c.roundRect?c.roundRect(x-w/2,y,w,h,size*.35):c.rect(x-w/2,y,w,h);c.fill();c.stroke();
  c.beginPath();c.moveTo(p[0]-size*.3,y+h-.5/z);c.lineTo(p[0],y+h+size*.5);c.lineTo(p[0]+size*.3,y+h-.5/z);c.fill();
  c.fillStyle='#3a2414';c.textAlign='center';c.textBaseline='middle';c.fillText(q.text,x,y+h*.54);c.restore()}
const orderBanner=(v,t)=>v.B.fx.banner(v.paused?`${t} · on Resume`:t);
const ACK_GO=new Set(['attack','advance','charge','flank','auto','move','shoot']);
function drawAcks(v,c){
  const now=performance.now(),z=v.view.z;v.acks=(v.acks||[]).filter(a=>now-a.t<ACK_TIME&&a.r.n);
  for(const {r,kind,t} of v.acks){const u=(now-t)/ACK_TIME,a=u<.12?u/.12:1-(u-.12)/.88,live=r.men.filter(m=>m.alive);if(!live.length)continue;
    const go=ACK_GO.has(kind),hot=kind==='charge'||kind==='auto'||kind==='attack',col=hot?'255,150,96':go?'255,226,140':['fire','counter','walls','houses'].includes(kind)?'255,176,112':'170,220,255',grow=v.calm?3:2+7*Math.min(1,u*3);
    const x0=Math.min(...live.map(m=>m.x))-grow-3,x1=Math.max(...live.map(m=>m.x))+grow+3,y0=Math.min(...live.map(m=>m.y))-grow-2,y1=Math.max(...live.map(m=>m.y))+grow+3,q=[P(x0,y0),P(x1,y0),P(x1,y1),P(x0,y1)];
    c.lineJoin=c.lineCap='round';c.beginPath();q.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=`rgba(${col},${.26*a})`;c.fill();c.lineWidth=2.4/z;c.strokeStyle=`rgba(${col},${.95*a})`;c.stroke();
    // Which way: to the place, to the enemy, or a firm bar in front of a unit that stands.
    const to=r.goal||(r.forced?.n?r.forced:r.target?.n?r.target:null),cx=(x0+x1)/2,cy=(y0+y1)/2,f=to&&go?Math.atan2(to.y-cy,to.x-cx):r.side===0?-Math.PI/2:Math.PI/2,dx=Math.cos(f),dy=Math.sin(f),reach=Math.min(Math.abs(dx)>.01?(x1-x0)/2/Math.abs(dx):1e9,Math.abs(dy)>.01?(y1-y0)/2/Math.abs(dy):1e9);
    if(go){const step=v.calm?0:(now-t)/1000*16%9,wide=8;for(let k=0;k<3;k++){const e=reach+3+k*9+step,tip=P(cx+dx*(e+6),cy+dy*(e+6)),l=P(cx+dx*e-dy*wide,cy+dy*e+dx*wide),h=P(cx+dx*e+dy*wide,cy+dy*e-dx*wide);
        for(const [w,s]of[[5.2,`rgba(26,20,12,${.55*a})`],[2.8,`rgba(${col},${a})`]]){c.lineWidth=w/z;c.strokeStyle=s;c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(tip[0],tip[1]);c.lineTo(h[0],h[1]);c.stroke()}}}
    else{const y=r.side===0?y0-4:y1+4,p=P(x0+2,y),h=P(x1-2,y);for(const [w,s]of[[6,`rgba(26,20,12,${.5*a})`],[3.4,`rgba(${col},${a})`]]){c.lineWidth=w/z;c.strokeStyle=s;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(h[0],h[1]);c.stroke()}}}
}
function armyOrder(v,kind){
  const B=v.B,sel=selOf(v),units=(sel.length?sel:B.regs.filter(r=>r.side===v.ps&&r.n&&r.type!=='gen'&&!r.broken)).filter(r=>!busyWild(v,r));
  const plan={...PLANS[kind]};if(!PLANS[kind])return;
  // Before closed walls the guns must first open a way in.
  const shut=v.ps===0&&!!B.seg&&!B.breaches.length;if(shut)plan.guns='walls';
  if(!sel.length)B.orders[v.ps]={...plan};
  for(const r of units)leaveSquare(r);if(plan.foot==='ready')spreadLine(B,units);
  for(const r of units){const o=plan[grp(r.type)];leaveWallPost(r);r.wallTarget=r.houseTarget=r.gap=null;r.manualFace=false;r.ord=sel.length?o:null;r.goal=null;r.forced=null;r.focusMan=null;r.flanked=false;r.flankPoint=null;r.dug=false;r.digT=0;
    if(o==='ready'){orderFormation(r,'line');r.target=null;r.retarget=0}else if(isFoot(r.type)&&r.formOrder)orderFormation(r,'auto');if(o==='charge'&&isFoot(r.type))changeFormation(r,'line');heed(B,r)}
  for(const g of['foot','horse','guns'])obeyed(v,units.filter(r=>grp(r.type)===g),plan[g]);
  if(plan.foot==='attack')v.trainedOrder=true;
  orderBanner(v,shut&&kind!=='hold'?units.some(r=>isGun(r.type))?'Guns on the walls! The foot waits for the gap, then storms in':'To the walls! They go in at the first gap':{attack:'The army goes forward!',hold:'Stand firm and fire at will',charge:'Charge! Charge!'}[kind]);SND.command(true);if(kind==='charge'){readyVolley(B,v.ps,false);SND.bugle();SND.cheer(.5)}else if(kind==='attack')SND.cheer(.3);
}
function renderBattleUI(v){
  const focused=document.activeElement,focusData=focused?.closest?.('#bctl,#bquick,#bbar')?{...focused.dataset}:null;
  const B=v.B,dis=B.routing>=0?'disabled':'';
  $('bexpand').textContent=v.expanded?'Restore view':'Expand battlefield';$('bexpand').setAttribute('aria-pressed',String(!!v.expanded));$('borders').textContent=v.ordersOpen?'Hide orders':'Show orders';$('borders').setAttribute('aria-expanded',String(!!v.ordersOpen));
  if(v.ps<0){$('bctl').innerHTML='';$('bquick').innerHTML='';$('bbar').innerHTML='';return}
  const sel=selOf(v),groups=sel.length?[...new Set(sel.map(r=>grp(r.type)))]:[],has=g=>B.regs.some(r=>r.side===v.ps&&r.n&&grp(r.type)===g),troops=troopsOf(v),foot=troops.filter(r=>isFoot(r.type)),slid=$('btools')?.scrollLeft||0;
  const ob=(g,val,active)=>`<button class="btn sm border-option ${active===val?'brass':''}" data-act="bo" data-g="${g}" data-v="${val}" aria-pressed="${active===val}" ${dis}><b>${ORDN[val]}</b><small>${ORDER_HELP[val]}</small></button>`;
  const orders=(g,selected)=>{const active=troops.filter(r=>grp(r.type)===g),opts=ORDS[g].filter(o=>gunOrderFits(v,o));
    return `<div class="order-section"><div class="lbl">${{foot:'Infantry orders',horse:'Cavalry orders',guns:'Artillery orders'}[g]}${selected?'':' · whole army'}</div><div class="order-grid">${opts.map(o=>ob(selected?'sel-'+g:g,o,active.length&&active.every(r=>doing(B,r)===o&&!personnelTarget(r))?o:'')).join('')}</div></div>`};
  const training=v.o.guided?`<div class="bsel">${!v.trainedOrder?'Tap Foot, then Attack!':!v.trainedResume?'Press Resume to let orders take effect.':!v.trainedFlank?'Tap Horse, then Flank.':'Training complete. Pause any time to give orders.'}</div>`:'';
  $('battle').classList.toggle('sheet-open',!!v.more);
  $('bbar').innerHTML=commandBar(v,sel,groups,dis);if($('btools'))$('btools').scrollLeft=slid;
  $('bquick').innerHTML=`<button id="bpause" class="btn brass" data-act="bpause" aria-pressed="${!!v.paused}" ${dis}>${v.paused?'Resume':'Pause'}</button><button class="btn" data-act="bspeed" aria-label="Battle speed">×${v.speed}</button><button id="bvolley" class="btn" data-act="bvolley" ${dis}>Volley!</button><button id="brally" class="btn" data-act="brally">Rally</button><button class="btn" data-act="bmore" aria-expanded="${!!v.more}">${v.more?'Close':'More'}</button>`;
  $('bctl').innerHTML=`${training}<div class="order-section sheet-head"><b>${sel.length?`${sel.length} unit${sel.length===1?'':'s'} selected`:'Whole army'}</b>${sel.length?'<button class="btn sm" data-act="bdesel">Whole army</button>':''}</div>
    ${sel.length?'<div class="bsel" id="bunitstatus"></div>':''}
    ${sel.length?groups.map(g=>orders(g,true)).join(''):['foot','horse','guns'].filter(has).map(g=>orders(g,false)).join('')}
    ${v.ps===0&&B.seg?`<div class="order-section"><div class="lbl">Siege</div><p class="order-help" id="bsiegestatus"></p>${B.town?'<p class="order-help">Hit houses: the guns take one house after another. Or tap a house to fire at that one.</p>':''}</div>`:''}
    <details class="order-section"><summary>Uniforms &amp; roles</summary>${[v.o.af,v.o.df].map(f=>{const N=NF(f);return `<p class="order-help"><span class="sw" style="background:${N.coat}"></span><b>${esc(N.name)}</b> · ${uniformStyle(N).label}</p>`}).join('')}<p class="order-help">Tall caps: grenadiers, the infantry of an army with much experience. Short green jackets: rangers, its militia. Gunners: one in shirt and apron rams, one brings powder and ball, the captain with the feather fires.</p></details>
    <details class="order-section"><summary>Why these troops are acting this way</summary><div class="battle-advice" id="badvice"></div></details>
    ${v.more?`<div class="row"><button class="btn sm" data-act="bskip" ${dis}>Skip to result</button></div>`:''}`;
  refreshBattleStatus(v);
  if(focusData){const buttons=[...($('battle').querySelectorAll?.('button')||[])];(buttons.find(b=>!b.disabled&&['act','g','v'].every(k=>b.dataset[k]===focusData[k]))||$('bpause'))?.focus?.()}
}
function chooseWallPoint(v,x,y){
  const B=v.B,i=B.seg&&nearWall(B,x,y)?segOf(B,x,y):-1;
  const gap=B.seg?.[i]<=0;
  if(!(B.seg?.[i]>=0)){B.fx.banner('Tap a piece of the wall, or a gap in it');return false}
  const selected=selOf(v),guns=(selected.length?selected:B.regs.filter(r=>r.side===v.ps)).filter(r=>r.side===v.ps&&(gap?orderGap:orderWallTarget)(B,r,i));
  if(!guns.length){B.fx.banner('Select attacking field guns or howitzers first.');return false}
  v.sel=guns;v.group=wholeGroup(v,guns,'guns')?'guns':null;v.wallAimMode=false;v.moveMode=false;obeyed(v,guns,'walls');orderBanner(v,gap?'The guns fire on the men in the ruins':`${guns.length} batteries target wall section ${i+1}`);SND.command();renderBattleUI(v);return true;
}
// A finger is less steady than a mouse: a small slip is still a tap.
const slip=e=>e.pointerType==='touch'?13:7;
// zoom and pan: pinch or wheel to zoom, drag to pan, Follow to return to the automatic camera
const PTR=new Map();let pinch0=0,pinchMid=null,dragged=false;
function clearPointers(){PTR.clear();pinch0=0;pinchMid=null;dragged=false;if(BV){BV.dragUnit=null;BV.dragTo=null}}
addEventListener('blur',clearPointers);document.addEventListener('visibilitychange',clearPointers);
const ZOOM_MAX=10;
function camManual(v){if(!v.manual){const c=v.cam||{z:1,x:FW/2,y:FH/2};v.manual={z:c.z,x:c.x,y:c.y}}$('bzauto').classList.remove('brass');return v.manual}
// Zoom keeps the point under the fingers (or the cursor) in place.
function camZoom(v,f,cx,cy){
  const m=camManual(v),z=clamp(m.z*f,1,ZOOM_MAX);
  if(cx!=null&&v.view){const rc=bcv.getBoundingClientRect(),dx=(cx-rc.left)/v.s-(v.viewW||FW)/2,dy=(cy-rc.top)/v.s-FH/2;m.x+=dx/m.z-dx/z;m.y+=dy/m.z-dy/z}
  m.z=z;
}
function camFort(v){if(!v.o.fortKind)return;v.fortCam=true;v.manual={z:v.o.fortKind==='capital'?clamp((v.viewW||FW)/330,1.2,1.7):clamp((v.viewW||FW)/245,1.5,2.2),x:FW/2,y:150};$('bzauto').classList.remove('brass');$('bzfort').classList.add('brass')}
// A tap picks the formation whose nearest soldier is closest to the finger, not whose centre is.
const HOUSE_NAME={church:'church',barn:'barn'};
function tappedHouse(v,vx,vy){if(v.ps!==0||!v.B.town)return null;let best=null,bd=1e9;for(const h of v.B.town){if(h.gone)continue;const q=P(h.x+h.w/2,h.y+h.h),d=Math.abs(q[0]-vx);if(d<17*q[2]&&vy<q[1]+5*q[2]&&vy>q[1]-34*q[2]&&d+Math.abs(vy-q[1]+12*q[2])<bd){bd=d+Math.abs(vy-q[1]+12*q[2]);best=h}}return best}
function hitUnit(v,cx,cy){
  const rc=bcv.getBoundingClientRect(),sx=(cx-rc.left)/v.s,sy=(cy-rc.top)/v.s,vx=v.view.L+sx/v.view.z,vy=v.view.Tp+sy/v.view.z;
  let best=null,bd=22/(v.s*v.view.z);
  for(const r of v.B.regs){if(!r.n||r.type==='gen'||unseen(v,r))continue;
    for(const m of r.men){if(!m.alive)continue;const q=P(m.x,m.y),d=Math.hypot(q[0]-vx,q[1]-7*q[2]-vy)-(r.side===v.ps?1.5:0);if(d<bd){bd=d;best=r}}}
  return{best,vx,vy,off:bd};
}
bcv.addEventListener('pointerdown',e=>{const v=BV;if(v&&!v.resolving&&v.view&&v.ps>=0&&v.B.routing<0&&PTR.size===0){const h=hitUnit(v,e.clientX,e.clientY);v.dragUnit=!v.wallAimMode&&h.best&&h.best.side===v.ps&&!h.best.broken&&selOf(v).includes(h.best)?h.best:null;v.dragTo=null}
  bcv.setPointerCapture?.(e.pointerId);
  if(PTR.size>=2)return;PTR.set(e.pointerId,{x:e.clientX,y:e.clientY});dragged=PTR.size===2;if(PTR.size===2&&v){v.dragUnit=null;v.dragTo=null}if(PTR.size===2){const[a,b]=[...PTR.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);pinchMid={x:(a.x+b.x)/2,y:(a.y+b.y)/2}}});
bcv.addEventListener('pointermove',e=>{const v=BV,p=PTR.get(e.pointerId);if(!v||!p||v.resolving)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(PTR.size===1&&v.dragUnit){if(!dragged&&Math.hypot(dx,dy)<slip(e))return;dragged=true;const h=hitUnit(v,e.clientX,e.clientY);v.dragTo={x:h.vx,y:h.vy};return}
  if(PTR.size===1){if(!dragged&&Math.hypot(dx,dy)<slip(e))return;dragged=true;const m=camManual(v);m.x-=dx/(v.s*m.z);m.y-=dy/(v.s*m.z);PTR.set(e.pointerId,{x:e.clientX,y:e.clientY})}
  else if(PTR.size===2){PTR.set(e.pointerId,{x:e.clientX,y:e.clientY});const[a,b]=[...PTR.values()],d=Math.hypot(a.x-b.x,a.y-b.y),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    if(pinch0>8){camZoom(v,d/pinch0,mid.x,mid.y);if(pinchMid){const m=camManual(v);m.x-=(mid.x-pinchMid.x)/(v.s*m.z);m.y-=(mid.y-pinchMid.y)/(v.s*m.z)}dragged=true}pinch0=d;pinchMid=mid}});
const ptrEnd=e=>{const v=BV;
  if(v&&v.dragUnit&&v.dragTo&&dragged&&e.type==='pointerup'){const lead=v.dragUnit,sel0=selOf(v),sel=sel0.includes(lead)?sel0:[lead],g=UP(v.dragTo.x,v.dragTo.y);
    for(const r of sel){leaveWallPost(r);r.wallTarget=r.houseTarget=r.gap=null;r.manualFace=false;r.goal={x:clamp(g.x+r.x-lead.x,10,FW-10),y:clamp(g.y+r.y-lead.y,10,FH-10)};r.forced=null;r.focusMan=null;r.dug=false;heed(v.B,r)}
    v.sel=sel;obeyed(v,sel,'move');orderBanner(v,`${sel.length>1?sel.length+' units move':lead.label+' moves'} to the new position`);SND.command();renderBattleUI(v)}
  if(v){v.dragUnit=null;v.dragTo=null}PTR.delete(e.pointerId);if(PTR.size<2){pinch0=0;pinchMid=null}};
// While a battle keeps the phone busy it can drop the "click" of a tap that is followed quickly by another one.
// So a finger counts the moment it lifts, on the field and on the battle buttons, and the click that may still follow is ignored.
let finger=null,lifted=[];
const counted=e=>{lifted=lifted.filter(q=>performance.now()-q.t<700);lifted.push({x:e.clientX,y:e.clientY,t:performance.now()})};
const sameButton=(a,b)=>a&&b&&a.dataset.act===b.dataset.act&&a.dataset.v===b.dataset.v&&a.dataset.g===b.dataset.g;
document.addEventListener('pointerdown',e=>{finger=null;if(e.pointerType!=='touch'||!BV||BV.closed||!e.isPrimary)return;const b=e.target.closest?.('#bbar button[data-act],#bquick button[data-act]');if(b)finger={b,x:e.clientX,y:e.clientY}});
document.addEventListener('pointercancel',()=>{finger=null});
document.addEventListener('pointerup',e=>{const f=finger;finger=null;if(!f||e.pointerType!=='touch'||Math.hypot(e.clientX-f.x,e.clientY-f.y)>14)return;const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('button[data-act]');if(!sameButton(f.b,b)||b.disabled)return;counted(e);b.click()});
addEventListener('click',e=>{if(!e.isTrusted||!lifted.length)return;const i=lifted.findIndex(q=>performance.now()-q.t<700&&Math.hypot(q.x-e.clientX,q.y-e.clientY)<16);if(i>=0){lifted.splice(i,1);e.stopImmediatePropagation();e.preventDefault()}},true);
bcv.addEventListener('pointerup',e=>{if(e.pointerType==='touch'&&PTR.size===1&&PTR.has(e.pointerId)&&!dragged&&BV&&!BV.closed){counted(e);ptrEnd(e);tapField(e)}else ptrEnd(e)});bcv.addEventListener('pointercancel',ptrEnd);bcv.addEventListener('lostpointercapture',e=>PTR.delete(e.pointerId));
// Phones must leave the two-finger touch to the battle, not zoom the whole page.
for(const k of['touchstart','touchmove'])bcv.addEventListener(k,e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
// A mouse wheel turns in notches. A trackpad sends many small steps, pinched (with Ctrl) or not: the picture grows by as much as the fingers moved.
bcv.addEventListener('wheel',e=>{if(!BV||BV.resolving)return;e.preventDefault();if(!e.deltaY)return;const notch=!e.ctrlKey&&(e.deltaMode===1||Math.abs(e.wheelDeltaY||0)>=120),f=notch?e.deltaY<0?1.15:1/1.15:clamp(Math.exp(-e.deltaY*(e.ctrlKey?.01:.004)),.8,1.25);camZoom(BV,f,e.clientX,e.clientY);$('bzfort').classList.remove('brass')},{passive:false});
// Safari on a Mac tells of a trackpad pinch as a gesture; on a phone the two fingers above already do it.
let bGest=1;bcv.addEventListener('gesturestart',e=>{bGest=e.scale||1});bcv.addEventListener('gesturechange',e=>{if(!BV||BV.resolving||PTR.size)return;camZoom(BV,e.scale/bGest,e.clientX,e.clientY);bGest=e.scale;$('bzfort').classList.remove('brass')});
bcv.style.touchAction='none';
bcv.addEventListener('click',e=>tapField(e));
function tapField(e){
  if(dragged){dragged=false;return}
  const v=BV;if(!v||v.closed||v.resolving||v.ps<0||!v.view||v.B.routing>=0)return;
  const tap=hitUnit(v,e.clientX,e.clientY),{vx,vy}=tap,sel=selOf(v);let best=tap.best;
  // With only guns chosen, a tap on a house means the house, unless the finger is right on a man in front of it.
  if(best&&best.side!==v.ps&&sel.length&&sel.every(r=>isGun(r.type))&&tap.off>5/(v.s*v.view.z)&&tappedHouse(v,vx,vy))best=null;
  if(v.wallAimMode){const g=UP(vx,vy);chooseWallPoint(v,g.x,g.y);return}
  // A tap on a unit of yours chooses that one alone; a second tap lets it go. "Add" collects several.
  if(best&&best.side===v.ps){
    if(best.broken){v.B.fx.banner(`${best.label} is running and hears no orders`);return}
    const had=!v.group&&sel.includes(best);if(!v.addMode)v.more=false;pickUnits(v,v.addMode?(sel.includes(best)?sel.filter(r=>r!==best):[...sel,best]):had&&sel.length===1?[]:[best])}
  else if(sel.length){
    if(best){for(const r of sel){leaveWallPost(r);r.wallTarget=r.houseTarget=r.gap=null;r.manualFace=false;r.forced=best;r.focusMan=null;r.goal=null;if(isFoot(r.type)&&!['charge','ready'].includes(ordOf(v.B,r)))r.ord='attack';if(isHorse(r.type)&&!['shoot','flank'].includes(ordOf(v.B,r)))r.ord='charge';if(isGun(r.type)){if(isGun(best.type))r.ord='counter';else if(['walls','houses','stand'].includes(ordOf(v.B,r)))r.ord='fire'}heed(v.B,r)}
      for(const r of sel)obeyed(v,[r],isGun(r.type)?'fire':ordOf(v.B,r));const note=isGun(best.type)?gunsNote(v.B,sel):'';orderBanner(v,note||`${sel.length>1?sel.length+' units':sel[0].label} ordered against ${best.label}`)}
    else if(!v.moveMode&&(h=>h&&sel.some(r=>isGun(r.type)))(tappedHouse(v,vx,vy))){const h=tappedHouse(v,vx,vy),guns=sel.filter(r=>orderHouse(v.B,r,h));obeyed(v,guns,'houses');orderBanner(v,`${guns.length>1?guns.length+' batteries fire':guns[0]?.label+' fire'} on the ${HOUSE_NAME[h.kind]||'house'}`);SND.command();renderBattleUI(v);return}
    else if(v.moveMode){const g=UP(vx,vy),cx=sel.reduce((a,r)=>a+r.x,0)/sel.length,cy=sel.reduce((a,r)=>a+r.y,0)/sel.length;
      for(const r of sel){leaveWallPost(r);r.wallTarget=r.houseTarget=r.gap=null;r.manualFace=false;r.goal={x:clamp(g.x+r.x-cx,10,FW-10),y:clamp(g.y+r.y-cy,10,FH-10)};r.forced=null;r.focusMan=null;r.dug=false;heed(v.B,r)}
      obeyed(v,sel,'move');orderBanner(v,`${sel.length>1?sel.length+' units move':sel[0].label+' moves'} to the new position`)}
    // Empty ground lets the choice go. While adding units a near miss changes nothing.
    else{if(!v.addMode){pickUnits(v,[]);renderBattleUI(v)}return}
    SND.command();v.moveMode=v.addMode=false;if(v.group==='all')pickUnits(v,[]);
  }else{const h=tappedHouse(v,vx,vy),guns=h?v.B.regs.filter(r=>r.side===v.ps&&orderHouse(v.B,r,h)):[];if(guns.length){obeyed(v,guns,'houses');orderBanner(v,`The guns fire on the ${HOUSE_NAME[h.kind]||'house'}`);SND.command()}}
  if(v.expanded&&selOf(v).length){v.ordersOpen=true;$('battle').classList.add('orders-open')}
  renderBattleUI(v);
}
document.addEventListener('click',e=>{const v=BV;if(!v||v.closed||!selOf(v).length||e.target===bcv||e.target.closest('#bctl,#bquick,#bbar,#bzoom,#bres,button,input,select,details'))return;pickUnits(v,[]);renderBattleUI(v)});
// What the ear hears follows what the eye sees: night, first light, mist or wood, and how much is burning. All forests sound the same, so that the silence gives no ambush away.
function battleMood(v){const B=v.B;SND.mood(B.night?nightness(B)>.5?'night':'dawn':v.o.fortKind?null:B.terrain==='forest'?'forest':v.o.light==='mist'?'mist':null);
  if(B.night)SND.fires(Math.min(1,.3+(v.fires?.length||0)*.05+(v.airSite?.heaps||[]).filter(h=>h.l<40).length*.14+(v.houses||[]).filter(h=>h.fire&&!h.gone).length*.08));
  for(const r of B.regs)if(r.type==='war'&&r.n&&!r.broken){const run=r.moving&&(r.bayonet||r.mode==='charge');if(run&&!r.cried&&!unseen(v,r))SND.warCry(...SND.at(r.x,r.y));r.cried=run}}
function liveBattle(o){
  startBattleArt();
  return new Promise(resolve=>{
    o.perk=[perkOf(o.af),perkOf(o.df)];const B=makeBattle(o),ps=o.af===0?0:o.df===0?1:-1;B.player=ps;if(ps>=0)B.orders[ps]={foot:'ready',horse:'wait',guns:ps===0&&B.seg?'walls':'stand'};if(ps>=0)formLines(B,true);
    const reviewFire=location.hash==='#practice-fire'||location.hash==='#practice-close';
    if(reviewFire&&ps>=0)B.orders[ps]={foot:'advance',horse:'charge',guns:'fire'};
    $('battle').classList.remove('expanded','orders-open');
    const v={B,o,ps,more:!!o.guided,speed:PREFS.speed||1,resolve,smoke:[],flash:[],dust:[],boom:[],spark:[],spray:[],blood:[],falls:[],banners:[],houses:[],dead:[],dragUnit:null,dragTo:null,showRanges:false,acc:0,last:0,finished:false,closed:false,sel:[],low:false,frameAvg:0,frameCount:0};
    v.paused=!!o.guided;BV=v;$('battle').hidden=false;$('bres').hidden=true;syncOverlayFocus();$('bzauto').classList.add('brass');
    if(location.hash==='#practice-close')v.manual={z:4,x:FW/2,y:290};
    if(location.hash==='#review-fort')camFort(v);
    if(location.hash==='#review-forest'||location.hash==='#review-river'||location.hash==='#review-hills')v.manual={z:1.25,x:FW/2,y:FH/2};
    clearPointers();v.calm=reducedMotion();
    const tl=T(o.p),wk=o.fortKind;
    $('btitle').textContent=o.place?`${wk?'Siege':'Battle'} of ${o.place}`:`Battle of ${placeName(o.p)}`;
    $('bsub').textContent=cap1(`${fname(o.af)} attacks ${o.def&&cnt(o.def)?fname(o.df):o.df===CITYF?o.rebels?'the rebels':'the garrison':'the '+fname(o.df)+' garrison'} · ${TER[o.terrain||tl.t].n.toLowerCase()}${o.river?' across a river':''}${wk==='fort'?' · stone star fort':wk==='palisade'?' · wooden fort':o.trench?' · trenches':wk==='capital'?(o.city?' · walled city':' · city walls'):''}`);
    $('bzfort').hidden=!wk;$('bzfort').textContent=wk==='capital'?'View city':'View fort';$('bzfort').classList.toggle('brass',location.hash==='#review-fort');
    renderBattleUI(v);$('bpause')?.focus?.();sizeBattle(v);drawGround(v);B.fx=fxOf(v);SND.init();SND.syncBattle(v);SND.music(true,true);battleMood(v);
    let reviewWarmup=reviewFire?(location.hash==='#practice-close'?150:690):0;
    if(location.hash!=='#review-fort'){if(ps>=0)B.fx.banner('Tap Attack! or pick your troops below.');const gn=o.gen||[];if(gn[0]||gn[1])B.fx.banner([gn[0]?`${gn[0].name} attacks`:'',gn[1]?`${gn[1].name} defends`:''].filter(Boolean).join(' · '))}
    let uiT=0;
    const frame=now=>{
      if(v.closed)return;
      const dt=v.last?Math.min(.1,(now-v.last)/1000):0;v.last=now;v.frameDt=dt||1/60;
      v.artWait=battleTerrainPending>0||!M3D.prepare(v,NA3(o),dt);
      if(!v.artWait&&reviewWarmup){for(let i=0;i<reviewWarmup&&!B.done;i++){stepBattle(B,1/30);tickFx(v,1/30)}reviewWarmup=0}
      if(dt){v.frameAvg=v.frameAvg?v.frameAvg*.96+dt*.04:dt;if(++v.frameCount>120){v.low=v.frameAvg>1/29;v.frameCount=0}}
      let advanced=0;
      if(!v.artWait&&!B.done&&!v.paused&&!v.resolving){if(v.slowT>0)v.slowT-=dt;v.acc+=dt*v.speed*BATTLE_PACE*(v.slowT>0?.3:1);let n=0;while(v.acc>=1/30&&n++<16){stepBattle(B,1/30);v.acc-=1/30;advanced+=1/30}}
      if(!v.paused&&!B.done){if(B.regs.some(r=>r.n&&r.moving&&isHorse(r.type))){SND.hooves();SND.neigh()}
        SND.ambience()}
      battleMood(v);SND.syncBattle(v);
      if(advanced&&!v.low)for(const r of B.regs)if(r.n&&r.moving&&Math.random()<advanced*(isHorse(r.type)?22:isFoot(r.type)?5:0)){const m=r.men[(Math.random()*r.men.length)|0];if(m.alive)v.dust.push({x:m.x,y:m.y+2,r:1.2,g:isHorse(r.type)?9:4,a:isHorse(r.type)?.34:.18,l:0,max:.9})}
      if(advanced)runningFx(v,advanced);
      v.shake=(v.shake||0)*Math.exp(-dt*7);
      tickFx(v,B.done?dt:advanced);drawBattle(v);
      if((uiT+=dt)>.3){uiT=0;$('bstat').innerHTML=statHtml(v);if(!v.resolving)refreshBattleStatus(v)}
      if(B.done&&!v.finished&&!v.resolving){v.finished=true;setTimeout(()=>finishBattle(v),500)}
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
function finishBattle(v){
  const B=v.B,o=v.o;v.sel=[];
  const aL=battleLosses(B,o.att,0),dL=o.def?battleLosses(B,o.def,1):garLoss(B,o.gar);
  v.result={aw:B.loser===1,aL,dL,genDied:B.genDied,explanation:battleExplanation(B)};SND.ending(v.ps<0||(v.ps===0)===(B.loser===1));if(v.ps<0)SND.won=false;renderBattleUI(v);
  const mine=v.ps>=0?(v.ps===0)===v.result.aw:null,why=battleCauses(B,[fname(o.af),fname(o.df)]).slice(0,2);
  $('bres').innerHTML=`<h2>${mine==null?'':mine?'Victory at ':'Defeat at '}${o.place||placeName(o.p)}</h2>
   <p>${cap1(fname(o.af))} lost ${lossStr(aL)}.</p><p>The defenders lost ${lossStr(dL)}.</p>
   <p style="color:var(--muted);font-size:13px">${cap1(v.result.aw?fname(o.af):fname(o.df))} holds the field.${B.wallMax&&B.wallHp<B.wallMax?` The walls stand at ${Math.round(B.wallHp/B.wallMax*100)}%.`:''}${B.genDied.some(Boolean)?' A general has fallen.':''} The fallen lie where they fell.</p>
   <h3>Why the battle ended</h3>${why.map((x,i)=>`<p${i?' class="note"':''}>${esc(x.text)}.</p>`).join('')}${v.result.explanation.length>1?`<details><summary>Recorded turning points</summary><ul>${v.result.explanation.slice(1).map(t=>`<li>${esc(t)}</li>`).join('')}</ul><p>Recorded events from this battle. Times use the battle clock.</p></details>`:''}
   <button class="btn brass" data-act="bdone">Return to the map</button>`;
  $('bres').hidden=false;syncOverlayFocus();$('bres').querySelector?.('button')?.focus?.();
}

/* ============ rendering: map ============ */
const cv=$('map'),ctx=cv.getContext('2d');let ts=34;
// Phones start with the bigger card; the player's own choice is remembered.
const cardTall=()=>PREFS.tall??innerHeight<900;
// Nothing chosen: the card has little to say, so the map takes the room.
const mapFirst=()=>!!S&&S.sel==null&&UI.tab==='tile';
// The list of lands needs the height more than the map does.
const mapShape=()=>mapFirst()?'open':UI.tab==='lands'?'lands':'';
// A margin of sea around the outer lands, so that their towns, armies and names show in full and can be brought to the middle.
const EDGE=.5,mapW=()=>MW+EDGE*2,mapH=()=>MH+EDGE*2;
function sizeMap(keep=false){
  const short=innerWidth>innerHeight&&innerHeight<=520&&innerWidth<860,wide=innerWidth>=860||short,tall=!wide&&cardTall(),open=tall&&mapFirst();UI.mapOpen=mapShape();
  const availW=short?innerWidth*.5-20:wide?Math.min(innerWidth-32-410,760):$('app').clientWidth-32;
  const availH=short||tall?innerWidth*2:wide?innerHeight-150:innerHeight*.5;
  ts=Math.max(18,Math.floor(Math.min(availW/mapW(),availH/mapH(),60)*UI.zoom*2)/2);
  const dpr=Math.min(2,devicePixelRatio||1);cv.width=mapW()*ts*dpr;cv.height=mapH()*ts*dpr;cv.style.width=mapW()*ts+'px';cv.style.height=mapH()*ts+'px';
  ctx.setTransform(dpr,0,0,dpr,EDGE*ts*dpr,EDGE*ts*dpr);
  const wrap=$('mapwrap');wrap.style.height=short?'':open?Math.round(Math.min(mapH()*ts/UI.zoom+2,innerHeight-268))+'px':tall?Math.max(132,Math.round(innerHeight*(innerHeight<720?.24:.34)*(UI.tab==='lands'?.68:1)))+'px':UI.zoom>1?Math.round(Math.min(availH,mapH()*ts/UI.zoom)+2)+'px':'';
  $('grip').style.visibility=open?'hidden':'';$('grip').textContent=tall?'▼ Map':'▲ Card';$('grip').title=tall?'Show the whole map':'Make the card bigger';if((tall||short)&&!keep)centreMap();
  $('mapnotes').style.width=Math.min(wrap.clientWidth,mapW()*ts)+'px';$('mapfort').style.top=Math.min(wrap.clientHeight,mapH()*ts)-54+'px';
}
function centreMap(){const a=S?.sel!=null?G.c[S.sel]:null,w=$('mapwrap');if(a){w.scrollLeft=(a[0]+EDGE)*ts-w.clientWidth/2;w.scrollTop=(a[1]+EDGE)*ts-w.clientHeight/2}}
// Two fingers zoom the campaign map; one finger moves it. The picture stretches while fingers are down and is redrawn sharp after.
const MAX_ZOOM=3;let mapPinch=null,mapPinchEnd=-1e9;
function zoomMap(z,x,y,done=true){
  const w=$('mapwrap'),a=cv.getBoundingClientRect(),fx=(x-a.left)/a.width,fy=(y-a.top)/a.height;z=clamp(z,1,MAX_ZOOM);
  if(done){UI.zoom=z<1.06?1:z;sizeMap(true);draw()}else{const k=z/UI.zoom;cv.style.width=mapW()*ts*k+'px';cv.style.height=mapH()*ts*k+'px'}
  const b=cv.getBoundingClientRect();w.scrollLeft+=b.left+fx*b.width-x;w.scrollTop+=b.top+fy*b.height-y;
}
const twoFingers=e=>{const[a,b]=e.touches;return{d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2}};
{const w=$('mapwrap');
  w.addEventListener('touchstart',e=>{if(e.touches.length!==2||!S)return;e.preventDefault();const q=twoFingers(e);w.style.height=w.clientHeight+'px';mapPinch={...q,d0:Math.max(20,q.d),z0:UI.zoom,z:UI.zoom}},{passive:false});
  w.addEventListener('touchmove',e=>{if(!mapPinch||e.touches.length<2)return;if(e.cancelable)e.preventDefault();const q=twoFingers(e);w.scrollLeft-=q.x-mapPinch.x;w.scrollTop-=q.y-mapPinch.y;mapPinch.x=q.x;mapPinch.y=q.y;mapPinch.z=clamp(mapPinch.z0*q.d/mapPinch.d0,1,MAX_ZOOM);zoomMap(mapPinch.z,q.x,q.y,false)},{passive:false});
  const end=e=>{if(!mapPinch||e.touches.length>1)return;const q=mapPinch;mapPinch=null;mapPinchEnd=performance.now();zoomMap(q.z,q.x,q.y)};
  w.addEventListener('touchend',end);w.addEventListener('touchcancel',end);
  // A trackpad pinch arrives as a wheel with Ctrl held, in Safari as a gesture. A mouse wheel turns in notches and zooms too; two fingers on a trackpad still move the map.
  const notch=e=>e.deltaMode===1||!e.deltaX&&Math.abs(e.wheelDeltaY||0)>=120&&Math.abs(Math.abs(e.wheelDeltaY)-3*Math.abs(e.deltaY))>1;
  w.addEventListener('wheel',e=>{if(!S||!e.ctrlKey&&!notch(e))return;e.preventDefault();zoomMap(UI.zoom*(notch(e)?e.deltaY<0?1.15:1/1.15:Math.exp(-e.deltaY*.01)),e.clientX,e.clientY)},{passive:false});
  let g0=1;w.addEventListener('gesturestart',()=>{g0=UI.zoom});w.addEventListener('gesturechange',e=>{if(S&&!mapPinch&&performance.now()-mapPinchEnd>400)zoomMap(g0*e.scale,e.clientX,e.clientY)});
}
// iPhones show a pressed button only on a page that listens for touches.
document.addEventListener('touchstart',()=>{},{passive:true});
// iPhones would otherwise zoom the whole page.
for(const k of['gesturestart','gesturechange'])document.addEventListener(k,e=>e.preventDefault(),{passive:false});
const INK='#2a2016';
function provPath(p){const o=G.outline[p];ctx.beginPath();ctx.moveTo(o[0][0]*ts,o[0][1]*ts);for(let k=1;k<o.length;k++)ctx.lineTo(o[k][0]*ts,o[k][1]*ts);ctx.closePath()}
function polyline(pts){ctx.beginPath();ctx.moveTo(pts[0][0]*ts,pts[0][1]*ts);for(let k=1;k<pts.length;k++)ctx.lineTo(pts[k][0]*ts,pts[k][1]*ts)}
// The map shows more the closer you look: realms, great cities and armies from afar, everything else up close.
const mapNear=()=>ts>=38;
const MAP_LAND={plains:'#cfc7a3',forest:'#b3bb92',hills:'#c6b48f',water:'#7f9fb3'},MAP_SNOW={plains:'#f3f6f8',forest:'#e3eae9',hills:'#e9edf1',water:'#a9c2d1'};
function drawTerrain(p){
  const t=T(p),snow=isWinter();ctx.fillStyle=(snow?MAP_SNOW:MAP_LAND)[t.t];provPath(p);ctx.fill();if(t.o!=null){ctx.fillStyle=hexA(NF(t.o).col,snow?.3:.5);ctx.fill()}
  if(t.t==='plains'||t.t==='water'&&!mapNear())return;
  ctx.save();ctx.clip();ctx.strokeStyle='rgba(42,32,22,.3)';ctx.lineWidth=1;
  for(const[mx,my]of G.marks[p].filter((_,k)=>k%(mapNear()?2:4)===0)){const px=mx*ts,py=my*ts,s=ts*.1;
    if(t.t==='forest'){ctx.fillStyle=snow?'rgba(64,92,84,.62)':'rgba(62,82,44,.5)';ctx.beginPath();ctx.moveTo(px,py-s*1.5);ctx.lineTo(px+s,py+s*.6);ctx.lineTo(px-s,py+s*.6);ctx.closePath();ctx.fill();if(snow){ctx.fillStyle='#fbfdff';ctx.beginPath();ctx.moveTo(px,py-s*1.7);ctx.lineTo(px+s*.62,py-s*.2);ctx.lineTo(px+s*.2,py-s*.45);ctx.lineTo(px-s*.1,py-s*.1);ctx.lineTo(px-s*.62,py-s*.2);ctx.closePath();ctx.fill()}}
    else if(t.t==='hills'){ctx.beginPath();ctx.moveTo(px-s*1.3,py+s*.5);ctx.quadraticCurveTo(px,py-s*1.4,px+s*1.3,py+s*.5);ctx.stroke()}
    else{ctx.strokeStyle='rgba(40,70,90,.35)';ctx.beginPath();ctx.moveTo(px-s*1.5,py);ctx.quadraticCurveTo(px-s*.7,py-s*.6,px,py);ctx.quadraticCurveTo(px+s*.7,py+s*.6,px+s*1.5,py);ctx.stroke()}}
  ctx.restore();
}
function drawRivers(){
  for(const river of S.rivers||[]){if(river.length<2)continue;
    const pts=river.map(p=>[G.c[p][0]*ts,G.c[p][1]*ts]);
    if(G.touchTop[river[0]])pts.unshift([pts[0][0],0]);
    if(G.touchBot[river[river.length-1]])pts.push([pts[pts.length-1][0],MH*ts]);
    const path=()=>{ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let k=1;k<pts.length-1;k++){const mx=(pts[k][0]+pts[k+1][0])/2,my=(pts[k][1]+pts[k+1][1])/2;ctx.quadraticCurveTo(pts[k][0],pts[k][1],mx,my)}ctx.lineTo(pts[pts.length-1][0],pts[pts.length-1][1])};
    ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=isWinter()?'#a3bfd0':'#7f9fb3';ctx.lineWidth=ts*.15;path();ctx.stroke();ctx.lineCap='butt';
  }
}
function star(ctx,cx,cy,n,r1,r2){ctx.beginPath();for(let k=0;k<n*2;k++){const r=k%2?r2:r1,a=-Math.PI/2+k*Math.PI/n;const px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;k?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath()}
// Buildings on the campaign map are small 3D models; without 3D graphics the drawn ones remain. `width` is in lands.
function drawBuilding(b,cx,cy,owner,width=1.3){
  const dpr=ctx.getTransform?.().a||1,N=owner!=null?NF(owner):CITYNAT;let im=null;try{im=UI.headless?null:M3D.site(b,N,ts*width*dpr,isWinter())}catch(e){im=null}
  if(!im?.getContext){paintBuilding(ctx,ts*width/1.3,b,cx,cy,owner);return}
  const w=ts*width,h=w*im.height/im.width;ctx.drawImage(im,cx-w/2,cy+ts*.12*width-h*im.ay,w,h);
}
function paintBuilding(ctx,ts,b,cx,cy,owner){
  const s=ts*.17;ctx.lineWidth=Math.max(1.1,ts/30);ctx.strokeStyle=INK;ctx.fillStyle=INK;
  const house=(hx,hy,w,roof)=>{ctx.fillStyle='#e9dfc6';ctx.fillRect(hx-w/2,hy-w*.2,w,w*.7);ctx.strokeRect(hx-w/2,hy-w*.2,w,w*.7);ctx.fillStyle=roof;ctx.beginPath();ctx.moveTo(hx-w*.65,hy-w*.2);ctx.lineTo(hx,hy-w*.8);ctx.lineTo(hx+w*.65,hy-w*.2);ctx.closePath();ctx.fill();ctx.stroke()};
  const tower=(x,y)=>{ctx.fillStyle='#b8ac94';ctx.fillRect(x-s*.22,y-s*.3,s*.44,s*.7);ctx.strokeRect(x-s*.22,y-s*.3,s*.44,s*.7);ctx.fillStyle='#595344';ctx.beginPath();ctx.moveTo(x-s*.3,y-s*.3);ctx.lineTo(x,y-s*.72);ctx.lineTo(x+s*.3,y-s*.3);ctx.closePath();ctx.fill();ctx.stroke()};
  const walled=(capital)=>{ctx.fillStyle='rgba(27,24,18,.22)';ctx.beginPath();ctx.ellipse(cx+s*.13,cy+s*.64,s*1.55,s*.48,0,0,7);ctx.fill();
    ctx.fillStyle='#c5b99e';ctx.fillRect(cx-s*1.25,cy-s*.1,s*2.5,s*.8);ctx.strokeRect(cx-s*1.25,cy-s*.1,s*2.5,s*.8);
    for(const [dx,dy,w]of[[-.67,-.34,.55],[0,-.48,.66],[.66,-.32,.55]])house(cx+dx*s,cy+dy*s,s*w,dx<0?'#884b39':'#595955');
    ctx.fillStyle='#a99d87';ctx.fillRect(cx-s*1.33,cy+s*.3,s*2.66,s*.42);ctx.strokeRect(cx-s*1.33,cy+s*.3,s*2.66,s*.42);
    for(const dx of[-1.25,1.25])tower(cx+dx*s,cy+s*.12);
    ctx.fillStyle='#3c352b';ctx.beginPath();ctx.arc(cx,cy+s*.72,s*.25,Math.PI,0);ctx.fill();
    if(capital){tower(cx,cy-s*.73);ctx.strokeStyle=owner!=null?NF(owner).col:'#8a6536';ctx.lineWidth=Math.max(1,ts/35);ctx.beginPath();ctx.moveTo(cx,cy-s*1.46);ctx.lineTo(cx,cy-s*1.05);ctx.stroke();ctx.fillStyle=owner!=null?NF(owner).col:'#8a6536';ctx.beginPath();ctx.moveTo(cx,cy-s*1.45);ctx.lineTo(cx+s*.48,cy-s*1.31);ctx.lineTo(cx,cy-s*1.19);ctx.fill()}
  };
  switch(b){
    case'capital':walled(true);break;
    case'city':walled(false);break;
    case'fort':ctx.fillStyle='rgba(23,23,19,.28)';star(ctx,cx+s*.1,cy+s*.15,5,s*1.35,s*.82);ctx.fill();ctx.fillStyle='#665d4c';star(ctx,cx,cy,5,s*1.35,s*.82);ctx.fill();ctx.stroke();ctx.fillStyle='#bfb29a';star(ctx,cx,cy,5,s*1.13,s*.69);ctx.fill();ctx.stroke();ctx.fillStyle='#777558';star(ctx,cx,cy,5,s*.78,s*.46);ctx.fill();house(cx,cy,s*.54,'#66564a');break;
    case'trench':for(const [c,w]of[['#4a3823',.5],['#a88a5a',.2]]){ctx.strokeStyle=c;ctx.lineWidth=s*w;ctx.beginPath();ctx.moveTo(cx-s*1.2,cy+s*.3);ctx.lineTo(cx-s*.5,cy-s*.15);ctx.lineTo(cx+s*.1,cy+s*.3);ctx.lineTo(cx+s*.7,cy-s*.15);ctx.lineTo(cx+s*1.3,cy+s*.3);ctx.stroke()}ctx.lineWidth=Math.max(1,ts/45);break;
    case'palisade':ctx.fillStyle='rgba(24,24,17,.25)';ctx.beginPath();ctx.arc(cx+s*.1,cy+s*.13,s*1.1,0,7);ctx.fill();ctx.fillStyle='#777d50';ctx.beginPath();ctx.arc(cx,cy,s*.91,0,7);ctx.fill();ctx.strokeStyle='#674a2e';ctx.lineWidth=Math.max(2,ts/15);ctx.beginPath();ctx.arc(cx,cy,s*.97,.15,Math.PI*1.92);ctx.stroke();ctx.lineWidth=Math.max(1,ts/45);house(cx,cy,s*.67,'#6b5b45');break;
    case'farm':ctx.fillStyle='#d9b24c';ctx.fillRect(cx-s*1.15,cy+s*.1,s*2.3,s*.8);ctx.strokeRect(cx-s*1.15,cy+s*.1,s*2.3,s*.8);ctx.lineWidth=Math.max(.7,ts/50);for(let k=1;k<5;k++){ctx.beginPath();ctx.moveTo(cx-s*1.15+k*s*.46,cy+s*.1);ctx.lineTo(cx-s*1.15+k*s*.46,cy+s*.9);ctx.stroke()}ctx.lineWidth=Math.max(1.1,ts/30);house(cx-s*.35,cy-s*.35,s*1.15,'#a8402f');break;
    case'sawmill':house(cx-s*.35,cy-s*.25,s*1.2,'#5b6b3c');for(const[dx,dy]of[[.35,.72],[.95,.72],[.65,.25]]){ctx.fillStyle='#c99a5b';ctx.beginPath();ctx.arc(cx+dx*s,cy+dy*s,s*.3,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#8a5f33';ctx.beginPath();ctx.arc(cx+dx*s,cy+dy*s,s*.1,0,7);ctx.fill()}break;
    case'mine':ctx.fillStyle='#8d7f69';ctx.beginPath();ctx.moveTo(cx-s*1.3,cy+s*.85);ctx.lineTo(cx-s*.5,cy-s*.75);ctx.lineTo(cx+s*.05,cy-s*.25);ctx.lineTo(cx+s*.45,cy-s*.95);ctx.lineTo(cx+s*1.3,cy+s*.85);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#231c14';ctx.beginPath();ctx.moveTo(cx-s*.42,cy+s*.85);ctx.lineTo(cx-s*.42,cy+s*.2);ctx.arc(cx,cy+s*.2,s*.42,Math.PI,0);ctx.lineTo(cx+s*.42,cy+s*.85);ctx.closePath();ctx.fill();ctx.strokeStyle='#b98a52';ctx.stroke();break;
    case'market':ctx.fillStyle='#e9dfc6';ctx.fillRect(cx-s*.95,cy-s*.1,s*1.9,s*.95);ctx.strokeRect(cx-s*.95,cy-s*.1,s*1.9,s*.95);for(let k=0;k<5;k++){ctx.fillStyle=k%2?'#efe5cf':'#b8372c';ctx.beginPath();ctx.moveTo(cx-s*.85+k*s*.34,cy-s*.85);ctx.lineTo(cx-s*.51+k*s*.34,cy-s*.85);ctx.lineTo(cx-s*.65+k*s*.46,cy-s*.05);ctx.lineTo(cx-s*1.15+k*s*.46,cy-s*.05);ctx.closePath();ctx.fill()}ctx.beginPath();ctx.moveTo(cx-s*.85,cy-s*.85);ctx.lineTo(cx+s*.85,cy-s*.85);ctx.lineTo(cx+s*1.15,cy-s*.05);ctx.lineTo(cx-s*1.15,cy-s*.05);ctx.closePath();ctx.stroke();for(const dx of[-.4,.1,.5]){ctx.fillStyle='#e2b53a';ctx.beginPath();ctx.arc(cx+dx*s,cy+s*.5,s*.2,0,7);ctx.fill();ctx.stroke()}break;
    case'house':house(cx-s*.5,cy-s*.05,s*1.1,'#a8402f');house(cx+s*.6,cy+s*.35,s*.95,'#7d5a3a');break;
    case'village':for(const[dx,dy]of[[-.8,.2],[.5,-.2],[.2,.7]])house(cx+dx*s,cy+dy*s,s*.7,'#9b3a2c');break;
    case'town':{const tx=cx+s*.05,tw=s*.24;ctx.fillStyle='#b8ac94';ctx.fillRect(tx-tw,cy-s*1.45,tw*2,s*1.05);ctx.strokeRect(tx-tw,cy-s*1.45,tw*2,s*1.05);ctx.fillStyle='#3c352b';ctx.fillRect(tx-tw*.35,cy-s*1.3,tw*.7,s*.2);ctx.fillStyle='#f1e7cd';ctx.beginPath();ctx.arc(tx,cy-s*.98,tw*.42,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#595344';ctx.beginPath();ctx.moveTo(tx-tw*1.3,cy-s*1.45);ctx.lineTo(tx,cy-s*2.15);ctx.lineTo(tx+tw*1.3,cy-s*1.45);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(tx,cy-s*2.15);ctx.lineTo(tx,cy-s*2.4);ctx.stroke();for(const[dx,dy,w]of[[-1,.3,.7],[0,-.25,.8],[1,.3,.7],[-.4,.9,.6],[.6,.9,.6]])house(cx+dx*s,cy+dy*s,s*w,'#6d5d52');break}
    case'church':ctx.fillStyle='#f1ead8';ctx.fillRect(cx-s*.2,cy-s*.05,s*1.25,s*.9);ctx.strokeRect(cx-s*.2,cy-s*.05,s*1.25,s*.9);ctx.fillStyle='#5a6570';ctx.beginPath();ctx.moveTo(cx-s*.3,cy-s*.05);ctx.lineTo(cx+s*.42,cy-s*.6);ctx.lineTo(cx+s*1.15,cy-s*.05);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#f1ead8';ctx.fillRect(cx-s*.85,cy-s*.55,s*.65,s*1.4);ctx.strokeRect(cx-s*.85,cy-s*.55,s*.65,s*1.4);ctx.fillStyle='#5a6570';ctx.beginPath();ctx.moveTo(cx-s*.95,cy-s*.55);ctx.lineTo(cx-s*.52,cy-s*1.35);ctx.lineTo(cx-s*.1,cy-s*.55);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(cx-s*.52,cy-s*1.3);ctx.lineTo(cx-s*.52,cy-s*1.8);ctx.moveTo(cx-s*.72,cy-s*1.62);ctx.lineTo(cx-s*.32,cy-s*1.62);ctx.stroke();break;
    case'barracks':ctx.fillStyle='#d9ccb0';ctx.fillRect(cx-s*1.2,cy-s*.05,s*2.4,s*.9);ctx.strokeRect(cx-s*1.2,cy-s*.05,s*2.4,s*.9);ctx.fillStyle='#4f5560';ctx.beginPath();ctx.moveTo(cx-s*1.35,cy-s*.05);ctx.lineTo(cx-s*1.05,cy-s*.6);ctx.lineTo(cx+s*1.05,cy-s*.6);ctx.lineTo(cx+s*1.35,cy-s*.05);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#3c352b';for(const dx of[-.85,-.35,.35,.85])ctx.fillRect(cx+dx*s-s*.12,cy+s*.2,s*.24,s*.3);ctx.fillRect(cx-s*.16,cy+s*.35,s*.32,s*.5);ctx.beginPath();ctx.moveTo(cx,cy-s*.6);ctx.lineTo(cx,cy-s*1.6);ctx.stroke();ctx.fillStyle=owner!=null?NF(owner).col:'#8a6536';ctx.beginPath();ctx.moveTo(cx,cy-s*1.6);ctx.lineTo(cx+s*.85,cy-s*1.32);ctx.lineTo(cx,cy-s*1.05);ctx.closePath();ctx.fill();ctx.stroke();break;
    case'foundry':ctx.fillStyle='rgba(90,84,74,.55)';for(const[dx,dy,q]of[[.72,-1.5,.28],[1,-1.85,.36]]){ctx.beginPath();ctx.arc(cx+dx*s,cy+dy*s,s*q,0,7);ctx.fill()}ctx.fillStyle='#8c5644';ctx.fillRect(cx+s*.4,cy-s*1.25,s*.42,s*1.3);ctx.strokeRect(cx+s*.4,cy-s*1.25,s*.42,s*1.3);house(cx-s*.05,cy-s*.15,s*1.7,'#4d4a45');ctx.save();ctx.translate(cx-s*.45,cy+s*.62);ctx.rotate(-.28);ctx.fillStyle='#b98a3c';ctx.fillRect(-s*.55,-s*.17,s*1.4,s*.34);ctx.strokeRect(-s*.55,-s*.17,s*1.4,s*.34);ctx.restore();ctx.fillStyle='#6b4a2a';ctx.beginPath();ctx.arc(cx-s*.5,cy+s*.75,s*.32,0,7);ctx.fill();ctx.stroke();break;
  }
}
// Small pictures for the card: the same buildings as on the map, and the crown's own soldiers.
const THUMBS={};
// A road winding over the fields, with its two wheel tracks and a milestone.
function roadPicture(c){
  c.fillStyle='#a9b184';c.fillRect(0,0,112,112);c.fillStyle='#98a374';c.beginPath();c.moveTo(0,46);c.quadraticCurveTo(50,30,112,48);c.lineTo(112,0);c.lineTo(0,0);c.fill();c.fillStyle='#c5cfd0';c.beginPath();c.moveTo(0,34);c.quadraticCurveTo(56,18,112,36);c.lineTo(112,0);c.lineTo(0,0);c.fill();
  const way=(col,k)=>{c.fillStyle=col;c.beginPath();c.moveTo(38-k*17,112);c.bezierCurveTo(52-k*12,80,84-k*8,72,58-k*3,38);c.lineTo(58+k*3,38);c.bezierCurveTo(92+k*8,72,64+k*12,84,58+k*17,112);c.closePath();c.fill()};
  way('#7a6442',1.25);way('#cdb283',1);c.strokeStyle='#a1845a';c.lineWidth=3;for(const x of[-9,9]){c.beginPath();c.moveTo(48+x*1.5,112);c.bezierCurveTo(60+x*1.2,80,88+x*.7,72,58+x*.12,40);c.stroke()}
  c.fillStyle='#d8d2c2';c.strokeStyle='#5d5446';c.lineWidth=2;c.beginPath();c.moveTo(16,94);c.lineTo(16,76);c.quadraticCurveTo(22,68,28,76);c.lineTo(28,94);c.closePath();c.fill();c.stroke()}
function thumb(b,owner=0){
  if(UI.headless||typeof document==='undefined')return'';const key=b+NF(owner??0).name;
  if(THUMBS[key]===undefined){try{const c=document.createElement('canvas');c.width=c.height=112;if(b==='road'){roadPicture(c.getContext('2d'));return THUMBS[key]=c.toDataURL(),thumb(b,owner)}const im=M3D.site(b,owner!=null?NF(owner):CITYNAT,150);if(im?.getContext)c.getContext('2d').drawImage(im,-19,80-im.height*im.ay);else paintBuilding(c.getContext('2d'),b==='town'?172:b==='capital'||b==='city'?205:b==='palisade'||b==='fort'?235:225,b,54,b==='town'?74:b==='capital'?68:b==='church'||b==='foundry'||b==='barracks'?72:b==='market'?58:60,owner);THUMBS[key]=c.toDataURL()}catch(e){THUMBS[key]=''}}
  return `<span class="pic">${THUMBS[key]?`<img src="${THUMBS[key]}" alt="">`:''}</span>`;
}
// Crowns without painted troops show their 3D soldiers on the cards and the map.
function figure3D(k,N,hurt=0){const s=k==='war'?M3D.sheet('wara','warstand',7,N,1,0,true):M3D.sheet(k,k==='cav'?'idle':'stand',k==='cav'?6:7,N,0,hurt,true);if(!s)return null;const m=M3D.PPM,[hw,up,dn]=k==='cav'?[1.45,2.75,.42]:[.72,2.25,.22],x=s.ax-hw*m,y=Math.max(0,s.ay-up*m),w=hw*2*m,h=(up+dn)*m,c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);c.getContext('2d').drawImage(s.c,x,y,w,h,0,0,c.width,c.height);return c}
function figurePic(k,N){const f=figure3D(k,N);if(!f)return'';const c=document.createElement('canvas');c.width=c.height=112;const h=108,w=h*f.width/f.height;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(f,56-w/2,2,w,h);return c.toDataURL()}
const WOUNDED={};function woundedPic(h){if(UI.headless||typeof document==='undefined')return'';const N=NF(0),k=h<60?2:1,id=N.name+k;if(WOUNDED[id]===undefined){try{const f=figure3D('inf',N,k);if(!f)return'';const c=document.createElement('canvas');c.width=84;c.height=104;const g=c.getContext('2d');g.imageSmoothingQuality='high';const w=84,q=w/(f.width*.86);g.drawImage(f,-f.width*q*.07,0,f.width*q,f.height*q);WOUNDED[id]=c.toDataURL()}catch(e){WOUNDED[id]=''}}return WOUNDED[id]}
const FIG3D={};function mapFigure(k,N){const id=k+N.name;if(FIG3D[id]===undefined){try{FIG3D[id]=UI.headless?null:figure3D(k,N)}catch(e){FIG3D[id]=null}}return FIG3D[id]}
const UNIT_ART={war:'militia',mil:'militia',inf:'infantry',cav:'cavalry',hus:'hussar',art:'artillery',how:'howitzer-deployed'};
function unitPic(k){
  if(UI.headless||typeof document==='undefined')return'';const key='u'+k+S.order[0];
  if(THUMBS[key]===undefined){const a=REALISTIC_ART?.units?.[UNIT_ART[k]],n=S.order[0],uri=Array.isArray(a)?a[n]??a[artIdx(NATIONS[n])]:a;try{THUMBS[key]=k==='war'||k==='mil'||k==='ranger'||k==='gren'||n>5&&(k==='inf'||k==='cav')?figurePic(k,NATIONS[n]):uri?URL.createObjectURL(new Blob([Uint8Array.from(atob(uri.slice(uri.indexOf(',')+1)),c=>c.charCodeAt(0))],{type:'image/webp'})):''}catch(e){THUMBS[key]=''}}
  return `<span class="pic">${THUMBS[key]?`<img src="${THUMBS[key]}" alt="">`:''}</span>`;
}
function drawScaffold(cx,cy,done){
  const s=ts*.17;ctx.save();ctx.lineWidth=Math.max(1,ts/40);ctx.strokeStyle='#6b4e2e';ctx.fillStyle='rgba(27,24,18,.2)';ctx.beginPath();ctx.ellipse(cx+s*.1,cy+s*.85,s*1.1,s*.32,0,0,7);ctx.fill();
  const h=s*(.5+1.1*done);ctx.fillStyle='#c5b99e';ctx.fillRect(cx-s*.7,cy+s*.8-h*.7,s*1.4,h*.7);ctx.strokeStyle=INK;ctx.strokeRect(cx-s*.7,cy+s*.8-h*.7,s*1.4,h*.7);
  ctx.strokeStyle='#8a6536';for(const x of[-.9,0,.9]){ctx.beginPath();ctx.moveTo(cx+x*s,cy+s*.85);ctx.lineTo(cx+x*s,cy+s*.8-h);ctx.stroke()}
  for(let y=cy+s*.8-h*.35;y>cy+s*.8-h;y-=s*.45){ctx.beginPath();ctx.moveTo(cx-s*.95,y);ctx.lineTo(cx+s*.95,y);ctx.stroke()}
  ctx.beginPath();ctx.moveTo(cx-s*.9,cy+s*.8);ctx.lineTo(cx+s*.9,cy+s*.8-h);ctx.stroke();ctx.restore();
}
function moveTargets(){
  const a=S.sel!=null&&armyAt(S.sel);
  if(!a||a.f!==0||a.mv<=0||S.over||UI.busy)return[];
  return nbrs(a.p).filter(q=>canMove(a,q)).map(q=>({p:q,fight:needsFight(0,q)||(T(q).o!=null&&T(q).o!==0&&atWar(0,T(q).o))}));
}
function reducedMotion(){return typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches}
function campaignEffect(p,label,army=null,from=null){
  if(UI.headless)return;
  const now=performance.now();UI.mapFx=(UI.mapFx||[]).filter(e=>(e.t==null||now-e.t<e.duration)&&(!army||e.army!==army));
  UI.mapFx.push({p,label,army,from,t:UI.busy||topOverlay()?null:now,duration:reducedMotion()?1600:1100});UI.mapFx=UI.mapFx.slice(-12);scheduleMapFx();
}
function scheduleMapFx(){if(UI.mapFrame||UI.headless||UI.busy||topOverlay())return;UI.mapFrame=requestAnimationFrame(()=>{UI.mapFrame=null;if(!S)return;draw();if(UI.mapFx?.length)scheduleMapFx()})}
function campaignMarker(a){const e=(UI.mapFx||[]).find(e=>e.army===a.id&&e.p===a.p&&e.from!=null),to=G.c[a.p];if(!e||reducedMotion())return to;
  const t=clamp((performance.now()-(e.t??performance.now()))/650,0,1),q=t*t*(3-2*t),from=G.c[e.from];if(t===1)return to;return[from[0]+(to[0]-from[0])*q,from[1]+(to[1]-from[1])*q]}
function draw(){
  if(!UI.busy&&!topOverlay()){for(const e of UI.mapFx||[])if(e.t==null)e.t=performance.now();if(UI.mapFx?.length)scheduleMapFx()}
  ctx.fillStyle=isWinter()?'#8fa9b8':'#6d8d9d';ctx.fillRect(-EDGE*ts,-EDGE*ts,mapW()*ts,mapH()*ts);
  for(let p=0;p<G.n;p++)drawTerrain(p);
  drawRivers();
  const near=mapNear(),sel=S.sel,targets=UI.tab==='lands'?[]:moveTargets(),goal=new Map(targets.map(m=>[m.p,m.fight]));
  ctx.strokeStyle='rgba(42,32,22,.2)';ctx.lineWidth=1;for(let p=0;p<G.n;p++){provPath(p);ctx.stroke()}
  // Borders only between realms; your own is the bold one.
  ctx.lineJoin='round';
  for(const mine of[false,true])for(let p=0;p<G.n;p++){const o=T(p).o;if(o==null||(o===0)!==mine)continue;ctx.save();provPath(p);ctx.clip();ctx.strokeStyle=NF(o).col2;ctx.lineWidth=mine?Math.max(5,ts/6):Math.max(2.5,ts/12);
    for(const e of G.edges[p])if(e.j<0||T(e.j).o!==o){polyline(e.pts);ctx.stroke()}ctx.restore()}
  if(near){ctx.strokeStyle='rgba(120,90,58,.6)';ctx.lineWidth=Math.max(2,ts/18);
    for(let p=0;p<G.n;p++)if(T(p).road){const x=G.c[p][0]*ts,y=G.c[p][1]*ts;ctx.beginPath();ctx.moveTo(x-ts*.13,y);ctx.lineTo(x+ts*.13,y);ctx.stroke();for(const q of nbrs(p))if(q>p&&T(q).road){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(G.c[q][0]*ts,G.c[q][1]*ts);ctx.stroke()}}}
  // Trade roads belong to the Realm and Diplomacy tabs; a raided road of yours always shows.
  const trade=UI.tab==='realm'||UI.tab==='diplo';
  for(const rt of routes()){if(rt.a!==0&&rt.b!==0||!trade&&!rt.blocked)continue;ctx.setLineDash([ts*.12,ts*.14]);ctx.lineWidth=Math.max(1.5,ts/18);ctx.strokeStyle=rt.blocked?'#c0392b':'#f3d58a';ctx.beginPath();
    rt.path.forEach((i,k)=>{const px=G.c[i][0]*ts,py=(G.c[i][1]+.45)*ts;k?ctx.lineTo(px,py):ctx.moveTo(px,py)});ctx.stroke();ctx.setLineDash([])}
  // Lands the chosen army can reach light up; red means battle.
  for(const m of targets){provPath(m.p);ctx.fillStyle=m.fight?'rgba(192,57,43,.34)':'rgba(255,246,216,.42)';ctx.fill();ctx.save();ctx.clip();ctx.lineWidth=4;ctx.strokeStyle=m.fight?'#c0392b':'#fff0c0';ctx.stroke();ctx.restore()}
  const armyOn=new Set(S.armies.map(a=>a.p));
  for(let p=0;p<G.n;p++){const t=T(p);if(!t.b)continue;const x=G.c[p][0]*ts,y=(G.c[p][1]-(armyOn.has(p)?.3:.08))*ts,big=t.b==='capital'||t.b==='city',xs=t.x||[];
    if(!near&&p!==sel){ // from afar only what decides the war
      if(big)drawBuilding(t.b,x,y,t.o,t.b==='capital'?1.75:1.4);else if(t.b==='town'||t.b==='village')drawBuilding(t.b,x,y,t.o,t.b==='town'?1.05:.85);else if(wallsOf(t))drawBuilding(wallsOf(t),x,y,t.o,.95);continue}
    const n=p===sel?xs.length:0;for(let k=0;k<Math.min(2,n);k++)drawBuilding(xs[k].b,x+(k?-.36:.36)*ts,y-ts*.12,t.o,.74);
    drawBuilding(t.b,x,y+(n?ts*.07:0),t.o,big?1.4:n?1.08:1.1);if(n>2)drawBuilding(xs[2].b,x+.38*ts,y+ts*.24,t.o,.66)}
  for(const q of S.construction||[]){const t=T(q.p);if(!t||t.o!==0||!near&&q.p!==sel)continue;const x=G.c[q.p][0]*ts,y=(G.c[q.p][1]-.2)*ts,done=Math.min(1,(S.turn-q.started)/Math.max(1,q.ready-q.started));if(!t.b)drawScaffold(x,y,done);else{ctx.save();ctx.translate(x-ts*.36,y);ctx.scale(.55,.55);drawScaffold(0,0,done);ctx.restore()}}
  S.cities.forEach(c=>{if(T(c.p).o!=null)return;const x=G.c[c.p][0]*ts,y=(G.c[c.p][1]-.74)*ts;
    if(near&&c.patron!=null){ctx.fillStyle=NF(c.patron).col;ctx.beginPath();ctx.arc(x,y,ts*.08,0,7);ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=1;ctx.stroke()}
    if(c.war[0]){ctx.strokeStyle='#c0392b';ctx.lineWidth=2;const k=Math.max(3.5,ts*.08);ctx.beginPath();ctx.moveTo(x-k,y-k);ctx.lineTo(x+k,y+k);ctx.moveTo(x+k,y-k);ctx.lineTo(x-k,y+k);ctx.stroke()}});
  // Rebels: a torn red flag over the land they hold, and how many they are.
  S.prov.forEach((t,p)=>{if(!t.rise)return;const x=G.c[p][0]*ts,y=(G.c[p][1]+(t.b?.34:.1))*ts,h=Math.max(13,ts*.4),w=h*1.15;ctx.save();ctx.lineJoin='round';
    ctx.strokeStyle=INK;ctx.lineWidth=Math.max(1.5,h*.1);ctx.beginPath();ctx.moveTo(x-w/2,y+h*.3);ctx.lineTo(x-w/2,y-h*1.2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-w/2,y-h*1.2);ctx.lineTo(x+w*.5,y-h*1.1);ctx.lineTo(x+w*.28,y-h*.86);ctx.lineTo(x+w*.5,y-h*.66);ctx.lineTo(x+w*.24,y-h*.44);ctx.lineTo(x-w/2,y-h*.3);ctx.closePath();ctx.fillStyle='#a3231b';ctx.fill();ctx.strokeStyle='#ffe9c4';ctx.lineWidth=1.2;ctx.stroke();
    ctx.fillStyle='#fff';ctx.font=`bold ${Math.round(h*.6)}px ui-sans-serif,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t.rise.n,x-w*.12,y-h*.74);ctx.restore()});
  for(const s of S.scars){if(S.turn-s.t>1)continue;const x0=(G.c[s.p][0]+.38)*ts,y0=(G.c[s.p][1]-.38)*ts,k=Math.max(3,ts*.1);ctx.strokeStyle='#5a1a12';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(x0-k,y0-k);ctx.lineTo(x0+k,y0+k);ctx.moveTo(x0+k,y0-k);ctx.lineTo(x0-k,y0+k);ctx.stroke()}
  if(near){const fs=Math.max(10,Math.min(13,ts*.22)),all=ts>=56;ctx.font=`italic ${fs}px "Libre Caslon Text",Georgia,serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    for(let p=0;p<G.n;p++){const t=T(p);if(t.t==='water'||!(all||p===sel||t.o===0||t.b==='capital'||t.b==='city'||goal.has(p)))continue;const x=G.c[p][0]*ts,y=(G.c[p][1]+.6)*ts,nm=placeName(p);ctx.lineWidth=3;ctx.strokeStyle='rgba(239,229,207,.8)';ctx.strokeText(nm,x,y);ctx.fillStyle='#2a2016';ctx.fillText(nm,x,y)}}
  for(const a of S.armies)if(a.f!==0)drawArmy(a,near);
  for(const a of S.armies)if(a.f===0)drawArmy(a,near);
  const now=performance.now();UI.mapFx=(UI.mapFx||[]).filter(e=>e.t==null||now-e.t<e.duration);
  for(const e of UI.mapFx){if(e.t==null)continue;const q=clamp((now-e.t)/e.duration,0,1),x=G.c[e.p][0]*ts,y=G.c[e.p][1]*ts;ctx.save();
    ctx.globalAlpha=reducedMotion()?1:Math.min(1,(1-q)*3);ctx.strokeStyle='#fff0ad';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,ts*(reducedMotion()?.45:.25+q*.4),0,Math.PI*2);ctx.stroke();
    ctx.font='bold 12px sans-serif';ctx.textAlign='center';const w=ctx.measureText(e.label).width+12;ctx.fillStyle='#262218';ctx.fillRect(x-w/2,y-ts*.85-14,w,19);ctx.fillStyle='#fff0ad';ctx.fillText(e.label,x,y-ts*.85);ctx.restore();}
  if(S.sel!=null){ctx.save();provPath(S.sel);ctx.clip();ctx.lineWidth=4;ctx.strokeStyle='#fff6d8';provPath(S.sel);ctx.stroke();ctx.restore()}
}
// How fresh an army is, in one small bar beneath it.
function healthBar(a,x,y,w,h){const q=health(a);ctx.fillStyle='#1b1812';ctx.fillRect(x-1,y-1,w+2,h+2);ctx.fillStyle='#4a4234';ctx.fillRect(x,y,w,h);ctx.fillStyle=healthCol(q);ctx.fillRect(x,y,Math.max(1.5,w*q/100),h)}
// Your armies carry their number. A rival is a plain flag: red-edged at war with you, small when far from your lands.
function drawArmy(a,near){
  const N=NF(a.f),q=campaignMarker(a),x=q[0]*ts,y=q[1]*ts,mine=a.f===0;ctx.save();ctx.lineJoin='round';
  if(!mine){const war=a.f===CITYF?false:atWar(0,a.f),close=T(a.p).o===0||nbrs(a.p).some(j=>T(j).o===0),h=Math.max(war||close?11:8,ts*(war||close?.34:.24)),w=h*1.15,by=y+Math.max(4,ts*.4);
    ctx.strokeStyle=INK;ctx.lineWidth=Math.max(1.4,h*.12);ctx.beginPath();ctx.moveTo(x-w/2,by);ctx.lineTo(x-w/2,by-h*1.5);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-w/2,by-h*1.5);ctx.lineTo(x+w/2,by-h*1.5);ctx.lineTo(x+w*.3,by-h*1.05);ctx.lineTo(x+w/2,by-h*.6);ctx.lineTo(x-w/2,by-h*.6);ctx.closePath();
    ctx.fillStyle=N.col;ctx.fill();ctx.strokeStyle=war?'#c0261a':N.col2;ctx.lineWidth=war?2.2:1.2;ctx.stroke();if(war||close)healthBar(a,x-w*.6,by+2,w*1.2,Math.max(3.5,h*.2));ctx.restore();return}
  const s=String(cnt(a.u)),h=Math.max(15,ts*.36),w=Math.max(20,h*.75+s.length*h*.42),by=y+Math.max(2,ts*.08),ready=a.mv>0&&!S.over;
  if(ts>=56&&UNIT_IMAGES){const u=a.u,foot=u.inf+u.mil+(u.war||0),kind=u.hus+u.cav>foot?'cavalry':u.art+u.how>foot?'artillery':u.mil+(u.war||0)>u.inf?'militia':'infantry';
    const set=UNIT_IMAGES[kind],three=kind==='militia'?mapFigure((u.war||0)>u.mil?'war':a.gren?'ranger':'mil',N):NATIONS.indexOf(N)>5&&(kind==='infantry'||kind==='cavalry')?mapFigure(kind==='cavalry'?'cav':'inf',N):null,im=three||(Array.isArray(set)?set[artIdx(N)]:set);
    if(three||im?.complete&&im.naturalWidth){const iw=three?im.width:im.naturalWidth,ih=three?im.height:im.naturalHeight,fh=ts*.62,fw=Math.min(ts*.62,fh*iw/ih);ctx.drawImage(im,x+w*.42-fw/2,by-fh+h*.35,fw,fh)}}
  ctx.beginPath();ctx.roundRect?ctx.roundRect(x-w/2,by,w,h,h*.28):ctx.rect(x-w/2,by,w,h);
  ctx.fillStyle=N.col;ctx.fill();ctx.strokeStyle=ready?'#ffe9a8':'rgba(27,24,18,.7)';ctx.lineWidth=ready?2.2:1.2;ctx.stroke();
  ctx.fillStyle=N.txt;ctx.font=`bold ${Math.round(h*.68)}px ui-sans-serif,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,x,by+h*.54);
  healthBar(a,x-w/2-1,by+h+2,w+2,Math.max(4,h*.24));
  if(inCamp(a)){const k=Math.max(7,ts*.19);for(const [dx,dy,q]of[[-.78,.1,.8],[.8,.16,.8],[0,-.35,1]]){const X=x+dx*w*.9,Y=by+h*(.3+dy),r=k*q;ctx.fillStyle='rgba(20,16,10,.3)';ctx.beginPath();ctx.ellipse(X,Y+1,r*1.25,r*.3,0,0,7);ctx.fill();ctx.strokeStyle='#5b4a30';ctx.lineWidth=1;ctx.fillStyle='#efe6cd';ctx.beginPath();ctx.moveTo(X-r,Y);ctx.lineTo(X-r*.15,Y-r*1.35);ctx.lineTo(X+r,Y);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#c9b88f';ctx.beginPath();ctx.moveTo(X-r*.15,Y-r*1.35);ctx.lineTo(X+r,Y);ctx.lineTo(X+r*.2,Y);ctx.closePath();ctx.fill();ctx.fillStyle='#4a3a26';ctx.beginPath();ctx.moveTo(X-r*.42,Y);ctx.lineTo(X-r*.2,Y-r*.75);ctx.lineTo(X+r*.02,Y);ctx.closePath();ctx.fill()}}
  if(a.gen){star(ctx,x-w/2,by,5,h*.3,h*.13);ctx.fillStyle='#f3d58a';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=.8;ctx.stroke()}
  ctx.restore();
}
function deselectMapArmy(){
  if(!S||UI.busy||BV&&!BV.closed)return;
  S.sel=null;UI.part=null;UI.confirm=null;UI.tab='tile';save();render();
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&S&&S.sel!=null&&$('home').hidden&&$('modal').hidden&&!(BV&&!BV.closed)){
    e.preventDefault();deselectMapArmy();
  }
});
cv.addEventListener('click',async e=>{
  if(!S||S.over||UI.busy||performance.now()-mapPinchEnd<250)return;const r=cv.getBoundingClientRect();
  const p=nearestSite(S.sites,(e.clientX-r.left)/ts-EDGE,(e.clientY-r.top)/ts-EDGE);
  // While the Lands list is open a tap on the map only chooses: your own land opens in the list, no army marches off by surprise.
  if(UI.tab==='lands'&&T(p).o===0){openLand(p===S.sel?null:p);return}
  const a=UI.tab!=='lands'&&S.sel!=null&&armyAt(S.sel);
  if(p===S.sel){deselectMapArmy();return}
  if(a&&a.f===0&&a.mv>0&&canMove(a,p)){
    const part=chosenPart(a);if(part&&!cnt(part)){toast('Choose at least one unit to march.');return}S.lastBattle=null;
    UI.busy=true;try{await moveArmy(a,p,part)}finally{UI.busy=false;UI.part=null}
    const here=armyAt(p);S.sel=here&&here.f===0?p:a.p;
    if(S.lastBattle&&!watchBattle(0,1))toast(S.lastBattle);
    checkOver();save();render();showMoments();return;
  }
  if(a&&a.f===0&&a.mv>0&&nbrs(a.p).includes(p)&&!canStep(0,p)){const t=T(p);
    if(t.o!=null&&t.o!==0&&!atWar(0,t.o))toast(t.rise?'Rebels hold this land. Only the crown they rose against can march in.':`Declare war on ${S.fac[t.o].name} first.`);
    else if(t.b==='city'&&t.o==null)toast(`Declare war on ${cityAt(p).patron!=null?fname(cityAt(p).patron):placeName(p)} first.`)}
  S.sel=p;UI.part=null;UI.tab='tile';UI.confirm=null;render();$('panel').scrollTop=0;
});
// Dismissed soldiers go home and count as people again. Hired hussars simply ride away.
function disband(a,part=null){const out=zeroU(),F=S.fac[a.f];for(const t of UT){out[t]=part?Math.min(a.u[t],part[t]):a.u[t];a.u[t]-=out[t]}
  F.pop=Math.min(Math.max(F.pop,F.popCap),F.pop+cnt(out)-out.hus-(out.war||0));log(`${cnt(out)} units of ${a.name} are dismissed.`,false);if(!cnt(a.u))removeArmy(a);return cnt(out)}
// The units picked on the army card, or null when the whole army goes.
function chosenPart(a){const q=UI.part;if(!q||q.id!==a.id)return null;const u=zeroU();for(const t of UT)u[t]=clamp(q.u[t]||0,0,a.u[t]);return cnt(u)===cnt(a.u)?null:{...u,gen:!!(q.gen&&a.gen)}}

/* ============ portraits ============ */
function portrait(f,size,mood,vector=false){
  const Rr=f===CITYF?null:NF(f).ruler;if(!Rr)return'';
  const w=size,h=Math.round(size*1.25),wig='#eeeae2',wigS='#cfc8ba',skin='#ecc9a6',id='pc'+S.order[f]+'x'+size;
  if(!vector&&PORTRAIT_IMAGES&&PORTRAIT_IMAGES[S.order[f]]){
    const tone=mood<-.3?'hostile':mood>.7?'friendly':'neutral';
    return`<span class="portrait portrait-oil ${tone}" role="img" aria-label="Portrait of ${Rr.n}, ${Rr.t}" style="width:${w}px;height:${h}px"><img src="${PORTRAIT_IMAGES[S.order[f]]}" alt="" draggable="false"></span>`;
  }
  const monarch=S.order[f],faceWidth=[8.2,8.7,8.1,8.5,8.8,8.4,8,8.9][monarch];
  const mouth=mood>.3?'M28.6 45 Q32 47.6 35.4 45':mood<-.3?'M28.6 46.4 Q32 43.8 35.4 46.4':'M29 45.4 Q32 46 35 45.4';
  const brows=mood<-.3?'M26 31.5 L30.5 32.6 M38 31.5 L33.5 32.6':'M26 32 Q28.3 31 30.5 32 M33.5 32 Q35.7 31 38 32';
  const face=`<ellipse cx="32" cy="36.5" rx="${faceWidth}" ry="11" fill="url(#${id}skin)"/><path d="M24.7 37.5 Q24.9 44 30 46.5" fill="none" stroke="#b98972" stroke-width=".5" opacity=".52"/><path d="M39.3 37.5 Q39.1 44 34 46.5" fill="none" stroke="#fff0d9" stroke-width=".45" opacity=".6"/>
   <ellipse cx="26.6" cy="40.6" rx="2" ry="1.3" fill="rgba(205,95,85,.23)"/><ellipse cx="37.4" cy="40.6" rx="2" ry="1.3" fill="rgba(205,95,85,.23)"/>
   <path d="${brows}" stroke="#8d8071" stroke-width=".82" fill="none" stroke-linecap="round"/><path d="M26.8 35 Q28.5 34.5 30.3 35 M33.7 35 Q35.5 34.5 37.2 35" stroke="#967f6e" stroke-width=".45" fill="none"/>
   <ellipse cx="28.6" cy="35.5" rx=".82" ry=".67" fill="#443128"/><ellipse cx="35.4" cy="35.5" rx=".82" ry=".67" fill="#443128"/><circle cx="28.85" cy="35.25" r=".2" fill="#fff7e7"/><circle cx="35.65" cy="35.25" r=".2" fill="#fff7e7"/>
   <path d="M31.8 35.8 Q33.2 39.5 32.8 41 L30.9 41.25" stroke="#aa775f" stroke-width=".72" fill="none"/><path d="M31.2 41.7 Q32 42 33.1 41.7" stroke="#d9a289" stroke-width=".45" fill="none"/><path d="${mouth}" stroke="#874a42" stroke-width=".78" fill="none" stroke-linecap="round"/><path d="M29.8 47 Q32 47.6 34.2 47" stroke="#b28770" stroke-width=".35" fill="none"/>
   ${monarch===1||monarch===5?`<path d="M25 36.7 Q26 37.3 27 37.2 M37 37.2 Q38 37.3 39 36.7 M26.8 42 Q27.3 43.1 28.5 43.3 M35.5 43.3 Q36.7 43.1 37.2 42" stroke="#9f715d" stroke-width=".4" opacity=".55" fill="none"/>`:''}
   ${monarch===0?`<path d="M27 46.5 Q32 49.5 37 46.5" stroke="#a37962" stroke-width=".4" opacity=".6" fill="none"/>`:''}`;
  let body;
  if(Rr.female){
    body=`<path d="M1 84 C4 64 17 57.5 32 57.5 C47 57.5 60 64 63 84 Z" fill="${Rr.gown}"/><path d="M2 80 Q13 64 23 61 M62 80 Q51 64 41 61" stroke="#fff5d9" stroke-width=".7" opacity=".55" fill="none"/><path d="M19 58.5 Q32 72 45 58.5 Q40 57 32 57 Q24 57 19 58.5 Z" fill="${skin}"/>
     <path d="M19 58.5 Q32 72 45 58.5" stroke="#f6f3ec" stroke-width="2.2" fill="none"/><path d="M12 64 L50 84 L43 86 L8 68 Z" fill="${Rr.sash}"/>
     <path d="M10 65 L45 84" stroke="#f7ead0" stroke-width=".55" opacity=".8"/><path d="M20 62 Q32 77 44 62" stroke="${Rr.trim}" stroke-width=".6" fill="none"/>
     <path d="M7 74 Q11 67 14 65 M57 74 Q53 67 50 65" stroke="${Rr.trim}" stroke-width=".5" opacity=".6" fill="none"/><circle cx="32" cy="59.7" r="2" fill="${Rr.trim}" stroke="#f9eccc" stroke-width=".5"/><circle cx="32" cy="59.7" r=".85" fill="${monarch===4?'#ab3335':'#963930'}"/>
     <rect x="28.4" y="44" width="7.2" height="12" fill="${skin}"/>${[26,29,32,35,38].map((x,i)=>`<circle cx="${x}" cy="${53.2+Math.abs(i-2)*-.6+1}" r=".9" fill="#f4f1ea"/>`).join('')}
     <circle cx="23.5" cy="39.2" r=".8" fill="#f5f1e8"/><circle cx="40.5" cy="39.2" r=".8" fill="#f5f1e8"/>
     <path d="M21 34 C19 16 45 16 43 34 C44 26 40 21.5 32 21.5 C24 21.5 20 26 21 34 Z" fill="${wig}" stroke="${wigS}" stroke-width=".6"/>
     <ellipse cx="32" cy="19.5" rx="8" ry="6" fill="${wig}" stroke="${wigS}" stroke-width=".6"/>${[[22,31],[42,31],[21.5,36],[42.5,36]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.4" fill="${wig}" stroke="${wigS}" stroke-width=".5"/>`).join('')}
     ${Rr.crown?`<path d="M25 15 L27 10 L29.5 13.5 L32 8.5 L34.5 13.5 L37 10 L39 15 Z" fill="${Rr.trim}" stroke="#8a6d2a" stroke-width=".5"/><path d="M25 15 L39 15" stroke="#fff2bb" stroke-width=".7"/><circle cx="32" cy="8.6" r="1" fill="#b3261e"/><circle cx="27" cy="11" r=".45" fill="#eaf2e9"/><circle cx="37" cy="11" r=".45" fill="#eaf2e9"/>`:`${[27,30,33,36].map(x=>`<circle cx="${x+.5}" cy="15.6" r=".8" fill="#f4f1ea"/>`).join('')}`}`;
  }else{
    const curls=Rr.wig==='full'
      ?[[21.5,30],[42.5,30],[20.5,35],[43.5,35],[20,40.5],[44,40.5],[20.5,46],[43.5,46],[21.5,51],[42.5,51]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.4" fill="${wig}" stroke="${wigS}" stroke-width=".6"/>`).join('')
      :[[22.3,33.2],[22,38],[41.7,33.2],[42,38]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="3.1" ry="2.2" fill="${wig}" stroke="${wigS}" stroke-width=".6"/>`).join('');
    body=`${Rr.wig==='queue'?`<path d="M33 40 L34 58" stroke="#141010" stroke-width="2.4"/><path d="M30.5 57 L34 55 L37.5 58 L34 59.5 Z" fill="#141010"/>`:`<path d="M19 32 Q17 50 22 58 L42 58 Q47 50 45 32 Z" fill="${wigS}"/>`}
     <path d="M3 84 C5 63 18 55.5 32 55.5 C46 55.5 59 63 61 84 Z" fill="${Rr.coat}"/><path d="M4 78 Q12 61 23 58 M60 78 Q52 61 41 58" stroke="#fff1d2" stroke-width=".55" opacity=".4" fill="none"/><path d="M25.5 56.5 L29.5 84 M38.5 56.5 L34.5 84" stroke="${Rr.trim}" stroke-width="1.8"/>
     <path d="M25.2 57 L28.2 79 M38.8 57 L35.8 79" stroke="#f4e7c8" stroke-width=".45" opacity=".7"/><circle cx="30.2" cy="67" r=".42" fill="${Rr.trim}"/><circle cx="29.7" cy="73" r=".42" fill="${Rr.trim}"/><circle cx="29.2" cy="79" r=".42" fill="${Rr.trim}"/>
     <path d="M13 61 L51 84 L44 86 L9 65 Z" fill="${Rr.sash}"/><path d="M12 62 L49 83" stroke="#f8e9c3" stroke-width=".5" opacity=".8"/><path d="M20.5 67 l1.3 3 3.2.2-2.5 2 .9 3.1-2.9-1.8-2.9 1.8.9-3.1-2.5-2 3.2-.2z" fill="#ecebe6" stroke="#9a968c" stroke-width=".3"/><circle cx="20.5" cy="71.4" r=".65" fill="#d5b052"/>
     <rect x="28.4" y="43.5" width="7.2" height="10" fill="${skin}"/><path d="M27.5 52.5 Q32 61 36.5 52.5 L35.6 58.5 Q32 64.5 28.4 58.5 Z" fill="#f6f3ec" stroke="#d6d0c4" stroke-width=".4"/>
     ${Rr.wig==='full'?curls:''}${face}
     <path d="M23 33.5 C22 23 42 23 41 33.5 C40.5 28.5 37.5 26.3 32 26.3 C26.5 26.3 23.5 28.5 23 33.5 Z" fill="${wig}" stroke="${wigS}" stroke-width=".6"/><path d="M24.5 28 Q32 24.5 39.5 28" stroke="${wigS}" stroke-width=".5" fill="none"/>
     ${Rr.wig==='queue'?curls:''}`;
  }
  return`<svg class="portrait" viewBox="0 0 64 80" width="${w}" height="${h}" role="img" aria-label="Portrait of ${Rr.n}, ${Rr.t}">
  <defs><clipPath id="${id}"><ellipse cx="32" cy="40" rx="27.5" ry="35.5"/></clipPath><radialGradient id="${id}g" cx=".46" cy=".31" r=".72"><stop offset="0" stop-color="#66513a"/><stop offset=".56" stop-color="#403020"/><stop offset="1" stop-color="#1b1715"/></radialGradient><linearGradient id="${id}skin" x1="0" y1="0" x2="1" y2=".2"><stop offset="0" stop-color="#bb8d72"/><stop offset=".28" stop-color="#eac3a0"/><stop offset=".73" stop-color="#f3d5b2"/><stop offset="1" stop-color="#c39278"/></linearGradient></defs>
  <ellipse cx="32" cy="40" rx="30.5" ry="38.5" fill="#49351b"/><ellipse cx="32" cy="40" rx="29.5" ry="37.5" fill="none" stroke="#d8b766" stroke-width="1.6"/><ellipse cx="32" cy="40" rx="28.3" ry="36.3" fill="none" stroke="#8a682b" stroke-width=".55"/>
  <ellipse cx="32" cy="40" rx="27.5" ry="35.5" fill="url(#${id}g)"/><g clip-path="url(#${id})"><path d="M8 48 Q15 32 8 17 M56 48 Q49 32 56 17" stroke="#b89c6b" stroke-width=".5" opacity=".2" fill="none"/>${body}${Rr.female?face:''}</g></svg>`;
}
function courtHtml(f,size,sub){const r=f?R(0,f).score/50:.6;return`<div class="court">${portrait(f,size,f?r:.6)}<div style="min-width:0"><b>${NF(f).ruler.n}</b><small>${NF(f).ruler.t}${sub?' · '+sub:''}</small></div></div>`}

/* ============ rendering: desk ============ */
function sign(v){return v>0?`<i class="pos">+${v}</i>`:v<0?`<i class="neg">${v}</i>`:`<i>±0</i>`}
function contextualHelp(){
  if(PREFS.contextHelp!==true)return '';
  const p=S.sel,t=p==null?null:T(p),a=p==null?null:armyAt(p),tips=S.tips||(S.tips={});let key='',msg='';
  if(UI.tab==='diplo'||S.inbox.length||t&&(t.o!=null&&t.o!==0||t.b==='city'&&t.o==null)){
    key='diplomacy';msg='Trade pays gold. A pact protects a border. Declare war before marching in.';
  }else if(UI.tab==='tile'&&a?.f===0&&a.mv>0&&!tips.movement){
    key='movement';msg='Tap a bright land to march. Red means battle.';
  }else if(UI.tab==='tile'&&t?.o===0&&UT.some(k=>recruitHere(0,p,k))){
    key='recruitment';msg='Troops you train join the army in this land.';
  }
  return key&&!tips[key]?`<aside class="context-help"><p>${msg}</p><button class="btn sm" data-act="tipdone" data-tip="${key}">Got it</button></aside>`:'';
}
function render(){
  if(UI.tab==='lands'&&S?.sel!=null&&T(S.sel).o!==0)S.sel=null;
  if(!S||UI.headless)return;const P=S.fac[0],inc=income(0);if(UI.mapOpen!==mapShape())sizeMap();
  $('date').textContent=`${S.fac[0].name} · ${dateStr()}`;
  $('res').innerHTML=`<span class="chip"><small>Gold</small><b>${P.gold}</b>${sign(inc.gold)}</span><button class="chip" data-act="people" aria-label="People: ${P.pop} free, room for ${inc.popCap}"><small>People</small><b>${P.pop}/${inc.popCap}</b>${sign(peopleGrowth(P,inc,clamp(P.popl+inc.popl,0,100)))}</button><button class="chip" data-act="popl" aria-label="Popularity ${P.popl}: see why"><small>Popularity</small><b class="${P.popl<30?'neg':P.popl>=60?'pos':''}">${P.popl}</b>${sign(inc.popl)}</button>`;
  const tabs=[['tile','Orders'],['lands','Lands'],['realm','Realm'],['diplo','Diplomacy'],['council','Council']];
  $('tabs').innerHTML=tabs.map(([k,n])=>`<button role="tab" aria-selected="${UI.tab===k}" data-act="tab" data-t="${k}">${n}${k==='diplo'&&S.inbox.length?' •':''}${k==='realm'&&(S.merc||S.braves)?' •':''}</button>`).join('');
  $('desk').classList.toggle('card-tile',UI.tab==='tile');$('panel').innerHTML=contextualHelp()+{tile:tilePanel,realm:realmPanel,diplo:diploPanel,council:councilPanel,lands:landsPanel}[UI.tab]();
  $('recovery').hidden=!P.recovery;$('recovery').innerHTML=P.recovery?`<strong>The crown can still recover.</strong> ${recoveryText(0)} <button class="btn sm" data-act="recoverymap">Show lost capital</button>`:'';
  const a=S.sel!=null&&armyAt(S.sel);
  $('hint').textContent=S.over?'The campaign is over.':UI.busy?'Your rivals are moving…':a&&a.f===0&&a.mv>0&&UI.tab!=='lands'?'Tap a bright land to march. Red means battle.':S.inbox.length?letterText()+'.':S.sel!=null||UI.tab==='lands'?'':'Tap a land or an army.';
  showFortButton();$('mail').hidden=!S.inbox.length;$('mail').textContent=demands().length?`✉ ${demands().length} of ${S.inbox.length}`:`✉ ${S.inbox.length}`;$('mail').title=letterText();$('mail').setAttribute('aria-label',letterText());
  $('endbtn').disabled=UI.busy;$('endbtn').textContent=S.over?'See how it ended':'End season';
  draw();
}
function territoryWarHtml(p){
  const t=T(p),c=cityAt(p);if(!t||t.t==='water'||t.o===0)return '';
  const f=t.o??c?.patron;
  if(f!=null){
    if(f===0)return '<div class="fine">Under your protection.</div>';
    if(!S.fac[f]?.alive)return '';
    const name=esc(fname(f)),protector=t.o==null&&c?.patron!=null;
    if(atWar(0,f))return `<div class="fine neg">At war with ${name}.${openWar(0,f)?'':' Fighting starts next season.'}</div>`;
    if(sameRealm(0,f)&&lordOf(f)!==0&&lordOf(0)!==f)return `<div class="fine">${name} serves the same protector as you.</div>`;
    const r=R(0,f),revolt=lordOf(0)===f,again=lordOf(f)===0,betray=!revolt&&(r.st!=='neutral'||r.trade||r.vow>=S.turn),confirm=UI.confirm==='war'+f;
    const reason=causesOf(0,f);const state=revolt?'Your protector':again?'Your protectorate':{alliance:'Your ally',truce:'Cease-fire',peace:'At peace'}[r.st]||'No treaty';
    return `<div class="sec territory-war"><div class="fine">${protector?`Protected by ${name}`:state}${confirm?'. '+warWord(f):''}</div><div class="row two">${dealTreaties(f).length?`<button class="btn brass" data-act="gotalks" data-f="${f}">Talks</button>`:''}<button class="btn red" data-act="dip" data-op="war" data-f="${f}">${confirm?(revolt?'Confirm revolt against ':betray?'Confirm: break treaties with ':'Confirm war on '):revolt?'Revolt against ':again?'Attack your protectorate ':'Declare war on '}${name}</button></div></div>`;
  }
  if(!c)return '';
  if(c.war[0])return `<div class="fine neg">At war with ${esc(c.name)}.</div>`;
  const i=S.cities.indexOf(c),confirm=UI.confirm==='cwar'+i;
  return `<div class="row two territory-war"><button class="btn red" data-act="cwar" data-c="${i}">${confirm?'Confirm war on ':'Declare war on '}${esc(c.name)}</button></div>${confirm&&leagueOf(c).length>1?'<div class="fine neg">The whole City League will fight you.</div>':''}`;
}
// The fort is not in the building lists: tap a land of yours and the map itself offers it.
const fortSite=p=>p!=null&&T(p).o===0&&!S.over&&!UI.busy&&!projectAt(p)&&!(armyAt(p)&&armyAt(p).f!==0)?Object.keys(WALL_RANK).filter(b=>canBuild(p,b)):[];
function showFortButton(){
  const n=$('mapfort'),p=S.sel,L=fortSite(p),me=p!=null&&!UI.busy?armyAt(p):null,tent=me?.f===0&&(canCamp(me)||inCamp(me)),all=L.length+(tent?1:0);n.hidden=!all;if(!all)return;const small=UI.tab==='lands',open=all===1||UI.defs===p;
  const one=b=>{const cost=buildCost(0,p,b),miss=cost-S.fac[0].gold;return `<button class="defbtn ${miss>0?'off':''}" data-act="build" data-b="${b}" data-p="${p}" title="${wallsOf(T(p))==='capital'?'2 more guns on the walls':BLD[b].d}" ${miss>0?`data-why="${BLD[b].n}: you need ${miss} more gold."`:''}>${small?'':thumb(b)}<span><b>${BLD[b].n}</b><small>${miss>0?`Need ${miss} more`:`${cost} gold`}</small></span></button>`};
  const camp=()=>inCamp(me)?'<button class="defbtn" data-act="camp" title="The army can march again"><span><b>Break camp</b><small>March again</small></span></button>':`<button class="defbtn" data-act="camp" title="No march this season"><span><b>Camp</b><small>+${campGain(me)} health</small></span></button>`;
  const html=(all>1?`<button class="defbtn head" data-act="defs" aria-expanded="${open}">${small||open||!L.length?'':thumb(L.at(-1))}<span><b>${open?'×':tent?'Fort, camp':'Defences'}</b>${open?'':`<small>${tent?inCamp(me)?'In camp':`Camp +${campGain(me)} health`:`from ${buildCost(0,p,L[0])} gold`}</small>`}</span></button>`:'')+(open?L.map(one).join('')+(tent?camp():''):'');
  n.classList?.toggle('slim',small);n.classList?.toggle('open',open&&all>1);if(n.dataset.k!==html){n.dataset.k=html;n.innerHTML=html}
}
// The territory card: name and owner, key facts, then one block of actions at a time.
function provinceFacts(p){
  const t=T(p),sz=G.size[p],g=garrisonOf(t),wall=wallsOf(t),f=[];if(t.t==='water')return f;
  const gold=TER[t.t].gold*sz+(t.r?1:0)+buildingGold(t,sz)+({capital:8,village:3,town:7,city:8}[t.b]||0),room=({capital:12,village:4,town:8,city:8}[t.b]||0)+houseRoom(t)*lvlB(t,'house'),nc=S.prov.reduce((n,x)=>n+(x.o===0?lvlB(x,'church'):0),0),joy=t.o===0&&lvlB(t,'church')?Math.round(churchLift(nc)/nc):0;
  f.push(['Gold',`+${Math.round(gold)}`]);if(room)f.push(['People',room]);if(joy)f.push(['Popularity',`+${joy}`]);
  if(g&&cnt(g))f.push(['Guard',cnt(g)]);if(wall&&wall!=='capital')f.push(['Walls',wall==='palisade'?'Wood':'Stone']);
  const def=(TER[t.t].def-1)*100+(t.r?25:0);if(def>=1)f.push(['Defence',`+${Math.round(def)}%`]);
  return f;
}
function nearestArmy(p){return S.armies.filter(a=>a.f===0).sort((a,b)=>hop(a.p,p)-hop(b.p,p)||b.mv-a.mv)[0]}
function readyArmies(){return S.armies.filter(a=>a.f===0&&a.mv>0)}
function nextArmyHtml(p){const L=readyArmies(),i=L.findIndex(a=>a.p===p),n=L[(i+1)%L.length];return L.length>(i>=0?1:0)?`<button class="btn sm" data-act="site" data-p="${n.p}">${i>=0?'Next army':'Go to army'} ›</button>`:''}
function armyCardHtml(a,p){
  const t=T(p),P=S.fac[0],lv=lvlOf(a.gen),pick=UI.part?.id===a.id&&a.mv>0?UI.part:null,sent=pick?UT.reduce((n,k)=>n+Math.min(a.u[k],pick.u[k]),0):0;armyRecord(a);
  return `<div class="sec"><div class="armyline"><b>${esc(a.name)}</b><span>Strength ${Math.round(armyStr(a))} · ${a.mv>0?`${a.mv} move${a.mv===1?'':'s'} left`:inCamp(a)?'in camp':'has marched'}</span></div>
    ${healthHtml(a)}${skillHtml(a)}
    ${pick?`<div class="picks">${UT.filter(k=>a.u[k]).map(k=>`<div class="pick"><button data-act="pick" data-u="${k}" data-n="x" aria-pressed="${pick.u[k]>0}">${unitPic(k)}<small>${UNIT[k].s}</small></button><button class="btn sm" data-act="pick" data-u="${k}" data-n="-1" aria-label="One less ${UNIT[k].s}" ${pick.u[k]>0?'':'disabled'}>−</button><b>${pick.u[k]} of ${a.u[k]}</b><button class="btn sm" data-act="pick" data-u="${k}" data-n="1" aria-label="One more ${UNIT[k].s}" ${pick.u[k]<a.u[k]?'':'disabled'}>+</button></div>`).join('')}${a.gen?`<button class="btn sm ${pick.gen?'brass':''}" data-act="pick" data-u="gen" aria-pressed="${pick.gen}">${pick.gen?'General goes along':'General stays here'}</button>`:''}</div>
    <div class="fine">${sent?`${sent} of ${cnt(a.u)} units will march. Tap a bright land.`:'Choose at least one unit.'}</div>`:`<div class="troops">${UT.filter(k=>a.u[k]).map(k=>`<span class="troop">${unitPic(!a.gren?k:k==='inf'?'gren':k==='mil'?'ranger':k)}<b>${a.u[k]}</b><small>${a.gren&&k==='inf'?'Grenadiers':a.gren&&k==='mil'?'Rangers':UNIT[k].s}</small></span>`).join('')}</div>`}
    ${a.gen?`<div class="fine">General ${a.gen.name}, level ${lv} · +${4*lv}% in battle</div>`:''}
    <div class="row">${cnt(a.u)>1&&a.mv>0?`<button class="btn sm" data-act="choose" aria-pressed="${!!pick}">${pick?'Send everyone':'Choose units'}</button>`:''}${generalHtml(a)}${nextArmyHtml(p)}</div>
    <details><summary>Record</summary><p>${serviceText(armyRecord(a))}</p>${a.record.places.map(x=>`<p>${esc(x)}</p>`).join('')}${t.o===0?`<div class="row"><button class="btn sm red" data-act="disband">${UI.confirm==='disband'?'Tap again to dismiss':'Dismiss'} ${pick&&sent<cnt(a.u)?'the chosen units':'army'}</button></div>`:''}</details></div>`;
}
const seasonsText=n=>`${n} season${n===1?'':'s'}`;
// Train and build buttons, the same on a land's card and in the Lands list: words only, always in the same order.
// One that cannot be used now is dim, and a tap on it says why (data-why).
function landBtn(attr,name,cost,line,why,o={}){
  return `<button class="lbtn ${why||o.done?'off':''} ${o.done?'done':''}" ${attr} ${why?`data-why="${esc(why)}" aria-disabled="true"`:''}><b>${name}</b><em>${o.done||o.note||`${cost} gold`}</em>${line?`<span>${line}</span>`:''}${o.tally?`<i class="tally" aria-label="${o.tally} in training">+${o.tally}</i>`:''}</button>`}
const needGold=(what,cost)=>{const miss=cost-S.fac[0].gold;return miss>0?`${what}: you need ${miss} more gold.`:''};
function trainHtml(p,a,brief=false){
  const P=S.fac[0],sites=UT.filter(k=>recruitHere(0,p,k));if(!sites.length)return recruitmentHtml(p);
  const enemy=a&&a.f!==0,why=enemy?'Enemy troops are here':P.pop<1?'No people left':'';
  // The buttons stay first and in place, so one can be tapped many times; whatever changes is listed below them.
  const count=k=>(S.recruitment||[]).filter(q=>q.f===0&&q.p===p&&q.type===k).length;
  return `<div class="sec">${brief&&brief!=='row'?'<div class="lbl">Train</div>':''}<div class="lgrid ${brief?'brief':''}">`+sites.map(k=>{const U=UNIT[k],cost=unitCost(0,k),miss=P.gold<cost?`Need ${cost-P.gold} more`:P.popl<(U.popularity||0)?'Popularity too low':'';
      return landBtn(`data-act="recruit" data-u="${k}" data-p="${p}"`,brief?U.s:U.n,cost,brief?'':`${seasonsText(TRAINING[k])}${U.popularity?` · −${U.popularity} popularity`:''}`,why?why+'.':needGold(U.n,cost)||(miss&&`${U.n}: your popularity is too low.`),{note:miss,tally:count(k)})}).join('')+`</div>${why&&(enemy||brief!=='row')?`<div class="fine neg">${why}${enemy?'':P.popl>=40?'. More come next season':'. Raise popularity to 40 for more'}.</div>`:''}${brief==='row'?'':recruitmentHtml(p)}${brief?'':lockedTroopsHtml(p)}</div>`;
}
// Every building this land can hold, whether it stands, is being built or is still to come, so no button ever moves.
function buildHtml(p,brief=false){
  const t=T(p),L=bldsOf(t),C=civilOf(t),walls=L.filter(x=>isWall(x.b)),busy=projectAt(p),room=LAND_ROOM-C.length,enemy=armyAt(p)&&armyAt(p).f!==0,fortText=wallsOf(t)==='capital'?'2 more guns on the walls':BLD.fort.d;
  const nameOf=b=>b==='road'?'Road':b==='town'?'Town':BLD[b].n,all=[...Object.keys(BLD).filter(b=>!isWall(b)&&(BLD[b].on.includes(t.t)||lvlB(t,b))),'road'];
  const btn=b=>{const road=b==='road',cost=road?20:buildCost(0,p,b),time=road?1:BUILD_TIME[b],d=brief?'':road?'Faster marching':BLD[b].d,n=brief&&b==='foundry'?'Foundry':nameOf(b),attr=(road?'data-act="road"':`data-act="build" data-b="${b}"`)+` data-p="${p}"`;
    if(road?t.road:lvlB(t,b))return landBtn(attr,n,cost,d,`${n}: it stands here already.`,{done:lvlB(t,b)>1?'Built, double':'Built'});
    if(busy?.b===b)return landBtn(attr,n,cost,d,`${n}: ready in ${seasonsText(Math.max(1,busy.ready-S.turn))}.`,{done:'Building…'});
    if(!road&&room<=0)return brief?'':landBtn(attr,n,cost,d,`This land is full. It holds ${LAND_ROOM} buildings.`,{note:'No room'});
    const miss=cost-S.fac[0].gold;
    return landBtn(attr,n,cost,d,busy?`One work at a time: the ${nameOf(busy.b).toLowerCase()} is not ready yet.`:enemy?'Enemy troops are here.':needGold(n,cost),{note:miss>0?`Need ${miss} more`:brief?'':`${cost} gold · ${seasonsText(time)}`})};
  let h=brief?'':constructionHtml(p);
  const own=(n,d)=>`<div class="own"><div><b>${n}</b><div class="fine">${d}</div></div></div>`;
  if(!brief&&t.b==='village')h+=own('Village',`Gold, people and militia. A town in ${seasonsText(Math.max(1,TOWN_AFTER-(t.grow||0)))}`);
  if(!brief&&walls.length)h+=own(BLD[walls[0].b].n,walls[0].b==='fort'?fortText:BLD[walls[0].b].d);
  h+=`<div class="sec"><div class="lbl">Build${brief?'':` · ${room>0?`room for ${room} more`:'this land is full'}`}</div><div class="lgrid ${brief?'brief':''}">${all.map(btn).join('')}</div>${brief&&walls.length?`<div class="fine">${BLD[walls[0].b].n} here as well.</div>`:''}</div>`;
  if(!brief&&!busy&&L.length)h+=`<details><summary>Tear down</summary><div class="row">${L.map(x=>`<button class="btn sm red" data-act="demolish" data-b="${x.b}">${UI.confirm==='demo'+x.b?'Tap again: ':''}${BLD[x.b].n}</button>`).join('')}</div></details>`;
  return h;
}
function tilePanel(){
  if(S.sel==null){const L=readyArmies();return`<div class="row" style="justify-content:space-between"><b>${L.length?`${L.length} arm${L.length===1?'y':'ies'} ready to march`:'All armies have marched'}</b>${nextArmyHtml(null)}</div>${goalLineHtml()}${underWayHtml()}`}
  const p=S.sel,t=T(p),a=armyAt(p),c=cityAt(p),mine=t.o===0,free=t.o==null,water=t.t==='water';
  const own=water?'':free?(c?mindOf(c).n:'Unclaimed'):t.rise?'In revolt':S.fac[t.o].name,col=water?'#5f87a0':free?(c?CITYNAT.col:'#8d8468'):NF(t.o).col;
  const kind={capital:'Capital',city:'City state',village:'Village',town:t.fallenCapital!=null?`Fallen capital of ${fname(t.fallenCapital)}`:'Town'}[t.b]||(water?'Water':`${SIZEN[G.size[p]]} ${TER[t.t].n.toLowerCase()}`);
  let h=`<div class="tcard"><div class="thead"><span class="sw" style="background:${col}"></span><div><h3>${placeName(p)}</h3><div class="fine">${[own&&`<b>${esc(own)}</b>`,kind].filter(Boolean).join(' · ')}</div></div><button class="btn xbtn" data-act="mapdeselect" aria-label="Unselect ${esc(placeName(p))}">×</button></div>
    ${water?'':`<div class="facts">${provinceFacts(p).map(([k,v])=>`<span class="fact"><small>${k}</small><b>${v}</b></span>`).join('')}</div>`}</div>`;
  if(S.fac[0].recovery?.refuge===p)h+='<div class="fine">Your court shelters here.</div>';
  if(mine){
    const training=(S.recruitment||[]).filter(q=>q.f===0&&q.p===p).length,tabs=[];
    if(a)tabs.push(['army',a.f===0?'Army':'Enemy',a.f===0?armyCardHtml(a,p):`<b>${esc(a.name)}</b>${intelligenceHtml(a)}`]);
    const tr=trainHtml(p,a);if(tr)tabs.push(['train','Train'+(training?` (${training})`:''),tr]);
    tabs.push(['build',projectAt(p)?'Building…':'Build',buildHtml(p)]);
    if(UI.cardFor!==p){UI.cardFor=p;UI.card=UI.wantCard||null}UI.wantCard=null;
    const auto=a&&(a.f!==0||a.mv>0)?'army':'build',cur=tabs.some(x=>x[0]===UI.card)?UI.card:auto;
    return h+(tabs.length>1?`<div class="seg" role="tablist">${tabs.map(([k,n])=>`<button role="tab" data-act="card" data-k="${k}" aria-selected="${k===cur}">${n}</button>`).join('')}</div>`:'')+tabs.map(([k,,b])=>`<div class="segbody" role="tabpanel" ${k===cur?'':'hidden'}>${b}</div>`).join('');
  }
  if(a?.f===0)h+=armyCardHtml(a,p);
  if(c&&free)h+=`<div class="fine">${esc(cityMood(c))}</div>${c.war[0]?'':cityMeter(c)}<div class="row">${cityButtons(c,S.cities.indexOf(c))}</div>`;
  h+=riseHtml(p)+territoryWarHtml(p);
  const near=!a&&!water&&(free&&!c||t.o!=null&&openWar(0,t.o)||c?.war[0])?nearestArmy(p):null;
  if(near)h+=`<div class="row"><button class="btn sm brass" data-act="site" data-p="${near.p}">Nearest army · ${hop(near.p,p)} away ›</button>${free&&!c?'<span class="fine">March in and end the season to claim it.</span>':''}</div>`;
  if(a&&a.f!==0)h+=`<div class="sec"><div class="armyline"><b>${esc(a.name)}</b><span>${fname(a.f)}</span></div>${intelligenceHtml(a)}</div>`;
  return h;
}
// Every land of the player in one list, always all of them and always in the same order. The open row is the land chosen on the map, both ways.
const landOpen=p=>canGrow(p)&&!projectAt(p);
// A button works for the land it belongs to, and the map goes there.
function landPick(d){if(d.p==null||S.sel===+d.p)return;S.sel=+d.p;UI.part=null;centreMap()}
function myLands(){const cap=capitalOf(0),rank=p=>T(p).b==='capital'?0:T(p).b&&!BLD[T(p).b]?1:2;
  return S.prov.map((t,i)=>i).filter(i=>T(i).o===0).sort((a,b)=>rank(a)-rank(b)||(cap<0?0:hop(a,cap)-hop(b,cap))||a-b)}
const trainsHere=p=>UT.some(k=>recruitHere(0,p,k));
const roadOpen=p=>!T(p).road&&T(p).t!=='water';
function landsPanel(){
  const all=myLands(),free=all.filter(landOpen).length,bare=all.filter(roadOpen).length,camps=all.filter(trainsHere),show=UI.landShow==='train'&&camps.length?'train':UI.landShow==='room'&&free?'room':UI.landShow==='road'&&bare?'road':'all',mine=all.filter(p=>show==='all'||p===S.sel||(show==='room'?landOpen(p):roadOpen(p)));
  const row=(p,i)=>{const t=T(p),open=S.sel===p,a=armyAt(p),room=LAND_ROOM-civilOf(t).length,q=projectAt(p),tr=(S.recruitment||[]).filter(q=>q.f===0&&q.p===p).length,kind={capital:'Capital',village:'Village',town:'Town',city:'City'}[t.b]||TER[t.t].n,
      state=a&&a.f!==0?['Enemy here','bad']:q?['Building','busy']:landOpen(p)?[`Room for ${room}`,'room']:['Full',''],road=t.road?['Road ✓','']:q?.b==='road'?['Road: building','busy']:['No road yet','room'],next=mine[(i+1)%mine.length];
    return `<div class="landrow ${open?'open':''}"><button class="landhead" data-act="landopen" data-p="${p}" aria-expanded="${open}"><span><b>${esc(placeName(p))}</b><small>${[kind,a?.f===0?`army of ${cnt(a.u)}`:'',tr?`training ${tr}`:''].filter(Boolean).join(' · ')}</small></span><span class="marks"><em class="${state[1]}">${state[0]}</em><em class="rd ${road[1]}">${road[0]}</em></span></button>
    ${open?`<div class="landbody">${buildHtml(p,true)}${trainHtml(p,a,true)}<div class="row two"><button class="btn sm" data-act="landmap">${a?.f===0?'Army and details':'Details'}</button>${mine.length>1?`<button class="btn sm brass" data-act="landnext" data-p="${next}">Next: ${esc(placeName(next))} ›</button>`:''}</div></div>`:''}</div>`};
  // Training: every land that can train, with its buttons ready, so nothing has to be opened first.
  const camp=p=>{const a=armyAt(p),n=(S.recruitment||[]).filter(q=>q.f===0&&q.p===p).length;
    return `<div class="landrow camp ${S.sel===p?'on':''}"><button class="landhead" data-act="landopen" data-p="${p}"><span><b>${esc(placeName(p))}</b></span><small>${[a?.f===0?`army of ${cnt(a.u)}`:'',n?`training ${n}`:''].filter(Boolean).join(' · ')}</small></button><div class="landbody">${trainHtml(p,a,'row')}</div></div>`};
  const tab=(k,n)=>`<button role="tab" data-act="landshow" data-v="${k}" aria-selected="${show===k}">${n}</button>`;
  return (free||bare||camps.length?`<div class="seg lands" role="tablist">${tab('all',`All ${all.length}`)}${camps.length?tab('train','Train'):''}${free?tab('room',`Room ${free}`):''}${bare?tab('road',`No road ${bare}`):''}</div>`:`<div class="fine landsum">${all.length} lands · all full, all with a road</div>`)+(show==='train'?`<div class="fine ${S.fac[0].pop<1?'neg':''}">${S.fac[0].pop<1?`No people left.${S.fac[0].popl>=40?' More come next season.':' Raise popularity to 40 for more.'}`:`${S.fac[0].pop} ${S.fac[0].pop===1?'person':'people'} left to train`}</div>`+camps.map(camp).join(''):mine.map(row).join(''));
}
// The open row stays in sight, its name first.
function showLand(){const box=$('panel'),r=box.querySelector?.('.landrow.open');if(!r?.getBoundingClientRect)return;
  const b=box.getBoundingClientRect(),q=r.getBoundingClientRect();if(q.top<b.top+4||q.height>b.height-8)box.scrollTop+=q.top-b.top-6;else if(q.bottom>b.bottom-4)box.scrollTop+=q.bottom-b.bottom+6}
function openLand(p){S.sel=p;UI.confirm=null;UI.part=null;render();centreMap();showLand()}
function realmPanel(){
  const P=S.fac[0],r=income(0),u=unitsOf(0),rt=routes().filter(x=>x.a===0||x.b===0);
  const offers=Object.entries(BANDS).filter(([,b])=>S[b.key]).map(([k,b])=>{const o=S[b.key];return `<div class="msg"><p style="color:var(--ink)">${bandText(k,o.n)} ${o.n===1?'waits':'wait'} until ${until(o)}. ${o.price} gold each, then ${UNIT[k].up===1?'1 gold':UNIT[k].up+' gold'} a season. They need no people. Unpaid, they leave.${k==='war'?' In a forest they fight best, and can lie in ambush.':''}</p>
    <div class="row">${[1,2,o.n].filter((n,i,a)=>n<=o.n&&a.indexOf(n)===i).map(n=>`<button class="btn sm ${n===o.n?'brass':''}" data-act="hire" data-k="${k}" data-n="${n}" ${P.gold>=n*o.price?'':'disabled'}>Hire ${n} · ${n*o.price} gold</button>`).join('')}</div></div>`}).join('');
  const merc=offers?`<div class="sec"><div class="lbl">Mercenaries for hire</div>${offers}</div>`:'';
  return`${merc}${recruitmentHtml()}${constructionHtml()}<div class="sec"><div class="lbl">Taxes</div><div class="row">${TAXN.map((n,i)=>`<button class="btn sm ${P.tax===i?'brass':''}" data-act="tax" data-v="${i}">${n}</button>`).join('')}</div>
  <p>Popularity settles ${P.tax<2?`${POP_TAX[P.tax]} higher`:P.tax>2?`${-POP_TAX[P.tax]} lower`:'where the people are content'} with these taxes.</p></div>
  <div class="sec"><div class="lbl">Popularity ${P.popl}</div>${popHtml()}</div>
  <div class="sec"><div class="lbl">Gold each season</div><div class="kv">
   <span>Land (${owned(0)} provinces, by terrain and size)</span><span>+${r.land}</span><span>Buildings, villages and towns</span><span>+${r.bld}</span>
   <span>Tax from ${P.pop} people</span><span>+${r.tax}</span><span>Trade roads</span><span>+${r.trade}</span>${r.vassals?`<span>From your protectorates</span><span>+${r.vassals}</span>`:''}${r.tithe?`<span>Paid to ${fname(lordOf(0))}, your protector</span><span>−${r.tithe}</span>`:''}${r.cities?`<span>Protected cities (${r.cities})</span><span>+${r.ward}</span>`:''}
   <span>Soldiers' pay</span><span>−${r.wage}</span><span><b style="color:var(--ink)">Net</b></span><span><b>${r.gold>0?'+':''}${r.gold}</b></span></div></div>
  <div class="sec"><div class="lbl">Trade roads</div>${rt.length?`<div class="kv">${rt.map(x=>`<span>To ${x.city!=null?cityAt(x.city).name:fname(x.a===0?x.b:x.a)} (${x.path.length} provinces)</span><span class="${x.blocked?'neg':''}">${x.blocked?'Raided':'Open'}</span>`).join('')}</div>`:'<p>No trade yet. Offer it in Diplomacy.</p>'}</div>
  <div class="sec"><div class="lbl">The realm</div><div class="kv"><span>Provinces</span><span>${owned(0)}</span>${UT.map(k=>`<span>${UNIT[k].n}</span><span>${u[k]}</span>`).join('')}<span>Army strength</span><span>${Math.round(armyPower(0))}</span></div></div>`;
}
function relWord(s){return s<=-60?'Hateful':s<=-30?'Hostile':s<=-10?'Cold':s<10?'Neutral':s<30?'Warm':s<60?'Friendly':'Devoted'}
// The second way to win: nobody left who is not bound to you.
function peaceHtml(){
  if(S.crowned||S.over||lordOf(0)!=null)return'';const L=livingRivals(),n=NN-1-L.filter(F=>!wonOver(F.id)).length;
  return `<div class="lbl">Or: end in peace</div><p>Every crown that still stands is your ally or married to you${goalKey()==='total'?'':', or your protectorate'}. At least one must have fallen${goalKey()==='total'?'':' or bowed'}.</p><div class="row" style="justify-content:space-between"><b>Crowns fallen or won over</b><span>${n} of ${NN-1}</span></div><div class="meter"><i style="width:${100*n/(NN-1)}%;background:var(--good)"></i></div>${concord()?'<button class="btn brass" data-act="endpeace">End the war and win</button>':''}`}
function goalHtml(){
  if(S.crowned)return `<div class="sec goal"><div class="lbl">You have won</div><p>You rule on since ${SEASONS[(S.crowned.t-1)%4].toLowerCase()} ${1740+Math.floor((S.crowned.t-1)/4)}. The game now ends when the last rival falls, or when you do.</p></div>`;
  const k=goalKey(),D=GOALS[k],lead=S.fac.filter(F=>F.alive&&lordOf(F.id)==null).map(F=>({F,g:goalProgress(F.id)})).sort((a,b)=>b.g.n-a.g.n);
  const show=k==='total'?lead.filter(x=>x.F.id===0):lead.filter((x,i)=>i<3||x.F.id===0);
  return `<div class="sec goal"><div class="lbl">How to win · ${D.n}</div><p>${D.d}</p>${show.map(({F,g})=>`<div class="row" style="justify-content:space-between"><b>${esc(F.name)}${F.id===0?' · You':''}</b><span>${g.text}${F.hold?` · held ${F.hold} of ${GOAL_HOLD} seasons`:''}</span></div><div class="meter"><i style="width:${Math.min(100,100*g.n/g.need)}%;background:${NF(F.id).col}"></i></div>`).join('')}${lordOf(0)!=null?`<p class="note">Your land counts for ${esc(fname(lordOf(0)))}. Revolt to win the campaign yourself.</p>`:''}${peaceHtml()}</div>`;
}
function goalLineHtml(){if(S.crowned)return'';const k=goalKey(),g=goalProgress(0),need=g.need||1;return `<div class="sec goal"><div class="row" style="justify-content:space-between"><span class="fine">Goal: ${GOALS[k].n}</span><span class="fine">${g.text}</span></div><div class="meter"><i style="width:${Math.min(100,100*g.n/need)}%;background:var(--brass)"></i></div></div>`}
function powerRankingHtml(){
  const ranks=S.fac.filter(F=>F.alive).map(F=>({f:F.id,name:F.name,land:owned(F.id),power:F.id===0?Math.round(armyPower(0)):Math.max(0,Math.round(armyPower(F.id)/10)*10)})).sort((a,b)=>b.power-a.power||a.f-b.f);
  const max=Math.max(1,...ranks.map(r=>r.power));
  return `<details class="power-ranking sec" open><summary>Faction ranking & military power</summary>${ranks.map((r,i)=>{const rank=ranks.findIndex(x=>x.power===r.power)+1;return `<div class="power-row"><div class="row"><b><span class="sw" style="background:${NF(r.f).col}"></span> ${rank}. ${esc(r.name)}${r.f===0?' · You':''}</b><span>${r.f===0?'':'≈'}${r.power} power · ${r.land} provinces</span></div><div class="meter" role="meter" aria-label="${esc(r.name)} military power${r.f===0?'':' estimate'}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${r.power}" aria-valuetext="${r.f===0?'':'Approximately '}${r.power} military power"><i style="width:${100*r.power/max}%;background:${NF(r.f).col}"></i></div></div>`}).join('')}</details>`;
}
// One calm line for each crown; a tap opens one screen with everything that can be said to it or done about it.
const signed=n=>(n>0?'+':n<0?'−':'')+Math.abs(n);
// What the other courts will think of a war.
function warWord(f){
  const r=R(0,f),bound=r.married||(TREATIES.includes(r.st)||r.trade||r.vow>=S.turn)&&!hasCause(0,f),L=causesOf(0,f);if(lordOf(0)===f||lordOf(f)===0)return'';
  return bound?(r.married?'It betrays a marriage: −20 with every crown.':'It breaks your treaties and costs trust: −10 with every crown.'):L.length?`Your reason: ${CAUSE[L[0]].replace(/^They/,'they')}. Europe will understand.`:'You have no reason: −8 with most crowns, −5 popularity.'}
function statePills(f){
  const F=S.fac[f],stN={war:'At war',peace:'Peace',alliance:'Allied',neutral:'No treaty',truce:'Cease-fire'},r=R(0,f),lord=lordOf(f),mine=lord===0,over=lordOf(0)===f,bond=mine?'Your protectorate':over?'Your protector':lord!=null?`Under ${fname(lord)}`:'',left=n=>`<small>${n} left</small>`,L=[];
  if(bond)L.push(`<span class="pill st-alliance">${bond}</span>`);
  if(!mine&&!over)L.push(`<span class="pill st-${r.st}">${stN[r.st]}${r.st==='truce'?left(r.until-S.turn):tieKind(r)&&r.ends!=null&&tieRuns(0,f)?left(tieLeft(0,f,r.st)):''}</span>`);
  if(r.married)L.push(`<span class="pill st-marriage">Married${r.wedEnds!=null&&tieLeft(0,f,'marriage')<=12?left(tieLeft(0,f,'marriage')):''}</span>`);
  if(r.trade)L.push('<span class="pill st-trade">Trade</span>');if(blocking(f,0)||blocking(0,f))L.push('<span class="pill st-war">Blockade</span>');
  if(backs().some(q=>q.f===f&&q.x===0))L.push('<span class="pill st-war">Helps your enemy</span>');
  return L.join('')}
function crownHead(f,tag,extra=''){const F=S.fac[f],r=R(0,f),why=reasonsOf(f),trend=opTrend(f);
  return `<${tag} class="crown" ${extra}>${portrait(f,44,r.score/50)}<span class="cmain"><span class="cline"><b><span class="sw" style="background:${NF(f).col};vertical-align:-1px"></span> ${esc(F.name)}</b><strong class="${r.score>=10?'pos':r.score<=-10?'neg':''}">${relWord(r.score)} ${signed(r.score)}${trend?`<i>${trend>0?'▲':'▼'}</i>`:''}</strong></span><small>${tag==='button'?esc(why[0]?.text||'No history yet'):`${esc(NF(f).ruler.n)} · ${esc(NF(f).ruler.t)}`}</small><span class="crow">${statePills(f)}</span></span></${tag}>`}
function crownHtml(f){
  if(!S.fac[f].alive)return `<div class="rival"><div class="rhead">${courtHtml(f,40,'deposed')}<span class="spacer"></span><span class="pill st-neutral">Fallen</span></div></div>`;
  return `<div class="rival">${crownHead(f,'button',`data-act="court" data-f="${f}"`)}</div>`}
// One action in one line: what it is on the left, what it costs or brings on the right. What is not possible now says why when it is tapped.
function actRow(act,data,label,note='',why='',cls=''){return `<button class="act ${why?'off':''} ${cls}" data-act="${act}" ${Object.entries(data).map(([k,v])=>`data-${k}="${v}"`).join(' ')} ${why?`data-why="${esc(why)}"`:''}><b>${label}</b><small>${why||note}</small></button>`}
function crownScreen(f){
  const F=S.fac[f];if(!F?.alive)return `<h2>${esc(fname(f))}</h2><p>This crown has fallen.</p><button class="btn" data-act="close">Close</button>`;
  const P=S.fac[0],r=R(0,f),lord=lordOf(f),mine=lord===0,over=lordOf(0)===f,war=r.st==='war',free0=lordOf(0)==null,why=reasonsOf(f),ask=k=>UI.confirm===k+f,G=[],sec=(n,L,pre='')=>{L=L.filter(Boolean);if(L.length||pre)G.push(`<div class="lbl">${n}</div>${pre}<div class="acts">${L.join('')}</div>`)},D=(op,...a)=>actRow('dip',{op,f},...a);
  // 1. Talk
  const canTalk=dealTreaties(f).length||!war,gift=r.gifted===S.turn,top=Math.min(200,Math.floor(P.gold)),g=clamp(SUMS['gift'+f]??25,5,Math.max(5,top));
  sec('Talk',[canTalk&&D('talks','Barter and treaties','Gold, lands, treaties','','main'),
    !war&&D('improve',`Send an envoy`,`10 gold · +${envoyGain(0,f)}`,r.improved?.[0]===S.turn?'Back next season':P.gold<10?'Needs 10 gold':canImproveRelations(0,f)?'':'Not now'),
    war&&free0&&D('truce','Offer a cease-fire',`${TRUCE_LEN} seasons`,r.ask===S.turn?'Your envoy is there this season':''),war&&free0&&D('peace','Offer peace','',r.ask===S.turn?'Your envoy is there this season':''),
    war&&free0&&lord==null&&D('demandvassal','Demand surrender','They become your protectorate',r.ask===S.turn?'Your envoy is there this season':''),
    !war&&D('gift',`Give a present`,`<span data-sum="gift${f}">${g}</span> gold · +<span data-gain="gift${f}">${bySum(giftGain(0,f),g)}</span>`,gift?'Sent this season':P.gold<5?'You have no gold':'')]);
  if(!war&&!gift&&P.gold>=5)G.push(goldSlider('gift'+f,g,top,5));
  // 2. Promises: what can be asked of it
  if(!war&&!mine&&!over&&free0){const H=harms(0,f),wait=askWait(f);if(!H.some(h=>h.w==='armies')&&!allied(0,f)&&borderArmies(f,0).length&&!promised(f,0,{w:'armies'}))H.push({w:'armies'});
    if(!H.some(h=>h.w==='spy')&&!promised(f,0,{w:'spy'}))H.push({w:'spy'});
    sec('Ask for a promise',H.map(h=>{const m=promiseMood(f,0,h);return actRow('ask',{f,w:h.w,c:h.c??'',x:h.x??''},esc(cap1(stopText(h))),m>8?'Will agree':m<-8?'Will refuse':'May agree',wait?`Ask again in ${seasonsText(wait)}`:'')}),
      promises().filter(q=>q.by===f&&q.to===0||q.by===0&&q.to===f).map(q=>`<div class="fine">${q.by===0?'You promised to':'They promised to'} ${esc(stopText(q))} · ${seasonsText(Math.max(1,q.until-S.turn))} left</div>`).join(''))}
  // 3. Its wars
  const foes=S.fac.filter(X=>X.id&&X.alive&&atWar(f,X.id)).map(X=>X.id);
  if(!war)sec('Its wars',foes.map(x=>{const on=backs().find(q=>q.f===0&&q.a===f&&q.x===x);return actRow('back',{a:f,x},`Help against ${esc(fname(x))}`,`${BACK_COST} gold · ${BACK_LEN} seasons`,on?`You help them · ${seasonsText(Math.max(1,on.until-S.turn))} left`:P.gold<BACK_COST?`Needs ${BACK_COST} gold`:canBack(0,f,x)?'':'Not possible now')}));
  // 4. Pressure
  const t=tributeOffer(f),soft=!war&&!mine&&!over&&free0,tribN=clamp(SUMS['trib'+f]??t.amount,5,Math.max(5,Math.floor(F.gold))),trib=soft&&r.st!=='alliance',callWait=(S.calledAt??-99)+BLOCK_WAIT-S.turn;
  sec('Pressure',[soft&&r.st!=='alliance'&&lord==null&&D('threat','Threaten them',harms(0,f).length?'Stop, or else':'Give in, or else',canThreaten(f)?'':`Again in ${seasonsText(Math.max(1,(r.threat??-99)+THREAT_WAIT-S.turn))}`),
    trib&&D('tribute','Demand tribute',`<span data-sum="trib${f}">${tribN}</span> gold`,t.wait?`Again in ${seasonsText(t.wait)}`:F.gold<5?'They have no gold':''),trib&&!t.wait&&F.gold>=10&&goldSlider('trib'+f,tribN,Math.min(300,F.gold),5),
    soft&&!S.block&&mayBlock(0,f)&&(tooStrong()===f||realmPower(f)>realmPower(0)*1.2)&&actRow('blockade',{f},'Call a trade blockade','Others stop trading with them',callWait>0?`Again in ${seasonsText(callWait)}`:''),
    blocking(0,f)&&actRow('unblock',{f},'Leave the blockade','You may trade again'),
    soft&&D('insult',ask('insult')?'Tap again to insult them':'Insult them','−20, they get a cause for war',(r.insulted??-99)+INSULT_WAIT>S.turn?'You did so lately':'',ask('insult')?'sure':'')]);
  // 5. Endings
  sec('End',[r.trade&&D('endtrade','End trade','You both lose the income'),mine&&D('release',ask('release')?'Tap again to set them free':'Set them free','They leave your protection','',ask('release')?'sure':''),
    war&&free0&&lord==null&&D('surrender',ask('surrender')?'Tap again to surrender':'Surrender to them','You keep your crown and pay a quarter','',ask('surrender')?'sure':''),
    !war&&(free0||over)&&D('war',ask('war')?(over?'Tap again to revolt':'Tap again: it is war'):over?'Revolt':mine?'Attack them again':'Declare war','','',`red ${ask('war')?'sure':''}`)],!war&&(free0||over)&&warWord(f)?`<div class="fine ${causesOf(0,f).length?'':'neg'}">${esc(warWord(f))}</div>`:'');
  const ready=war?[]:dealTreaties(f).filter(k=>willing(f,0,k)).map(k=>dealName(k).toLowerCase()),others=S.fac.filter(X=>X.id&&X.id!==f&&X.alive).map(X=>[X.name,R(f,X.id)]),friends=others.filter(x=>x[1].st==='alliance'||x[1].married).map(x=>x[0]),enemies=others.filter(x=>x[1].st==='war').map(x=>x[0]),armies=S.armies.filter(a=>a.f===f),H=backs().filter(q=>q.x===f&&q.a===0||q.a===f&&q.x===0).map(q=>`${q.f===0?'You help':fname(q.f)+' helps'} ${q.a===0?'you':'them'}`);
  const line=x=>`<span>${esc(x.text)}</span><b class="${x.v>0?'pos':'neg'}">${signed(x.v)}</b><i>${x.to===x.v?'':Math.abs(x.to)>Math.abs(x.v)?'grows':'fades'}</i>`;
  return `<div class="cscreen">${crownHead(f,'div')}<div class="relbar"><i style="left:${(r.score+100)/2}%"></i></div>
    <div class="whys">${why.slice(0,4).map(line).join('')||'<span>No history yet</span>'}</div>${why.length>4?`<details><summary>${why.length-4} more reasons</summary><div class="whys">${why.slice(4).map(line).join('')}</div></details>`:''}
    ${[restless(f)?'No war for years: it looks for a weak neighbour.':'',weakTo(0,f)?`Less than half your power${bordering(0,f)&&coldTo(0,f)?': its border lands could rise. Tap one on the map':''}.`:'',ready.length?`Would sign: ${esc(ready.join(', '))}.`:'',[friends.length?`Friends: ${esc(friends.join(', '))}`:'',enemies.length?`At war with: ${esc(enemies.join(', '))}`:''].filter(Boolean).join(' · '),esc(H.join('. '))].filter(Boolean).map(x=>`<div class="fine">${x}</div>`).join('')}
    ${G.join('')}${armies.length?`<details><summary>${armies.length} arm${armies.length===1?'y':'ies'} on the map</summary><div class="row">${armies.map(a=>`<button class="btn sm" data-act="scout" data-p="${a.p}">${esc(a.name)}</button>`).join('')}</div></details>`:''}</div><button class="btn" data-act="close">Close</button>`}
function threatHtml(f){const list=demandsOn(f),row=(d,i)=>{const n=d.k==='gold'?clamp(SUMS['threat'+f]??d.n,5,Math.floor(S.fac[f].gold)):0;if(n)d={...d,n};const y=yields(f,d);return `<button class="btn" data-act="threaten" data-f="${f}" data-i="${i}"><b>${n?`<span data-sum="threat${f}">${n}</span> gold`:esc(cap1(demandText(d)))}</b><small class="${y>12?'pos':y<-12?'neg':''}" ${n?`data-odds="${f}"`:''}>${oddsWord(y)}</small></button>${n?goldSlider('threat'+f,n,S.fac[f].gold,5):''}`};
  const stop=list.map((d,i)=>[d,i]).filter(x=>x[0].k==='stop'),rest=list.map((d,i)=>[d,i]).filter(x=>x[0].k!=='stop');
  return `<h2>Threaten ${esc(fname(f))}</h2><p>Give in, or it is war. If they refuse and you back down, every crown thinks less of you.</p>${stop.length?`<div class="lbl">Stop, or else</div><div class="threats">${stop.map(x=>row(...x)).join('')}</div><div class="fine">If they refuse, you have a cause for war.</div>`:''}${rest.length?`<div class="lbl">Give us, or else</div><div class="threats">${rest.map(x=>row(...x)).join('')}</div>`:''}${list.length?'':'<p>They have nothing you can demand.</p>'}<button class="btn" data-act="court" data-f="${f}">Leave it</button>`;
}
const oddsWord=y=>y>12?'They will give in':y<-12?'They will refuse':'Could go either way';
// Screens that stay open while things change behind them: they are drawn again after every action.
function openScreen(k,arg){const html=k==='court'?(UI.court=arg,crownScreen(arg)):k==='threat'?threatHtml(arg):k==='city'?cityTalkHtml():'';openModal(html);UI.screen={k,arg}}
function openTalks(f,d=freshDeal(),letter=null){UI.deal={f,d,letter};openModal(dealHtml())}
const REDRAW=new Set(['dip','ask','back','blockade','unblock','cgift','cimprove','ctrade','ctradeend','cpeace','cprot','cwar','insult']);
const redrawScreen=()=>{if(UI.screen&&!$('modal').hidden)openScreen(UI.screen.k,UI.screen.arg)};
function diploPanel(){
  let h=`<div class="sec">${courtHtml(0,52,'your court')}</div>`;
  if(S.inbox.length)h+=`<div class="sec"><div class="lbl">Letters</div>${S.inbox.map((m,i)=>msgHtml(m,i)).join('')}</div>`;
  h+=`<div class="sec"><div class="lbl">Crowns · tap one to talk or act</div></div>`;if(S.block)h+=`<div class="fine">Trade blockade against ${S.block.t===0?'you':esc(fname(S.block.t))}: ${esc(nameList(S.block.by))} · ${seasonsText(Math.max(1,S.block.until-S.turn))} left</div>`;h+=``;
  S.fac.slice(1).forEach(F=>{h+=crownHtml(F.id)});
  h+=`<div class="sec" id="citylist"><div class="lbl">City states</div>${S.cities.map(cityCard).join('')}</div>`;
  h+=goalHtml()+powerRankingHtml();
  return h;
}
function peaceGoldLimit(f){const F=S.fac[f];return Math.max(0,Math.min(F.gold,Math.floor(F.gold*.35+Math.max(0,facPower(0)-facPower(f))*2)))}
function demandPeaceGold(i,amount){const m=S.inbox[i];if(!m||m.type!=='peace'||!S.fac[m.from]?.alive||!atWar(0,m.from)||!Number.isInteger(amount)||amount<=0)return false;
 const f=m.from,most=Math.max(m.gold||0,Math.floor(peaceGoldLimit(f)));if(amount>most){m.reply=`${fname(f)} refuses ${amount} gold. ${most>=5?`It would pay ${most}.`:'It has nothing to give.'}`;m.most=most;save();return false}
 S.fac[f].gold-=amount;S.fac[0].gold+=amount;S.inbox.splice(i,1);makePeace(0,f);log(`${fname(f)} pays you ${amount} gold in reparations for peace.`,true);checkOver();save();return true;
}
const YES={peace:'Accept peace',vassal:'Protect them',cprotect:'Protect them',cpeace:'Make peace',ctrade:'Open the road',cfund:'Take the gold',submit:'Surrender',ultimatum:'Give in',defied:'Go to war',insult:'Answer in kind',askland:'Give it back',askcut:'Agree',askstop:'Promise it',askblock:'Join them',marriage:'Accept',renew:'Renew it'},NO={ultimatum:'Refuse',renew:'Let it end',defied:'Back down',insult:'Ignore',crebel:'Not now',askstop:'Refuse',askblock:'Stay out'};
function msgHtml(m,i){if(m.type==='word')return wordHtml(m);if(m.type==='event')return eventHtml(m);
 const key=`${m.from}-${m.type}`,at=`data-i="${i}" data-from="${m.from}" data-type="${m.type}"`,W=m.asked??sumAsked(m),P=S.fac[0],yes=(t=YES[m.type]||(m.type==='crebel'?`Send ${REBEL_GOLD} gold`:'Accept'))=>`<button class="btn sm brass" data-act="inbox" ${at} data-yes="1">${t}</button>`,no=`<button class="btn sm" data-act="inbox" ${at} data-yes="0">${NO[m.type]||'Reject'}</button>`;
 let body=`<div class="row">${yes()}${no}</div>`;
 // A sum is never fixed: the slider starts at what they ask for.
 if(W>0){const n=clamp(SUMS[key]??W,1,W);body=`${goldSlider(key,n,W,1)}<div class="row"><button class="btn sm brass" data-act="paysum" ${at}>${m.type==='renew'?'Renew for':m.type==='askaid'?'Send':'Pay'} <span data-sum="${key}">${n}</span> gold</button>${no}</div>`}
 else if(m.type==='peace'){const max=Math.floor(S.fac[m.from].gold),n=clamp(SUMS[key]??(m.most||Math.max(m.gold||0,25)),1,Math.max(1,max));body=`<div class="row">${yes(m.gold?`Accept ${m.gold} gold and peace`:'Accept peace')}${no}</div>${max>(m.gold||0)+4?`${goldSlider(key,n,max,1)}<div class="row"><button class="btn sm" data-act="peacegold" ${at}>Ask <span data-sum="${key}">${n}</span> gold for peace</button></div>`:max<1?'<span class="fine">Their treasury is empty.</span>':''}`}
 else if(m.type==='deal')body=`<div class="row">${yes()}<button class="btn sm" data-act="haggle" ${at}>Change it…</button>${no}</div>`;
 return `<div class="msg">${m.city!=null?`<div class="rhead"><span class="sw" style="background:${CITYNAT.col}"></span><div><b>${S.cities[m.city].name}</b><div class="fine">${mindOf(S.cities[m.city]).n}</div></div></div>`:courtHtml(m.from,40,'')}<p style="color:var(--ink)">${inboxText(m)}</p>${m.reply?`<p class="note" role="status">${esc(m.reply)}</p>`:''}${body}</div>`;
}
function councilNotes(){
  const n=[],pm=playerMix(),top=UT.reduce((b,t)=>pm[t]>pm[b]?t:b,'inf');
  n.push(`Your armies lean ${Math.round(pm[top]*100)}% ${UNIT[top].n.toLowerCase()}.`);
  const fw=avgFirstWar();
  n.push(fw==null?'You have not yet opened a war. Rivals judge you by your treaties for now.':`You usually open hostilities around season ${Math.round(fw)}. ${fw<12?'Neighbours now raise forts and larger garrisons early.':'Rivals expect a slow start from you.'}`);
  const tr=trust();n.push(`Treaty trust: ${Math.round(tr*100)}%. ${tr>.8?'Courts accept your pacts readily.':tr>.5?'Courts hesitate before signing with you.':'Courts expect betrayal and may strike you first.'}`);
  for(const memory of M.grievances||[])n.push(`Remembered campaign: ${memory}`);
  return n;
}
function geneBar(v){const pct=clamp((v-.4)/1.6,0,1)*100;return`<span style="display:inline-block;width:70px;height:6px;background:var(--walnut-2);border:1px solid var(--line);border-radius:3px;vertical-align:middle;position:relative"><i style="position:absolute;left:0;top:0;bottom:0;width:${pct}%;background:var(--brass)"></i></span> ${v.toFixed(2)}`}
function councilPanel(){
  const rows=Object.entries(STRATS).map(([k,s])=>{const st=M.strat[k];return`<span>${s.n}</span><span>${st.n?`${Math.round(st.score/st.n*100)} pts · ${st.n} campaigns`:'untested'}</span>`}).join('');
  const best=M.pop&&M.pop[0];
  return`<div class="sec"><div class="lbl">What your rivals have learned about you</div>${councilNotes().map(t=>`<div class="note">${t}</div>`).join('')}</div>
  <details><summary>Rival doctrines and learning details</summary><div class="sec"><div class="lbl">Rival brains this campaign · ${DIFF[S.diff].n}</div>${S.fac.slice(1).map(F=>`<div class="kv"><span><b style="color:var(--ink)">${F.name}</b> · ${STRATS[F.strat].n} doctrine</span><span></span>${GENES.map(k=>`<span>${GENEN[k]}</span><span>${geneBar(F.genome[k])}</span>`).join('')}</div>`).join('')}
  <p>Each rival plays with a brain: five instincts that shape when it goes to war, what it spends, how it fortifies, expands and trades. After each campaign the brains that held the most land survive and breed mutated offspring. Cadet rivals get raw brains, Colonel rivals evolving ones, Field Marshals the champions.</p></div>
  <div class="sec"><div class="lbl">Evolution</div><div class="kv"><span>Generation</span><span>${M.gen}</span><span>Brains in the pool</span><span>${(M.pop||[]).length}</span>${best?`<span>Champion fitness</span><span>${Math.round(best.fit*100)}</span>`:''}</div></div>
  <div class="sec"><div class="lbl">Doctrine record</div><div class="kv">${rows}</div></div>
  <div class="sec"><div class="lbl">Campaigns remembered</div><div class="kv"><span>Played</span><span>${M.games}</span><span>Your victories</span><span>${M.playerWins}</span><span>Rival victories</span><span>${M.aiWins}</span></div></div></details>`;
}

/* ============ home screen ============ */
const HOME_PAINTING=typeof Image==='undefined'?null:new Image();
if(HOME_PAINTING&&REALISTIC_ART&&REALISTIC_ART.home){HOME_PAINTING.onload=()=>{if(!$('home').hidden){paintHome();if(typeof homeLife==='function')homeLife()}};HOME_PAINTING.src=REALISTIC_ART.home}
// How far down the painting a wide screen looks: near the top, so that the title keeps its sky.
const homeRise=(W,H)=>W>H*1.1?.16:.5;
function paintHome(){
  const c=$('homecv'),W=Math.max(1,innerWidth),H=Math.max(1,innerHeight),dpr=Math.min(2,devicePixelRatio||1,Math.sqrt(2000000/(W*H)));const pw=Math.max(1,Math.floor(W*dpr)),ph=Math.max(1,Math.floor(H*dpr));if(c.width!==pw)c.width=pw;if(c.height!==ph)c.height=ph;const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  if(HOME_PAINTING&&HOME_PAINTING.complete&&HOME_PAINTING.naturalWidth){
    const iw=HOME_PAINTING.naturalWidth,ih=HOME_PAINTING.naturalHeight,s=Math.max(W/iw,H/ih),sw=W/s,sh=H/s;
    g.drawImage(HOME_PAINTING,(iw-sw)/2,(ih-sh)*homeRise(W,H),sw,sh,0,0,W,H);
    const shade=g.createLinearGradient(0,0,0,H);shade.addColorStop(0,'rgba(7,10,13,.28)');shade.addColorStop(.45,'rgba(7,10,13,0)');shade.addColorStop(.72,'rgba(7,10,13,.15)');shade.addColorStop(1,'rgba(7,10,13,.6)');g.fillStyle=shade;g.fillRect(0,0,W,H);return;
  }
  const r=rng(1741),hz=H*.36;
  const puff=(x,y,s,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,s);gr.addColorStop(0,`rgba(236,222,200,${a})`);gr.addColorStop(1,'rgba(236,222,200,0)');g.fillStyle=gr;g.fillRect(x-s,y-s,s*2,s*2)};
  const sky=g.createLinearGradient(0,0,0,hz+H*.06);sky.addColorStop(0,'#23243a');sky.addColorStop(.5,'#7d5a4a');sky.addColorStop(.85,'#d9985a');sky.addColorStop(1,'#f0c07a');g.fillStyle=sky;g.fillRect(0,0,W,H);
  const sun=g.createRadialGradient(W*.7,hz-H*.02,0,W*.7,hz-H*.02,H*.3);sun.addColorStop(0,'rgba(255,232,175,.95)');sun.addColorStop(.12,'rgba(255,210,140,.6)');sun.addColorStop(1,'rgba(255,190,120,0)');g.fillStyle=sun;g.fillRect(0,0,W,H);
  for(let k=0;k<14;k++){g.fillStyle=`rgba(40,30,40,${.08+r()*.08})`;g.beginPath();g.ellipse(r()*W,r()*hz*.6,60+r()*120,6+r()*10,0,0,7);g.fill()}
  const hill=(y,amp,col,seed)=>{const rr=rng(seed);g.fillStyle=col;g.beginPath();g.moveTo(0,H);g.lineTo(0,y);for(let x=0;x<=W;x+=W/24)g.lineTo(x,y-Math.sin(x/W*6+seed)*amp-rr()*amp*.4);g.lineTo(W,H);g.fill()};
  hill(hz,H*.03,'#5a4a45',3);hill(hz+H*.035,H*.025,'#403833',7);
  for(let k=0;k<26;k++)puff(r()*W,hz-H*.05+r()*H*.06,30+r()*60,.12+r()*.12);
  hill(hz+H*.07,H*.02,'#2c2a22',11);
  const man=(x,y,h,col,coat,step)=>{const u=h/10;g.fillStyle=col;
    g.beginPath();g.moveTo(x-1.1*u,y);g.lineTo(x-.5*u+step*u,y-3.2*u);g.lineTo(x+.3*u+step*u,y-3.2*u);g.lineTo(x-.2*u,y);g.fill();
    g.beginPath();g.moveTo(x+.9*u,y);g.lineTo(x+.5*u-step*u,y-3.2*u);g.lineTo(x-.3*u-step*u,y-3.2*u);g.lineTo(x+.2*u,y);g.fill();
    g.beginPath();g.moveTo(x-1.6*u,y-2.8*u);g.lineTo(x-1*u,y-7.2*u);g.lineTo(x+1*u,y-7.2*u);g.lineTo(x+1.6*u,y-2.8*u);g.closePath();g.fill();
    if(coat){g.fillStyle=coat;g.beginPath();g.moveTo(x-1.45*u,y-3.2*u);g.lineTo(x-.95*u,y-6.9*u);g.lineTo(x+.95*u,y-6.9*u);g.lineTo(x+1.45*u,y-3.2*u);g.closePath();g.fill();
      g.strokeStyle='rgba(235,228,210,.55)';g.lineWidth=Math.max(.6,u*.22);g.beginPath();g.moveTo(x-.9*u,y-6.8*u);g.lineTo(x+.8*u,y-3.6*u);g.moveTo(x+.9*u,y-6.8*u);g.lineTo(x-.8*u,y-3.6*u);g.stroke();g.fillStyle=col}
    g.beginPath();g.ellipse(x,y-7.9*u,.75*u,.9*u,0,0,7);g.fill();
    g.beginPath();g.moveTo(x-1.7*u,y-8.5*u);g.quadraticCurveTo(x,y-10.4*u,x+1.7*u,y-8.5*u);g.quadraticCurveTo(x,y-9*u,x-1.7*u,y-8.5*u);g.fill();
    g.fillRect(x+1.1*u,y-11.2*u,.32*u,8*u);g.fillStyle='rgba(200,205,210,.8)';g.fillRect(x+1.12*u,y-12.6*u,.24*u,1.5*u);g.fillStyle=col};
  const line=(y,n,col,sc,coat,flagCol)=>{for(let i=0;i<n;i++){const x=W*.04+i*(W*.92/n)+(r()-.5)*2,h=sc*(.92+r()*.16);man(x,y,h,col,coat,(r()-.5)*.8)}
    if(flagCol){const fx=W*.5;g.fillStyle=col;g.fillRect(fx,y-sc*3.4,sc*.08,sc*3.4);g.fillStyle=flagCol;g.beginPath();g.moveTo(fx+sc*.08,y-sc*3.3);g.quadraticCurveTo(fx+sc*.6,y-sc*3.5,fx+sc*1.2,y-sc*3.2);g.lineTo(fx+sc*1.2,y-sc*2.6);g.quadraticCurveTo(fx+sc*.6,y-sc*2.9,fx+sc*.08,y-sc*2.7);g.fill()}};
  line(hz+H*.085,60,'#1b1814',H*.028,'rgba(120,40,30,.6)','#8a2b22');
  for(let k=0;k<22;k++)puff(W*(.02+r()*.96),hz+H*.055+r()*H*.02,20+r()*45,.14+r()*.14);
  for(let k=0;k<7;k++){const x=W*(.08+r()*.84),y=hz+H*.085;g.fillStyle='rgba(255,205,115,.95)';g.beginPath();g.arc(x,y-H*.012,2.5+r()*3,0,7);g.fill()}
  const earth=g.createLinearGradient(0,hz+H*.1,0,H);earth.addColorStop(0,'#26251e');earth.addColorStop(.35,'#211d18');earth.addColorStop(1,'#0e0c0b');g.fillStyle=earth;g.fillRect(0,hz+H*.1,W,H);
  // Furrows and churned soil lead the eye toward the two lines of battle.
  g.strokeStyle='rgba(170,139,95,.16)';for(let k=0;k<23;k++){const x=W*(k/22),tx=W*.48+(x-W*.48)*.35;g.lineWidth=1+r()*2;g.beginPath();g.moveTo(tx,hz+H*.11);g.quadraticCurveTo(x*.65+tx*.35,hz+H*.25,x,H);g.stroke()}
  for(let k=0;k<80;k++){const x=r()*W,y=hz+H*(.11+r()*.25);g.fillStyle=`rgba(172,148,105,${.025+r()*.08})`;g.beginPath();g.ellipse(x,y,2+r()*11,.4+r()*2,r()*3,0,7);g.fill()}
  line(hz+H*.155,16,'#0b0908',H*.085,'rgba(42,74,140,.75)','#2a4a8c');
  // Two guns and their crews break the regular infantry silhouette.
  for(const gx of [W*.12,W*.84]){const gy=hz+H*.18,s=H*.012;g.fillStyle='#15120f';g.beginPath();g.arc(gx-s,gy,s*.5,0,7);g.arc(gx+s,gy,s*.5,0,7);g.fill();g.fillRect(gx-s*1.4,gy-s*.7,s*2.8,s*.45);g.fillRect(gx-s*.23,gy-s*1.8,s*.46,s*1.3);g.fillStyle='rgba(203,157,80,.4)';g.fillRect(gx-s*.24,gy-s*1.8,s*.48,s*.15)}
  for(let k=0;k<9;k++){const x=W*(.08+r()*.84),y=hz+H*(.19+r()*.05);g.strokeStyle='rgba(158,130,91,.18)';g.lineWidth=1+r()*1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+6+r()*7,y-5-r()*5);g.stroke()}
  for(let k=0;k<10;k++)puff(W*(.02+r()*.96),hz+H*.1+r()*H*.03,30+r()*50,.08+r()*.08);
  const vg=g.createLinearGradient(0,hz+H*.16,0,H);vg.addColorStop(0,'rgba(10,8,6,0)');vg.addColorStop(.35,'rgba(10,8,6,.42)');vg.addColorStop(1,'rgba(10,8,6,.85)');g.fillStyle=vg;g.fillRect(0,hz+H*.16,W,H);
}
/*__HOME__*/
// The buttons. With a campaign under way the first one leads back to it; starting over is then one of the small ones.
function homeMenu(saved){const lands=saved?owned(0):0,small=(act,t)=>`<button class="btn" data-act="${act}">${t}</button>`;
  return `${saved?`<button class="btn brass" data-act="hcont">Continue: ${S.fac[0].name}<small>${dateStr()} · ${lands} ${lands===1?'land':'lands'} · ${DIFF[S.diff].n}</small></button>`:`<button class="btn brass" data-act="new">New campaign<small>Choose your crown and how hard your rivals fight</small></button>`}
   <button class="btn" data-act="practice">Practice battle<small>Choose your army and a walled city, a fort or open field</small></button>
   <div class="hsmall">${saved?small('new','New campaign'):''}${small('settings','Settings')}${small('help','How to play')}</div>`}
function showHome(){
  $('home').hidden=false;syncOverlayFocus();paintHome();if(typeof homeLife==='function')homeLife();SND.music(true,false);
  const saved=S&&!S.over&&S.started!==false;
  $('hver').textContent='Version '+GAME_VERSION;
  $('hmenu').innerHTML=homeMenu(saved);
  $('home').querySelector?.('button')?.focus?.();
}
function hideHome(){$('home').hidden=true;syncOverlayFocus();$('endbtn')?.focus?.();startBattleArt();SND.music(true,false)}

/* ============ modals ============ */
function topOverlay(){return !$('modal').hidden?$('modal'):!$('battle').hidden?(!$('bres').hidden?$('bres'):$('battle')):!$('home').hidden?$('home'):null}
function syncOverlayFocus(){const top=topOverlay();if(top&&UI.mapFx){const now=performance.now();UI.mapFx=UI.mapFx.filter(e=>e.t==null||now-e.t<e.duration);for(const e of UI.mapFx)e.t=null}for(const id of ['app','home','battle'])$(id).inert=!!top&&$(id)!==top&&!(id==='battle'&&top===$('bres'));for(const id of ['bctl','bquick','bzoom','bcv'])$(id).inert=top===$('bres')}
function openModal(html,look=''){
  UI.screen=null;  const wasOpen=!$('modal').hidden,active=document.activeElement,act=wasOpen?active?.dataset?.act:null,value=active?.dataset?.v;
  if(!wasOpen)UI.modalReturn=active;
  $('card').innerHTML=html;$('card').className='card '+look;$('modal').hidden=false;if(!wasOpen||look)$('card').scrollTop=0;syncOverlayFocus();
  const buttons=[...($('card').querySelectorAll?.('button,[tabindex="0"]')||[])]; // never a list or a text field: an iPhone opens those by itself
  (buttons.find(b=>act&&b.dataset.act===act&&b.dataset.v===value&&['op','k','w','i','id','d','x'].every(k=>b.dataset[k]===active.dataset[k]))||buttons[0]||$('card')).focus?.({preventScroll:!!look});
}
function closeModal(){$('modal').hidden=true;UI.screen=null;UI.court=null;syncOverlayFocus();scheduleMapFx();const back=UI.modalReturn;UI.modalReturn=null;if(back?.isConnected&&!back.closest?.('[inert]'))back.focus?.();else (topOverlay()?.querySelector?.('button')||$('endbtn'))?.focus?.()}
document.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;const top=topOverlay();if(!top)return;
  const nodes=[...(top.querySelectorAll?.('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,a[href],[tabindex="0"]')||[])].filter(n=>!n.closest('[hidden],[inert]')&&n.getClientRects().length);
  if(!nodes.length){e.preventDefault();return}const i=nodes.indexOf(document.activeElement);
  if(i<0||e.shiftKey&&i===0||!e.shiftKey&&i===nodes.length-1){e.preventDefault();nodes[e.shiftKey?nodes.length-1:0].focus()}
});
/* ============ the great pages: a crown falls, peace, victory, defeat ============ */
const oil=(f,cls='')=>{const src=PORTRAIT_IMAGES?.[S.order[f]],R_=NF(f).ruler;return`<div class="oil ${cls}" role="img" aria-label="Portrait of ${R_.n}">${src?`<img src="${src}" alt="" draggable="false">`:portrait(f,120,0,true)}</div>`};
const CROWN_PATH='M0 0L-3 -13L5 -6L11 -17L17 -6L25 -13L22 0Z';
function crownSvg(x,y,k,rot=0){return`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><path d="${CROWN_PATH}" fill="url(#pgold)" stroke="#5a3c10" stroke-width=".7"/><rect x="-1" y="-1" width="24" height="5" rx="1.6" fill="url(#pgold)" stroke="#5a3c10" stroke-width=".7"/>${[[-3,-13],[11,-17],[25,-13]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="1.9" fill="#f7e6ae" stroke="#5a3c10" stroke-width=".5"/>`).join('')}<circle cx="5" cy="1.6" r="1.3" fill="#b3261e"/><circle cx="11" cy="1.6" r="1.5" fill="#2b5cae"/><circle cx="17" cy="1.6" r="1.3" fill="#b3261e"/></g>`}
const PAGE_DEFS=N=>`<defs><linearGradient id="pgold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".45" stop-color="#d3a24a"/><stop offset="1" stop-color="#7e5518"/></linearGradient>
 <linearGradient id="pwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a262b"/><stop offset="1" stop-color="#0f0d10"/></linearGradient>
 <linearGradient id="pcol" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a171b"/><stop offset=".35" stop-color="#4d474c"/><stop offset=".6" stop-color="#38333a"/><stop offset="1" stop-color="#121013"/></linearGradient>
 <linearGradient id="pflag" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${N.col2}"/><stop offset=".22" stop-color="${N.col}"/><stop offset=".42" stop-color="${N.col2}"/><stop offset=".66" stop-color="${N.col}"/><stop offset=".86" stop-color="${N.col2}"/><stop offset="1" stop-color="${N.col}"/></linearGradient>
 <linearGradient id="pdrape" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${N.col}"/><stop offset="1" stop-color="${N.col2}"/></linearGradient>
 <linearGradient id="pshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></linearGradient>
 <radialGradient id="pglow"><stop offset="0" stop-color="#ffdf94" stop-opacity=".75"/><stop offset=".3" stop-color="#ffb950" stop-opacity=".28"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient>
 <radialGradient id="pmoon"><stop offset="0" stop-color="#9db4cc" stop-opacity=".5"/><stop offset="1" stop-color="#9db4cc" stop-opacity="0"/></radialGradient>
 <linearGradient id="pskin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d8c4"/><stop offset="1" stop-color="#a58d79"/></linearGradient></defs>`;
const hangFlag=(x,w,h,crepe)=>`<g transform="translate(${x} 0)"><rect x="-4" y="20" width="${w+8}" height="4" rx="2" fill="url(#pgold)"/><path d="M0 23H${w}V${h-16}L${w/2} ${h}L0 ${h-16}Z" fill="url(#pflag)"/><path d="M0 ${h-20}L${w/2} ${h-4}L${w} ${h-20}" fill="none" stroke="url(#pgold)" stroke-width="2.5"/>${crownSvg(w/2-9,h*.52,.82)}${crepe?`<path d="M-2 24L${w*.5} ${h*.42}L${w+2} 24L${w+2} 31L${w*.5} ${h*.42+10}L-2 31Z" fill="#0b0a0c" opacity=".9"/><path d="M${w*.5-5} ${h*.42}l-5 24l6 -4l4 6l3 -7l6 5l-4 -24z" fill="#0b0a0c" opacity=".9"/>`:''}</g>`;
const candle=(x,y,h,d)=>`<g><circle cx="${x}" cy="${y-h-9}" r="44" fill="url(#pglow)" class="flick" style="animation-delay:-${d}s"/><path d="M${x-9} ${y}h18l-5 -5h-8z" fill="url(#pgold)"/><rect x="${x-1.8}" y="${y-h*.62}" width="3.6" height="${h*.62-4}" fill="url(#pgold)"/><path d="M${x-7} ${y-h*.62}h14l-3 4h-8z" fill="url(#pgold)"/><rect x="${x-3}" y="${y-h}" width="6" height="${h*.38}" fill="#efe4c8"/><path d="M${x-3} ${y-h}v9q1.5 4 2 -1v-8z" fill="#fff8e2"/><path class="flame" style="animation-delay:-${d}s;transform-origin:${x}px ${y-h}px" d="M${x} ${y-h-15}q5 8 2.4 13q-2.4 3 -4.8 0q-2.6 -5 2.4 -13z" fill="#ffd468"/><path d="M${x} ${y-h-8}q2 4 1 6q-1 1.4 -2 0q-1 -2 1 -6z" fill="#fff7dc"/></g>`;
// The throne room with its whole court, rendered on the device: in mourning, or cheering. Without 3D the drawn halls below take its place.
function hallScene(f,mood,loser=null){let q=null;try{q=UI.headless?null:M3D.court(mood,NF(f))}catch(e){q=null}if(!q)return'';const N=NF(f),[x,y,w,h]=q.box,cheer=mood==='cheer';
  return`<div class="scene hall ${mood}"><img class="room" src="${q.src}" alt="${cheer?'The court cheers in the throne room':'The court mourns before the empty throne'}" draggable="false">${q.lights.slice(0,cheer?0:4).map(([a,b],i)=>`<i class="glow" style="left:${a}%;top:${b}%;animation-delay:-${i*.7}s"></i>`).join('')}<div style="position:absolute;left:${x}%;top:${y}%;width:${w}%;height:${h}%">${oil(f,'framed')}</div>${loser!=null?oil(loser,'small'):''}${cheer?`<div class="confetti" aria-hidden="true">${[...Array(26)].map((_,i)=>`<i style="left:${(i*37+9)%100}%;background:${[N.col,N.col2,'#f0cf6a','#fff4d6'][i%4]};animation-delay:-${(i*1.37%7).toFixed(1)}s;animation-duration:${5+i%4}s"></i>`).join('')}</div>`:''}</div>`}
function stateScene(f){
  const hall=hallScene(f,'grief');if(hall)return hall;
  const N=NF(f);
  return`<div class="scene"><svg viewBox="0 0 400 310" aria-hidden="true">${PAGE_DEFS(N)}<rect width="400" height="310" fill="url(#pwall)"/>
  ${[...Array(8)].map((_,y)=>[...Array(8)].map((_,x)=>`<rect x="${x*56-(y%2)*28}" y="${y*30}" width="55" height="29" fill="#fff" opacity="${(x*7+y*5)%4*.006+.006}"/>`).join('')).join('')}
  <circle cx="200" cy="80" r="170" fill="url(#pmoon)"/>
  ${[18,344].map(x=>`<rect x="${x}" y="0" width="38" height="262" fill="url(#pcol)"/><rect x="${x-5}" y="252" width="48" height="14" rx="2" fill="url(#pcol)"/>`).join('')}
  ${hangFlag(70,46,176,true)}${hangFlag(284,46,176,true)}
  <path d="M0 262H400V310H0Z" fill="#19161a"/><path d="M0 262H400" stroke="#4a4348" stroke-width="1"/><ellipse cx="200" cy="294" rx="176" ry="13" fill="#000" opacity=".55"/>
  ${candle(96,284,112,.3)}${candle(304,284,112,1.1)}${candle(50,290,84,.7)}${candle(350,290,84,1.6)}
  <path d="M150 262h100l8 30H142z" fill="#5c1f2b"/><path d="M146 262h108v6H146z" fill="url(#pgold)"/>${crownSvg(176,256,2)}</svg>${oil(f,'dead')}</div>`;
}
// A hall with the winner's colours. In victory the sky behind it is full of fire.
function throneScene(f,win,loser=null){
  const hall=hallScene(f,'cheer',loser);if(hall)return hall;
  const N=NF(f),rays=[...Array(18)].map((_,i)=>{const a=i*20*Math.PI/180,b=a+.13;return`<path d="M200 130L${200+330*Math.cos(a)} ${130+330*Math.sin(a)}L${200+330*Math.cos(b)} ${130+330*Math.sin(b)}Z"/>`}).join('');
  const man=(x,y,k,hat)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-5 30L-6 8q6 -5 12 0L5 30z"/><circle cy="1" r="4"/><path d="M-8 -1Q0 -9 8 -1Q0 -5 -8 -1z"/><rect x="6" y="-22" width="1.800" height="42"/><path d="M6.300 -22l.6 -11l.6 11z" fill="#dfe5ea"/>${hat?'<path d="M-6 9L-12 -12L-9.500 -13L-3 8z"/><path d="M-17 -16Q-9 -24 -2 -16Q-10 -19 -17 -16z"/>':''}</g>`;
  return`<div class="scene ${win?'won':'lost'}"><svg viewBox="0 0 400 310" aria-hidden="true">${PAGE_DEFS(N)}<defs><radialGradient id="psky" cx=".5" cy=".42" r=".8">${win?'<stop offset="0" stop-color="#ffdf95"/><stop offset=".35" stop-color="#c9793a"/><stop offset=".75" stop-color="#5b2b2a"/><stop offset="1" stop-color="#1d1420"/>':'<stop offset="0" stop-color="#6d6a70"/><stop offset=".5" stop-color="#37353c"/><stop offset="1" stop-color="#131217"/>'}</radialGradient></defs><rect width="400" height="310" fill="url(#psky)"/>
  ${win?`<g fill="#fff0c0" opacity=".13" class="rays">${rays}</g>${[[70,60,0],[330,50,.9],[120,26,1.700],[285,96,2.300]].map(([x,y,d],i)=>`<g transform="translate(${x} ${y})"><g class="burst" style="animation-delay:${d}s">${[...Array(14)].map((_,k)=>{const a=k*Math.PI/7;return`<path d="M${7*Math.cos(a)} ${7*Math.sin(a)}L${27*Math.cos(a)} ${27*Math.sin(a)}" stroke="${i%2?N.col:'#ffe7a0'}" stroke-width="2" stroke-linecap="round"/><circle cx="${31*Math.cos(a)}" cy="${31*Math.sin(a)}" r="1.700" fill="#fff6d8"/>`}).join('')}</g></g>`).join('')}`:[...Array(9)].map((_,i)=>`<ellipse cx="${i*52-10}" cy="${210+i%3*14}" rx="62" ry="26" fill="#8d8a90" opacity=".1"/>`).join('')}
  ${hangFlag(34,58,214,false)}${hangFlag(308,58,214,false)}
  <path d="M0 268q100 -22 200 -18t200 14V310H0Z" fill="${win?'#2a1712':'#17151a'}"/>
  <g fill="${win?'#1c0f0d':'#0e0d10'}">${[...Array(15)].map((_,i)=>man(14+i*27,262+(i*7)%5-Math.sin(i/14*Math.PI)*8,1.060,win&&i%3===1)).join('')}</g>
  ${win?`<g fill="none" stroke="url(#pgold)" stroke-width="2.400">${[-1,1].map(d=>`<path d="M200 226Q${200+d*82} 214 ${200+d*84} 118"/>`).join('')}</g>${[-1,1].map(d=>[...Array(9)].map((_,i)=>{const u=i/8,x=200+d*(84*Math.sin(u*1.500+.07)),y=226-108*u*u-4*u;return`<path transform="translate(${x} ${y}) rotate(${d*(70-u*62)})" d="M0 0Q-7 -9 0 -19Q7 -9 0 0Z" fill="url(#pgold)" stroke="#6d4a15" stroke-width=".6"/><path transform="translate(${x} ${y}) rotate(${d*(125-u*40)})" d="M0 0Q-5 -7 0 -14Q5 -7 0 0Z" fill="#a97a2c" stroke="#6d4a15" stroke-width=".6"/>`}).join('')).join('')}`:''}
  ${crownSvg(178,36,2)}</svg>${oil(f,win?'hero':'hero cold')}${loser!=null?oil(loser,'small'):''}</div>`;
}
const fateList=()=>`<div class="fates">${S.fac.slice(1).map(F=>`<div class="fate ${F.alive?'':'gone'}">${oil(F.id,'mini')}<span><b>${esc(F.name)}</b><small>${esc(fateOf(F.id))}</small></span></div>`).join('')}</div>`;
function fallenHtml(m){
  const N=NF(m.f),r=N.ruler,w=rulerWord(m.f),mine=m.by===0,by=real(m.by)&&m.by!==m.f?m.by:null,k=S.fac[m.f].strat,seat=m.seat>=0?placeName(m.seat):'the capital',left=S.fac.filter(F=>F.alive&&F.id);
  const last={militarist:'“Tell the guard to stand up straight. We have visitors.”',economist:'“Put it on the bill.”',turtle:'“I knew we needed one more wall.”',diplomat:'“I had such a good letter ready.”'}[k]||'“Look after the horses.”';
  return`${stateScene(m.f)}<div class="pagebody"><div class="lbl">${SEASONS[(m.t-1)%4]} ${1740+Math.floor((m.t-1)/4)} · The crown of ${esc(N.name)} has fallen</div><h2>The ${w} is dead</h2><p class="sub">${esc(r.n)}, ${esc(r.t)}</p>
  <blockquote>${last}<small>Last words</small></blockquote>
  <p>${by==null?`${seat} is lost and the realm of ${esc(N.name)} is no more.`:mine?`Your soldiers hold ${esc(seat)}. The crown of ${esc(N.name)} is no more${m.lands?`, and its last ${m.lands===1?'land now obeys':m.lands+' lands now obey'} you`:''}.`:`${esc(fname(by))} holds ${esc(seat)}. The crown of ${esc(N.name)} is no more${m.lands?`, and its last ${m.lands===1?'land goes':m.lands+' lands go'} to ${esc(fname(by))}`:''}.`}${m.loot?` The treasury held ${m.loot} gold.`:''}${m.freed?.length?` ${esc(m.freed.map(fname).join(' and '))} ${m.freed.length>1?'are':'is'} free again.`:''}</p>
  ${left.length?`<div class="lbl">${left.length===1?'One rival crown remains':`${left.length} rival crowns remain`}</div><div class="fates">${left.map(F=>`<div class="fate">${oil(F.id,'mini')}<span><b>${esc(F.name)}</b><small>${esc(fateOf(F.id))}</small></span></div>`).join('')}</div>`:''}</div>
  <div class="pagefoot"><button class="btn brass" data-act="mourned">${mine?'The '+w+' is dead. March on':'The '+w+' is dead'}</button></div>`;
}
function choiceHtml(){
  return`${throneScene(0,true)}<div class="pagebody"><div class="lbl">${dateStr()} · Peace in Europe</div><h2>No enemy is left</h2><p>Every crown that still stands is bound to you. You can lay down the sword now and win, or play on. Alliances can still break.</p>${fateList()}</div>
  <div class="pagefoot"><button class="btn brass" data-act="endpeace">End the war and win<small>History will judge you well</small></button><button class="btn" data-act="playon">Play on</button></div>`;
}
function overHtml(){
  const o=S.over,V=verdict(),t=S.tally,own=!o.win&&!S.fac[0].alive,by=o.by,n=S.turn,stats=[['Years on the throne',Math.max(1,Math.ceil(n/4))],['Lands',owned(0)],...(t&&t.since===1?[['Battles won',t.won],['Battles lost',t.lost]]:[]),['Crowns you ended',S.fac.filter(F=>F.id&&F.fell?.by===0).length],['Allies and family',livingRivals().filter(F=>['ally','marriage'].includes(bondOf(F.id))).length],['Protectorates',vassalsOf(0).length],['Broken treaties',S.pBetray||0]];
  return`${o.win?throneScene(0,true):own?stateScene(0):throneScene(real(by)?by:S.fac.find(F=>F.alive&&F.id)?.id??0,false,0)}<div class="pagebody"><div class="lbl">${SEASONS[((o.t||n)-1)%4]} ${1740+Math.floor(((o.t||n)-1)/4)} · ${o.win?o.kind==='concord'?'Victory in peace':'Victory':'Defeat'}</div><h2>${o.win?o.kind==='concord'?'Europe is at peace':'Europe is yours':own?`The ${rulerWord(0)} is dead`:`${esc(real(by)?fname(by):'A rival')} rules Europe`}</h2><p>${o.why}</p>
  <div class="verdictbox ${V.good?'good':''}"><small>The judgement of history</small><b>${esc(V.title)}</b><p>${esc(V.text)}</p></div>
  <div class="stats">${stats.map(([k,v])=>`<div><b>${v}</b><small>${k}</small></div>`).join('')}</div>
  <div class="lbl">The other crowns</div>${fateList()}
  <details><summary>What your rivals will remember</summary><ul>${councilNotes().map(t=>`<li>${t}</li>`).join('')}</ul></details></div>
  <div class="pagefoot">${canRuleOn()?'<button class="btn" data-act="ruleon">Rule on</button>':''}<button class="btn brass" data-act="new">New campaign</button><button class="btn" data-act="close">See the map</button></div>`;
}
// The great moments come one at a time, before any news. Returns false when there is none.
function showMoments(){
  if(UI.headless)return false;
  if(S.mourning?.length){openModal(fallenHtml(S.mourning[0]),'page dark');SND.toll();return true}
  if(S.over){showReport();return true}
  if(S.choice&&concord()){openModal(choiceHtml(),'page');return true}
  return false;
}
function showReport(){
  if(UI.headless)return;
  S.inbox=S.inbox.filter(validEnvoy);
  if(S.over){openModal(overHtml(),S.over.win?'page':'page dark');if(UI.heard!==S.over){UI.heard=S.over;S.over.win?SND.fanfare():SND.toll()}return}
  if(!S.inbox.length){closeModal();return}
  openModal(`<h2>Letters</h2>${S.inbox.map((m,i)=>msgHtml(m,i)).join('')}<button class="btn" data-act="close">Later</button>`);
}
// The season's news passes over the map by itself. A tap shows all of it, or closes it.
let newsT=0;
function showNews(all=false){
  if(UI.headless)return;const n=$('news'),me=S.fac[0].name,L=[...S.report].sort((a,b)=>b.includes(me)-a.includes(me));
  clearTimeout(newsT);UI.newsAll=all;if(!L.length){n.hidden=true;return}
  n.innerHTML=`${L.slice(0,all?12:2).map(m=>`<span>${m}</span>`).join('')}${!all&&L.length>2?`<small>${L.length-2} more ›</small>`:''}`;n.hidden=false;newsT=setTimeout(()=>n.hidden=true,all?45000:clamp(6000+L.slice(0,2).join('').replace(/<[^>]*>/g,'').length*70,12000,26000));render();
}
function helpHtml(){return`<h2>How to play</h2><ul>
<li><b>Goal.</b> Reach the goal you chose before a rival does. Each <b>End season</b> is one turn.</li>
<li><b>March.</b> Tap an army, then a bright land. Red means battle. Stay a season to claim empty land.</li>
<li><b>Build.</b> Three buildings fit in every land; each extra one costs more. Tap your land to add a fort on the map. A village you keep grows into a town. Farms make people grow faster, houses give them room, sawmills make building cheaper, mines make troops cheaper, markets earn the most gold.</li>
<li><b>Troops.</b> Barracks train infantry and dragoons. A foundry makes guns and howitzers.</li>
<li><b>Battle.</b> Tap a unit, then an enemy or a place. Hit from the side or behind. Guns open walls. </li>
<li><b>Health.</b> The bar under an army shows how fresh it is. Battles wear it down, and a worn army fights worse. Let it stand still to heal, fastest in your towns and forts.</li>
<li><b>Experience.</b> Every battle teaches an army, a victory most. At 50 its infantry become grenadiers: they fight better and hold longer. Its militia become rangers: they shoot better, keep calm, and wait longer in ambush. Recruits lower it a little.</li>
<li><b>Night.</b> You may attack a fort or a walled city at night. They shoot worse from afar, but your guns hit the walls less. Morning comes during the battle.</li>
<li><b>Woods.</b> In a forest battle, militia and native warriors can lie in ambush. Militia can also fire and fall back, to draw the enemy in front of your line. Warriors are for hire at times, under Realm.</li>
<li><b>Winter.</b> Snow covers the land, farms give half, and armies heal at half speed.</li>
<li><b>Talks.</b> Trade, make treaties, or declare war before you march in. Broken treaties are remembered.</li>
<li><b>Treaties end.</b> Peace lasts ${TIE.peace} seasons, an alliance ${TIE.alliance}, a royal marriage ${TIE.marriage}. Two seasons before the end you get a letter and can renew. A crown without war for ${RESTLESS_AFTER} seasons may attack a neighbour with less than half its power.</li>
<li><b>Popularity.</b> Low taxes, churches, victories and good peace raise it. Defeats, long wars, broken promises and calling up militia lower it. Tap the number to see why.</li>
<li><b>Uprisings.</b> Tap a land across your border whose crown is no friend and has less than half your power. Gold makes its people rise. If they hold ${RISE_HOLD} seasons, your popularity decides: from ${RISE_HIGH} the land joins you, from ${RISE_LOW} it is a free city under your protection, below that it is simply free. Rivals can do the same to you when you are weak.</li>
<li><b>City states.</b> Befriend them for trade, troops and news, or storm their walls.</li>
<li><b>Ending in peace.</b> When only allies, royal marriages and protectorates are left, you can end the war and win, or play on. After any victory you can rule on.</li>
<li><b>Letters.</b> Crowns write to you. Your answer changes what they think, and sometimes what they do. Letters never block the season.</li>
<li><b>Protectorates.</b> A beaten crown can surrender, pay a quarter of its income, and revolt later. So can you.</li></ul>
<button class="btn brass" data-act="close">To the field</button>`}
function settingsHtml(){return`<h2>Settings</h2>
<div class="lbl">Battles</div><div class="row">${[['all','Watch every battle'],['mine','Only my attacks'],['off','Resolve instantly']].map(([k,n])=>`<button class="btn sm ${PREFS.watch===k?'brass':''}" data-act="watch" data-v="${k}">${n}</button>`).join('')}</div>
<div class="lbl">Battle speed</div><div class="row">${[.5,1,2,4].map(k=>`<button class="btn sm ${PREFS.speed===k?'brass':''}" data-act="bspeedpref" data-v="${k}">×${k}${k===1?' · measured pace':''}</button>`).join('')}</div>
<div class="lbl">Sound</div><div class="row"><button class="btn sm ${PREFS.sound?'brass':''}" data-act="sound" data-v="1">On</button><button class="btn sm ${PREFS.sound?'':'brass'}" data-act="sound" data-v="0">Off</button><button class="btn sm" data-act="sounddemo" ${PREFS.sound?'':'disabled'}>Hear effects</button></div>
<label class="sound-level" for="musicvol"><span>Music</span><input id="musicvol" type="range" min="0" max="100" step="5" value="${PREFS.musicVol}" data-volume="musicVol"><output id="musicvolout">${PREFS.musicVol}%</output></label>
<label class="sound-level" for="effectsvol"><span>Battle sounds</span><input id="effectsvol" type="range" min="0" max="100" step="5" value="${PREFS.effectsVol}" data-volume="effectsVol"><output id="effectsvolout">${PREFS.effectsVol}%</output></label>
<details class="sound-credits"><summary class="lbl">Sound credits</summary><p>Instruments: Versilian Studios (VSCO 2 CE, VCSL). Guns, wood and fire: public domain recordings by Thimras, PagDev, Kenney, Ben Burnes and others. Includes “Oculus Audio Pack 01” by Oculus VR, LLC (<a href="https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/" target="_blank" rel="noopener">source</a>), licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, changed for the game.</p></details>
<div class="lbl">Tips while playing</div><button class="btn sm" data-act="togglehelp">${PREFS.contextHelp===true?'Turn tips off':'Turn tips on'}</button>
<div class="lbl">Rival memory</div><div class="row"><button class="btn sm red" data-act="resetmem">${UI.confirm==='mem'?'Tap again to erase everything rivals have learned':'Erase rival memory'}</button></div>
<div class="lbl">Start fresh</div><div class="row"><button class="btn sm red" data-act="fresh">Erase everything and start fresh…</button></div>
<button class="btn brass" data-act="close">Done</button>`}
// Everything the game keeps on this device, gone: only after a clear question, and never by itself.
function freshHtml(){return `<h2>Start fresh?</h2><p>This erases your campaign, your settings, your practice armies and all that your rivals have learned about you on this device.</p><p><b>It cannot be undone.</b></p><button class="btn brass" data-act="settings">No, keep everything</button><button class="btn red" data-act="freshyes">Yes, erase everything</button>`}
function startFresh(){for(const k of Object.keys(localStorage))if(k.startsWith('musket-crown'))localStorage.removeItem(k);WIPED=true;location.hash='';location.reload()}
function chooser(){
  const pk=UI.pick,live=S&&!S.over&&S.started!==false;
  openModal(`<h2>New campaign</h2>${live?'<p>Starting over abandons the current campaign; rivals still learn from it.</p>':''}
  <div class="lbl">Your crown</div><div class="nations">${NATIONS.map((N,i)=>`<button class="opt" data-act="pnat" data-v="${i}" aria-pressed="${pk.nat===i}"><span class="sw" style="background:${N.col};border-color:${N.col2};width:16px;height:16px"></span><span style="display:flex;flex-direction:column"><b>${N.name}</b><span>${PERKS[N.name].d}</span></span></button>`).join('')}</div>
  <div class="lbl">Difficulty</div>${Object.entries(DIFF).map(([k,D])=>`<button class="opt" data-act="pdiff" data-v="${k}" aria-pressed="${pk.diff===k}"><b>${D.n}</b><span>${D.d}</span></button>`).join('')}
  <div class="lbl">Map size</div><div class="nations three">${Object.entries(WORLDS).map(([k,W])=>`<button class="opt" data-act="psize" data-v="${k}" aria-pressed="${(pk.size||'medium')===k}"><b>${W.n}</b><span>${W.crowns} crowns</span></button>`).join('')}</div>
  <div class="lbl">How to win</div>${Object.entries(GOALS).map(([k,D])=>`<button class="opt" data-act="pgoal" data-v="${k}" aria-pressed="${(pk.goal||'land')===k}"><b>${D.n}</b><span>${D.d}</span></button>`).join('')}
  <div class="lbl">Opening doctrine</div>${Object.entries(OPENINGS).map(([k,D])=>`<button class="opt" data-act="popening" data-v="${k}" aria-pressed="${(pk.opening||'balanced')===k}"><b>${D.n}</b><span>${D.d.replace(D.gold+' gold',(D.gold+DIFF[pk.diff].pBonus)+' gold')}</span></button>`).join('')}
  <button class="btn" data-act="close">Cancel</button><button class="btn brass" data-act="start" style="position:sticky;bottom:0;z-index:2;box-shadow:0 10px 0 8px var(--walnut),0 22px 0 8px var(--walnut)">March as ${NATIONS[pk.nat].name}</button>`);
}
let toastT=0;
// Time to read it, and a little to look up first.
const toastTime=m=>clamp(2600+String(m).length*65,4500,14000);
function toast(m){if(UI.headless)return;const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,toastTime(m))}
const PRACTICE_DEFAULT={you:{mil:2,inf:10,cav:3,hus:1,art:2,how:1,war:0},foe:{mil:2,inf:8,cav:2,hus:0,art:2,how:0,war:0},role:'attack',night:'',nat:-1,foeNat:-1,terrain:'plains',river:false,fort:'',city:'',genYou:2,genFoe:1,snow:'',tired:'',gren:''};
const ARMIES={woods:['Forest fighters',{mil:4,inf:5,cav:1,hus:0,art:0,how:0,war:4}],small:['Small force',{mil:1,inf:4,cav:1,hus:0,art:1,how:0}],field:['Field army',{mil:2,inf:10,cav:3,hus:1,art:2,how:1}],foot:['Infantry',{mil:3,inf:14,cav:0,hus:1,art:1,how:0}],horse:['Cavalry',{mil:0,inf:4,cav:7,hus:4,art:1,how:0}],guns:['Artillery',{mil:1,inf:7,cav:1,hus:0,art:5,how:3}],grand:['Grand army',{mil:4,inf:16,cav:5,hus:3,art:4,how:3}]};
// Great walled cities of each crown, in the order of NATIONS.
const CITIES=[['Berlin','Breslau','Magdeburg'],['London','York','Edinburgh'],['Paris','Lille','Strasbourg'],['Vienna','Prague','Olmütz'],['St Petersburg','Moscow','Riga'],['Stockholm','Gothenburg','Stralsund'],['Madrid','Barcelona','Seville'],['Warsaw','Kraków','Vilnius']];
function practiceCfg(){const c=Object.assign({},PRACTICE_DEFAULT,PREFS.practice||{});c.you=Object.assign({},PRACTICE_DEFAULT.you,c.you);c.foe=Object.assign({},PRACTICE_DEFAULT.foe,c.foe);return c}
function practiceSetup(){
  const c=practiceCfg(),me=c.nat>=0?c.nat:S.order[0],open=!$('modal').hidden&&UI.practiceOpen,keep=['modal','card'].map(k=>open?$(k).scrollTop||0:0);
  const row=(side,k)=>`<div class="row" style="justify-content:space-between"><span>${UNIT[k].n}</span><span class="row"><button class="btn sm" data-act="pq" data-s="${side}" data-k="${k}" data-d="-1" aria-label="Fewer ${UNIT[k].n}">−</button><b style="min-width:26px;text-align:center;font-variant-numeric:tabular-nums">${c[side][k]}</b><button class="btn sm" data-act="pq" data-s="${side}" data-k="${k}" data-d="1" aria-label="More ${UNIT[k].n}">+</button></span></div>`;
  const pick=(key,val,label)=>`<button class="btn sm ${c[key]===val?'brass':''}" data-act="pset" data-k="${key}" data-v="${val}">${label}</button>`;
  const lvl=(key)=>`<span class="row">${[0,1,2,3,4,5].map(n=>`<button class="btn sm ${c[key]===n?'brass':''}" data-act="pset" data-k="${key}" data-v="${n}" data-n="1">${n?n:'none'}</button>`).join('')}</span>`;
  const crown=(key,i,on)=>`<button class="btn sm ${on?'brass':''}" data-act="pset" data-k="${key}" data-v="${i}" data-n="1" aria-pressed="${on}"><span class="sw" style="background:${NATIONS[i].col};border-color:${NATIONS[i].col2};margin-right:6px"></span>${NATIONS[i].name}</button>`;
  const ready=side=>`<div class="row">${Object.entries(ARMIES).map(([k,[n,u]])=>`<button class="btn sm ${UT.every(t=>c[side][t]===(u[t]||0))?'brass':''}" data-act="parmy" data-s="${side}" data-v="${k}">${n}</button>`).join('')}</div>`;
  const inCity=c.fort==='city',cities=`<label class="row" style="justify-content:space-between;flex-wrap:nowrap"><b style="white-space:nowrap">Walled city</b><select data-pcity aria-label="Choose a walled city" style="font:inherit;padding:10px;min-height:44px;flex:1;min-width:0;max-width:300px;background:#2f261b;color:#f0e6cf;border:1px solid var(--brass,#cfa95b);border-radius:5px">${inCity?'':'<option value="-" selected>Choose a city…</option>'}<option value="" ${inCity&&!c.city?'selected':''}>Any city of the defender</option>${NATIONS.map((N,i)=>`<optgroup label="${N.name}">${CITIES[i].map(n=>`<option ${inCity&&c.city===n?'selected':''}>${n}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  openModal(`<h2>Practice battle</h2><p>Set up any battle to try out tactics. It leaves your campaign untouched.</p>
  <div class="lbl">Where you fight</div>${cities}<div class="row">${pick('fort','','Open field')}${pick('fort','trench','Trenches')}${pick('fort','city','Walled city')}${pick('fort','capital','City walls only')}${pick('fort','palisade','Wooden fort')}${pick('fort','fort','Stone star fort')}</div>
  <div class="row">${pick('role','attack',c.fort?'You attack it':'You attack')}${pick('role','defend',c.fort?'You defend it':'You defend')}</div>${c.fort?`<p class="note">Walls favour the defender. To take them, bring plenty of guns and howitzers (Artillery) or a much larger army (Grand army).</p>`:''}
  <div class="lbl">Your army</div><div class="row">${NATIONS.map((N,i)=>crown('nat',i,i===me)).join('')}</div>${ready('you')}
  ${UT.map(k=>row('you',k)).join('')}<div class="row"><span class="lbl">General level</span>${lvl('genYou')}</div>
  <div class="lbl">Enemy army</div><div class="row">${pick('foeNat',-1,'Random')}${NATIONS.map((N,i)=>i===me?'':crown('foeNat',i,c.foeNat===i)).join('')}</div>${ready('foe')}
  ${UT.map(k=>row('foe',k)).join('')}<div class="row"><span class="lbl">General level</span>${lvl('genFoe')}</div>
  <div class="lbl">Ground</div><div class="row">${pick('terrain','plains','Plains')}${pick('terrain','forest','Forest')}${pick('terrain','hills','Hills')}${c.fort?'':`<button class="btn sm ${c.river?'brass':''}" data-act="ptoggle">River</button>`}</div>
  ${c.fort&&c.fort!=='trench'?`<div class="lbl">The attack begins</div><div class="row">${pick('night','','By day')}${pick('night','1','At night')}</div>`:''}<div class="lbl">Season</div><div class="row">${pick('snow','','Summer')}${pick('snow','1','Winter')}</div>
  <div class="lbl">Your soldiers are</div><div class="row">${pick('tired','','Fresh')}${pick('tired','1','Tired')}</div>
  <div class="lbl">Your foot are</div><div class="row">${pick('gren','','Line infantry, militia')}${pick('gren','1','Grenadiers, rangers')}</div>
  <button class="btn" data-act="ptrain">Guided skirmish</button><button class="btn" data-act="close">Cancel</button><button class="btn brass" data-act="pgo" style="position:sticky;bottom:0;z-index:2;box-shadow:0 10px 0 8px var(--walnut),0 22px 0 8px var(--walnut)">To battle</button>`);
  UI.practiceOpen=true;['modal','card'].forEach((k,i)=>$(k).scrollTop=keep[i]);
}
// The slider: the sum moves with the finger, and everything that depends on it follows at once.
function showGold(id,v){
  if(id==='giveGold'||id==='askGold'){if(!UI.deal)return;UI.deal.d[id]=v;const foot=document.querySelector('.dealfoot');if(foot)foot.innerHTML=dealFoot()}else SUMS[id]=v;
  for(const n of document.querySelectorAll(`[data-gold="${id}"]`)){n.querySelector('output').textContent=v;const r=n.querySelector('input');if(+r.value!==v)r.value=v}
  for(const n of document.querySelectorAll(`[data-sum="${id}"]`))n.textContent=v;
  for(const n of document.querySelectorAll(`[data-gain="${id}"]`))n.textContent=id.startsWith('cgift')?bySum(cityGiftGain(0,S.cities[+id.slice(5)]),v):bySum(giftGain(0,+id.slice(4)),v);
  if(id.startsWith('threat')){const f=+id.slice(6),y=yields(f,{k:'gold',n:v});for(const n of document.querySelectorAll(`[data-odds="${f}"]`)){n.textContent=oddsWord(y);n.className=y>12?'pos':y<-12?'neg':''}}}
function moveGold(id,step){const r=document.querySelector(`[data-goldid="${id}"]`);if(r)showGold(id,stepGold(+r.value,step,+r.min,+r.max))}
document.addEventListener('input',e=>{const id=e.target.dataset?.goldid;if(id)showGold(id,snapGold(+e.target.value,+e.target.min,+e.target.max))});
document.addEventListener('change',e=>{const lk=e.target.dataset?.dealland;if(lk&&UI.deal){UI.deal.d[lk]=e.target.value===''?null:+e.target.value;openModal(dealHtml());return}
  if(!e.target.matches?.('[data-pcity]'))return;const c=practiceCfg();if(e.target.value==='-')return;c.city=e.target.value;c.fort='city';PREFS.practice=c;store(PKEY,PREFS);practiceSetup();if(globalThis.matchMedia?.('(pointer:fine)')?.matches)document.querySelector('[data-pcity]')?.focus?.()});
function practice(cfg){
  closeModal();UI.practiceOpen=false;const fromHome=!$('home').hidden;hideHome();
  const h=location.hash,z=zeroU(),landP=S.prov.map((t,i)=>i).filter(i=>T(i).t!=='water');
  const c=cfg||(()=>{const r=practiceCfg(),kinds=['','','fort','palisade','city'];
    r.fort=h==='#review-fort'?'fort':h==='#review-forest'||h==='#review-river'||h==='#review-hills'?'':cfg?r.fort:kinds[(Math.random()*kinds.length)|0];
    r.terrain=h==='#review-forest'?'forest':h==='#review-hills'?'hills':['plains','forest','hills'][(Math.random()*3)|0];r.river=h==='#review-river'||(!r.fort&&h!=='#review-forest'&&h!=='#review-hills'&&Math.random()<.35);return r})();
  const me=c.nat>=0?c.nat:S.order[0],others=NATIONS.map((N,i)=>i).filter(i=>i!==me),defends=c.role==='defend',owner=c.fort==='city'?CITIES.findIndex(l=>l.includes(c.city)):-1;
  const foeNat=c.foeNat>=0&&c.foeNat!==me?c.foeNat:!defends&&owner>=0&&owner!==me?owner:others[(Math.random()*others.length)|0],df=1;
  PRACTICE_NATS={0:me,1:foeNat};
  const names=CITIES[defends?me:foeNat],place=c.fort==='city'?(owner>=0?c.city:names[(Math.random()*names.length)|0]):'',city=place?CITIES.flat().indexOf(place)+3:0;
  const p=landP.find(i=>T(i).t===c.terrain)??landP[(Math.random()*landP.length)|0],trench=c.fort==='trench',fk=c.fort==='city'?'capital':trench?'':c.fort;
  const gar=fk?{...z,mil:fk==='capital'?(cnt(c.role==='defend'?c.you:c.foe)?1:3):0,art:fk==='fort'?2:1}:null;
  const defend=c.role==='defend',gens=[c.genYou?{name:NF(0).gens[0],lvl:c.genYou}:null,c.genFoe?{name:NF(df).gens[0],lvl:c.genFoe}:null];
  const own=c.tired?45:100;liveBattle({night:!!c.night&&!!fk,light:!fk&&(c.river||c.light)?'mist':'',trench,winter:!!c.snow,health:defend?[100,own]:[own,100],gren:defend?[false,!!c.gren]:[!!c.gren,false],guided:!!c.guided,att:{...z,...(defend?c.foe:c.you)},def:{...z,...(defend?c.you:c.foe)},gar,terrain:c.terrain,fortKind:fk,city,place,river:!!c.river&&!fk,af:defend?df:0,df:defend?0:df,p,
    gen:defend?gens.reverse():gens}).then(()=>{PRACTICE_NATS=null;toast('Practice over. The campaign is as you left it.');if(fromHome)showHome()});
}

document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b||!S)return;const d=b.dataset,act=d.act;
  if(UI.preBattle){if(act==='prebattle'){const pending=UI.preBattle,choice=d.choice;
    if(!['fight','night','cancel','retreat'].includes(choice))return;
    if(choice==='night'&&(pending.a.f!==0||!nightSiege(0,pending.p)))return;
    if(choice==='cancel'&&pending.a.f!==0)return;
    if(choice==='retreat'&&(pending.a.f===0||!safeRetreats(armyAt(pending.p),pending.a.p).length))return;
    UI.preBattle=null;closeModal();pending.resolve(choice)}return}
  if(UI.busy&&!BV)return;
  if(BV&&!BV.closed){
    const v=BV;if(v.resolving)return;
    if((lostPick(v)||performance.now()-(v.lostAt??-1e9)<700)&&['bo','ball','bmove','bline','bwild','bpersonnel','bwall'].includes(act)){renderBattleUI(v);return}
    if(act==='bexpand'){setBattleExpanded(v,!v.expanded);return}
    if(act==='borders'){v.ordersOpen=!v.ordersOpen;$('battle').classList.toggle('orders-open',v.ordersOpen);renderBattleUI(v);return}
    if(act==='bz'){if(d.v==='auto'){v.manual=null;v.fortCam=false;$('bzauto').classList.add('brass');$('bzfort').classList.remove('brass')}else if(d.v==='fort')camFort(v);return}
    if(act==='bo'){const d={...b.dataset};
      v.wallAimMode=false;
      if(d.v==='advance'||d.v==='attack')v.trainedOrder=true;if(d.v==='flank')v.trainedFlank=true;
      const selected=d.g.startsWith('sel-'),group=selected?d.g.slice(4):d.g;
      const units=(selected?selOf(v):v.B.regs.filter(r=>r.side===v.ps&&r.n)).filter(r=>grp(r.type)===group&&!busyWild(v,r));
      if(d.v==='counter'&&!liveGuns(v.B,v.ps).length){orderBanner(v,'The enemy has no guns left');return}
      if(group==='guns')v.B.gunsAuto=false;
      // Square is a way to hold: those who can form one do, the militia stand in line beside them. A second tap goes back to the line.
      const sq=d.v==='square'&&!(units.length&&units.every(r=>r.square||!canSquare(v.B,r)));if(d.v==='square')d.v='ready';
      if(!sq)for(const r of units)leaveSquare(r);
      if(!selected)v.B.orders[v.ps][group]=d.v;
      v.moveMode=false;
      if(d.v==='ready')spreadLine(v.B,sq?units.filter(r=>!canSquare(v.B,r)):units);
      for(const r of units){if(sq&&r.square)continue;if(d.v==='ready'&&r.wallPost!=null){r.ord=selected?'garrison':null;r.autoPost=!selected;r.forced=r.focusMan=null;r.target=null;r.retarget=0;continue}leaveWallPost(r);r.wallTarget=r.houseTarget=r.gap=null;r.manualFace=false;r.ord=selected?d.v:null;r.goal=null;r.forced=null;r.focusMan=null;r.flanked=false;r.flankPoint=null;if(d.v!=='dig'){r.dug=false;r.digT=0}if(d.v==='ready'){orderFormation(r,'line');r.target=null;r.retarget=0}else if(isFoot(r.type)&&r.formOrder)orderFormation(r,'auto');if(d.v==='charge'&&isFoot(r.type)&&!r.formOrder)changeFormation(r,'line')}
      for(const r of units){heed(v.B,r);if(sq)formSquare(v.B,r)}obeyed(v,units,d.v);
      const shut=v.ps===0&&!!v.B.seg&&!v.B.breaches.length&&(group==='foot'?['charge','flank']:group==='horse'?['charge','flank','shoot']:[]).includes(d.v)&&v.B.regs.filter(e=>e.side===1&&e.n&&!e.broken).every(e=>inside(v.B,e.x,e.y));
      if(units.length)orderBanner(v,shut?`No way in yet: ${group==='horse'?'the horse waits':'they shoot'} until the guns open the wall`:d.v==='counter'&&gunsNote(v.B,units)||`${units.length===1?units[0].label:`${units.length} units`}: ${ORDN[sq?'square':d.v]}`);
      SND.command();if(d.v==='charge'){SND.bugle();SND.cheer(.42)}renderBattleUI(v)
    }    else if(act==='brally'){const g=v.B.general[v.ps];if(g?.alive&&v.B.t>=(v.rallyAt||0)){let n=0;for(const r of v.B.regs)if(r.side===v.ps&&r.type!=='gen'&&r.n&&Math.hypot(r.x-g.x,r.y-g.y)<150){r.mor=Math.min(100,r.mor+18);n++}v.rallyAt=v.B.t+25;battleInsight(v.B,`rally-${v.ps}-${Math.floor(v.B.t)}`,`${sideName(v.ps)} used Rally: ${n} nearby formations received up to 18 morale.`,2);v.B.fx.banner(`${n} nearby formations hear the rally`);SND.bugle()}else v.B.fx.banner(g?.alive?`Rally ready in ${Math.ceil(v.rallyAt-v.B.t)} seconds`:'A living commander is needed to rally troops');renderBattleUI(v)}
    else if(act==='bwallpoint'){v.wallAimMode=!v.wallAimMode;v.moveMode=false;renderBattleUI(v)}
    else if(act==='bwall'){
      // Whoever already stands on the wall stays there; the others climb up where the enemy is, as long as there is room.
      const troops=selOf(v),list=(troops.length?troops:v.B.regs.filter(r=>r.side===v.ps)).filter(r=>isFoot(r.type)&&r.n&&!r.broken),up=list.filter(r=>r.wallPost!=null&&(r.ord='garrison',r.autoPost=false,true)),posted=list.filter(r=>r.wallPost==null&&garrisonWalls(v.B,r,true));
      if(posted.length||up.length){for(const r of posted)heed(v.B,r);v.sel=[...up,...posted];v.group=null;obeyed(v,v.sel,'garrison');v.moveMode=false;SND.command()}
      v.B.fx.banner(posted.length?`${posted.length} formation${posted.length===1?' climbs':'s climb'} the walls`:up.length?'The wall facing the enemy is fully manned; the others wait below':'No room on the wall facing the enemy');renderBattleUI(v)}
    else if(act==='bpersonnel'){v.wallAimMode=false;let count=0;const troops=troopsOf(v);if(d.again&&troops.length&&troops.every(r=>personnelTarget(r)?.role===d.v))d.v=d.again;for(const r of troops){if(d.v==='clear'){r.focusMan=null;r.forced=null;r.target=null;r.retarget=0;count++}else if(orderPersonnel(v.B,r,d.v))count++}for(const r of troops)heed(v.B,r);obeyed(v,troops,d.v==='clear'?'ready':'fire');v.moveMode=false;v.B.fx.banner(d.v==='clear'?'Normal formation targeting':count?`${count} formation${count===1?'':'s'} targeting ${PERSONNEL[d.v].toLowerCase()}`:'No living target available');SND.command();renderBattleUI(v)}
    else if(act==='bwild'){orderWild(v,d.v);renderBattleUI(v)}
    else if(act==='bline'){lineAdvance(v);renderBattleUI(v)}
    else if(act==='bmove'){v.wallAimMode=false;v.moveMode=!v.moveMode;if(v.moveMode){if(!selOf(v).length)v.group='all';v.sel=troopsOf(v);v.more=false;v.B.fx.banner('Tap the place to go to')}else if(v.group==='all')pickUnits(v,[]);renderBattleUI(v)}
    else if(act==='ball'){if(d.v==='retreat'){if(UI.confirmRetreat!==v.B||v.B.t-(UI.confirmRetreatT||0)>4){UI.confirmRetreat=v.B;UI.confirmRetreatT=v.B.t;v.B.fx.banner('Tap Retreat again to leave the field');return}v.paused=false;rout(v.B,v.ps,`${sideName(v.ps)} withdrew on your retreat order.`)}else armyOrder(v,d.v);renderBattleUI(v)}
    else if(act==='bvolley'){orderVolley(v);renderBattleUI(v)}
    else if(act==='bmore'){v.more=!v.more;renderBattleUI(v)}
    else if(act==='bdesel'){pickUnits(v,[]);renderBattleUI(v)}
    else if(act==='badd'){v.addMode=!v.addMode;if(v.addMode)v.B.fx.banner('Tap more units to add them, or tap one again to leave it out');renderBattleUI(v)}
    else if(act==='bselg'){const pick=d.g==='all'?[]:whoIs(v,d.g);pickUnits(v,v.group===d.g?[]:pick,v.group===d.g||!pick.length?null:d.g);renderBattleUI(v);$('bctl').scrollTop=0}
    else if(act==='bretreat'){v.paused=false;rout(v.B,v.ps,`${sideName(v.ps)} withdrew on your retreat order.`);renderBattleUI(v)}
    else if(act==='bpause'){v.paused=!v.paused;if(!v.paused)v.trainedResume=true;renderBattleUI(v)}
    else if(act==='bspeed'){const speeds=[.5,1,2,4];v.speed=speeds[(speeds.indexOf(v.speed)+1)%speeds.length];renderBattleUI(v)}
    else if(act==='bskip'){
      const fx=v.B.fx;v.resolving=true;v.B.fx=null;v.paused=true;
      $('bctl').innerHTML='<div class="bsel" role="status">Resolving the battle…</div>';
      try{await runToEndAsync(v.B)}catch(err){console.error(err);v.B.fx=fx;v.B.fx.banner('Could not finish automatically. Resume to continue.')}finally{v.B.fx=fx;v.resolving=false;renderBattleUI(v)}
    }
    else if(act==='bdone'&&v.result){v.closed=true;$('battle').hidden=true;syncOverlayFocus();BV=null;$('endbtn')?.focus?.();SND.music(true,false);v.resolve(v.result)}
    return;
  }
  if(act!=='resetmem'&&act!=='endturn'&&act!=='demolish'&&act!=='cwar'&&act!=='rise'&&act!=='disband'&&act!=='cgift'&&act!=='cimprove'&&!(act==='dip'&&['war','surrender','release','insult'].includes(d.op)))UI.confirm=null;
  if(d.why){toast(d.why);return}
  switch(act){
    case'tipdone':(S.tips||(S.tips={}))[d.tip]=true;save();render();break;
    case'togglehelp':PREFS.contextHelp=PREFS.contextHelp!==true;S.tips={};store(PKEY,PREFS);save();openModal(settingsHtml());break;
    case'recoverymap':if(S.fac[0].recovery){S.sel=S.fac[0].recovery.p;UI.tab='tile';render();const p=G.c[S.sel],w=$('mapwrap');w.scrollLeft=p[0]*ts-w.clientWidth/2;w.scrollTop=p[1]*ts-w.clientHeight/2}break;
    case'tab':UI.tab=d.t;$('panel').scrollTop=0;render();if(d.t==='lands'){centreMap();showLand()}break;
    case'mail':showReport();break;
    case'people':toast(peopleText());break;
    case'popl':openModal(`<h2>Popularity ${S.fac[0].popl}</h2>${popHtml()}<button class="btn" data-act="close">Close</button>`);break;
    case'rise':{const p=+d.p;if(UI.confirm!=='rise'+p){UI.confirm='rise'+p;render();break}UI.confirm=null;const k=spark(0,p);if(k)toast(k==='seen'?'They rise! But your gold was found.':'They rise! Nobody knows who paid.');save();render();break}
    case'court':openScreen('court',+d.f);break;
    case'scout':closeModal();S.sel=+d.p;UI.tab='tile';UI.cardFor=null;render();$('panel').scrollTop=0;centreMap();break;
    case'goldstep':moveGold(d.id,+d.d);break;
    case'ask':{const f=+d.f,h={w:d.w};if(d.c!=='')h.c=+d.c;if(d.x!=='')h.x=+d.x;const k=askPromise(f,h);toast(k==='yes'?`${fname(f)} promises to ${stopText(h)} for ${PROMISE} seasons.`:k==='no'?`${fname(f)} refuses. That is a cause for war for some seasons, or you can threaten it.`:'They heard a request from you only lately.');save();render();break}
    case'back':{const a=+d.a,x=+d.x;if(backSide(0,a,x))toast(`You help ${fname(a)} for ${BACK_LEN} seasons. ${fname(x)} will not like it.`);save();render();break}
    case'blockade':{const t=+d.f,k=callBlockade(t);toast(k.ok?`The blockade begins: ${nameList(S.block.by)} stop trading with ${fname(t)}.`:k.why==='wait'?'Not possible now.':k.why);save();render();break}
    case'unblock':if(leaveBlockade(0))toast('You leave the blockade.');save();render();break;
    case'counter':if(UI.deal?.offers?.[+d.i]){UI.deal.d={...UI.deal.offers[+d.i].d};openModal(dealHtml())}break;
    case'haggle':{const m=S.inbox.find(m=>m.type==='deal'&&m.from===+d.from);if(m)openTalks(m.from,{...freshDeal(),...m.deal},m);break}
    case'paysum':{const modalOpen=!$('modal').hidden,i=S.inbox.findIndex(m=>m.from===+d.from&&m.type===d.type),m=S.inbox[i],key=`${d.from}-${d.type}`;if(!m)break;const n=SUMS[key]??sumAsked(m);if(paySum(i,n)){delete SUMS[key];toast(`You pay ${n} gold to ${fname(+d.from)}.`)}else if(m.least)SUMS[key]=Math.max(n,m.least);render();if(modalOpen)showReport();showMoments();break}
    case'event':{const modalOpen=!$('modal').hidden,m=S.inbox.find(m=>m.type==='event'&&m.k===d.k),h=m&&answerEvent(m,+d.c);if(h===false){toast('Not enough gold in the treasury.');break}render();if(modalOpen)showReport();if(h)toast(h);break}
    case'threaten':{const f=+d.f,x=demandsOn(f)[+d.i];if(!x)break;if(x.k==='gold')x.n=clamp(SUMS['threat'+f]??x.n,1,Math.floor(S.fac[f].gold));const k=ultimatum(f,x);closeModal();toast(k==='yes'?`${fname(f)} gives in: ${demandText(x)}.`:k==='no'?`${fname(f)} refuses your ultimatum. War, or back down?`:'They heard a threat from you only lately.');checkOver();save();render();break}
    case'news':if(UI.newsAll||S.report.length<3)$('news').hidden=true;else showNews(true);break;
    case'endturn':if(S.over)showReport();else endTurn();break;
    case'mourned':S.mourning.shift();save();closeModal();render();showMoments()||showNews();break;
    case'endpeace':if(endInPeace()){save();closeModal();render();showMoments()}break;
    case'playon':delete S.choice;save();closeModal();render();toast('The campaign goes on. You can still end it in Diplomacy while every crown is bound to you.');break;
    case'ruleon':if(ruleOn()){crownsSpeak();save();closeModal();render();showNews()}break;
    case'word':{const modalOpen=!$('modal').hidden,m=S.inbox.find(m=>m.type==='word'&&m.from===+d.from&&m.k===d.k),h=m&&answerWord(m,+d.c);if(h===false){toast('Not enough gold in the treasury.');break}render();if(modalOpen)showReport();if(h)toast(h);showMoments();break}
    case'mapdeselect':deselectMapArmy();break;
    case'landopen':openLand(S.sel===+d.p?null:+d.p);break;
    case'landnext':openLand(+d.p);break;
    case'landmap':UI.tab='tile';UI.cardFor=null;UI.wantCard=null;render();centreMap();$('panel').scrollTop=0;break;
    case'camp':{const a=armyAt(S.sel);if(a?.f===0){UI.part=null;const on=makeCamp(a);UI.defs=null;UI.card='army';toast(on?`${a.name} makes camp. It heals faster and stays here this season.`:`${a.name} breaks camp and can march.`);save();render()}break}
    case'defs':UI.defs=UI.defs===S.sel?null:S.sel;render();break;
    case'landshow':UI.landShow=d.v;render();$('panel').scrollTop=0;break;
    case'choose':{const a=armyAt(S.sel);if(a?.f===0)UI.part=UI.part?.id===a.id?null:{id:a.id,u:{...a.u},gen:!!a.gen};render();break}
    case'pick':{const a=armyAt(S.sel);if(a?.f!==0||UI.part?.id!==a.id)break;if(d.u==='gen')UI.part.gen=!UI.part.gen;else UI.part.u[d.u]=d.n==='x'?(UI.part.u[d.u]?0:a.u[d.u]):clamp(UI.part.u[d.u]+ +d.n,0,a.u[d.u]);render();break}
    case'build':landPick(d);if(build(0,S.sel,d.b)){save();render()}break;
    case'road':landPick(d);if(buildRoad(0,S.sel)){save();render()}break;
    case'site':S.sel=+d.p;UI.tab='tile';UI.cardFor=null;UI.wantCard=d.card||null;render();$('panel').scrollTop=0;if(cardTall()||UI.zoom>1)centreMap();break;
    case'spy':{const a=S.armies.find(a=>a.id===+d.a),result=spyArmy(a);if(result)toast(result==='caught'?'Spy captured: 20 gold lost, relations −15.':'Your spy is back with a report.');save();render();break}
    case'appoint':{const a=armyAt(S.sel);const n=a&&appointGeneral(0,a);if(n)toast(`General ${n} takes command.`);save();render();break}
    case'demolish':if(UI.confirm!=='demo'+d.b){UI.confirm='demo'+d.b;render();break}UI.confirm=null;if(T(S.sel)?.o!==0||projectAt(S.sel)||!lvlB(T(S.sel),d.b))break;dropB(T(S.sel),d.b);save();render();break;
    case'recruit':landPick(d);if(recruit(0,S.sel,d.u)){save();render()}break;
    case'hire':{const k=BANDS[d.k]?d.k:'hus',n=hireHussars(0,+d.n,k);if(n)toast(`${bandText(k,n)} ${n===1?'comes':'come'} to your capital.`);save();render();break}
    case'tax':S.fac[0].tax=+d.v;save();render();break;
    case'dip':diplo(d.op,+d.f);break;
    case'dealset':if(UI.deal){const D=UI.deal.d;D[d.k]=d.k==='treaty'?d.v:+d.v;openModal(dealHtml())}break;
    case'dealadd':if(UI.deal){UI.deal.d.askGold>=+d.n?UI.deal.d.askGold-=+d.n:(UI.deal.d.giveGold+=+d.n-UI.deal.d.askGold,UI.deal.d.askGold=0);openModal(dealHtml())}break;
    case'dealsign':if(UI.deal){const {f,d:D}=UI.deal;if(judgeDeal(f,D).ok){const L=UI.deal.letter;if(L)S.inbox=S.inbox.filter(m=>m!==L);signDeal(f,D);addRel(0,f,2,'barter');UI.deal=null;checkOver();save();closeModal();render();toast(`Deal signed with ${fname(f)}.`);showMoments()}else openModal(dealHtml())}break;
    case'cpeace':if(cityPeace(0,S.cities[+d.c]))toast(`${S.cities[+d.c].name} accepts peace.`);save();render();break;
    case'grip':PREFS.tall=!cardTall();store(PKEY,PREFS);sizeMap();draw();break;
    case'card':UI.card=d.k;UI.confirm=null;render();break;
    case'gotalks':openScreen('court',+d.f);break;
    case'ctalk':UI.city={i:+d.c,x:null};openScreen('city');break;
    case'cabout':if(UI.city){UI.city.x=+d.f;openScreen('city')}break;
    case'cask':if(UI.city){const c=S.cities[UI.city.i];if(cityFavour(0,c,d.k,UI.city.x)){toast({trade:'The road is open.',protect:`${c.name} is now under your protection.`,guards:'Two battalions join your capital.',news:'The reports are on the map. Tap an army to read its report.',embargo:`${c.name} closes its road to ${fname(UI.city.x)}.`,gold:`${c.name} sends you gold.`}[d.k]);save();render()}openScreen('city')}break;
    case'disband':{const a=armyAt(S.sel);if(!a||a.f!==0)break;if(UI.confirm!=='disband'){UI.confirm='disband';render();break}UI.confirm=null;const n=disband(a,chosenPart(a));UI.part=null;toast(`${n} units go home.`);save();render();break}
    case'cgift':{const c=S.cities[+d.c];if(UI.confirm!=='word'+d.c&&promisedCity(0,c)){UI.confirm='word'+d.c;toast('You promised another crown to leave this city alone. Tap again to break your word.');break}UI.confirm=null;if(cityGift(0,c,d.sum==='1'?SUMS['cgift'+d.c]??25:25))toast(`${c.name} thanks you for your generosity.`);else toast(S.fac[0].gold<25?'You do not have that much gold.':'One gift per season is enough for this city.');save();render();break}
    case'cprot':{const c=S.cities[+d.c];if(cityProtect(0,c))toast(`${c.name} is now under your protection.`);save();render();break}
    case'cimprove':if(UI.confirm!=='word'+d.c&&promisedCity(0,S.cities[+d.c])){UI.confirm='word'+d.c;toast('You promised another crown to leave this city alone. Tap again to break your word.');break}UI.confirm=null;if(improveRelations(0,S.cities[+d.c],true))toast('Your envoy is well received.');save();render();break;
    case'ctrade':if(cityTrade(0,S.cities[+d.c]))toast('Trade road opened. See income in Realm.');save();render();break;
    case'ctradeend':if(endCityTrade(0,S.cities[+d.c]))toast(`Trade with ${S.cities[+d.c].name} ended.`);save();render();break;
    case'cwar':{const c=S.cities[+d.c];if(UI.confirm!=='cwar'+d.c){UI.confirm='cwar'+d.c;render();break}UI.confirm=null;if(cityWar(0,c))toast(c.league&&leagueOf(c).length>1?`You are at war with ${c.name} and the whole City League.`:`You are at war with ${c.name}.`);save();render();break}
    case'inbox':{const modalOpen=!$('modal').hidden,i=d.from!=null?S.inbox.findIndex(m=>m.from===+d.from&&m.type===d.type):+d.i;answer(i,d.yes==='1');render();if(modalOpen)showReport();if(!S.inbox.length&&d.yes==='1'&&S.log[0])toast(S.log[0].m.replace(/<[^>]*>/g,''));showMoments();break}
    case'peacegold':{const modalOpen=!$('modal').hidden,i=S.inbox.findIndex(m=>m.from===+d.from&&m.type==='peace');const key=`${d.from}-peace`,n=+(d.amount??SUMS[key]??25);if(demandPeaceGold(i,n)){delete SUMS[key];toast(`${n} gold received. Peace signed.`)}else if(S.inbox[i]?.most)SUMS[key]=S.inbox[i].most;render();if(modalOpen)showReport();break}
    case'home':UI.confirm=null;save();showHome();break;
    case'hcont':hideHome();sizeMap();render();showMoments();break;
    case'settings':openModal(settingsHtml());break;
    case'watch':PREFS.watch=d.v;store(PKEY,PREFS);openModal(settingsHtml());break;
    case'bspeedpref':PREFS.speed=+d.v;store(PKEY,PREFS);openModal(settingsHtml());break;
    case'sound':PREFS.sound=d.v==='1';store(PKEY,PREFS);if(PREFS.sound){SND.init();SND.setLevels();SND.music(true,!!BV)}else{SND.music(false);SND.setLevels()}openModal(settingsHtml());break;
    case'sounddemo':SND.preview();break;
    case'fresh':openModal(freshHtml());break;
    case'freshyes':startFresh();break;
    case'resetmem':if(UI.confirm!=='mem'){UI.confirm='mem';openModal(settingsHtml());break}UI.confirm=null;M=freshMemory();store(MKEY,M);toast('Your rivals have forgotten everything.');openModal(settingsHtml());break;
    case'help':openModal(helpHtml());break;
    case'close':closeModal();if($('home').hidden)render();break;
    case'new':chooser();break;
    case'pnat':UI.pick.nat=+d.v;chooser();break;
    case'psize':UI.pick.size=d.v;chooser();break;
    case'pgoal':UI.pick.goal=d.v;chooser();break;
    case'popening':UI.pick.opening=d.v;chooser();break;
    case'pdiff':UI.pick.diff=d.v;chooser();break;
    case'start':newGame(UI.pick.diff,UI.pick.nat,UI.pick.opening,false,UI.pick.goal,UI.pick.size);closeModal();hideHome();UI.zoom=1;sizeMap();render();break;
    case'practice':practiceSetup();break;
    case'ptrain':practice({...practiceCfg(),guided:true,fort:'',terrain:'plains',river:false,you:{...zeroU(),inf:3,cav:1},foe:{...zeroU(),inf:2,mil:2}});break;
    case'pq':{const c=practiceCfg();c[d.s][d.k]=clamp(c[d.s][d.k]+(+d.d),0,20);PREFS.practice=c;store(PKEY,PREFS);practiceSetup();break}
    case'parmy':{const c=practiceCfg();c[d.s]={...zeroU(),...ARMIES[d.v][1]};PREFS.practice=c;store(PKEY,PREFS);practiceSetup();break}
    case'pset':{const c=practiceCfg();c[d.k]=d.n||d.k==='foeNat'?+d.v:d.v;PREFS.practice=c;store(PKEY,PREFS);practiceSetup();break}
    case'ptoggle':{const c=practiceCfg();c.river=!c.river;PREFS.practice=c;store(PKEY,PREFS);practiceSetup();break}
    case'pgo':{const c=practiceCfg();if(!UT.some(k=>c.you[k])){toast('Give yourself at least one unit.');break}if(!UT.some(k=>c.foe[k])&&(!c.fort||c.role==='defend')){toast(c.role==='defend'?'Give the attacking enemy at least one unit.':'Give the enemy at least one unit, or a fortification.');break}practice(c);break}
  }
  if(REDRAW.has(act))redrawScreen();
});
document.addEventListener('input',e=>{const key=e.target.dataset.volume;if(key!=='musicVol'&&key!=='effectsVol')return;
  PREFS[key]=clamp(+e.target.value,0,100);const out=$(key==='musicVol'?'musicvolout':'effectsvolout');if(out)out.textContent=PREFS[key]+'%';
  store(PKEY,PREFS);SND.setLevels();
});
addEventListener('resize',()=>{if(S&&!UI.headless){sizeMap();draw();if(!$('home').hidden){paintHome();if(typeof homeLife==='function')homeLife()}}if(BV&&!BV.closed)refitBattle(BV)});

/* ============ asset export (open the game with #export on the local export server) ============ */
async function exportAssets(){
  startBattleArt();
  const post=(name,data,type)=>fetch('/save?name='+encodeURIComponent(name),{method:'POST',headers:{'Content-Type':type||'application/octet-stream'},body:data});
  const png=cvs=>new Promise(res=>cvs.toBlob(res,'image/png'));
  const out=[];const done=async(name,data,type)=>{await post(name,data,type);out.push(name)};
  const slug=t=>t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  // 1. ruler portraits: svg and png, three moods
  for(let n=0;n<6;n++){const f=S.order.indexOf(n),N=NATIONS[n];if(f<0)continue;
    for(const[mood,label]of[[.6,'neutral'],[1,'friendly'],[-1,'hostile']]){
      const svg=portrait(f,512,mood,true).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');
      const base=`portraits/${slug(N.name)}-${slug(N.ruler.n)}-${label}`;
      await done(base+'.svg',svg,'image/svg+xml');
      const img=new Image();await new Promise(r=>{img.onload=r;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
      const c=document.createElement('canvas');c.width=512;c.height=640;c.getContext('2d').drawImage(img,0,0,512,640);await done(base+'.png',await png(c),'image/png')}}
  // 2. unit sprites per nation: every type, role and pose
  if(UNIT_IMAGES)await Promise.race([
    Promise.all(Object.values(UNIT_IMAGES).flat().map(im=>im.decode?im.decode().catch(()=>{}):Promise.resolve())),
    new Promise(resolve=>setTimeout(resolve,5000))
  ]);
  const poses=[
    ['infantry','inf','',{}],['infantry-march-a','inf','',{moving:true,T0:.2}],['infantry-march-b','inf','',{moving:true,T0:.65}],['infantry-firing','inf','',{fired:true}],['infantry-bayonet','inf','',{bayonet:true}],
    ['officer','inf','officer',{}],['colour-bearer','inf','flag',{T0:.3}],['drummer','inf','drum',{}],
    ['militia','mil','',{}],['militia-march','mil','',{moving:true,T0:.2}],
    ['dragoon','cav','',{}],['dragoon-charge','cav','',{moving:true,mode:'charge',T0:.1}],['dragoon-standard','cav','flag',{T0:.3}],
    ['hussar','hus','',{}],['hussar-charge','hus','',{moving:true,mode:'charge',T0:.1}],
    ['field-gun','art','',{}],['howitzer-limbered','how','',{hs:'limber'}],['howitzer-deployed','how','',{hs:'ready'}],['general','gen','general',{}]];
  const SC=16,CW=240,CH=320;
  for(let n=0;n<6;n++){const N=NATIONS[n],sheet=document.createElement('canvas');sheet.width=CW*poses.length;sheet.height=CH;const sg=sheet.getContext('2d');
    for(let i=0;i<poses.length;i++){const[name,type,role,o]=poses[i];
      const c=document.createElement('canvas');c.width=CW;c.height=CH;const g=c.getContext('2d');
      const r={type,moving:!!o.moving,bayonet:!!o.bayonet,fired:!!o.fired,reload:0,mode:o.mode||'wait',hs:o.hs||'ready',ht:0};
      const m={role,hp:isGun(type)&&!role?6:1,ox:0,oy:0,x:40};
      g.setTransform(SC,0,0,SC,CW/2,CH*(isGun(type)?.58:isHorse(type)||type==='gen'?.55:role==='flag'?.72:.62));if(!drawPaintedFig(g,m,r,N,-1,o.T0||0))drawFig(g,m,r,N,-1,o.T0||0);
      await done(`units/${slug(N.name)}/${name}.png`,await png(c),'image/png');sg.drawImage(c,i*CW,0)}
    await done(`units/${slug(N.name)}-sprite-sheet.png`,await png(sheet),'image/png')}
  {const N=CITYNAT,c=document.createElement('canvas');c.width=CW*2;c.height=CH;const g=c.getContext('2d');
    g.setTransform(SC,0,0,SC,CW/2,CH*.7);if(!drawPaintedFig(g,{role:'',hp:1,ox:0,oy:0,x:0},{type:'mil',reload:0},N,-1,0))drawFig(g,{role:'',hp:1,ox:0,oy:0,x:0},{type:'mil',reload:0},N,-1,0);
    g.setTransform(SC,0,0,SC,CW*1.5,CH*.7);if(!drawPaintedFig(g,{role:'',hp:1,ox:0,oy:0,x:0},{type:'inf',reload:0},N,-1,0))drawFig(g,{role:'',hp:1,ox:0,oy:0,x:0},{type:'inf',reload:0},N,-1,0);
    await done('units/free-city-guard.png',await png(c),'image/png')}
  // 3. the campaign map at high resolution, then the building icons
  const keepTs=ts;ts=90;cv.width=mapW()*ts;cv.height=mapH()*ts;ctx.setTransform(1,0,0,1,EDGE*ts,EDGE*ts);const keepSel=S.sel;S.sel=null;draw();
  await done('map/campaign-map.png',await png(cv),'image/png');
  const icons=['capital','city','town','village','farm','sawmill','mine','market','house','church','barracks','foundry','trench','palisade','fort'];
  const isheet=document.createElement('canvas');isheet.width=128*icons.length;isheet.height=128;const ig=isheet.getContext('2d');
  ts=200;cv.width=160;cv.height=160;
  for(let i=0;i<icons.length;i++){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,160,160);drawBuilding(icons[i],80,84,0);
    const c=document.createElement('canvas');c.width=128;c.height=128;c.getContext('2d').drawImage(cv,16,16,128,128,0,0,128,128);
    await done(`map/icons/${icons[i]}.png`,await png(c),'image/png');ig.drawImage(c,i*128,0)}
  await done('map/icons-sheet.png',await png(isheet),'image/png');
  ts=keepTs;S.sel=keepSel;sizeMap();draw();
  // 4. homepage painting
  paintHome();await done('art/homepage.png',await png($('homecv')),'image/png');
  // 5. nation colours
  await done('nations.json',JSON.stringify(NATIONS.map(N=>({name:N.name,mapColour:N.col,borderColour:N.col2,coat:N.coat,facings:N.facing,ruler:N.ruler.n+', '+N.ruler.t,generals:N.gens})).concat([{name:'Free cities',mapColour:CITYNAT.col,borderColour:CITYNAT.col2,coat:CITYNAT.coat}]),null,2),'application/json');
  await done('_done.txt',out.join('\n'),'text/plain');
  document.title='EXPORT DONE';
}

/* ============ boot ============ */
/*__TEST__*/
function start(data){
  const saved=data&&data.S?data.S:load(SKEY);
  if(saved&&saved.v===4&&saved.sites){S=saved;setWorld(S.size);S.report=S.report||[];S.scars=S.scars||[];G=buildGeo(S.sites,S.prov.map(t=>t.t!=='water'));UI.pick.nat=S.order[0];UI.pick.diff=S.diff}
  else newGame('normal',0,'balanced',true),S.turn=1;
  // Campaigns from before the warriors came: every list of troops gets their line.
  for(const u of[...S.armies.map(a=>a.u),...S.cities.map(c=>c.g),S.pmix,S.pending?.part,...Object.values(S.intel||{}).map(r=>r.u)])if(u&&u.war==null)u.war=0;
  S.recruitment=S.recruitment||[];S.construction=S.construction||[];S.intel=S.intel||{};S.spyAttempts=S.spyAttempts||{};for(const c of S.cities){c.trade=c.trade||Array(NN).fill(false);c.improved=c.improved||Array(NN).fill(0)}
  fillCities();
  if(S.rules!==2){S.rules=2;S.goal=S.goal||'total';for(const k in S.rel){const r=S.rel[k];r.aff=r.aff??0;r.since=r.since||1}}
  seedOpinions();seedTies();
  S.tips=S.tips||{};S.generalHistory=S.generalHistory||{};S.armyArchive=S.armyArchive||[];S.armies.forEach(a=>{armyRecord(a);generalRecord(a)});UI.pick.opening=S.opening||'balanced';
  // Whatever happens while drawing the map, the menu must appear.
  try{sizeMap();render()}catch(e){console.error(e)}
  showHome();if(S.pending&&!UI.headless)finishPending();
  if(location.hash==='#practice'||location.hash==='#practice-fire'||location.hash==='#practice-close'||location.hash==='#review-fort'||location.hash==='#review-forest'||location.hash==='#review-river'||location.hash==='#review-hills')setTimeout(practice,50);
  if(location.hash==='#review-map'){hideHome();UI.zoom=1.8;sizeMap();render()}
  if(location.hash==='#export')setTimeout(exportAssets,50);
}
const hot=window.claude&&window.claude.hot;
if(hot&&typeof hot.snapshot==='function')hot.snapshot(()=>({S}));
hot&&hot.ready?hot.ready(start):start(hot&&hot.data?hot.data:{});
})();
