// ============ Native American warriors: hired allies of the forest wars ============
// Dress after the Eastern Woodlands about 1755: linen trade shirt or bare chest, matchcoat of dark stroud, breechclout,
// side-seam leggings with garters, moccasins, scalp lock with a small cluster of feathers, silver armbands, red or black paint,
// quilled shot pouch, powder horn, trade gun and tomahawk. No war bonnets, no feathers by the dozen.
// The sash and the breechclout carry the colour of the crown that pays them, so the two sides can be told apart.
// Lives inside M3D. Called from: person, props, outfit, build0, modelOf, draw and prepare (one line each).
const WAR_KEYS=['wara','warb','warc'],isWarrior=r=>r.type==='war'||r.look==='war',isWarKey=k=>k.slice(0,3)==='war';
const WARSKIN=[rgb('#b0764c',.16),rgb('#a06740',.16),rgb('#bb8257',.16)],SILVER=rgb('#dfe3e6',1),HAIR=rgb('#17120f',.3),PAINT=rgb('#b3261c',.1),SOOT=rgb('#1d1917',.1),QUILL=rgb('#e8dcb8'),HIDE=rgb('#b98f5c',.05),HORNC=rgb('#d8c79c',.35),DARKGUN=rgb('#5b3520',.2);
// Undyed stroud stays undyed: a pale crown colour is deepened so that it reads against the grass.
const deep=h=>{const c=rgb(h),m=Math.max(c[0],c[1],c[2]),k=m>.75?.82:1;return[c[0]*k,c[1]*k,c[2]*k,.03]};
function warOutfit(key,N){const base={k:KIT[N.name]||KIT['Free City'],hat:'none',war:key,noGun:false,mil:true,side:deep(N.col),side2:deep(N.col2||N.col)};
  switch(key){
    case'warb':return{...base,skin:WARSKIN[1],bare:true,coat:rgb('#2b2f45'),edge:rgb('#c23a30'),leg:HIDE,paint:1,club:true};           // bare chest, dark blue matchcoat over one shoulder
    case'warc':return{...base,skin:WARSKIN[2],shirt:rgb('#a9bccb'),check:rgb('#54708c'),leg:rgb('#7c2b27'),paint:2,roll:rgb('#8d2f2a')}; // check shirt, rolled blanket
    case'warlead':return{...base,skin:WARSKIN[1],shirt:rgb('#f1ead9'),coat:rgb('#a52f28'),edge:rgb('#e8dcb8'),leg:rgb('#262c3f'),paint:1,lead:true};
    default:return{...base,skin:WARSKIN[0],shirt:rgb('#eee6d3'),leg:rgb('#2a3350'),paint:0}}}
function warrior(g,p){
  const S=g.skin,hip=p.hip||[0,.9,0],L=p.lean||0,tw=p.twist||0,t=[Math.sin(p.side||0),Math.cos(L),Math.sin(L)],fwd=norm([Math.sin(tw),-Math.sin(L)*Math.cos(tw),Math.cos(L)*Math.cos(tw)]),right=norm(cross(t,fwd)),at=(x,y,z)=>add(hip,add(mul(right,x),add(mul(t,y),mul(fwd,z)))),
    ring=(y,rx,rz,z=0,x=0)=>({c:at(x,y,z),u:mul(right,rx),v:mul(fwd,rz)}),sw=p.swing||0,fl=p.flare||0;
  // legs: bare thigh, legging from above the knee to the ankle with its loose side seam, garter, moccasin
  for(const s of[1,-1]){const f=s>0?p.fl:p.fr,h=add(hip,[s*.095,-.03,0]),ankle=add(f,[0,.07,-.02]),[k,a]=joint(h,ankle,.45,.44,p.knee?.[s>0?0:1]||[s*.16,0,1]);
    if(p.lost?.leg===s){stump(h,mix(h,k,.72),.115,.095,S);continue}
    limb(h,k,.115,.082,S,8);const top=mix(h,k,.5);limb(top,k,.112,.09,g.leg,8);limb(k,a,.088,.058,g.leg,8);
    const out=[s,0,0],seam=[add(top,mul(out,.12)),add(k,mul(out,.105)),add(a,mul(out,.075))];for(let i=0;i<2;i++){const A=seam[i],B=seam[i+1],o=[s*.026,-.01,-.03];face(A,B,add(B,o),add(A,o),g.side2)}
    limb(mix(k,a,.1),mix(k,a,.2),.094,.092,g.side,8);if(FINE)for(const q of[0,1])path([mix(k,a,.16),add(mix(k,a,.34),[s*(.1+q*.02),0,.03-q*.05])],[.016,.008],g.side,4);
    const toe=norm([s*.14,p.toe?.(s)||0,1]);limb(add(a,mul(toe,-.035)),add(a,add(mul(toe,.13),[0,-.045,0])),.06,.046,HIDE,7);limb(add(a,[0,-.012,-.01]),add(a,[0,.03,-.01]),.068,.072,rgb('#8f6738'),7);if(FINE)ell(add(a,add(mul(toe,.07),[0,.012,0])),[.026,.012,.05],PAINT,6)}
  // breechclout: one apron before, one behind
  for(const z of[1,-1]){const kick=z>0?Math.max(0,sw)*.4:fl*.6;loft([g.bare?ring(-.02,.085,.02,z*.125):ring(-.24,.1,.012,z*.15),{c:at(0,g.bare?-.2:-.34,z*(.165+kick*.3)),u:mul(right,.1),v:mul(fwd,.016)},{c:at(0,-.47,z*(.175+kick)),u:mul(right,.105),v:mul(fwd,.014)}],g.side,8);if(FINE||1)limb(at(-.1,-.455,z*(.18+kick)),at(.1,-.455,z*(.18+kick)),.016,.016,QUILL,4)}
  // body
  if(g.bare){loft([ring(-.09,.14,.1),ring(.0,.158,.115),ring(.16,.16,.112),ring(.3,.19,.13),ring(.41,.2,.122),ring(.5,.12,.08),ring(.54,.06,.05)],S,11);for(const s of[1,-1]){ell(at(s*.082,.33,.088),[.085,.062,.05],S,8);if(FINE)ell(at(s*.09,.31,.134),[.014,.012,.006],rgb('#70402a'),5)}
    // tattooed lines over the chest
    for(let i=0;i<3;i++)path([at(-.13,.4-i*.045,.112+i*.006),at(0,.355-i*.045,.15),at(.13,.4-i*.045,.112+i*.006)],.007,rgb('#2c3440'),4)}
  else{const C=g.shirt;loft([ring(-.27-fl*.08,.255,.205+fl*.2,-.01-fl*.3),ring(-.13,.225,.178),ring(0,.172,.128),ring(.18,.19,.134),ring(.38,.205,.128),ring(.49,.14,.09),ring(.54,.075,.06)],C,12);
    if(g.check)for(let i=0;i<4;i++){const y=-.24+i*.19,r=i===0?.212:i===1?.18:i===2?.184:.208;loft([ring(y-.012,r,r*.74),ring(y+.012,r,r*.74)],g.check,12)}if(g.check)for(const x of[-.11,.0,.11])limb(at(x,-.28,.15-Math.abs(x)*.3),at(x,.42,.135-Math.abs(x)*.25),.009,.009,g.check,4);
    loft([ring(.4,.045,.03,.1),ring(.5,.045,.03,.062)],S,6);for(const s of[1,-1])path([at(s*.07,.52,.04),at(s*.055,.44,.115),at(s*.02,.33,.142)],[.02,.018,.01],C,5)}
  // sash, its ends hanging at the left hip
  loft([ring(-.06,g.bare?.172:.212,.16),ring(.045,g.bare?.168:.19,.143)],g.side,12);path([at(.15,-.01,.09),at(.19,-.18,.1+sw*.2),at(.19,-.34,.08+sw*.4)],[.03,.03,.04],g.side2,5);
  // pouch and horn on crossed straps
  path([at(.14,.49,.03),at(.04,.34,.145),at(-.1,.1,.15),at(-.19,-.03,.05)],.02,LEATHER,5);path([at(.14,.49,-.02),at(.04,.34,-.14),at(-.12,.08,-.14),at(-.19,-.03,-.02)],.02,LEATHER,5);{const c=at(-.215,-.11,.02);limb(add(c,mul(fwd,-.07)),add(c,mul(fwd,.08)),.075,.075,rgb('#3a2619'),7,.6);limb(add(c,add(mul(right,-.05),mul(fwd,-.05))),add(c,add(mul(right,-.05),mul(fwd,.06))),.03,.03,QUILL,5,.5)}
  path([at(-.13,.48,.04),at(.0,.3,.155),at(.17,.04,.08)],.014,g.edge||QUILL,4);path([at(.2,.03,.1),at(.24,-.07,.11),at(.215,-.16,.17)],[.046,.036,.012],HORNC,7);
  if(!p.hawk&&!p.club)withXf((q,w)=>q,()=>tomahawk(at(-.1,-.16,-.15),norm(add(mul(t,1),mul(right,-.35))),.36));
  if(FINE){path([at(-.06,.48,.085),at(-.02,.37,.15)],.009,LEATHER,4);limb(at(-.02,.38,.155),at(0,.24,.165),.022,.012,rgb('#6a4526'),5)} // knife in its neck sheath
  // matchcoat over the left shoulder, or rolled and slung
  if(g.coat){const e=g.edge;loft([{c:at(.06,.515,-.02),u:mul(right,.14),v:mul(fwd,.1)},{c:at(.13,.38,-.035),u:mul(right,.17),v:mul(fwd,.155)},{c:at(.15,.08,-.07-fl*.3),u:mul(right,.165),v:mul(fwd,.15)},{c:at(.15,-.25+fl*.1,-.11-fl*.8),u:mul(right,.16),v:mul(fwd,.125)},{c:at(.15,-.4+fl*.2,-.13-fl),u:mul(right,.155),v:mul(fwd,.115)}],g.coat,10,Math.PI*.72,Math.PI*2.28);
    for(const a of[Math.PI*.72,Math.PI*2.28]){const pt=(x,y,z,u,v)=>at(x+Math.cos(a)*u,y,z+Math.sin(a)*v);path([pt(.06,.515,-.02,.14,.1),pt(.13,.38,-.035,.172,.157),pt(.15,.08,-.07-fl*.3,.168,.153),pt(.15,-.25+fl*.1,-.11-fl*.8,.163,.128),pt(.15,-.4+fl*.2,-.13-fl,.158,.118)],.016,e,4)}}
  if(g.roll){path([at(.17,.42,-.06),at(.06,.3,-.19),at(-.1,.12,-.2),at(-.19,-.02,-.1)],[.055,.07,.07,.055],g.roll,8);path([at(.17,.42,-.04),at(.08,.44,.08),at(-.06,.2,.155),at(-.19,-.02,-.02)],.016,LEATHER,4)}
  if(g.lead){limb(at(-.05,.4,.15),at(0,.36,.168),.014,.03,SILVER,6);limb(at(0,.36,.168),at(.05,.4,.15),.03,.014,SILVER,6)}
  path([at(-.075,.5,.05),at(-.04,.45,.115),at(0,.43,.13),at(.04,.45,.115),at(.075,.5,.05)],.014,g.paint===1?QUILL:rgb('#39506e',.4),5);
  // arms: loose sleeves or bare, a silver band above the elbow and one at the wrist
  for(const s of[1,-1]){const hand=s>0?p.hl:p.hr,sh=at(s*.2,.43,0),[e,h]=joint(sh,hand,.3,.29,p.elbow?.[s>0?0:1]||[s*.55,-.8,-.35]);
    if(p.lost?.arm===s){ell(sh,[.075,.075,.075],g.bare?S:g.shirt,7);stump(sh,mix(sh,e,.6),.075,.07,g.bare?S:g.shirt);continue}
    if(g.bare){ell(sh,[.078,.082,.078],S,8);limb(sh,e,.074,.058,S,8);limb(e,h,.06,.042,S,8)}else{ell(sh,[.085,.08,.085],g.shirt,7);limb(sh,e,.088,.084,g.shirt,8);limb(e,mix(e,h,.66),.084,.074,g.shirt,8);limb(mix(e,h,.62),h,.05,.04,S,7);limb(mix(e,h,.64),mix(e,h,.7),.06,.06,g.shirt,7)}
    limb(mix(sh,e,.52),mix(sh,e,.64),g.bare?.074:.096,g.bare?.072:.095,SILVER,8);limb(mix(e,h,.82),mix(e,h,.9),.05,.049,SILVER,7);ell(h,[.045,.05,.05],S,6);
    if(g.hurt&&(s<0||g.hurt>1)){for(let q=0;q<3;q++)limb(mix(sh,e,.3+q*.14),mix(sh,e,.46+q*.14),.1,.096,q%2?LINEN:LINEN2,8);ell(add(mix(sh,e,.5),[s*.07,0,.02]),[.05,.05,.08],RAW,7)}}
  // head
  const hy=(p.headYaw||0)+tw,hp=(p.headPitch||0)+L*.35,hd=at(0,.745,.02+Math.sin(L)*.02);limb(at(0,.52,0),at(0,.64,.012),.056,.054,S,7);
  withXf((q,w)=>{const a=pitch(-hp)(q,0),b=yawY(hy)(a,0);return w?add(mul(b,1.18),hd):b},()=>{warHead(g);if(g.hurt)headBand(g.hurt)})}
function warHead(g){const S=g.skin;
  ell([0,0,.012],[.103,.132,.112],S,9);ell([0,-.055,.045],[.077,.07,.078],S,8);limb([0,.02,.118],[0,-.022,.137],.013,.02,S,6);for(const s of[1,-1]){ell([s*.04,.018,.112],[.014,.01,.012],rgb('#15100d'),5);ell([s*.101,-.015,0],[.015,.032,.022],S,5);limb([s*.02,.045,.113],[s*.062,.046,.1],.008,.006,HAIR,4);ell([s*.106,-.062,.004],[.011,.022,.011],SILVER,5);ell([s*.052,-.012,.098],[.026,.018,.018],S,6)}
  limb([-.026,-.07,.117],[.026,-.07,.117],.009,.009,rgb('#7d4634'),5);if(FINE){for(const s of[1,-1]){ell([s*.04,.018,.109],[.02,.011,.012],rgb('#efe6da'),6);ell([s*.04,.018,.12],[.009,.009,.006],rgb('#1c120c'),6)}ell([0,-.108,.1],[.03,.022,.022],S,6)}
  // paint: a red band over the eyes and the brow, or black from the cheekbones down
  const skinOver=(y0,y1,r,c,a0=.14,a1=.86)=>loft([0,.5,1].map(q=>{const y=y0+(y1-y0)*q,w=Math.sqrt(Math.max(.02,1-(y/.134)**2))*r;return{c:[0,y,.012],u:[.1045*w,0,0],v:[0,0,.114*w]}}),c,12,Math.PI*a0,Math.PI*a1);
  if(g.paint===1)skinOver(.032,.082,1.012,PAINT,.08,.92);else if(g.paint===2){skinOver(-.06,-.022,1.02,PAINT,.06,.4);skinOver(-.06,-.022,1.02,PAINT,.6,.94)}else{skinOver(-.052,-.036,1.03,SOOT,.06,.4);skinOver(-.052,-.036,1.03,SOOT,.6,.94);skinOver(-.022,-.008,1.03,PAINT,.06,.4);skinOver(-.022,-.008,1.03,PAINT,.6,.94)}
  // shaved sides, the crown patch, the braided scalp lock with its brooch
  ell([0,.092,-.035],[.062,.05,.08],HAIR,8);path([[0,.1,-.1],[0,.03,-.155],[.012,-.08,-.16],[.016,-.2,-.145]],[.034,.03,.022,.01],HAIR,6);ell([0,.045,-.165],[.022,.022,.012],SILVER,7);
  if(g.war!=='wara'){// a roach of dyed deer hair: a low stiff crest from brow to nape
    const n=9,R=rgb(g.war==='warc'?'#2a211c':'#a92a20'),T=rgb(g.war==='warc'?'#a92a20':'#231b17');for(let i=0;i<n;i++){const a=.55-i/(n-1)*1.75,d=[0,Math.cos(a),Math.sin(a)],b=[0,.012+d[1]*.118,-.018+d[2]*.112],h=.085+.03*Math.sin(i/(n-1)*Math.PI),m=add(b,add(mul(d,h*.66),[0,0,-.014])),e=add(b,add(mul(d,h),[0,0,-.026]));limb(b,m,.03,.03,R,5,.6);limb(m,e,.03,.012,T,5,.6)}}
  const feather=(b,d,l,c,tip)=>{const e=add(b,mul(d,l)),s=norm(cross(d,[0,.3,1])),w=l*.13;for(const[q0,q1,w0,w1,col]of[[.06,.7,.5,1,c],[.7,1,1,.1,tip]]){const A=mix(b,e,q0),B=mix(b,e,q1);face(add(A,mul(s,w*w0)),add(B,mul(s,w*w1)),add(B,mul(s,-w*w1)),add(A,mul(s,-w*w0)),col)}limb(b,e,.007,.004,QUILL,4)};
  const F=rgb('#f0e9d8'),B=rgb('#211b18'),o=[0,.1,-.11];
  if(g.war==='wara'){feather(o,norm([.28,.8,-.5]),.27,F,B);feather(o,norm([-.05,.92,-.5]),.3,F,B);feather(o,norm([-.4,.7,-.5]),.24,rgb('#7c5a3a'),B)}
  else{feather(o,norm([.16,.72,-.72]),.29,F,B);if(g.war!=='warc')feather(o,norm([-.2,.78,-.66]),.27,F,B);if(g.lead)for(const[x,y]of[[.45,.6],[-.5,.6],[0,1]])feather(o,norm([x,y,-.6]),.3,F,PAINT)}}
// The blade sits across the end of the haft; a leader's is a pipe tomahawk.
function tomahawk(h,dir,l=.44){const w=norm(dir),[u,v]=frame(w),e=add(h,mul(w,l)),b=norm(add(v,mul(w,-.05)));limb(add(h,mul(w,-.08)),add(e,mul(w,.05)),.019,.021,DARKGUN,6);
  const A=add(e,mul(b,.02)),T=.016;for(const s of[1,-1]){const o=mul(u,s*T),n=mul(u,s),q=[add(A,add(o,mul(w,.035))),add(add(e,mul(b,.16)),mul(w,.085)),add(add(e,mul(b,.165)),mul(w,-.075)),add(A,add(o,mul(w,-.035)))];for(const i of[0,1,2,0,2,3])put(q[i],n,STEEL)}limb(add(e,mul(b,-.065)),add(e,mul(b,.03)),.024,.03,STEEL,6)}
// Ball-headed club of maple, curved, with a burr at the end.
function warClub(h,dir){const w=norm(dir),[,v]=frame(w),at=(k,c)=>add(h,add(mul(w,k),mul(v,c)));path([at(-.1,0),at(.12,.005),at(.32,.03),at(.46,.09)],[.018,.022,.03,.036],rgb('#8a5428',.35),6,.7);ell(at(.47,.14),[.068,.068,.068],rgb('#7a4720',.4),8)}
function tradeGun(a,b){musket(a,b,false);if(FINE){const w=sub(b,a);for(let i=0;i<4;i++)ell(add(add(a,mul(w,.03+i*.035)),[.028,.02,0]),[.008,.008,.008],BRASS,4)}}
function warProps(g,p){if(p.gun)tradeGun(p.gun[0],p.gun[1]);if(p.ram)limb(p.ram[0],p.ram[1],.013,.013,rgb('#a07a48'),5);if(p.cart){const c=add(p.hr,[.02,.03,.03]);path([c,add(c,[.03,-.05,.05]),add(c,[.02,-.1,.1])],[.034,.026,.01],HORNC,6)}
  if(p.hawk)tomahawk(p.hr,p.hawk,.46);if(p.club)warClub(p.hr,p.club);if(p.brush)brush(p.brush)}
// Low growth that a man can lie behind: fern fronds and broad leaves, always the same for one pose.
function brush(k){let q=k*71+13;const r=()=>{q=(q*16807+11)%2147483647;return(q%10007)/10007},G=['#58782f','#6f9140','#4b6a2c','#86a24c','#9aa552'];
  for(let i=0;i<(k>1?15:19);i++){const a=(r()-.5)*2.6,d=.62+r()*.38,x=Math.sin(a)*d*1.05,z=.3+Math.cos(a)*d*.55,h=(k>1?.3:.5)+r()*.28,lx=(r()-.5)*.5,lz=(r()-.3)*.34,c=rgb(G[Math.floor(r()*4.99)]),P0=[x,0,z],P1=[x+lx*.4,h*.7,z+lz*.4],P2=[x+lx,h,z+lz];
    for(let s=0;s<6;s++){const u=(s+1)/6.5,b=u<.6?mix(P0,P1,u/.6):mix(P1,P2,(u-.6)/.4),w=.19*(1.05-u*.75),o=[w*(.8+r()*.4),.045-u*.05,w*.3*(r()-.5)];for(const e of[1,-1]){const t=add(b,[o[0]*e,o[1],o[2]]),m=c.map((v,i)=>i<3?v*(.78+.4*u+.1*r()):0);const A=b,B=add(mix(b,t,.45),[0,.055,.03]),C=t,D=add(mix(b,t,.45),[0,-.045,-.02]);const up=norm([e*.3,1,.35]);for(const v of[A,B,C,A,C,D])put(v,up,m)}}limb(P0,P1,.009,.006,c,3)}}
// ---- poses ----
Object.assign(POSE,{
  // At ease: the gun in the crook of the arm, or its butt on the ground.
  warstand:(u,v)=>{const f=Math.floor(u*6+.01),br=f===1?.012:0,sh=f===4?.03:f===5?-.03:0,h={hip:[sh,.91,0],side:-sh*.8,fl:[.13,0,.07],fr:[-.11,0,-.04],headYaw:f===2?.55:f===3?-.55:.08,headPitch:f===5?.1:0};
    return v===1?{...h,hl:[.27,.84+br,.05],hr:[-.24,1.12+br,.3],gun:[[-.27,.03,.2],[-.19,1.42,.36]]}:{...h,hl:[-.06,1.2+br,.27],hr:[-.25,1.02+br,.22],gun:[[-.33,.92+br,.1],[.42,1.62+br,.14]],elbow:[[.9,-.5,.1],[-.7,-.7,-.2]]}},
  // Quick and low through the trees, the gun at the trail.
  warwalk:u=>{const a=step(u,.38,.16,.5),b=step(u+.5,.38,.16,.5),s=Math.sin(u*TAU);return{hip:[.012*s,.83+.022*Math.cos(u*TAU*2),0],lean:.24,twist:.1*s,fl:[.08,a[1],a[0]],fr:[-.08,b[1],b[0]],toe:q=>(q>0?a:b)[1]>.05?-.45:0,hl:[.27,.98+.03*s,.16-.2*Math.cos(u*TAU)],hr:[-.27,.74,.12+.06*Math.cos(u*TAU)],headPitch:-.14,headYaw:.18*Math.sin(u*TAU*.999),gun:[[-.29,.68,-.5],[-.25,.86,.78]],swing:.05*s,flare:.02}},
  // In hiding. 0 kneels behind the brush, 1 lies flat, 2 stands close to a trunk.
  lurk:(u,v)=>{const f=Math.floor(u*4+.01),yaw=[0,.45,-.5,-.05][f];if(v===1)return{lay:1,hip:[0,.92,.1],lean:-.1,fl:[.16,.0,.06],fr:[-.15,.0,.05],hl:[.06,1.78,.17],hr:[-.11,1.52,.13],gun:[[-.13,1.4,.1],[.02,2.72,.12]],headPitch:-1.15+(f===3?.14:0),headYaw:yaw*.5,elbow:[[1,.2,.3],[-1,.2,.3]],brush:2};
    if(v===2)return{hip:[0,.87,0],lean:.08,twist:-.2,side:f===1||f===2?.13:.03,fl:[.1,0,.12],fr:[-.12,0,-.12],hl:[.06,1.24,.25],hr:[-.13,.92,.22],gun:[[-.16,.58,.2],[.12,1.94,.24]],headYaw:yaw,headPitch:.05};
    return{hip:[0,.49+(f===1?.015:0),-.06],lean:.42-(f===3?.06:0),twist:-.18,fl:[.15,0,.26],fr:[-.12,0,-.47],hl:[.1,.72,.52],hr:[-.17,.62,.14],gun:[[-.25,.56,-.06],[.2,.96,1.1]],headYaw:yaw,headPitch:-.18,brush:1}},
  // Frame 3 is the shot, as in aim. 0 standing, 1 on one knee.
  warfire:(u,v)=>{const p=POSE.aim(u);if(!v)return{...p,lean:p.lean+.1,hip:[0,.84,p.hip[2]],fl:[.1,0,.34],fr:[-.15,0,-.28],hl:[p.hl[0],p.hl[1]-.04,p.hl[2]+.03],hr:[p.hr[0],p.hr[1]-.04,p.hr[2]+.03],gun:p.gun.map(q=>[q[0],q[1]-.04,q[2]+.03])};
    const d=q=>[q[0],q[1]-.4,q[2]];return{...p,lean:p.lean+.1,hip:[0,.49,p.hip[2]-.04],fl:[.13,0,.33],fr:[-.13,0,-.46],hl:d(p.hl),hr:d(p.hr),gun:p.gun.map(d)}},
  // Loading low, out of the horn. Eight frames in the order of duck.
  warload:u=>{const p=POSE.duck(u);return{...p,fl:[.15,0,.3],fr:[-.13,0,-.46],lean:.3}},
  // The rush: tomahawk high, the empty gun in the left hand, mouth open.
  warrush:(u,v)=>{const a=step(u,.58,.4,.32),b=step(u+.5,.58,.4,.32),s=Math.sin(u*TAU),c=Math.cos(u*TAU);return{hip:[.015*s,.84+.065*Math.cos(u*TAU*2+.6),0],lean:.38,twist:.16*s,fl:[.08,a[1],a[0]-.06],fr:[-.08,b[1],b[0]-.06],toe:q=>(q>0?a:b)[1]>.08?-.6:.1,hl:[.31,.92+.05*s,.24+.12*c],hr:[-.33,1.74+.06*Math.cos(u*TAU*2),.16-.07*c],elbow:[[.8,-.6,-.3],[-1,-.1,-.3]],headPitch:-.36,gun:[[.32,.84,-.28],[.28,1.06,1.0]],swing:.09*s,flare:.14,...(v?{club:[-.25,.85,-.35]}:{hawk:[-.2,.95,-.12]})}},
  // 0 cuts down with the tomahawk, 1 swings the club across.
  warfight:(u,v)=>{const k=.5-.5*Math.cos(u*TAU),e=k*k*(3-2*k);return v?{hip:[.03*k,.83,.1*k],lean:.14+.24*k,twist:lerp(-.75,.6,e),fl:[.13,0,.3],fr:[-.15,0,-.28],hl:mix([.3,1.16,.3],[.34,1.0,-.1],e),hr:mix([-.48,1.45,.0],[.16,1.2,.62],e),club:norm(mix([-.6,.6,-.5],[.7,.1,.7],e)),headPitch:-.1,flare:.08,elbow:[[1,-.4,0],[-1,-.2,-.1]]}
    :{hip:[0,.85-.07*k,.12*k],lean:.06+.42*k,twist:lerp(-.35,.3,e),fl:[.12,.06*Math.sin(Math.PI*k),.26+.12*k],fr:[-.15,0,-.28],hl:mix([.26,1.3,.38],[.34,.96,.0],e),hr:mix([-.3,1.86,-.02],[-.04,1.08,.68],e),hawk:norm(mix([-.1,.8,-.75],[.15,-.35,1],e)),headPitch:-.14,flare:.08,elbow:[[1,-.3,0],[-1,.1,-.2]]}},
  // The leader: a raised arm holds them back, a sweep sends them in.
  warsign:u=>{const f=Math.floor(u*8+.01),k=f<4?0:Math.sin((f-4)/4*Math.PI);return{hip:[0,.84,.05*k],lean:.1+.2*k,twist:.15-.3*k,fl:[.12,0,.24],fr:[-.14,0,-.22],hl:[.28,.9,.12],hr:mix([-.3,1.86+.02*(f%2),.08],[-.1,1.34,.66],k),hawk:norm(mix([-.1,1,-.05],[.1,.35,1],k)),gun:[[.32,.66,-.36],[.27,1.0,.9]],headYaw:f<4?.35:0,headPitch:-.1,elbow:[[.8,-.6,-.3],[-1,0,-.2]]}}});
Object.assign(FRAMES,{warstand:6,warwalk:PPM0<40?12:16,lurk:4,warfire:6,warload:8,warrush:PPM0<40?10:12,warfight:PPM0<40?10:12,warsign:8});
// Struck: the knees go first, then he turns and comes down on his side or his back. v as in fallen: +2 a leg gone, +4 a leg and an arm.
function warFallen(g,k,v){const torn=v>>1,side=v%2?-1:1,lost=torn?{leg:side,arm:torn>1?-side:0}:null,back=!(v%2),q1=smooth(k,0,.42),q2=smooth(k,.3,.95),a=(back?-1:1)*q2*1.5,bend=q1*(1-q2);
  withXf((q,w)=>{const r=pitch(a,[0,.06,0])(q,w);return w?add(r,[0,.1*q2,(back?.7:-.7)*q2]):r},()=>warrior(g,{hip:[.05*q1,.9-.36*bend,0],lean:(back?-.3:.45)*bend+(back?-.06:.1)*q2,side:.22*bend*side,twist:.5*q1*side*(1-q2*.5),fl:[.15+.14*q2,.0,.05+.1*bend+(back?.1:-.03)*q2],fr:[-.13-.06*q2,(back?.3:.06)*q2,-.12*bend+(back?.3:0)*q2],hl:mix([.18,1.1,.3],[.55,1.5,back?-.04:.14],q2),hr:mix([-.12,1.2,.22],[-.52,1.15,back?.03:.12],q2),headYaw:.55*q1*side,headPitch:back?-.3*bend:.4*bend,flare:.06*bend,lost,hawk:null}));
  const s=smooth(k,.1,.6);withXf(shift([0,0,0]),()=>{const A=mix([-.3,1.0,.3],[-.66,.05,back?-.5:.55],s),B=mix([.1,1.5,1.2],[-.5,.05,back?.75:-.7],s);tradeGun(A,B)})}
// Everything a warrior needs when his sheet is built.
function warBuild(g,pose,u,v,yaw,N){if(pose==='fall'){warFallen(g,(u*10+.4)/9.4,v);return}const p=POSE[pose](u,v),go=()=>{warrior(g,p);warProps(g,{...p,brush:0})};
  if(p.lay)withXf((q,w)=>{const r=pitch(1.5,[0,.1,0])(q,w);return w?add(r,[0,.05,-.95]):r},go);else go();if(p.brush)brush(p.brush);void yaw;void N}
// ---- which warrior, and what he is doing ----
const warKey=(m,r)=>m.role==='officer'?'warlead':WAR_KEYS[Math.floor(seed(m)*2.999)];
// Returns the picture to show. r.hidden: the unit lies in ambush and has not been seen.
function warPose(m,r,T,o){const{h,moving,fleeing,run,since,dist,idle}=o,lead=m.role==='officer',low=h<.5?1:0,down=h<.34?1:h>.86?2:0;
  if(fleeing&&moving)return{pose:'flee',f:Math.floor(dist*FRAMES.flee/13.2),v:h>.5?1:2};
  if(r.melee)return{pose:'warfight',f:Math.floor(T*(10+h*4)+h*10),v:warKey(m,r)==='warb'?1:0};
  if(run)return{pose:'warrush',f:Math.floor(dist*FRAMES.warrush/15),v:warKey(m,r)==='warb'?1:0};
  if(moving)return{pose:'warwalk',f:Math.floor(dist*FRAMES.warwalk/14),v:0};
  if(lead)return since<3||T-(r.heedT??-99)<2.4||r.hidden?{pose:'warsign',f:r.hidden?Math.floor(T*2)%4:Math.floor(T*8),v:0}:{pose:'warstand',f:idle(6),v:1};
  if(r.hidden)return{pose:'lurk',f:idle(4,2),v:down};
  if(m.shotT!=null&&T<m.shotT&&m.shotT-T<.6)return{pose:'warfire',f:m.shotT-T>.48?0:m.shotT-T>.38?1:2,v:low};
  if(since<.6)return{pose:'warfire',f:since<.1?3:since<.22?4:since<.45?2:5,v:low};
  if(r.reload>0&&since<30){const p=(since-.6-h*.25)/Math.max(1,o.reload*(.86+h*.14)-.85);if(p<1)return{pose:'warload',f:Math.max(0,Math.min(7,Math.floor(p*8))),v:0}}
  if(r.lastShot3||m.shotT!=null)return{pose:'lurk',f:idle(4,2),v:2};
  return{pose:'warstand',f:idle(6),v:h>.55?1:0}}
// What a battle with warriors is sure to need, in the order it will need it.
function warPlan(a,face,sides,away,lead){a('first','warwalk',[face]);a('first','warstand',[face],[1]);if(lead){a('soon','warsign',[face]);return}a('first','warstand',[face],[0]);a('first','lurk',[face],[0,1]);a('soon','warfire',[face],[0,1]);a('soon','warload',[face]);a('soon','warrush',[face]);a('soon','fall',[face],[0,1]);a('later','warfight',[face,...sides],[0]);a('later','warrush',sides);a('later','lurk',[face],[2]);a('later','flee',[away],[1,2])}
