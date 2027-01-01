// ============ Atmosphere: night sieges that end in a smoky dawn, morning mist, low sun, torn flags ============
// Only looks: reads the battle, never changes it. o.light: 'night' (a siege from night to morning), 'mist' (a field at sunrise), or nothing.
// A battle with B.night set is a night siege without o.light. The dark holds until 55 s and the morning is full at 115 s, the same as nightness(B).
// o.dawnAt, o.dawnFor: seconds until the sky starts to change (29) and how long it takes (86), if a battle needs other times.
// Called from: drawGround, tickFx, drawBattle (five lines), drawBattleFlag, drawWallFlag, drawTower.
const airKind=v=>v?.o?.light||(v?.B?.night?'night':''),airS=(x,a,b)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)},airMix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
// Light falling from the left and from the right, by the hour: 0 deep night, .35 blue hour, .6 first sun, 1 morning.
const SKY=[[0,[80,102,158],[70,90,146]],[.25,[90,112,166],[78,98,156]],[.45,[152,140,170],[100,112,164]],[.62,[255,212,172],[178,174,200]],[.8,[255,232,202],[222,216,218]],[1,[255,242,222],[238,236,238]]];
function skyAt(h){let i=0;while(i<SKY.length-2&&h>SKY[i+1][0])i++;const a=SKY[i],b=SKY[i+1],t=clamp((h-a[0])/(b[0]-a[0]),0,1);return[airMix(a[1],b[1],t),airMix(a[2],b[2],t)]}
// The hour and how much there is of everything. v.airHour fixes the hour for a picture.
function airOf(v){const k=airKind(v);if(!k)return null;const t=v.B.t,o=v.o,h=v.airHour??(k==='night'?clamp((t-(o.dawnAt??29))/(o.dawnFor??86),0,1):.6+.4*clamp(t/(o.mistFor??110),0,1));
  const night=1-airS(h,.3,.62),sun=airS(h,.42,.64)*(1-.62*airS(h,.72,1)),mist=k==='mist'?(1-.72*airS(h,.62,1))*(o.river?1.15:1):.3*night+.62*airS(h,.3,.56)*(1-.55*airS(h,.72,1));
  return v.air={k,h,night,sun,mist,smoke:k==='night'?airS(h,.34,.62):0,T:t+(v.calm?0:0)}}
const airStamp=(w,h,draw)=>{if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c};
const glowStamp=(r,g,b,core=.35)=>airStamp(64,64,x=>{const f=x.createRadialGradient(32,32,0,32,32,32);f.addColorStop(0,`rgba(${r},${g},${b},1)`);f.addColorStop(core*.5,`rgba(${r},${g},${b},.62)`);f.addColorStop(core+.2,`rgba(${r},${g},${b},.2)`);f.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=f;x.fillRect(0,0,64,64)});
const AIR_FIRE=glowStamp(255,168,84,.4),AIR_FLASH=glowStamp(255,226,172,.45),AIR_EYE=glowStamp(112,124,150,.6),AIR_SUN=glowStamp(255,196,120,.5),AIR_EMBER=glowStamp(255,96,24,.3);
// A bank of fog, long and low, made of many soft puffs. Three of them, so that neighbours differ.
const AIR_FOG=[0,1,2].map(n=>airStamp(384,168,g=>{for(let i=0;i<70;i++){const a=Math.sin(i*12.9+n*4.1)*43758.5,u=a-Math.floor(a),b=Math.sin(i*78.2+n*9.7)*24634.6,w=b-Math.floor(b),x=62+u*260,e=1-Math.abs(x-192)/192,y=92+(w-.5)*64*e,r=18+40*e*(.35+w*.65);g.setTransform(1.45,0,0,1,x-x*1.45,0);const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,`rgba(255,255,255,${.035+.085*e*u})`);f.addColorStop(.5,`rgba(255,255,255,${(.035+.085*e*u)*.5})`);f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2)}}));
const AIR_RAYS=airStamp(256,256,g=>{g.translate(0,0);for(const[a,w,k]of[[.5,.05,.5],[.66,.09,.75],[.84,.045,.45],[.98,.08,.6],[1.16,.05,.4]]){g.save();g.rotate(a);const f=g.createLinearGradient(0,0,360,0);f.addColorStop(0,`rgba(255,214,150,${k*.55})`);f.addColorStop(.45,`rgba(255,214,150,${k*.28})`);f.addColorStop(1,'rgba(255,214,150,0)');g.fillStyle=f;for(let i=0;i<5;i++){const q=w*(1-i*.19);g.globalAlpha=.3;g.beginPath();g.moveTo(0,0);g.lineTo(360,-360*q);g.lineTo(360,360*q);g.fill()}g.restore()}});
// ---- what stands on the field ----
function airGround(v){const k=airKind(v);if(!k)return;const A=v.airSite={tents:[],fires:[],heaps:v.airSite?.heaps||[],torches:[]},o=v.o;
  if(k==='night'){
    for(const[x,y,n]of[[-38,742,0],[438,752,1],[22,876,1],[378,880,0],[-62,560,0]])A.fires.push({x,y,v:n,s:x*.37+y});
    for(const[x,y,n,yaw]of[[-78,716,0,0],[-84,770,1,2],[-44,690,1,3],[476,724,0,1],[486,782,1,3],[444,700,0,0],[-8,868,0,2],[412,868,1,3],[-104,826,0,0],[506,838,1,1],[-96,540,1,0],[-94,592,0,2]])A.tents.push({x,y,kind:'tent',v:n,yaw});
    for(const[x,y,yaw]of[[-14,640,2],[416,644,3]])A.tents.push({x,y,kind:'gabions',v:0,yaw});
    if(o.fortKind){const inside=o.fortKind==='capital'?[[150,122],[256,118]]:[[166,104]];for(const[x,y]of inside)A.fires.push({x,y,v:1,s:x,own:true});
      const plan=wallPlan(o.fortKind),step=o.fortKind==='capital'?6:o.fortKind==='fort'?5:6;for(let i=Math.floor(step/2);i<plan.length;i+=step){const w=plan[i];A.torches.push({x:w.mx,y:w.my,z:WALL_H[o.fortKind]+(w.front?5:3),seg:segOf(v.B,w.mx,w.my),s:i*1.7})}}}}
// A stretch of timber that came down burns on as a heap of black logs: high flames first, then embers and smoke.
function airTick(v,dt){const k=airKind(v);if(!k||dt<=0)return;const B=v.B,A=v.airSite;if(!A)return;airOf(v);
  if(k==='night'&&B.seg&&B.fortKind==='palisade')B.seg.forEach((hp,i)=>{if(hp>0||A.heaps.some(h=>h.seg===i))return;airHeap(v,i)});
  for(const h of A.heaps)h.l+=dt}
function airHeap(v,i,age=0){const B=v.B,A=v.airSite,plan=wallPlan(B.fortKind).filter(w=>segOf(B,w.mx,w.my)===i);if(!plan.length)return;const pick=[plan[0],plan[plan.length-1]],g=v.g;
  for(const[n,w]of pick.entries()){const x=w.mx+w.nx*(4+n*3),y=w.my+w.ny*(4+n*2);A.heaps.push({x,y,seg:i,l:age,v:(i*3+n)%4,yaw:(i+n)%4,s:i*2.3+n*5});
    if(g){const q=g.createRadialGradient(x,y,2,x,y,26);q.addColorStop(0,'rgba(18,13,9,.72)');q.addColorStop(.55,'rgba(28,21,15,.4)');q.addColorStop(1,'rgba(28,21,15,0)');g.fillStyle=q;g.save();g.translate(0,y*.45);g.scale(1,.55);g.fillRect(x-28,y-28,56,56);g.restore()}}v.terrainDirty=true}
// How high the flames of a heap still stand: 1 when it falls, embers after a minute, all but out in the morning.
const heapFire=(v,h)=>Math.min(1,h.l/1.5)*(.12+.88*Math.exp(-h.l/26))*(1-.72*(v.air?.h>.5?airS(v.air.h,.5,1):0));
function airItems(v,list){const a=airOf(v),A=v.airSite;if(!a||!A)return;const put=(y,it,px,s,d=0)=>list.push([y,null,{air:it},null,null,px,s,y+d]);
  for(const t of A.tents){const q=P(t.x,t.y);put(q[1],{piece:t},q[0],q[2])}
  for(const f of A.fires){const q=P(f.x,f.y);put(q[1],{fire:f},q[0],q[2])}
  for(const h of A.heaps){const q=P(h.x,h.y);put(q[1],{heap:h},q[0],q[2])}
  if(a.smoke>.02&&v.B.fortKind)for(const w of wallPlan(v.B.fortKind)){if(!w.front)continue;const hp=v.B.seg[segOf(v.B,w.mx,w.my)]/v.B.segHp;if(hp>0&&hp<.97){const A1=P(...w.a),B1=P(...w.b);put(Math.max(A1[1],B1[1])-.45,{soot:w,a:A1,b:B1,hp},A1[0],A1[2],19*A1[2])}}
  // Banks of mist lie between the ranks of the picture: whoever stands before one is clear, whoever stands behind it is veiled.
  if(a.mist>.03){const n=v.low?5:10,T=v.calm?0:a.T+performance.now()*.00002;for(let i=0;i<n;i++){const river=v.o.river&&i%3===0,y=river?284+i*4:60+((i*397)%820),x=((i*173+T*(1.6+i%3*.7))%760)-180,q=P(x,y);put(q[1],{fog:i,k:a.mist*(river?1.3:.72+.28*Math.sin(T*.11+i*2.1)),near:y},q[0],q[2])}}}
const airFlame=(c,x,y,z,w=1)=>{if(FLAME_STAMP)c.drawImage(FLAME_STAMP,x-z*.38*w,y-z,z*.76*w,z)};
function airItem(c,v,it,px,py,s){const a=v.air,T=v.B.t+performance.now()*.0003;c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);c.globalAlpha=1;
  if(it.piece){M3D.house(c,it.piece,px,py,s*1.2);return}
  if(it.fire){const f=it.fire,day=1-.62*(1-a.night);M3D.house(c,{kind:'campfire',v:f.v,yaw:0},px,py,s*(f.own?.9:1));for(let i=0;i<5;i++){const z=(6.5+i*37%4)*(.74+.26*Math.sin(T*(8+i*1.9)+f.s+i*2))*day*s*1.25;airFlame(c,px+(i-2)*1.5*s,py-1.6*s-(i%2)*s,z)}return}
  if(it.heap){const h=it.heap,k=heapFire(v,h);M3D.house(c,{kind:'charred',v:h.v,yaw:h.yaw},px,py,s);for(let i=0;i<7;i++){const z=(9+(i*53%7))*k*(.72+.28*Math.sin(T*(7+i*1.7)+h.s+i*2.4))*s*1.5;if(z>1.1*s)airFlame(c,px+(i-3)*4.6*s+Math.sin(i*9+h.s)*2*s,py-(1+(i*29%5))*s,z)}return}
  if(it.soot){const{a:p,b:q,hp}=it,H=WALL_H[v.B.fortKind],wood=v.B.fortKind==='palisade',al=(wood?.78:.42)*(1-hp*.75)*a.smoke;if(Math.abs(q[0]-p[0])<1)return;const top=H*(.55+.4*(1-hp)),g=c.createLinearGradient(0,p[1],0,p[1]-top*p[2]);g.addColorStop(0,`rgba(14,10,7,${al})`);g.addColorStop(.6,`rgba(20,14,10,${al*.6})`);g.addColorStop(1,'rgba(20,14,10,0)');c.fillStyle=g;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.lineTo(q[0],q[1]-top*q[2]);c.lineTo((p[0]+q[0])/2,(p[1]+q[1])/2-top*1.25*p[2]);c.lineTo(p[0],p[1]-top*p[2]);c.closePath();c.fill();return}
  if(it.fog!=null){const thin=clamp(1.25-v.view.z*.16,.25,1),w=(400+it.fog%3*70)*s,h=(128+it.fog%4*16)*s;c.globalAlpha=clamp(it.k*.74*thin,0,.68);c.drawImage(AIR_FOG[it.fog%3],px-w/2,py-h*.66,w,h);c.globalAlpha=1}}
// The low sun throws every shadow far to the right. One stroke for the whole army.
function airShadows(c,v,list){const a=airOf(v);if(!a||a.sun<.05)return;const L=a.sun*(1.25-a.h*.5)*34;c.globalAlpha=1;c.fillStyle=`rgba(34,26,44,${.24*a.sun})`;c.beginPath();
  for(const it of list){const[,m,r,,,px,s]=it;if(!m&&!r?.tree)continue;if(m&&it[0]!==(it[7]??it[0]))continue;const w=(m?isHorse(r.type)||r.type==='gen'?3.4:1.9:5)*s,l=L*s*(m?isHorse(r.type)?1.35:1:2.4),y=it[0]+1.5*s;c.moveTo(px-w*.5,y+w*.3);c.lineTo(px+l,y-l*.2);c.lineTo(px+l*.96,y-l*.2-w*.9);c.lineTo(px+w*.2,y-w*.42)}c.fill()}
// ---- light ----
// A picture an eighth of the size holds the light of the sky and of every fire; the field is multiplied by it once.
let airMap=null,airVeil=null;
function drawAir(c,v,L,Tp,vw,vh){const a=airOf(v),A=v.airSite;if(!a)return;const B=v.B,Q=8,W=bcv.width,H=bcv.height,w=Math.ceil(W/Q),h=Math.ceil(H/Q),K=BTF[0]/Q,T=B.t+performance.now()*.0002;
  if(!airMap)airMap=document.createElement('canvas');if(airMap.width!==w||airMap.height!==h){airMap.width=w;airMap.height=h}const g=airMap.getContext('2d'),white=typeof snowy==='function'&&snowy()?a.night:0,[l,r]=skyAt(a.h).map(q=>airMix(q,[72,82,108],white)),X=x=>x*K+BTF[1]/Q,Y=y=>y*K+BTF[2]/Q,rgbs=q=>`rgb(${q.map(n=>n|0).join(',')})`;
  g.globalCompositeOperation='source-over';g.globalAlpha=1;const sky=g.createLinearGradient(0,0,w,h*.35);sky.addColorStop(0,rgbs(l));sky.addColorStop(1,rgbs(r));g.fillStyle=sky;g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';
  const glows=[],lamp=(st,x,y,R,k,lift=0,halo=0,flat=.62)=>{const X0=X(x),Y0=Y(y),q=R*K;if(k<=.01||X0<-q||X0>w+q||Y0<-q||Y0>h+q)return;g.globalAlpha=Math.min(1,k);g.drawImage(st,X0-q,Y0-q*flat,q*2,q*2*flat);if(halo)glows.push([st,x,y-lift,halo,Math.min(1,k)])};
  const dark=Math.max(a.night,.16*(1-a.h)),flick=(s,f=1)=>.86+.14*Math.sin(T*7.3*f+s)*Math.sin(T*4.1*f+s*2.3),sz=(x,y)=>P(x,y);
  if(dark>.03&&A){
    // Eyes get used to the dark: every unit stands in a faint pool of moonlight, so no one is lost.
    for(const u of B.regs){if(!u.n||u.hidden)continue;const q=sz(u.x,u.y);lamp(AIR_EYE,q[0],q[1]-6*q[2],92*q[2],(.72-.34*white)*dark)}
    for(const f of A.fires){const q=sz(f.x,f.y);lamp(AIR_FIRE,q[0],q[1]-3*q[2],(f.own?86:104)*q[2],dark*flick(f.s),5*q[2],26*q[2])}
    for(const t of A.torches){if(B.seg[t.seg]<=0)continue;const q=sz(t.x,t.y);lamp(AIR_FIRE,q[0],q[1]-t.z*.7*q[2],50*q[2],.8*dark*flick(t.s,1.3),t.z*.3*q[2],12*q[2],.9)}
    for(const t of airCarried(v)){const q=sz(t.x,t.y);lamp(AIR_FIRE,q[0],q[1]-8*q[2],54*q[2],.66*dark*flick(t.s,1.2),16*q[2],11*q[2])}}
  for(const p of A?.heaps||[]){const q=sz(p.x,p.y),k=heapFire(v,p);lamp(AIR_FIRE,q[0],q[1]-4*q[2],(46+60*k)*q[2],(.25+.75*k)*Math.max(dark,.25)*flick(p.s),6*q[2],(10+22*k)*q[2])}
  for(const f of v.fires||[]){const q=sz(f.x,f.y);lamp(AIR_FIRE,q[0],q[1]-f.z*.6*q[2],52*q[2],.8*Math.max(dark,.15)*flick(f.a),f.z*.4*q[2],15*q[2])}
  for(const f of v.houses||[])if(f.fire&&!(f.gone&&B.t-f.goneT>22)){const q=sz(f.x+f.w/2,f.y+f.h);lamp(AIR_FIRE,q[0],q[1]-10*q[2],110*q[2],Math.max(dark,.15)*Math.min(1,f.fire/5)*flick(f.x),8*q[2],34*q[2])}
  // Muskets light the faces of a rank, guns light the field, a burst lights everything.
  let n=0;for(const f of v.flash){if(f.wait>0||n>(v.low?26:60))continue;n++;const q=sz(f.x,f.y),big=f.r>=5;lamp(AIR_FLASH,q[0],q[1]-(4+(f.z||0)*.6)*q[2],(big?150:46)*q[2],Math.max(dark,.1)*(big?1:.62),big?7*q[2]:(f.z||12)*.4*q[2],(big?46:13)*q[2])}
  for(const b of v.boom){const p=b.l/b.max;if(p>.5)continue;const q=sz(b.x,b.y);lamp(AIR_FLASH,q[0],q[1]-6*q[2],(120+b.r*3)*q[2],Math.max(dark,.1)*(1-p*2),6*q[2],(b.r*1.6)*q[2])}
  for(const s of B.shells){const q=sz(s.x,s.y);lamp(AIR_FIRE,q[0],q[1],56*q[2],.5*dark)}
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.imageSmoothingEnabled=true;c.globalCompositeOperation='multiply';c.drawImage(airMap,0,0,w,h,0,0,w*Q,h*Q);
  // What the air itself adds: the blue of the night, the low sun from the upper left and its shafts through smoke and mist. Gathered small, laid on once.
  if(a.night>.05||a.sun>.03){if(!airVeil)airVeil=document.createElement('canvas');if(airVeil.width!==w||airVeil.height!==h){airVeil.width=w;airVeil.height=h}const e=airVeil.getContext('2d'),R=Math.max(w,h*.8);e.globalCompositeOperation='source-over';e.globalAlpha=1;e.fillStyle=rgbs(airMix([0,0,0],[9,14,29],a.night));e.fillRect(0,0,w,h);e.globalCompositeOperation='lighter';
    if(a.sun>.03){e.globalAlpha=.27*a.sun;e.drawImage(AIR_SUN,-R*.75,-R*.75,R*1.5,R*1.5);if(AIR_RAYS){e.globalAlpha=a.sun*(.16+.05*Math.sin(T*.23))*Math.min(1,a.mist+a.smoke*.6+.2);e.drawImage(AIR_RAYS,-w*.1,-h*.06,R*1.35,R*1.35)}}
    c.globalCompositeOperation='lighter';c.globalAlpha=1;c.drawImage(airVeil,0,0,w,h,0,0,w*Q,h*Q)}c.globalCompositeOperation='lighter';
  c.setTransform(BTF[0],0,0,BTF[0],BTF[1],BTF[2]);
  for(const[st,x,y,R,k]of glows){c.globalAlpha=k*(.5*dark+.14);c.drawImage(st,x-R,y-R,R*2,R*2)}
  if(A)for(const h of A.heaps){const q=sz(h.x,h.y),s=q[2],k=.35+.65*heapFire(v,h);for(let i=0;i<9;i++){const u=wallHash(h.s*7,i),e=(1+1.5*wallHash(i,h.s))*s*1.3;c.globalAlpha=k*(.45+.55*Math.sin(T*(1.3+u*2)+i*2));if(c.globalAlpha>.02&&k*(.45+.55*Math.sin(T*(1.3+u*2)+i*2))>.02)c.drawImage(AIR_EMBER,q[0]+(u-.5)*34*s-e,q[1]-(1+5*wallHash(i,3+h.s))*s-e,e*2,e*2)}}
  c.globalCompositeOperation='source-over';
  // Flames of the torches, over the light.
  if(A&&a.h<.66){const f=(x,y,s,e,k)=>{const z=(5.6+1.1*Math.sin(T*9+e)+.7*Math.sin(T*15+e*3))*s*k;c.globalAlpha=.95;airFlame(c,x+Math.sin(T*4+e)*.35*s,y,z,1.15)},k=1-airS(a.h,.5,.66);
    for(const t of A.torches){if(B.seg[t.seg]<=0)continue;const q=sz(t.x,t.y),s=q[2],y=q[1]-t.z*s;c.globalAlpha=1;c.strokeStyle='#3a2414';c.lineWidth=.9*s;c.beginPath();c.moveTo(q[0],y+5*s);c.lineTo(q[0],y-.3*s);c.stroke();f(q[0],y+.6*s,s,t.s,k)}
    for(const t of airCarried(v)){const q=sz(t.x,t.y),s=q[2],y=q[1]-21*s;c.globalAlpha=1;c.strokeStyle='#3a2414';c.lineWidth=.8*s;c.beginPath();c.moveTo(q[0],y+9*s);c.lineTo(q[0]+.6*s,y);c.stroke();f(q[0]+.6*s,y+.8*s,s,t.s,k*.92)}}
  // Shells: a burning fuse that spits sparks along the curve.
  for(const s of B.shells){const N=v.low?7:13,pt=p=>{const q=sz(s.sx+(s.tx-s.sx)*p,s.sy+(s.ty-s.sy)*p);return[q[0],q[1]-Math.sin(Math.PI*clamp(p,0,1))*Math.min(125,s.L*.55)*q[2],q[2]]};c.globalCompositeOperation='lighter';const gk=Math.max(a.night,.25);
    for(let i=N;i>=0;i--){const p=Math.min(1,s.pr)-i*.014;if(p<0)continue;const q=pt(p),u=1-i/(N+1),j=Math.sin(i*7.1+T*30)*1.1*(1-u)*q[2],e=(i?1+2.6*u:8.5)*q[2];c.globalAlpha=gk*(i?.75*u:1);c.drawImage(i?AIR_EMBER:AIR_FIRE,q[0]+j-e,q[1]+j*.5-e,e*2,e*2)}
    const q=pt(Math.min(1,s.pr));c.globalAlpha=gk;c.fillStyle='#fff0c0';c.beginPath();c.arc(q[0],q[1],1.1*q[2],0,7);c.fill();c.globalCompositeOperation='source-over'}
  airSmoke(c,v,a,T);
  // Haze on the far side of the field.
  if(a.mist>.03){const top=Math.min(0,Tp),m=c.createLinearGradient(0,top,0,FH*.42),col=airMix([150,164,196],[250,232,212],airS(a.h,.4,.66)),k=a.k==='mist'?.5:.3;m.addColorStop(0,`rgba(${col.map(n=>n|0).join(',')},${k*a.mist*(1-.7*a.night)})`);m.addColorStop(1,`rgba(${col.map(n=>n|0).join(',')},0)`);c.globalAlpha=1;c.fillStyle=m;c.fillRect(L-5,top-5,vw+10,FH*.42-top+5)}
  c.restore();c.globalAlpha=1}
// The bearer next to a unit's colours carries a torch through the night. Men in ambush carry none, men on the walls need none.
function airCarried(v){const out=[];for(const r of v.B.regs){if(!r.n||r.hidden||r.broken||!isFoot(r.type)||r.look==='war'||r.type==='war'||r.side===1&&v.B.fortKind)continue;const m=r.sergeant?.alive?r.sergeant:r.officer?.alive?r.officer:r.men.find(m=>m.alive);if(m)out.push({x:m.x+4,y:m.y,s:(r.id||0)*3.1})}return out}
// Morning over the fort: slow columns from the burnt places, and a flat veil that hangs at the height of the walls.
function airSmoke(c,v,a,T){if(a.smoke<.03||!v.B.fortKind||!SMOKE_DARK)return;const B=v.B,A=v.airSite,src=A.src||(A.src=airSources(v)),age=1-.35*airS(a.h,.75,1),thin=clamp(1.3-v.view.z*.14,.3,1),n=v.low?7:13;if(A.heaps.length!==A.srcN){A.src=airSources(v);A.srcN=A.heaps.length}
  for(const[i,p]of A.src.entries()){const q=P(p.x,p.y),s=q[2],F=p.k;for(let j=0;j<n;j++){const u=((T*.034*(1+i%3*.12)+j/n+i*.37)%1+1)%1,rise=p.z+(118+i%3*26)*Math.pow(u,.82)*F,sway=(10*u+52*u*u)*F+Math.sin(u*7+i*2+T*.2)*5*u,R=(6+34*Math.pow(u,.8))*s*F,al=a.smoke*age*thin*F*Math.min(1,u*7)*Math.pow(1-u,1.05)*.95;const x=q[0]+sway*s,y=q[1]-rise*s,w=airS(u,.3,.8);c.globalAlpha=clamp(al*(1-w*.75)*1.15,0,1);c.drawImage(SMOKE_DARK,x-R*1.15,y-R,R*2.3,R*2);if(w>.05){c.globalAlpha=clamp(al*w*.7,0,1);c.drawImage(SMOKE_STAMP,x-R*1.3,y-R*1.1,R*2.6,R*2.1)}}}
  const[cx,cy]=wallCentre(B.fortKind),q=P(cx,cy),s=q[2];for(let i=0;i<4;i++){const w=(360+i*40)*s,h=(92+i*12)*s,x=q[0]+Math.sin(T*.05+i*1.9)*26*s+(i-1.5)*30*s,y=q[1]-(18+i*24)*s;c.globalAlpha=.5*a.smoke*age*thin;c.drawImage(AIR_FOG[i%3],x-w/2,y-h/2,w,h)}c.globalAlpha=1}
function airSources(v){const B=v.B,A=v.airSite,out=A.heaps.filter((h,i)=>i%2===0).map(h=>({x:h.x,y:h.y,z:5,k:1}));if(out.length<5)for(const w of wallPlan(B.fortKind)){const hp=B.seg[segOf(B,w.mx,w.my)]/B.segHp;if(out.length<5&&hp>0&&hp<.8&&w.k%4===1)out.push({x:w.mx,y:w.my,z:WALL_H[B.fortKind]*.7,k:.7})}const[cx,cy]=wallCentre(B.fortKind);out.push({x:cx-34,y:cy-22,z:3,k:.62},{x:cx+46,y:cy-34,z:3,k:.75});return out.slice(0,v.low?4:7)}
// ---- torn colours ----
// 0 whole, 1 to 3 more and more in rags: by the losses of the unit that carries the flag.
const tearOf=r=>{const k=r.n/Math.max(1,r.n0||r.n);return k>.86?0:k>.64?1:k>.4?2:3};
// A flag on a wall suffers with its section and with the age of the siege.
let FLAG_TEAR=0;
const wallTear=(B,x,y)=>{if(!B.seg)return 0;const hp=B.seg[segOf(B,x,y)]/B.segHp,all=B.wallHp/Math.max(1,B.wallMax),k=Math.min(hp,all+.15);return k>.9?0:k>.62?1:k>.3?2:3};
// Cuts rags and shot holes out of the cloth before it is painted.
function tearClip(c,w,h,T,seed){const H=(i,j)=>wallHash(Math.round(seed)+i,j);c.beginPath();c.moveTo(-.5,-1.4);const n=6+T;c.lineTo(w*(1-.1*T*H(1,1)),-1.4);for(let i=0;i<=n;i++){const y=-.4+(h+1)*i/n;c.lineTo(w*(1.12-(i%2?.16+.13*T:.03)*(.6+.8*H(i,2))-.05*T),y)}c.lineTo(w*(.9-.12*T),h+1.4);for(let i=0;i<T*2;i++){const x=w*(.8-.13*T*(i/2+.3)*.6-i*.1);c.lineTo(x,h*(i%2?1.25:1-.1*T*H(i,4)))}c.lineTo(-.5,h+1.4);c.closePath();
  for(let i=0;i<T*2-1;i++){const x=w*(.24+.5*H(i,7)),y=h*(.2+.58*H(i,8)),r=h*(.07+.05*H(i,9)+.02*T);c.moveTo(x+r,y);for(let k=6;k>0;k--)c.lineTo(x+Math.cos(k)*r*(.7+.5*H(k,i)),y+Math.sin(k)*r*(.7+.5*H(i,k)))}c.clip('evenodd')}
