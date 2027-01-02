/* ============ live battle: simulation (no DOM) ============ */
// APPROACH is the extra ground between the armies: enough to manoeuvre, short enough that guns open fire at once.
const FW=400,FH=900,DEPLOY_DEPTH=620,APPROACH=90;
const BATTLE_PACE=1.05;
const BT={infRange:130,milRange:105,warRange:115,infReload:5.2,infHit:.105,aim:1.5,close:1.3,infSpeed:6.2,cavSpeed:17.5,carbine:80,pistol:45,swords:48,generalShot:70,artRange:260,siegeNear:200,farMiss:1,farAim:1,farMissMarch:6,farAimMarch:2.2,houseRange:345,artCounter:290,artWall:345,howCounter:370,gapShare:.5,artReload:5.4,ballSpeed:260,bounce:90,through:.3,farRoll:200,canRange:85,canHit:.5,howRange:350,howReload:13,shellSpeed:150,shellR:17,melee:.25,limit:270,stormWait:38,stormAt:.7,wallFall:.45,wallRelief:1.6,huddle:.5,parapet:.35,wallCover:{fort:2.6,palisade:2.6,capital:.8},wallFire:{fort:.65,palisade:.65,capital:1.65},gunSpeed:7.5,howSpeed:9.2,breakAt:.3};
const MELEE={war:{mil:1.3,inf:.95,cav:.7,hus:.75,art:1.6,how:1.6,war:1},mil:{war:.7,mil:.8,inf:.7,cav:.9,hus:.9,art:1.2,how:1.2},inf:{war:1.05,mil:1.2,inf:1,cav:1.4,hus:1.4,art:1.5,how:1.5},cav:{war:1.5,mil:1.2,inf:.8,cav:1,hus:1.1,art:3,how:3},hus:{war:1.5,mil:1.3,inf:.75,cav:.95,hus:1,art:3.2,how:3.2},art:{war:.3,mil:.35,inf:.3,cav:.3,hus:.3,art:.4,how:.4},how:{war:.25,mil:.3,inf:.25,cav:.25,hus:.25,art:.4,how:.4}};
const PREF={war:{war:1,mil:1,inf:1,cav:.9,hus:.9,art:.8,how:.8},mil:{war:1,mil:1,inf:1,cav:.8,hus:.8,art:1.1,how:1.1},inf:{war:.95,mil:.9,inf:1,cav:.7,hus:.7,art:1.1,how:1},cav:{war:.9,mil:1,inf:1.3,cav:.9,hus:.9,art:.35,how:.3},hus:{war:.85,mil:.9,inf:1.4,cav:.9,hus:.9,art:.3,how:.28},art:{war:.8,mil:.7,inf:.6,cav:1.4,hus:1.4,art:.9,how:.9},how:{war:.8,mil:.7,inf:.6,cav:1.5,hus:1.5,art:.8,how:.8}};
const MEN={mil:12,war:16,inf:24,cav:10,hus:9},GUNHP=6,HPW={mil:.5,war:.9,inf:1,cav:2,hus:2,art:.75,how:.75};
const isHorse=t=>t==='cav'||t==='hus',isGun=t=>t==='art'||t==='how',isFoot=t=>t==='inf'||t==='mil'||t==='war';
// Militia and native warriors are at home in the woods: only they lie in ambush.
const isWild=t=>t==='mil'||t==='war';
const firingRange=r=>r.type==='inf'?BT.infRange:r.type==='mil'?BT.milRange:r.type==='war'?BT.warRange:r.type==='cav'?BT.carbine:r.type==='hus'?BT.pistol:r.type==='art'?BT.artRange:r.type==='how'?BT.howRange:0;
const horseSpeed=t=>BT.cavSpeed*(t==='hus'?1.2:.93);
const grp=t=>isFoot(t)?'foot':isHorse(t)?'horse':isGun(t)?'guns':'gen';
const WALLS={fort:{cover:.6,hp:100},palisade:{cover:.8,hp:60},capital:{cover:.85,hp:100}};
const ORDN={attack:'Attack!',stand:'Hold & fire',ready:'Hold & fire',advance:'Advance',hold:'Hold the line',dig:'Dig in',charge:'Charge!',flank:'Flank',shoot:'Shoot',wait:'Hold',auto:'At will',fire:'Bombard',counter:'Hit guns',walls:'Hit walls',houses:'Hit houses',garrison:'Garrison walls',square:'Square',ambush:'Ambush',fallback:'Fire and fall back'};
const WILD_ORDS=['fallback','ambush'];
const ORDS={foot:['attack','ready','square','advance','charge','flank'],horse:['wait','charge','shoot','flank'],guns:['stand','fire','counter','walls','houses']};
const menOfU=u=>(u.war||0)*MEN.war+u.mil*MEN.mil+u.inf*MEN.inf+u.cav*MEN.cav+u.hus*MEN.hus+(u.art+u.how)*6;
const ORDINAL=n=>n+(n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th');

// A walled city: a street of houses along the back wall, lanes down both sides, a church and inner blocks.
// The middle stays open as a parade ground. The same seed always builds the same city.
const TOWN_KINDS=['cottage','town','town','cottage','town','barn'];
function townPlan(seed=1){
  let n=(seed*9301+49297)%233280;const r=()=>(n=(n*9301+49297)%233280)/233280,out=[],add=(x,y,kind,opt)=>{const k=kind||TOWN_KINDS[(r()*TOWN_KINDS.length)|0];out.push({x:x+(r()-.5)*4,y:y+(r()-.5)*3,w:26,h:11,kind:k,tile:k==='cottage'||k==='barn',v:(r()*4)|0,yaw:(r()*4)|0,opt:!!opt})};
  const church=2+((r()*4)|0);
  for(let c=0;c<8;c++)add(55+c*37.5,37,c===church?'church':'');
  for(const y of[70,102,134,166])for(const x of[47,327])add(x,y,'');
  for(let c=0;c<6;c++)add(86+c*41,64,'',true);
  return out}
// Shot and shell bring houses down. h.hp is what still stands, h.fire the seconds it has burned, h.gone a heap of rubble.
const TOWN_HP={barn:12,cottage:14,town:22,church:36};
const standingHouse=(B,x,y,pad=4)=>B.town?.find(h=>!h.gone&&x>h.x-pad&&x<h.x+h.w+pad&&y>h.y-pad-3&&y<h.y+h.h+pad);
const nearHouse=(B,x,y,rad)=>{let best=null,bd=rad;for(const h of B.town||[]){if(h.gone)continue;const d=Math.hypot(h.x+h.w/2-x,h.y+h.h/2-y);if(d<bd){bd=d;best=h}}return best};
function hitHouse(B,h,dmg,fire,x,y){
  if(!h||h.gone)return false;h.hp-=dmg;if(h.hp<h.max*.65)h.hit=true;if(!h.fire&&Math.random()<fire*(h.tile?1.5:1)){h.fire=.01;battleInsight(B,'houses-burn','Houses caught fire: a burning house falls by itself after a while.',2)}
  if(B.fx?.houseHit)B.fx.houseHit(h,x,y);if(h.hp<=0)fallHouse(B,h);return true}
function fallHouse(B,h){
  if(h.gone)return;h.hp=0;h.hit=h.gone=true;h.goneT=B.t;const x=h.x+h.w/2,y=h.y+h.h/2;
  for(const r of B.regs){if(!r.n||r.type==='gen')continue;if(r.side===1&&!r.broken)r.mor=Math.max(0,r.mor-2);for(const m of targets(r))if(m.alive&&Math.hypot(m.x-x,(m.y-y)*1.4)<21&&Math.random()<.35)kill(B,m,1,{kind:'roundshot',flank:1,x,y})}
  battleInsight(B,'houses-fall','Houses came down inside the city: each one costs every defending formation 2 morale.',3);if(B.fx?.houseFall)B.fx.houseFall(h,x,y)}
function burnHouses(B,dt){for(const h of B.town)if(h.fire){h.fire+=dt;if(!h.gone){h.hp-=.55*dt;if(h.hp<h.max*.65)h.hit=true;if(h.hp<=0)fallHouse(B,h)}}}
function orderHouse(B,r,h){if(!h||h.gone||!isGun(r.type)||r.broken||!r.n)return false;leaveWallPost(r);r.wallTarget=r.gap=null;r.houseTarget=h;r.focusMan=null;r.forced=null;r.goal=null;r.ord=r.ord==='walls'?'fire':r.ord;return true}
// Nobody walks through a house: a man inside one steps out at the nearest side.
function clearOfHouses(B,m){
  for(const h of B.town){if(h.gone)continue;const l=h.x-3,r=h.x+h.w+3,t=h.y-3,b=h.y+h.h+4;if(m.x<=l||m.x>=r||m.y<=t||m.y>=b)continue;
    const dl=m.x-l,dr=r-m.x,db=b-m.y,dt=m.y-t+(h.y<50?99:0),k=Math.min(l<52?99:dl,r>348?99:dr,db,dt);
    if(k===db)m.y=b;else if(k===dt)m.y=t;else if(k===dl)m.x=l;else m.x=r}}
function makeBattle(o){
  const Wd=WALLS[o.fortKind]||null;
  const B={t:0,regs:[],balls:[],shells:[],done:false,routing:-1,routT:0,lastChk:0,terrain:o.terrain,fortKind:o.fortKind||'',
    cover:Wd?(o.fort||Wd.cover):0,wallHp:Wd?Wd.hp:0,wallMax:Wd?Wd.hp:0,river:o.river?300:0,player:-1,
    orders:[{foot:'advance',horse:'auto',guns:'fire'},{foot:'hold',horse:'auto',guns:'fire'}],start:[0,0],fx:null,nid:1,
    general:[null,null],gen:o.gen||[null,null],genDied:[false,false],perk:o.perk||[null,null],breaches:[],events:[],insights:[],insightKeys:new Set(),endReason:'',tally:[{all:0,flank:0},{all:0,flank:0}]};
  if(Wd){const n=o.fortKind==='capital'?24:12;B.segHp=o.fortKind==='palisade'?29:o.fortKind==='fort'?50:46;B.seg=Array(n).fill(B.segHp)}
  const g=o.gar||zeroU(),a=o.att,d=o.def||zeroU();
  // Great armies are drawn with fewer men for every unit, so there is air between the battalions. Both sides share the scale.
  const host=Math.max(1,menOfU(a),menOfU(addU(d,g)));B.k=crowdScale(host);let full=Math.min(1,1200/host);
  // Small forts cannot house a field army at open-field figure density. Apply the
  // same representation scale to both sides, then place supporting troops outside.
  if(['fort','palisade'].includes(B.fortKind)){const k=180/Math.max(1,menOfU(addU(d,g)));B.k=Math.min(B.k,k);full=Math.min(full,k)}
  const city=B.fortKind==='capital'&&o.city;if(city){const k=270/Math.max(1,menOfU(addU(d,g)));B.k=Math.min(B.k,k);full=Math.min(full,k);B.city=true}
  // A tired army starts with less breath, a little less heart, and never fights quite as well as a fresh one. Garrisons are always fresh.
  B.health=(o.health||[100,100]).map(h=>clamp(h??100,0,100));B.winter=!!o.winter;B.night=!!o.night&&!!B.fortKind;B.gren=o.gren||[false,false];
  B.each=full/B.k; // men in the count for every man in the picture
  B.groves=B.terrain==='forest'?[[52,190,42,68],[348,190,42,68],[52,710,42,68],[348,710,42,68],[122,B.river?214:325,43,40,1],[278,B.river?214:325,43,40,1]].filter(g=>!B.river||Math.abs(g[1]-B.river)>55):[];
  deploy(B,0,a,null);deploy(B,1,d,g);
  if(['fort','palisade'].includes(B.fortKind))deployFortSupport(B);
  // Add an approach zone without changing formation spacing or fort geometry.
  // Deep reserves use the available rear space instead of starting beyond the field.
  const footRear=Math.max(0,...B.regs.filter(r=>r.side===0&&isFoot(r.type)).flatMap(r=>r.men.map(m=>m.y)));
  for(const r of B.regs)if(r.side===0){
    const rear=isFoot(r.type)?footRear:Math.max(...r.men.map(m=>m.y));
    const dy=Math.max(isFoot(r.type)?0:-FH,Math.min(APPROACH+(B.lineShift||0),FH-12-rear));
    r.y+=dy;for(const m of [...r.men,...r.crews]){m.y+=dy;if(m.py!=null)m.py+=dy}
  }
  // The deepest armies: horse at the far edge closes up rather than standing off the field.
  for(const r of B.regs)if(r.side===1){const over=8-Math.min(...r.men.map(m=>m.y));if(over>0){r.y+=over;for(const m of [...r.men,...r.crews]){m.y+=over;if(m.py!=null)m.py+=over}}}
  if(city){const men=B.regs.filter(r=>r.side===1).flatMap(r=>r.men);
    B.town=townPlan(o.city).filter(h=>!h.opt||!men.some(m=>m.x>h.x-9&&m.x<h.x+h.w+9&&m.y>h.y-7&&m.y<h.y+h.h+12));for(const h of B.town)h.hp=h.max=TOWN_HP[h.kind]||16;
    for(const m of men){clearOfHouses(B,m);m.px=m.x;m.py=m.y}for(const r of B.regs)for(const c of r.crews){c.x=c.gun.x+c.ox;c.y=c.gun.y+c.oy}}
  mountWalls(B);shelter(B);
  if(B.town)for(const r of B.regs)if(r.wallPost!=null)for(const m of r.men)if(!m.post){clearOfHouses(B,m);m.px=m.x;m.py=m.y}
  for(const r of B.regs){r.worn=r.gar?0:1-B.health[r.side]/100;if(r.worn&&r.type!=='gen'){r.fat=22*r.worn;r.mor-=10*r.worn}}
  if(o.trench&&!Wd)digTrench(B);
  B.start=[sideStr(B,0),sideStr(B,1)];
  return B;
}
const CROWD=330,crowdScale=n=>n>CROWD?Math.min(CROWD+(n-CROWD)*.18,520)/n:1;
function menOf(B,t,c){return c?Math.max(c,Math.round(c*MEN[t]*B.k)):0}
function addReg(B,side,type,gar,x,y,label){const r={id:B.nid++,side,type,gar,men:[],crews:[],n:0,n0:0,hp0:0,x,y,target:null,retarget:0,reload:.5+Math.random()*1.5,mode:'wait',mor:100,broken:false,fat:0,ord:null,forced:null,goal:null,dug:false,digT:0,hs:'ready',ht:0,label};B.regs.push(r);return r}
function addMan(B,r,ox,oy,rank,hp,role){const m={reg:r,ox,oy,x:r.x+ox,y:r.y+oy,px:r.x+ox,py:r.y+oy,gait:rank*.7+ox*.13,walk:0,hp,alive:true,rank,cd:Math.random()*2.5,role:role||''};r.men.push(m);r.n++;r.n0++;r.hp0+=hp;
  if(role==='officer')r.officer=m;else if(role==='flag')r.flagman=m;else if(role==='drum')r.drummer=m;else if(role==='sergeant')r.sergeant=m;return m}
function addGun(B,r,ox,oy){const gun=addMan(B,r,ox,oy,0,GUNHP);gun.crew=[];for(let i=0;i<3;i++){const c={reg:r,gun,role:'crew',alive:true,hp:1,ox:[-5.1,5.2,.4][i],oy:[.8,1.3,-2.1][i],x:gun.x+[-5.1,5.2,.4][i],y:gun.y+[.8,1.3,-2.1][i]};gun.crew.push(c);r.crews.push(c)}return gun}
function targets(r){return r.crews.length?r.men.concat(r.crews.filter(c=>c.alive&&c.gun.alive)):r.men}
function staff(B,r,back,w,depth,drum){addMan(B,r,0,-12*back,9,1,'officer');addMan(B,r,0,(depth+7)*back,9,1,'flag');if(drum){addMan(B,r,w/2+8,2*back,9,1,'drum');addMan(B,r,-w/2-8,depth*back,9,1,'sergeant')}}
// Room for a horse: from knee to knee, and from one rank to the next.
const HORSE_FILE=19.5,HORSE_RANK=25;
// Places for the guns: eight to a row at most, and every further row stands in the gaps of the one before it.
const GUN_ROW=8,GUN_DEEP=28;
const gunRows=n=>Math.ceil(n/GUN_ROW);
function gunPlaces(n,file){const R=gunRows(n),out=[];for(let k=0,left=n;k<R;k++){const c=Math.ceil(left/(R-k)),even=R>1&&n%R===0;left-=c;for(let i=0;i<c;i++)out.push([(i-(c-1)/2)*file+(even?(k%2?1:-1)*file/4:0),k])}return out}
function deploy(B,side,u,gar){
  const back=side===0?1:-1,wk=B.fortKind,front=side===0?(wk?400:385):(wk==='palisade'?150:wk?135:215);
  const bats=[];
  if(u.inf){const n=menOf(B,'inf',u.inf),nb=Math.min(8,u.inf,side===1&&B.fortKind?Math.ceil(n/32):8);for(let i=0;i<nb;i++)bats.push({t:'inf',n:Math.round(n*(i+1)/nb)-Math.round(n*i/nb),gar:false})}
  if(u.mil){const n=menOf(B,'mil',u.mil),nb=Math.min(3,u.mil,side===1&&B.fortKind?Math.ceil(n/32):3);for(let i=0;i<nb;i++)bats.push({t:'mil',n:Math.round(n*(i+1)/nb)-Math.round(n*i/nb),gar:false})}
  if(u.war){const n=menOf(B,'war',u.war),nb=Math.min(3,u.war,side===1&&B.fortKind?Math.ceil(n/32):3);for(let i=0;i<nb;i++)bats.push({t:'war',n:Math.round(n*(i+1)/nb)-Math.round(n*i/nb),gar:false})}
  if(gar&&gar.inf)bats.push({t:'inf',n:menOf(B,'inf',gar.inf),gar:true});
  if(gar&&gar.mil)bats.push({t:'mil',n:menOf(B,'mil',gar.mil),gar:true});
  const walledIn=side===1&&(wk==='fort'||wk==='palisade'),inCity=side===1&&!!B.city;
  const perRow=walledIn?Math.min(3,bats.length):Math.min(bats.length>12?4:3,bats.length),sp=walledIn?Math.min(48,140/Math.max(1,perRow)):Math.min(130,(inCity?262:390)/Math.max(1,perRow)),gap=walledIn?9.4:10.8,lanes=inCity||walledIn?12:30,rear=wk?30:38;
  const layout=b=>{const visualCols=Math.ceil(b.n/(b.n>40?4:3)),firingCols=Math.ceil(b.n/3),cols=walledIn?Math.min(7,visualCols):Math.min(visualCols,Math.max(3,Math.ceil(b.n/6),Math.floor((sp-lanes)/gap)));return{cols,firingCols,depth:(Math.ceil(b.n/cols)-1)*12}};
  const rowOffsets=[];let totalDepth=0,gunDepth=30,gunLane=99;
  for(let start=0;start<bats.length;start+=perRow){rowOffsets.push(totalDepth);totalDepth+=Math.max(56,...bats.slice(start,start+perRow).map(b=>layout(b).depth+rear))}
  // The park sits behind the first line and the horse behind the last; deep armies squeeze these lanes before leaving the field.
  const footDepth=totalDepth,guns=(u.art||0)+(u.how||0),rows=walledIn?0:gunRows(guns),deepGuns=Math.max(0,rows-1)*GUN_DEEP,park=walledIn?0:rows>1?38+deepGuns:(u.art?34:0)+(u.how?34:0),wings=walledIn?0:(u.cav||u.hus?52:0)+(u.cav&&u.hus?40:0),ext=inCity||!guns?0:Math.max(0,Math.min(64,totalDepth+park-268)),room=(inCity?118:side===1&&wk==='capital'?158:268)+ext;
  if(!walledIn){const squeeze=Math.max(0,Math.min(1,(room-totalDepth)/Math.max(1,park+(guns?0:wings)))),first=rowOffsets.length?(rowOffsets[1]??totalDepth):0,lane=park*squeeze;
    gunDepth=Math.max(30,first+Math.max(-14,Math.min(lane*.25,lane-deepGuns-30)));gunLane=lane;for(let i=1;i<rowOffsets.length;i++)rowOffsets[i]+=lane;totalDepth+=lane;
    if(side===1&&wk==='capital'&&totalDepth>room){const k=room/totalDepth;for(let i=1;i<rowOffsets.length;i++)rowOffsets[i]*=k;totalDepth=room;gunDepth*=k}}
  const horseDepth=Math.max(30,Math.min(totalDepth+6,room-30));
  // Keep ordinary deeper formations inside the field without moving either front past midfield.
  const lineFront=walledIn?front:side===0?Math.min(front,Math.max(340,FH-12-APPROACH-totalDepth)):wk==='capital'?196:Math.max(front,Math.min(280+ext,12+totalDepth+wings));
  // Deeper lines must not eat the ground between the armies.
  if(side===1&&!wk)B.lineShift=lineFront-Math.max(front,Math.min(280,12+footDepth));
  let ni=0,nm=0,nw=0;
  bats.forEach((b,i)=>{
    const row=Math.floor(i/perRow),inRow=Math.min(perRow,bats.length-row*perRow),col=i-row*perRow;
    const label=b.gar?(b.t==='mil'?'Town militia':'Garrison'):b.t==='mil'?`${ORDINAL(++nm)} Militia`:b.t==='war'?`${ORDINAL(++nw)} War band`:(ni++,`${ORDINAL(Math.ceil(ni/2))} Regiment, ${ni%2?'I':'II'} Bn`);
    const r=addReg(B,side,b.t,b.gar,200+(col-(inRow-1)/2)*sp,walledIn?(wk==='palisade'?168:160)-row*30:lineFront+rowOffsets[row]*back,label);r.row=row;
    // One look for every kind of unit. A hardened army changes: its infantry are grenadiers, its militia rangers.
    r.look=b.t;if(b.t==='inf'&&!b.gar&&B.gren[side]){r.gren=true;r.look='gren';r.label=label.replace('Regiment','Grenadiers')}
    else if(b.t==='mil'&&!b.gar&&B.gren[side]){r.ranger=true;r.look='ranger';r.label=label.replace('Militia','Rangers')}
    const {cols,firingCols}=layout(b),sx=Math.max(gap,Math.min(gap+1.2,(sp-lanes)/Math.max(1,cols))),F=Math.min(cols,b.n>36?7:b.n>24?6:5);
    for(let k=0;k<b.n;k++){const c=k%cols,rk=Math.floor(k/cols),m=addMan(B,r,(c-(cols-1)/2)*sx,rk*12*back,Math.floor(k/firingCols),1);m.l=[m.ox,m.oy];m.c=[((k%F)-(F-1)/2)*gap,(Math.floor(k/F)+1)*12*back]}
    if(b.t==='war')addMan(B,r,0,-12*back,9,1,'officer');else staff(B,r,back,cols*sx,Math.ceil(b.n/cols)*12,true);
    for(const m of r.men)if(m.role){m.l=[m.ox,m.oy];m.c=m.role==='officer'?[0,-10*back]:m.role==='flag'?[F*gap/2+6,2*12*back]:m.role==='sergeant'?[-(F*gap/2+6),Math.ceil(b.n/F)*12*back]:[-(F*gap/2+6),1*12*back]}
    r.form='line';r.formT=9;r.formSw=0;
  });
  const sq=(t,count,x,y,label)=>{const n=menOf(B,t,count),r=addReg(B,side,t,false,x,y,label),huge=n>60;const cols=Math.min(huge?8:inCity?6:7,Math.ceil(n/2)),file=huge?15:HORSE_FILE,deep=huge?18:HORSE_RANK;for(let k=0;k<n;k++){const c=k%cols,rk=Math.floor(k/cols);addMan(B,r,(c-(cols-1)/2)*file,rk*deep*back,rk,1)}staff(B,r,back,cols*file,Math.ceil(n/cols)*deep,false)};
  if(u.cav){const nb=Math.min(2,u.cav);for(let i=0;i<nb;i++)sq('cav',Math.round(u.cav*(i+1)/nb)-Math.round(u.cav*i/nb),walledIn?(i?235:165):inCity?(i?262:138):(i?330:70),walledIn?62:lineFront+horseDepth*back,`${ORDINAL(i+1)} Dragoons`)}
  if(u.hus)sq('hus',u.hus,walledIn||inCity?200:u.cav?200:70,walledIn?72:lineFront+(horseDepth+(u.cav?34:0))*back,'Hussars');
  // Field guns first, howitzers after them. The last row keeps its horses; the crews of the rows in front, or of guns packed too close, haul by hand.
  const open=side===0||!wk,file=open?38:26,spots=gunPlaces((u.art||0)+(u.how||0),file);
  const battery=(t,from,n,label,y)=>{const own=walledIn?Array.from({length:n},(_,i)=>[(i-(n-1)/2)*Math.min(file,250/n),0]):spots.slice(from,from+n),cx=walledIn?0:own.reduce((s,p)=>s+p[0],0)/n,top=own[0][1],r=addReg(B,side,t,false,200+cx,y+(walledIn?0:top*GUN_DEEP*back),label);
    for(const [x,k] of own)addGun(B,r,x-cx,(k-top)*GUN_DEEP*back).noTeam=!walledIn&&(k<rows-1||gunLane<24+deepGuns);
    const last=own.at(-1)[1]-top;addMan(B,r,last&&n%2===0?file/2:0,(last*GUN_DEEP+13)*back,9,1,'officer');return r};
  if(u.art)battery('art',0,u.art,'Battery',walledIn?185:lineFront+gunDepth*back);
  if(u.how)battery('how',u.art||0,u.how,'Howitzers',walledIn?front+80*back:lineFront+(gunDepth+(side===0&&rows===1?13:0))*back).hs=side===0?'limber':'ready';
  if(gar&&gar.art){const y=wk==='palisade'?212:wk==='capital'?203:196,r=addReg(B,side,'art',true,200,y,'Wall guns');for(let i=0;i<gar.art;i++)addGun(B,r,(i-(gar.art-1)/2)*44,0)}
  if(B.regs.some(r=>r.side===side)){const gi=B.gen[side],gr=addReg(B,side,'gen',false,200,walledIn?front+(side?-1:1)*95:lineFront+(horseDepth-4)*back,gi?`General ${gi.name}`:'Colonel');B.general[side]=addMan(B,gr,0,0,9,gi?3:2,'general');addMan(B,gr,-14,5*(side?-1:1),9,1,'aide');addMan(B,gr,14,5*(side?-1:1),9,1,'aide')}
}
function deployFortSupport(B,attempt=0){
  const occupied=[],regions={court:[140,260,62,195],left:[8,100,18,330],right:[300,392,18,330],front:[8,392,250,350],rear:[8,392,4,58]};
  const regs=B.regs.filter(r=>r.side===1).sort((a,b)=>(b.gar?2:0)-(a.gar?2:0)||Number(isHorse(a.type))-Number(isHorse(b.type)));
  for(const r of regs){
    if(!attempt&&isHorse(r.type)){const men=r.men.filter(m=>!m.role);men.forEach((m,i)=>{m.ox=(i%4-1.5)*HORSE_FILE;m.oy=-Math.floor(i/4)*HORSE_RANK});for(const m of r.men)if(m.role){m.ox=m.role==='flag'?HORSE_FILE*2:0;m.oy=m.role==='flag'?-Math.ceil(men.length/4)*HORSE_RANK:HORSE_RANK*.7}}
    if(!attempt&&isGun(r.type)){const guns=r.men.filter(m=>m.crew);guns.forEach((m,i)=>{m.ox=(i%Math.min(8,guns.length)-(Math.min(8,guns.length)-1)/2)*28;m.oy=-Math.floor(i/Math.min(8,guns.length))*26})}
    const pad=(isHorse(r.type)||r.type==='gen'?9:isGun(r.type)?9:6)*(r.displayScale||1),
      loX=Math.min(...r.men.map(m=>m.ox))-pad,hiX=Math.max(...r.men.map(m=>m.ox))+pad,
      loY=Math.min(...r.men.map(m=>m.oy))-pad,hiY=Math.max(...r.men.map(m=>m.oy))+pad;
    const lanes=isHorse(r.type)?['left','right','rear','front']:['court','left','right','rear','front'];let placed=false;
    for(const lane of lanes){const [l,h,t,b]=regions[lane];
      for(let y=b-hiY;y>=t-loY&&!placed;y-=3)for(let x=l-loX;x<=h-hiX&&!placed;x+=3){
        const box=[x+loX,x+hiX,y+loY,y+hiY];
        if(occupied.some(o=>box[0]<o[1]+3&&box[1]>o[0]-3&&box[2]<o[3]+3&&box[3]>o[2]-3))continue;
        r.x=x;r.y=y;r.outwork=lane!=='court';occupied.push(box);placed=true;
      }if(placed)break;
    }
    // Extreme custom armies shrink their tactical figures and spacing together;
    // never create invisible, unreachable off-field reserves.
    if(!placed){
      if(attempt>=24)throw new Error('Fort deployment exceeds battlefield capacity');
      for(const u of regs){u.displayScale=(u.displayScale||1)*.88;for(const m of u.men){m.ox*=.88;m.oy*=.88;if(m.l)m.l=m.l.map(v=>v*.88);if(m.c)m.c=m.c.map(v=>v*.88)}for(const c of u.crews){c.ox*=.88;c.oy*=.88}}
      return deployFortSupport(B,attempt+1);
    }
    for(const m of r.men){m.x=m.px=r.x+m.ox;m.y=m.py=r.y+m.oy}
    for(const c of r.crews){c.x=c.gun.x+c.ox;c.y=c.gun.y+c.oy}
  }
}
// ---- men on the walls ----
// Places along the walkway, in order round the wall, about a man's width apart. n points outward.
const STATION=6.3,CRENEL=10;
function wallStations(B){
  if(B.stations)return B.stations;const S=B.stations=[],k=B.fortKind,put=(x,y,nx,ny,gap=0)=>S.push({x,y,nx,ny,gap,i:segOf(B,x+nx*5,y+ny*5),at:S.length}),towers=k==='capital'?[[182,210,12],[218,210,12],[40,30,16],[360,30,16],[40,210,16],[360,210,16]]:k==='fort'?[[200,44,10]]:[[180,220,8],[220,220,8],[200,30,8]],free=(x,y)=>!towers.some(([a,c,q])=>Math.hypot(x-a,y-c)<q);
  if(k==='capital'){for(let x=60;x<=340;x+=CRENEL)if(free(x,206))put(x,205.5,0,1,1);for(let y=192;y>=46;y-=STATION)put(354.5,y,1,0);for(let x=342;x>=58;x-=STATION)put(x,34.5,0,-1);for(let y=46;y<=192;y+=STATION)put(45.5,y,-1,0)}
  else{const cy=k==='palisade'?125:120,at=a=>{let q=91;if(k==='fort'){let t=(a-Math.PI/2)/(Math.PI*2)*10;t-=Math.floor(t);q=Math.min(95,(80+29*Math.abs(1-2*t))*.94)}return[200+Math.cos(a)*q,cy+Math.sin(a)*q]};
    let last=null;for(let i=0;i<1440;i++){const a=i/1440*Math.PI*2-Math.PI,[x,y]=at(a);if(last&&Math.hypot(x-last[0],y-last[1])<STATION)continue;last=[x,y];if(free(x,y))put(x,y,Math.cos(a),Math.sin(a))}}
  return S}
const openStation=(B,r,s)=>B.seg[s.i]>0&&!B.regs.some(o=>o!==r&&o.n&&!o.broken&&(o.wallPost!=null&&o.wallAt?.includes(s.at)||o.gar&&isGun(o.type)&&o.men.some(m=>m.alive&&Math.hypot(m.x-s.x,m.y-s.y)<11)));
// Give every man his place: front rank at the parapet, the next close behind it; who finds no room waits below as a reserve.
function manStations(r,S,ranks,dest){
  const live=r.men.filter(m=>m.alive),plain=live.filter(m=>!m.role),lead=live.filter(m=>m.role),files=S.length,mid=S[files>>1],tx=-mid.ny,ty=mid.nx,dir=files>1&&(S[files-1].x-S[0].x)*tx+(S[files-1].y-S[0].y)*ty<0?-1:1,along=m=>(m.x*tx+m.y*ty)*dir;
  r.wallAt=S.map(s=>s.at);for(const m of r.men){m.wallOffset=[0,0];m.post=null}
  // The officer, colours, drummer and sergeant stand in the second rank.
  const order=[...plain.slice(0,files),...lead,...plain.slice(files)],seats=files*ranks;
  for(let q=0;q<order.length;q+=files){const row=order.slice(q,q+files).sort((a,c)=>along(a)-along(c)),rank=q/files;
    row.forEach((m,j)=>{const up=q+j<seats,s=S[row.length<files?Math.min(files-1,Math.round((j+.5)*files/row.length-.5)):j],gaps=S[0].gap,back=up?rank*(gaps?8:7.2):(gaps?28:26)+(rank-ranks)*8.6,step=gaps&&up&&rank%2?CRENEL/2*(s.x<200?-1:1):0;m.wallOffset=[s.x-s.nx*back+Math.abs(s.ny)*step-dest.x,s.y-s.ny*back+Math.abs(s.nx)*step-dest.y];m.post=up?s:null;m.edge0=up?back*Math.max(0,s.ny):0;m.beat=null})}
  // A few men of the second rank are on guard. Each walks a stretch of his own, and all turn at the same moment, so nobody runs into another.
  const second=live.filter(m=>m.post&&m.rank!=null&&!m.role&&order.indexOf(m)>=files),walkers=Math.min(second.length,Math.max(files>=5?1:0,Math.floor(files/7)));
  for(let k=0;k<walkers;k++){const lo=Math.round(k*files/walkers)+1,hi=Math.round((k+1)*files/walkers)-2;if(hi-lo<2)continue;const at=S[lo],m=second.filter(m=>m.beat==null).sort((a,c)=>Math.hypot(a.post.x-at.x,a.post.y-at.y)-Math.hypot(c.post.x-at.x,c.post.y-at.y))[0];if(m){m.beat=lo;m.beatTo=hi}}
  for(const m of r.men){m.ox=m.wallOffset[0];m.oy=m.wallOffset[1]}}
// At the start of a siege the foot inside already stand on the walls that face the enemy.
function mountWalls(B){
  if(!B.seg)return;const own=B.regs.filter(r=>r.side===1&&isFoot(r.type)&&r.n).sort((a,c)=>Number(!!a.outwork)-Number(!!c.outwork)||(a.row||0)-(c.row||0)||Math.abs(a.x-200)-Math.abs(c.x-200)),ranks=2,
    S=wallStations(B).filter(s=>s.ny>(B.fortKind==='capital'?.9:.12)&&openStation(B,null,s)).sort((a,c)=>a.x-c.x);
  // In a city several battalions share the wall: each has a part of its men up and the rest at the foot of the stairs.
  const share=B.fortKind==='capital'?Math.max(7,Math.floor(S.length/Math.max(1,Math.min(4,own.length)))):99;let room=S.length;const pick=[];for(const r of own){const need=Math.min(share,Math.ceil(r.n/ranks));if(room<Math.min(need,6))break;const f=Math.min(need,room);pick.push([r,f]);room-=f}
  if(!pick.length)return;pick.sort((a,c)=>a[0].x-c[0].x);const gap=Math.floor(room/(pick.length+1));let at=Math.floor((room-gap*(pick.length-1))/2);
  for(const [r,f]of pick){const mine=S.slice(at,at+f),mid=mine[f>>1],dest={x:mid.x-mid.nx*6,y:mid.y-mid.ny*6};at+=f+gap;
    r.wallPost=mid.i;r.wallDest=dest;r.wallEntry=null;r.autoPost=true;r.outwork=false;r.x=dest.x;r.y=dest.y;r.facing=Math.PI/2;r.form='line';r.forming=false;r.formT=9;manStations(r,mine,ranks,dest);
    for(const m of r.men){m.x=m.px=r.x+m.ox;m.y=m.py=r.y+m.oy;m.high=m.post?1:0}}}
// The rest of the garrison crouches close behind the front wall, shoulder to shoulder, with the guns and the horse in the yard behind.
const HUDDLE=8.6,HUDDLE_RANK=9.5;
function shelter(B){
  if(B.fortKind!=='capital')return;const foot=B.regs.filter(r=>r.side===1&&isFoot(r.type)&&r.n&&!r.gar&&r.wallPost==null).sort((a,c)=>Number(c.type==='inf')-Number(a.type==='inf')||a.x-c.x),wide=B.city?238:290,low=Math.min(196,...B.regs.filter(r=>r.wallPost!=null).flatMap(r=>r.men.filter(m=>m.y>150).map(m=>m.y)));let y=Math.min(183,low-13),back=y;
  const place=(r,x,y0)=>{r.x=x;r.y=y0;for(const m of [...r.men,...r.crews]){m.x=(m.gun?m.gun.x:x)+m.ox;m.y=(m.gun?m.gun.y:y0)+m.oy;if(B.city&&!m.gun)clearOfHouses(B,m);if(!m.gun){m.px=m.x;m.py=m.y}}};
  for(let i=0,row=0;i<foot.length;row++){const some=foot.slice(i,i+(row?2:3)).sort((a,c)=>a.x-c.x);i+=some.length;const lane=row?(wide-76)/2:wide/some.length;let deep=0;
    const plans=some.map(r=>{const men=r.men.filter(m=>!m.role),lead=r.men.filter(m=>m.role),cols=Math.max(2,Math.min(12,Math.floor((lane-6)/HUDDLE))),ranks=Math.ceil(men.length/cols);deep=Math.max(deep,ranks*HUDDLE_RANK);return{r,men,lead,cols,ranks}});
    if(y-deep<66)break;
    plans.forEach(({r,men,lead,cols,ranks},k)=>{const put=(m,c,rk,n)=>{m.l0=m.l;m.l=[m.ox,m.oy]=[(c-(n-1)/2)*HUDDLE,-rk*HUDDLE_RANK]};
      men.forEach((m,j)=>put(m,j%cols,Math.floor(j/cols),Math.min(cols,men.length-Math.floor(j/cols)*cols)));lead.forEach((m,j)=>put(m,j*1.4,ranks,lead.length*1.4-.4));
      r.sheltered={x:r.x,y:r.y};place(r,row?200+(k?1:-1)*(38+lane/2):200+(k-(some.length-1)/2)*lane,y)});
    back=y-deep;y=back-13}
  const horse=B.regs.filter(r=>r.side===1&&isHorse(r.type)&&r.n);for(const r of horse){const lead=Math.max(...r.men.map(m=>m.oy)),tail=Math.min(...r.men.map(m=>m.oy)),want=Math.min(r.y,back-24-lead);if(want+tail>44)place(r,r.x,want)}}
// The player may send the garrison out through the gate: whoever is told to go forward leaves his shelter behind the wall.
const sallies=(B,r)=>!!gateFor(B,r)&&['attack','advance','charge','flank','shoot'].includes(ordOf(B,r));
function leaveShelter(r,back){if(!r.sheltered)return;if(back&&r.wallPost==null&&!r.goal&&!r.broken){r.goal=r.sheltered;r.escort=true}r.sheltered=null;for(const m of r.men)if(m.l0){m.l=m.l0;delete m.l0}if(r.wallPost==null){r.forming=true;r.formT=0}}
// A man's height on the wall, from 0 on the ground to 1 on the walkway.
// The garrison is on its guard while the enemy is near or shot is striking; otherwise part of the second rank walks its beat along the wall.
function watchWalls(B,dt){if(!B.seg||(B.watchT=(B.watchT||0)-dt)>0)return;B.watchT=.5;const cy=B.fortKind==='palisade'?125:120,hp=B.seg.reduce((a,c)=>a+Math.max(0,c),0),n=B.regs.reduce((a,r)=>a+(r.side?r.n:0),0);
  if(B.watch0!=null&&(hp<B.watch0||n<B.watchN))B.hotT=B.t;B.watch0=hp;B.watchN=n;
  const near=B.regs.some(e=>e.side===0&&e.n&&!e.broken&&(B.fortKind==='capital'?Math.hypot(Math.max(0,Math.abs(e.x-200)-160),Math.max(0,Math.abs(e.y-120)-90)):Math.hypot(e.x-200,e.y-cy)-95)<235);
  B.alarm=near||B.t-(B.hotT??-99)<14}
// Where a guard is on his beat: along the places of his battalion and back, on the inner side of the walkway, with a halt at each end to look out.
function patrol(B,r,m){const A=r.wallAt,N=A.length,lo=m.beat,span=Math.min(N-1,m.beatTo)-lo,T=5*1.5,rest=3.2,cyc=2*(T+rest),t=B.t%cyc,k=t<T?t/T:t<T+rest?1:t<2*T+rest?1-(t-T-rest)/T:0,p=lo+k*span,i=Math.min(N-1,Math.floor(p)),f=p-i,a=B.stations[A[i]],b=B.stations[A[Math.min(N-1,i+1)]],back=B.fortKind==='capital'?16.5:13;
  // How far he is from the outer edge, towards the viewer's back: the picture needs it to draw him on top of the walkway.
  m.edge=back*Math.max(0,a.ny);
  return[a.x+(b.x-a.x)*f-(a.nx+(b.nx-a.nx)*f)*back-r.x,a.y+(b.y-a.y)*f-(a.ny+(b.ny-a.ny)*f)*back-r.y]}
function climb(B,r,m,dt){const s=m.post,up=s&&r.wallPost!=null&&B.seg[s.i]>0&&(m.patrol&&m.high>.9||Math.hypot(m.x-r.x-m.ox,m.y-r.y-m.oy)<7);m.high=clamp((m.high||0)+(up?1.3:-2.2)*dt,0,1)}
function leaveWallPost(r){
  if(r.wallPost==null)return;
  // Step back from the parapet, so that the new line has room in front of it.
  if(r.wallDest&&Math.hypot(r.x-r.wallDest.x,r.y-r.wallDest.y)<3){r.x-=Math.cos(r.facing)*9;r.y-=Math.sin(r.facing)*9}
  r.wallPost=null;r.wallEntry=null;r.wallDest=null;r.wallAt=null;r.autoPost=false;r.manualFace=false;
  if(r.ord==='garrison')r.ord='stand';r.forming=true;r.formT=0;
  for(const m of r.men){delete m.wallOffset;m.post=null;m.beat=null;m.patrol=false;const q=formationOffset(r,m.l);m.ox=q[0];m.oy=q[1]}
}
// Behind closed walls nobody presses against the stone: whoever has no place on the walkway waits under cover until there is a gap.
// The besieger's side of the same thing: an enemy behind closed walls cannot be reached yet.
const shutOut=(B,r,t)=>r.side===0&&!!B.seg&&!B.breaches.length&&!!t&&inside(B,t.x,t.y)&&!inside(B,r.x,r.y);
const shutIn=(B,r)=>r.side===1&&!!B.seg&&!B.breaches.length&&inside(B,r.x,r.y);
// Reserves climb up, one man at a time, into the places of the fallen; when a battalion has left the wall, another one takes over.
function feedWalls(B,dt){
  if(!B.seg||B.breaches.length||B.routing>=0||(B.feedT=(B.feedT||0)-dt)>0)return;B.feedT=BT.wallRelief;
  const free=B.regs.filter(r=>r.side===1&&isFoot(r.type)&&r.wallPost==null&&!r.gar&&r.n&&!r.broken&&!r.goal&&!r.forced&&!r.melee&&!r.moving&&(!r.ord||['ready','stand','hold'].includes(r.ord))&&shutIn(B,r));if(!free.length)return;
  const posts=B.regs.filter(r=>r.wallPost!=null&&r.n&&!r.broken);B.wallBats=Math.max(B.wallBats||0,posts.length);
  if(posts.length<B.wallBats){const r=free.sort((a,c)=>c.n-a.n)[0],ord=r.ord;if(r.n>9&&garrisonWalls(B,r)){r.ord=ord;r.formOrder=null;r.autoPost=true}return}
  for(const w of posts){if(!w.autoPost)continue;const gone=w.men.find(m=>!m.alive&&!m.role&&m.post&&B.seg[m.post.i]>0);if(!gone)continue;
    const from=free.filter(r=>r.type===w.type&&r.n>8).sort((a,c)=>Math.hypot(a.x-gone.post.x,a.y-gone.post.y)-Math.hypot(c.x-gone.post.x,c.y-gone.post.y))[0];if(!from)continue;
    const m=from.men.filter(m=>m.alive&&!m.role).sort((a,c)=>Math.hypot(a.x-gone.post.x,a.y-gone.post.y)-Math.hypot(c.x-gone.post.x,c.y-gone.post.y))[0];if(!m)continue;
    from.men.splice(from.men.indexOf(m),1);from.n--;from.n0--;from.hp0-=1;w.men.push(m);w.n++;w.n0++;w.hp0+=1;
    delete m.l0;Object.assign(m,{reg:w,beat:null,edge0:gone.edge0,rank:gone.rank,l:gone.l,c:gone.c,post:gone.post,wallOffset:gone.wallOffset,ox:gone.ox,oy:gone.oy,shotT:null});gone.post=null}}
function wallSlots(B,r){return !B.done&&B.routing<0&&B.seg&&r.side===1&&isFoot(r.type)&&r.n&&!r.broken?B.seg.map((hp,i)=>hp>0&&!B.regs.some(o=>o!==r&&o.n&&!o.broken&&o.wallPost===i)&&wallStations(B).some(s=>s.i===i&&openStation(B,r,s))?i:-1).filter(i=>i>=0):[]}
function garrisonWalls(B,r,facing=false){
  let slots=wallSlots(B,r);if(!slots.length)return false;
  const foes=B.regs.filter(e=>e.side===0&&e.n),enemy=foes.length?{x:foes.reduce((s,e)=>s+e.x,0)/foes.length,y:foes.reduce((s,e)=>s+e.y,0)/foes.length}:{x:200,y:600};
  // Asked for the side that faces the enemy: a place on the far wall would only take the men out of the fight.
  if(facing){const mx=200,my=B.fortKind==='capital'?120:B.fortKind==='palisade'?125:120,L=Math.hypot(enemy.x-mx,enemy.y-my)||1;slots=slots.filter(i=>{const p=segPoint(B,i);return B.fortKind==='capital'?(i<8?(enemy.y-210):i<16?(30-enemy.y):i<20?(40-enemy.x):(enemy.x-360))>0:((p.x-mx)*(enemy.x-mx)+(p.y-my)*(enemy.y-my))/L/Math.hypot(p.x-mx,p.y-my)>.3});if(!slots.length)return false}
  const i=slots.sort((a,b)=>{const p=segPoint(B,a),q=segPoint(B,b);return Math.hypot(p.x-enemy.x,p.y-enemy.y)-Math.hypot(q.x-enemy.x,q.y-enemy.y)})[0],p=segPoint(B,i);
  let nx,ny;if(B.fortKind==='capital'){[nx,ny]=i<8?[0,1]:i<16?[0,-1]:i<20?[-1,0]:[1,0]}else{const cy=B.fortKind==='palisade'?125:120,d=Math.hypot(p.x-200,p.y-cy);nx=(p.x-200)/d;ny=(p.y-cy)/d}
  const dest={x:p.x-nx*12,y:p.y-ny*12};
  r.wallPost=i;r.wallDest=dest;r.wallEntry=null;
  if(!inside(B,r.x,r.y)){const entry=B.seg.map((_,j)=>segPoint(B,j)).sort((a,b)=>Math.hypot(a.x-r.x,a.y-r.y)-Math.hypot(b.x-r.x,b.y-r.y))[0];r.wallEntry={x:entry.x+(200-entry.x)*.12,y:entry.y+((B.fortKind==='palisade'?125:120)-entry.y)*.12}}
  r.ord='garrison';r.goal=null;r.forced=null;r.focusMan=null;r.manualFace=true;r.facing=Math.atan2(ny,nx);r.form=r.formOrder='line';r.forming=true;r.formT=0;r.dug=false;r.bayonet=false;
  // Spread out from the middle of that section, as far as the wall stands and nobody else is there.
  const all=wallStations(B),N=all.length,ranks=2,want=Math.ceil(r.n/ranks),start=all.filter(s=>s.i===i&&openStation(B,r,s)).sort((a,c)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(c.x-p.x,c.y-p.y))[0],mine=[start];let lo=start.at,hi=start.at,L=true,H=true;
  const next=(k,from)=>{const s=all[(k+N)%N];return !mine.includes(s)&&openStation(B,r,s)&&Math.hypot(s.x-all[(from+N)%N].x,s.y-all[(from+N)%N].y)<34?s:null};
  while(mine.length<want&&(L||H)){if(H){const s=next(hi+1,hi);if(s){mine.push(s);hi++}else H=false}if(L&&mine.length<want){const s=next(lo-1,lo);if(s){mine.unshift(s);lo--}else L=false}}
  manStations(r,mine,ranks,dest);r.autoPost=false;
  return true;
}
function marchToWall(B,r,dt){
  if(r.wallPost==null)return false;
  if(B.seg[r.wallPost]<=0||r.broken||B.routing===r.side){leaveWallPost(r);return false}
  // Men on the walls stay there until a gap opens close by, the enemy is inside, or they get another order.
  if(r.autoPost&&(r.goal||r.forced||r.ord&&!['ready','stand','hold','garrison'].includes(r.ord))){leaveWallPost(r);return false}
  if(r.autoPost&&!['ready','stand'].includes(ordOf(B,r))&&B.breaches.length&&(B.breaches.some(q=>Math.hypot(q.x-r.x,q.y-r.y)<75&&B.regs.some(e=>e.side===0&&e.n&&!e.broken&&!isGun(e.type)&&Math.hypot(e.x-q.x,e.y-q.y)<62))||B.regs.some(e=>e.side===0&&e.n&&!e.broken&&inside(B,e.x,e.y)))){leaveWallPost(r);return false}
  const d=r.wallDest;if(Math.hypot(r.x-d.x,r.y-d.y)>1){moveToward(B,r,d.x,d.y,BT.infSpeed,dt,.5);return true}
  return false;
}
function terrainCover(B,r){
  if(B.terrain==='hills'&&((r.x-200)/190)**2+((r.y-205)/82)**2<=1)return .85;
  if(B.groves?.some(([x,y,rx,ry])=>((r.x-x)/rx)**2+((r.y-y)/ry)**2<=1))return .8;
  return 1;
}
function frontVector(r){const a=r.facing??(r.side===0?-Math.PI/2:Math.PI/2);return{x:Math.cos(a),y:Math.sin(a)}}
function formationOffset(r,q){const a=(r.facing??(r.side===0?-Math.PI/2:Math.PI/2))-(r.side===0?-Math.PI/2:Math.PI/2),c=Math.cos(a),s=Math.sin(a);return[q[0]*c-q[1]*s,q[0]*s+q[1]*c]}
function faceFormation(r,x,y,manual=true){
  if(!isFoot(r.type)||r.broken||r.routing||Math.hypot(x-r.x,y-r.y)<1)return false;
  leaveWallPost(r);r.manualFace=manual;r.facing=Math.atan2(y-r.y,x-r.x);r.goal=null;r.forced=null;r.ord='stand';r.dug=false;r.digT=0;
  r.formT=0;r.forming=true;r.formProgress=0;
  for(const m of r.men){const q=formationOffset(r,r.form==='column'?m.c:m.l);m.ox=q[0];m.oy=q[1]}return true;
}
function inFireArc(r,t){if(r.square)return true;const f=frontVector(r),d=Math.hypot(t.x-r.x,t.y-r.y)||1;return ((t.x-r.x)*f.x+(t.y-r.y)*f.y)/d>=.25}
function operational(m){return m.alive&&(!m.crew||m.crew.some(c=>c.alive))}
function battleEvent(B,text){B.events.push(text);if(B.fx)B.fx.banner(text)}
const sideName=s=>s?'Defenders':'Attackers';
const formationName=r=>`${sideName(r.side)} · ${r.label}`;
function battleInsight(B,key,text,weight=1){
  if(B.insightKeys.has(key))return;B.insightKeys.add(key);B.insights.push({key,text,weight,t:B.t});
  // On-field notices stay short; the full reason is kept for the battle report.
  if(weight>=3)battleEvent(B,text.split(':')[0].replace(/^(Attackers|Defenders) · /,''));
}
function recordHit(B,m,source){
  if(!source)return;const r=m.reg,a=source.reg;
  if(a){a.hits=(a.hits||0)+1;if(source.flank>1){a.flankHits=(a.flankHits||0)+1;
    battleInsight(B,`flank-${a.id}-${r.id}`,`${formationName(a)} hit ${r.label} ${source.flank>2?'with a flanking charge':'from the '+(source.flank>=2?'rear':'flank')}: ×${source.flank} attack effect and morale shock from casualties.`,4)}}
  if(a&&B.routing<0){const k=source.kind==='melee'?(isHorse(a.type)?'horse':'bayonet'):source.kind,t=B.tally[r.side];t.all++;t[k]=(t[k]||0)+1;if(source.flank>1)t.flank++;if(isGun(r.type)){t.guns=t.guns||{};t.guns[k]=(t.guns[k]||0)+1}}
  r.hitBy=r.hitBy||{};r.hitBy[source.kind]=(r.hitBy[source.kind]||0)+1;
}
// What decided this battle, strongest cause first. Every cause is measured, and compared with how common it is in any battle,
// so ordinary musket fire is named only when nothing else stood out.
function battleCauses(B,names=['the attackers','the defenders']){
  if(B.loser==null)return[];
  const l=B.loser,w=1-l,L=names[l],W=names[w],t=B.tally[l],n=Math.max(1,t.all),out=[],add=(key,score,text)=>{if(score>0)out.push({key,score,text:text[0].toUpperCase()+text.slice(1)})},share=k=>(t[k]||0)/n;
  const own=B.regs.filter(r=>r.side===l&&r.type!=='gen'),at=B.end||{t:B.t,ran:own.filter(r=>r.broken).length},clock=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  if(/your retreat order/.test(B.endReason))return[{key:'order',score:9,text:'You gave the order to retreat, and the army left the field'}];
  if(B.t>BT.limit)add('dusk',9,`night fell, and ${W} still held the field`);
  if(B.fortKind&&l===0){
    if(/lost their guns/.test(B.endReason)){const g=Object.entries(t.guns||{}).sort((x,y)=>y[1]-x[1])[0]?.[0];
      add('guns-'+(g||'none'),8,g==='horse'?`the cavalry of ${W} rode down the siege guns, and the walls held`:g==='musket'?`muskets shot down the crews of the siege guns, and the walls held`:g==='bayonet'?`${W} came out and took the siege guns with the bayonet`:g?`the cannons of ${W} silenced the siege guns, and the walls held`:`${L} had no guns left to break the walls`)}
    else if(!B.breaches.length)add('walls',4,`the walls held, and ${L} never got in`);
    else add('breach',2.2,`${L} opened the wall, but could not get through the gap`);
  }
  if(B.fortKind&&l===1&&B.breaches.length)add('storm',1.5+2*Math.max(0,share('bayonet')-.45),`the wall broke at ${clock(B.breaches[0].t??0)}, and ${W} stormed in`);
  if(B.genFell?.[l]!=null)add('general',3.4-Math.max(0,at.t-B.genFell[l])/20,`${L} lost heart when their general fell`);
  const s0=B.start[l]||1,s1=B.start[w]||1;
  if(s1>s0*1.7)add('numbers',1+Math.min(2,(s1/s0-1.7)),`${W} had far more troops`);
  if(s0>s1*1.25)add('odds',1.2+Math.min(1.6,(s0/s1-1.25)*2),`${W} won with fewer troops`);
  if(own.length>1)add('ran',at.ran/own.length>=.5?at.ran/own.length*1.75:0,`${at.ran} of the ${own.length} units of ${L} ran before they were beaten down`);
  add('flank',t.flank/n>=.2?t.flank/n*4:0,`${W} struck from the side and from behind`);
  add('horse',share('horse')>=.16?share('horse')*4.2:0,`the cavalry of ${W} rode ${L} down`);
  add('canister',share('canister')>=.14?share('canister')*5:0,`${L} walked into cannon fire at close range`);
  add('cannon',share('roundshot')>=.16?share('roundshot')*4.6:0,`the cannons of ${W} broke the ranks from afar`);
  add('shell',share('shell')>=.14?share('shell')*4.8:0,`howitzer shells tore ${L} apart`);
  add('bayonet',share('bayonet')>=.4?share('bayonet')*1.9:0,`${W} won the fight with the bayonet`);
  add('musket',share('musket')*1.35,`${W} shot better, volley after volley`);
  // The second reason must add something: not the same arm twice, and nothing weak.
  out.sort((x,y)=>y.score-x.score);const [a,...rest]=out;return a?[a,...rest.filter(x=>x.score>=.9&&!a.key.endsWith('-'+x.key)&&!(a.key.startsWith('guns')&&x.key==='breach'))]:[];
}
function battleExplanation(B){
  const lines=[battleCauses(B)[0]?.text||B.endReason||'The battle is still in progress.'];
  const relevance=x=>x.weight+(B.loser!=null&&x.text.startsWith(sideName(B.loser)+' ·')&&/^(general|break|officer|flag|fatigue|crew)-/.test(x.key)?3:0);
  const categories=new Set(),key=B.insights.slice().sort((a,b)=>relevance(b)-relevance(a)||a.t-b.t).filter(x=>{const k=x.key.split('-')[0];if(categories.has(k))return false;categories.add(k);return true}).slice(0,4);
  for(const x of key)lines.push(`${Math.floor(x.t/60)}:${String(Math.floor(x.t%60)).padStart(2,'0')} · ${x.text}`);
  for(const side of[0,1]){
    const rs=B.regs.filter(r=>r.side===side),blocked=rs.slice().sort((a,b)=>(b.maskedSeconds||0)-(a.maskedSeconds||0))[0];
    const flank=rs.reduce((n,r)=>n+(r.flankHits||0),0);
    if(flank)lines.push(`${sideName(side)} landed ${flank} damaging flank/rear hits.`);
    if(blocked?.maskedSeconds>=5)lines.push(`${formationName(blocked)} spent ${Math.round(blocked.maskedSeconds)} seconds unable to fire because friendly troops were ahead. Move reserves sideways to open a firing line.`);
  }
  return lines;
}
function battleAdvice(B,r){
  const out=[],tg=r.target,d=tg?Math.hypot(tg.x-r.x,tg.y-r.y):Infinity;
  if(r.broken)return ['Routing: morale fell below 8. A nearby commander helps recovery; the formation rallies above 45.'];
  if(drumming(B,r))out.push(`The drums roll: +${DRUM.still} morale/sec standing, +${DRUM.moving} on the move.`);else if(lineBeat(B,r))out.push(`The drums beat the step: +${DRUM.line} morale/sec.`);

  if(fixingBayonets(B,r))out.push(`Fixing bayonets · ${Math.ceil(r.fixUntil-B.t)}s: halted, no firing.`);
  else if(r.bayonetsFixed)out.push(bayonetBraced(B,r)?'Bayonets fixed: +25% melee effect; braced line takes 40% fewer frontal cavalry melee hits. Flanks remain exposed.':'Bayonets fixed: +25% melee effect. Hold a steady line with morale 30+ to brace against frontal cavalry.');
  if(terrainCover(B,r)<1)out.push(`Terrain cover: incoming hit probability ×${terrainCover(B,r)} at this position, for either army.`);
  if(r.facing!=null&&!inFireArc(r,tg||r))out.push('Target outside the front firing arc. Use Face toward… to turn the line.');
  if(r.outwork&&!inside(B,r.x,r.y))out.push('Supporting troops deployed outside the small fort; wall cover applies only inside.');
  if(r.forming)out.push(`Forming ${r.form}: ${Math.round((r.formProgress||0)*100)}% in place. Muskets wait until the ranks are ready.`);
  if(ordOf(B,r)==='ready')out.push('Fire when ready: hold position, form a line, and fire on a clear target in range after reloading.');
  if(r.atWall)out.push('Blocked by intact walls: open a breach with guns, then move through it.');
  if(r.melee)out.push('In melee: troops cannot rest until they disengage.');
  else if(isFoot(r.type)&&tg&&d<=firingRange(r)&&masked(B,r,tg))out.push('Cannot fire: a friendly formation is ahead. Move the reserve sideways for a clear shot.');
  if(isFoot(r.type)&&r.form==='column')out.push('Marching in column: muskets cannot fire until the formation deploys into line.');
  if(r.worn>=.2)out.push(`Tired from earlier battles: fights ${Math.round(20*r.worn)}% weaker. The army recovers when it rests on the map.`);
  if(r.fat>=40)out.push(`Fatigue ${Math.round(r.fat)}: fighting efficiency −${Math.round(r.fat*.4)}%, speed −${Math.round(r.fat*.3)}%. Rest out of melee to recover.`);
  if(r.mor<30)out.push('Wavering: fighting efficiency is reduced by 40%. Rally nearby or withdraw toward the commander.');
  if(r.wallPost!=null)out.unshift(r.moving?'Moving into a wall position; fire resumes when the ranks settle.':'Garrisoning an intact wall section. The ranks face outward and hold position. New movement or combat orders leave this post.');
  if(r.dug)out.push('Dug in: incoming hit probability ×0.65. Moving or melee removes this cover.');
  if(r.sergeant&&!r.sergeant.alive)out.push('Sergeant lost: −8 morale at the loss and 15% slower reloading.');
  if(personnelTarget(r))out.unshift(`Targeting ${PERSONNEL[r.focusMan.role]} in ${r.focusMan.reg.label}. Aimed musket fire trades 25% hit chance for priority on that figure; range and cover still apply.`);
  if(r.officer&&!r.officer.alive)out.push('Officer lost: this formation fights about 22% less effectively.');
  if(r.flagman&&!r.flagman.alive)out.push('Colours lost: −15 morale at the loss and no flag recovery.');
  if(riverSlow(B,r)<1)out.push('Crossing the river: movement speed ×0.45.');
  if(r.type==='how'&&r.hs!=='ready')out.push(r.hs==='deploy'?`Unlimbering: ${Math.ceil(r.ht)} simulation seconds until ready.`:'Howitzers must unlimber before firing.');
  if(huntsGuns(B,r)&&gunsNote(B,[r]))out.unshift(gunsNote(B,[r])+'.');
  if(isGun(r.type)&&!r.men.some(m=>m.crew&&operational(m)))out.push('No active gun crews remain. This battery cannot fire.');
  if(isGun(r.type)&&r.men.some(m=>m.crew&&operational(m)&&m.crew.filter(c=>c.alive).length<3))out.push('Gun crew losses slow reloading.');
  if(tg&&isFoot(r.type)&&d>firingRange(r)&&!r.melee)out.push('Target is beyond musket range. Advance or wait for the enemy to approach.');
  if(tg&&r.forced)out.push(`Attack order: ${tg.label}.`);
  if(r.goal)out.push('Moving to the marked destination; the formation will hold when it arrives.');
  if(r.drummer&&!drumming(B,r))out.push(r.drummer.alive?`Drummer: +0.8 morale/sec. He beats a rally by himself below ${DRUM.low} morale.`:'Drummer lost: no more drum support.');
  return out.length?out:['Ready. Select a target or position; pause whenever you need time to plan.'];
}
// Fixing is a preparation action; the attached bayonets persist through later orders.
function fixingBayonets(B,r){return !!(r.fixUntil>B.t&&!r.broken&&B.routing!==r.side)}
function canFixBayonets(B,r){return !!(isFoot(r.type)&&r.n&&!r.bayonetsFixed&&!r.fixUntil&&!r.broken&&!r.melee&&!B.done&&B.routing<0&&!B.regs.some(e=>e.side!==r.side&&e.n&&Math.hypot(e.x-r.x,e.y-r.y)<28))}
function fixBayonets(B,r,hold=true){
  if(!canFixBayonets(B,r))return false;
  orderFormation(r,'line');r.goal=null;r.bayonet=false;r.fixUntil=B.t+3;r.fixStarted=B.t;r.forced=null;if(hold)r.ord='stand';
  battleEvent(B,`${r.label}: fix bayonets — halt and cease fire for 3 seconds.`);return true;
}
function bayonetBraced(B,r){return !!(isFoot(r.type)&&r.bayonetsFixed&&!r.broken&&B.routing!==r.side&&r.mor>=30&&r.form==='line'&&!r.forming&&r.formT>=2.6&&!r.goal&&!r.moving&&['stand','hold','ready','dig'].includes(ordOf(B,r)))}
function bayonetMeleeFactor(B,a,b){return (isFoot(a.type)&&a.bayonetsFixed?1.25:1)*(isHorse(a.type)&&bayonetBraced(B,b)&&flankMult(a,b)===1?b.square?SQUARE.horse:.6:1)}
// The drums start by themselves: a roll when the men lose heart, and a steady beat for a line that advances. Nobody halts or stops firing for it.
const DRUM={low:45,high:54,still:1.5,moving:.7,line:.35};
function drumming(B,r){return !!(r.drummer?.alive&&!r.broken&&B.routing!==r.side&&r.roll)}
function lineBeat(B,r){return !!(r.drummer?.alive&&isFoot(r.type)&&!r.broken&&!r.melee&&B.routing<0&&r.formOrder==='line'&&!r.goal&&ordOf(B,r)==='advance'&&r.form==='line')}
function drums(B,r,dt){
  if(!r.drummer)return;const able=r.drummer.alive&&r.n&&!r.broken&&B.routing<0&&!B.done;
  if(r.roll&&(!able||r.mor>=DRUM.high)){if(r.drumGained>=4)battleInsight(B,`drumrally-${r.id}-${Math.floor(B.t)}`,`${formationName(r)} took heart: the drums gave back ${Math.round(r.drumGained)} morale.`,2);r.roll=false}
  else if(!r.roll&&able&&r.mor<DRUM.low){r.roll=true;r.drumGained=0}
  const gain=r.roll?(r.stillT>.5&&!r.melee?DRUM.still:DRUM.moving):lineBeat(B,r)?DRUM.line:0;
  if(gain&&able){const g=Math.min(100-r.mor,gain*dt);r.mor+=g;if(r.roll)r.drumGained+=g}
}
function sideStr(B,s){let v=0;for(const r of B.regs)if(r.side===s&&r.type!=='gen'&&!r.broken)for(const m of r.men)if(operational(m))v+=m.hp*HPW[r.type];return v}
function rndAlive(r){if(!r||!r.n)return null;let pool=targets(r);if(isGun(r.type)&&!silent(r))pool=pool.filter(m=>m.role||operational(m));for(let k=0;k<6;k++){const m=pool[(Math.random()*pool.length)|0];if(m.alive)return m}return pool.find(m=>m.alive)||null}
// Personnel orders select a real figure; ordinary range, cover and attack gates still apply.
const PERSONNEL={general:'General'};
function personnelTarget(r){const m=r.focusMan;return m?.alive&&m.reg.side!==r.side&&r.forced===m.reg?m:null}
function personnelOptions(B,r,role){return B.regs.filter(e=>e.side!==r.side&&e.n).flatMap(e=>e.men.filter(m=>m.alive&&m.role===role)).sort((a,b)=>Number(b.reg===r.forced)-Number(a.reg===r.forced)||Math.hypot(a.x-r.x,a.y-r.y)-Math.hypot(b.x-r.x,b.y-r.y))}
function orderPersonnel(B,r,role){
  if(B.done||B.routing>=0||!r.n||r.broken||r.type==='gen'||!PERSONNEL[role])return false;
  const m=personnelOptions(B,r,role)[0];if(!m)return false;leaveWallPost(r);
  r.wallTarget=r.houseTarget=r.gap=null;r.focusMan=m;r.forced=m.reg;r.target=m.reg;r.retarget=0;r.goal=null;r.manualFace=false;r.dug=false;r.flanked=false;r.flankPoint=null;
  r.ord=isGun(r.type)?'fire':isHorse(r.type)?'shoot':'advance';return true;
}
function attackVictim(B,r,tg,range,meleeAttack=false){
  const m=personnelTarget(r);if(!m||m.reg!==tg)return rndAlive(tg);
  const reachable=v=>v.alive&&Math.hypot(v.x-r.x,v.y-r.y)<=range&&(meleeAttack||inFireArc(r,v)&&!masked(B,r,v));
  if(reachable(m)&&Math.random()<.35)return m;
  const pool=targets(tg).filter(reachable);return pool.length?pool[(Math.random()*pool.length)|0]:null;
}
// At close range the men in front fall first, those right before the muskets.
function frontMan(B,r,tg,range,from){if(personnelTarget(r))return attackVictim(B,r,tg,range);let best=null,bd=1e9;const crews=isGun(tg.type)?tg.crews.filter(c=>c.alive):[];for(let k=0;k<4;k++){const v=crews.length?crews[Math.random()*crews.length|0]:rndAlive(tg);if(!v)return null;const d=Math.hypot(v.x-from.x,v.y-from.y);if(d<bd){bd=d;best=v}}return best}
function genInfo(B,side){const g=B.general[side],gi=B.gen[side];return{m:g,lvl:gi?gi.lvl:0,rad:gi?150+10*gi.lvl:100,rec:gi?1+.2*gi.lvl:.6}}
function inAura(B,r){const G=genInfo(B,r.side);return G.m&&G.m.alive&&Math.hypot(G.m.x-r.x,G.m.y-r.y)<G.rad?G:null}
// Grenadiers: an army that has seen many battles. They shoot and fight better and lose heart more slowly; their muskets reach no farther.
const GREN={fight:1.1,heart:.84};
// Rangers: militia who have learned the trade. Good shots and calm men of the woods, still no match for a line of infantry in the open.
const RANGER={near:70,close:36,shock:5,heart:1.05};
function eff(B,r){const G=inAura(B,r);return(r.gren?GREN.fight:1)*(r.type==='war'?terrainCover(B,r)===.8?1.18:.86:1)*(r.officer?(r.officer.alive?1.1:.86):1)*(r.mor<30?.6:1)*(1-r.fat*.004)*(1-.14*(r.worn||0))*(G&&G.lvl?1+.04*G.lvl:1)}
function kill(B,m,shock,source){if(!m.alive)return;m.hitT=B.t;const sx=source?.x??source?.reg?.x??m.x,sy=source?.y??source?.reg?.y??(m.y+(m.reg.side?-10:10)),hd=Math.hypot(m.x-sx,m.y-sy)||1;m.hitDX=(m.x-sx)/hd;m.hitDY=(m.y-sy)/hd;recordHit(B,m,source);if(m.role==='crew'){m.alive=false;if(!m.gun.crew.some(c=>c.alive))battleInsight(B,`crew-${m.reg.id}`,`${formationName(m.reg)} lost a gun's last crew member: that gun can no longer fire.`,3);if(B.fx?.crewDeath)B.fx.crewDeath(m,source);return}m.hp--;if(m.hp>0){if(B.fx&&isGun(m.reg.type))B.fx.spark(m.x,m.y);return}m.alive=false;const r=m.reg;r.n--;if(B.fx){B.fx.death(m,source)}if(m.crew)for(const c of m.crew)if(c.alive)kill(B,c,shock,{...source,kind:'shell',x:m.x,y:m.y});
  if(r.type==='gen'&&m.role!=='general')return;
  if(r.type==='gen'){const gi=B.gen[r.side];for(const o of B.regs)if(o.side===r.side)o.mor-=(gi?25:12)*(unhurt(o)?.35:1);if(B.routing<0)(B.genFell=B.genFell||[null,null])[r.side]=B.t;if(gi)B.genDied[r.side]=true;battleInsight(B,`general-${r.side}`,`${formationName(r)} fell: every friendly formation lost ${gi?25:12} morale and its commander support.`,5);return}
  r.mor-=(r.gren?GREN.heart:1)*(isFoot(r.type)?perk(B,r,'firm',.84):1)*108/Math.max(1,r.n0)*(r.flagman&&r.flagman.alive?.85:1)*(r.gar?.6:1)*(r.type==='mil'?r.ranger?RANGER.heart:r.trap>B.t?1.1:1.5:1)*(r.dug?.8:1)*(shock||1);
  if(m.role==='flag'){r.mor-=15;r.flagFell=B.t;battleInsight(B,`flag-${r.id}`,`${formationName(r)} lost its colours: −15 morale and the flag lies on the ground.`,3)}
  else if(m.role==='officer'){r.mor-=12;battleInsight(B,`officer-${r.id}`,`${formationName(r)} lost its officer: −12 morale and about 22% less effective fighting.`,3)}
  else if(m.role==='sergeant'){r.mor-=8;battleInsight(B,`sergeant-${r.id}`,`${formationName(r)} lost its sergeant: −8 morale and 15% slower reloading.`,3)}
  else if(m.role==='drum'){r.mor-=5;battleInsight(B,`drum-${r.id}`,`${formationName(r)} lost its drummer: −5 morale, drum support stopped.`,3)}}
// A fallen flag does not lie there for long: the man beside it picks it up, twice at most.
function raiseFlag(B,r){r.flagFell=null;const old=r.flagman;if(!old||old.alive||r.broken||r.routing||r.n<4||(r.flagsUp||0)>1)return false;
  const m=r.men.filter(m=>m.alive&&!m.role&&m.post==null).sort((a,b)=>Math.hypot(a.x-old.x,a.y-old.y)-Math.hypot(b.x-old.x,b.y-old.y))[0];if(!m)return false;
  r.flagsUp=(r.flagsUp||0)+1;m.role='flag';m.raisedT=B.t;r.flagman=m;r.mor=Math.min(100,r.mor+8);battleInsight(B,`flagup-${r.id}`,`A soldier of ${formationName(r)} picked up the fallen flag: +8 morale.`,2);if(B.fx?.flagUp)B.fx.flagUp(m,old,r);return true}
// Trenches dug in time of peace: an earth bank with baskets and stakes in front of the first line of the defenders.
function digTrench(B){
  const foot=B.regs.filter(r=>r.side===1&&isFoot(r.type));if(!foot.length)return;const front=Math.max(...foot.map(r=>r.y)),line=foot.filter(r=>front-r.y<30).flatMap(r=>r.men);
  B.trench={y:front+8,x0:Math.max(6,Math.min(...line.map(m=>m.x))-12),x1:Math.min(FW-6,Math.max(...line.map(m=>m.x))+12)};B.orders[1].foot='stand'}
const inTrench=(B,r)=>!!B.trench&&r.side===1&&isFoot(r.type)&&!r.moving&&!r.broken&&r.x>B.trench.x0-8&&r.x<B.trench.x1+8&&r.y<B.trench.y+3&&r.y>B.trench.y-26;
function cover(B,r,shell){
  let c=terrainCover(B,r);if(r.side===1&&!B.fortKind)c*=.95; // the defenders chose this ground
  if(r.side!==1&&isHorse(r.type)&&r.mode==='charge')c*=.8;
  if(isHorse(r.type)&&ordOf(B,r)==='flank')c*=r.flanked?.7:.55;
  if(inTrench(B,r))c*=.85;else if(r.dug)c*=.65;
  // Besiegers dig their guns in behind earth baskets.
  if(B.fortKind&&r.side===0&&isGun(r.type))c*=.6;
  if(r.trap>B.t)c*=.8;
  if(r.lured>B.t)c*=1.5; // running after a beaten enemy, without order
  if(r.type==='war'&&terrainCover(B,r)===.8)c*=.75;
  if(r.type==='mil'&&(r.dug||terrainCover(B,r)===.8||B.fortKind&&inside(B,r.x,r.y)))c*=.8;
  if(!shell&&B.cover&&inside(B,r.x,r.y))c*=B.cover+(1-B.cover)*(1-B.wallHp/(B.wallMax||1));
  if(r.wallPost!=null&&!r.moving&&!(B.fortKind==='capital'&&nearBreach(B,r.x,r.y,RUIN)))c*=BT.wallCover[B.fortKind];
  return c;
}
// attacks that land on a unit's side or rear hit harder and shake morale more
// How much a man's own place protects him from shot and shell. A whole parapet covers him well, a battered one less;
// beside a gap there is nothing left to hide behind, and the broken stone flies about as splinters.
const RUIN=30;
const inRuin=(B,m)=>B.breaches.length>0&&m.reg?.side===1&&nearBreach(B,m.x,m.y,RUIN);
function shotChance(B,r,m,p,c){
  if(r.square)p*=SQUARE.ball; // packed close together
  if(r.side===1&&inRuin(B,m))return p*Math.max(1.15,c);
  if(m.high>.5){const left=m.post&&B.seg?B.seg[m.post.i]/B.segHp:1;return p*c*(BT.parapet+(1-BT.parapet)*.7*(1-left))}
  return p*c*(r.sheltered?BT.huddle:1)}
function flankMult(a,t){
  if(t.square&&t.formT>1.5)return 1;
  const f=frontVector(t),dx=a.x-t.x,dy=a.y-t.y,L=Math.hypot(dx,dy)||1,c=(dx*f.x+dy*f.y)/L;
  return c>.5?1:c>-.3?1.5:2;
}
function changeFormation(r,form){
  if(!isFoot(r.type)||!['line','column'].includes(form))return;
  if(r.form!==form||r.men.some(m=>{const q=formationOffset(r,m[form==='line'?'l':'c']);return m.alive&&Math.hypot(m.x-r.x-q[0],m.y-r.y-q[1])>4})){
    r.form=form;r.formT=0;r.formSw=0;r.forming=true;r.formProgress=0;
  }
  for(const m of r.men){const q=formationOffset(r,form==='line'?m.l:m.c);m.ox=q[0];m.oy=q[1]}
}
function orderFormation(r,form){if(r.wallPost!=null)leaveWallPost(r);if(!isFoot(r.type)||!['line','column','auto'].includes(form))return;if(form!=='line')r.spread=false;if(form==='auto'){r.formOrder=null;return}const keeps=inRanks(r);r.formOrder=form;if(form!=='line'||!keeps)changeFormation(r,form)}
// A battalion that already stands or marches in line keeps every man in his place when it is told to hold and fire; only great gaps make it close up.
// Only a line that was really drawn out counts: a unit that closed up in a hurry against horsemen stands in a block, whatever it is called.
const inRanks=r=>!!r.spread&&r.form==='line'&&r.formOrder==='line'&&!r.forming&&r.n>(r.spreadN||r.n0)*.7;
// Hold & fire and Advance in line: the men still standing close up and take all the width their neighbours leave them, two or three deep.
function spreadLine(B,units){
  const lines=units.filter(r=>isFoot(r.type)&&!r.square&&r.wallPost==null&&!r.gar&&!r.broken&&!r.melee&&!(B.fortKind&&inside(B,r.x,r.y))),at=new Map(B.regs.map(r=>[r,r.x])),done=new Set();
  lines.sort((a,c)=>(a.y-c.y)*(a.side===0?1:-1));
  for(const r of lines){
    if(inRanks(r)){done.add(r);continue}
    const back=r.side===0?1:-1,men=r.men.filter(m=>m.alive&&!m.role),n=men.length,scale=r.displayScale||1;if(n<6)continue;r.spreadN=r.n;r.spread=true;
    const x=at.get(r),want=(Math.ceil(n/2)-1)*10.6*scale;
    // The space between its neighbours at a given depth. Those behind it that are still to come make room themselves.
    const space=y=>{let lo=6,hi=FW-6;
    for(const o of B.regs){if(o===r||o.side!==r.side||!o.n||o.broken||o.type==='gen'||Math.abs(o.y-y)>(lines.includes(o)&&!done.has(o)?14:34))continue;const ox=at.get(o),mid=isFoot(o.type)?(x+ox)/2:ox+(x>ox?1:-1)*(26+Math.max(0,...o.men.filter(m=>m.alive).map(m=>Math.abs(m.ox)))-12);
      if(ox<x-8)lo=Math.max(lo,mid+4);else if(ox>x+8)hi=Math.min(hi,mid-4);else if(done.has(o)||!lines.includes(o))return[x,x]}return[lo,hi]};
    // Squeezed between others, it goes a step back and forms a second line there.
    let[lo,hi]=space(r.y);if(hi-lo<want*.5)for(const k of[1,2,3]){const y=r.y+back*36*k;if(y<14||y>FH-14)break;const q=space(y);if(q[1]-q[0]>hi-lo+20){[lo,hi]=q;r.spreadY=y;if(hi-lo>=want*.5)break}}
    if(r.spreadY!=null){r.y=r.spreadY;r.spreadY=null}done.add(r);
    // Room on one side only: the whole line steps over a little to use it.
    const room=Math.max(60,hi-lo),wide=Math.min(want,room),turned=Math.abs(Math.sin((r.facing??-Math.PI/2)))<.8;
    if(!turned&&hi-lo>60)r.x=clamp(x,Math.max(lo+wide/2,x-34),Math.max(Math.max(lo+wide/2,x-34),Math.min(hi-wide/2,x+34)));
    const cols=Math.max(2,Math.min(Math.ceil(n/2),Math.floor(wide/(8.8*scale))+1)),gap=Math.min(10.6*scale,wide/(cols-1)),ranks=Math.ceil(n/cols),deep=12*scale;
    // Everyone goes to the nearest free place, so nobody crosses the whole line.
    men.sort((a,c)=>a.x-c.x);const slots=[];for(let k=0;k<n;k++){const rk=Math.floor(k/cols),inRow=Math.min(cols,n-rk*cols);slots.push([(k%cols-(inRow-1)/2)*gap,rk*deep*back])}
    slots.sort((a,c)=>a[0]-c[0]||a[1]-c[1]);men.forEach((m,k)=>{m.l=slots[k]});
    const end=(cols-1)*gap/2-gap*.5,rear=(ranks*deep+2)*back;
    for(const m of r.men)if(m.role)m.l=m.role==='officer'?[0,-deep*back]:m.role==='flag'?[0,rear]:m.role==='drum'?[end,rear]:[-end,rear];
  }
  return lines;
}
// Everyone of the player's foot who is on Hold & fire and does not stand in a line yet forms one: at the start, and after a melee or a rally.
function formLines(B,now){
  if(B.player<0||B.routing>=0)return;
  const L=B.regs.filter(r=>r.side===B.player&&isFoot(r.type)&&r.n&&!r.broken&&!r.melee&&!r.goal&&!r.gar&&r.wallPost==null&&!r.sheltered&&!r.hidden&&!r.trap&&!r.fallStep&&!r.bayonet&&!r.spread&&!r.square&&ordOf(B,r)==='ready'&&!(B.fortKind&&inside(B,r.x,r.y)));if(!L.length)return;
  spreadLine(B,L);for(const r of L){if(!r.spread)continue;orderFormation(r,'line');if(now){r.forming=false;r.formT=9;r.formProgress=1;for(const m of r.men){m.x=r.x+m.ox;m.y=r.y+m.oy}}}
}
// Square: two ranks on all four sides, bayonets outward. Horsemen find no side or rear to ride into; the cannons find a crowd.
const SQUARE={men:12,horse:.35,ball:1.5,slow:1.2,see:190,far:175};
const canSquare=(B,r)=>r.type==='inf'&&r.n>=SQUARE.men&&!r.broken&&!r.melee&&!r.goal&&r.wallPost==null&&!r.gar&&!(B.fortKind&&inside(B,r.x,r.y))&&B.routing<0&&!B.done;
const facesOut=(r,m,t)=>{if(m.role)return false;const dx=t.x-r.x,dy=t.y-r.y;return (m.ox*dx+m.oy*dy)/((Math.hypot(m.ox,m.oy)||1)*(Math.hypot(dx,dy)||1))>.66};
function formSquare(B,r){
  if(r.square)return true;if(!canSquare(B,r))return false;
  r.lineL=r.men.map(m=>m.l);r.facing=null;r.manualFace=false;r.square=true;r.spread=false;r.dug=false;r.bayonet=false;r.form=r.formOrder='line';r.forming=true;r.formT=0;r.formProgress=0;r.bayonetsFixed=true;r.fixUntil=r.fixRun=0;r.guard=null;
  const men=r.men.filter(m=>m.alive&&!m.role),k=r.displayScale||1,out=Math.ceil(men.length*.58),half=Math.max(15,out*9.4/8)*k,inn=Math.max(6,half-10*k),slots=[];
  const ring=(n,h)=>{for(let i=0;i<n;i++){const t=(i+.5)/n*4,e=Math.floor(t),u=(t-e)*2-1;slots.push(e===0?[u*h,-h]:e===1?[h,u*h]:e===2?[-u*h,h]:[-h,-u*h])}};ring(out,half);ring(men.length-out,inn);
  // Everyone takes the free place nearest to him, so that nobody crosses the whole square.
  const free=slots.slice();for(const m of men.sort((a,c)=>Math.hypot(c.x-r.x,c.y-r.y)-Math.hypot(a.x-r.x,a.y-r.y))){let b=0,bd=1e9;free.forEach((q,i)=>{const d=Math.hypot(r.x+q[0]-m.x,r.y+q[1]-m.y);if(d<bd){bd=d;b=i}});m.l=free.splice(b,1)[0]}
  let i=0;for(const m of r.men)if(m.role)m.l=[[0,0],[-5,3],[5,3],[0,6]][i++%4];
  for(const m of r.men)[m.ox,m.oy]=m.l;
  battleInsight(B,`square-${r.id}`,`${formationName(r)} formed a square: no weak side for horsemen, but fewer muskets to each side and an easy target for cannons.`,2);return true}
function leaveSquare(r){if(!r.square)return;r.square=false;r.men.forEach((m,i)=>{m.l=r.lineL?.[i]||m.l});r.lineL=null;r.spread=false;r.formOrder=null;r.forming=true;r.formT=0;r.formProgress=0}
// The other crowns know the square too: a battalion that horsemen are riding at forms one, and goes on when they are gone.
function squares(B){
  if(B.fortKind||B.routing>=0)return;
  for(const r of B.regs){if(r.side===B.player||r.type!=='inf'||!r.n||r.broken)continue;
    const H=B.regs.filter(e=>e.side!==r.side&&e.n&&!e.broken&&isHorse(e.type)).map(e=>[e,Math.hypot(e.x-r.x,e.y-r.y)]);
    if(r.square){if(H.some(([,d])=>d<SQUARE.far))r.sqSeen=B.t;if(B.t-r.sqSeen>4||B.t-r.sqFrom>40){leaveSquare(r);r.ord=r.ordWas??null;r.sqNext=B.t+15}continue}
    if(B.t<(r.sqNext||0)||r.forced||!canSquare(B,r)||WILD_ORDS.includes(r.ord)||!H.some(([e,d])=>d<SQUARE.see&&d>55&&e.target===r&&(e.mode==='charge'||ordOf(B,e)==='flank')))continue;
    r.sqNext=B.t+12;const own=B.regs.filter(o=>o.side===r.side&&o.type==='inf'&&o.n&&!o.broken),guns=liveGuns(B,r.side).some(g=>g.type==='art'&&Math.hypot(g.x-r.x,g.y-r.y)<BT.artRange);
    if(own.filter(o=>o.square).length>=Math.ceil(own.length/2)||Math.random()>(guns?.35:.75))continue;
    const was=r.ord;if(formSquare(B,r)){r.ordWas=was;r.ord='ready';r.sqFrom=r.sqSeen=B.t}}}
// An enemy comes round the side: the nearest unit, the one at the end of the line, turns to meet him. The others go on firing to the front.
const frontFirst=(r,e)=>Math.hypot(e.x-r.x,e.y-r.y)*(inFireArc(r,e)?1:1.7);
const GUARD={horse:150,keep:195};
function guardSides(B){
  for(const r of B.regs)if(r.guard){const e=r.guard;if(!e.n||e.broken||e.hidden||B.routing>=0||r.broken||r.goal||r.forced||r.manualFace||r.square||r.wallPost!=null||Math.hypot(e.x-r.x,e.y-r.y)>GUARD.keep){r.guard=null;r.retarget=0}}
  if(B.fortKind||B.routing>=0)return;
  const F=B.regs.filter(r=>isFoot(r.type)&&r.n&&!r.broken&&!r.hidden&&!r.gar&&r.wallPost==null),busy=r=>r.guard||r.melee||r.goal||r.forced||r.manualFace||r.square||r.form==='column'||WILD_ORDS.includes(r.ord)||['charge','flank'].includes(ordOf(B,r));
  for(const e of B.regs){if(!e.n||e.broken||e.hidden||isGun(e.type)||e.type==='gen'||B.regs.some(r=>r.guard===e))continue;
    let r=null,rd=1e9;for(const o of F){if(o.side===e.side)continue;const d=Math.hypot(e.x-o.x,e.y-o.y);if(d<rd){rd=d;r=o}}
    if(!r||busy(r)||rd<24||rd>(isHorse(e.type)?GUARD.horse:firingRange(r)))continue;
    const f=frontVector(r);if(((e.x-r.x)*f.x+(e.y-r.y)*f.y)/rd>.4)continue;
    // Only the end of the line turns: with friends on both sides of it the enemy is behind the line, and the one who is nearest still has to.
    const was={ord:r.ord,goal:r.goal,forced:r.forced};faceFormation(r,e.x,e.y,false);Object.assign(r,was);r.guard=r.target=e;r.retarget=1.5;
    battleInsight(B,`guard-${r.id}`,`${formationName(r)} turned to guard the side of the line.`,2);if(r.side===B.player&&B.fx&&B.t-(B.guardSaid??-99)>12){B.guardSaid=B.t;B.fx.banner(`${r.label} turns to guard the side`)}}}
// The enemy runs: whoever is not told to hold goes after him, shooting, as long as nobody else stands against them.
const flees=(B,e)=>e.broken||B.routing===e.side;
function pursues(B,r){if(r.goal||r.forced||r.wallPost!=null||r.square||r.broken||r.hidden||fixedGuard(B,r)||WILD_ORDS.includes(r.ord))return false;const o=ordOf(B,r);return isFoot(r.type)?['attack','advance','charge','flank'].includes(o):isHorse(r.type)&&(o==='charge'||o==='shoot'||o==='flank'||o==='auto'&&r.mode==='charge')}
function runaway(B,r){if(!pursues(B,r))return null;let best=null,bd=isHorse(r.type)?230:165;const near=isHorse(r.type)?120:firingRange(r)*1.1;
  for(const e of B.regs){if(e.side===r.side||!e.n||e.hidden||e.type==='gen')continue;const d=Math.hypot(e.x-r.x,e.y-r.y);
    if(!flees(B,e)){if(d<near&&!silent(e))return null;continue}
    if(d<bd&&e.y>16&&e.y<FH-16&&!isGun(e.type)&&!shutOut(B,r,e)){bd=d;best=e}}return best}
// A new order from the player: whatever held the unit up ends at once, and it looks for its target afresh.
const prompt=(B,r)=>r.side===B.player; // the player's units do not wait for perfect ranks before they obey
function heed(B,r){r.hidden=false;r.grove=null;r.trap=0;r.fallStep=0;r.fallT=null;r.lured=0;r.gaveFire=false;r.presentT=null;r.fixUntil=0;r.fixRun=0;r.retarget=0;r.heedT=B.t}
function ordOf(B,r){return r.ord||B.orders[r.side][grp(r.type)]}
// A battery whose guns are all wrecked or have no crew is finished, even while its officer still stands.
const silent=e=>isGun(e.type)&&!e.men.some(m=>!m.role&&operational(m));
// "Hit guns": the enemy batteries that can still fire, and whether this battery can go to them or must wait where it stands.
const liveGuns=(B,side)=>B.regs.filter(e=>e.side!==side&&isGun(e.type)&&e.n&&!e.broken&&!e.hidden&&!silent(e));
const huntsGuns=(B,r)=>isGun(r.type)&&(ordOf(B,r)==='counter'||!!r.forced&&isGun(r.forced.type));
// Gun against gun they shoot farther than at troops, but with less certain aim; and they do not roll up to the muskets of the enemy foot.
// Before walls the besieger's guns keep their ordinary reach: the height is with the defender.
const besieging=(B,r)=>!!B.fortKind&&r.side===0;
const gunReach=(B,r)=>besieging(B,r)?firingRange(r):r.type==='how'?BT.howCounter:B.fortKind?BT.artWall:BT.artCounter;
const musketsNear=(B,r)=>B.regs.some(e=>e.side!==r.side&&e.n&&!e.broken&&!e.hidden&&!e.sheltered&&isFoot(e.type)&&Math.hypot(e.x-r.x,e.y-r.y)<firingRange(e)+12);
const canClose=(B,r)=>gunsRoll(B,r)&&(besieging(B,r)||!musketsNear(B,r));
function gunToHit(B,r){
  const L=liveGuns(B,r.side);if(!L.length)return null;const far=e=>Math.hypot(e.x-r.x,e.y-r.y),near=gunReach(B,r)*.96,roll=canClose(B,r);
  // One battery at a time, until it is silent.
  if(L.includes(r.target)&&(far(r.target)<near||roll&&!L.some(e=>far(e)<near)))return r.target;
  const best=L.sort((a,b)=>far(a)-far(b))[0];return far(best)<near||roll?best:null}
// Why the guns are not firing on guns right now, in a few words for the player; nothing when they are.
function gunsNote(B,units){
  const U=units.filter(r=>isGun(r.type)&&r.n&&!r.broken);if(!U.length)return'';const L=liveGuns(B,U[0].side);if(!L.length)return'The enemy has no guns left';
  const out=U.filter(r=>!(r.forced&&isGun(r.forced.type)?[r.forced]:L).some(e=>Math.hypot(e.x-r.x,e.y-r.y)<gunReach(B,r)*.96));if(!out.length)return'';
  const stuck=out.filter(r=>!gunsRoll(B,r)).length,held=out.filter(r=>gunsRoll(B,r)&&!canClose(B,r)).length;return stuck===out.length?`Enemy guns out of reach${B.fortKind?' from the walls':''}. Firing on what is near`:stuck+held===out.length?'Enemy muskets bar the way to their guns':out.length===U.length?'Enemy guns too far. Rolling closer first':'Some guns roll closer first'}
function pickTarget(B,r){
  // An order against one unit ends with that unit: a finished battery, or for the guns a broken unit that ran out of range.
  if(r.forced&&(silent(r.forced)||isGun(r.type)&&r.forced.broken&&Math.hypot(r.forced.x-r.x,r.forced.y-r.y)>firingRange(r))){r.forced=null;r.focusMan=null}
  if(r.forced?.hidden)r.forced=null;
  if(r.forced&&r.forced.n)return r.forced;
  if(r.guard)return r.guard;
  const runs=runaway(B,r);if(runs)return runs;
  if(isFoot(r.type)&&ordOf(B,r)==='ready'){
    const inRange=B.regs.filter(e=>e.side!==r.side&&e.n&&!e.hidden&&!e.sheltered&&e.type!=='gen'&&Math.hypot(e.x-r.x,e.y-r.y)<=firingRange(r)&&!masked(B,r,e));
    if(inRange.length)return inRange.sort((a,b)=>frontFirst(r,a)-frontFirst(r,b))[0];
  }
  if(isGun(r.type)&&ordOf(B,r)==='counter'){const rider=r.type==='art'&&B.regs.some(e=>e.side!==r.side&&e.n&&!e.broken&&isHorse(e.type)&&Math.hypot(e.x-r.x,e.y-r.y)<70),g=!rider&&gunToHit(B,r);if(g)return g}
  // Guns turn on horsemen who come close; so do foot who hold their ground.
  if(isGun(r.type)&&r.type!=='how'||isFoot(r.type)&&['stand','hold'].includes(ordOf(B,r))&&!r.goal){const near=isGun(r.type)?100:firingRange(r)*.8,h=B.regs.filter(e=>e.side!==r.side&&e.n&&!e.broken&&isHorse(e.type)&&Math.hypot(e.x-r.x,e.y-r.y)<near).sort((a,b)=>Math.hypot(a.x-r.x,a.y-r.y)-Math.hypot(b.x-r.x,b.y-r.y))[0];if(h)return h}
  if(r.wallPost!=null){const candidates=B.regs.filter(e=>e.side!==r.side&&e.n&&inFireArc(r,e));if(candidates.length)return candidates.sort((a,b)=>Math.hypot(a.x-r.x,a.y-r.y)-Math.hypot(b.x-r.x,b.y-r.y))[0]}
  if(isHorse(r.type)&&ordOf(B,r)==='flank'){if(!r.flanked&&r.target&&r.target.n&&isFoot(r.target.type))return r.target;
    let best=null,dist=1e9;for(const e of B.regs)if(e.side!==r.side&&e.n&&!e.hidden&&isFoot(e.type)){const d=Math.hypot(e.x-r.x,e.y-r.y);if(d<dist){best=e;dist=d}}if(best)return best}
  const counter=isGun(r.type)&&ordOf(B,r)==='counter',linear=isFoot(r.type)&&['stand','attack','advance','hold','dig'].includes(ordOf(B,r))&&!r.goal;
  if(linear){let best=null,bs=1e9;for(const e of B.regs){if(e.side===r.side||!e.n||e.hidden||e.sheltered||e.type==='gen'||!isFoot(e.type))continue;const sc=Math.abs(e.x-r.x)*2+Math.abs(e.y-r.y)*(e.broken?2.5:1);if(sc<bs){bs=sc;best=e}}
    // Nobody left in front: turn in on the nearest enemy and take him from the side. A unit that holds its ground only turns to one it can hit.
    const R=firingRange(r),far=best?Math.hypot(best.x-r.x,best.y-r.y):1e9;if(!B.fortKind&&far>R*.95){let side=null,sd=['stand','hold','dig'].includes(ordOf(B,r))?R*.95:Math.min(R*1.8,far*.85);for(const e of B.regs){if(e.side===r.side||!e.n||e.hidden||e.broken||e.sheltered||e.type==='gen'||silent(e)||B.fortKind&&inside(B,e.x,e.y)!==inside(B,r.x,r.y))continue;const D=Math.hypot(e.x-r.x,e.y-r.y);if(D<sd){sd=D;side=e}}if(side)return side}
    if(best&&Math.abs(best.y-r.y)<firingRange(r)*2.2)return best}
  let best=null,bs=1e9;
  for(const e of B.regs){if(e.side===r.side||!e.n||e.hidden||e.type==='gen')continue;
    const s=Math.hypot(e.x-r.x,e.y-r.y)*(silent(e)?9:counter&&isGun(e.type)?.25:PREF[r.type][e.type])*(e.broken?2.5:1)*(isHorse(r.type)&&shutOut(B,r,e)?9:1);if(s<bs){bs=s;best=e}}
  return best;
}
// Each crown's small strength, where it counts in a battle.
const perk=(B,r,k,n)=>B.perk[r.side]===k?n:1;
function riverSlow(B,r){return perk(B,r,'march',1.15)*(B.river&&r.y>B.river-18&&r.y<B.river+18?.45:1)}
// A computer's town guard stays where it stands; the player's guard obeys like any other unit.
const fixedGuard=(B,r)=>r.gar&&B.player!==r.side;
// The player's defenders may use their own gate; everyone else needs a breach.
const gateFor=(B,r)=>r.side===1&&B.player===1&&B.fortKind?{x:200,y:B.fortKind==='capital'?210:B.fortKind==='palisade'?220:217}:null;
function wayThrough(B,r){const g=gateFor(B,r),b=nearestBreach(B,r.x,r.y);return!g||b&&Math.hypot(b.x-r.x,b.y-r.y)<Math.hypot(g.x-r.x,g.y-r.y)?b:g}
// Guns roll forward to reach their target, but not out of standing walls unless told where to go.
const gunsRoll=(B,r)=>!r.gar&&(r.side===0||B.player===1&&!(B.fortKind&&inside(B,r.x,r.y)));
// Trees and slopes: a unit told to keep its line loses its order going in, and again every few steps.
function roughGround(B,r,dt){
  if(r.formOrder!=='line'||r.form!=='line'||terrainCover(B,r)===1){r.roughT=0;return 1}
  if(!r.roughT){r.muddle=B.t+2.4;r.formT=0;r.forming=true;r.formProgress=0;r.roughT=7;battleInsight(B,`rough-${r.id}`,`${formationName(r)} went through ${B.terrain==='hills'?'hills':'woods'} in line and lost its order for a moment. A column passes there more easily.`,2)}
  r.roughT=Math.max(0,r.roughT-dt);return .7;
}
function moveToward(B,r,tx,ty,sp,dt,stop){
  const walled=B.fortKind&&r.type!=='gen'&&!fixedGuard(B,r);
  if(walled&&inside(B,r.x,r.y)!==inside(B,tx,ty)){const br=r.side===1&&r.wallPost!=null&&r.wallEntry?r.wallEntry:wayThrough(B,r);if(br&&Math.hypot(br.x-r.x,br.y-r.y)>5){tx=br.x;ty=br.y;stop=0}}
  const dx=tx-r.x,dy=ty-r.y,d=Math.hypot(dx,dy);if(d<=stop)return true;
  const s=Math.min(sp*riverSlow(B,r)*(1-r.fat*.003)*(isFoot(r.type)?(r.form==='column'?1.15:.85)*(prompt(B,r)&&r.forming&&!r.bayonet?.75:1)*roughGround(B,r,dt):1)*dt,d-stop),nx=r.x+dx/d*s,ny=r.y+dy/d*s;
  if(walled&&inside(B,nx,ny)!==inside(B,r.x,r.y)&&!nearBreach(B,nx,ny,16)&&!(gateFor(B,r)&&Math.hypot(nx-gateFor(B,r).x,ny-gateFor(B,r).y)<16)&&!(r.side===1&&r.wallPost!=null&&r.wallEntry&&Math.hypot(nx-r.wallEntry.x,ny-r.wallEntry.y)<20)){r.atWall=true;return false}
  r.x=nx;r.y=ny;r.moving=true;r.movedT=B.t;return false}
// Foot standing close to its own siege guns keeps the horsemen off them.
const guardedGuns=(B,a,b)=>B.fortKind&&b.side===0&&isGun(b.type)&&isHorse(a.type)&&B.regs.some(o=>o.side===0&&o.n&&!o.broken&&isFoot(o.type)&&Math.hypot(o.x-b.x,o.y-b.y)<95);
function strike(B,a,b,dt){
  const fm=flankMult(a,b),rate=eff(B,a)*BT.melee*dt*(isHorse(a.type)?perk(B,a,'horse',1.16):1)*(a.bayonet||a.shockT>B.t?perk(B,a,'charge',1.14):1)*(a.shockT>B.t?(isFoot(b.type)&&bayonetBraced(B,b)?1.15:2.4):1)*(MELEE[a.type]?.[b.type]??(b.type==='gen'?1.2:.4))*fm*Math.sqrt(cover(B,b))*bayonetMeleeFactor(B,a,b)*(guardedGuns(B,a,b)?.45:1);
  if(isHorse(a.type)&&bayonetBraced(B,b)&&flankMult(a,b)===1)battleInsight(B,`bayonet-brace-${b.id}`,`${formationName(b)} met cavalry frontally with fixed bayonets: 40% fewer cavalry melee hits while the line held.`,3);
  for(const m of a.men)if(operational(m)&&(!a.square||facesOut(a,m,b))&&Math.random()<rate){const v=attackVictim(B,a,b,28,true);if(v){kill(B,v,fm,{reg:a,kind:'melee',flank:fm});if(B.fx&&Math.random()<.3)B.fx.spark(v.x,v.y)}}
}
const manHash=(m,k)=>{const x=Math.sin((m.ox||0)*12.9898+(m.rank||0)*78.233+k*37.719+(m.reg?.id||0)*4.1)*43758.5453;return x-Math.floor(x)};
// Every frightened man picks his own moment, speed and path; nobody runs in formation.
function runAway(B,r,m,dt){
  if(m.fleeT==null){m.fleeT=0;m.fleeWait=manHash(m,1)*(r.broken?.75:.95);m.dropAt3=manHash(m,8)<.62?m.fleeWait+manHash(m,9)*1.6:1e9}
  m.fleeT+=dt;const t=m.fleeT-m.fleeWait;if(t<=0)return;
  const back=r.side===0?1:-1,horse=isHorse(r.type)||r.type==='gen',gun=isGun(r.type)&&!m.role,top=(gun?9:horse?30:17)*(.8+manHash(m,2)*.45),
    stumble=!horse&&!gun&&Math.sin(t*1.7+manHash(m,6)*40)>.975?.35:1,go=top*Math.min(1,t*1.9)*stumble,
    a=gun?0:(manHash(m,4)-.5)*1.25+Math.sin(t*(1.1+manHash(m,7))+manHash(m,5)*6.3)*.3;
  m.x=Math.max(-14,Math.min(FW+14,m.x+Math.sin(a)*go*dt));
  if(back>0?m.y<FH+30:m.y>-40)m.y+=back*Math.cos(a)*go*dt}
// Rallied men walk back to a new line where most of them stopped.
function gatherMen(r){const live=r.men.filter(m=>m.alive);if(live.length){r.x=clamp(live.reduce((n,m)=>n+m.x,0)/live.length,20,FW-20);r.y=clamp(live.reduce((n,m)=>n+m.y,0)/live.length,14,FH-14)}
  for(const m of r.men)m.fleeT=null;r.formT=0;r.formProgress=0;r.forming=isFoot(r.type)&&!!r.form}
// The shock of a charge that arrives at the gallop.
function chargeHit(B,r,tg){
  const d=Math.hypot(tg.x-r.x,tg.y-r.y)||1,dx=(tg.x-r.x)/d,dy=(tg.y-r.y)/d,force=r.rush||0;r.struck=true;r.rush=0;if(force>=.5)r.shockT=B.t+(r.type==='cav'&&!isHorse(tg.type)?6:4);if(force<.5||tg.type==='gen')return;
  const firm=(bayonetBraced(B,tg)||inTrench(B,tg))&&flankMult(r,tg)===1;
  for(const m of tg.men){if(!m.alive||isGun(tg.type)&&!m.role)continue;const near=1-Math.min(1,Math.max(0,((m.x-tg.x)*dx+(m.y-tg.y)*dy)+14)/34);if(near<=0)continue;m.hitT=B.t;m.hitDX=dx*2;m.hitDY=dy*2;const push=(firm?2:7)*(r.type==='cav'?1.35:1)*near*(.5+manHash(m,2));m.x+=dx*push+(manHash(m,4)-.5)*push;m.y+=dy*push}
  if(!firm){const heavy=r.type==='cav'&&!isHorse(tg.type);tg.mor-=heavy?32:22;const hits=Math.min(heavy?18:12,Math.round(r.n/(guardedGuns(B,r,tg)?7:heavy?1.8:3)));for(let i=0;i<hits;i++)if(Math.random()<.8){const v=attackVictim(B,r,tg,34,true);if(v)kill(B,v,1,{reg:r,kind:'melee',flank:1})}}
  // Even fixed bayonets give a little when the heavy horses arrive.
  else if(r.type==='cav'){tg.mor-=tg.square?3:8;for(let i=Math.round(r.n/(tg.square?20:9));i>0;i--){const v=attackVictim(B,r,tg,34,true);if(v)kill(B,v,1,{reg:r,kind:'melee',flank:1})}}
  if(B.fx&&B.fx.chargeHit)B.fx.chargeHit(r,tg,(r.x+tg.x)/2,(r.y+tg.y)/2,dx,dy)}
// Horsemen never ride through their own infantry: they stream round the nearer wing in a narrow column,
// pass the front line, spread out again and wheel into the enemy.
function roundTheWing(B,r,tg,dt){
  if(B.fortKind||r.laneDone)return false;const back=r.side===0?1:-1,own=B.regs.filter(o=>o.side===r.side&&o.n&&isFoot(o.type)&&!o.broken&&!o.routing);
  let lo=1e9,hi=-1e9,front=null;for(const o of own){if((r.y-o.y)*back<-14)front=front??o.y;for(const m of o.men)if(m.alive){lo=Math.min(lo,m.x);hi=Math.max(hi,m.x)}front=front==null?o.y:back>0?Math.min(front,o.y):Math.max(front,o.y)}
  if(!own.length||(r.y-front)*back<-16){r.laneDone=true;r.lane=0;return false}
  if(!r.lane){if(!own.some(o=>(r.y-o.y)*back>0&&Math.abs(o.x-r.x)<78)){r.laneDone=true;return false}
    const mates=B.regs.filter(o=>o!==r&&o.side===r.side&&o.lane).map(o=>o.lane);r.lane=Math.abs(r.x-200)<24?(mates.filter(k=>k<0).length>mates.filter(k=>k>0).length?1:-1):r.x<200?-1:1}
  const x=r.lane<0?Math.max(9,lo-24):Math.min(FW-9,hi+24),aside=Math.abs(r.x-x)>12,behind=own.some(o=>(r.y-o.y)*back>0&&(r.y-o.y)*back<44&&Math.abs(o.x-r.x)<80);
  r.laneT=B.t;r.rush=Math.min(.8,(r.rush||0)+dt/1.6);moveToward(B,r,x,aside&&behind?r.y+back*4:front-back*30,horseSpeed(r.type)*(.8+1.1*r.rush),dt,2);return true}
// Walk, trot, gallop: a charge gathers speed and goes flat out for the last hundred paces.
function chargeSpeed(r,d,dt){r.rush=Math.min(1,(r.rush||0)+dt/3);if(d>60)r.struck=false;return horseSpeed(r.type)*(.62+.5*r.rush+(d<105?.8*r.rush:0))}
function melee(B,r,tg,dt){
  if(B.fortKind&&inside(B,r.x,r.y)!==inside(B,tg.x,tg.y)){
    // Find the wall between the formation anchors. Close range alone cannot bypass it.
    let lo=0,hi=1;const start=inside(B,r.x,r.y);
    for(let i=0;i<12;i++){const t=(lo+hi)/2;if(inside(B,r.x+(tg.x-r.x)*t,r.y+(tg.y-r.y)*t)===start)lo=t;else hi=t}
    if(!nearBreach(B,r.x+(tg.x-r.x)*hi,r.y+(tg.y-r.y)*hi,16)){r.atWall=tg.atWall=true;return false}
  }
  const key=r.id<tg.id?r.id+'-'+tg.id:tg.id+'-'+r.id;if(B.pairs.has(key))return true;B.pairs.add(key);r.melee=tg.melee=true;
  if(isFoot(r.type))r.bayonet=true;if(isFoot(tg.type))tg.bayonet=true;r.dug=tg.dug=false;strike(B,r,tg,dt);strike(B,tg,r,dt);return true}
// At pistol shot a line can hardly miss: the chance climbs steeply over the last eighty paces, and untrained men shoot as well as anybody there.
// A siege may begin in the dark. Until the sun is up the men behind the walls shoot badly at whoever is far away, and the gunners outside see less of the wall.
const NIGHT={end:55,day:115,shot:.4,wall:.3};
const nightness=B=>B.night?clamp((NIGHT.day-B.t)/(NIGHT.day-NIGHT.end),0,1):0;
const darkShot=(B,side,d)=>side===1&&B.night?1-NIGHT.shot*nightness(B)*clamp((d-35)/50,0,1):1;
const CLOSE=85,nearness=d=>clamp((CLOSE-d)/55,0,1);
function volley(B,r,tg,d,range,base,ranks,only){
  const near=isFoot(r.type)&&!isGun(tg.type)?nearness(d):0,fm=flankMult(r,tg),p=darkShot(B,r.side,d)*(r.fromAmbush?r.type==='mil'?1.9:1.1:1)*eff(B,r)*base*(BT.aim-d/range+near*BT.close)*cover(B,tg)*fm*(isHorse(tg.type)&&isFoot(r.type)?1.25:1)*(isGun(tg.type)?.3:1)*(r.type==='mil'?r.ranger?.64+.26*near:.38+.32*near:1)*(r.wallPost!=null?BT.wallFire[B.fortKind]:1)*(personnelTarget(r)?.75:1)*(isFoot(r.type)?perk(B,r,'volley',1.09):1);
  let k=0,hits=0;for(const m of r.men){if(!m.alive||(r.square?!facesOut(r,m,tg):m.rank>ranks||(only!=null&&m.rank!==only)))continue;m.shotT=B.t;k++;if(B.fx&&(r.wallPost==null||m.post))B.fx.shot(m,r.square?(m.oy>0?1:0):r.side,k%2===1);if(Math.random()<p){const v=d<CLOSE?frontMan(B,r,tg,range,m):attackVictim(B,r,tg,range);if(v){kill(B,v,fm,{reg:r,kind:'musket',flank:fm});hits++}}}
  if(k&&!hits&&d<70&&cover(B,tg)>.5&&Math.random()<k/3){const v=frontMan(B,r,tg,range,r);if(v)kill(B,v,fm,{reg:r,kind:'musket',flank:fm})}
  if(k&&B.fx&&B.fx.volley)B.fx.volley(r,k);
  r.fat=Math.min(100,r.fat+2);r.fired=true;if(isFoot(r.type)){B.lastVolley=B.t;B.fightT=B.fightT??B.t}
}
// One-tap mass volley: every loaded line with a clear shot fires all its ranks together, then reloads in full.
const VOLLEY_COOL=16;
const volleyFit=(B,r)=>isFoot(r.type)&&r.n>0&&!r.broken&&!r.melee&&!r.sheltered&&!fixingBayonets(B,r);
const volleyShot=(B,r,t)=>!!t?.n&&!t.hidden&&!t.sheltered&&t.type!=='gen'&&Math.hypot(t.x-r.x,t.y-r.y)<=firingRange(r)&&inFireArc(r,t)&&!masked(B,r,t);
// Whom a line can hit now: its own target, or else the nearest enemy it has a clear shot at.
function volleyTarget(B,r){
  if(volleyShot(B,r,r.target)||r.target?.n&&personnelTarget(r)&&Math.hypot(r.target.x-r.x,r.target.y-r.y)<=firingRange(r)&&inFireArc(r,r.target)&&!masked(B,r,r.target))return r.target;
  let best=null,bd=1e9;for(const e of B.regs){if(e.side===r.side||!e.n||e.broken)continue;const d=Math.hypot(e.x-r.x,e.y-r.y);if(d<bd&&volleyShot(B,r,e)){bd=d;best=e}}return best}
function volleyLines(B,side){
  if(B.done||B.routing>=0)return[];
  // A line that is still dressing its ranks may fire as soon as most of the men are in place.
  return B.regs.filter(r=>r.side===side&&volleyFit(B,r)&&r.form!=='column'&&!(r.forming&&(r.formT<1.2||r.formProgress<.6))&&volleyTarget(B,r));
}
// "Make ready": nobody is in reach yet, or the muskets are not loaded. The lines hold their fire, and all shoot together when the enemy is close.
const VOLLEY_NEAR=.72;
const canVolley=(B,side)=>!B.done&&B.routing<0&&B.regs.some(r=>r.side===side&&isFoot(r.type)&&r.n&&!r.broken);
function readyVolley(B,side,on=true){B.volleyArmed=B.volleyArmed||[false,false];B.volleyArmed[side]=!!on&&canVolley(B,side);B.volleySeen=null;if(!on)for(const r of B.regs)if(r.side===side)r.volleyBy=0;return B.volleyArmed[side]}
// The lines that had nobody in reach when the others fired keep their volley loaded, and give it the moment the enemy comes into reach.
function followVolley(B,side){for(const r of B.regs)if(r.side===side&&isFoot(r.type)&&r.n&&!r.broken&&!r.melee&&r.volleyT!==B.t&&ordOf(B,r)!=='charge')r.volleyBy=B.t+15}
const holdsFire=(B,r,d)=>r.volleyBy>B.t||!!B.volleyArmed?.[r.side]&&d>firingRange(r)*VOLLEY_NEAR&&B.t>=(B.volleyReady?.[r.side]||0)-2.5;
function armedVolleys(B){
  if(B.volleyArmed)for(const side of[0,1]){if(!B.volleyArmed[side])continue;if(!canVolley(B,side)){B.volleyArmed[side]=false;continue}
    if(B.t<(B.volleyReady?.[side]||0))continue;const lines=volleyLines(B,side);if(!lines.length){B.volleySeen=null;continue}
    B.volleySeen=B.volleySeen??B.t;const front=B.regs.filter(r=>r.side===side&&volleyFit(B,r)&&!(r.target?.n&&masked(B,r,r.target))).length,
      near=lines.some(r=>{const t=volleyTarget(B,r);return Math.hypot(t.x-r.x,t.y-r.y)<=firingRange(r)*VOLLEY_NEAR});
    if(near||lines.length>=Math.max(1,front*.75)||B.t-B.volleySeen>5){const n=massVolley(B,side);B.volleyArmed[side]=false;followVolley(B,side);if(n&&B.fx?.volleyOrder)B.fx.volleyOrder(n)}}
  for(const r of B.regs)if(r.volleyBy>B.t&&volleyFit(B,r)&&r.form!=='column'){const t=volleyTarget(B,r);if(t)lineVolley(B,r,t)}
}
function lineVolley(B,r,t){volley(B,r,t,Math.hypot(t.x-r.x,t.y-r.y),firingRange(r),BT.infHit*1.33,2);r.reload=BT.infReload;r.volleyT=B.t;r.volleyBy=0;t.mor-=6}
function massVolley(B,side){
  B.volleyReady=B.volleyReady||[0,0];if(B.t<B.volleyReady[side])return 0;
  const lines=volleyLines(B,side).filter(r=>!WILD_ORDS.includes(r.ord));if(!lines.length)return 0;B.volleyReady[side]=B.t+VOLLEY_COOL;
  for(const r of lines){const t=volleyTarget(B,r);if(t)lineVolley(B,r,t)}
  return lines.length;
}
// The second line waits behind the first and keeps its distance. It goes forward when the first gives way, or after a while to relieve it.
// At the sides it waits only for a few moments after the first volleys, so that the wings do not stand and watch.
const onWing=r=>Math.abs(r.x-FW/2)>60;
function inReserve(B,r,tg){if(!r.row||B.fortKind||B.t>(r.relief??(r.relief=34+Math.random()*22)))return false;
  if(onWing(r)&&B.fightT!=null&&B.t>B.fightT+(r.wingWait??(r.wingWait=5+Math.random()*6)))return false;const back=r.side===0?1:-1;
  return B.regs.some(o=>o!==r&&o.side===r.side&&o.n>o.n0*.45&&isFoot(o.type)&&!o.broken&&!o.routing&&(o.row||0)<r.row&&Math.abs(o.x-r.x)<80&&(r.y-o.y)*back>0&&(r.y-o.y)*back<74)}
function masked(B,r,tg){const dx=tg.x-r.x,dy=tg.y-r.y,L=Math.hypot(dx,dy)||1;
  for(const o of B.regs){if(o===r||o.side!==r.side||!o.n||o.type==='gen'||isGun(o.type)||o.broken)continue;
    const along=((o.x-r.x)*dx+(o.y-r.y)*dy)/L,across=Math.abs((o.x-r.x)*dy-(o.y-r.y)*dx)/L;
    if(along>12&&along<L-10&&across<42)return true}return false}
function lineFactor(B,r){const back=r.side===0?1:-1;let s=0,k=0;for(const o of B.regs)if(o.side===r.side&&o.n&&isFoot(o.type)&&!o.broken&&!o.gar&&o.row===r.row){s+=o.y;k++}
  if(k<2)return 1;const ahead=(s/k-r.y)*back;return ahead>8?.25:ahead>3?.6:ahead<-6?1.25:1}
function waypoint(r,tg,w){const out=tg.x<FW/2?-1:1;return{x:clamp(tg.x+out*w,14,FW-14),y:tg.y}}
// Through an open wall: each line gets its own moment, a few seconds after it has come up to the wall.
function stormsGap(B,r,tg){if(r.side!==0||!B.breaches.length||!inside(B,tg.x,tg.y)||inside(B,r.x,r.y)){r.stormT=null;return false}
  const q=nearestBreach(B,r.x,r.y);if(r.stormT==null&&Math.hypot(q.x-r.x,q.y-r.y)<firingRange(r)*1.35)r.stormT=B.t+5+Math.random()*9;return r.stormT!=null&&B.t>=r.stormT}
// Behind the first gap the whole garrison waits. The besiegers keep firing until the defence is worn down, or their patience ends.
function stormTime(B){const gap=B.breaches[0],men=s=>B.regs.reduce((n,r)=>n+(r.side===s&&isFoot(r.type)&&!r.broken&&!r.outwork?r.n:0),0);
  return !!gap&&(B.storm=B.storm||B.regs.every(r=>r.side===0||r.wallPost==null)||B.t-gap.t>BT.stormWait||men(1)<(B.garFoot=B.garFoot||men(1))*BT.stormAt)}
// Before the walls an attack waits for its guns: the front line stands beside them or shoots it out with the men on the walls, and the whole army goes in when the defence is worn down.
const canBreach=B=>B.regs.some(r=>r.side===0&&isGun(r.type)&&!r.broken&&!silent(r));
function awaitGap(B,r,dt){if(r.row!==0||r.melee)return;let gy=null;for(const g of B.regs)if(g.side===0&&isGun(g.type)&&!g.broken&&!silent(g))gy=gy==null?g.y:Math.min(gy,g.y);
  const posted=B.regs.filter(e=>e.side===1&&e.n&&!e.broken&&e.wallPost!=null),top=posted.length?Math.max(...posted.map(e=>e.y)):null;if(gy==null&&top==null){r.waits=false;return}
  const y=top==null?gy+18:gy==null?top+BT.infRange*.86:Math.min(gy+18,top+BT.infRange*.86);r.waitX=r.waitX??(top==null?r.x:FW/2+(r.x-FW/2)*(B.fortKind==='capital'?.95:.64));
  if(r.y-y>(r.waits?4:top==null?30:8)&&(top==null||gy==null||gy-top<BT.siegeNear*1.15)){r.waits=true;moveToward(B,r,r.waitX,y,BT.infSpeed,dt,3)}else r.waits=false}
// Attack: the unit does what it takes. It closes the range and fires, and goes in with the bayonet when the enemy wavers, or when a while of shooting has not moved him.
function pressHome(B,r,tg,d,dt){
  if(isGun(tg.type))return d<95?'charge':'advance';
  if(!isFoot(tg.type)||tg.broken||r.mor<30){r.home=null;r.nearT=0;return 'advance'}
  if(r.home===tg&&d<110)return 'charge';r.home=null;
  r.nearT=d<firingRange(r)*.95?(r.nearT||0)+dt:0;
  const able=r.mor>50&&r.n>=tg.n*.9&&!masked(B,r,tg),shaken=tg.mor<42||tg.n<tg.n0*.45;
  if(able&&d<firingRange(r)*.95&&(shaken||d<36)){r.home=tg;return 'charge'}
  return 'advance'}
const charging=(B,r)=>ordOf(B,r)==='charge'||ordOf(B,r)==='attack'&&!!r.home;
// One volley on the way in: at close range a charging line halts for a moment, all its loaded muskets fire together, and it goes on with the bayonet.
const CHARGE_FIRE={from:66,to:30,halt:.6};
function chargeVolley(B,r,tg,d){
  if(r.presentT!=null){if(B.t<r.presentT&&d>24)return true;r.presentT=null;r.gaveFire=true;if(volleyShot(B,r,tg))lineVolley(B,r,tg);return false}
  if(r.gaveFire||d>CHARGE_FIRE.from||d<CHARGE_FIRE.to||r.reload>0||!volleyShot(B,r,tg))return false;r.presentT=B.t+CHARGE_FIRE.halt;return true}
function foot(B,r,tg,d,dt){
  if(r.sheltered){r.reload=Math.max(0,r.reload-dt);return} // the wall is in the way, for them and for the enemy
  let o=ordOf(B,r),cavNear=false;if(r.lured>B.t&&B.player!==r.side&&!r.goal)o='charge';
  // Told to charge before the walls are open, the foot goes up to musket range and shoots until there is a gap.
  const press=o==='attack';if(press&&B.seg&&r.side===0&&!inside(B,r.x,r.y)&&(shutOut(B,r,tg)?canBreach(B):!stormTime(B))){awaitGap(B,r,dt);o='ready'}else if(press)o=shutOut(B,r,tg)?'advance':B.seg&&r.side===0?'charge':pressHome(B,r,tg,d,dt);else r.home=null;
  if((o==='charge'||o==='flank')&&shutOut(B,r,tg)){o='advance';r.bayonet=false}
  if(o!=='charge')r.gaveFire=false;
  if(r.guard&&r.guard===tg&&o!=='charge')o='ready';
  if(r.square&&!(r.forced===tg&&volleyShot(B,r,tg))&&r.reload<=dt){const L=B.regs.filter(e=>e.side!==r.side&&!e.broken&&volleyShot(B,r,e));if(L.length){const H=L.filter(e=>isHorse(e.type)),K=H.length?H:L;tg=K[r.sqTurn=((r.sqTurn||0)+1)%K.length];d=Math.hypot(tg.x-r.x,tg.y-r.y)}}
  if(r.goal){if(moveToward(B,r,r.goal.x,r.goal.y,BT.infSpeed,dt,4)){r.goal=null;r.ord=r.escort?null:'hold';r.escort=false}}
  else{
    if(d<22&&melee(B,r,tg,dt))return;
    const chase=flees(B,tg)&&pursues(B,r)&&!shutOut(B,r,tg);if(chase&&!r.forming){r.chaseT=B.t;moveToward(B,r,tg.x,tg.y,BT.infSpeed*2.3,dt,14)}
    if(!chase&&o!=='ready'&&o!=='hold'&&o!=='dig'&&o!=='stand'&&!isGun(tg.type)){const gun=B.regs.find(e=>e.side!==r.side&&e.n&&isGun(e.type)&&!silent(e)&&Math.hypot(e.x-r.x,e.y-r.y)<95);if(gun&&!fixedGuard(B,r)&&!r.forced){r.target=tg=gun;d=Math.hypot(gun.x-r.x,gun.y-r.y)}}
    cavNear=B.regs.some(e=>e.side!==r.side&&e.n&&isHorse(e.type)&&e.mode==='charge'&&Math.hypot(e.x-r.x,e.y-r.y)<70);
    // Far from the enemy they set off at once and dress their ranks on the way.
    const deploying=(r.forming||r.form==='line'&&r.formT<2.6)&&o!=='charge'&&!r.bayonet&&!(prompt(B,r)&&d>firingRange(r)*1.2);
    if(!chase&&r.wallPost==null&&!fixedGuard(B,r)&&!cavNear&&o!=='stand'&&o!=='ready'&&!deploying){
      if(o==='charge'&&chargeVolley(B,r,tg,d)){}
      else if(o==='charge'||(isGun(tg.type)&&d<95&&o!=='hold'&&o!=='dig')){moveToward(B,r,tg.x,tg.y,BT.infSpeed*1.7,dt,18);r.bayonet=true}
      else if(o==='advance'&&d>60&&inReserve(B,r,tg)){}
      else if(o==='advance'){const dy=Math.abs(tg.y-r.y);
        // In line they win the ground by fire: walk, halt a rank at a time to shoot, and leave the cold steel to a charge.
        // Once the wall is open they shoot for a moment, and then every line goes in. A line that stands behind another one waits for its turn, then passes through and goes closer.
        const R=firingRange(r),storm=stormsGap(B,r,tg);
        if(storm){r.bayonet=true;moveToward(B,r,tg.x,tg.y,BT.infSpeed*1.6,dt,18)}
        else if(r.formOrder==='line'&&d>=45){const behind=d<R*1.25&&masked(B,r,tg);r.behindT=behind?(r.behindT||0)+dt:Math.max(0,(r.behindT||0)-dt*.25);const close=R*(r.behindT>9?.33:.6);
          if(dy>close)moveToward(B,r,r.x+clamp(tg.x-r.x,-20,20),tg.y,BT.infSpeed*lineFactor(B,r)*(d<R&&!behind?.8:1),dt,close);else if(d>R*.92)moveToward(B,r,tg.x,tg.y,BT.infSpeed,dt,R*.75)}
        else if(d<45||(!press&&B.t>(r.pushAt??(r.pushAt=38+Math.random()*28))&&dy<firingRange(r)*.7))moveToward(B,r,tg.x,tg.y,BT.infSpeed*1.8,dt,18);
        else{const close=firingRange(r)*(press?(r.nearT>16?.62:.9):B.t>26?.62:.88);if(dy>close)moveToward(B,r,r.x+clamp(tg.x-r.x,-20,20),tg.y,BT.infSpeed*lineFactor(B,r),dt,close);else if(d>R*.92)moveToward(B,r,tg.x,tg.y,BT.infSpeed,dt,R*.75)}}
      else if(o==='flank'){if(!r.flanked){const w=waypoint(r,tg,90);if(moveToward(B,r,w.x,w.y,BT.infSpeed*1.2,dt,20))r.flanked=true}
        else if(d<60)moveToward(B,r,tg.x,tg.y,BT.infSpeed*1.8,dt,18);else if(d>firingRange(r)*.7)moveToward(B,r,tg.x,tg.y,BT.infSpeed,dt,firingRange(r)*.7)}
      else if(o==='hold'&&d>firingRange(r)*.9&&!shutIn(B,r)){if(Math.abs(tg.x-r.x)>30)moveToward(B,r,tg.x,r.y,BT.infSpeed,dt,0);else if(B.t>14&&!r.ord)moveToward(B,r,tg.x,tg.y,BT.infSpeed,dt,firingRange(r)*.8)}
      else if(o==='dig'&&!r.dug){r.digT+=dt;if(r.digT>8){r.dug=true;if(B.fx)B.fx.dig(r)}return}
    }
  }
  r.reload-=dt*perk(B,r,'reload',1.09)*(1-r.fat*.004)*(r.sergeant&&!r.sergeant.alive?.85:1);
  // Loaded, but the chosen enemy is too far or behind friends: give the fire to whoever is in reach.
  if(r.reload<=0&&r.form!=='column'&&!r.melee&&!r.square&&r.wallPost==null&&!personnelTarget(r)&&(d>firingRange(r)||masked(B,r,tg))&&(r.lookT||0)<=B.t){r.lookT=B.t+.4;r.other=volleyTarget(B,r)}
  else if(d<=firingRange(r)&&!masked(B,r,tg))r.other=null;
  if(!r.square&&r.other?.n&&!r.other.broken&&volleyShot(B,r,r.other)){tg=r.other;d=Math.hypot(tg.x-r.x,tg.y-r.y)}
  if(d<=firingRange(r)&&r.reload<=0&&r.form!=='column'&&masked(B,r,tg))r.maskedSeconds=(r.maskedSeconds||0)+dt;
  if(d<=firingRange(r)&&r.reload<=0&&(o!=='charge'||B.fortKind||flees(B,tg))&&!holdsFire(B,r,d)&&inFireArc(r,tg)&&!masked(B,r,tg)&&!(r.fixRun>B.t)&&(r.form!=='column')&&(!r.forming&&(!r.form||r.formT>2.6)||prompt(B,r)&&o==='ready'&&r.formT>1.2&&r.formProgress>=.7)){let rk=(r.rankTurn=((r.rankTurn||0)+1)%3);if(r.men.filter(m=>m.alive&&m.rank===rk).length<3)rk=null; // a thinned rank fires together with the others
    volley(B,r,tg,d,firingRange(r),BT.infHit*1.33,2,rk);r.reload=BT.infReload*.5*(r.square?SQUARE.slow:1)*(.9+Math.random()*.2)*(cavNear&&isHorse(tg.type)?.7:1)}
}
// The general fires his pistol at whoever comes too close to him.
function generalFires(B,r,dt){
  r.pistolT=(r.pistolT??1)-dt;const g=r.men.find(m=>m.role==='general'&&m.alive);if(!g||r.pistolT>0||B.routing>=0)return;
  let best=null,bd=BT.generalShot;for(const e of B.regs){if(e.side===r.side||!e.n||e.sheltered||e.broken||Math.hypot(e.x-r.x,e.y-r.y)>bd+60)continue;for(const m of e.men)if(m.alive&&!(isGun(e.type)&&!m.role)){const D=Math.hypot(m.x-g.x,m.y-g.y);if(D<bd){bd=D;best=m}}}
  if(!best){r.pistolT=.4;return}r.pistolT=5.5+Math.random()*2;g.shotT=B.t;r.aimAt={x:best.x,y:best.y};if(B.fx)B.fx.shot(g,r.side,true);if(Math.random()<.5)kill(B,best,1,{reg:r,kind:'musket',flank:1})}
function horse(B,r,tg,d,dt){
  if(shutIn(B,r)&&!gateFor(B,r)){r.mode='wait';return}
  let o=ordOf(B,r);
  if(r.goal){if(moveToward(B,r,r.goal.x,r.goal.y,BT.cavSpeed*.6,dt,4)){r.goal=null;r.ord='wait'}return}
  if(o==='auto'){
    if(r.mode!=='charge'){const isP=B.player===r.side,near=B.regs.some(e=>e.side!==r.side&&e.n&&e.type!=='gen'&&Math.hypot(e.x-r.x,e.y-r.y)<(r.side===1?165:170));
      if(near||(isP?B.t>10:(r.side===0?B.t>5:B.t>10||B.regs.some(e=>e.side===0&&isHorse(e.type)&&e.mode==='charge'&&e.n)||(B.t>8&&B.regs.some(e=>e.side===0&&isGun(e.type)&&e.n)))))r.mode='charge';else return}
    o='charge';
  }
  // Horsemen do not ride at closed walls: they wait out of reach, and go in as soon as there is a gap.
  if(o!=='wait'&&shutOut(B,r,tg)){r.mode='wait';r.rush=0;return}
  if(o==='wait'){r.mode='wait';return}
  if(o==='charge'){r.mode='charge';if(d>=20&&roundTheWing(B,r,tg,dt))return;if(d<20){if(!r.struck)chargeHit(B,r,tg);melee(B,r,tg,dt);return}moveToward(B,r,tg.x,tg.y,chargeSpeed(r,d,dt),dt,16);return}
  if(o==='flank'){if(!r.flanked){r.mode='wait';if(!r.flankPoint||r.flankTarget!==tg.id){const w=waypoint(r,tg,100);r.flankPoint={x:w.x,y:(r.y+tg.y)/2};r.flankTarget=tg.id}
      if(moveToward(B,r,r.flankPoint.x,r.flankPoint.y,BT.cavSpeed*2.1,dt,12)||Math.hypot(r.x-r.flankPoint.x,r.y-r.flankPoint.y)<12.1)r.flanked=true;return}
    r.mode='charge';if(d<20){if(!r.struck)chargeHit(B,r,tg);melee(B,r,tg,dt);return}moveToward(B,r,tg.x,tg.y,chargeSpeed(r,d,dt),dt,16);return}
  // Carbines from a distance; when the enemy is close the swords come out, and they stay at him until he is gone.
  if(o==='shoot'&&isFoot(tg.type)&&bayonetBraced(B,tg)&&flankMult(r,tg)===1)r.drawn=null;
  else if(o==='shoot'&&d<Math.min(BT.swords,firingRange(r)*.6))r.drawn=tg;
  if(o==='shoot'&&r.drawn===tg&&d<BT.swords*2){r.mode='charge';if(d<20){if(!r.struck)chargeHit(B,r,tg);melee(B,r,tg,dt);return}moveToward(B,r,tg.x,tg.y,chargeSpeed(r,d,dt),dt,16);return}
  if(o==='shoot'){r.mode='wait';const R=firingRange(r);
    if(d<24&&melee(B,r,tg,dt))return;
    if(d>R*.9)moveToward(B,r,tg.x,tg.y,BT.cavSpeed*.5,dt,R*.8);
    r.reload-=dt;if(d<=R&&r.reload<=0){volley(B,r,tg,d,R,r.type==='cav'?.07:.05,1);r.reload=3.2}}
}
function wallPoint(B,from){
  const intact=B.seg?.map((hp,i)=>hp>0?segPoint(B,i):null).filter(Boolean);if(intact?.length)return intact.sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y))[0];
  if(B.fortKind==='capital')return{x:clamp(from.x,48,352),y:210};
  const R=B.fortKind==='palisade'?96:100,cx=200,cy=B.fortKind==='palisade'?125:120,a=Math.atan2(from.y-cy,from.x-cx);
  return{x:cx+Math.cos(a)*R,y:cy+Math.sin(a)*R};
}
// A chosen section stays the target until it is breached; then the battery turns its fire on the enemy.
function orderWallTarget(B,r,i){
  if(B.done||B.routing>=0||r.side!==0||!isGun(r.type)||!r.n||r.broken||!Number.isInteger(i)||!(B.seg?.[i]>0))return false;
  r.wallTarget=i;r.ord='walls';r.goal=null;r.forced=null;r.focusMan=null;r.target=null;r.retarget=0;return true;
}
// A gap in the wall as a target: the guns fire on whoever stands in the ruins, and turn to the rest of the enemy when it is empty.
function orderGap(B,r,i){if(B.done||B.routing>=0||r.side!==0||!isGun(r.type)||!r.n||r.broken||!(B.seg?.[i]<=0))return false;r.gap=i;r.wallTarget=r.houseTarget=r.goal=r.forced=r.focusMan=null;r.ord='fire';r.retarget=0;return true}
function gapMan(B,r){
  if(r.forced||r.side!==0||!B.breaches.length)return null;const o=ordOf(B,r),own=r.gap!=null;if(!own&&(!['fire','walls'].includes(o)||r.wallTarget!=null||Math.random()>BT.gapShare))return null;
  // Unless one gap was chosen, the nearest gap that still has men in it.
  const at=own?[segPoint(B,r.gap)]:B.breaches.slice().sort((a,c)=>Math.hypot(a.x-r.x,a.y-r.y)-Math.hypot(c.x-r.x,c.y-r.y));
  for(const p of at){const men=[];for(const e of B.regs)if(e.side===1&&e.n&&e.type!=='gen')for(const m of e.men)if(m.alive&&Math.hypot(m.x-p.x,m.y-p.y)<46)men.push(m);if(men.length>=3)return men[(Math.random()*men.length)|0]}
  if(own)r.gap=null;return null}
function siegePoint(B,r,from=r){return r.wallTarget!=null?segPoint(B,r.wallTarget):wallPoint(B,from)}
function aimAt(B,r,g,tg){
  if(r.houseTarget){const h=r.houseTarget,far=Math.random()<.35?26:0;return{x:(Math.random()-.5)*far*2+h.x+h.w*(.2+Math.random()*.6),y:h.y+h.h*(.3+Math.random()*.6)+Math.random()*far*1.6}}
  const hid=gapMan(B,r);if(hid)return{x:hid.x+(Math.random()-.5)*12,y:hid.y+(Math.random()-.5)*12,gap:true};
  if(ordOf(B,r)==='walls'&&B.wallHp>0&&r.side===0){const w=siegePoint(B,r,g);if(r.wallTarget!=null&&B.seg[r.wallTarget]<=0)return null;return{x:w.x+(Math.random()-.5)*8,y:w.y+(Math.random()-.5)*4}}
  // Told to hit guns, they lay their pieces with care, on the guns and the men who serve them.
  if(huntsGuns(B,r)&&isGun(tg.type)){const P=tg.men.filter(m=>m.alive&&!m.role&&operational(m)).concat(tg.crews.filter(c=>c.alive&&c.gun.alive)),m=P[(Math.random()*P.length)|0];if(m){const w=14+Math.max(0,Math.hypot(m.x-g.x,m.y-g.y)-BT.siegeNear)*(B.fortKind?.05:.12);return{x:m.x+(Math.random()-.5)*w,y:m.y+(Math.random()-.5)*w}}}
  const v=attackVictim(B,r,tg,firingRange(r));if(!v)return null;
  // Far away, many balls fall short or fly over.
  const w=20+Math.max(0,Math.hypot(v.x-g.x,v.y-g.y)-BT.siegeNear)*(marching(B,tg)?BT.farMissMarch:BT.farMiss);return{x:v.x+(Math.random()-.5)*20,y:v.y+(Math.random()-.5)*w};
}
// The standing house nearest to the battery that no other battery is busy with.
function nextHouse(B,r){const taken=new Set(B.regs.filter(o=>o!==r&&o.side===r.side&&o.n).map(o=>o.houseTarget)),up=B.town.filter(h=>!h.gone),free=up.filter(h=>!taken.has(h));
  return(free.length?free:up).sort((a,b)=>Math.hypot(a.x+a.w/2-r.x,a.y-r.y)-Math.hypot(b.x+b.w/2-r.x,b.y-r.y))[0]||null}
// Far away a line that stands is a sure target; one that marches is hard to hit.
const marching=(B,t)=>!t.house&&B.t-(t.movedT??-9)<1;
function guns(B,r,tg,d,dt){
  // Alone with the enemy among the guns, the crews run.
  if(!r.gar&&d<24&&!tg.broken&&!isGun(tg.type)&&!B.regs.some(o=>o.side===r.side&&o.n&&!o.broken&&isFoot(o.type)&&Math.hypot(o.x-r.x,o.y-r.y)<60))r.mor-=9*dt;
  if(r.houseTarget?.gone){r.houseTarget=null;r.retarget=0}
  if(!r.houseTarget&&ordOf(B,r)==='houses'){r.houseTarget=B.town&&r.side===0?nextHouse(B,r):null;if(!r.houseTarget){r.ord='fire';r.retarget=0;if(B.town)battleEvent(B,`${r.label}: no house left standing, firing on the enemy`);return}}
  if(r.houseTarget){const h=r.houseTarget;tg={x:h.x+h.w/2,y:h.y+h.h/2,house:true};d=Math.hypot(tg.x-r.x,tg.y-r.y)}
  // The chosen section is down: leave the breach to the foot and fire on the enemy.
  if(r.ord==='walls'&&r.wallTarget!=null&&B.seg?.[r.wallTarget]<=0){r.gap=r.wallTarget;r.wallTarget=null;r.ord='fire';r.retarget=0;battleEvent(B,`${r.label}: wall breached, firing on the men in the ruins`);return}
  if(r.goal){if(r.type==='how'&&r.hs!=='limber'){if(r.hs!=='pack'){r.hs='pack';r.ht=3}r.ht-=dt;if(r.ht<=0)r.hs='limber';return}
    if(moveToward(B,r,r.goal.x,r.goal.y,r.type==='how'?BT.howSpeed:BT.gunSpeed,dt,4)){r.goal=null;if(r.type==='how'){r.hs='deploy';r.ht=5}}return}
  // The chosen enemy is still far off: fire at the nearest one in reach instead of waiting for him.
  const inReach=e=>e?.n&&!e.hidden&&!e.broken&&!e.sheltered&&e.type!=='gen'&&!silent(e)&&Math.hypot(e.x-r.x,e.y-r.y)<firingRange(r)*.96;
  if(!tg.house&&!r.forced&&!(huntsGuns(B,r)&&isGun(tg.type)&&(d<gunReach(B,r)*.96||canClose(B,r)))&&!(B.fortKind&&r.side===0&&!huntsGuns(B,r))&&!inReach(tg)&&!(ordOf(B,r)==='walls'&&B.wallHp>0)){let bd=1e9,best=null;for(const e of B.regs)if(e.side!==r.side&&inReach(e)){const D=Math.hypot(e.x-r.x,e.y-r.y);if(D<bd){bd=D;best=e}}if(best){r.target=tg=best;d=bd}}
  if(r.type==='how')return howitzer(B,r,tg,d,dt);
  const close=isHorse(tg.type)&&d<BT.canRange,siege=!tg.house&&!close&&ordOf(B,r)==='walls'&&B.wallHp>0&&r.side===0,advanceAim=siege?siegePoint(B,r):tg,advanceD=Math.hypot(advanceAim.x-r.x,advanceAim.y-r.y);
  // Houses are big: the barrel goes up, and the shot flies high over the wall and far beyond ordinary aim.
  const duel=!tg.house&&isGun(tg.type)&&huntsGuns(B,r),reach=tg.house?BT.houseRange:duel?gunReach(B,r):BT.artRange;
  // In the open an attacking battery opens fire from afar and rolls on between the shots to where it hits best.
  const sure=tg.house||duel||siege||B.fortKind?reach:BT.siegeNear;
  if((duel?canClose(B,r):gunsRoll(B,r))&&advanceD>sure*.9&&(tg.house||ordOf(B,r)!=='stand'))moveToward(B,r,advanceAim.x,advanceAim.y,BT.gunSpeed,dt,sure*.85);
  if(d<22&&!tg.house)melee(B,r,tg,dt);
  for(const g of r.men){if(!g.alive||g.role)continue;const crew=g.crew.filter(c=>c.alive).length;if(!crew)continue;g.cd-=dt*(1-r.fat*.003)*(.35+.65*crew/3);if(g.cd>0)continue;
    const dd=Math.hypot(tg.x-g.x,tg.y-g.y),walls=!!tg.house||siege;
    if(dd<=BT.canRange&&!walls){let quota=Math.round(5*eff(B,r)*Math.max(.55,B.k)+Math.random()*2);
      for(const e of B.regs){if(quota<=0)break;if(e.side===r.side||!e.n||Math.hypot(e.x-g.x,e.y-g.y)>BT.canRange*1.6)continue;
        const fm=flankMult(r,e),pk=eff(B,r)*BT.canHit*cover(B,e)*fm*(isHorse(e.type)?.55:1),ax=tg.x-g.x,ay=tg.y-g.y,al=Math.hypot(ax,ay)||1;
        for(const m of targets(e)){if(!m.alive)continue;const dx=m.x-g.x,dy=m.y-g.y,dl=Math.hypot(dx,dy);if(dl>BT.canRange*1.15||(dx*ax+dy*ay)/(dl*al||1)<.9)continue;if(quota>0&&Math.random()<pk){kill(B,m,fm,{reg:r,kind:'canister',flank:fm});quota--}}}
      g.shotT=B.t;if(B.fx)B.fx.cannon(g,r.side,true,tg);g.cd=g.cd0=BT.artReload*.8;r.fired=true;
    }else if(dd<=reach||walls){
      const aim=aimAt(B,r,g,tg);if(!aim)continue;const L=Math.hypot(aim.x-g.x,aim.y-g.y)||1;if(L>reach)continue;const over=B.town&&!tg.house&&!aim.gap&&r.side===0&&(walls||inside(B,aim.x,aim.y))&&Math.random()<(walls?.34:.2);
      const far=Math.random()<BT.through; // now and then a ball keeps its speed and goes on through line after line
      B.balls.push({x:g.x,y:g.y,dx:(aim.x-g.x)/L,dy:(aim.y-g.y)/L,fly:L,L,roll:far?BT.farRoll:BT.bounce,far,side:r.side,reg:r,hit:new Set(),bnc:0,over});
      g.shotT=B.t;if(B.fx)B.fx.cannon(g,r.side,false);g.cd=g.cd0=BT.artReload*(.85+Math.random()*.3)*(walls||duel||dd<BT.siegeNear?1:marching(B,tg)?BT.farAimMarch:BT.farAim);r.fired=true;
    }
  }
}
// howitzers travel limbered on a wagon, must unlimber (deploy) before firing, and lob shells that burst behind walls
function howitzer(B,r,tg,d,dt){
  const duel=!tg.house&&isGun(tg.type)&&huntsGuns(B,r),reach=tg.house?Math.max(BT.houseRange,BT.howRange):duel?gunReach(B,r):BT.howRange,walls=!tg.house&&ordOf(B,r)==='walls'&&B.wallHp>0&&r.side===0,aimD=walls?Math.hypot(siegePoint(B,r).x-r.x,siegePoint(B,r).y-r.y):d;
  if(r.hs==='limber'){const held=ordOf(B,r)==='stand'&&!tg.house;if(held&&aimD>reach)return;if(!held&&aimD>reach*.9){const aim=walls?siegePoint(B,r):tg;moveToward(B,r,aim.x,aim.y,BT.howSpeed,dt,reach*.85)}else{r.hs='deploy';r.ht=5;if(B.fx)B.fx.banner(`${r.label} unlimber`)}return}
  if(r.hs==='deploy'){r.ht-=dt;if(r.ht<=0){r.hs='ready';battleEvent(B,`${r.label}: deployed and ready`)};return}
  if(r.hs==='pack'){r.ht-=dt;if(r.ht<=0)r.hs='limber';return}
  if(aimD>reach*(duel?.98:1.05)&&(duel?canClose(B,r):gunsRoll(B,r))&&(tg.house||ordOf(B,r)!=='stand')){r.hs='pack';r.ht=3;return}
  for(const g of r.men){if(!g.alive||g.role)continue;const crew=g.crew.filter(c=>c.alive).length;if(!crew)continue;g.cd-=dt*(1-r.fat*.003)*(.35+.65*crew/3);if(g.cd>0)continue;
    let aim=aimAt(B,r,g,tg);if(!aim)continue;if(B.town&&walls&&!aim.gap&&Math.random()<.5){const h=nearHouse(B,aim.x,aim.y,190);if(h)aim={x:h.x+h.w*Math.random(),y:h.y+h.h*Math.random(),over:1}}
    const L=Math.hypot(aim.x-g.x,aim.y-g.y)||1;if(L>reach*(aim.over?1.15:1))continue;
    B.shells.push({x:g.x,y:g.y,sx:g.x,sy:g.y,tx:aim.x,ty:aim.y,L,pr:0,side:r.side,reg:r,e:eff(B,r)});
    g.shotT=B.t;if(B.fx){B.fx.cannon(g,r.side,false)}g.cd=g.cd0=BT.howReload*(.85+Math.random()*.3);r.fired=true;
  }
}
function ballHits(B,b,rad,p){
  if(B.night&&b.side===1)p*=1-NIGHT.shot*nightness(B)*.7;
  for(const r of B.regs){if(r.side===b.side||!r.n||Math.abs(r.x-b.x)>90||Math.abs(r.y-b.y)>40)continue;const c=cover(B,r);
    for(const m of targets(r))if(m.alive&&!b.hit.has(m)&&Math.abs(m.x-b.x)<rad&&Math.abs(m.y-b.y)<rad){b.hit.add(m);if(Math.random()<shotChance(B,r,m,p,c)){B.fx?.impact?.(m,b.dx,b.dy);kill(B,m,1,{reg:b.reg,kind:'roundshot',flank:1,x:b.x-b.dx*10,y:b.y-b.dy*10})}}}
}
function nearWall(B,x,y){
  if(B.fortKind==='fort'){const d=Math.hypot(x-200,y-120);return d>76&&d<126}
  if(B.fortKind==='palisade'){const d=Math.hypot(x-200,y-125);return d>84&&d<108}
  return(Math.abs(y-210)<12&&x>28&&x<372)||(Math.abs(y-30)<12&&x>28&&x<372)||((Math.abs(x-40)<12||Math.abs(x-360)<12)&&y>20&&y<220);
}
// fort walls: sections that must be shot open; troops cross only through a breach
function inside(B,x,y){const k=B.fortKind;return k==='fort'?Math.hypot(x-200,y-120)<97:k==='palisade'?Math.hypot(x-200,y-125)<95:k==='capital'?x>40&&x<360&&y>30&&y<210:false}
function segOf(B,x,y){
  if(B.fortKind==='capital'){const d=[Math.abs(y-210),Math.abs(y-30),Math.abs(x-40),Math.abs(x-360)],side=d.indexOf(Math.min(...d));
    return side===0?clamp(Math.floor((x-40)/40),0,7):side===1?8+clamp(Math.floor((x-40)/40),0,7):side===2?16+clamp(Math.floor((y-30)/45),0,3):20+clamp(Math.floor((y-30)/45),0,3)}
  const cy=B.fortKind==='palisade'?125:120;return Math.floor((Math.atan2(y-cy,x-200)+Math.PI)/(Math.PI*2)*12)%12}
function segPoint(B,i){
  if(B.fortKind==='capital'){if(i<8)return{x:60+i*40,y:210};if(i<16)return{x:60+(i-8)*40,y:30};if(i<20)return{x:40,y:52+(i-16)*45};return{x:360,y:52+(i-20)*45}}
  const cy=B.fortKind==='palisade'?125:120,R=B.fortKind==='palisade'?96:100,a=(i+.5)/12*Math.PI*2-Math.PI;return{x:200+Math.cos(a)*R,y:cy+Math.sin(a)*R}}
function damageWall(B,x,y,dmg){
  if(!B.seg)return;const i=segOf(B,x,y);if(B.seg[i]<=0)return;dmg*=1-NIGHT.wall*nightness(B);B.seg[i]=Math.max(0,B.seg[i]-dmg);
  B.wallHp=B.seg.reduce((a,b)=>a+b,0)/(B.seg.length*B.segHp)*B.wallMax;
  if(B.seg[i]<=0){const p=segPoint(B,i);
    // The men on that stretch go down with it: some are killed, the others land inside.
    for(const r of B.regs)if(r.side===1&&r.wallPost!=null)for(const m of r.men)if(m.alive&&m.post?.i===i&&m.high>.4){if(Math.random()<BT.wallFall)kill(B,m,.6,{kind:'wall',x:p.x+m.post.nx*9,y:p.y+m.post.ny*9});else{m.oy-=m.post.ny*16;m.ox-=m.post.nx*16;m.wallOffset=[m.ox,m.oy];m.post=null;m.hitT=B.t}}B.breaches.push({i,x:p.x,y:p.y,t:B.t});battleInsight(B,`breach-${i}`,'A wall breach opened: troops can cross this gap; wall cover also weakens as walls take damage.',4);if(B.fx){B.fx.breach(p.x,p.y,true);if(B.fx.breachOpen)B.fx.breachOpen(p.x,p.y,B.fortKind);B.fx.banner('The wall is breached!')}}
}
const nearBreach=(B,x,y,rad)=>B.breaches.some(b=>Math.hypot(b.x-x,b.y-y)<rad);
function nearestBreach(B,x,y){let best=null,bd=1e9;for(const b of B.breaches){const d=Math.hypot(b.x-x,b.y-y);if(d<bd){bd=d;best=b}}return best}
// ---- ambush, and the false flight of the militia ----
// Ambush: into the nearest wood, flat on the ground, and nobody sees them. They fire all together when the enemy is close, and fight on from there.
const AMBUSH={near:92,close:44,shock:16};
const canAmbush=(B,r)=>isWild(r.type)&&!B.fortKind&&B.terrain==='forest'&&!!B.groves?.length&&r.n>0&&!r.broken;
const canFallBack=(B,r)=>r.type==='mil'&&!B.fortKind&&r.n>0&&!r.broken;
function groveFor(B,r){const taken=new Set(B.regs.filter(o=>o!==r&&o.side===r.side&&o.n).map(o=>o.grove).filter(Boolean)),back=r.side===0?1:-1;
  // The woods between the armies come first: there the enemy has to pass.
  const mid=g=>g[4]?0:500,near=(a,b)=>mid(a)+Math.hypot(a[0]-r.x,a[1]-r.y)-mid(b)-Math.hypot(b[0]-r.x,b[1]-r.y),free=B.groves.filter(g=>!taken.has(g)&&!B.regs.some(e=>e.side!==r.side&&e.n&&!e.hidden&&e.type!=='gen'&&Math.hypot(e.x-g[0],e.y-g[1])<(mid(g)?80:46)));
  return free.filter(g=>(r.y-g[1])*back>-60).sort(near)[0]||null}
function orderAmbush(B,r){if(!canAmbush(B,r))return false;const g=groveFor(B,r);if(!g)return false;r.grove=g;r.ord='ambush';r.goal=r.forced=r.focusMan=null;r.hidden=false;r.formOrder=null;
  // Ordered before the armies meet, they have been lying there since the night.
  if(B.fightT==null&&B.t<12)lieDown(B,r);return true}
function lieDown(B,r){const g=r.grove;r.x=g[0];r.y=g[1];if(r.form!=='line')changeFormation(r,'line');r.forming=false;r.formT=9;for(const m of r.men){m.x=m.px=r.x+m.ox;m.y=m.py=r.y+m.oy}r.hidden=true;r.moving=false;if(B.fx?.hide)B.fx.hide(r)}
function orderFallBack(B,r){if(!canFallBack(B,r))return false;r.ord='fallback';r.goal=r.forced=r.focusMan=null;r.hidden=false;r.grove=null;r.fallStep=0;r.fallT=null;
  fallPlaces(B,r);return true}
// They stand out in front of their own line, alone, as a bait, and go on with it when it advances.
function fallPlaces(B,r){const own=B.regs.filter(o=>o!==r&&o.side===r.side&&o.n&&!o.broken&&isFoot(o.type)&&!isWild(o.type)),back=r.side===0?1:-1,front=own.length?own.reduce((m,o)=>back>0?Math.min(m,o.y):Math.max(m,o.y),own[0].y):r.y;
  r.fallHome=clamp(front+back*26,20,FH-20);r.fallFront=clamp(front-back*58,20,FH-20)}
// The moment of an ambush: every musket at once, and the enemy loses heart.
function spring(B,r,tg,d){
  r.hidden=false;r.grove=null;r.ord='attack';r.retarget=0;if(!tg?.n)return;
  faceFormation(r,tg.x,tg.y,false);r.ord='ready';r.trap=B.t+22;r.fromAmbush=true;volley(B,r,tg,Math.min(d,40),firingRange(r),BT.infHit*1.33,2);r.fromAmbush=false;r.reload=BT.infReload*.6;r.mor=100;r.volleyT=B.t;const shock=AMBUSH.shock+(r.ranger?RANGER.shock:0);tg.mor-=shock*(tg.gren?.6:1);tg.muddle=B.t+3;tg.reload=Math.max(tg.reload,2.5);for(const o of B.regs)if(o!==tg&&o.side===tg.side&&o.n&&!o.broken&&o.type!=='gen'&&Math.hypot(o.x-tg.x,o.y-tg.y)<90)o.mor-=3;
  battleInsight(B,`ambush-${r.id}`,`${formationName(r)} fired from an ambush in the woods: ${formationName(tg)} lost ${Math.round(shock*(tg.gren?.6:1))} morale and its order.`,4);if(B.fx?.ambush)B.fx.ambush(r)}
// What a unit with one of these orders does in this moment. True: it does nothing else.
function wildOrder(B,r,tg,d,dt){
  if(r.ord==='ambush'){const g=r.grove;if(!g){r.ord='attack';return false}
    let near=null,nd=1e9;for(const e of B.regs)if(e.side!==r.side&&e.n&&!e.broken&&!e.hidden&&e.type!=='gen'&&!silent(e)){const D=Math.hypot(e.x-r.x,e.y-r.y);if(D<nd){nd=D;near=e}}
    if(!r.hidden){if(near&&nd<62){r.ord='attack';r.grove=null;r.retarget=0;return false}
      if(r.form!=='column'&&isFoot(r.type)&&!r.forming)changeFormation(r,'column');
      // Before the first shots they slip into the wood unseen and quickly.
      if(Math.hypot(r.x-g[0],r.y-g[1])<5||moveToward(B,r,g[0],g[1],BT.infSpeed*1.6,dt,3)){r.hideT=(r.hideT||0)+dt;if(r.hideT>1){r.hidden=true;r.hideT=0;if(r.form!=='line')changeFormation(r,'line');if(B.fx?.hide)B.fx.hide(r)}}return true}
    r.reload=Math.max(0,r.reload-dt);r.moving=false;
    // Nobody waits in the wood for ever: when the rest of the army is beaten, or the fight has passed them by, they come out.
    const alone=!B.regs.some(o=>o.side===r.side&&o.n&&!o.broken&&!o.hidden&&o.type!=='gen');r.lurk=(r.lurk||0)+(B.fightT!=null?dt:0);
    // They let the enemy come on, and fire into his side when he begins to pass.
    if(near){if(near!==r.prey){r.prey=near;r.preyD=nd}r.preyD=Math.min(r.preyD,nd);if(nd<(r.ranger?RANGER.close:AMBUSH.close)||nd<(r.ranger?RANGER.near:AMBUSH.near)&&(nd>r.preyD+1.5||flankMult(r,near)>1||near.melee||near.fired)){spring(B,r,near,nd);return true}}
    if(alone||r.lurk>70){r.hidden=false;r.grove=null;r.ord='attack';r.retarget=0;return false}
    return true}
  if(r.ord==='fallback'){const back=r.side===0?1:-1;
    if(!r.fallStep||r.fallStep===1)fallPlaces(B,r);
    if(!r.fallStep){if(moveToward(B,r,r.x,r.fallFront,BT.infSpeed*2.4,dt,4)||d<firingRange(r)*.9){r.fallStep=1;r.formT=0}return true}
    if(r.fallStep===1){r.reload-=dt;if(!tg)return true;if(d>firingRange(r)*.9&&(r.y-r.fallFront)*back>12){r.fallStep=0;return true}
      if(d<=firingRange(r)*.92&&r.reload<=0&&inFireArc(r,tg)&&!r.forming){volley(B,r,tg,d,firingRange(r),BT.infHit*1.33,2);r.fallStep=2;r.fallT=B.t;r.fallAt=B.t+.7;
        // Who stands close to them thinks they have won, and runs after them.
        for(const e of B.regs)if(e.side!==r.side&&e.n&&!e.broken&&isFoot(e.type)&&!isWild(e.type)&&e.target===r&&B.player!==e.side&&!['stand','ready'].includes(ordOf(B,e))&&!e.wise){e.wise=true;if(Math.random()<(e.gren?.35:.75)+(r.ranger?.15:0)){e.lured=B.t+9;e.muddle=B.t+6;if(B.fx?.lured)B.fx.lured(e,r)}}
        battleInsight(B,`fallback-${r.id}`,`${formationName(r)} fired and ran back on purpose, to draw the enemy in front of its own line.`,2);if(B.fx?.fallBack)B.fx.fallBack(r)}
      return true}
    if(B.t<r.fallAt)return true;
    if(Math.abs(r.y-r.fallHome)<5||moveToward(B,r,r.x,r.fallHome,BT.infSpeed*3.1,dt,4)||B.t-r.fallT>16){r.ord='ready';r.fallStep=0;r.fallT=null;r.retarget=0;r.formT=0;faceFormation(r,r.x,r.y-back*90,false);r.ord='ready';return true}
    r.bayonet=false;return true}
  return false}
// Rivals use the same tricks: defenders in a forest hide their irregulars beside the road, and militia may lead the enemy on.
function wildTricks(B){
  // After the trap has closed they fire on from the trees for a while, then they do what the army does.
  for(const r of B.regs)if(r.trap&&B.t>r.trap){r.trap=0;if(r.ord==='ready')r.ord=null}
  if(B.wildSet)return;B.wildSet=true;if(B.fortKind)return;
  for(const side of[0,1]){if(B.player===side)continue;const wild=B.regs.filter(r=>r.side===side&&isWild(r.type)&&!r.gar);let left=side===1?2:0;
    for(const r of wild.slice().sort((a,b)=>(b.type==='war')-(a.type==='war'))){if(left&&canAmbush(B,r)){const mid=B.groves.filter(g=>g[4]&&!wild.some(o=>o.grove===g)).sort(()=>Math.random()-.5)[0];
        if(mid){r.grove=mid;r.ord='ambush';lieDown(B,r);left--;continue}}
      if(canFallBack(B,r)&&!wild.some(o=>o.ord==='fallback')&&B.regs.filter(o=>o.side===side&&o.type==='inf').length>1&&Math.random()<.55)orderFallBack(B,r)}}}
function aiCommand(B,side){
  const O=B.orders[side],foe=1-side,ms=sideStr(B,side),ts=sideStr(B,foe);
  if(!ms||!ts||B.routing>=0)return;
  if(B.t>45&&ms<B.start[side]*.3&&ms<ts*.4){rout(B,side,`${sideName(side)} ordered a retreat after falling below 30% of their starting steady strength and 40% of the enemy’s remaining strength.`);if(B.fx)B.fx.banner(`${side?'The defenders':'The attackers'} sound the retreat`);return}
  const siege=side===0&&B.fortKind;
  if(siege){
    const gap=B.breaches[0],open=stormTime(B);
    // No breach and no guns left to make one: the besiegers march away instead of standing about until dusk.
    if(!gap&&B.routing<0&&B.t>30&&!B.regs.some(r=>r.side===0&&isGun(r.type)&&!r.broken&&r.men.some(m=>!m.role&&operational(m)))){B.noGuns=B.noGuns||B.t;if(B.t-B.noGuns>18){rout(B,0,'The attackers lost their guns before they could open a breach, and gave up the siege.');return}}O.guns=open?'fire':gap?'counter':'walls';O.foot=open?'charge':(B.t>BT.limit*.85?'advance':'ready');
    // The front line walks up beside its guns instead of leaving them alone before the walls.
    const own=B.regs.filter(r=>r.side===0&&r.n&&!r.broken),bat=own.filter(r=>isGun(r.type)&&!silent(r)),gy=bat.length?Math.min(...bat.map(r=>r.y)):null,line=own.filter(r=>isFoot(r.type)),fy=line.length?Math.min(...line.map(r=>r.y)):0;
    const posted=B.regs.filter(r=>r.side===1&&r.n&&!r.broken&&r.wallPost!=null),top=posted.length?Math.max(...posted.map(r=>r.y)):null;
    if(open){for(const r of line)if(r.escort){r.escort=false;r.goal=null}}
    else if(gy!=null)for(const r of line)if(r.row===0&&!r.goal&&!r.melee){
        // Men on the walls draw fire: the front line comes on to musket range and shoots it out with them.
        const y=top!=null?Math.min(gy+18,top+BT.infRange*.86):gy+18,x=top!=null?FW/2+(r.x-FW/2)*(B.fortKind==='capital'?.95:.64):r.x;
        if(!r.siegeLine&&r.y-y>(top!=null?8:30)&&(top==null||gy-top<BT.siegeNear*1.15)){r.goal={x,y};r.escort=true;r.siegeLine=top!=null}}O.horse=open?'auto':'wait';return}
  // Only guns are left over there: go and take them.
  if(!B.regs.some(r=>r.side===foe&&r.n&&!r.broken&&!isGun(r.type)&&r.type!=='gen')){O.foot='charge';O.horse='charge';return}
  const engaged=B.t-(B.lastVolley||-99)<4&&(B.fireT||0)>8;
  const foeHorseLoose=B.regs.some(r=>r.side===foe&&r.n&&isHorse(r.type)&&r.mode==='charge');
  if(engaged&&!foeHorseLoose&&O.horse!=='flank')O.horse='flank';
  else if(foeHorseLoose&&O.horse==='flank')O.horse='auto';
  if(B.regs.some(r=>r.side===side&&r.n&&r.type==='how'))O.guns='fire';
  if(engaged)massVolley(B,side);
}
// A small, bounded personal-space correction prevents ranks merging during turns.
// Spatial buckets keep this linear in normal formations, including large battles.
function separateRanks(B,dt){
  const grid=new Map(),cell=16;
  for(const r of B.regs)if(!isGun(r.type))for(const m of r.men)if(m.alive&&!m.post&&!(m.high>0)){
    const bx=Math.floor(m.x/cell),by=Math.floor(m.y/cell),radius=(isHorse(r.type)||r.type==='gen'?6.5:4.3)*(r.displayScale||1);
    for(let y=by-1;y<=by+1;y++)for(let x=bx-1;x<=bx+1;x++)for(const other of grid.get(`${r.side}:${x}:${y}`)||[]){
      const n=other.m,dx=m.x-n.x,dy=m.y-n.y,d=Math.hypot(dx,dy),gap=radius+other.radius;
      if(d>=gap)continue;const ux=d>.001?dx/d:1,uy=d>.001?dy/d:0,push=Math.min((gap-d)*.5,dt*3);
      m.x+=ux*push;m.y+=uy*push;n.x-=ux*push;n.y-=uy*push;
    }
    const key=`${r.side}:${Math.floor(m.x/cell)}:${Math.floor(m.y/cell)}`;if(!grid.has(key))grid.set(key,[]);grid.get(key).push({m,radius});
  }
}
// ---- who still stands ----
// Every unit decides for itself, by its own losses and by what happens close to it. A battery whose crews are whole stays at its guns until the enemy is upon it.
const unhurt=r=>isGun(r.type)&&!r.broken&&r.men.filter(m=>!m.role&&operational(m)).length>=r.men.filter(m=>!m.role).length*.75;
function staysOn(B,r){if(!r.n||r.broken||r.type==='gen')return false;if(!isGun(r.type))return r.n>=r.n0*.45&&r.mor>=35;
  if(silent(r))return false;if(B.regs.some(e=>e.side!==r.side&&e.n&&!e.broken&&e.type!=='gen'&&Math.hypot(e.x-r.x,e.y-r.y)<firingRange(r)))r.busyT=B.t;r.busyT=r.busyT??B.t;return B.t-r.busyT<12}
// Comrades who run past shake the others; a battery that was not hit looks on and keeps firing.
function spreadFear(B,r){if(B.fortKind)return; // behind and before walls everyone has his own task
  for(const o of B.regs){if(o===r||!o.n||o.broken||o.type==='gen'||unhurt(o))continue;const D=Math.hypot(o.x-r.x,o.y-r.y);if(o.side===r.side){if(D<75)o.mor-=6*(o.gren?.5:1)}else if(D<130)o.mor=Math.min(100,o.mor+4)}}
// The army as a whole is beaten when its strength is nearly gone and nobody is left who wants to fight.
function beaten(B,s){for(const r of B.regs)if(r.side===s&&r.n&&!r.broken&&r.type!=='gen'&&!isGun(r.type)&&!staysOn(B,r)){r.broken=r.spent=true;leaveWallPost(r);r.target=null;r.dug=false;if(B.fx?.panic)B.fx.panic(r)}
  if(B.fortKind&&s===1&&sideStr(B,1)<(B.start[1]||1)*.2)return true;
  // A fortress is given up when nobody is left to man the walls: its guns alone do not hold it.
  const keep=B.fortKind&&s===1;return !B.regs.some(r=>r.side===s&&!(keep&&isGun(r.type))&&staysOn(B,r))}
function rout(B,s,reason){if(B.routing<0){B.end={t:B.t,ran:B.regs.filter(r=>r.side===s&&r.type!=='gen'&&r.broken&&!r.spent).length};B.routing=s;B.loser=s;for(const r of B.regs)if(r.side===s)r.routing=true;B.endReason=reason||`${sideName(s)} withdrew from the field.`;if(B.fx)B.fx.rout(s)}}
function stepBattle(B,dt){
  B.t+=dt;B.pairs=new Set();armedVolleys(B);
  for(const r of B.regs)for(const m of r.men){m.px=m.x;m.py=m.y}
  watchWalls(B,dt);feedWalls(B,dt);
  if(B.seg)for(const r of B.regs)if(r.sheltered&&(B.breaches.length||r.goal||r.moving||r.wallPost!=null||r.broken||B.routing===1||sallies(B,r)))leaveShelter(r,B.breaches.length&&B.routing<0);
  if(B.t-(B.lastVolley||-99)<4)B.fireT=(B.fireT||0)+dt;
  if((B.cmdT=(B.cmdT||0)-dt)<=0){B.cmdT=2;for(const sd of[0,1])if(B.player!==sd)aiCommand(B,sd)
    formLines(B);
    // An army sent to attack walls keeps its guns busy by itself: first the wall, then the men behind the gap.
    const O=B.orders[0];if(B.player===0&&B.seg&&O.foot==='attack'&&B.breaches.length&&(O.guns==='walls'||O.guns==='counter'&&B.gunsAuto)){B.gunsAuto=true;O.guns=stormTime(B)?'fire':'counter'}}
  // The last enemy gun is silent: the player's guns go over to the troops by themselves, and say so.
  if(B.player>=0&&B.routing<0&&B.cmdT===2){const O=B.orders[B.player],auto=B.gunsAuto&&B.player===0,U=B.regs.filter(r=>r.side===B.player&&isGun(r.type)&&r.n&&!r.broken&&ordOf(B,r)==='counter'&&!(auto&&!r.ord));
    if(U.length&&!liveGuns(B,B.player).length){for(const r of U)if(r.ord)r.ord='fire';if(O.guns==='counter'&&!auto)O.guns='fire';if(B.fx)B.fx.banner('The enemy guns are silent. Firing on the troops')}
    // Something keeps them from the enemy guns: the player hears it once, and again only when the reason changes.
    else if(U.length){const why=gunsNote(B,U);if(why&&/bar|reach/.test(why)&&why!==B.gunsSaid&&B.fx)B.fx.banner(why);if(why)B.gunsSaid=why}}
  // Men in a trench let the enemy come and go out to meet him only after half a minute of fire. A trench is stormed step by step, not in one march.
  if(B.trench){if(B.player!==1&&B.orders[1].foot==='stand'&&(B.fireT||0)>28)B.orders[1].foot='advance';if(B.player!==0&&B.orders[0].foot==='advance')B.orders[0].foot='attack'}
  if(B.t>4&&B.player!==1&&!B.fortKind&&B.orders[1].foot==='hold'&&!B.aiMet&&B.regs.some(r=>r.side===1&&r.n&&(isHorse(r.type)||isGun(r.type))&&!r.gar)){B.aiMet=true;B.orders[1].foot='advance';if(B.fx)B.fx.banner('The defenders advance to meet the attack')}
  wildTricks(B,dt);
  if((B.sideT=(B.sideT||0)-dt)<=0){B.sideT=.5;guardSides(B);squares(B)}
  for(const r of B.regs){if(r.focusMan&&!personnelTarget(r)){r.focusMan=null;r.forced=null;r.target=null;r.retarget=0}r.moving=false;r.melee=false;r.fired=false;r.atWall=false;r.bayonet=r.bayonet&&r.n>0&&ordOf(B,r)!=='hold'&&r.target&&Math.hypot(r.target.x-r.x,r.target.y-r.y)<70}
  for(const r of B.regs){if(!r.n)continue;const back=r.side===0?1:-1;
    if(r.fixUntil&&(r.broken||B.routing===r.side))r.fixUntil=0;
    if(B.routing===r.side){leaveWallPost(r);if(r.y>10&&r.y<FH-10)r.y+=back*15*dt;r.moving=true;continue}
    if(r.square&&(r.broken||r.goal||r.wallPost!=null||ordOf(B,r)!=='ready'))leaveSquare(r);
    const G=inAura(B,r);
    drums(B,r,dt);
    if(r.flagFell!=null&&B.t>r.flagFell+2.6)raiseFlag(B,r);
    r.mor=Math.min(100,r.mor+dt*((r.flagman&&r.flagman.alive?.5:0)+(r.drummer&&r.drummer.alive?.8:0)+(G?G.rec:0)+(r.broken?.8:0)+(r.dug?.3:0)));
    if(r.type==='gen'){generalFires(B,r,dt);if(B.player===r.side&&B.orders[r.side].foot==='stand'&&!B.regs.some(o=>o.side===r.side&&isFoot(o.type)&&(o.goal||o.ord&&o.ord!=='stand')))continue;
      let sx=0,sy=0,k=0;for(const o of B.regs)if(o.side===r.side&&o.n&&!o.broken&&o.type!=='gen'&&!isHorse(o.type)){sx+=o.x;sy+=o.y;k++}
      if(k)moveToward(B,r,sx/k,sy/k+48*back,20,dt,4);continue}
    if(!r.warned&&r.mor<30){r.warned=true;battleInsight(B,`wavering-${r.id}`,`${formationName(r)} fell below 30 morale: fighting efficiency reduced by 40%.`,2)}
    if(!r.broken&&r.mor<8){r.broken=true;if(B.fx&&B.fx.panic)B.fx.panic(r);spreadFear(B,r);leaveWallPost(r);r.target=null;r.dug=false;battleInsight(B,`break-${r.id}`,`${formationName(r)} breaks and runs!`,4)}
    if(r.fixUntil&&r.broken)r.fixUntil=0;
    if(r.broken){if(r.mor>45&&!r.spent){r.broken=false;gatherMen(r);if(B.fx)B.fx.banner(`${r.label} regains its courage!`)}else{if(r.y>10&&r.y<FH-10)r.y+=back*14*dt;r.moving=true;continue}}
    if(!r.target||!r.target.n||r.target.hidden||(r.retarget-=dt)<=0||(r.forced&&r.target!==r.forced)){r.target=pickTarget(B,r);r.retarget=1.5}
    const tg=r.target;if(!tg){if(r.ord==='ambush')wildOrder(B,r,null,1e9,dt);continue}
    const d=Math.hypot(tg.x-r.x,tg.y-r.y);
    if(r.fixUntil){if(d<28){r.fixUntil=0;battleEvent(B,`${r.label}: bayonet preparation interrupted by the enemy.`)}
      else if(B.t>=r.fixUntil){r.fixUntil=0;r.bayonetsFixed=true;battleEvent(B,`${r.label}: bayonets fixed — ready to charge or hold against cavalry.`)}
      else continue}
    // Told to charge they go at once and fix bayonets on the run; only against horsemen they halt for it.
    if(r.fixRun&&B.t>=r.fixRun){r.fixRun=0;r.bayonetsFixed=true}
    const horseNear=isFoot(r.type)&&!r.bayonetsFixed&&B.regs.some(e=>e.side!==r.side&&e.n&&isHorse(e.type)&&Math.hypot(e.x-r.x,e.y-r.y)<130);
    if(prompt(B,r)&&charging(B,r)&&!horseNear){if(!r.fixRun&&canFixBayonets(B,r))r.fixRun=B.t+3}
    else if(isFoot(r.type)&&!r.bayonetsFixed&&(ordOf(B,r)==='charge'||horseNear)&&fixBayonets(B,r,false))continue;

    if(WILD_ORDS.includes(r.ord)&&r.wallPost==null){if(wildOrder(B,r,tg,d,dt))continue}
    if(marchToWall(B,r,dt))continue;
    if(isFoot(r.type)&&!r.manualFace&&!r.forming&&!inFireArc(r,tg)&&d>=22){const saved={ord:r.ord,goal:r.goal,forced:r.forced};faceFormation(r,tg.x,tg.y,false);Object.assign(r,saved)}
    if(isFoot(r.type))foot(B,r,tg,d,dt);else if(isHorse(r.type))horse(B,r,tg,d,dt);else guns(B,r,tg,d,dt);
  }
  for(const r of B.regs){
    if(r.wallPost!=null){r.formT+=dt;const quiet=!B.alarm&&!r.moving&&r.wallAt?.length>2;for(const m of r.men){if(quiet&&m.beat!=null&&m.high>.95&&m.alive){[m.ox,m.oy]=patrol(B,r,m);m.patrol=true}else{m.ox=m.wallOffset[0];m.oy=m.wallOffset[1];if(m.patrol&&Math.hypot(m.x-r.x-m.ox,m.y-r.y-m.oy)<2)m.patrol=false}}}
    else if(isFoot(r.type)&&r.men[0]&&r.men[0].l){
      const far=!r.target||Math.hypot(r.target.x-r.x,r.target.y-r.y)>firingRange(r)*1.3,want=r.formOrder||(ordOf(B,r)==='ready'?'line':r.forming?r.form:r.moving&&!fixedGuard(B,r)&&!r.bayonet&&!r.melee&&!r.broken&&far?'column':'line');
      if(want!==r.form){r.formSw+=dt;if(r.formSw>(want==='line'?.4:1)){changeFormation(r,want)}}else r.formSw=0;
      r.formT+=dt;for(const m of r.men){const q=formationOffset(r,r.form==='column'?m.c:m.l);m.ox=q[0];m.oy=q[1]}}
    r.stillT=r.moving?0:(r.stillT||0)+dt;
    if(r.moving&&r.dug){r.dug=false;r.digT=0}
    const load=r.melee?10:r.moving?(isHorse(r.type)&&r.mode==='charge'?6:r.bayonet?4:1.2):r.fired?.3:-3;
    r.fat=clamp(r.fat+load*dt,15*(r.worn||0),100);
    if(r.type!=='gen'&&r.fat>=60&&(r.melee||r.fired))battleInsight(B,`fatigue-${r.id}`,`${formationName(r)} fought with high fatigue: fighting efficiency was reduced by ${Math.round(r.fat*.4)}% at that moment. Resting out of melee restores fatigue.`,3);
    const flight=(r.broken||B.routing===r.side)&&r.moving&&!B.done,rush=isHorse(r.type)&&r.mode==='charge'?r.rush||0:0;
    // Marching through their own gate, the men close up and file between the doors.
    const doors=r.moving&&!r.broken?gateFor(B,r):null,gate=doors&&Math.abs(r.x-doors.x)<34&&Math.abs(r.y-doors.y)<62?doors:null;
    for(const m of r.men){if(!m.alive)continue;let tx=r.x+m.ox,ty=r.y+m.oy;if(r.melee){const phase=B.t*2.8+m.rank*1.9+m.ox*.43;tx+=Math.sin(phase)*1.8;ty+=Math.cos(phase*.83)*1.4}
      if(r.lane&&r.laneT===B.t){tx=Math.max(2,Math.min(FW-2,r.x+m.ox*.34));ty=r.y+m.oy*1.9+(manHash(m,3)-.5)*12}
      else if(gate){const k=clamp((Math.abs(m.y-gate.y)-9)/34,.13,1);tx=gate.x+(tx-gate.x)*k}
      else if(rush&&!m.role){const h=manHash(m,3),fwd=r.target?.n?Math.sign(r.target.y-r.y)||1:0;ty+=fwd*(h-.62)*20*rush;tx+=(manHash(m,5)-.5)*9*rush}
      if(r.muddle>B.t&&!m.role){tx+=(manHash(m,3)-.5)*15;ty+=(manHash(m,5)-.5)*17}
      // The rank that fires stands still for a moment while the others walk on.
      if(r.formOrder==='line'&&r.moving&&m.shotT!=null&&B.t-m.shotT<.9&&!r.melee&&!flight&&!r.forming){m.halt=B.t+1.6;tx=m.x;ty=m.y}
      if(flight)runAway(B,r,m,dt);
      else if(isFoot(r.type)&&r.form&&(r.forming||r.formT<4)&&!r.melee&&!r.broken){const dx=tx-m.x,dy=ty-m.y,dd=Math.hypot(dx,dy),st=Math.min(dd,dt*(BT.infSpeed*1.7+(r.moving?BT.infSpeed:0)));if(dd>.01){m.x+=dx/dd*st;m.y+=dy/dd*st}}
      else if(m.patrol){const dx=tx-m.x,dy=ty-m.y,dd=Math.hypot(dx,dy),st=Math.min(dd,dt*(B.alarm?30:11));if(dd>.01){m.x+=dx/dd*st;m.y+=dy/dd*st}}
      else{const k=1-Math.exp(-dt*(isHorse(r.type)?4:2.4));m.x+=(tx-m.x)*k;m.y+=(ty-m.y)*k}
      if(r.wallPost!=null||m.high>0)climb(B,r,m,dt);
      if(B.town&&m.y<224&&m.x>30&&m.x<370&&!m.crew)clearOfHouses(B,m);
      const dist=Math.hypot(m.x-m.px,m.y-m.py);m.gait=(m.gait||0)+dist*(isHorse(r.type)?.4:.95);m.walk+=(Math.min(1,dist/dt*.5)-m.walk)*(1-Math.exp(-dt*8))}
    if(r.forming){const live=r.men.filter(m=>m.alive);r.formProgress=live.length?live.filter(m=>Math.hypot(m.x-r.x-m.ox,m.y-r.y-m.oy)<4).length/live.length:1;
      if(r.melee||r.broken||r.formT>=2.6&&r.formProgress>=.9||r.formT>5)r.forming=false}
    for(const c of r.crews)if(c.alive){c.x=c.gun.x+c.ox;c.y=c.gun.y+c.oy}
  }
  separateRanks(B,dt);
  for(const b of B.balls){const s=BT.ballSpeed*dt,travel=b.fly>0?Math.min(s,b.fly):s;b.x+=b.dx*travel;b.y+=b.dy*travel;
    if(b.fly>0){b.fly-=s;if(b.fly<=0){
      if(b.over){b.over=false;const h=nearHouse(B,b.x,b.y,150);if(h){const dx=h.x+h.w*(.2+Math.random()*.6)-b.x,dy=h.y+h.h*.6-b.y,L=Math.hypot(dx,dy)||1;b.dx=dx/L;b.dy=dy/L;b.fly=b.L=L;continue}}
      if(b.side===0&&B.town){const h=standingHouse(B,b.x,b.y);if(h){hitHouse(B,h,7,.12,b.x,b.y);b.roll=0;ballHits(B,b,7,.9);continue}}
      if(B.fx)B.fx.dust(b.x,b.y,true);ballHits(B,b,b.side===0&&nearBreach(B,b.x,b.y,RUIN)?10:6,.9);
      // Standing stone stops a ball; through a gap it goes on and rolls into the men behind.
      if(B.wallHp>0&&b.side===0&&nearWall(B,b.x,b.y)&&(!B.seg||B.seg[segOf(B,b.x,b.y)]>0)){damageWall(B,b.x,b.y,B.fortKind==='palisade'?6:B.fortKind==='fort'?3.6:B.town?6:4.5);b.roll=0;if(B.fx)B.fx.breach(b.x,b.y,false)}}}
    else{const h=b.side===0&&B.town&&standingHouse(B,b.x,b.y,1);if(h){hitHouse(B,h,5,.08,b.x,b.y);b.roll=0;continue}b.roll-=s;b.bnc+=s;if(b.bnc>28){b.bnc=0;if(B.fx)B.fx.dust(b.x,b.y,false)}ballHits(B,b,b.far?5:3.5,b.far?.95:.85)}}
  B.balls=B.balls.filter(b=>b.fly>0||b.roll>0);
  for(const sh of B.shells){sh.pr+=BT.shellSpeed*dt/sh.L;sh.x=sh.sx+(sh.tx-sh.sx)*Math.min(1,sh.pr);sh.y=sh.sy+(sh.ty-sh.sy)*Math.min(1,sh.pr);
    if(!sh.whistled&&sh.pr>=.55){sh.whistled=true;B.fx?.whistle?.(sh.tx,sh.ty)}
    if(sh.pr>=1){sh.done=true;if(B.fx)B.fx.shell(sh.tx,sh.ty);
      if(B.town&&sh.side===0)for(const h of B.town)if(!h.gone&&Math.hypot(h.x+h.w/2-sh.tx,h.y+h.h/2-sh.ty)<BT.shellR+6)hitHouse(B,h,9,.35,sh.tx,sh.ty);
      for(const r of B.regs){if(r.side===sh.side||!r.n||Math.abs(r.x-sh.tx)>80||Math.abs(r.y-sh.ty)>50)continue;const c=cover(B,r,true);
        for(const m of targets(r))if(m.alive&&Math.hypot(m.x-sh.tx,m.y-sh.ty)<BT.shellR&&Math.random()<shotChance(B,r,m,(B.fortKind&&sh.side===0?.62:.45)*(inRuin(B,m)?1.38:1)*sh.e,c))kill(B,m,1.3,{reg:sh.reg,kind:'shell',flank:1,x:sh.tx,y:sh.ty})}
      if(B.wallHp>0&&sh.side===0&&nearWall(B,sh.tx,sh.ty)){damageWall(B,sh.tx,sh.ty,B.town?26:14.5);
        for(const r of B.regs)if(r.side===1&&r.gar&&isGun(r.type))for(const g of r.men)if(g.alive&&!g.role&&Math.hypot(g.x-sh.tx,g.y-sh.ty)<BT.shellR*1.5)for(let k=0;k<3;k++)kill(B,g,1.2,{reg:sh.reg,kind:'shell',flank:1,x:sh.tx,y:sh.ty});
        if(B.fx)B.fx.breach(sh.tx,sh.ty,true)}}}
  B.shells=B.shells.filter(s=>!s.done);if(B.town)burnHouses(B,dt);
  if(B.routing<0&&B.t-B.lastChk>.5){B.lastChk=B.t;
    const fa=sideStr(B,0)/(B.start[0]||1),fd=sideStr(B,1)/(B.start[1]||1);
    if(fa<(B.fortKind?.2:BT.breakAt)&&beaten(B,0))rout(B,0,'Attackers routed: their unbroken combat strength fell below a fifth of its starting value.');else if(fd<(B.fortKind?.2:BT.breakAt)&&beaten(B,1))rout(B,1,'Defenders routed: their unbroken combat strength fell below a fifth of its starting value.');else if(B.t>BT.limit){const loser=fa>fd?1:0;rout(B,loser,`Time limit: ${sideName(1-loser).toLowerCase()} held the field with ${Math.round((loser?fa:fd)*100)}% of their original steady strength versus ${Math.round((loser?fd:fa)*100)}%${fa===fd?' (ties favour the defenders)':''}.`) }}
  if(B.routing>=0){B.routT+=dt;
    for(const r of B.regs)if(r.side===B.routing&&r.type!=='gen')for(const m of r.men)if(m.alive&&Math.random()<.05*dt)kill(B,m);
    if(B.routT>6.5)B.done=true}
}
function runToEnd(B){const max=Math.ceil((Math.max(0,BT.limit-B.t)+10)*30);let n=0;while(!B.done&&n++<max)stepBattle(B,1/30);if(!B.done)throw new Error("Battle failed to resolve");return B}
async function runToEndAsync(B,yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0))){
  const max=Math.ceil((Math.max(0,BT.limit-B.t)+10)*30);let n=0;
  while(!B.done&&n<max){const until=Date.now()+8;let batch=0;
    do{stepBattle(B,1/30);n++;batch++}while(!B.done&&n<max&&batch<120&&Date.now()<until);
    if(!B.done)await yieldFrame();
  }
  if(!B.done)throw new Error('Battle failed to resolve');return B;
}
function fracType(B,side,t){let a=0,z=0;for(const r of B.regs)if(r.side===side&&r.type===t&&!r.gar){z+=r.hp0;for(const m of r.men)if(operational(m))a+=m.hp}return z?a/z:0}
function battleLosses(B,u,side){
  const lost=zeroU();if(!u)return lost;
  for(const t of UT){if(!u[t])continue;let f=fracType(B,side,t);if(B.loser===side)f*=.85;const keep=Math.round(u[t]*f);lost[t]=u[t]-keep;u[t]=keep}
  if(B.loser!==side&&cnt(u)===0){const t=UT.reduce((b,t)=>lost[t]>lost[b]?t:b,'inf');u[t]=1;lost[t]--}
  return lost;
}
function garLoss(B,g){const l=zeroU();if(!g)return l;for(const r of B.regs)if(r.side===1&&r.gar)for(const m of r.men)if(!operational(m)&&!m.role)l[r.type]++;
  for(const t of['inf','mil'])l[t]=Math.min(g[t]||0,Math.round(l[t]/Math.max(1,menOf(B,t,1))));l.art=Math.min(g.art||0,l.art);return l}
