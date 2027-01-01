/* ============ 3D models: soldiers, horses and guns built from solid shapes and lit on the device ============
   Every figure is a posed skeleton (inverse kinematics for legs and arms) covered with modelled clothing and kit.
   WebGL renders each pose from eight sides into small sheets the first time it is needed; the battle then only
   copies pictures, so hundreds of men stay cheap. Units are metres: x right, y up, z forward. */
const M3D=(()=>{
const EL=.62,CE=Math.cos(EL),SE=Math.sin(EL),PPM0=typeof innerWidth==='number'&&Math.min(innerWidth,innerHeight)<620?36:44,PPM=PPM0,UNITS=10.8,TAU=Math.PI*2;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],lerp=(a,b,t)=>a+(b-a)*t;
const hexes={},rgb=(h,spec=0)=>{const k=h+spec;if(hexes[k])return hexes[k];const s=h.length===4?h.replace(/[0-9a-f]/gi,'$&$&'):h,n=parseInt(s.slice(1),16);return hexes[k]=[(n>>16)/255,(n>>8&255)/255,(n&255)/255,spec]};
// ---- mesh builder ----
let FINE=false; // the close-up version of a figure: rounder, with buttons, buckles and faces
let V=new Float32Array(600000),vn=0,xf=null; // vertices: position, normal, colour, shine
// Winter: whatever looks up at the sky lies under snow, with a few bare spots.
let SNOW=false;const SNOWY=[.95,.97,1,.12];
const put=(p,n,c)=>{if(xf){p=xf(p,1);n=xf(n,0)}if(SNOW&&p[1]>.12){const u=Math.abs(n[1]);if(u>.1){const q=Math.sin(Math.floor(p[0]*.9)*12.9+Math.floor(p[2]*.9)*78.2)*.5+.5,k=u>.9?1:u<.38?.55+u:q>.16?.96:.72;c=[c[0]+(SNOWY[0]-c[0])*k,c[1]+(SNOWY[1]-c[1])*k,c[2]+(SNOWY[2]-c[2])*k,SNOWY[3]]}}if(vn+10>V.length){const o=V;V=new Float32Array(o.length*2);V.set(o)}V[vn]=p[0];V[vn+1]=p[1];V[vn+2]=p[2];V[vn+3]=n[0];V[vn+4]=n[1];V[vn+5]=n[2];V[vn+6]=c[0];V[vn+7]=c[1];V[vn+8]=c[2];V[vn+9]=c[3]||0;vn+=10};
const withXf=(f,fn)=>{const old=xf;xf=old?(p,w)=>old(f(p,w),w):f;fn();xf=old};
const pitch=(a,pivot=[0,0,0])=>{const c=Math.cos(a),s=Math.sin(a);return(p,w)=>{const q=w?sub(p,pivot):p,r=[q[0],q[1]*c-q[2]*s,q[1]*s+q[2]*c];return w?add(r,pivot):r}};
const rollZ=(a,pivot=[0,0,0])=>{const c=Math.cos(a),s=Math.sin(a);return(p,w)=>{const q=w?sub(p,pivot):p,r=[q[0]*c-q[1]*s,q[0]*s+q[1]*c,q[2]];return w?add(r,pivot):r}};
const yawY=(a,pivot=[0,0,0])=>{const c=Math.cos(a),s=Math.sin(a);return(p,w)=>{const q=w?sub(p,pivot):p,r=[q[0]*c+q[2]*s,q[1],-q[0]*s+q[2]*c];return w?add(r,pivot):r}};
const shift=d=>(p,w)=>w?add(p,d):p;
// A skin stretched over elliptical ribs. t0..t1 limits it to part of the circumference (cloths, skirts).
function loft(rings,col,sides=8,t0=0,t1=TAU){
  if(FINE)sides=Math.round(sides*1.7);
  const pts=rings.map((r,i)=>{const o=[],a=rings[Math.max(0,i-1)],b=rings[Math.min(rings.length-1,i+1)],ax=norm(sub(b.c,a.c));
    for(let k=0;k<=sides;k++){const t=t0+(t1-t0)*k/sides,cs=Math.cos(t),sn=Math.sin(t),lu=Math.max(1e-4,len(r.u)),lv=Math.max(1e-4,len(r.v));
      let n=norm(add(mul(r.u,cs/lu/lu),mul(r.v,sn/lv/lv)));const slope=(len(b.u)+len(b.v)-len(a.u)-len(a.v))/2/Math.max(.01,len(sub(b.c,a.c)));n=norm(sub(n,mul(ax,Math.max(-2.5,Math.min(2.5,slope)))));o.push([add(r.c,add(mul(r.u,cs),mul(r.v,sn))),n,r.col||col])}return o});
  for(let i=0;i<pts.length-1;i++)for(let k=0;k<sides;k++){const a=pts[i][k],b=pts[i][k+1],c=pts[i+1][k],d=pts[i+1][k+1];for(const q of[a,b,c,b,d,c])put(q[0],q[1],q[2])}
}
const frame=w=>{const h=Math.abs(w[1])>.92?[0,0,1]:[0,1,0],u=norm(cross(h,w));return[u,cross(w,u)]};
function limb(a,b,ra,rb,col,sides=7,flat=1){const w=norm(sub(b,a)),[u,v]=frame(w),R=(p,r)=>({c:p,u:mul(u,Math.max(.0015,r)),v:mul(v,Math.max(.0015,r*flat))});
  loft(sides<6?[R(a,ra),R(b,rb),R(add(b,mul(w,rb*.4)),rb*.2)]:[R(sub(a,mul(w,ra*.6)),ra*.3),R(a,ra),R(b,rb),R(add(b,mul(w,rb*.6)),rb*.3)],col,sides<7?sides:sides-1)}
const rod=(a,b,r,col)=>limb(a,b,r,r,col,5);
function path(ps,rs,col,sides=6,flat=1){for(let i=0;i<ps.length-1;i++)limb(ps[i],ps[i+1],Array.isArray(rs)?rs[i]:rs,Array.isArray(rs)?rs[i+1]:rs,col,sides,flat)}
function ell(c,r,col,seg=8){const m=Math.max(r[0],r[1],r[2]),lat=(m<.045?3:m<.15?5:6)+(FINE?m<.02?1:4:0),g=[];seg=Math.min(seg,m<.045?5:m<.09?6:9)+(FINE?m<.02?1:6:0);for(let i=0;i<=lat;i++){const a=Math.PI*i/lat,row=[];for(let k=0;k<=seg;k++){const t=TAU*k/seg,x=Math.sin(a)*Math.cos(t),y=-Math.cos(a),z=Math.sin(a)*Math.sin(t);row.push([[c[0]+x*r[0],c[1]+y*r[1],c[2]+z*r[2]],norm([x/r[0],y/r[1],z/r[2]])])}g.push(row)}
  for(let i=0;i<lat;i++)for(let k=0;k<seg;k++)for(const s of[g[i][k],g[i][k+1],g[i+1][k],g[i][k+1],g[i+1][k+1],g[i+1][k]])put(s[0],s[1],col)}
function box(c,h,col){for(const [n,a,b]of[[[1,0,0],1,2],[[-1,0,0],1,2],[[0,1,0],0,2],[[0,-1,0],0,2],[[0,0,1],0,1],[[0,0,-1],0,1]]){const f=add(c,[n[0]*h[0],n[1]*h[1],n[2]*h[2]]),q=(i,j)=>{const p=f.slice();p[a]+=i*h[a];p[b]+=j*h[b];return p};for(const s of[q(-1,-1),q(1,-1),q(-1,1),q(1,-1),q(1,1),q(-1,1)])put(s,n,col)}}
function face(a,b,c,d,col){const n=norm(cross(sub(b,a),sub(d,a)));for(const s of[a,b,c,a,c,d])put(s,n,col)}
// Two-bone reach: where the knee or elbow must be for the hand or foot to arrive.
function joint(a,b,l1,l2,pole){const d=sub(b,a),L=Math.min(l1+l2-.004,Math.max(.05,len(d))),w=norm(d),x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x)),p=norm(sub(pole,mul(w,dot(pole,w))));return[add(a,add(mul(w,x),mul(p,h))),add(a,mul(w,L))]}
// ---- colours ----
const SKIN=rgb('#d9a583'),STEEL=rgb('#c9ced2',.9),IRON=rgb('#5d6064',.5),BRONZE=rgb('#b98a3a',.9),GOLD=rgb('#e0b64c',.8),WOOD=rgb('#7a4a27',.12),DARKWOOD=rgb('#4b2f1b',.1),BLACK=rgb('#26221f',.25),LEATHER=rgb('#4a3020',.2),WHITE=rgb('#efe9da'),BUFF=rgb('#d8c08c');
const KIT={
  Prussia:{coat:'#2a4688',lapel:'#c23b36',vest:'#f0e4c4',breeches:'#f0e6cf',gaiter:'#25211e',belt:'#fbf6e8',trim:'#f1ead8',hair:'#e6dfd0',paint:'#5f86a8',cockade:'#f4f1e6',cap:'mitre',waist:'#e9e6da'},
  Britain:{coat:'#c4322a',lapel:'#27468c',vest:'#c4322a',breeches:'#c0362d',gaiter:'#eee6d4',belt:'#ead7a4',trim:'#f1ead8',hair:'#8a5a34',paint:'#7c8388',cockade:'#1c1a18',cap:'bear',bag:'#c4322a',waist:'#a01e34',wings:1},
  France:{coat:'#c9d8e8',lapel:'#3f6fb5',vest:'#c33a36',breeches:'#eee9dc',gaiter:'#f3eee0',belt:'#f5eedc',trim:'#f0cf62',hair:'#6b4a2e',paint:'#a8443a',cockade:'#ffffff',cap:'bear',bag:'#3f6fb5',waist:'#efe9d8'},
  Austria:{coat:'#eeebe1',lapel:'#b92c32',vest:'#eeebe1',breeches:'#f1eee5',gaiter:'#25211e',belt:'#fbf7ea',trim:'#e9c65a',hair:'#5a3c26',paint:'#d3a53a',cockade:'#5f8a3a',cap:'bear',bag:'#b92c32',waist:'#e0b03a'},
  Russia:{coat:'#2f6a3d',lapel:'#c9372e',vest:'#c9372e',breeches:'#c9372e',gaiter:'#25211e',belt:'#f0e2bd',trim:'#efe9d8',hair:'#7a5230',paint:'#a23b2e',cockade:'#f0ead8',cap:'mitre',waist:'#e8a83a'},
  Sweden:{coat:'#2f63b0',lapel:'#f0c93c',vest:'#f0c93c',breeches:'#f0c93c',gaiter:'#eee6d4',belt:'#e7cf92',trim:'#f4efe0',hair:'#d8b878',paint:'#6d8b6a',cockade:'#f0c93c',cap:'mitre',waist:'#f0d060'},
  Spain:{coat:'#efeadb',lapel:'#7b4a9c',vest:'#b8323a',breeches:'#efeadb',gaiter:'#f3eee0',belt:'#f3ead2',trim:'#e6c65c',hair:'#3a2a20',paint:'#8c3a30',cockade:'#d8332e',cap:'bear',bag:'#7b4a9c',waist:'#c23b36'},
  Poland:{coat:'#147f78',lapel:'#f1ebdc',vest:'#f1ebdc',breeches:'#f1ebdc',gaiter:'#25211e',belt:'#fbf6e8',trim:'#f1ebdc',hair:'#a07a48',paint:'#7a8a94',cockade:'#ffffff',cap:'bear',bag:'#147f78',waist:'#dfe6ee'},
  'Free City':{coat:'#7d5836',lapel:'#e8dcc0',vest:'#a5865a',breeches:'#d8caa8',gaiter:'#4a3b2c',belt:'#d9c69a',trim:'#d9c69a',hair:'#5a3c26',paint:'#7a6a4c'}
};
const HORSES=[['#74421f','#1f1814'],['#9a5528','#8a4a22'],['#3a2f29','#1a1614'],['#c9c5bb','#8d8a84']];
// ---- people ----
// g is the outfit; p the pose: hips, lean, twist, feet, hands, weapon.
// What a ball leaves of an arm or a leg: torn cloth, raw flesh, a bit of bone.
const RAW=rgb('#8f1712',.25),FLESH=rgb('#c23a2c',.3),BONE=rgb('#eadcc2',.1);
const LINEN=rgb('#f4efe2'),LINEN2=rgb('#ded5c0');
function stump(a,b,w0,w1,cloth){const d=norm(sub(b,a)),[u,v]=frame(d);limb(a,b,w0,w1,cloth);limb(mix(a,b,.72),add(b,mul(d,.025)),w1*1.06,w1*.98,RAW,8);ell(add(b,mul(d,.03)),[w1*.8,w1*.8,w1*.8],FLESH,7);
  for(let i=0;i<5;i++){const q=i*1.26,o=add(mul(u,Math.cos(q)*w1*.75),mul(v,Math.sin(q)*w1*.75));limb(add(b,o),add(b,add(mul(o,1.25),mul(d,.07+.03*(i%3)))),.03,.008,i%2?RAW:cloth,4)}limb(b,add(b,mul(d,.13)),.03,.024,BONE,5)}
function person(g,p){
  if(g.war)return warrior(g,p);
  const K=g.k,coat=rgb(g.coat||K.coat),lap=rgb(K.lapel),vest=rgb(g.vest||(g.mil?'#a08a62':K.vest)),br=rgb(g.breech||(g.mil?'#8a7454':K.breeches)),leg=rgb(g.legs||(g.boots?'#231f1c':g.mil?'#cfc2a4':K.gaiter),g.boots?.35:.05),belt=rgb(K.belt),hair=rgb(p.hair||(g.mil||g.hurt>1?'#5b3d27':K.hair));
  const hip=p.hip||[0,.9,0],L=p.lean||0,tw=p.twist||0,t=[Math.sin(p.side||0),Math.cos(L),Math.sin(L)],fwd=norm([Math.sin(tw),-Math.sin(L)*Math.cos(tw),Math.cos(L)*Math.cos(tw)]),right=norm(cross(t,fwd)),at=(x,y,z)=>add(hip,add(mul(right,x),add(mul(t,y),mul(fwd,z))));
  // legs
  for(const s of[1,-1]){const f=s>0?p.fl:p.fr,h=add(hip,[s*.095,-.03,0]),ankle=add(f,[0,.075,-.02]),[k,a]=joint(h,ankle,.45,.44,p.kneeOut?[s*.9,.25,.6]:[s*.12,0,1]);
    if(p.lost?.leg===s){stump(h,mix(h,k,.72),.125,.105,br);continue}
    limb(h,k,.125,.092,br);limb(k,a,g.boots?.098:.089,.064,leg);if(g.boots)limb(add(k,[0,.02,0]),mix(k,a,.14),.1,.094,leg);
    if(g.rng)rangerLeg(k,a,s);const toe=norm([s*.18,p.toe?.(s)||0,1]);limb(add(a,mul(toe,-.03)),add(a,add(mul(toe,.15),[0,-.045,0])),.068,.054,BLACK,6)}
  // coat body, open over the waistcoat
  const ring=(y,rx,rz,z=0)=>({c:at(0,y,z),u:mul(right,rx),v:mul(fwd,rz)});
  loft([ring(-.09,.135,.1),ring(-.05,.185,.14),ring(.08,.168,.122),ring(.26,.2,.14),ring(.41,.205,.128),ring(.5,.13,.085),ring(.54,.06,.05)],coat,10);
  loft([ring(-.07,.075,.05,.09),ring(.0,.088,.07,.088),ring(.2,.095,.075,.09),ring(.4,.075,.05,.085)],vest,6);
  if(!g.mil){for(const s of[1,-1])path([at(s*.075,.45,.105),at(s*.115,.27,.135),at(s*.105,.05,.118)],[.036,.044,.03],lap,6);limb(at(-.075,.505,.0),at(.075,.505,.0),.062,.062,lap,6);const lc=rgb(g.lace||K.trim,g.lace?.8:.05);for(const s of[1,-1])path([at(s*.112,.45,.1),at(s*.158,.27,.115),at(s*.14,.05,.105)],g.lace?.017:.012,lc,4)}
  if(g.wings)for(const s of[1,-1]){const c=at(s*.215,.475,0);loft([{c:add(c,mul(t,.035)),u:mul(right,.05),v:mul(fwd,.06)},{c:add(c,add(mul(t,-.05),mul(right,s*.03))),u:mul(right,.075),v:mul(fwd,.105)}],rgb(K.lapel),7);limb(add(c,add(mul(t,-.055),add(mul(right,s*.05),mul(fwd,-.1)))),add(c,add(mul(t,-.055),add(mul(right,s*.05),mul(fwd,.1)))),.016,.016,rgb(K.trim),5)}
  if(g.waist){loft([ring(-.02,.192,.147),ring(.055,.182,.136)],rgb(g.waist),10);path([at(.16,.02,.08),at(.2,-.14,.09),at(.2,-.3,.07)],[.03,.034,.045],rgb(g.waist),5)}
  if(g.gorget){limb(at(-.045,.44,.142),at(0,.415,.155),.012,.024,GOLD,5);limb(at(0,.415,.155),at(.045,.44,.142),.024,.012,GOLD,5)}
  if(g.band){limb(at(-.05,.52,.05),at(.05,.52,.05),.05,.05,rgb(g.band),6);path([at(0,.5,.09),at(.03,.4,.14)],[.035,.02],rgb(g.band),5)}
  if(g.apron){const A=rgb(g.apron);loft([ring(.27,.13,.05,.125),ring(.05,.17,.06,.13),{c:at(0,-.22,.16),u:mul(right,.19),v:mul(fwd,.06)},{c:at(0,-.48,.19),u:mul(right,.2),v:mul(fwd,.04)}],A,8);path([at(-.1,.24,.12),at(-.07,.5,.05),at(.07,.5,.05),at(.1,.24,.12)],.014,A,4)}
  if(g.satchel){path([at(.13,.48,.03),at(0,.26,.165),at(-.17,.0,.06)],.026,rgb('#efe6cf'),5);const c=at(-.215,-.1,.02);limb(add(c,mul(fwd,-.09)),add(c,mul(fwd,.1)),.1,.1,rgb('#d9c79c'),7,.8)}
  if(g.horn){path([at(-.13,.46,.05),at(.02,.24,.165),at(.17,.02,.07)],.013,LEATHER,4);path([at(.2,.0,.1),at(.225,-.09,.12),at(.2,-.17,.17)],[.045,.034,.012],rgb('#cdbb92',.3),6)}
  // skirts swing with the stride
  const sw=p.swing||0,fl=p.flare||0,sk=g.short||1;for(const s of[1,-1]){
    loft([{c:at(s*.1,.0,-.06),u:mul(right,.1),v:mul(fwd,.075)},{c:add(at(s*.13,-.2*sk,-.1-fl*.5),[0,0,s*sw*.35]),u:mul(right,.125),v:mul(fwd,.065)},{c:add(at(s*.145,-.42*sk+fl*.25,-.12-fl),[0,0,s*sw]),u:mul(right,.12),v:mul(fwd,.05)}],coat,7);
    if(!g.mil){const q=rgb(g.back||K.lapel);limb(add(at(s*.145,-.41+fl*.25,-.06-fl),[0,0,s*sw]),at(s*.165,-.1,.03),.042,.05,q,5);limb(add(at(s*.1,-.4+fl*.25,-.165-fl),[0,0,s*sw]),at(s*.12,-.12,-.14),.034,.022,q,5)}
    loft([{c:at(s*.14,.0,.03),u:mul(right,.055),v:mul(fwd,.09)},{c:add(at(s*.175,-.34*sk+fl*.12,.02-fl*.6),[0,0,-s*sw*.5]),u:mul(right,.05),v:mul(fwd,.1)}],coat,7)}
  if(FINE)trimmings(g,p,{at,right,t,fwd,coat,lap,br,leg,belt,hip});
  // equipment
  if(g.rng)rangerKit(g,p,{at,right,t,fwd});
  if(g.belts!==false){const b=s=>{path([at(s*.12,.5,.02),at(s*.085,.42,.13),at(-s*.02,.22,.17),at(-s*.13,.05,.12),at(-s*.18,-.03,.0)],.024,belt,5);path([at(s*.12,.5,.0),at(s*.06,.36,-.135),at(-s*.08,.14,-.14),at(-s*.17,-.02,-.06)],.024,belt,5)};b(1);if(!g.mil)b(-1);
    withXf((q,w)=>q,()=>{const c=at(-.17,-.09,-.1);limb(add(c,mul(right,-.02)),add(c,mul(right,.09)),.085,.085,BLACK,6,.8)});const h=at(.2,-.07,-.05);ell(h,[.05,.1,.1],rgb('#cdbb92'));if(p.pack){loft([ring(.08,.02,.02,-.17),ring(.085,.125,.06,-.175),ring(.3,.13,.065,-.18),ring(.305,.02,.02,-.18)],rgb('#7a5434'),8);limb(at(-.15,.345,-.18),at(.15,.345,-.18),.05,.05,rgb('#b9b19c'),7);for(const s of[1,-1])path([at(s*.075,.4,-.18),at(s*.075,.2,-.247),at(s*.075,.08,-.2)],.014,belt,4)}}
  if(g.sash)path([at(.13,.47,.06),at(0,.2,.165),at(-.17,-.02,.06),at(-.19,-.2,.0)],.036,rgb(g.sash),6);
  if(g.pelisse){loft([ring(.5,.12,.09,-.04),{c:at(.17,.36,-.12),u:mul(right,.15),v:mul(fwd,.09)},{c:at(.21,.02,-.2-fl*.6),u:mul(right,.14),v:mul(fwd,.07)}],rgb(g.pelisse),8);path([at(.08,.52,.05),at(.27,.36,-.06),at(.33,.02,-.2-fl*.6)],.04,rgb('#4a3322'),5)}
  // arms
  for(const s of[1,-1]){const hand=s>0?p.hl:p.hr,sh=at(s*.205,.43,0),[e,h]=joint(sh,hand,.3,.29,p.elbow?.[s>0?0:1]||[s*.55,-.8,-.35]);
    if(p.lost?.arm===s){ell(sh,[.085,.08,.085],coat,7);stump(sh,mix(sh,e,.6),.086,.08,coat);continue}
    ell(sh,[.085,.08,.085],coat,7);limb(sh,e,.086,.072,coat);limb(e,mix(e,h,.62),.072,.064,coat);limb(mix(e,h,.52),mix(e,h,.82),.084,.082,g.rng?g.side:g.mil?coat:lap);if(g.lace)limb(mix(e,h,.49),mix(e,h,.55),.087,.087,rgb(g.lace,.8),7);if(g.chevrons)for(const q of[.3,.52,.74])limb(mix(sh,e,q),mix(sh,e,q+.09),.088-.01*q,.087-.01*q,rgb(g.chevrons),7);if(g.band&&s>0)limb(mix(sh,e,.42),mix(sh,e,.66),.086,.083,rgb(g.band),7);ell(h,[.06,.06,.064],SKIN,6);
    // linen round the arm, with a stain where it was hit; badly hurt men have the forearm bound as well
    if(g.hurt&&(s<0||g.hurt>1)){const a=g.hurt>1?[.3,.78]:[.42,.8];for(let q=0;q<4;q++){const t0=a[0]+(a[1]-a[0])*q/4,t1=a[0]+(a[1]-a[0])*(q+1)/4;limb(mix(sh,e,t0),mix(sh,e,t1+.03),.1-.004*q,.094-.004*q,q%2?LINEN:LINEN2,8)}ell(add(mix(sh,e,(a[0]+a[1])/2),[s*.07,0,.02]),[.05,.055,.085],RAW,7);if(g.hurt>1&&s>0)for(let q=0;q<4;q++)limb(mix(e,h,.3+q*.15),mix(e,h,.46+q*.15),.086,.082,q%2?LINEN:LINEN2,8)}}
  // head
  const hy=(p.headYaw||0)+tw,hp=(p.headPitch||0)+L*.35,hd=at(0,.745,.02+Math.sin(L)*.02);limb(at(0,.52,0),at(0,.62,.01),.058,.055,rgb(g.neck||(g.mil?'#c9b893':'#2b2725')),6);
  withXf((q,w)=>{const a=pitch(-hp)(q,0),b=yawY(hy)(a,0);return w?add(mul(b,1.2),hd):b},()=>{head(g,hair,p.hat===false||g.hurt>1&&!g.gold?'none':g.hat);if(g.hurt)headBand(g.hurt);if(g.rng&&p.hat!==false&&!(g.hurt>1))sprig();if(g.crown)crownMesh()});
}
// A dressing round the brow, tied behind, with blood coming through over one eye.
function headBand(k){const y=k>1?.052:.03,b=(dy,r,c)=>loft([{c:[0,y+dy-.03,-.012],u:[.121*r,0,0],v:[0,0,.137*r]},{c:[0,y+dy+.03,-.016],u:[.122*r,0,0],v:[0,0,.136*r]}],c,12);b(-.012,1,LINEN);b(.022,1.02,LINEN2);if(k>1){b(.056,1,LINEN);ell([.095,y+.03,-.05],[.05,.045,.06],RAW,7);ell([.06,y+.02,-.125],[.04,.03,.03],RAW,6)}
  ell([.055,y+.012,.108],[.042,.034,.03],RAW,7);ell([.066,y-.035,.108],[.014,.03,.014],RAW,5);path([[0,y,-.145],[.03,y-.08,-.18],[.05,y-.17,-.17]],[.022,.026,.018],LINEN,5);path([[0,y,-.145],[-.035,y-.07,-.175],[-.045,y-.13,-.175]],[.022,.024,.016],LINEN2,5)}
// What only shows from close by: buttons, turnbacks, buckles, straps, cuffs.
const BRASS=rgb('#d9b04e',.9),stud=(c,k=.011,col=BRASS)=>ell(c,[k,k,k],col,5);
function trimmings(g,p,o){
  const {at}=o;
  for(let i=0;i<5;i++)stud(at(0,.36-i*.085,.17-(i>2?(i-2)*.006:0)),.01,g.mil?DARKWOOD:BRASS);
  if(!g.mil){for(const s of[1,-1]){for(let i=0;i<4;i++)stud(at(s*(.095+(i===1||i===2?.014:0)),.42-i*.1,.148+(i===1||i===2?.012:0)));stud(at(s*.165,-.1,.1));stud(at(s*.15,-.02,-.12));
      path([at(s*.15,.5,.05),at(s*.19,.49,0),at(s*.15,.5,-.05)],.016,o.lap,5)}
    limb(at(-.045,.535,.052),at(.045,.535,.052),.022,.022,WHITE,5);path([at(0,.53,.07),at(.012,.47,.115),at(0,.42,.13)],[.03,.026,.014],WHITE,5)}
  if(g.belts!==false&&!g.mil){box(at(0,.255,.196),[.022,.028,.006],BRASS);stud(at(-.17,-.07,-.19),.03,BRASS)}
  if(g.belts!==false)limb(at(-.17,.03,.05),at(.17,.03,.05),.02,.02,o.belt,5);
  if(p.pack)for(const s of[1,-1])stud(at(s*.075,.15,-.25),.014);
  for(const s of[1,-1]){const f=s>0?p.fl:p.fr,h=add(o.hip,[s*.095,-.03,0]),ankle=add(f,[0,.075,-.02]),[k,a]=joint(h,ankle,.45,.44,p.kneeOut?[s*.9,.25,.6]:[s*.12,0,1]);
    if(p.lost?.leg===s)continue;
    if(!g.boots){limb(mix(k,a,.02),mix(k,a,.07),.096,.095,g.mil?LEATHER:BLACK,7);for(let i=0;i<5;i++)stud(add(mix(k,a,.2+i*.16),[s*(.088-i*.005),0,.012]),.009,g.mil?DARKWOOD:BRASS)}
    stud(add(f,[s*.012,.068,.1]),.02,g.mil?IRON:STEEL)}
  for(const s of[1,-1]){const hand=s>0?p.hl:p.hr,sh=at(s*.205,.43,0),[e,h]=joint(sh,hand,.3,.29,p.elbow?.[s>0?0:1]||[s*.55,-.8,-.35]),w=norm(sub(h,e)),[u,v]=frame(w);
    if(p.lost?.arm===s)continue;
    for(const q of[0,1,2])stud(add(mix(e,h,.67),mul(norm(add(mul(u,s),mul(v,q-1))),.083)),.011,g.mil?DARKWOOD:BRASS);limb(mix(e,h,.83),mix(e,h,.88),.052,.056,WHITE,7);
    for(let q=0;q<4;q++){const c=add(h,add(mul(w,.022),mul(v,(q-1.5)*.026)));limb(add(c,mul(u,.045)),add(c,mul(u,-.03)),.015,.013,SKIN,5)}}
}
function features(hair){
  const white=rgb('#efe6da'),lip=rgb('#a8604e'),blush=rgb('#cf8b6e');
  for(const s of[1,-1]){ell([s*.04,.018,.109],[.02,.012,.012],white,6);ell([s*.04,.018,.12],[.0085,.0095,.006],rgb('#33241a'),6);ell([s*.058,-.03,.094],[.024,.022,.018],blush,6);ell([s*.012,-.03,.139],[.009,.008,.01],SKIN,5);limb([s*.02,.034,.119],[s*.06,.034,.106],.006,.005,SKIN,4)}
  limb([-.026,-.068,.118],[.026,-.068,.118],.008,.008,lip,5);limb([-.02,-.079,.115],[.02,-.079,.115],.009,.009,lip,5);ell([0,-.108,.1],[.03,.022,.022],SKIN,6)}
// '__hat': only the hat, lying on the grass beside a fallen man.
function head(g,hair,hat){const loose=hat==='__hat';if(loose)hat=g.hat;const K=g.k,trim=rgb(g.gold?'#e8c050':K.trim,g.gold?.6:.05);
  if(!loose){
  ell([0,0,.012],[.104,.132,.112],SKIN,9);ell([0,-.055,.045],[.078,.07,.08],SKIN,7);ell([0,-.012,.128],[.018,.03,.022],SKIN,5);for(const s of[1,-1]){ell([s*.04,.018,.112],[.014,.011,.012],rgb('#2a1d16'),5);ell([s*.1,-.015,0],[.015,.032,.022],SKIN,5);limb([s*.02,.044,.114],[s*.062,.044,.1],.008,.007,hair,4)}
  if(FINE)features(hair);
  if(g.beard||g.tash)path([[-.05,-.055,.1],[0,-.045,.13],[.05,-.055,.1]],.016,hair,5);
  ell([0,.035,-.035],[.112,.12,.1],hair,8);for(const s of[1,-1])ell([s*.1,-.02,-.02],[.03,.05,.045],hair,6);path([[0,-.03,-.13],[0,-.15,-.155],[0,-.26,-.15]],[.03,.024,.012],hair,5);ell([0,-.05,-.142],[.04,.018,.018],BLACK,5)}
  if(hat==='tri'){// A round crown, and a thick brim cocked up on three sides: steep along the sides, drawn out to a spout at each corner.
    const F=rgb('#463d36',.25),IN=rgb('#1d1917',.04),n=30,mix1=(a,b,t)=>a+(b-a)*t,dir=a=>[Math.sin(a),Math.cos(a)],
      ring=k=>{const a=TAU*k/n,t=Math.pow((1+Math.cos(3*a))/2,1.5),d=dir(a),at=(r,h)=>[d[0]*r,h,d[1]*r*1.04];return{d,t,i:at(.116,.07),f:at(mix1(.165,.19,t),mix1(.07,.09,t)),e:at(mix1(.19,.262,t),mix1(.2,.162,t)),g:at(mix1(.172,.246,t),mix1(.204,.172,t))}};
    lathe([0,.06,-.005],[0,.285,-.012],[[0,.122],[.5,.124],[.78,.112],[.93,.078],[1,.012]],rgb('#5d5148',.35),14);loft([{c:[0,.078,0],u:[.129,0,0],v:[0,0,.134]},{c:[0,.108,0],u:[.13,0,0],v:[0,0,.135]}],trim,12);
    const quad=(p,q,r,t,np,nq,c)=>{for(const[v,m]of[[p,np],[q,np],[r,nq],[p,np],[r,nq],[t,nq]])put(v,m,c)};
    for(let k=0;k<n;k++){const A=ring(k),B=ring(k+1),N1=(R,y)=>norm([R.d[0],y,R.d[1]]),N2=(R,y)=>norm([-R.d[0],y,-R.d[1]]);
      quad(A.i,A.f,B.f,B.i,N1(A,-1),N1(B,-1),IN);quad(A.f,A.e,B.e,B.f,N1(A,.25+.5*A.t),N1(B,.25+.5*B.t),F);quad(A.i,B.i,B.g,A.g,N2(A,1.1),N2(B,1.1),IN);
      limb(mix(A.e,A.g,.5),mix(B.e,B.g,.5),.0115,.0115,trim,5)}
    path([[.15,.19,.09],[.155,.1,.1]],.008,trim,4);ell([.158,.165,.094],[.04,.044,.026],rgb(K.cockade||'#e9e4d6'),8);ell([.172,.165,.104],[.015,.016,.015],rgb(g.gold?'#e8c050':K.trim,.4),5);if(g.plume)path([[.1,.2,.06],[.06,.3,-.02],[0,.32,-.12],[-.03,.27,-.2]],[.03,.05,.045,.02],rgb(g.plume),6)}
  else if(hat==='mitre'){const M=rgb('#c99a3e',.9),C=rgb(K.lapel);loft([{c:[0,.05,.02],u:[.12,0,0],v:[0,0,.12]},{c:[0,.14,.02],u:[.12,0,0],v:[0,0,.115]},{c:[0,.3,-.01],u:[.075,0,0],v:[0,0,.07]},{c:[0,.42,-.04],u:[.01,0,0],v:[0,0,.012]}],C,9);loft([{c:[0,.05,.075],u:[.115,0,0],v:[0,0,.07]},{c:[0,.18,.07],u:[.108,0,0],v:[0,0,.06]},{c:[0,.34,.03],u:[.055,0,0],v:[0,0,.035]},{c:[0,.45,.0],u:[.008,0,0],v:[0,0,.01]}],M,8,0,Math.PI);ell([0,.46,-.02],[.03,.03,.03],WHITE,6)}
  else if(hat==='bear'){const F=rgb('#2b211b',.08),B=rgb(K.bag||K.lapel);loft([{c:[0,.05,.0],u:[.122,0,0],v:[0,0,.128]},{c:[0,.15,.0],u:[.148,0,0],v:[0,0,.148]},{c:[0,.28,-.01],u:[.14,0,0],v:[0,0,.13]},{c:[0,.38,-.02],u:[.09,0,0],v:[0,0,.085]},{c:[0,.42,-.025],u:[.012,0,0],v:[0,0,.012]}],F,11);
    loft([{c:[0,.1,.118],u:[.075,0,0],v:[0,0,.03]},{c:[0,.18,.128],u:[.066,0,0],v:[0,0,.028]},{c:[0,.25,.118],u:[.012,0,0],v:[0,0,.012]}],GOLD,8);ell([0,.31,-.115],[.075,.085,.04],B,8);path([[-.14,.26,.03],[-.07,.21,.13],[.05,.2,.14],[.14,.3,.02]],.013,WHITE,5);path([[.12,.24,.05],[.15,.34,.03],[.14,.44,.0]],[.024,.036,.014],rgb(K.lapel),6)}
  else if(hat==='busby'){const F=rgb('#3a281c');loft([{c:[0,.06,0],u:[.13,0,0],v:[0,0,.135]},{c:[0,.16,0],u:[.142,0,0],v:[0,0,.145]},{c:[0,.29,-.01],u:[.128,0,0],v:[0,0,.13]},{c:[0,.32,-.01],u:[.02,0,0],v:[0,0,.02]}],F,10);path([[-.1,.3,0],[-.17,.22,-.02],[-.19,.1,-.02]],[.05,.05,.02],rgb(g.bag||'#b9352d'),6);path([[.06,.3,.08],[.06,.44,.07],[.05,.52,.03]],[.022,.034,.012],WHITE,6)}
  else if(hat==='slouch'){const F=rgb('#5a4330');ell([0,.1,0],[.12,.1,.125],F,9);loft([{c:[0,.085,0],u:[.11,0,0],v:[0,0,.115]},{c:[0,.07,0],u:[.235,0,0],v:[0,0,.235]},{c:[0,.062,0],u:[.11,0,0],v:[0,0,.115]}],F,14);if(g.band)loft([{c:[0,.078,0],u:[.126,0,0],v:[0,0,.13]},{c:[0,.115,0],u:[.124,0,0],v:[0,0,.128]}],rgb(g.band),12)}
  else if(hat==='none')ell([0,.075,-.01],[.108,.085,.11],hair,8)}
// ---- weapons ----
function musket(butt,muzzle,bayonet=true){const w=norm(sub(muzzle,butt)),L=len(sub(muzzle,butt)),q=k=>add(butt,mul(w,L*k)),up=norm(sub([0,1,0],mul(w,w[1]))),o=add([0,0,0],mul(Math.abs(w[1])>.95?[0,0,1]:up,.018));
  limb(q(0),q(.2),.05,.034,WOOD,6,.6);limb(q(.2),q(.86),.032,.024,WOOD,6);limb(add(q(.24),o),add(q(1),o),.021,.018,STEEL,6);ell(q(.27),[.035,.035,.035],STEEL,5);for(const k of[.45,.65,.84])limb(q(k),q(k+.012),.032,.032,BRONZE,5);if(FINE){const d=mul(o,-1),z=norm(cross(w,o));limb(add(q(.215),mul(z,.028)),add(q(.33),mul(z,.028)),.016,.014,STEEL,5);limb(add(q(.27),add(mul(z,.034),mul(o,1.2))),add(q(.25),add(mul(z,.034),mul(o,3.2))),.011,.007,STEEL,5);path([q(.2),add(q(.24),mul(d,2.4)),q(.29)],.008,BRASS,5);limb(q(-.012),q(.012),.053,.052,BRASS,6,.6);path([add(q(.3),mul(d,1.2)),add(q(.44),mul(d,3)),add(q(.62),mul(d,1.4))],.012,LEATHER,5);limb(add(q(.4),mul(d,1.3)),add(q(.98),mul(d,1.1)),.007,.007,STEEL,4)}
  if(bayonet)limb(add(q(1.0),mul(o,1.8)),add(q(1.3),mul(o,1.8)),.017,.004,STEEL,5)}
function sabre(h,dir,l=.85){const w=norm(dir),b=norm(cross(w,[0,0,1])),ps=[0,.35,.7,1].map(k=>add(h,add(mul(w,l*k),mul(cross(b,w),.09*k*k))));path(ps,[.024,.023,.019,.005],STEEL,5,.6);limb(sub(h,mul(w,.07)),add(h,mul(w,.05)),.024,.024,BLACK,5);ell(add(h,mul(w,.05)),[.05,.05,.05],GOLD,6)}
// ---- gaits: where a foot is at each moment ----
function step(ph,reach,lift,stance){ph-=Math.floor(ph);if(ph<stance){return[lerp(reach,-reach,ph/stance),0]}const u=(ph-stance)/(1-stance);return[lerp(-reach,reach,u*u*(3-2*u)),Math.sin(Math.PI*u)*lift*(1-.25*u)]}
// Halfway between two poses.
function blend(a,b,t){const o={...b};for(const k of['hip','fl','fr','hl','hr']){const d=k==='hip'?[0,.905,0]:[0,1,.2];o[k]=mix(a[k]||d,b[k]||d,t)};for(const k of['lean','twist','headYaw','headPitch','side'])o[k]=lerp(a[k]||0,b[k]||0,t);if(a.gun&&b.gun)o.gun=[mix(a.gun[0],b.gun[0],t),mix(a.gun[1],b.gun[1],t)];if(t<.5)o.elbow=a.elbow;return o}
// Loading by the book: half cock, cartridge from the pouch, bite, prime the pan, cast about, pour, draw the rammer, ram, return it, recover.
const DRILL=(()=>{
  const level={hip:[0,.9,0],lean:.05,twist:-.34,fl:[.12,0,.16],fr:[-.14,0,-.14],hl:[.1,1.16,.5],gun:[[-.2,.98,-.02],[.24,1.36,1.24]],headPitch:.2,headYaw:.1},
    ground={hip:[0,.9,0],lean:.1,twist:.06,fl:[.16,0,.08],fr:[-.13,0,-.1],hl:[.15,1.1,.27],gun:[[.2,.04,.24],[.07,1.42,.3]],headPitch:.32,headYaw:.12},
    top=[.07,1.42,.3],tip=[.012,.095,.01],rod=(k,hand=.86)=>{const w=norm(sub(ground.gun[1],ground.gun[0])),lo=add(top,mul(w,-1.12+k*1.12)),hi=add(lo,mul(w,1.2));return{ram:[lo,hi],hr:add(add(lo,mul(w,1.2*hand)),[-.02,0,.01])}};
  return[
    ()=>({...level,hr:[-.12,1.09,.2]}),
    ()=>({...level,hr:[-.27,1.0,.02],headYaw:-.15}),
    ()=>({...level,hr:[-.25,.9,-.13],twist:-.22,headYaw:-.45,headPitch:.3}),
    ()=>({...level,hr:[-.24,1.22,.16],headYaw:-.1,headPitch:.05,cart:1}),
    ()=>({...level,hr:[-.05,1.565,.2],headYaw:-.05,headPitch:-.12,cart:1,elbow:[[.3,-.8,-.2],[-1,-.3,0]]}),
    ()=>({...level,hr:[-.09,1.17,.3],headPitch:.36,cart:1}),
    ()=>({...blend(level,ground,.55),hl:[.16,1.2,.36],hr:[-.1,1.34,.3],gun:[[.12,.5,.08],[.12,1.72,.74]],cart:1}),
    ()=>({...ground,hr:add(top,[-.04,.1,.03]),cart:1}),
    ()=>({...ground,hr:add(top,[-.02,.2,.02]),headPitch:.22,cart:2,elbow:[[.5,-.8,-.3],[-1,.15,0]]}),
    ()=>({...ground,hr:[-.02,1.5,.38],ram:[[.12,.72,.35],[.05,1.62,.38]],headPitch:.26}),
    ()=>({...ground,hr:[-.02,1.92,.33],ram:[[.03,1.42,.4],[-.02,2.3,.3]],headPitch:-.02,elbow:[[.5,-.8,-.3],[-1,.1,0]]}),
    ()=>({...ground,...rod(.98,.62),headPitch:.06,elbow:[[.5,-.8,-.3],[-1,.1,0]]}),
    ()=>({...ground,...rod(.5,.8),lean:.13,headPitch:.24}),
    ()=>({...ground,...rod(.08,.98),hip:[0,.88,0],lean:.2,headPitch:.36}),
    ()=>({...blend(ground,level,.45),hl:[.16,1.26,.32],hr:[-.13,1.02,.18],gun:[[-.02,.62,.14],[.22,1.86,.62]],headPitch:.1}),
    ()=>({...blend(level,POSE.ready(0),.7),headPitch:.04})]})();
// Which motion, and for how long (seconds in a drill of about seven).
const LOADING=[[0,.4],[1,.14],[2,.5],[3,.16],[4,.6],[3,.12],[5,.55],[6,.22],[7,.24],[8,.62],[7,.18],[9,.24],[10,.26],[11,.26],[12,.1],[13,.24],[12,.1],[11,.12],[12,.09],[13,.22],[12,.1],[11,.1],[12,.09],[13,.3],[12,.1],[11,.14],[10,.22],[9,.22],[14,.22],[15,.3]],DRILL_LEN=LOADING.reduce((s,q)=>s+q[1],0);
const drillFrame=p=>{let t=Math.max(0,p)*DRILL_LEN;for(const[f,d]of LOADING){if(t<d)return f;t-=d}return 15};
const POSE={
  // Standing men breathe, look about and shift their weight: each frame is one small change.
  stand:u=>{const f=Math.floor(u*6+.01),br=f===1?.012:0,sh=f===4?.03:f===5?-.03:0;return{hip:[sh,.905,0],side:-sh*.8,fl:[.1,0,.02],fr:[-.1,0,-.02],hl:[.2,.8+br,.16],hr:[-.27,.79+br,.04],headYaw:f===2?.5:f===3?-.5:sh*2,headPitch:f===5?.12:0,gun:[[.2,.78+br,.17],[.15+sh*.6,2.0+br,-.26]]}},
  march:u=>{const a=step(u,.33,.13,.55),b=step(u+.5,.33,.13,.55),s=Math.sin(u*TAU),toe=w=>{w-=Math.floor(w);return w<.12?.3*(1-w/.12):w>.42&&w<.62?-.75*Math.sin(Math.PI*(w-.42)/.2):w>.85?.3*(w-.85)/.15:0};
    return{hip:[.012*s,.885+.02*Math.cos(u*TAU*2),0],lean:.05,fl:[.09,a[1],a[0]],fr:[-.09,b[1],b[0]],toe:q=>toe(q>0?u:u+.5),hl:[.2,.8+.008*Math.cos(u*TAU*2),.17],hr:[-.27,.83+.04*Math.abs(Math.sin(u*TAU+.4)),.24*Math.cos(u*TAU+.4)],headYaw:-.05*s,gun:[[.2,.78,.18],[.15+.02*s,2.0,-.26+.02*Math.cos(u*TAU*2)]],swing:.06*s,twist:.07*s}},
  ready:u=>{const f=Math.floor(u*4+.01),y=f===1?.02:f===3?-.012:0;return{fl:[.12,0,.1],fr:[-.12,0,-.1],hl:[.13,1.2+y,.26],hr:[-.13,1.0+y,.24],headYaw:f===2?-.4:0,gun:[[-.24,.86+y,.22],[.36,1.86+y,.24]]}},
  // Presenting: raise, level, then the kick of the shot and the way down again.
  aim:u=>{const f=Math.floor(u*6+.01),level=[.4,.8,1,1,1,.45][f],k=[0,0,0,1,.45,.1][f],at={hip:[0,.875,-.03*k],lean:.06-.17*k,twist:-.42,fl:[.08,0,.26],fr:[-.14,0,-.2],hl:[.02,1.4+.05*k,.62-.08*k],hr:[-.12,1.38+.03*k,.24-.1*k],headYaw:.36,headPitch:.08-.12*k,gun:[[-.13,1.36,.08-.11*k],[.03,1.45+.16*k,1.34-.12*k]],elbow:[[.2,-1,.1],[-1,-.15,-.2]],side:-.02*k};return level===1?at:blend(POSE.ready(0),at,level)},
  // The drill, one frame for each motion; LOADING below says how long each is held.
  load:u=>DRILL[Math.min(15,Math.floor(u*16+.01))](),
  charge:u=>{const a=step(u,.5,.34,.36),b=step(u+.5,.5,.34,.36);return{hip:[0,.86+.05*Math.cos(u*TAU*2+.6),0],lean:.36,fl:[.09,a[1],a[0]-.05],fr:[-.09,b[1],b[0]-.05],hl:[.1,1.13,.66],hr:[-.19,1.0,.16],headPitch:-.32,gun:[[-.24,.96,-.12],[.18,1.24,1.26]],swing:.07*Math.sin(u*TAU),flare:.13,mouth:1}},
  // v 0 lunges with the bayonet; v 1 parries across and strikes with the butt.
  thrust:(u,v)=>{if(v===1){const w=Math.sin(u*TAU),k=Math.max(0,w),q=Math.max(0,-w);return{hip:[.03*w,.86-.04*k,.08*k],lean:.14+.16*k,twist:-.5+1.05*k-.25*q,fl:[.13,0,.24+.1*k],fr:[-.14,0,-.24],hl:mix([.12,1.3,.42],[.26,1.42,.3],k-q*.3),hr:mix([-.2,1.05,.2],[-.02,1.22,.6],k-q*.3),headPitch:-.1,gun:[mix([-.28,.86,.06],[.02,1.16,.92],k),mix([.24,1.62,.86],[.36,1.86,-.14],k)],flare:.08}}
    const k=Math.max(0,Math.sin(u*TAU)),b=Math.max(0,-Math.sin(u*TAU));return{hip:[0,.84-.05*k,.12*k-.04*b],lean:.16+.3*k-.12*b,twist:-.3+.35*k,fl:[.12,.05*Math.max(0,Math.sin(u*TAU*2)),.28+.16*k],fr:[-.14,0,-.26],hl:[.08,1.2+.12*b,.56+.3*k-.2*b],hr:[-.17,1.05+.1*b,.12+.3*k-.2*b],headPitch:-.2,gun:[[-.22,1.02+.2*b,-.16+.3*k-.2*b],[.14,1.28-.12*b+.05*k,1.2+.34*k-.25*b]],flare:.06}},
  // Panic: long strides, arms clawing the air, a look over the shoulder.
  flee:(u,v)=>{const a=step(u,.6,.42,.3),b=step(u+.5,.6,.42,.3),s=Math.sin(u*TAU),c=Math.cos(u*TAU);const p={hip:[.02*s,.86+.075*Math.cos(u*TAU*2+.7),0],lean:.4,side:.07*s,twist:.22*s,fl:[.07,a[1],a[0]-.1],fr:[-.07,b[1],b[0]-.1],hl:[.27,1.24+.2*s,.12-.34*c],hr:[-.27,1.24-.2*s,.12+.34*c],headPitch:-.25,swing:.1*s,flare:.26};
    if(v===0){p.hl=[.34,1.62+.13*s,.22+.1*c];p.hr=[-.36,1.55-.13*s,.2-.1*c];p.hat=false;p.headYaw=.15*s}else if(v===1){p.gun=[[-.3,.98-.1*s,.42+.2*c],[-.34,.78-.1*s,-.86+.2*c]];p.headYaw=1.15;p.headPitch=-.05}else{p.hl=[.13,1.66,.16+.03*s];p.headYaw=-.7}return p},
  // The drum hangs at the left thigh, tilted. u runs from one right-hand stroke to the next; the left hand falls halfway.
  drum:u=>{const lift=w=>{w-=Math.floor(w);return w<.18?w/.18*.45:w<.72?.45+.55*Math.sin((w-.18)/.54*Math.PI*.5):1-Math.pow((w-.72)/.28,2)},a=lift(u+.5),b=lift(u);
    return{hip:[0,.905+.006*Math.cos(u*TAU*2),0],fl:[.12,0,.03],fr:[-.1,0,-.02],hl:[.29,1.13+.11*a,.26],hr:[-.09,1.12+.12*b,.36-.02*b],tip:[[.17,1.075+.34*a,.42-.05*a],[.08,1.06+.34*b,.44-.06*b]],elbow:[[.9,-.8,-.35],[-.9,-.8,-.3]],headPitch:.1,headYaw:.12,drum:1,sticks:1}},
  drumMarch:(u,v)=>{const d=POSE.drum((v||0)/4);return{...POSE.march(u),gun:null,hl:d.hl,hr:d.hr,tip:d.tip,elbow:d.elbow,drum:1,sticks:1}},
  pole:()=>({fl:[.11,0,.03],fr:[-.11,0,-.02],hl:[-.04,1.32,.25],hr:[-.1,.98,.25],pole:1}),
  poleMarch:u=>({...POSE.march(u),gun:null,hl:[-.04,1.32,.25],hr:[-.1,.98,.25],pole:1}),
  sword:u=>{const f=Math.floor(u*4+.01);return{hip:[f===3?.03:0,.905,0],fl:[.12,0,.04],fr:[-.12,0,-.04],hl:f===3?[.24,1.0,-.02]:[.26,.95,.05],hr:[-.27,.92+(f===1?.012:0),.16],headYaw:f===2?.55:f===3?-.45:0,sword:[.05,.75,.65]}},
  swordMarch:u=>({...POSE.march(u),gun:null,hl:[.27,.83,-.2*Math.cos(u*TAU)],hr:[-.24,1.02,.22],sword:[-.02,1,-.12]}),
  command:u=>({hip:[0,.87,0],lean:.12,twist:.2,fl:[.12,0,.24],fr:[-.14,0,-.2],hl:[.3,.98,-.1],hr:[-.3,1.72+.06*Math.sin(u*TAU),.34],sword:[-.1,.72,.6],headPitch:-.1}),
  swordCharge:u=>({...POSE.charge(u),gun:null,hl:[.3,1.0,-.15],hr:[-.3,1.75,.36],sword:[-.05,.5,.8]}),
  // Behind the parapet a man loads bent low, then peers over it before he rises.
  // On a wall: the barrel points down at the men below, the elbow rests on the stone; and a look over the edge between two shots.
  aimdown:u=>{const p=POSE.aim(u);return{...p,hip:[0,.87,.06+p.hip[2]],lean:p.lean+.2,hl:[p.hl[0],p.hl[1]-.09,p.hl[2]+.02],hr:[p.hr[0],p.hr[1]-.03,p.hr[2]+.05],gun:[[p.gun[0][0],p.gun[0][1]+.02,p.gun[0][2]+.05],[p.gun[1][0],p.gun[1][1]-.3,p.gun[1][2]-.02]],headPitch:(p.headPitch||0)+.22}},
  peek:u=>{const f=Math.floor(u*4+.01);return{hip:[0,.88,.08],lean:.42+(f===1?.05:0),twist:f===3?.2:-.1,fl:[.13,0,.24],fr:[-.14,0,-.2],hl:[.24,1.02,.52],hr:[-.27,.84,.1],headPitch:.2,headYaw:[0,.4,-.5,-.1][f],gun:[[-.3,.2,.16],[-.22,1.72,-.02]]}},
  duck:u=>{const p=DRILL[[1,3,5,8,11,13,12,14][Math.floor(u*8+.01)]](),low=q=>q&&[q[0],q[1]-.44,q[2]];return{...p,hip:[0,.47,-.08],lean:.34,hl:low(p.hl),hr:low(p.hr),gun:p.gun.map(q=>[q[0],Math.max(.05,q[1]-.44),q[2]]),ram:p.ram&&p.ram.map(low),fl:[.15,0,.3],fr:[-.14,-.02,-.5],headPitch:.1}},
  rammer:u=>{const z=.42+.34*Math.sin(u*TAU);return{hip:[0,.85,0],lean:.22,twist:.1,fl:[.14,0,.2],fr:[-.16,0,-.2],hl:[.02,1.12,z+.22],hr:[-.1,1.05,z-.22],rammer:[[-.08,1.06,z-.5],[.02,1.14,z+1.1]],headPitch:.1}},
  // The work at the gun. sponge and rammer: the tool goes down the barrel and comes out again; tote: walking with a tool or a load.
  sponge:u=>{const z=.42+.32*Math.sin(u*TAU),t=.05*Math.cos(u*TAU);return{hip:[0,.84,0],lean:.26,twist:.08+t,fl:[.16,0,.24],fr:[-.17,0,-.22],hl:[.02,1.1,z+.22],hr:[-.1,1.04,z-.22],rammer:[[-.08,1.04,z-.5],[.02,1.12,z+1.1]],mop:1,headPitch:.12}},
  hold:(u,v)=>v===1?{hip:[0,.905,0],fl:[.12,0,.05],fr:[-.12,0,-.03],hl:[.11,1.1,.3],hr:[-.11,1.1,.3],load:[0,1.13,.38],headYaw:u>.4?.35:0}:v===2?{hip:[0,.905+(u>.4?.01:0),0],fl:[.12,0,.05],fr:[-.12,0,-.03],hl:[.24,.84,.05],hr:[-.24,.86,.08],headYaw:u>.4?.4:-.1}:{hip:[0,.905,0],fl:[.12,0,.06],fr:[-.12,0,-.04],hl:[.24,.86,.06],hr:[-.25,1.2,.2],rammer:[[-.27,.05,.2],[-.24,1.95,.16]],flip:1,headYaw:u>.4?-.35:0},
  tote:(u,v)=>({...POSE.march(u),gun:null,...(v===1?{hl:[.11,1.1,.31],hr:[-.11,1.1,.31],load:[0,1.13,.39],lean:-.02}:{hl:[.12,1.08,.26],hr:[-.17,1.02,.2],rammer:[[-.36,.72,-.42],[.3,1.62,.66]]})}),
  insert:u=>{const k=.5-.5*Math.cos(u*TAU);return{hip:[0,.84,.03*k],lean:.24+.1*k,twist:-.12,fl:[.13,0,.22],fr:[-.14,0,-.18],hl:[.08,1.06,.42+.16*k],hr:[-.08,1.06,.42+.18*k],load:k<.7?[0,1.07,.52+.16*k]:null,headPitch:.2}},
  prime:u=>{const f=Math.floor(u*6+.01),y=[0,.03,.05,.05,.02,0][f],q=f===2||f===3?.2:0;return{hip:[0,.82,0],lean:.42,twist:-.15,fl:[.14,0,.18],fr:[-.15,0,-.16],hl:[.1,1.02,.46],hr:[-.05,1.14+y,.5],vial:[[-.05,1.17+y,.5],[.02-q*.2,1.1+y-q*.2,.6]],headPitch:.3}},
  touch:u=>{const k=[0,.6,1,1][Math.floor(u*4+.01)];return{hip:[0,.88,0],lean:-.04,twist:.32*k,fl:[.13,0,-.08],fr:[-.14,0,.16],hl:[.28,1.0,-.1],hr:mix([-.22,1.08,.36],[-.16,1.12,.52],k),rammer:[mix([-.2,.6,.3],[-.24,1.1,.1],k),mix([-.2,1.62,.72],[-.04,1.13,1.42],k)],match:1,headPitch:.1,headYaw:-.15}},
  // Hands over the ears, half turned away from the shot.
  ears:u=>{const d=u>.4?.04:0;return{hip:[0,.84-d,-.03],lean:.16+d,twist:.45,fl:[.15,0,.1],fr:[-.15,0,-.14],hl:[.14,1.56-d,.06],hr:[-.14,1.56-d,.06],elbow:[[1,.1,.1],[-1,.1,.1]],headPitch:.3,headYaw:.25}},
  linstock:u=>({fl:[.12,0,.1],fr:[-.12,0,-.08],hl:[.26,.86,.05],hr:[-.22,1.08,.36],rammer:[[-.2,.6,.3],[-.2,1.62+.05*Math.sin(u*TAU),.72]],match:1}),
  push:u=>({...POSE.march(u),lean:.5,gun:null,hip:[0,.82,0],hl:[.17,1.0,.52],hr:[-.17,1.0,.52],headPitch:-.3})
};
/*__CAMP__*/
function flagMesh(top,u,yaw,N,horse){if(FLAGTEAR&&!horse)return tornFlagMesh(top,u,yaw,N,FLAGTEAR);const w=horse?.85:1.25,h=horse?.62:1.02,cols=9,rows=6,tex=flagPixels(N),wind=[Math.cos(yaw)*1-0,0,Math.sin(yaw)];
  const at=(i,j)=>{const x=i/cols,y=j/rows,b=Math.sin(x*6.2-u*TAU+y*.9)*.12*x,sag=-.16*x*x;const side=[-wind[2],0,wind[0]];return add(top,add(mul(wind,x*w*(.96)),add(mul(side,b),[0,-y*h+sag+Math.sin(x*5-u*TAU)*.025*x,0])))};
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1),k=(Math.min(29,Math.floor((i+.5)/cols*30))+Math.min(17,Math.floor((j+.5)/rows*18))*30)*4,col=[tex[k]/255,tex[k+1]/255,tex[k+2]/255,0];
    const n=norm(cross(sub(b,a),sub(d,a))),m=n[2]*Math.cos(yaw)-n[0]*Math.sin(yaw)<0?mul(n,-1):n;for(const s of[a,b,c,a,c,d])put(s,m,col)}}
const flags={};function flagPixels(N){if(flags[N.name])return flags[N.name];const c=document.createElement('canvas');c.width=30;c.height=18;const g=c.getContext('2d',{willReadFrequently:true});const f=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const eagle=col=>{f(col,13,5,4,9);f(col,8,6,14,3);f(col,7,5,2,3);f(col,21,5,2,3);f(col,11,13,8,2);f('#caa548',13,3,4,2)};
  if(N.name==='Britain'){f('#263c76',0,0,30,18);g.strokeStyle='#eee8d7';g.lineWidth=3.4;g.beginPath();g.moveTo(0,0);g.lineTo(30,18);g.moveTo(30,0);g.lineTo(0,18);g.stroke();f('#efe9d9',11,0,8,18);f('#efe9d9',0,5,30,8);f('#b83a34',13,0,4,18);f('#b83a34',0,7,30,4)}
  else if(N.name==='Sweden'){f('#26599a',0,0,30,18);f('#e9c040',9,0,5,18);f('#e9c040',0,7,30,4)}
  else if(N.name==='France'){f('#3f6fb5',0,0,30,18);f('#f3f1ea',12,0,6,18);f('#f3f1ea',0,6,30,6);f('#d8b04a',4,2,3,3);f('#d8b04a',23,2,3,3);f('#d8b04a',4,13,3,3);f('#d8b04a',23,13,3,3)}
  else if(N.name==='Austria'){f('#f0c84a',0,0,30,18);f('#f3efe2',2,2,26,14);eagle('#25221d')}
  else if(N.name==='Russia'){f('#315b38',0,0,30,18);g.fillStyle='#c33a30';g.beginPath();g.moveTo(0,0);g.lineTo(30,18);g.lineTo(30,14);g.lineTo(5,0);g.moveTo(30,0);g.lineTo(0,18);g.lineTo(5,18);g.lineTo(30,4);g.fill();f('#f0ead8',9,3,12,12);eagle('#25221d')}
  else if(N.name==='Prussia'){f('#f1ede0',0,0,30,18);for(const [x,y]of[[0,0],[24,0],[0,13],[24,13]])f('#25221d',x,y,6,5);eagle('#25221d')}
  else if(N.name==='Spain'){f('#f3efe2',0,0,30,18);g.strokeStyle='#b52f2b';g.lineWidth=3;g.beginPath();g.moveTo(1,0);g.lineTo(29,18);g.moveTo(29,0);g.lineTo(1,18);g.stroke();for(const [x,y]of[[7,2],[21,2],[5,9],[23,9],[9,14],[19,14]])f('#b52f2b',x,y,2,2)}
  else if(N.name==='Poland'){f('#14857d',0,0,30,18);eagle('#f5f1e6')}
  else{f('#8a5a32',0,0,30,18);f('#e8dfc4',0,6,30,6);f('#b03a30',12,3,6,12)}
  return flags[N.name]=g.getImageData(0,0,30,18).data}
function props(g,p,u,yaw,N){
  if(g.war)return warProps(g,p);
  if(p.gun&&!g.noGun)musket(p.gun[0],p.gun[1],!g.mil);if(g.rng&&p.hawk)tomahawk(p.hr,p.hawk,.44);
  if(p.ram)limb(p.ram[0],p.ram[1],.014,.014,STEEL,5);
  if(p.cart){const c=add(p.hr,[.03,.03,.04]);limb(c,add(c,p.cart>1?[.03,-.1,-.01]:[.02,.09,.02]),.02,.018,WHITE,5)}
  if(p.sword)sabre(p.hr,p.sword,.78);
  if(p.rammer){rod(p.rammer[0],p.rammer[1],.022,WOOD);if(p.match)ell(p.rammer[1],[.035,.035,.035],rgb('#ff9a3c'),5);else {const a=p.flip?.0:.88;limb(mix(p.rammer[0],p.rammer[1],p.flip?.97:a),mix(p.rammer[0],p.rammer[1],p.flip?.85:1),p.mop?.075:.055,p.mop?.075:.055,rgb(p.mop?'#e4dcc8':'#8f8268'),6);if(p.flip||p.mop)limb(p.rammer[0],mix(p.rammer[0],p.rammer[1],.1),.065,.065,rgb(p.mop?'#8f8268':'#e4dcc8'),6)}}
  if(p.load){ell(add(p.load,[0,.02,.02]),[.085,.085,.085],IRON,8);limb(add(p.load,[-.09,-.06,-.01]),add(p.load,[.09,-.06,-.01]),.06,.06,rgb('#e2d6b6'),6)}
  if(p.vial)limb(p.vial[0],p.vial[1],.034,.01,rgb('#cdbb92',.3),6)
  if(p.drum){const c=[.12,.9,.34],tilt=pitch(.2,c),turn=rollZ(.14,c);
    withXf((q,w)=>turn(tilt(q,w),w),()=>{
      const ring=(y,r)=>({c:add(c,[0,y,0]),u:[r,0,0],v:[0,0,r]});loft([ring(-.13,.165),ring(.13,.165)],rgb(N.col),14);
      for(const y of[-.15,.15])loft([ring(y-.025,.165),ring(y-.025,.178),ring(y+.025,.178),ring(y+.025,.165)],rgb(g.k.lapel),14);
      loft([ring(.168,.168),ring(.17,.004)],rgb('#f8f1df'),14);loft([ring(-.17,.004),ring(-.168,.168)],rgb('#d8cdb4'),14);
      for(let k=0;k<8;k++){const a=TAU*k/8,b=a+TAU/16,p1=add(c,[Math.sin(a)*.174,.13,Math.cos(a)*.174]),p2=add(c,[Math.sin(b)*.174,-.13,Math.cos(b)*.174]),p3=add(c,[Math.sin(a+TAU/8)*.174,.13,Math.cos(a+TAU/8)*.174]);rod(p1,p2,.009,WHITE);rod(p2,p3,.009,WHITE);if(FINE)ell(mix(p1,p2,.45),[.018,.022,.018],LEATHER,5)}
      if(FINE){const e=add(c,[0,0,.168]);ell(e,[.05,.06,.012],GOLD,8);ell(e,[.028,.036,.018],rgb(g.k.lapel),8)}});
    path([[.12,1.4,.1],[.17,1.24,.17],[.16,1.08,.26]],.022,WHITE,5);path([[.1,1.42,-.1],[-.06,1.18,-.17],[-.2,.98,-.02]],.022,WHITE,5);
    if(p.sticks)for(const [h,t]of[[p.hl,p.tip[0]],[p.hr,p.tip[1]]]){const w=norm(sub(t,h));rod(add(h,mul(w,-.07)),t,.013,rgb('#c79a5c'));ell(t,[.02,.02,.02],rgb('#c79a5c'),5)}}
  if(p.pole){if(g.halberd){rod([-.07,.06,.27],[-.07,2.3,.24],.022,WOOD);limb([-.07,2.3,.24],[-.07,2.62,.235],.045,.004,STEEL,5,.4);limb([-.07,2.25,.13],[-.07,2.27,.36],.045,.02,STEEL,5,.5)}
    else{rod([-.07,.5,.27],[-.07,3.0,.2],.024,DARKWOOD);ell([-.07,3.05,.2],[.04,.07,.04],GOLD,6);flagMesh([-.07,2.95,.2],u,yaw,N,false)}}
}
// ---- horses ----
function horse(h,p){
  const C=rgb(HORSES[h.colour][0],.12),D=rgb(HORSES[h.colour][1],.1),H=rgb('#2a2420',.2),sock=rgb(h.colour===3?'#a9a59c':h.colour===2?'#3a2f29':'#e8e0d2'),W=p.dy||0,pt=p.pitch||0;
  const bodyXf=pitch(-pt,[0,1.1,0]),B=q=>add(bodyXf(q,1),[0,W,0]);
  // legs keep their hooves planted while the body rises and falls
  for(const [i,s,front]of[[0,1,1],[1,-1,1],[2,1,0],[3,-1,0]]){const hoof=p.hooves[i],top=B([s*.15,front?1.0:1.04,front?.5:-.52]),fet=add(hoof,[0,.13,front?-.03:-.05]),[k,a]=front?joint(top,fet,.46,.46,[0,.05,1]):joint(top,fet,.5,.5,[0,.1,-1]);
    limb(top,k,front?.13:.18,front?.078:.09,C,8);limb(k,a,.074,.053,mixCol(C,D,.35),7);ell(k,[.078,.084,.084],C,7);const foot=add(hoof,[0,.045,.015]);limb(a,foot,.058,.062,sock,6);limb(foot,add(hoof,[0,.012,.035]),.062,.072,H,7)}
  const edge0=rgb(h.edge,.2);
  withXf((q,w)=>{const r=bodyXf(q,w);return w?add(r,[0,W,0]):r},()=>{
    const R=(z,y,rx,ry)=>({c:[0,y,z],u:[rx,0,0],v:[0,ry,0]});
    loft([R(-.86,1.2,.02,.03),R(-.8,1.2,.17,.19),R(-.62,1.2,.27,.29),R(-.34,1.16,.29,.31),R(0,1.14,.285,.315),R(.3,1.14,.275,.32),R(.55,1.16,.24,.31),R(.72,1.18,.16,.23),R(.8,1.2,.03,.05)],C,12);
    for(const s of[1,-1]){ell([s*.16,1.16,-.55],[.15,.27,.25],C,9);ell([s*.15,1.12,.48],[.125,.26,.19],C,9)}
    const nk=p.neck||0,poll=[0,1.98-.2*nk,.98+.2*nk],base=[0,1.3,.58],mid=mix(base,poll,.5);loft([{c:[0,1.22,.5],u:[.17,0,0],v:[0,.24,.16]},{c:add(mid,[0,.02,.02]),u:[.11,0,0],v:norm3([0,.62+nk*.3,-.6],.2)},{c:poll,u:[.082,0,0],v:norm3([0,.6,-.6],.13)}],C,9);
    const mz=add(poll,[0,-.35+.06*nk,.33+.03*nk]);limb(poll,mix(poll,mz,.45),.122,.1,C,8);limb(mix(poll,mz,.4),mz,.1,.072,C,8);ell(mz,[.072,.072,.064],mixCol(C,H,.6),7);if(h.colour<2)limb(add(mix(poll,mz,.15),[0,.07,.055]),add(mix(poll,mz,.85),[0,.045,.045]),.026,.018,WHITE,5);
    for(const s of[1,-1]){limb(add(poll,[s*.055,.08,-.02]),add(poll,[s*.07,.2,-.03+(nk>.6?-.06:.02)]),.034,.006,C,5);ell(add(mix(poll,mz,.3),[s*.085,.03,.02]),[.016,.02,.022],H,5);path([add(poll,[s*.1,.03,.0]),add(mix(poll,mz,.62),[s*.092,-.01,0]),add(mix(poll,mz,.62),[0,-.085,-.06])],.013,BLACK,4);path([add(mix(poll,mz,.8),[s*.07,-.02,0]),[s*.16,1.62,.55],[s*.1,1.66,.28]],.012,LEATHER,4)}
    if(FINE){for(const s of[1,-1]){stud(add(mix(poll,mz,.62),[s*.092,-.01,0]),.02);stud(add(mix(poll,mz,.8),[s*.07,-.02,0]),.022,STEEL);ell(add(mz,[s*.032,.0,.05]),[.014,.018,.012],H,6);ell(add(mix(poll,mz,.3),[s*.096,.036,.026]),[.005,.006,.005],WHITE,5);stud([s*.24,1.28,.45],.022);path([add(poll,[s*.09,.09,-.01]),add(poll,[0,.1,.08])],.013,BLACK,5);path([[s*.3,1.4,-.05],[s*.36,1.1,.05],[s*.36,.94,.1]],.012,LEATHER,5)}
      for(const z of[-.5,-.3,-.1,.08])for(const t of[-.3,Math.PI+.3])stud([Math.cos(t)*.335,1.17+Math.sin(t)*.365,z],.014,edge0)}
    // mane and tail stream with the pace
    for(let k=0;k<7;k++){const q=mix(add(base,[0,.3,-.18]),add(poll,[0,.08,-.08]),k/6),f=(p.stream||0);limb(q,add(q,[.05,-.13+.1*f,-.05-.13*f+.03*Math.sin((p.wave||0)+k)]),.05,.018,D,5)}limb(add(poll,[0,.09,0]),add(poll,[0,-.02,.1]),.035,.012,D,5);
    const f=p.stream||0,w=p.wave||0;path([[0,1.36,-.82],[0,1.4,-1.0],[.05*Math.sin(w),1.2+.1*f,-1.14-.18*f],[.08*Math.sin(w+.8),.86+.2*f+.07*f*Math.sin(w),-1.17-.36*f],[.1*Math.sin(w+1.6),.5+.3*f+.12*f*Math.sin(w-.7),-1.14-.52*f]],[.055,.085,.115,.1,.02],D,7);
    if(h.draft){// collar, traces, back strap and a rolled blanket
      loft([{c:[0,1.24,.47],u:[.235,0,0],v:[0,.3,.14]},{c:[0,1.22,.56],u:[.25,0,0],v:[0,.32,.15]},{c:[0,1.21,.63],u:[.215,0,0],v:[0,.29,.13]}],LEATHER,12);for(const s of[1,-1]){path([[s*.25,1.2,.5],[s*.325,1.12,.05],[s*.3,1.02,-.5],[s*.26,.95,-1.0]],.022,LEATHER,5);limb([s*.2,1.42,.5],[s*.22,1.56,.46],.03,.02,BRASS,5)}
      loft([{c:[0,1.17,.0],u:[.305,0,0],v:[0,.34,0]},{c:[0,1.17,.08],u:[.305,0,0],v:[0,.34,0]}],LEATHER,12);loft([{c:[0,1.17,-.5],u:[.3,0,0],v:[0,.33,0]},{c:[0,1.17,-.44],u:[.3,0,0],v:[0,.33,0]}],LEATHER,12);limb([-.2,1.53,.02],[.2,1.53,.02],.075,.075,rgb(h.roll||'#b8b09a'),7);return}
    // housings
    const cloth=rgb(h.cloth),edge=rgb(h.edge,.2),arc=(z,g=0)=>({c:[0,1.17,z],u:[.315+g,0,0],v:[0,.345+g,0]});loft([arc(-.62),arc(-.3,.012),arc(.05,.01),arc(.2)],cloth,14,-.42,Math.PI+.42);for(const z of[-.62,.2])loft([arc(z-.022,.012),arc(z+.022,.012)],edge,14,-.42,Math.PI+.42);for(const t of[-.42,Math.PI+.42])path([-.62,-.2,.2].map(z=>[Math.cos(t)*.33,1.17+Math.sin(t)*.36,z]),.02,edge,4);
    limb([0,1.5,-.24],[0,1.5,.16],.12,.1,LEATHER,8,.7);limb([-.24,1.56,-.42],[.24,1.56,-.42],.085,.085,rgb(h.roll||'#b8b09a'),7);loft([{c:[0,1.14,.12],u:[.3,0,0],v:[0,.335,0]},{c:[0,1.14,.17],u:[.3,0,0],v:[0,.335,0]}],LEATHER,12);path([[-.24,1.28,.45],[0,1.05,.8],[.24,1.28,.45]],.018,LEATHER,5);
  });return B}
const norm3=(v,l)=>mul(norm(v),l),mixCol=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t),a[3]];
const quad4=(ph,off,reach,lift,st,zf=.52,zh=-.55)=>off.map((o,i)=>{const s=step(ph+o,reach,lift,st);return[(i%2?-1:1)*.15,s[1],(i<2?zf:zh)+s[0]]});
const RIDE={
  idle:u=>({hooves:[[.15,0,.52],[-.15,0,.46],[.15,0,-.56],[-.15,.0,-.66]],stream:.0,wave:u*TAU,neck:.04*Math.sin(u*TAU),seat:0,lean:.02}),
  trot:u=>({hooves:quad4(u,[0,.5,.5,0],.36,.24,.5),dy:.045*Math.cos(u*TAU*2),stream:.35,wave:u*TAU,neck:.12,seat:.05*Math.max(0,Math.cos(u*TAU*2)),lean:.1}),
  // Four beats: hind, hind, fore, fore, then all four hooves gathered in the air.
  gallop:u=>({hooves:quad4(u,[.5,.38,1,.88],.74,.46,.27,.62,-.6),dy:.09*Math.sin(u*TAU-.6)+.05,pitch:.13*Math.sin(u*TAU+.9),stream:1,wave:u*TAU,neck:.72+.2*Math.sin(u*TAU+.9),seat:.07*Math.sin(u*TAU-1.2)+.05,lean:.34}),
  // Standing still to shoot, or to call an order.
  shoot:u=>({hooves:[[.15,0,.52],[-.15,0,.46],[.15,0,-.56],[-.15,.0,-.66]],stream:0,wave:0,neck:.12,seat:0,lean:.06}),
  shout:u=>({hooves:[[.15,.0,.52],[-.15,.3*Math.max(0,Math.sin(u*TAU)),.6],[.15,0,-.56],[-.15,.0,-.66]],stream:.1,wave:u*TAU,neck:.16,seat:0,lean:.1}),
  fight:u=>({hooves:[[.15,.42*Math.max(0,Math.sin(u*TAU)),.62],[-.15,.5*Math.max(0,Math.sin(u*TAU+.5)),.66],[.15,0,-.5],[-.15,0,-.62]],pitch:.34*Math.max(0,Math.sin(u*TAU+.2)),dy:.09*Math.max(0,Math.sin(u*TAU+.2)),stream:.3,wave:u*TAU*2,neck:.1,seat:.0,lean:.12}),
};
function rider(g,h,pose,u,yaw,N,v){
  const r=RIDE[pose==='charge'||pose==='flee'?'gallop':pose](u),B=horse(h,r),seat=B([0,1.63+r.seat,-.06]),lean=pose==='flee'?.75:pose==='charge'?.5:r.lean,at=(x,y,z)=>add(seat,[x,y,z]);
  const p={hip:seat,lean,kneeOut:1,fl:B([.37,.86,.1]),fr:B([-.37,.86,.1]),hl:B([.09,1.8,.36]),hr:at(-.3,.42,.2),flare:pose==='idle'?.05:pose==='trot'?.1:.24,headPitch:-lean*.55,swing:0};
  const s=Math.sin(u*TAU);let sword=null;
  if(g.role==='flag'){p.hr=at(-.25,.35,.18)}
  else if(pose==='idle'||pose==='trot'){p.hr=at(-.27,.34,.2);sword=[-.02,1,-.16]}
  else if(pose==='gallop'){p.hr=at(-.27,.42,.24);sword=[-.05,1,-.05]}
  else if(pose==='charge'){p.hr=at(-.2,.62+.04*s,.86);sword=[.02,.18,1];p.twist=.22}
  else if(pose==='flee'){p.hr=B([-.1,1.84,.3]);p.headYaw=v?1.3:0;if(!v)p.hat=false}
  else if(pose==='fight'){const k=.5-.5*Math.cos(u*TAU);p.hr=mix(at(-.34,1.02,-.05),at(-.12,.32,.7),k);sword=norm(mix([-.2,1,-.6],[.35,-.25,1],k));p.twist=lerp(-.35,.3,k);p.lean=.05+.35*k}
  else if(pose==='shoot'){const f=Math.floor(u*4+.01),y=[.5,.78,.9,.46][f];
    if(g.role==='general'||g.hussar){p.hr=at(-.16,y,f===3?.3:.74);p.pistol=f===3?[.1,.8,.5]:[.02,f===2?.35:.04,1];p.twist=.15}
    else{p.hr=at(-.12,y-.06,.22);p.hl=at(.04,y-.02,.6);p.gun=f===3?[at(.16,.1,.16),at(-.04,1.0,.42)]:[at(-.17,y-.06,.0),at(.06,y+(f===2?.14:.02),1.02)];p.twist=-.25;p.headYaw=.2}}
  else if(pose==='shout'){p.hr=at(-.3,1.18+.05*s,.3);sword=[-.05,.9,.55];p.twist=.25;p.headPitch=-.22}
  if(g.role==='general'&&pose==='idle'){p.hr=at(-.2,.72+.03*s,.72);sword=null;p.baton=1}
  person(g,p);
  if(p.pistol){const d=norm(p.pistol);limb(sub(p.hr,mul(d,.04)),add(p.hr,mul(d,.12)),.032,.028,DARKWOOD,6);limb(add(p.hr,mul(d,.1)),add(p.hr,mul(d,.42)),.022,.02,STEEL,6)}
  if(sword)sabre(p.hr,sword,(g.hussar?.95:1.02)*(pose==='fight'||pose==='charge'?1.16:1));if(p.baton)limb(p.hr,add(p.hr,[.03,.14,.42]),.026,.026,GOLD,6);
  if(g.role==='flag'){const b=add(p.hr,[0,-.5,.05]);rod(b,add(p.hr,[0,1.55,-.12]),.022,DARKWOOD);flagMesh(add(p.hr,[0,1.5,-.12]),u,yaw,N,true)}
  if(g.hussar)withXf((q,w)=>q,()=>{const q=B([.4,.98,-.32]);limb(q,add(q,[0,-.22,-.04]),.09,.11,rgb(N.col),6,.35)});
}
// ---- artillery ----
function wheel(x,y,z,r,a,wood,spokes=10){const n=20,q=k=>{const t=TAU*k/n;return[x,y+Math.cos(t)*r,z+Math.sin(t)*r]};for(let k=0;k<n;k++){limb(q(k),q(k+1),.05,.05,wood,5);const o=t=>[x,y+Math.cos(t)*(r+.045),z+Math.sin(t)*(r+.045)];limb(o(TAU*k/n),o(TAU*(k+1)/n),.026,.026,IRON,4)}for(let k=0;k<spokes;k++){const t=a+TAU*k/spokes;limb([x,y,z],[x,y+Math.cos(t)*r*.95,z+Math.sin(t)*r*.95],.034,.026,wood,5)}limb([x-.1,y,z],[x+.1,y,z],.095,.075,wood,8);limb([x-.13,y,z],[x+.13,y,z],.045,.045,IRON,6)}
function lathe(a,b,prof,col,sides=12){const w=norm(sub(b,a)),[u,v]=frame(w);loft(prof.map(([k,r])=>({c:mix(a,b,k),u:mul(u,r),v:mul(v,r)})),col,sides)}
// The barrel of each gun. A cannon is long, low and slim, of bright bronze. A howitzer is a short fat pot of dark iron with brass rings, its wide mouth raised to the sky.
const POT=rgb('#3b4045',.5),RING=rgb('#d9a441',.9);
function barrel(how,A,Z,n=14){const d=norm(sub(Z,A));
  if(how){lathe(A,Z,[[-.16,.02],[-.12,.07],[-.06,.06],[0,.16],[.05,.27],[.2,.285],[.55,.3],[.9,.315],[.94,.37],[1,.375],[1.001,.27]],POT,n);const L=len(sub(Z,A));for(const[t,r]of[[.16,.3],[.52,.312],[.93,.385]])lathe(add(A,mul(d,L*(t-.045))),add(A,mul(d,L*(t+.045))),[[0,r-.02],[.2,r],[.8,r],[1,r-.02]],RING,n)}
  else lathe(A,Z,[[-.07,.02],[-.05,.06],[-.02,.05],[0,.13],[.02,.195],[.06,.19],[.25,.165],[.27,.185],[.3,.158],[.55,.135],[.57,.152],[.6,.128],[.93,.105],[.965,.155],[1,.15],[1.001,.085]],BRONZE,n);
  lathe(add(Z,mul(d,.004)),add(Z,mul(d,.008)),[[0,how?.27:.085],[1,.002]],rgb('#15110e'),n)}
function cannon(kind,u,paint){const w=rgb(paint,.1),how=kind==='how',el=how?.78:.035,R=how?.56:.72,ax=[0,R,.12];
  wheel(.62,R,.12,R-.05,u*TAU/10,w);wheel(-.62,R,.12,R-.05,u*TAU/10,w);limb([-.6,R,.12],[.6,R,.12],.07,.07,w,6);
  if(how){// a low, heavy bed with tall cheeks, and a chest of shells on the trail
    for(const s of[1,-1]){box([s*.33,R+.2,.06],[.06,.24,.42],w);path([[s*.3,R+.05,-.3],[s*.24,.34,-.95],[s*.16,.1,-1.5]],[.12,.1,.08],w,6,.7);box([s*.33,R+.44,.06],[.07,.025,.2],IRON)}
    for(const [z,y]of[[-.6,.45],[-1.4,.13]])limb([-.22,y,z],[.22,y,z],.06,.06,w,6);rod([-.28,.16,-1.4],[.28,.16,-1.4],.03,IRON);
    box([0,.52,-.86],[.24,.1,.2],rgb('#5b4630'));for(const q of[[-.11,.68,-.93],[.11,.68,-.93],[-.11,.68,-.77],[.11,.68,-.77]])ell(q,[.1,.1,.1],POT,7)}
  else{for(const s of[1,-1])path([[s*.17,R+.15,.55],[s*.17,R+.08,-.1],[s*.15,.42,-1.1],[s*.12,.1,-2.05]],[.1,.115,.095,.075],w,6,.6);for(const [z,y]of[[-.5,.62],[-1.1,.4],[-2.0,.12]])limb([-.15,y,z],[.15,y,z],.06,.06,w,6);rod([-.25,.16,-1.9],[.25,.16,-1.9],.03,IRON);box([.36,R+.1,-.12],[.1,.09,.17],w);box([-.36,R+.1,-.12],[.1,.09,.17],w)}
  const piv=[0,R+(how?.42:.25),how?.06:.16],dir=[0,Math.sin(el),Math.cos(el)];barrel(how,add(piv,mul(dir,how?-.42:-.86)),add(piv,mul(dir,how?.62:1.62)));
  limb(add(piv,[how?-.36:-.26,0,0]),add(piv,[how?.36:.26,0,0]),how?.07:.05,how?.07:.05,how?RING:BRONZE,6)}
// The two-wheeled limber that carries the trail of a gun, its chest of ready rounds on top.
function limber(u,paint){const w=rgb(paint,.1),R=.52;wheel(.6,R,0,R-.05,u*TAU/10,w);wheel(-.6,R,0,R-.05,u*TAU/10,w);limb([-.6,R,0],[.6,R,0],.06,.06,w,6);
  limb([0,R,.05],[0,.62,1.9],.06,.045,w,6);limb([-.42,.62,1.0],[.42,.62,1.0],.04,.04,w,6);limb([0,R+.05,-.1],[0,.5,-.62],.07,.05,w,6);box([0,R+.3,0],[.42,.2,.3],w);box([0,R+.53,0],[.45,.035,.33],rgb('#4c3a26'));for(const s of[1,-1])box([s*.25,R+.3,0],[.03,.215,.315],IRON)}
// Ammunition wagon: four wheels and a long ridged chest, covered against sparks.
function caisson(u,paint){const w=rgb(paint,.1),R=.6,r2=.48;for(const s of[1,-1]){wheel(s*.66,R,-.75,R-.05,u*TAU/10,w);wheel(s*.6,r2,.85,r2-.05,u*TAU/8,w,8)}limb([-.66,R,-.75],[.66,R,-.75],.06,.06,w,6);limb([-.6,r2,.85],[.6,r2,.85],.06,.06,w,6);
  for(const s of[1,-1])limb([s*.3,.66,-1.25],[s*.3,.66,1.2],.06,.06,w,6);limb([0,.6,1.1],[0,.66,2.7],.055,.045,w,6);box([0,.92,-.05],[.44,.22,1.12],w);
  const lid=rgb('#8d8672'),lid2=rgb('#a39b84');face([-.5,1.14,-1.22],[-.5,1.14,1.12],[0,1.44,1.12],[0,1.44,-1.22],lid2);face([.5,1.14,1.12],[.5,1.14,-1.22],[0,1.44,-1.22],[0,1.44,1.12],lid);for(const z of[-1.22,1.12]){const n=[0,0,Math.sign(z)];for(const p of[[-.5,1.14,z],[.5,1.14,z],[0,1.44,z]])put(p,n,lid)}
  for(const z of[-.8,0,.75])for(const s of[1,-1])limb([s*.5,1.15,z],[0,1.455,z],.02,.02,LEATHER,5)}
// The end of a carriage: one wheel gone, the axle down on that side, the barrel thrown from its bed.
function wreck(kind,k,paint){const w=rgb(paint,.1),dark=rgb('#33261a'),how=kind==='how',R=how?.56:.72,e=1-Math.pow(1-Math.min(1,k*1.15),2);
  withXf((q,n)=>{const r=rollZ(-.5*e,[.62,0,.12])(q,n);return n?add(r,[0,.03*Math.sin(k*9)*(1-k),0]):r},()=>{wheel(.62,R,.12,R-.05,.4,w);limb([-.6,R,.12],[.6,R,.12],.07,.07,w,6);for(const s of[1,-1]){const cut=s<0?.55:1;path([[s*.17,R+.17,.5],[s*.17,R+.1,-.1],mix([s*.17,R+.1,-.1],[s*.15,.42,-1.0],cut)],[.1,.115,.09],s<0?dark:w,6,.6);if(s>0)path([[s*.15,.42,-1.0],[s*.12,.1,-1.85]],[.095,.075],w,6,.6)}limb([-.15,.62,-.5],[.15,.62,-.5],.06,.06,dark,6)});
  const L=how?1.04:2.4,mid=mix([0,R+.27,.4],[-.5,.2,.75],e),yaw=.9*e,tip=lerp(.05,-.06,e),d=norm([-Math.sin(yaw),tip,Math.cos(yaw)]),A=add(mid,mul(d,-L*.42)),Z=add(mid,mul(d,L*.58));
  barrel(how,A,Z,12);
  let q=5;const rnd=()=>(q=q*16807%2147483647)/2147483647;for(let i=0;i<9;i++){const a=rnd()*TAU,l=(.5+rnd()*1.3)*e,c=[Math.cos(a)*l,.05,Math.sin(a)*l+.1],b=rnd()*TAU,h=.1+rnd()*.28;limb(c,add(c,[Math.cos(b)*h,.02+rnd()*.12,Math.sin(b)*h]),.035,.014,i%3?w:dark,5)}}
// A wheel on its own: it rolls upright, totters and falls flat.
function looseWheel(k,paint,pose){const w=rgb(paint,.1),R=.7;if(pose==='spin'){wheel(0,R,0,R-.05,k*TAU/10,w);return}const e=Math.min(1,k*1.1);withXf(rollZ(1.5*e,[0,0,0]),()=>wheel(0,R,0,R-.05,.3,w))}
// ---- falling and the fallen: a man folds, turns and lies still; a horse goes down on its side ----
// v: 0 on his back, 1 on his face; +2 a ball took a leg, +4 a leg and an arm. The leg is the one on the side he shows, so it can be seen.
function fallen(g,k,v,N){const torn=v>>1,side=v%2?-1:1,lost=torn?{leg:side,arm:torn>1?-side:0}:null;v%=2;const back=v===0,a=(back?-1:1)*Math.min(1,k*1.12)*1.5,e=Math.min(1,k*1.4),bend=Math.sin(Math.min(1,k)*Math.PI)*.4;
  withXf((q,w)=>{const r=pitch(-a*-1,[0,.06,0])(q,w);return w?add(r,[0,.12*e,(back?.75:-.75)*e*.9]):r},()=>person(g,{hip:[0,.9-bend*.25,0],lean:back?-.12*e:.1*e,fl:[.14+.16*e,bend*.3,.05+(back?.12:-.05)*e],fr:[-.12-.05*e,bend*.55+.0,-.05+(back?.3*e:.05)],hl:mix([.2,.95,.2],[.62,1.55,back?-.05:.16],e),hr:mix([-.2,.95,.2],[-.6,1.2,back?.02:.12],e),headYaw:.6*e,hat:k<.45,twist:.2*e,lost}));
  if(k<.5){if(!g.noGun)musket([-.4-.4*k,.8-.9*k,.2],[-.3-.5*k,1.7-2.4*k,.6+.5*k],!g.mil)}else{if(!g.noGun)musket([-.62,.05,back?-.5:.5],[-.5,.05,back?.8:-.8],!g.mil);withXf((q,w)=>w?add(q,[.5,.02,back?-1.0:1.0]):q,()=>{head({...g,k:g.k},rgb('#000'),'__hat');if(g.rng)sprig()})}
  void N}
// From the wall: 0 dives over the parapet, 1 goes over backwards, 2 clings to the edge by his hands, kicks, and drops.
function plunge(g,f,v){
  const W=(i,s)=>Math.sin(f*1.35+i*1.9)*s;
  if(v===2){const drop=f>7,k=f*1.5,y=drop?0:.0;withXf(pitch(drop?-.12*(f-7):.05*Math.sin(k),[0,1,0]),()=>person(g,{hip:[.03*Math.sin(k),.98+y,0],lean:.02,side:.12*Math.sin(k),fl:[.13,.1+.16*Math.max(0,Math.sin(k)),.1+.34*Math.sin(k)],fr:[-.13,.1+.16*Math.max(0,-Math.sin(k)),.1-.34*Math.sin(k)],hl:drop?[.5+W(1,.1),1.75+W(2,.25),.1]:[.2,2.08,.12],hr:drop?[-.5+W(3,.1),1.75+W(4,.25),.1]:[-.2,2.08,.12],headYaw:f%4<2?.3:-.3,headPitch:drop?-.2:-.35,hat:false}));return}
  const turn=v?[0,-.35,-.8,-1.2,-1.5,-1.75,-1.95,-2.1,-2.25,-2.4,-2.5,-2.6]:[-.2,.15,.6,1.05,1.45,1.8,2.1,2.35,2.55,2.7,2.82,2.92],reel=f<3,flail=reel?.5:1;
  withXf(pitch(turn[f],[0,.95,0]),()=>person(g,{hip:[0,.95-(reel?.04:0),0],lean:v?-.16:reel?.25:.12,side:W(0,.12)*flail,twist:W(5,.3)*flail,
    fl:[.17,.06+Math.max(0,W(1,.34))*flail,.05+W(2,.38)*flail],fr:[-.17,.06+Math.max(0,-W(1,.34))*flail,-.05-W(2,.38)*flail],
    hl:[.42+W(3,.14)*flail,1.5+W(4,.38)*flail,.18+W(6,.22)],hr:[-.42-W(3,.14)*flail,1.5-W(4,.38)*flail,.18-W(6,.22)],headYaw:W(7,.4),headPitch:v?-.25:.2,hat:reel&&f<2}))}
// Shot at the parapet: he hangs over it on his belly, arms down the outside.
function slumped(g,v){const s=v?-1:1;person(g,{hip:[0,1.0,-.12],lean:1.72,twist:.16*s,fl:[.12,.62,-.62],fr:[-.13,.7,-.58],hl:[.2,.42,.62],hr:[-.17,.36,.56],headYaw:.3*s,headPitch:.45,hat:false})}
function fallenHorse(g,h,k,v,N){const e=Math.min(1,k*1.25),s=v?1:-1;
  withXf((q,w)=>{const r=rollZ(s*e*1.42,[0,.32,0])(q,w);return w?add(r,[-s*.5*e,.02*e-.0,0]):r},()=>horse(h,{hooves:[[.15,.1+.35*e,.72],[-.15,.0+.1*e,.86],[.15,.05*e,-.62],[-.15,.28*e,-.85]],pitch:-.22*Math.sin(Math.min(1,k)*Math.PI),dy:-.16*Math.sin(Math.min(1,k)*Math.PI),neck:.5+.5*e,stream:.3,wave:1}));
  withXf((q,w)=>{const r=pitch(1.45*e,[0,.1,0])(q,w);return w?add(r,[s*(.2+.75*e),lerp(.75,.14,e),.15+.2*e]):r},()=>person(g,{hip:[0,.9,0],fl:[.25,.1*(1-e),.15],fr:[-.25,.0,.0],hl:[.55,1.5,.1],hr:[-.5,1.45,.15],hat:k<.4,twist:.2}));void N}
// ---- buildings and field scenery ----
function building(kind,v,hit){let q=v*97+kind.length*13+7;const rnd=()=>{q=(q*16807+11)%2147483647;return(q%10007)/10007},tint=(h,k=.1,a=0)=>{const c=rgb(h),m=(hit?.72:1)*(1-k/2+rnd()*k);return[c[0]*m,c[1]*m,c[2]*m,a]};
  const beam=(a,b,w,c)=>{const d=norm(sub(b,a)),[u,t]=frame(d),e=(p,i,j)=>add(p,add(mul(u,i*w),mul(t,j*w)));face(e(a,-1,-1),e(b,-1,-1),e(b,1,-1),e(a,1,-1),c);face(e(a,1,1),e(b,1,1),e(b,-1,1),e(a,-1,1),c);face(e(a,1,-1),e(b,1,-1),e(b,1,1),e(a,1,1),c);face(e(a,-1,1),e(b,-1,1),e(b,-1,-1),e(a,-1,-1),c)};
  // a gabled block: ridge along x; walls stand on y0
  const block=(cx,cz,w,d,y0,h,rise,wall,roof,o={})=>{const X=w/2,Z=d/2,P3=(x,y,z)=>[cx+x,y0+y,cz+z],wc=()=>tint(wall,.08),n=6;
    for(const sz of[1,-1])for(let i=0;i<n;i++)for(let j=0;j<3;j++){const gap=hit&&j===2&&rnd()<.4;if(gap)continue;face(P3(-X+w*i/n,h*j/3,sz*Z),P3(-X+w*(i+1)/n,h*j/3,sz*Z),P3(-X+w*(i+1)/n,h*(j+1)/3,sz*Z),P3(-X+w*i/n,h*(j+1)/3,sz*Z),wc())}
    for(const sx of[1,-1]){face(P3(sx*X,0,-Z),P3(sx*X,0,Z),P3(sx*X,h,Z),P3(sx*X,h,-Z),wc());const g=wc();if(!hit||sx<0)for(const p of[P3(sx*X,h,-Z),P3(sx*X,h,Z),P3(sx*X,h+rise,0)])put(p,[sx,0,0],g)}
    box([cx,y0+.09,cz],[X+.05,.12,Z+.05],tint('#8a8071'));
    const rows=o.rows||8,cols=Math.round(w*3.4),ov=.2,thatch=o.thatch;
    for(const sz of[1,-1])for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){if(hit&&(rnd()<.32||Math.abs(j/cols-.55)<.2&&i>2))continue;const t0=i/rows*1.12-.12,t1=(i+1)/rows*1.12-.12,x0=-X-ov+(w+2*ov)*j/cols,x1=-X-ov+(w+2*ov)*(j+1)/cols,at=(x,t,l)=>P3(x,h+rise*t+l,sz*Z*(1-t)),lift=thatch?.09:.05,c=tint(roof,thatch?.16:.26);
        face(at(x0,t0,lift+.02),at(x1,t0,lift+.02),at(x1,t1,.02),at(x0,t1,.02),c);face(at(x0,t0,0),at(x1,t0,0),at(x1,t0,lift+.02),at(x0,t0,lift+.02),[c[0]*.6,c[1]*.6,c[2]*.6,0])}
    if(!hit)limb(P3(-X-ov,h+rise+.03,0),P3(X+ov,h+rise+.03,0),.085,.085,tint(thatch?'#8d7340':roof,.05),6);else for(let i=0;i<=5;i++)for(const sz of[1,-1])beam(P3(-X+w*i/5,h,sz*Z),P3(-X+w*i/5,h+rise*(rnd()<.3?.55:1),0),.045,tint('#2b2019'));
    if(o.frame){const t=()=>tint('#4c3524',.1),z=Z+.02,xs=[-X,-X*.5,0,X*.5,X];for(const sz of[1,-1]){for(const x of xs)beam(P3(x,0,sz*z),P3(x,h,sz*z),.06,t());for(const y of[.12,h*.52,h-.04])beam(P3(-X,y,sz*z),P3(X,y,sz*z),.055,t());beam(P3(-X,.1,sz*z),P3(-X*.5,h*.52,sz*z),.045,t());beam(P3(X,.1,sz*z),P3(X*.5,h*.52,sz*z),.045,t())}
      for(const sx of[1,-1]){const x=sx*(X+.02);for(const zz of[-Z,0,Z])beam(P3(x,0,zz),P3(x,zz?h:h+rise,zz),.06,t());for(const y of[h*.52,h])beam(P3(x,y,-Z),P3(x,y,Z),.055,t());beam(P3(x,h,-Z*.55),P3(x,h+rise*.62,0),.04,t());beam(P3(x,h,Z*.55),P3(x,h+rise*.62,0),.04,t())}}
    if(o.quoins)for(const sx of[1,-1])for(const sz of[1,-1])for(let k=0;k<7;k++){const l=k%2?.13:.2;box(P3(sx*(X-l*.4),h*(k+.5)/7,sz*(Z-l*.4)),[l*.5+.03,h/16,l*.5+.03],tint('#a59a85',.12))}};
  const win=(x,y,z,nx,nz,w=.2,h=.26,sh)=>{const a=[Math.abs(nz),0,Math.abs(nx)],m=(i,j,k)=>[x+a[0]*i+nx*k,y+j,z+a[2]*i+nz*k],H3=(i,k)=>[a[0]*i+Math.abs(nx)*k,0,a[2]*i+Math.abs(nz)*k],bx=(c,i,j,k,col)=>{const h3=H3(i,k);h3[1]=j;box(c,h3,col)};
    bx(m(0,0,.0),w+.045,h+.045,.03,tint('#e6ddc6',.04));bx(m(0,0,.03),w,h,.012,hit?rgb('#120d0a'):[.2,.26,.32,.9]);if(!hit){bx(m(0,0,.045),.014,h,.008,rgb('#e6ddc6'));bx(m(0,h*.15,.045),w,.014,.008,rgb('#e6ddc6'))}if(sh)for(const i of[1,-1])if(!hit||rnd()<.5)bx(m(i*(w+.14),0,.03),.095,h+.03,.02,tint(sh,.1));bx(m(0,-h-.06,.04),w+.08,.03,.05,tint('#9c917d'))};
  const door=(x,z,nx,nz,w=.24,h=.58,col='#5a3c24')=>{const e=[Math.abs(nz)*w+Math.abs(nx)*.04,h,Math.abs(nx)*w+Math.abs(nz)*.04];box([x,h,z],[e[0]+Math.abs(nz)*.05,h+.05,e[2]+Math.abs(nx)*.05],tint('#8a7c66'));box([x+nx*.03,h-.02,z+nz*.03],e,tint(col));box([x+nx*.12,.05,z+nz*.12],[e[0]+.05,.06,e[2]+.05],tint('#8d8473'))};
  const chimney=(x,z,y0,y1,w=.17)=>{const top=hit?lerp(y0,y1,.55):y1;box([x,(y0+top)/2,z],[w,(top-y0)/2,w],tint('#8b5a44',.1));if(!hit){box([x,top,z],[w+.05,.05,w+.05],tint('#a39782'));box([x,top+.06,z],[w*.6,.05,w*.6],tint('#3a2c24'))}};
  if(CAMP3[kind]){CAMP3[kind](v,rnd,tint);return}
  const shut=['#4c6b52','#3f5a74','#7d3b2c','#6a5a3c'][v%4];
  if(kind==='cottage'){block(0,0,4.2,2.7,0,1.55,1.5,'#e7dcc0',v%2?'#a9502f':'#b98f4a',{frame:1,thatch:!(v%2),rows:v%2?9:6});for(const x of[-1.35,1.35])win(x,.98,1.37,0,1,.2,.24,shut);door(.0,1.37,0,1);win(-.62,.98,-1.37,0,-1,.2,.24,shut);for(const s of[1,-1]){win(s*2.12,.98,.55,s,0,.18,.24);win(s*2.12,2.0,0,s,0,.15,.18)}chimney(1.2,-.35,1.9,3.55);
    if(!hit){box([-2.55,.22,.6],[.16,.22,.6],tint('#6f5133'));for(let k=0;k<4;k++)limb([-2.55,.5,.15+k*.28],[-2.3,.5,.15+k*.28],.09,.09,tint('#8a6a43'),6)}}
  else if(kind==='town'){block(0,0,3.5,2.7,0,2.75,1.55,['#e3d3ae','#d9b98c','#cfc7b4','#d8a88a'][v%4],v%2?'#5a6670':'#8f4630',{quoins:1,rows:9});box([0,1.42,0],[1.82,.05,1.42],tint('#b3a78f'));box([0,2.74,0],[1.86,.07,1.46],tint('#b3a78f'));
    for(const sz of[1,-1]){for(const x of[-1.15,0,1.15]){win(x,2.1,sz*1.37,0,sz,.18,.29,shut);if(x||sz<0)win(x,.85,sz*1.37,0,sz,.18,.29,shut)}}door(0,1.37,0,1,.25,.6,'#3f5a4a');for(const s of[1,-1])for(const y of[.9,2.1])for(const z of[-.6,.6])win(s*1.77,y,z,s,0,.17,.27,shut);
    if(!hit)for(const sz of[1,-1])for(const x of[-.85,.85]){block(x,sz*.86,.62,.62,2.95,.42,.26,'#d8ccb0',v%2?'#5a6670':'#8f4630',{rows:2});win(x,3.2,sz*1.19,0,sz,.12,.15)}chimney(-1.3,0,3.4,4.85);chimney(1.3,0,3.4,4.85)}
  else if(kind==='barn'){block(0,0,5,3.1,0,1.5,1.75,'#7b5836','#a88a4e',{thatch:1,rows:6,frame:1});box([0,.75,1.57],[.62,.75,.03],tint('#4a3220'));for(const s of[1,-1])beam([s*.55,.08,1.62],[-s*.55,1.42,1.62],.04,tint('#8b6a44'));for(const s of[1,-1])win(s*2.52,2.05,0,s,0,.22,.24);if(!hit){loft([{c:[3.3,0,.9],u:[.8,0,0],v:[0,0,.8]},{c:[3.3,.75,.9],u:[.85,0,0],v:[0,0,.85]},{c:[3.3,1.5,.9],u:[.4,0,0],v:[0,0,.4]},{c:[3.3,1.85,.9],u:[.03,0,0],v:[0,0,.03]}],tint('#c9a653'),12)}}
  else if(kind==='church'){block(.75,0,4.3,2.5,0,2.2,1.9,'#d8d0ba','#6b4a3c',{quoins:1,rows:10});for(const sz of[1,-1])for(const x of[-.55,.55,1.65,2.45])win(x,1.35,sz*1.27,0,sz,.15,.46);const T=hit?3.3:4.2;box([-2,T/2,0],[.8,T/2,.8],tint('#cfc6ae'));for(let k=0;k<9;k++)for(const sx of[1,-1])for(const sz of[1,-1])if(k*.46<T-.2)box([-2+sx*.76,.25+k*.46,sz*.76],[k%2?.12:.17,.17,k%2?.17:.12],tint('#a89d86',.12));box([-2,T*.62,0],[.86,.05,.86],tint('#a89d86'));
    door(-2.82,0,-1,0,.3,.65);door(-2,.82,0,1,.3,.65);if(!hit){for(const [x,z]of[[1,0],[-1,0],[0,1],[0,-1]])win(-2+x*.82,3.55,z*.82,x,z,.2,.32);for(let k=0;k<8;k++){const a=Math.PI/4*k+Math.PI/8,b=a+Math.PI/4,c=tint('#4f6470',.12,.25);for(const [y0,r0,y1,r1]of[[4.2,1.02,4.7,.62],[4.7,.62,6.4,.03]])face([-2+Math.cos(a)*r0,y0,Math.sin(a)*r0],[-2+Math.cos(b)*r0,y0,Math.sin(b)*r0],[-2+Math.cos(b)*r1,y1,Math.sin(b)*r1],[-2+Math.cos(a)*r1,y1,Math.sin(a)*r1],c)}ell([-2,6.45,0],[.09,.09,.09],GOLD,6);rod([-2,6.45,0],[-2,7,0],.025,GOLD);rod([-2.17,6.8,0],[-1.83,6.8,0],.025,GOLD)}}
  else if(kind==='barracks'){block(0,0,7.6,2.8,0,2.5,1.35,'#ddd0b2','#55606c',{quoins:1,rows:8});box([0,1.32,0],[3.86,.05,1.46],tint('#b3a78f'));for(const x of[-3.1,-2.1,-1.1,1.1,2.1,3.1])for(const y of[.8,1.9])win(x,y,1.42,0,1,.18,.27,shut);win(0,1.95,1.42,0,1,.2,.3,shut);door(0,1.42,0,1,.34,.62,'#3f3226');for(const s of[1,-1])for(const y of[.8,1.9])win(s*3.82,y,0,s,0,.18,.27,shut);chimney(-2.5,-.2,3,4.3);chimney(2.5,-.2,3,4.3)}
  else if(kind==='works'){block(0,0,5.4,3.1,0,2.1,1.5,'#9a6a54','#4d4a45',{quoins:1,rows:8});box([0,.85,1.58],[.85,.85,.03],tint('#2b1a12'));box([0,.4,1.62],[.6,.38,.02],[1,.52,.16,.9]);for(const x of[-1.9,1.9])win(x,1.15,1.58,0,1,.26,.34);win(2.74,1.15,0,1,0,.26,.34);chimney(-1.7,-.5,2.6,5.6,.42);chimney(1.5,-.6,2.6,4.7,.34)}
  else if(kind==='shed'){block(0,0,5.2,2.8,1.35,.5,1.25,'#8a6a48','#7a5a38',{rows:6});for(const x of[-2.4,-.8,.8,2.4])for(const z of[-1.2,1.2])limb([x,0,z],[x,1.5,z],.11,.1,tint('#6d5137'),6)}
  else if(kind==='hall'){block(0,0,5.6,3.2,0,3,1.9,'#efe4c6','#5b6772',{quoins:1,rows:10});box([0,1.5,0],[2.88,.06,1.68],tint('#b3a78f'));box([0,3,0],[2.94,.09,1.74],tint('#c9bd9f'));for(const x of[-2.2,-1.3,1.3,2.2])for(const y of[.9,2.25])win(x,y,1.62,0,1,.2,.34);win(0,2.3,1.62,0,1,.26,.4);door(0,1.62,0,1,.36,.72,'#5a2f24');for(const s of[1,-1])for(const y of[.9,2.25])for(const z of[-.7,.7])win(s*2.82,y,z,s,0,.2,.32);box([0,4.9,0],[.55,.75,.55],tint('#e6dabb'));loft([[5.6,.78],[6.1,.62],[6.5,.3],[7.1,.03]].map(([y,k])=>({c:[0,y,0],u:[k,0,0],v:[0,0,k],col:tint('#4f7468',.06,.3)})),'',10);ell([0,7.15,0],[.1,.1,.1],GOLD,6)}
  else if(kind==='stack'){if(hit)loft([{c:[0,0,0],u:[1.1,0,0],v:[0,0,1.1]},{c:[0,.35,0],u:[.8,0,0],v:[0,0,.8]},{c:[.1,.5,0],u:[.02,0,0],v:[0,0,.02]}],tint('#4c3c24'),12);else{loft([[0,.82],[.35,.95],[.9,.92],[1.35,.62],[1.75,.22],[1.9,.02]].map(([y,k],i)=>({c:[0,y,0],u:[k,0,0],v:[0,0,k],col:tint(i%2?'#cfac58':'#bb9645',.05)})),'',14);rod([0,1.7,0],[0,2.35,0],.03,WOOD);for(let k=0;k<26;k++){const a=k*2.4,y=.15+rnd()*1.1,R=y>.9?.85:.95;limb([Math.cos(a)*R,y+.12,Math.sin(a)*R],[Math.cos(a)*(R+.07),y-.1,Math.sin(a)*(R+.07)],.02,.012,tint('#dcbc6c',.2),4)}}}
  else if(kind==='fence'){for(let i=0;i<5;i++){const x=-2.4+i*1.2,l=(rnd()-.5)*.12;if(hit&&rnd()<.5)continue;limb([x,0,0],[x+l,.95,0],.065,.055,tint('#8a6d48',.2),6);if(i<4)for(const y of[.38,.75])limb([x-.08,y+(rnd()-.5)*.08,.05],[x+1.28,y+(rnd()-.5)*.08,.05],.042,.036,tint('#9b7c53',.2),5)}}
  else if(kind==='cart'){wheel(.6,.5,0,.46,.2,tint('#6d4b2c'),8);wheel(-.6,.5,0,.46,.5,tint('#6d4b2c'),8);limb([-.6,.5,0],[.6,.5,0],.05,.05,DARKWOOD,5);const y=.72;box([0,y,0],[.5,.05,1.05],tint('#7d5a36'));for(const s of[1,-1]){box([s*.5,y+.2,0],[.03,.18,1.05],tint('#8b6640'));limb([s*.3,y,1],[s*.26,.3,2.3],.04,.035,tint('#6d4b2c'),5)}for(let k=0;k<(hit?1:5);k++)ell([(k%2-.5)*.45,y+.28+(k>3?.28:0),-.7+k*.36],[.27,.24,.3],tint('#cdb88c',.14),7)}}
// ---- the campaign map: every building as a small model scene ----
function scene(kind,N){
  let q=kind.length*37+11;const rnd=()=>{q=(q*16807+11)%2147483647;return(q%10007)/10007},tint=(h,k=.12,a=0)=>{const c=rgb(h),m=1-k/2+rnd()*k;return[c[0]*m,c[1]*m,c[2]*m,a]};
  const at=(x,z,k,yaw,fn)=>{const r=yawY(yaw||0);withXf((p,w)=>w?add(mul(r(p,1),k),[x,0,z]):r(p,0),fn)},put3=(name,v,x,z,k,yaw=0)=>at(x,z,k,yaw,()=>building(name,v,false));
  const cone=(x,z,y0,r,h,col)=>loft([[0,1],[.45,.6],[1,.02]].map(([t,k])=>({c:[x,y0+h*t,z],u:[r*k,0,0],v:[0,0,r*k]})),col,10);
  const tower=(x,z,r,h,roof)=>{loft([[0,1.12],[.12,1],[.8,.96],[.82,1.12],[1,1.12]].map(([t,k])=>({c:[x,h*t,z],u:[r*k,0,0],v:[0,0,r*k],col:tint('#b9ae97',.05)})),'',11);for(let k=0;k<3;k++)box([x+(k-1)*r*.45,h*.55,z+r*.94],[r*.07,h*.09,r*.08],rgb('#2a2620'));cone(x,z,h,r*1.24,r*1.9,roof)};
  const wall=(x0,z0,x1,z1,h,t=.22)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(2,Math.round(L/.5)),alongX=Math.abs(x1-x0)>Math.abs(z1-z0);for(let i=0;i<n;i++){const x=x0+(x1-x0)*(i+.5)/n,z=z0+(z1-z0)*(i+.5)/n,s=L/n/2;box([x,h/2,z],alongX?[s,h/2,t]:[t,h/2,s],tint('#b7ab93',.1));if(i%2===0)box([x,h+.13,z],alongX?[s*.8,.14,t]:[t,.14,s*.8],tint('#c4b9a2',.1))}};
  const banner=(x,z,y0,y1,s=1)=>{limb([x,y0,z],[x,y1,z],.055*s,.045*s,DARKWOOD,6);ell([x,y1+.06,z],[.1*s,.1*s,.1*s],GOLD,6);const a=rgb(N.col),c2=rgb(N.col2||N.col),w=1.75*s,h=1.05*s;for(let i=0;i<6;i++){const f=t=>Math.sin(t*5.2)*.13*s*t,p=(t,y)=>[x+w*t,y1-y-t*.12*s,z+f(t)],t0=i/6,t1=(i+1)/6;face(p(t0,h),p(t1,h),p(t1,h*.3),p(t0,h*.3),a);face(p(t0,h*.3),p(t1,h*.3),p(t1,0),p(t0,0),c2)}};
  const fence=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/.7),p=i=>[x0+(x1-x0)*i/n,0,z0+(z1-z0)*i/n];for(let i=0;i<=n;i++){const a=p(i);limb(a,add(a,[0,.6,0]),.06,.05,tint('#8a6d48',.2),5);if(i<n)for(const y of[.26,.48])rod(add(a,[0,y,0]),add(p(i+1),[0,y,0]),.035,tint('#9b7c53',.2))}};
  const tree=(x,z,k=1)=>{limb([x,0,z],[x,.7*k,z],.1*k,.08*k,DARKWOOD,6);for(const [dx,y,dz,r]of[[0,1.15,0,.62],[.3,.95,.2,.42],[-.32,1,.1,.45]])ell([x+dx*k,y*k,z+dz*k],[r*k,r*k*.9,r*k],tint('#4d6a34',.2),9)};
  const crate=(x,z,s,c='#9a7446')=>{box([x,s,z],[s,s,s],tint(c));box([x,s*2,z],[s*1.04,.03,s*1.04],tint('#6d4f2e'))};
  const walled=cap=>{const roof=cap?rgb(N.col):tint('#6a4a40',.02),W=4.5,Zb=-3.1,Zf=3,H=1.35;wall(-W,Zb,W,Zb,H);wall(-W,Zb,-W,Zf,H);wall(W,Zb,W,Zf,H);tower(-W,Zb,.62,2.1,roof);tower(W,Zb,.62,2.1,roof);
    if(cap){put3('hall',0,0,-1.1,.72);put3('town',1,-3.1,-1.7,.5,.1);put3('town',2,3.1,-1.7,.5,-.1);put3('cottage',1,-3,.9,.5);put3('cottage',3,3,.9,.5);put3('church',0,-1.2,1.35,.36,.05);put3('town',3,1.45,1.4,.42)}
    else{put3('church',0,-.2,-1.2,.62);put3('town',0,-3.1,-1.6,.55,.1);put3('town',1,3.2,-1.6,.55);put3('cottage',1,-3,.8,.52);put3('town',2,2.9,.9,.5);put3('cottage',3,-.4,1.3,.5)}
    wall(-W,Zf,-.95,Zf,H);wall(.95,Zf,W,Zf,H);tower(-W,Zf,.68,2.1,roof);tower(W,Zf,.68,2.1,roof);tower(-.95,Zf,.5,2,roof);tower(.95,Zf,.5,2,roof);box([0,.85,Zf],[.6,.85,.26],tint('#a99d87',.04));box([0,.6,Zf+.25],[.4,.6,.05],tint('#4a3120'));box([0,1.86,Zf],[.62,.18,.3],tint('#b7ab93',.04));
    if(cap)banner(0,-1.1,5,7.3,1.15);else banner(W,Zb,3.2,4.6,.8)};
  switch(kind){
    case'capital':at(-.35,.1,.87,0,()=>walled(true));break;
    case'city':at(-.35,.1,.87,0,()=>walled(false));break;
    case'town':put3('church',0,-.3,-1.5,.82);put3('town',1,-3.3,-.9,.72,.15);put3('town',2,3.3,-1,.72,-.12);put3('cottage',1,-2.3,1.7,.66,.1);put3('town',3,.5,1.6,.66);put3('cottage',3,3.2,1.8,.62,-.1);tree(-4.5,1.1,.9);tree(4.7,.5,.9);break;
    case'village':put3('cottage',1,-2.3,-.9,.95,.2);put3('cottage',0,2.1,-1.1,.9,-.2);put3('cottage',3,.3,1.8,.88,.05);put3('stack',0,-3,2,.7);tree(4.3,.9,1.15);tree(-4.6,.3,1);fence(2.3,2.9,4.6,2.4);break;
    case'house':put3('town',1,-1.9,-.7,1.02,.12);put3('town',3,2.1,-.2,.95,-.1);put3('cottage',1,-.4,2.1,.75);tree(4.4,1.4,1.05);tree(-4.4,1.3,1);break;
    case'farm':box([1.9,.04,1.7],[2.9,.05,1.55],tint('#8a6b3c',.05));for(let r=0;r<8;r++)for(let i=0;i<15;i++)limb([-.8+i*.385,0,.35+r*.38],[-.8+i*.385+(rnd()-.5)*.12,.5+rnd()*.16,.35+r*.38],.14,.05,tint('#dcb548',.24),5);put3('barn',0,-1.7,-1.4,.92,.12);put3('cottage',1,2.7,-1.7,.72,-.15);put3('stack',0,-3.4,1.7,.85);fence(-1.3,3.45,4.9,3.45);fence(4.9,3.45,4.9,0);tree(4.6,-1.9,1);break;
    case'sawmill':put3('shed',0,-.9,-.9,1.12,.08);at(2.35,-.7,1.35,0,()=>{for(let k=0;k<12;k++){const a=k/12*TAU,b=a+TAU/12,p=(t,r,z)=>[z,1+Math.cos(t)*r,Math.sin(t)*r];for(const z of[0,.42])rod(p(a,.95,z),p(b,.95,z),.05,tint('#6d4b2c'));rod(p(a,.1,.21),p(a,.95,.21),.035,tint('#7d5a36'));face(p(a,.72,0),p(a,.72,.42),p(a,1.08,.42),p(a,1.08,0),tint('#8b6640'))}});
      for(const [y,n]of[[.26,5],[.7,4],[1.14,3],[1.56,2]])for(let i=0;i<n;i++){const z=1.55+(i-(n-1)/2)*.52+.2;limb([-3.6,y,z],[-.5,y,z],.25,.25,tint('#7d5a3a',.2),8);ell([-.42,y,z],[.05,.22,.22],tint('#d9b27a'),8)}for(let k=0;k<5;k++)box([2.4,.1+k*.17,2],[1.15,.06,.55],tint('#d1a86c',.2));put3('stack',0,4.2,.9,.01);tree(4.4,-1.6,1.25);tree(-4.5,-1.3,1.3);break;
    case'mine':{const hill=(x,z,r,h,c)=>loft([[0,1.05],[.2,.96],[.45,.74],[.7,.48],[.9,.22],[1,.03]].map(([t,k],i)=>({c:[x+(rnd()-.5)*.25,h*t,z],u:[r*k*(1+(rnd()-.5)*.14),0,0],v:[0,0,r*k*.72],col:tint(c,.2)})),'',9);hill(-.9,-1,3.5,4,'#8b8172');hill(2.2,-1.2,2.6,2.9,'#7c7366');hill(-3.3,-.3,1.7,1.7,'#978c7a');
      const z=1.65;box([-.7,.85,z-.35],[.78,.85,.6],rgb('#17120d'));for(const s of[1,-1])limb([-.7+s*.86,0,z+.28],[-.7+s*.76,1.75,z+.28],.14,.13,tint('#7a5836'),6);limb([-1.85,1.82,z+.28],[.45,1.82,z+.28],.16,.16,tint('#8a6540'),6);for(const s of[1,-1])rod([-.7+s*.32,.05,z],[.6+s*.32,.05,3.5],.04,rgb('#54504a',.5));for(let k=0;k<4;k++)box([-.35+k*.32,.02,z+.5+k*.42],[.55,.03,.08],tint('#6b4c30'));put3('cart',0,.95,2.9,.62,.4);
      for(let k=0;k<22;k++){const a=rnd()*TAU,d=rnd()*.95;ell([3.1+Math.cos(a)*d,.16+(1-d)*.5,1.7+Math.sin(a)*d*.8],[.24,.2,.22],tint(k%3?'#6d6962':'#c08b3e',.3,k%3?0:.5),6)}break}
    case'market':{const stall=(x,z,c,yaw)=>at(x,z,1,yaw,()=>{for(const i of[-1,1])for(const j of[-.65,.65])rod([i*1.05,0,j],[i*1.05,j<0?1.75:1.35,j],.05,tint('#7a5836'));for(let i=0;i<6;i++){const a=-1.2+i*.4,k=i%2?rgb('#f0e6cf'):rgb(c);face([a,1.32,.9],[a+.4,1.32,.9],[a+.4,1.85,-.75],[a,1.85,-.75],k);face([a,1.12,.92],[a+.4,1.12,.92],[a+.4,1.32,.9],[a,1.32,.9],k)}box([0,.38,.3],[1,.38,.38],tint('#8b6640'));for(let i=0;i<7;i++)ell([-.8+i*.27,.84,.3],[.13,.12,.16],tint(['#b8452f','#d79a3a','#6f8b3c'][i%3],.2),6)});
      put3('hall',0,0,-1.9,.62);stall(-3.1,.5,'#b8372c',.15);stall(3.1,.5,'#2f5f8f',-.15);stall(-.1,2.1,'#c08a2c',0);crate(-2,2.6,.26);crate(-2.5,2.8,.2);crate(2.1,2.7,.28,'#7d5a36');limb([2.9,0,2.6],[2.9,.7,2.6],.28,.28,tint('#7a5230'),9);limb([3.5,0,2.3],[3.5,.7,2.3],.28,.28,tint('#7a5230'),9);break}
    case'church':put3('church',0,.2,-.4,1.18,.05);fence(-4.2,2.6,-1.2,2.6);fence(1.2,2.6,4.4,2.6);for(let k=0;k<5;k++)box([1.3+k*.65,.24,1.9],[.13,.24,.05],tint('#a39a88'));tree(4.5,-.8,1.3);tree(-4.6,.4,1.05);break;
    case'barracks':put3('barracks',0,0,-1.3,1.12);banner(-3.3,1.9,0,4.4,1.2);for(let k=0;k<3;k++){const x=-.8+k*1.75;loft([[0,.72],[1.25,.02]].map(([y,r])=>({c:[x,y,1.9],u:[r,0,0],v:[0,0,r]})),tint('#e9e0c8',.06),8);box([x,.3,2.52],[.13,.3,.03],rgb('#4a3a28'))}for(const x of[3.9,4.2])limb([x,0,.9],[x+.05,1.3,.8],.05,.03,DARKWOOD,5);break;
    case'foundry':put3('works',0,-.5,-1.1,1.1);at(-2.2,2,1,.35,()=>{wheel(.55,.5,0,.5,.1,tint('#5d4026'),8);wheel(-.55,.5,0,.5,.4,tint('#5d4026'),8);limb([0,.7,-.7],[0,.98,1.35],.24,.16,rgb('#b98a3c',.8),10);limb([0,.55,-.5],[0,.1,-1.7],.14,.1,tint('#6d4b2c'),6)});for(const [x,z,n]of[[.9,2.2,4],[2.5,2.1,4]])for(let l=0;l<3;l++)for(let i=0;i<n-l;i++)for(let j=0;j<3-l;j++)ell([x+(i-(n-l-1)/2)*.3,.16+l*.24,z+(j-(2-l)/2)*.3],[.16,.16,.16],rgb('#35332f',.5),7);crate(4.1,.6,.3);crate(4.2,1.3,.24);break;
    case'fort':{const P=[];for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5+Math.PI,r=k%2?3:4.6;P.push([Math.cos(a)*r,Math.sin(a)*r*.92])}const H=1.5;for(let k=0;k<10;k++){const a=P[k],b=P[(k+1)%10],n=5;for(let i=0;i<n;i++){const m=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],p=m(i/n),r=m((i+1)/n),s=.9;face([p[0]*1.05,0,p[1]*1.05],[r[0]*1.05,0,r[1]*1.05],[r[0],H,r[1]],[p[0],H,p[1]],tint('#b0a48b',.14));face([p[0],H,p[1]],[r[0],H,r[1]],[r[0]*s,H,r[1]*s],[p[0]*s,H,p[1]*s],tint('#c9bea6',.08));face([p[0]*s,H,p[1]*s],[r[0]*s,H,r[1]*s],[r[0]*.6,.55,r[1]*.6],[p[0]*.6,.55,p[1]*.6],tint('#7f8a52',.14));face([p[0]*.6,.55,p[1]*.6],[r[0]*.6,.55,r[1]*.6],[0,.57,0],[0,.57,0],tint('#a08f68',.06))}
        if(!(k%2)){const d=norm([a[0],0,a[1]]),c=[a[0]*.74,H,a[1]*.74];limb(add(c,[0,.1,0]),add(c,add(mul(d,.95),[0,.24,0])),.13,.09,rgb('#54483a',.6),7)}}
      withXf((p,w)=>w?add(mul(p,.52),[-.35,.55,-.5]):p,()=>building('barracks',0,false));banner(1.7,.3,.5,4.6,1.15);break}
    case'trench':{const Z=[[-4.4,.9],[-2.6,-.7],[-.7,.9],[1,-.7],[2.8,.9],[4.5,-.7]];for(let i=0;i<5;i++){const a=Z[i],b=Z[i+1],n=6;for(let k=0;k<n;k++){const t=(k+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;limb([x-.2,.1,z+.75],[x+.25,.16,z+.75],.42+rnd()*.12,.4,tint(k%2?'#8a6c43':'#a1814f',.2),6);limb([x-.2,.05,z-.5],[x+.25,.08,z-.5],.3,.3,tint('#7d6a45',.2),6);if(k%2)limb([x,.2,z+1.2],[x+.1,.75,z+1.9],.07,.02,tint('#6b4d2c'),5)}face([a[0],.06,a[1]-.3],[b[0],.06,b[1]-.3],[b[0],.06,b[1]+.5],[a[0],.06,a[1]+.5],tint('#2f2415'))}banner(3.3,-1.6,0,3.4,1);break}
    case'palisade':for(let k=0;k<40;k++){const a=k/40*TAU+Math.PI/2+.12;if(k<2||k>38)continue;const x=Math.cos(a)*3.6,z=Math.sin(a)*2.9,h=1.35+rnd()*.2;limb([x,0,z],[x,h,z],.23,.2,tint('#7a5b3a',.25),6);limb([x,h,z],[x,h+.35,z],.2,.02,tint('#a1804f'),6)}put3('cottage',0,-.6,-.6,.78,.1);banner(1.9,-.6,0,3.8,1);break;
  }
}
// What is left when a house has come down: broken wall stumps, a heap of stone and tiles, and charred beams.
function rubble(kind,v){
  let q=v*131+kind.length*29+5;const rnd=()=>{q=(q*16807+11)%2147483647;return(q%10007)/10007},tint=(h,k=.3)=>{const c=rgb(h),m=.78*(1-k/2+rnd()*k);return[c[0]*m,c[1]*m,c[2]*m,0]};
  const big=kind==='church',W=({cottage:4.2,town:3.5,barn:5,church:5.4}[kind]||4)/2,Z=(big?2.6:2.8)/2,wall={cottage:'#cfc3a6',town:'#c9b795',barn:'#6b4c30',church:'#c4bca6'}[kind]||'#c4b697',tile=kind==='barn'?'#8d7340':v%2?'#5a6068':'#8f4630';
  for(const sz of[1,-1])for(let i=0;i<9;i++){const h=.12+Math.pow(rnd(),2.2)*(sz<0?1.7:.9)*(i===0||i===8?1.5:1);box([-W+W*2*(i+.5)/9,h/2,sz*Z],[W/9+.01,h/2,.13],tint(wall,.16))}
  for(const sx of[1,-1])for(let i=0;i<5;i++){const h=.12+Math.pow(rnd(),2)*1.3;box([sx*W,h/2,-Z+Z*2*(i+.5)/5],[.13,h/2,Z/5+.01],tint(wall,.16))}
  if(big)box([-W+.5,1.1,0],[.62,1.1,.62],tint('#b9b09a',.1));
  loft([[0,1.05],[.28,.86],[.52,.5],[.66,.05]].map(([y,k])=>({c:[.1,y,0],u:[W*k,0,0],v:[0,0,Z*k*1.05],col:tint('#7d7362',.12)})),'',13);
  for(let i=0;i<74;i++){const a=rnd()*TAU,d=Math.sqrt(rnd())*1.12,x=Math.cos(a)*W*d*1.12,z=Math.sin(a)*Z*d*1.2,y=Math.max(.04,.62*(1-d)),s=.07+rnd()*.15;box([x,y,z],[s*(1+rnd()),s*.55,s*(.6+rnd()*.6)],tint(i%3===0?tile:i%3===1?wall:'#8a7f6c',.4))}
  for(let i=0;i<11;i++){const a=rnd()*TAU,l=.7+rnd()*1.1,x=(rnd()-.5)*W*1.5,z=(rnd()-.5)*Z*1.5,up=.35+rnd()*.75;limb([x,.12,z],[x+Math.cos(a)*l,up,z+Math.sin(a)*l*.7],.055,.045,tint(i%3?'#2a1f18':'#4a3423',.3),5)}}
const HOUSE_YAW=[.5,-.5,.32,-.32];
// ---- outfits ----
// The second regiment's facings, the artillery coat and the green or grey of the light infantry, crown by crown.
const GUNCOAT={Prussia:'#27406e',Britain:'#274079',France:'#2c4a86',Austria:'#8f6a45',Russia:'#b23a30',Sweden:'#33507c',Spain:'#2f4f86',Poland:'#3f6b48'},
  FOOT3=new Set(['inf','gren','mil','ranger']),PACKED=new Set(['inf','gren']),CREW=['crewr','crewl','crewc'];
function outfit(key,N){if(isWarKey(key))return warOutfit(key,N);const K=KIT[N.name]||KIT['Free City'],base={k:K,hat:'tri'},gc=GUNCOAT[N.name]||K.coat;switch(key){
  // The gun's crew: one rams in his shirt sleeves and apron, one brings powder and ball, and the captain primes and fires.
  case'crewr':return{...base,noGun:true,belts:false,coat:'#ece3cf',k:{...K,lapel:'#ece3cf',trim:'#d8ccb0',vest:gc},hat:'none',apron:'#8a6238',shirt:true};
  case'crewl':return{...base,noGun:true,belts:false,coat:gc,k:{...K,lapel:K.lapel===gc?K.trim:K.lapel},satchel:true};
  case'crewc':return{...base,noGun:true,belts:false,coat:gc,k:{...K,lapel:K.lapel===gc?K.trim:K.lapel},gold:true,lace:'#e8c050',waist:K.waist||'#e8e4d4',plume:K.lapel,horn:true};
  case'inf':return base;case'gren':return{...base,hat:K.cap,wings:K.wings,tash:true};case'mil':return{...base,mil:true,hat:'slouch',coat:'#6b5136',band:N.col};case'ranger':return rangerOutfit(base,N);
  case'officer':return{...base,noGun:true,belts:false,sash:N.name==='Britain'?'#b8263a':N.name==='Austria'?'#d9a93a':N.name==='Sweden'?'#e8cf6a':N.name==='Spain'?'#c23b36':N.name==='Poland'?'#b3263e':'#e8e4d4',gold:true,lace:'#e8c050',gorget:true,waist:K.waist||'#e8e4d4',cane:1,boots:true};
  case'sergeant':return{...base,noGun:true,halberd:true,gold:true,lace:'#e8c050',waist:K.waist};case'flag':return{...base,noGun:true,gold:true,sash:K.lapel===K.coat?K.trim:K.lapel,wings:1,plume:K.trim};
  case'drum':return{...base,noGun:true,coat:K.lapel,k:{...K,lapel:K.coat},hat:'tri',plume:K.coat,chevrons:K.trim,wings:1};case'crew':return{...base,noGun:true,belts:false,coat:N.name==='Prussia'||N.name==='France'?'#2c4470':N.name==='Austria'?'#8f6a45':N.name==='Russia'?'#b23a30':K.coat};
  case'cav':return{...base,boots:true,coat:N.name==='Prussia'?'#e9e4d6':K.coat,noGun:true,sash:K.lapel};case'cavofficer':case'aide':return{...base,boots:true,gold:true,noGun:true,belts:false,sash:'#e8d9a0'};
  case'cavflag':return{...base,boots:true,noGun:true,role:'flag'};
  case'hus':return{...base,boots:true,hat:'busby',hussar:true,noGun:true,belts:false,coat:N.name==='Prussia'?'#8c2f2a':N.name==='Austria'?'#2f4f86':N.name==='France'?'#4a78b8':K.coat,pelisse:N.name==='Prussia'?'#3a3f4c':N.name==='Austria'?'#25406e':K.lapel,bag:K.lapel,beard:true};
  case'general':return{...base,boots:true,gold:true,noGun:true,belts:false,sash:N.name==='Prussia'?'#e88a2c':N.name==='Austria'?'#c9323a':'#4a78c8',plume:'#f7f3e8',role:'general'}}return base}
const CELL={house:[10.8,9.4,6.9]}; // width, height, height of the anchor below the top edge, in metres
const FRAMES={shoot:4,shout:6,plunge:12,slump:1,aimdown:6,peek:4,duck:8,stand:6,ready:4,sword:4,march:16,aim:6,load:16,charge:12,thrust:10,flee:12,drum:8,drumMarch:12,pole:8,poleMarch:16,swordMarch:16,command:8,swordCharge:12,rammer:8,sponge:8,hold:2,tote:12,insert:6,prime:6,touch:4,ears:2,linstock:4,push:12,fall:10,idle:6,trot:12,gallop:12,fight:12,roll:4,dead:1,wreck:8,spin:4,topple:6};
// Phones draw smaller figures: fewer pictures for each stride keep the start of a battle short.
if(PPM0<40)Object.assign(FRAMES,{march:12,poleMarch:12,swordMarch:12,drumMarch:8,charge:10,swordCharge:10,flee:10,trot:10,gallop:10,fight:10,push:8,tote:8,fall:8});
// The poses were drawn with bent knees; standing men are straightened by lifting everything but the feet.
const RISE={aimdown:.035,stand:.06,ready:.05,aim:.035,load:.045,march:.045,drum:.06,drumMarch:.045,pole:.06,poleMarch:.045,sword:.06,swordMarch:.045,command:.045};
function taller(p,pose){const k=RISE[pose];if(!k)return p;const up=a=>a&&[a[0],a[1]+k,a[2]],o={...p,hip:up(p.hip||[0,.9,0]),hl:up(p.hl),hr:up(p.hr)};if(p.gun)o.gun=pose==='load'&&p.gun[0][1]<.1?[p.gun[0],up(p.gun[1])]:p.gun.map(up);if(p.ram)o.ram=p.ram.map(up);return o}
const isHouse=k=>k[0]==='@';FRAMES.whole=1;FRAMES.ruin=1;FRAMES.rubble=1;
const mounted=k=>/^(cav|cuir|hus|general|aide)/.test(k);
const paintOf=N=>(KIT[N.name]||KIT['Free City']).paint;
/*__WARRIORS__*/
/*__RANGERS__*/
function build(key,pose,u,yaw,N,v,colour){SNOW=key.endsWith('*');if(SNOW)key=key.slice(0,-1);try{return build0(key,pose,u,yaw,N,v,colour)}finally{SNOW=false}}
function build0(key,pose,u,yaw,N,v,colour){vn=0;xf=null;const g=outfit(key,N);FLAGTEAR=key==='flag'&&pose!=='flee'&&pose!=='fall'?v:0;if(!mounted(key)&&key!=='draft'&&colour)g.hurt=colour;
  if(key[1]==='~')scene(key.slice(2),N);
  else if(g.war&&(POSE[pose]||pose==='fall'))warBuild(g,pose,u,v,yaw,N);
  else if(WOODS.has(key)&&WILD.test(pose))wildBuild(g,pose,u,v,yaw,N);
  else if(isHouse(key))pose==='rubble'?rubble(key.slice(1),v):building(key.slice(1),v,pose==='ruin');
  else if(key==='art'||key==='how')cannon(key,u,(KIT[N.name]||KIT['Free City']).paint);
  else if(key==='limber')limber(u,paintOf(N));else if(key==='caisson')caisson(u,paintOf(N));else if(key==='loosewheel')looseWheel(u,paintOf(N),pose);
  else if(key==='artwreck'||key==='howwreck')wreck(key.slice(0,3),(u*8+.4)/7.4,paintOf(N));
  else if(key==='draft'){const h={colour,draft:true,cloth:'#555',edge:'#888',roll:'#b8b09a'};if(pose==='fall'){const k=(u*10+.4)/9.4,e=Math.min(1,k*1.25),s=v?1:-1;withXf((q,w)=>{const r=rollZ(s*e*1.42,[0,.32,0])(q,w);return w?add(r,[-s*.5*e,.02*e,0]):r},()=>horse(h,{hooves:[[.15,.1+.35*e,.72],[-.15,.1*e,.86],[.15,.05*e,-.62],[-.15,.28*e,-.85]],pitch:-.22*Math.sin(Math.min(1,k)*Math.PI),dy:-.16*Math.sin(Math.min(1,k)*Math.PI),neck:.5+.5*e,stream:.3,wave:1}))}else horse(h,RIDE[pose](u))}
  else if(mounted(key)){const h={colour,cloth:key==='hus'?(g.pelisse):(KIT[N.name]||KIT['Free City']).lapel===undefined?'#345':N.name==='Prussia'?'#2a4688':(KIT[N.name]||KIT['Free City']).coat==='#eeebe1'?'#b92c32':(KIT[N.name]||KIT['Free City']).coat,edge:g.gold||key==='hus'?'#e8c050':(KIT[N.name]||KIT['Free City']).trim,roll:'#b9b19c'};
    if(pose==='fall')fallenHorse(g,h,(u*10+.4)/9.4,v,N);else rider(g,h,pose,u,yaw,N,v)}
  else if(pose==='fall')fallen(g,(u*10+.4)/9.4,v,N);
  else if(pose==='plunge')plunge(g,Math.round(u*12),v);else if(pose==='slump')slumped(g,v);
  else{const p=taller(POSE[pose](u,v),pose);p.pack=PACKED.has(key)&&pose!=='flee'?1:0;person(g,p);props(g,p,u,yaw,N)}
  return V.slice(0,vn)}
// ---- renderer ----
let gl=null,glc=null,prog=null,buf=null,dead=false;
function start(){if(gl||dead)return!!gl;try{
  if(typeof WebGLRenderingContext==='undefined')throw 0;glc=document.createElement('canvas');gl=glc.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!gl)throw 0;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};prog=gl.createProgram();
  gl.attachShader(prog,sh(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec3 n;attribute vec4 c;varying vec3 N;varying vec4 C;varying float H;uniform vec4 cell;uniform vec2 yaw;uniform vec4 view;uniform mediump float flat_;
    void main(){vec3 q=vec3(p.x*yaw.x+p.z*yaw.y,p.y,-p.x*yaw.y+p.z*yaw.x);N=vec3(n.x*yaw.x+n.z*yaw.y,n.y,-n.x*yaw.y+n.z*yaw.x);C=c;H=p.y;
      if(flat_>.5){q.x+=q.y*.42;q.z-=q.y*.2;q.y=0.;}
      float sx=q.x,sy=q.y*view.x-q.z*view.y,d=q.y*view.y+q.z*view.x;
      gl_Position=vec4(cell.x+sx*cell.z,cell.y+sy*cell.w,-d*.12,1.);}`));
  gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 N;varying vec4 C;varying float H;uniform mediump float flat_;
    void main(){if(flat_>.5){gl_FragColor=vec4(.0,.0,.0,.34);return;}
      vec3 n=normalize(N),L=normalize(vec3(-.52,.72,.46)),E=vec3(0.,.581,.814);if(dot(n,E)<0.)n=-n;
      float k=max(0.,dot(n,L)),hemi=n.y*.5+.5,ao=mix(.6,1.,clamp(H*.85+.12,0.,1.));
      vec3 cc=mix(vec3(dot(C.rgb,vec3(.3,.59,.11))),C.rgb,.86),base=cc*cc,amb=mix(vec3(.20,.18,.14),vec3(.44,.50,.60),hemi)*ao;
      vec3 col=base*(amb+vec3(1.12,1.02,.84)*k*mix(.8,1.,ao));
      float rim=pow(1.-max(0.,dot(n,E)),3.);col+=vec3(.55,.62,.72)*rim*.1*hemi;
      col+=C.a*vec3(1.,.95,.82)*pow(max(0.,dot(n,normalize(L+E))),22.)*.75;
      gl_FragColor=vec4(sqrt(clamp(col,0.,1.)),1.);}`));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  for(const [n,s,o]of[['p',3,0],['n',3,12],['c',4,24]]){const l=gl.getAttribLocation(prog,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,40,o)}
  prog.u={};for(const n of['cell','yaw','view','flat_'])prog.u[n]=gl.getUniformLocation(prog,n);gl.uniform4f(prog.u.view,CE,SE,0,0);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);glc.addEventListener('webglcontextlost',()=>{gl=null;dead=true});
}catch(e){gl=null;dead=true;if(e&&e.message)console.warn('3D models unavailable:',e.message)}return!!gl}
// Sharp close-up sheets live beside the ordinary ones, with their own share of memory.
const PPMH=100,sharp=new Map(),wantSharp=new Map();let near3=false,sharpBytes=0;const SHARP_LIMIT=LIMIT0(60e6,170e6);
function LIMIT0(phone,desk){return typeof innerWidth==='number'&&Math.min(innerWidth,innerHeight)<620?phone:desk}
const drop=(k,s)=>{sharpBytes-=s.c.width*s.c.height*4;s.c.width=s.c.height=0;sharp.delete(k)};
function trimSharp(room=0){for(const [k,s]of[...sharp].sort((a,b)=>a[1].at-b[1].at)){if(sharpBytes+room<SHARP_LIMIT)break;if(now()-s.at<1200)break;drop(k,s)}}
const sheets=new Map(),posed=new Map();const want=new Map();let tmp=null,spent=0,clock=0,bytes=0;const LIMIT=typeof innerWidth==='number'&&Math.min(innerWidth,innerHeight)<620?150e6:260e6;
// Forget the pictures nobody has used for a while, so long campaigns stay light on phones.
function trim(){if(bytes<LIMIT)return;const old=[...sheets].filter(([,s])=>now()-s.at>9000).sort((a,b)=>a[1].used-b[1].used);for(const [,s]of old){if(bytes<LIMIT*.8)break;if(s.gone)continue;s.gone=true;bytes-=s.c.width*s.c.height*4;s.c.width=s.c.height=0}for(const [k,s]of sheets)if(s.gone)sheets.delete(k)}
const meshId=(key,pose,dir,N,v,colour)=>key+'|'+N.name+'|'+pose+'|'+v+'|'+colour+(key==='flag'||key==='cavflag'?'|'+dir:'');
// Adds the next posed mesh of an action; true once every frame of it exists.
function mould(key,pose,dir,N,v,colour,hi=false){const id=meshId(key,pose,dir,N,v,colour)+(hi?'|h':'');let k=posed.get(id);if(!k){k=[];posed.set(id,k);if(posed.size>18)posed.delete(posed.keys().next().value)}
  const n=FRAMES[pose];if(k.length<n){FINE=hi;try{k.push(build(key,pose,k.length/n,-dir*Math.PI/4,N,v,colour))}finally{FINE=false}}return k.length>=n?k:null}
// Close-up sheets are drawn two frames at a time, so the battle never stutters. True once the sheet is finished.
// The smallest cell that holds every frame of an action, with its shadow: long actions then cost little memory.
function cellOf(key,parts,yaw,ppm){
  if(isHouse(key)){const[w,h,top]=CELL.house,cw=Math.round(w*ppm);return{cw,ch:Math.round(h*ppm),ax:cw/2,ay:top*ppm}}
  const cs=Math.cos(yaw),sn=Math.sin(yaw);let x0=0,x1=0,y0=0,y1=0;
  for(const m of parts)for(let i=0;i<m.length;i+=10){const x=m[i]*cs+m[i+2]*sn,y=m[i+1],z=-m[i]*sn+m[i+2]*cs,sy=y*CE-z*SE,gx=x+y*.42,gy=-(z-y*.2)*SE;if(x<x0)x0=x;if(gx>x1)x1=gx;if(x>x1)x1=x;if(gx<x0)x0=gx;if(sy>y1)y1=sy;if(sy<y0)y0=sy;if(gy>y1)y1=gy;if(gy<y0)y0=gy}
  const pad=3,ax=Math.ceil(-x0*ppm)+pad,ay=Math.ceil(y1*ppm)+pad;return{cw:ax+Math.ceil(x1*ppm)+pad,ch:ay+Math.ceil(-y0*ppm)+pad,ax,ay}}
const half=new Map();
function bakeSharp(id,key,pose,dir,N,v,colour){
  const parts=mould(key,pose,dir,N,v,colour,true);if(!parts)return false;
  const kind=mounted(key)||key==='draft'||key==='caisson'?'horse':'foot',yaw=isHouse(key)?HOUSE_YAW[dir]:dir*Math.PI/4,{cw,ch,ax,ay}=cellOf(key,parts,yaw,PPMH),n=FRAMES[pose],cols=Math.min(4,n),rows=Math.ceil(n/cols);
  let q=half.get(id);if(!q){half.clear();const c=document.createElement('canvas');c.width=cols*cw;c.height=rows*ch;q={c,g:c.getContext('2d'),at:0};half.set(id,q)}
  const from=q.at,to=Math.min(n,from+(kind==='foot'?2:1)),m=to-from,W=m*cw;
  if(glc.width<W||glc.height<ch){glc.width=Math.max(glc.width,W);glc.height=Math.max(glc.height,ch)}if(!tmp)tmp=document.createElement('canvas');if(tmp.width<W||tmp.height<ch){tmp.width=Math.max(tmp.width,W);tmp.height=Math.max(tmp.height,ch)}
  const GW=glc.width,GH=glc.height,tg=tmp.getContext('2d');gl.viewport(0,0,GW,GH);gl.uniform2f(prog.u.yaw,Math.cos(yaw),Math.sin(yaw));
  const each=fn=>{for(let i=0;i<m;i++){const f=from+i,X=(f%cols)*cw,Y=Math.floor(f/cols)*ch;fn(i*cw,X,Y)}};
  for(const pass of pose==='plunge'||pose==='slump'?[0]:[1,0]){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(prog.u.flat_,pass);if(pass)gl.disable(gl.DEPTH_TEST);else gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);
    for(let i=0;i<m;i++){const mesh=parts[from+i];gl.scissor(i*cw,GH-ch,cw,ch);gl.uniform4f(prog.u.cell,(i*cw+ax)/GW*2-1,1-ay/GH*2,PPMH*2/GW,PPMH*2/GH);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,mesh.length/10)}gl.disable(gl.SCISSOR_TEST);
    if(pass)each((x,X,Y)=>q.g.drawImage(glc,x,0,cw,ch,X,Y,cw,ch));
    else{tg.globalCompositeOperation='source-over';tg.clearRect(0,0,tmp.width,tmp.height);tg.drawImage(glc,0,0,W,ch,0,0,W,ch);tg.globalCompositeOperation='source-in';tg.fillStyle='#1c150e';tg.fillRect(0,0,tmp.width,tmp.height);
      q.g.globalAlpha=.5;each((x,X,Y)=>{for(const [a,b]of[[1.3,0],[-1.3,0],[0,1.3],[0,-1.3]])q.g.drawImage(tmp,x,0,cw,ch,X+a,Y+b,cw,ch)});q.g.globalAlpha=1;each((x,X,Y)=>q.g.drawImage(glc,x,0,cw,ch,X,Y,cw,ch))}}
  q.at=to;if(to<n)return false;half.delete(id);sharpBytes+=q.c.width*q.c.height*4;sharp.set(id,{c:q.c,cw,ch,cols,n,ax,ay,used:clock,at:now(),gone:false,q:PPM0/PPMH});return true}
function bake(id,key,pose,dir,N,v,colour){
  let parts=null;while(!(parts=mould(key,pose,dir,N,v,colour)));
  const yaw=key[1]==='~'?-.3:isHouse(key)?HOUSE_YAW[dir]:dir*Math.PI/4,{cw,ch,ax,ay}=cellOf(key,parts,yaw,PPM),n=FRAMES[pose],cols=Math.min(4,n),rows=Math.ceil(n/cols),S=2,W=cols*cw,Hh=rows*ch;
  if(glc.width<W*S||glc.height<Hh*S){glc.width=Math.max(glc.width,W*S);glc.height=Math.max(glc.height,Hh*S)}
  const GW=glc.width,GH=glc.height,meshes=[];gl.viewport(0,0,GW,GH);gl.uniform2f(prog.u.yaw,Math.cos(yaw),Math.sin(yaw));
  for(const m of parts)meshes.push(m);
  const out=document.createElement('canvas');out.width=W;out.height=Hh;const g=out.getContext('2d');g.imageSmoothingQuality='high';
  if(!tmp)tmp=document.createElement('canvas');if(tmp.width<W||tmp.height<Hh){tmp.width=Math.max(tmp.width,W);tmp.height=Math.max(tmp.height,Hh)}const tg=tmp.getContext('2d');tg.imageSmoothingQuality='high';
  for(const pass of pose==='plunge'||pose==='slump'?[0]:[1,0]){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(prog.u.flat_,pass);if(pass)gl.disable(gl.DEPTH_TEST);else gl.enable(gl.DEPTH_TEST);
    meshes.forEach((m,f)=>{const cx=((f%cols)*cw+ax)*S,cy=(Math.floor(f/cols)*ch+ay)*S;gl.enable(gl.SCISSOR_TEST);gl.scissor((f%cols)*cw*S,GH-(Math.floor(f/cols)+1)*ch*S,cw*S,ch*S);gl.uniform4f(prog.u.cell,cx/GW*2-1,1-cy/GH*2,PPM*S*2/GW,PPM*S*2/GH);gl.bufferData(gl.ARRAY_BUFFER,m,gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,m.length/10)});gl.disable(gl.SCISSOR_TEST);
    if(pass)g.drawImage(glc,0,0,W*S,Hh*S,0,0,W,Hh);
    else{tg.globalCompositeOperation='source-over';tg.clearRect(0,0,tmp.width,tmp.height);tg.drawImage(glc,0,0,W*S,Hh*S,0,0,W,Hh);tg.globalCompositeOperation='source-in';tg.fillStyle='#1c150e';tg.fillRect(0,0,tmp.width,tmp.height);
      // a thin dark contour keeps every figure readable against the grass
      g.globalAlpha=.5;for(const [x,y]of[[.9,0],[-.9,0],[0,.9],[0,-.9]])g.drawImage(tmp,0,0,W,Hh,x,y,W,Hh);g.globalAlpha=1;g.drawImage(glc,0,0,W*S,Hh*S,0,0,W,Hh)}}
  const s={c:out,cw,ch,cols,n,ax,ay,used:clock,at:now(),gone:false};bytes+=W*Hh*4;sheets.set(id,s);return s}
const now=()=>performance.now();
// Returns a finished sheet, or makes it if this frame still has time; otherwise a stand-in of the same figure.
function sheet(key,pose,dir,N,v=0,colour=0,force=false){
  const low=sheet0(key,pose,dir,N,v,colour,force);if(!near3||!low||key[1]==='~')return low;
  const id=key+'|'+N.name+'|'+colour+'|'+pose+'|'+dir+'|'+v,s=sharp.get(id);if(s){s.at=now();return s}
  if(wantSharp.size<24&&!wantSharp.has(id))wantSharp.set(id,[key,pose,dir,N,v,colour]);return low}
function sheet0(key,pose,dir,N,v=0,colour=0,force=false){const base=key+'|'+N.name+'|'+colour+'|',id=base+pose+'|'+dir+'|'+v;let s=sheets.get(id);if(s){s.used=clock;s.at=now();return s}if(!start())return null;
  const near=base+pose+'~'+v,stand=sheets.get(near)||sheets.get(base+'any');if(stand&&!force){stand.used=clock;stand.at=now();if(want.size<60&&!want.has(id))want.set(id,[key,pose,dir,N,v,colour]);return stand}const t=now();s=bake(id,key,pose,dir,N,v,colour);spent+=now()-t;sheets.set(near,s);if(!sheets.has(base+'any'))sheets.set(base+'any',s);return s}
function blit(c,s,f,x,y,k){k*=s.q||1;f=((f%s.n)+s.n)%s.n;c.drawImage(s.c,(f%s.cols)*s.cw,Math.floor(f/s.cols)*s.ch,s.cw,s.ch,x-s.ax*k,y-s.ay*k,s.cw*k,s.ch*k)}
// ---- choosing the pose ----
const hash=m=>{const x=Math.sin((m.ox||0)*12.9898+(m.rank||0)*78.233+(m.oy||0)*3.7)*43758.5453;return x-Math.floor(x)};
const seed=m=>m.seed3??(m.seed3=hash(m));
function modelOf(m,r){const t=r.type;if(isWarrior(r))return warKey(m,r);if(t==='gen')return m.role==='general'?'general':'aide';if(isHorse(t))return m.role==='flag'?'cavflag':m.role==='officer'?'cavofficer':t==='hus'?'hus':r.look||'cav';if(isGun(t))return m.role==='officer'?'officer':m.role==='crew'?CREW[Math.max(0,m.gun?.crew?.indexOf(m)??1)]||'crewl':t;
  return m.role==='drum'?'drum':m.role==='officer'?'officer':m.role==='sergeant'?'sergeant':m.role==='flag'?'flag':isRanger(r)?'ranger':r.look||t}
const colourOf=(r,key)=>key==='general'?3:key==='aide'||key==='cavflag'||key==='cavofficer'?0:r.type==='hus'?1:(r.id||0)%2*2;
// Which men of a tired army wear a bandage: 0 none, 1 head and arm, 2 worse.
const hurtOf=(m,r)=>{const w=r.worn||0;if(w<.15||isHorse(r.type)||isGun(r.type)||r.type==='gen')return 0;const h=seed(m)*7.31%1;return h<w*.45?2:h<w*1.15?1:0};
const clothing=(key,N)=>key==='gren'&&!(KIT[N.name]||{}).cap?'inf':key;
function turn(m,want,dt){let a=m.face3;if(a==null)return m.face3=want;let d=want-a;d-=Math.round(d/TAU)*TAU;return m.face3=a+Math.max(-7*dt,Math.min(7*dt,d))}
function dirOf(m,a){const x=a/(Math.PI/4);if(m.dir3==null||Math.abs(x-m.dir3-Math.round((x-m.dir3)/8)*8)>.62)m.dir3=((Math.round(x)%8)+8)%8;return m.dir3}
// ---- serving the gun ----
// q runs from one shot (0) to the next (1). Places are measured from the gun: a to the side, b towards the muzzle; M is the muzzle (depth is drawn half as large again for the crew, so it is less than the length of the barrel).
const smooth=(q,a,b)=>{const u=Math.max(0,Math.min(1,(q-a)/(b-a)));return u*u*(3-2*u)};
function walkOf(way,q){// way: [when, a, b] in order; between two different places he walks
  let k=0;while(k<way.length-1&&q>=way[k+1][0])k++;const A=way[k],B=way[Math.min(k+1,way.length-1)],u=B===A?0:Math.min(1,(q-A[0])/Math.max(.001,B[0]-A[0])),dx=B[1]-A[1],dy=B[2]-A[2],L=Math.hypot(dx,dy);
  return{a:A[1]+dx*u,b:A[2]+dy*u,go:L>1.5&&u<1,L:L*u,face:[dx,dy]}}
function crewWork(i,q,idle,M,T,back){
  const rest=[[-9.5,5],[9.5,1],[6.5,-15]][i],look=Math.floor(T/1.7+i*1.3)%4===1?1:0,step=w=>Math.floor(w.L*1.15);
  if(idle)return i===0?{a:rest[0],b:rest[1],pose:'hold',f:look}:i===1?{a:rest[0],b:rest[1],pose:'hold',v:2,f:look}:{a:rest[0],b:rest[1],pose:'linstock',f:Math.floor(T*3)};
  if(i===2){if(q<.05)return{a:rest[0],b:rest[1],pose:'touch',f:3};
    if(q<.19)return{a:2,b:-19-back,pose:'push',f:Math.floor(q*90)};
    const w=walkOf([[.19,2,-19],[.25,...rest],[.7,...rest],[.75,5.5,-9],[.88,5.5,-9],[.93,...rest],[1,...rest]],q);if(w.go)return{...w,pose:'march',f:step(w)};
    return q>.74&&q<.9?{...w,face:null,pose:'prime',f:Math.floor((q-.75)*46)}:q>.95?{...w,face:null,pose:'touch',f:Math.min(3,Math.floor((q-.95)*80))}:{...w,face:null,pose:'linstock',f:Math.floor(T*3)}}
  if(q<.05||q>.92)return{a:rest[0],b:rest[1],pose:'ears',f:q>.96||q<.03?1:0};
  if(q<.17)return{a:i?8.5:-8.5,b:-8-back,pose:'push',f:Math.floor(q*90)+i*3};
  if(i===0){const w=walkOf([[.17,-8.5,-8],[.25,-6,M+8],[.41,-6,M+8],[.45,-12,M+6],[.57,-12,M+6],[.6,-6,M+8],[.79,-6,M+8],[.89,...rest],[1,...rest]],q);if(w.go)return{...w,pose:'tote',f:step(w)};
    return q<.43?{...w,face:[6,-8],pose:'sponge',f:Math.floor(T*7)}:q<.58?{...w,face:[8,-5],pose:'hold',f:0}:q<.8?{...w,face:[6,-8],pose:'rammer',f:Math.floor(T*10)}:{...w,face:null,pose:'hold',f:look}}
  const w=walkOf([[.17,8.5,-8],[.24,10,-24],[.29,10,-24],[.44,9,M+4],[.56,9,M+4],[.68,...rest],[1,...rest]],q);
  if(w.go)return q<.3?{...w,pose:'march',f:step(w)}:q<.5?{...w,pose:'tote',v:1,f:step(w)}:{...w,pose:'march',f:step(w)};
  return q<.3?{...w,face:[0,1],pose:'hold',v:1,f:0}:q<.57?{...w,face:[-9,-2],pose:'insert',f:Math.floor((q-.44)*100)}:{...w,face:null,pose:'hold',v:2,f:look}}
let lastT=0,frameDt=.016;
function begin(T,scale=0){near3=UNITS*scale*.85>PPM*1.3;if(!near3&&sharp.size){if(!wantSharp.size&&clock%240===0)trimSharp(SHARP_LIMIT*.6);wantSharp.clear()}spent=0;clock++;if(clock%60===0)trim();frameDt=Math.max(0,Math.min(.1,T-lastT));lastT=T}
// Where the drummer's arms are: exactly on the strokes that are sounding, or on a steady beat when the sound is off.
function drumPhase(r,T,h){const live=typeof SND!=='undefined'&&SND.drumArms?.();if(live!=null)return live;return r.roll?T*4:r.moving||r.forming||r.formOrder==='line'&&r.ord==='advance'?T/1.04*2:.12}
function draw(c,m,r,N,side,T,px,py,s){
  if(dead||!start())return false;const t=r.type,key=clothing(modelOf(m,r),N),horseman=isHorse(t)||t==='gen',gun=isGun(t)&&!m.role,fleeing=r.broken||r.routing,walk=m.walk??0,moving=walk>.12;
  // which way he faces: where he runs, where he is ordered to look, or at his enemy
  const vx=m.x-(m.px??m.x),vy=m.y-(m.py??m.y),sp=Math.hypot(vx,vy),fv=typeof frontVector==='function'?frontVector(r):{x:0,y:side>0?1:-1};let fx=fv.x,fy=fv.y;
  if(r.target&&(horseman||gun)&&!fleeing){const dx=r.target.x-m.x,dy=r.target.y-m.y,d=Math.hypot(dx,dy)||1;if(d<330||r.mode==='charge'){fx=dx/d;fy=dy/d}}
  if(sp>.02&&moving&&(fleeing||horseman||r.goal||r.bayonet)){m.vx3=(m.vx3??vx/sp)*.86+vx/sp*.14;m.vy3=(m.vy3??vy/sp)*.86+vy/sp*.14;fx=m.vx3;fy=m.vy3}else if(!moving){m.vx3=m.vy3=undefined}
  if(m.patrol&&moving&&sp>.005){fx=vx/sp;fy=vy/sp}
  if(m.post&&m.high>.5&&!moving){fx=m.post.nx;fy=m.post.ny+.35}
  const dir=dirOf(m,turn(m,Math.atan2(fx,fy),frameDt)),h=seed(m),k=UNITS*s/PPM*(1+(h-.5)*.07),y=py+3*s;
  const since=m.shotT!=null&&T>=m.shotT?T-m.shotT:99,dist=(m.gait||0)/(horseman?.4:.95)+h*17;let pose,f=0,v=0,ox=0,oy=0;
  const hit=m.hitT==null?99:T-m.hitT;if(hit>=0&&hit<.3){const q=Math.sin(Math.PI*hit/.3);ox+=(m.hitDX||0)*q*2*s;oy+=(m.hitDY||0)*q*s}
  if(gun&&m.hitch>.5&&!fleeing){// on the road: the trail hangs on the limber, the barrel looks back, and the crew walks beside it
    const d4=(dir+4)%8,fwd=[Math.sin(dir*Math.PI/4),Math.cos(dir*Math.PI/4)],sh=sheet(key,'roll',d4,N),spots=[[-10,2],[10,-4],[-10,-13]],me=()=>sh&&blit(c,sh,-Math.floor(dist/2.2),px+ox,y+oy,k);let done=false;
    for(const q of spots.map((q,i)=>[fwd[1]*q[0]+fwd[0]*q[1],-fwd[0]*q[0]+fwd[1]*q[1],i]).sort((a,b)=>a[1]-b[1])){if(m.crew&&!m.crew[q[2]].alive)continue;if(!done&&q[1]>0){me();done=true}const cs=moving?sheet(CREW[q[2]],'march',dir,N):sheet(CREW[q[2]],'hold',dir,N,2);if(cs)blit(c,cs,moving?Math.floor(dist*FRAMES.march/13.76)+q[2]*3:0,px+q[0]*s,y+q[1]*s*SE*1.5,k*.97)}
    if(!done)me();return true}
  if(gun){pose='roll';f=Math.floor(dist/2.2);const fwd=[Math.sin(dir*Math.PI/4),Math.cos(dir*Math.PI/4)],crew=[],push=moving,idle=m.shotT==null||!m.cd0||since>60,q=idle?1:Math.min(1,Math.max(0,1-m.cd/m.cd0));
    // The shot throws the gun back; the crew rolls it forward again.
    const kick=since<.18?(1-Math.exp(-since*40))*7:q<.05?7:7*(1-smooth(q,.05,.17)),back=push||idle?0:kick;
    for(let i=0;i<3;i++){if(m.crew&&!m.crew[i].alive)continue;const w=push?{a:[-6,6,0][i],b:[-9,-9,-19][i],pose:'push',f:Math.floor(dist/1.2)+i*3,face:null}:crewWork(i,q,idle,t==='how'?6:10,T,back),x=-fwd[1]*w.a+fwd[0]*w.b,z=fwd[0]*w.a+fwd[1]*w.b;
      let d=dir;if(w.face){const[a,b]=w.face,gx=-fwd[1]*a+fwd[0]*b,gz=fwd[0]*a+fwd[1]*b;d=((Math.round(Math.atan2(gx,gz)/(Math.PI/4))%8)+8)%8}crew.push([x,z,i,w,d])}
    const me=()=>{const sh=sheet(key,pose,dir,N);if(sh)blit(c,sh,f,px+ox-fwd[0]*back*s,y+oy-fwd[1]*back*s*SE,k*1.0)};let done=false;
    for(const [x,z,i,w,d]of crew.sort((a,b)=>a[1]-b[1])){if(!done&&z>0){me();done=true}const cs=sheet(CREW[i],w.pose,d,N,w.v||0);if(cs)blit(c,cs,w.f||0,px+x*s,y+z*s*SE*1.5,k*.97)}
    if(!done)me();return true}
  if(horseman){const charge=r.mode==='charge'&&moving,fast=sp/Math.max(1/30,1/30)>15||charge;v=h>.5?1:0;
    if(fleeing&&moving){pose='flee';f=Math.floor(dist/2.05)}else if(r.melee){pose='fight';f=Math.floor(T*(9.5+h*3)+h*12);v=0}else if(charge&&fast){const d=r.target?Math.hypot(r.target.x-m.x,r.target.y-m.y):999;pose=d<95&&t!=='gen'?'charge':'gallop';f=Math.floor(dist/1.8);v=0}else if(moving){pose=fast?'gallop':'trot';f=Math.floor(dist/(fast?1.8:1.13));v=0}else if(t==='gen'&&m.role==='general'&&performance.now()-(r.shoutAt??-1e9)<1500&&since>1){pose='shout';f=Math.floor(T*6);v=0}
    else if(m.role!=='flag'&&m.role!=='aide'&&since<(t==='gen'?1.1:2.2)){pose='shoot';f=since<.12?2:since<.5?1:since<.7?0:3;v=0}else{pose='idle';f=Math.floor(T*3+h*9);v=0}
    const sh=sheet(key,pose,dir,N,v,colourOf(r,key));if(!sh)return false;blit(c,sh,f,px+ox,y+oy,k*.98);return true}
  // foot
  let low=0,wild=null;const run=moving&&(r.bayonet||r.mode==='charge'),reload=BT.infReload*1.3,own=.86+h*.14,idle=(n,slow=2.6)=>{const q=T/slow+h*31,i=Math.floor(q),w=Math.sin(i*12.9+h*78)*43758.5;return q-i<.55?Math.floor((w-Math.floor(w))*n):0};
  if(isWarrior(r)){({pose,f,v}=warPose(m,r,T,{h,moving,fleeing,run,since,dist,idle,reload}))}
  else if(!m.role&&WOODS.has(key)&&(wild=woodsPose(m,r,key,T,{h,moving,fleeing,run,since,dist,idle,reload})))({pose,f,v}=wild);
  else if(fleeing&&moving){v=key==='officer'||key==='drum'||key==='flag'||key==='sergeant'?2:Math.floor(h*2.999);pose='flee';f=Math.floor(dist*FRAMES.flee/13.2)}
  else if(m.role==='drum'){const u=drumPhase(r,T,h);if(moving){pose='drumMarch';v=((Math.round(u*4)%4)+4)%4;f=Math.floor(dist*FRAMES.drumMarch/13.6)}else{pose='drum';f=Math.round(u*8)}}
  else if(m.role==='flag'||m.role==='sergeant'){pose=moving?'poleMarch':'pole';f=moving?Math.floor(dist*FRAMES.poleMarch/13.6):Math.floor(T*8+h*8)}
  else if(m.role==='officer'){const action=since<3||T-(r.heedT??-99)<2.4||r.men.length&&T-(r.men[0].shotT??-99)<2.5;pose=run?'swordCharge':moving?'swordMarch':action||r.melee?'command':'sword';f=moving?Math.floor(dist*FRAMES[pose]/13.6):pose==='command'?Math.floor(T*8):idle(4)}
  else if(m.role==='crew'){pose='stand'}
  else if(r.melee){pose='thrust';v=h>.62?1:0;f=Math.floor(T*(9+h*4)+h*10)}
  else if(run){pose='charge';f=Math.floor(dist*FRAMES.charge/14)}
  else if(moving){pose='march';f=Math.floor(dist*FRAMES.march/13.76)}
  else if(m.shotT!=null&&T<m.shotT&&m.shotT-T<.6){pose='aim';f=m.shotT-T>.48?0:m.shotT-T>.38?1:2}
  else if(since<.6){pose='aim';f=since<.1?3:since<.22?4:since<.45?2:5}
  // Under fire behind a wall: down to load and to wait, up only to fire or for a quick look.
  // On the walkway most men stay on their feet, seen over the stone: they look out, and load standing. They duck when shot is striking home, and some of them to load.
  else if(hiding(r)&&m.post&&!m.role&&m.high>.8&&!(BV.B.t-(BV.B.hotT??-99)<3.5&&h<.62)&&(since>reload||h>.38)){const p=(since-.6-h*.25)/(reload*own-.85);pose=p>=1||p<0?'ready':'load';f=p>=1||p<0?idle(4):drillFrame(p)}
  else if(hiding(r)&&!inRuin(BV.B,m)&&!(m.role&&m.role!=='')&&!(r.reload<.95&&r.reload>-1&&m.rank===((r.rankTurn||0)+1)%3&&r.target&&Math.hypot(r.target.x-r.x,r.target.y-r.y)<=firingRange(r))){const look=(T/(6+h*5)+h*7)%1;
    if(m.post&&m.high>.8&&look<.16&&since>2){pose='peek';f=Math.floor(look*25)}else if(m.post&&look<.11&&since>2){pose='ready';f=2}else{pose='duck';f=since<BT.infReload*1.5?Math.floor((since-.6)*1.35+h*5):h>.5?7:0;low=m.post&&m.post.ny>.3&&m.high>.8?3+Math.min(12,Math.hypot(m.x-m.post.x,m.y-m.post.y))*.5:0}}
  else if(hiding(r)&&!inRuin(BV.B,m)&&!m.role){pose='aim';f=2}
  else if(since<reload&&r.reload>0){const p=(since-.6-h*.25)/(reload*own-.85);pose=p>=1?'ready':'load';f=p>=1?idle(4):drillFrame(p)}
  else if(r.lastShot3||m.shotT!=null){pose='ready';f=idle(4)}
  else{pose='stand';f=idle(6)}
  if(key==='flag'&&pose!=='flee')v=flagTear(m,key,pose,dir,N,hurtOf(m,r),tearOf(r));
  if(pose==='aim'&&m.post&&m.high>.8&&m.rank===0)pose='aimdown';
  const hurt=hurtOf(m,r),sh=sheet(key,pose,dir,N,v,hurt)||(pose==='drumMarch'&&v?sheet(key,pose,dir,N,0,hurt):null);if(!sh)return false;m.low=(m.low||0)+(low-(m.low||0))*Math.min(1,frameDt*(low?6:11));blit(c,sh,f,px+ox,y+oy+m.low*s,k);return true}
// Defending foot with a wall in front of them take cover as soon as the guns have opened fire.
const hiding=r=>{const B=BV.B;return r.side===1&&!!B.seg&&B.t>12&&B.alarm&&!r.moving&&!r.melee&&!B.done&&(r.wallPost!=null||inside(B,r.x,r.y))};
function drawFall(c,f,px,py,s,p,lift,spin=0){const m=f.m,r=f.r,N=f.N,key=clothing(modelOf(m,r),N);if(isGun(r.type)&&!m.role)return false;const sh=sheet(key,'fall',m.dir3||0,N,f.dead?.m3?f.dead.m3[2]:seed(m)>.5?1:0,mounted(key)?colourOf(r,key):0,true);if(!sh||sh.n!==FRAMES.fall)return false;
  const n=Math.min(FRAMES.fall-1,Math.floor(p*FRAMES.fall)),k=UNITS*s/PPM;if(!spin){blit(c,sh,n,px,py+3*s-lift*s,k);return true}
  c.save();c.translate(px,py+3*s-lift*s-7*s);c.rotate(spin*(f.turn||1));blit(c,sh,n,0,7*s,k);c.restore();return true}
// A man on his way down from the wall: he turns in the air, so there is no shadow under his feet.
function drawPlunge(c,f,px,py,s,n,v,lift,about,spin=0){const m=f.m,r=f.r,N=f.N,key=clothing(modelOf(m,r),N);if(mounted(key)||isGun(r.type)&&!m.role)return false;const sh=sheet(key,'plunge',((m.dir3||0)+(about?4:0))%8,N,v,0,true);if(!sh||sh.n!==FRAMES.plunge)return false;if(spin){c.save();c.translate(px,py-lift*s-7*s);c.rotate(spin);blit(c,sh,n,0,7*s,UNITS*s/PPM);c.restore();return true}blit(c,sh,n,px,py-lift*s,UNITS*s/PPM);return true}
function drawDead(c,d,px,py,s){py-=(d.up||0)*s;if(!d.m3)return false;if(d.slump){const[key,dir,v,,N]=d.m3,sh=sheet(key,'slump',dir,N,v%2,0,true);if(sh&&sh.n===1){blit(c,sh,0,px,py,UNITS*s/PPM);return true}}const [key,dir,v,col,N]=d.m3,sh=sheet(key,'fall',dir,N,v,col,true);if(!sh||sh.n!==FRAMES.fall)return false;blit(c,sh,FRAMES.fall-1,px,py+3*s,UNITS*s/PPM);return true}
// torn: 1 a leg, 2 a leg and an arm.
const remember=(m,r,N,torn=0)=>{const key=clothing(modelOf(m,r),N);return[key,m.dir3||0,(seed(m)>.5?1:0)+(mounted(key)?0:torn*2),mounted(key)?colourOf(r,key):0,N]};
const ready=d=>!!(d.m3&&start());
// Before the first shot, render what this battle is certain to need; the rest is made in quiet moments.
const NOBODY={name:'-'};
let plan=null;
function prepare(v,nats,dt){if(!start())return true;if(plan?.v!==v){const first=[],later=[],urgentLater=[],seen=new Set();plan={v,first,later,t:0};
    const guns=v.B.regs.some(r=>isGun(r.type));
    for(const r of v.B.regs){const N=nats[r.side],face=r.side?0:4,sides=[(face+1)%8,(face+7)%8],away=(face+4)%8;
      for(const m of r.men){const key=clothing(modelOf(m,r),N),col=mounted(key)?colourOf(r,key):hurtOf(m,r),id=key+r.side+col;if(seen.has(id))continue;seen.add(id);const a=(list,pose,dirs,vs=[0])=>{for(const d of dirs)for(const q of vs)list.push([key,pose,d,N,q,col])};
        if(key==='art'||key==='how'){a(first,'roll',[face]);if(!r.gar){a(later,'roll',[away]);for(const k of CREW)later.push([k,'march',face,N,0,0]);for(const c of[0,2])for(const p of['idle','trot'])urgentLater.push(['draft',p,face,NOBODY,0,c]);urgentLater.push(['limber','roll',face,N,0,0],['caisson','roll',face,N,0,0],[key+'wreck','wreck',face,N,0,0],['loosewheel','spin',2,N,0,0],['draft','fall',face,NOBODY,0,0])}const back=(face+4)%8;first.push(['crewr','hold',face,N,0,0],['crewl','hold',face,N,2,0],['crewc','linstock',face,N,0,0]);for(const k of CREW)urgentLater.push([k,'push',face,N,0,0]);
          urgentLater.push(['crewr','sponge',back,N,0,0],['crewr','rammer',back,N,0,0],['crewr','ears',face,N,0,0],['crewl','ears',face,N,0,0],['crewc','prime',face,N,0,0],['crewc','touch',face,N,0,0]);for(const d of[face,back])urgentLater.push(['crewr','tote',d,N,0,0],['crewl','tote',d,N,1,0],['crewl','march',d,N,0,0]);for(const d of[(face+1)%8,(face+7)%8,(face+2)%8,(face+6)%8])later.push(['crewl','insert',d,N,0,0],['crewl','hold',d,N,1,0]);continue}
        if(CREW.includes(key))continue;
        if(mounted(key)){a(first,'idle',[face]);a(first,key==='general'||key==='aide'?'trot':'gallop',[face]);if(key!=='general'&&key!=='aide'){a(urgentLater,'charge',[face]);a(later,'shoot',[face]);a(later,'gallop',sides);a(later,'charge',sides);a(later,'fight',[face,...sides]);a(later,'flee',[away,(away+1)%8,(away+7)%8],[0,1])}if(key==='general'){a(urgentLater,'shout',[face]);a(later,'shoot',[face])}a(later,'fall',[face],[0,1]);continue}
        if(isWarKey(key)){const to={first,soon:urgentLater,later};warPlan((l,...q)=>a(to[l],...q),face,sides,away,key==='warlead');continue}
        if(WOODS.has(key)){const to={first,soon:urgentLater,later};woodsPlan((l,...q)=>a(to[l],...q),key,face,sides,away,v.o?.terrain==='forest')}
        const line=FOOT3.has(key);
        if(line){for(const p of['stand','march'])a(first,p,[face]);for(const p of['aim','load','ready'])a(urgentLater,p,[face]);if(r.side&&v.B.seg){for(const p of['duck','aimdown','peek','plunge'])a(urgentLater,p,[face]);a(later,'plunge',[face],[1]);a(later,'slump',[face],[0,1])}if(!col){a(urgentLater,'fall',[face],[0,1]);if(guns)a(later,'fall',[face],[2,3,4,5])}a(later,'charge',[face,...sides]);a(later,'thrust',[face],[0,1]);a(later,'flee',[away,(away+1)%8,(away+7)%8],[0,1,2]);a(later,'march',sides)}
        else{if(key==='drum'){a(first,'drum',[face]);a(first,'drumMarch',[face]);a(urgentLater,'drumMarch',[face],[1,2,3])}const p=key==='drum'?[]:key==='officer'?['sword','swordMarch','command']:['pole','poleMarch'];for(const q of p)a(q==='command'?urgentLater:first,q,[face]);a(later,'flee',[away],[2]);a(later,'fall',[face],[0,1])}}}
    const rank={fight:0,flee:1,thrust:2,charge:2};later.sort((a,b)=>(rank[a[1]]??3)-(rank[b[1]]??3)||a[2]%4-b[2]%4);later.unshift(...urgentLater);plan.soon=later.length-urgentLater.length}
  plan.t+=dt;const urgent=plan.first.length,soon=plan.later.length>plan.soon,limit=urgent?plan.t>4?12:24:soon?dt>.04?6:9:dt>.03?2.5:4,t=now();
  while(now()-t<limit){let q=null,id=null;if(urgent)q=plan.first[0];else if(want.size){[id,q]=want.entries().next().value}else if(bytes<LIMIT*.92)q=plan.later[0];if(!q)break;
    if(!sheets.has(q[0]+'|'+q[3].name+'|'+(q[5]||0)+'|'+q[1]+'|'+q[2]+'|'+(q[4]||0))){if(!mould(q[0],q[1],q[2],q[3],q[4],q[5]))continue;sheet(...q,true)}
    if(id)want.delete(id);else(urgent?plan.first:plan.later).shift();if(urgent&&!plan.first.length)break}
  // Then the close-up figures now on screen, one at a time.
  if(near3&&!urgent&&!want.size)while(wantSharp.size&&now()-t<limit){const [id,q]=wantSharp.entries().next().value;if(sharp.has(id)){wantSharp.delete(id);continue}
    if(sharpBytes>SHARP_LIMIT*.9){trimSharp(SHARP_LIMIT*.2);if(sharpBytes>SHARP_LIMIT*.95){wantSharp.clear();break}}
    if(bakeSharp(id,...q)){wantSharp.delete(id);break}}
  return !plan.first.length||plan.t>4}
// ---- the throne room: a whole court built and lit like the soldiers, for the great pages ----
// Mourning black round an empty throne when a crown falls; raised arms, hats and glasses when one wins.
function crownMesh(k=1){const R=rgb('#8e1f2c');loft([{c:[0,.1,-.01],u:[.118*k,0,0],v:[0,0,.124*k]},{c:[0,.155,-.01],u:[.124*k,0,0],v:[0,0,.13*k]}],GOLD,12);ell([0,.17,-.01],[.105*k,.085*k,.11*k],R,9);for(let i=0;i<8;i++){const a=i*TAU/8,p=[Math.sin(a)*.124*k,.17,Math.cos(a)*.13*k-.01];limb([p[0],.14,p[2]],[p[0]*1.07,.225,p[2]*1.07],.02,.008,GOLD,5);ell([p[0]*1.08,.235,p[2]*1.08],[.015,.015,.015],i%2?WHITE:GOLD,5)}for(const a of[0,Math.PI/2])path([[Math.sin(a)*.12,.16,Math.cos(a)*.12],[Math.sin(a)*.1,.27,Math.cos(a)*.1],[0,.3,-.01],[-Math.sin(a)*.1,.27,-Math.cos(a)*.1],[-Math.sin(a)*.12,.16,-Math.cos(a)*.12]],.011,GOLD,5);ell([0,.325,-.01],[.024,.024,.024],GOLD,6)}
// A lady of the court: bodice, wide gown over hoops, lace at the elbow, hair dressed high; a black veil in mourning.
function lady(g,p){
  const gown=rgb(g.gown),petti=rgb(g.petti||g.gown),trim=rgb(g.trim||'#e8c050',g.mourn?.05:.5),hair=rgb(g.hair||'#6b4a2e'),low=p.kneel?.42:0,hip=[0,.98-low,0],L=p.lean||0,tw=p.twist||0,t=[Math.sin(p.side||0),Math.cos(L),Math.sin(L)],fwd=norm([Math.sin(tw),-Math.sin(L)*Math.cos(tw),Math.cos(L)*Math.cos(tw)]),right=norm(cross(t,fwd)),at=(x,y,z)=>add(hip,add(mul(right,x),add(mul(t,y),mul(fwd,z)))),ring=(y,rx,rz,z=0)=>({c:at(0,y,z),u:mul(right,rx),v:mul(fwd,rz)}),H=hip[1],sk=(y,rx,rz)=>({c:[0,H*y,-.02*(1-y)],u:[rx,0,0],v:[0,0,rz]}),q=p.kneel?1.22:1;
  const bell=[sk(1.04,.13,.1),sk(.96,.25,.17),sk(.84,.37*q,.25*q),sk(.55,.44*q,.35*q),sk(.25,.5*q,.43*q),sk(.015,.54*q,.48*q)];loft(bell,gown,18);
  // folds run down the cloth, and the front opens over a lighter petticoat
  for(let i=0;i<14;i++){const a=i*TAU/14+.22,f=k=>{const r=bell[k];return[r.u[0]*Math.cos(a)*1.005,r.c[1],r.c[2]+r.v[2]*Math.sin(a)*1.005]};if(Math.sin(a)>.86)continue;path([f(2),f(3),f(4),f(5)],[.012,.03,.036,.04],gown,5)}
  const wide=bell.map((r,i)=>({...r,u:mul(r.u,1.02+.006*i),v:mul(r.v,1.03+.006*i)}));loft(wide.slice(1),petti,9,Math.PI/2-.5,Math.PI/2+.5);for(const s of[-.52,.52])path(wide.slice(1).map(r=>[r.u[0]*Math.cos(Math.PI/2+s)*1.01,r.c[1],r.c[2]+r.v[2]*Math.sin(Math.PI/2+s)*1.01]),.02,trim,5);
  for(const y of[.1,.19]){const k=.5*q+(.25-y)*.18;loft([sk(y,k*1.02,k*.89),sk(y-.035,k*1.05,k*.92)],trim,18)}
  loft([ring(-.02,.125,.1),ring(.1,.13,.105),ring(.27,.162,.135,.012),ring(.35,.168,.12,.01)],gown,12);loft([ring(.33,.16,.115,.005),ring(.41,.165,.095),ring(.455,.09,.065),ring(.5,.055,.05)],g.mourn?gown:SKIN,12);
  for(let i=0;i<4;i++)ell(at(0,.3-i*.08,.145-i*.012),[.03-i*.004,.016,.014],trim,6);
  for(const s of[1,-1]){const hand=s>0?p.hl:p.hr,sh=at(s*.185,.385,0),[e,h]=joint(sh,add(hand,[0,-low,0]),.27,.27,p.elbow?.[s>0?0:1]||[s*.6,-.75,-.3]);ell(sh,[.08,.075,.08],gown,8);limb(sh,e,.078,.066,gown,8);ell(e,[.085,.07,.085],g.mourn?gown:WHITE,8);limb(mix(e,h,.1),h,.05,.036,g.mourn?rgb('#2a262c'):SKIN,7);ell(h,[.045,.05,.05],g.mourn?rgb('#2a262c'):SKIN,7)}
  const hd=at(0,.7,.02+Math.sin(L)*.02),hp=(p.headPitch||0)+L*.35,hy=(p.headYaw||0)+tw;limb(at(0,.47,0),at(0,.6,.01),.05,.046,SKIN,7);
  withXf((v,w)=>{const a=pitch(-hp)(v,0),b=yawY(hy)(a,0);return w?add(mul(b,1.15),hd):b},()=>{head({k:KIT['Free City']},hair,'none');ell([0,.15,-.03],[.105,.12,.11],hair,9);ell([0,.24,-.05],[.075,.07,.08],hair,8);for(const s of[1,-1]){ell([s*.105,-.03,-.05],[.03,.05,.035],hair,6);ell([s*.11,-.11,-.055],[.022,.04,.028],hair,6)}
    if(g.crown)withXf((v,w)=>w?add(v,[0,.13,-.02]):v,()=>crownMesh(.9));else if(!g.mourn){ell([.06,.25,.02],[.03,.03,.03],trim,6);path([[.07,.27,0],[.11,.38,-.03],[.06,.46,-.1]],[.02,.032,.01],rgb(g.petti||'#f2ead8'),6)}
    if(g.mourn){const B=rgb('#17141a');loft([{c:[0,.31,-.05],u:[.02,0,0],v:[0,0,.02]},{c:[0,.28,-.04],u:[.1,0,0],v:[0,0,.11]},{c:[0,.15,-.02],u:[.14,0,0],v:[0,0,.15]},{c:[0,-.05,-.03],u:[.155,0,0],v:[0,0,.155]},{c:[0,-.3,-.06],u:[.22,0,0],v:[0,0,.17]},{c:[0,-.52,-.08],u:[.27,0,0],v:[0,0,.17]}],B,14,Math.PI/2+.72,Math.PI*2.5-.72)}})}
const COURT={
  // grief
  bowed:()=>({hip:[0,.905,0],lean:.1,fl:[.09,0,.03],fr:[-.09,0,0],hl:[.05,.98,.25],hr:[-.05,1.0,.27],headPitch:-.62}),
  weeping:()=>({hip:[0,.9,0],lean:.2,side:.03,fl:[.1,0,.05],fr:[-.1,0,-.03],hl:[.04,1.06,.24],hr:[-.03,1.56,.24],headPitch:-.5,elbow:[[.6,-.7,-.2],[-.7,-.6,.3]]}),
  hands:()=>({hip:[0,.9,0],lean:.26,fl:[.1,0,.06],fr:[-.1,0,-.05],hl:[.06,1.5,.32],hr:[-.06,1.5,.32],headPitch:-.55,elbow:[[.8,-.7,.1],[-.8,-.7,.1]]}),
  kneeling:()=>({hip:[0,.5,-.05],lean:.3,fl:[.13,0,.3],fr:[-.11,.0,-.42],hl:[.06,.72,.42],hr:[-.04,.74,.42],headPitch:-.6}),
  comfort:()=>({hip:[0,.905,0],lean:.06,twist:.25,fl:[.1,0,.02],fr:[-.1,0,0],hl:[.5,1.36,.22],hr:[-.1,1.02,.24],headPitch:-.35,headYaw:.5,elbow:[[.2,-1,-.1],[-.6,-.8,-.3]]}),
  arms:()=>({hip:[0,.905,0],fl:[.1,0,.02],fr:[-.1,0,0],hl:[.06,1.06,.24],hr:[-.05,1.08,.26],headPitch:-.55,gun:[[.0,1.62,.2],[.0,.3,.26]]}),
  // joy
  cheer:()=>({hip:[0,.905,0],lean:-.08,fl:[.13,0,.06],fr:[-.13,0,-.03],hl:[.4,1.88,.14],hr:[-.38,1.9,.12],headPitch:.28,mouth:1,elbow:[[1,.1,.1],[-1,.1,.1]]}),
  hatUp:()=>({hip:[0,.905,0],lean:-.05,twist:-.12,fl:[.13,0,.08],fr:[-.12,0,-.06],hl:[.28,.98,.06],hr:[-.3,1.94,.16],headPitch:.25,elbow:[[1,-.3,-.5],[-1,.1,.1]],hatIn:1}),
  toast:()=>({hip:[0,.905,0],twist:.1,fl:[.11,0,.05],fr:[-.11,0,-.03],hl:[.25,1.02,.1],hr:[-.22,1.84,.32],headPitch:.2,glass:1,elbow:[[1,-.4,-.4],[-1,-.1,0]]}),
  clap:()=>({hip:[0,.905,0],lean:-.03,fl:[.1,0,.04],fr:[-.1,0,0],hl:[.05,1.42,.38],hr:[-.05,1.38,.38],headPitch:.12,elbow:[[1,-.6,0],[-1,-.6,0]]}),
  present:()=>({hip:[0,.905,0],fl:[.09,0,.02],fr:[-.09,0,0],hl:[.03,1.3,.3],hr:[-.05,.98,.28],gun:[[-.02,.62,.28],[.02,1.95,.3]]}),
  reign:()=>({hip:[0,.905,0],lean:-.04,fl:[.13,0,.1],fr:[-.1,0,-.05],hl:[.46,1.72,.2],hr:[-.34,1.12,.34],headPitch:.05,sceptre:1,elbow:[[1,-.2,0],[-1,-.5,-.1]]})};
function courtMesh(mood,N){
  const grief=mood==='grief',R=N.ruler||{},K=KIT[N.name]||KIT['Free City'],c1=rgb(N.col),c2=rgb(N.col2||N.col),D=11,eye=2.55,lights=[];let q=29;const rnd=()=>{q=(q*16807+11)%2147483647;return(q%10007)/10007};
  const project=p=>{const k=D/(D-p[2]);return[p[0]*k,eye+(p[1]-eye)*k,k]};
  // True perspective: everything is drawn towards one point as it stands further back.
  withXf((p,w)=>{if(!w)return p;const s=project(p);return[s[0],s[1],p[2]]},()=>{
    const stone=rgb(grief?'#8f8a8c':'#e6d9bd'),panel=rgb(grief?'#4d4a55':'#a34a3c'),panel2=rgb(grief?'#575460':'#b2584a'),gilt=rgb(grief?'#8d7a4a':'#e5bb55',.55),dark=rgb('#2c2526'),Z=-3.6;
    // floor of polished squares, and the carpet up to the throne
    for(let i=-11;i<11;i++)for(let j=0;j<11;j++){const x=i*.72,z=Z+j*.72,c=(i+j)%2?rgb(grief?'#4c4a52':'#c9b892',.5):rgb(grief?'#2e2c34':'#7d5f45',.5);face([x,0,z],[x,0,z+.72],[x+.72,0,z+.72],[x+.72,0,z],c)}
    const rug=rgb(grief?'#3b1f28':'#a5212c');for(let j=0;j<12;j++){const z=-1.3+j*.45;face([-.72,.012,z],[-.72,.012,z+.45],[.72,.012,z+.45],[.72,.012,z],rug);for(const s of[-1,1])face([s*.66-.035,.016,z],[s*.66-.035,.016,z+.45],[s*.66+.035,.016,z+.45],[s*.66+.035,.016,z],gilt)}
    // the wall with its panels, skirting and cornice
    box([0,3.7,Z-.1],[7.6,3.8,.1],panel);box([0,.5,Z+.02],[7.6,.5,.06],stone);box([0,1.03,Z+.05],[7.6,.045,.1],gilt);box([0,6.55,Z+.1],[7.6,.16,.2],stone);box([0,6.33,Z+.08],[7.6,.05,.16],gilt);box([0,7.1,Z+.05],[7.6,.42,.1],panel2);
    const frameAt=(x,y,w,h,c=gilt,t=.045)=>{for(const s of[-1,1]){box([x+s*w,y,Z+.05],[t,h+t,.05],c);box([x,y+s*h,Z+.05],[w+t,t,.05],c)}};
    for(const s of[-1,1]){frameAt(s*5.9,3.6,.5,2.2);
      // tall windows with their bars
      const x=s*4.0,glass=rgb(grief?'#7f93b4':'#ffe7ae',.2);box([x,3.35,Z+.03],[.78,1.95,.03],glass);loft([{c:[x,5.28,Z+.03],u:[.78,0,0],v:[0,.55,0]},{c:[x,5.28,Z+.06],u:[.78,0,0],v:[0,.55,0]},{c:[x,5.28,Z+.061],u:[.01,0,0],v:[0,.01,0]}],glass,16);
      for(const d of[-.78,0,.78])box([x+d,3.35,Z+.1],[.035,1.97,.04],stone);for(let i=0;i<6;i++)box([x,1.45+i*.76,Z+.1],[.78,.028,.035],stone);for(let i=0;i<12;i++){const a=Math.PI*i/12,b=Math.PI*(i+1)/12;limb([x+Math.cos(a)*.8,5.28+Math.sin(a)*.57,Z+.1],[x+Math.cos(b)*.8,5.28+Math.sin(b)*.57,Z+.1],.05,.05,stone,5)}box([x,1.36,Z+.14],[.95,.06,.14],stone);
      // curtains, drawn together in mourning
      const cloth=rgb(grief?'#1d1a20':N.col),n=grief?9:5,w=grief?.095:.09;for(const e of[-1,1])for(let i=0;i<n;i++){const X=x+e*(1.02-i*w*(grief?1:1)),tie=grief?0:e*.2*(i/n);path([[X,5.95,Z+.26],[X+tie*.4,4.2,Z+.27],[X+e*(grief?0:.1)+tie,2.6,Z+.27],[X+tie*.5,.75,Z+.28]],[.075,.085,grief?.085:.06,.1],cloth,7)}box([x,6.0,Z+.3],[1.22,.1,.13],gilt);for(let i=0;i<5;i++)path([[x-1.1+i*.44,5.95,Z+.4],[x-.88+i*.44,5.62,Z+.44],[x-.66+i*.44,5.95,Z+.4]],[.05,.12,.05],grief?cloth:c2,7);
      // columns
      for(const X of[s*2.62,s*5.25]){loft([[0,1.35],[.06,1.35],[.065,1.12],[.1,1.15],[.12,1],[.85,.9],[.86,1.05],[.9,1.1],[.93,1.35],[1,1.4]].map(([t,k])=>({c:[X,6.35*t,Z+.42],u:[.24*k,0,0],v:[0,0,.24*k]})),stone,14);for(let i=0;i<9;i++){const a=i*Math.PI/8;limb([X+Math.cos(a)*.235,.85,Z+.42+Math.sin(a)*.235],[X+Math.cos(a)*.212,5.35,Z+.42+Math.sin(a)*.212],.016,.014,stone,5)}for(const y of[.62,5.52])loft([{c:[X,y-.03,Z+.42],u:[.285,0,0],v:[0,0,.285]},{c:[X,y+.03,Z+.42],u:[.285,0,0],v:[0,0,.285]}],gilt,14)}
      // the colours of the crown beside the picture; black crepe across them in mourning
      const X=s*1.98,top=5.75,bot=2.75,f=(u,y)=>[X+u,y,Z+.2+.05*Math.sin(u*14+y*1.3)],band=(a,b,c)=>{for(let i=0;i<9;i++){const y0=top+(bot-top)*i/9,y1=top+(bot-top)*(i+1)/9;for(let j=0;j<4;j++){const u0=a+(b-a)*j/4,u1=a+(b-a)*(j+1)/4;face(f(u0,y1),f(u1,y1),f(u1,y0),f(u0,y0),c)}}};
      band(-.3,-.1,c1);band(-.1,.1,c2);band(.1,.3,c1);for(const u of[-.3,.3])path([f(u,top),f(u,(top+bot)/2),f(u,bot)],.02,gilt,5);limb([X-.4,top+.03,Z+.22],[X+.4,top+.03,Z+.22],.035,.035,gilt,6);for(const e of[-1,1])face(f(-.3,bot),f(0,bot-.28),f(.3,bot),f(0,bot),e>0?c1:c1);
      if(grief){const B=rgb('#121014');path([[X-.36,5.45,Z+.32],[X-.05,4.55,Z+.34],[X+.36,5.45,Z+.32]],[.09,.08,.09],B,7);ell([X-.02,4.5,Z+.36],[.13,.11,.07],B,8);for(const e of[-1,1])path([[X-.02,4.45,Z+.36],[X+e*.1,4.1,Z+.35],[X+e*.13,3.75,Z+.34]],[.05,.07,.06],B,6)}}
    // the great frame: the painting itself is laid into it on the page
    const PW=1.27,PH=1.62,PY=4.6;box([0,PY,Z+.08],[PW,PH,.05],dark);for(const [g,t,z]of[[.06,.09,.2],[.19,.055,.15]]){for(const s of[-1,1]){limb([s*(PW+g),PY-PH-g,Z+z],[s*(PW+g),PY+PH+g,Z+z],t,t,gilt,8);limb([-PW-g,PY+s*(PH+g),Z+z],[PW+g,PY+s*(PH+g),Z+z],t,t,gilt,8)}}
    for(const s of[-1,1])for(const e of[-1,1])ell([s*(PW+.1),PY+e*(PH+.1),Z+.26],[.17,.17,.08],gilt,8);
    withXf((v,w)=>w?add(mul(v,2.0),[0,PY+PH+.0,Z+.3]):v,()=>crownMesh(1));
    if(grief){const B=rgb('#0f0d11');for(const s of[-1,1]){path([[0,PY+PH+.22,Z+.38],[s*.7,PY+PH+.02,Z+.4],[s*1.42,PY+PH+.2,Z+.36],[s*1.5,PY+.9,Z+.36],[s*1.45,PY-.1,Z+.36],[s*1.53,PY-1.2,Z+.36]],[.07,.11,.1,.1,.08,.11],B,8);ell([s*1.43,PY+PH+.16,Z+.42],[.15,.15,.1],B,8)}}
    // dais and throne
    for(const [w,z,y]of[[2.0,1.15,.09],[1.6,.9,.27]]){box([0,y,Z+.35+z/2+.35],[w,.09,z*.62+.35],stone);box([0,y+.095,Z+.35+z/2+.35],[w*.98,.008,z*.61+.34],rug)}
    const T=Z+1.0,by=.37,vel=rgb(grief?'#3a1620':'#9c1f2b');box([0,by+.48,T],[.44,.09,.38],vel);box([0,by+.36,T],[.48,.06,.42],gilt);box([0,by+1.2,T-.36],[.4,.66,.05],vel);for(const s of[-1,1]){limb([s*.46,by,T+.36],[s*.46,by+.9,T+.36],.055,.045,gilt,8);ell([s*.46,by+.93,T+.38],[.08,.07,.09],gilt,8);limb([s*.46,by+.86,T+.36],[s*.46,by+.9,T-.34],.05,.05,gilt,7);limb([s*.46,by,T-.38],[s*.47,by+2.0,T-.38],.06,.045,gilt,8);ell([s*.47,by+2.06,T-.38],[.075,.09,.075],gilt,8);path([[s*.47,by+1.9,T-.38],[s*.25,by+2.1,T-.38],[0,by+2.2,T-.38]],[.05,.06,.07],gilt,7)}ell([0,by+2.22,T-.37],[.17,.13,.06],gilt,9);
    if(grief){ell([0,by+.64,T+.05],[.3,.09,.26],rgb('#5c1f2b'),10);for(const s of[-1,1])for(const e of[-1,1])ell([s*.27,by+.62,T+.05+e*.22],[.04,.04,.04],gilt,6);withXf((v,w)=>w?add(mul(v,1.35),[0,by+.58,T+.06]):v,()=>crownMesh(1.05));path([[-.5,by+.95,T+.4],[-.2,by+.72,T+.44],[.2,by+.7,T+.44],[.5,by+.95,T+.4]],[.05,.07,.07,.05],rgb('#121014'),7)}
    // light: tall candlesticks in mourning, chandeliers in triumph
    const flame=(x,y,z)=>{ell([x,y+.07,z],[.03,.07,.03],rgb('#fff3c4',.9),6);const s=project([x,y+.07,z]);lights.push(s)},stick=(x,z,h)=>{limb([x,0,z],[x,.06,z],.2,.16,gilt,10);limb([x,.06,z],[x,h,z],.04,.03,gilt,7);for(const y of[.35,h*.55,h-.1])ell([x,y,z],[.07,.055,.07],gilt,8);loft([{c:[x,h,z],u:[.03,0,0],v:[0,0,.03]},{c:[x,h+.05,z],u:[.13,0,0],v:[0,0,.13]}],gilt,10);limb([x,h+.05,z],[x,h+.42,z],.05,.046,rgb('#efe6cd'),8);flame(x,h+.44,z)};
    if(grief)for(const s of[-1,1]){stick(s*1.42,-1.75,1.35);stick(s*2.35,-2.75,1.75)}
    else for(const s of[-1,1]){const x=s*3.15,y=4.9,z=-.9;limb([x,y+.3,z],[x,8,z],.02,.02,gilt,5);ell([x,y+.15,z],[.12,.22,.12],gilt,9);ell([x,y-.15,z],[.08,.08,.08],gilt,8);for(let i=0;i<8;i++){const a=i*TAU/8,X=x+Math.cos(a)*.62,ZZ=z+Math.sin(a)*.62;path([[x,y,z],[x+Math.cos(a)*.36,y-.14,z+Math.sin(a)*.36],[X,y+.05,ZZ]],[.03,.026,.022],gilt,6);limb([X,y+.06,ZZ],[X,y+.27,ZZ],.03,.028,rgb('#f6eed8'),6);flame(X,y+.28,ZZ)}}
    // ---- the people ----
    const tone=i=>['#d9a583','#e0b190','#cf9a78','#dba98a'][i%4],shade=(x,z,r)=>{for(const [k,a]of[[1,.0]])loft([{c:[x+.1,.018,z-.03],u:[r,0,0],v:[0,0,r*.7]},{c:[x+.1,.019,z-.03],u:[.01,0,0],v:[0,0,.01]}],rgb(grief?'#1a191e':'#4a3526'),14)};
    const place=(x,z,yaw,fn,r=.34,y=0,k=1)=>{if(y<.05)shade(x,z,r);withXf((p,w)=>{const a=yawY(yaw)(p,0);return w?add(mul(a,k),[x,y,z]):a},fn)};
    const gent=(coat,lapel,vest,o={})=>({k:{coat,lapel,vest,breeches:o.br||vest,gaiter:'#efe9dc',belt:'#fff',trim:'#e8c050',hair:o.hair||'#ece7db',cockade:N.col},hat:'none',coat,belts:false,noGun:true,gold:!grief,lace:grief?'':o.lace||'#e8c050',sash:o.sash,waist:o.waist});
    const extras=p=>{if(p.hatIn){const h=p.hr;withXf((v,w)=>{const a=rollZ(.5)(v,0);return w?add(mul(a,1.15),[h[0]-.04,h[1]-.02,h[2]]):a},()=>{const e=V,s=vn;head({k:{...K,hair:'#000'},gold:true,plume:c=>0&&c},rgb('#26211e'),'none');vn=s;const F=rgb('#26211e',.15);ell([0,.1,0],[.12,.09,.125],F,10);loft([{c:[0,.08,0],u:[.12,0,0],v:[0,0,.12]},{c:[0,.1,0],u:[.23,0,0],v:[0,0,.2]},{c:[0,.16,0],u:[.245,0,0],v:[0,0,.215]}],F,16);loft([{c:[0,.155,0],u:[.245,0,0],v:[0,0,.215]},{c:[0,.18,0],u:[.247,0,0],v:[0,0,.217]}],GOLD,16)})}
      if(p.glass){const h=p.hr;limb(add(h,[0,.02,.02]),add(h,[0,.1,.02]),.014,.012,rgb('#f2ead6',.9),6);loft([{c:add(h,[0,.1,.02]),u:[.012,0,0],v:[0,0,.012]},{c:add(h,[0,.15,.02]),u:[.05,0,0],v:[0,0,.05]},{c:add(h,[0,.25,.02]),u:[.045,0,0],v:[0,0,.045]}],rgb('#b5293a',.9),9)}
      if(p.sceptre){const h=p.hr;limb(add(h,[.05,-.5,.05]),add(h,[-.06,.5,-.02]),.022,.02,GOLD,7);ell(add(h,[-.07,.55,-.03]),[.055,.065,.055],GOLD,8);ell(add(h,[-.07,.63,-.03]),[.025,.03,.025],WHITE,6)}
      if(p.gun)musket(p.gun[0],p.gun[1],true)};
    const man=(x,z,yaw,g,pose,k=1)=>place(x,z,yaw,()=>{const p=taller(COURT[pose](),'stand');person(g,p);extras(p)},.34,0,k),dame=(x,z,yaw,g,pose,k=1)=>place(x,z,yaw,()=>{const p=COURT[pose]();lady(g,{...p,kneel:pose==='kneeling',twist:p.twist||0});extras(p)},.6,0,k);
    const guard=outfit('gren',N),B1='#37323d',B2='#57505e',B3='#4a4351';
    if(grief){const m=(o)=>gent(B1,B3,B2,o),d=o=>({gown:'#3a3441',petti:'#4b4453',trim:'#8b8594',mourn:true,...o});
      man(-2.15,-1.9,.35,guard,'arms');man(2.15,-1.9,-.35,guard,'arms');
      man(-3.35,-1.55,.5,m({hair:'#6b4a2e'}),'bowed');dame(3.3,-1.6,-.6,d({hair:'#8d6a45'}),'hands',.97);
      dame(-2.55,-.75,.75,d({hair:'#a07a48'}),'weeping',.97);man(-3.45,-.5,.95,m({sash:N.col}),'comfort');
      man(2.5,-.7,-.7,m({sash:N.col}),'weeping');man(3.5,-.35,-.85,m({hair:'#5a3c26'}),'bowed');
      dame(1.35,.15,-2.25,d({hair:'#6b4a2e'}),'kneeling',.97);man(-1.2,.25,2.35,m({hair:'#ece7db'}),'kneeling');
      man(-2.9,1.25,1.25,m({hair:'#ece7db'}),'hands');dame(2.75,1.3,-1.25,d({hair:'#3a2a20'}),'bowed')}
    else{const m=(c,l,v,o)=>gent(c,l,v,o),d=(gown,petti,hair)=>({gown,petti,trim:'#e8c050',hair});
      // the ruler before the throne, in robe and crown
      const rz=Z+1.72,ry=.37;place(0,rz,0,()=>{const robe=rgb(grief?'#222':N.name==='Austria'?'#a3212b':N.col),fur=rgb('#f6f1e6');
        if(R.female)lady({gown:R.gown||'#d9d4c6',petti:'#f3ead2',trim:'#e8c050',hair:'#a5814f',crown:1},COURT.reign());else person({...gent(R.coat||K.coat,R.trim||'#d9b45a','#f3ead2',{sash:R.sash,br:'#f3ead2'}),crown:1},taller(COURT.reign(),'stand'));extras(COURT.reign());
        loft([[1.5,.2,.13],[1.3,.27,.17],[.8,.36,.24],[.3,.5,.34],[.02,.62,.44]].map(([y,a,b])=>({c:[0,y,-.06-(1.5-y)*.12],u:[a,0,0],v:[0,0,b]})),robe,14,Math.PI/2+1.05,Math.PI*2.5-1.05);for(const s of[-1,1])path([[s*.1,1.5,.1],[s*.19,1.3,.1],[s*.27,.8,.1],[s*.4,.3,.08],[s*.52,.04,.05]],[.055,.06,.06,.065,.07],fur,7);loft([{c:[0,1.53,-.02],u:[.15,0,0],v:[0,0,.12]},{c:[0,1.42,-.02],u:[.3,0,0],v:[0,0,.2]}],fur,14);for(let i=0;i<7;i++){const a=Math.PI*(.15+i*.28);ell([Math.cos(a)*.255,1.445,-.02+Math.sin(a)*.18],[.012,.028,.012],rgb('#1c1a1c'),5)}},.4,ry,1.08);
      man(-2.15,-1.9,.3,guard,'present');man(2.15,-1.9,-.3,guard,'present');
      dame(-3.3,-1.6,.5,d('#3f6f8f','#dfe8ee','#a07a48'),'clap',.97);man(3.35,-1.6,-.5,m('#6a3a7a','#e8c050','#efe3c6'),'hatUp');man(-1.5,-1.15,.45,m('#2f6a4a','#e8c050','#f2e6c8',{hair:'#6b4a2e'}),'cheer');dame(1.5,-1.1,-.45,d('#c98aa0','#f6e6e6','#ece7db'),'cheer',.97);
      man(-2.55,-.65,.8,m(K.coat,K.lapel,K.vest,{sash:N.col2}),'hatUp');dame(-3.6,-.35,.95,d('#b8862f','#f6ead0','#5a3c26'),'toast',.97);man(2.55,-.6,-.8,m('#8c2f2a','#e8c050','#efe3c6'),'toast');man(3.6,-.3,-.95,m(K.coat,K.lapel,K.vest,{hair:'#5a3c26'}),'cheer');
      man(-1.55,.55,2.45,m('#4a5f8c','#e8c050','#efe3c6'),'cheer');dame(1.75,.6,-2.4,d('#4f8a6a','#eef3e6','#8d6a45'),'clap',.97);
      dame(-2.8,1.25,1.5,d('#a5404e','#f6e0d8','#ece7db'),'cheer');man(2.8,1.3,-1.5,m('#3a3f5c','#e8c050','#e6d2a0'),'hatUp')}
  });return{lights,PX:1.27,PH:1.62,PY:4.6,Z:-3.52,project}}
// The picture is kept for the page: a canvas, where the painting hangs (in hundredths) and where the candles burn.
const halls=new Map();
function court(mood,N){
  const id=mood+N.name+(N.ruler?.n||'');if(halls.has(id))return halls.get(id);if(!start())return null;const old=FINE;let mesh,info;FINE=true;
  try{vn=0;xf=null;info=courtMesh(mood,N);mesh=V.slice(0,vn)}finally{FINE=old;xf=null;if(V.length>6e5)V=new Float32Array(600000)}
  const W=960,H=744,S=Math.min(2,4096/W),GW=W*S,GH=H*S,ppm=H/7.35,top=6.3;glc.width=Math.max(glc.width,GW);glc.height=Math.max(glc.height,GH);const w=glc.width,h=glc.height;
  gl.viewport(0,0,w,h);gl.clearColor(.05,.04,.05,1);gl.disable(gl.SCISSOR_TEST);gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4f(prog.u.view,1,0,0,0);gl.uniform2f(prog.u.yaw,1,0);gl.uniform1f(prog.u.flat_,0);gl.uniform4f(prog.u.cell,W/2*S/w*2-1,1-top*ppm*S/h*2,ppm*S*2/w,ppm*S*2/h);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,mesh.length/10);gl.uniform4f(prog.u.view,CE,SE,0,0);
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(glc,0,0,GW,GH,0,0,W,H);glc.width=glc.height=256;
  const px=p=>[W/2+p[0]*ppm,(top-p[1])*ppm],grief=mood==='grief',lights=info.lights.map(px),wash=(r,x,y,cols,op)=>{const q=g.createRadialGradient(x,y,0,x,y,r);cols.forEach((k,i)=>q.addColorStop(i/(cols.length-1),k));g.globalCompositeOperation=op;g.fillStyle=q;g.fillRect(0,0,W,H)};
  if(grief){g.globalCompositeOperation='multiply';g.fillStyle='#c3c6d8';g.fillRect(0,0,W,H);wash(W*.78,W/2,H*.55,['#ffffff','#dddbe4','#5c5c70'],'multiply');for(const s of[-1,1]){const x=W/2+s*W*.315;g.globalCompositeOperation='screen';for(let k=1;k<=5;k++){const e=k*14,q=g.createLinearGradient(x,H*.1,x-s*W*.1,H*.95);q.addColorStop(0,'rgba(120,150,205,0)');q.addColorStop(.25,'rgba(120,150,205,.055)');q.addColorStop(1,'rgba(120,150,205,0)');g.fillStyle=q;g.beginPath();g.moveTo(x-e,H*.1);g.lineTo(x+e,H*.1);g.lineTo(x-s*90+e*1.9,H);g.lineTo(x-s*90-e*1.9,H);g.fill()}}for(const [x,y]of lights)wash(W*.2,x,y,['rgba(255,196,104,.4)','rgba(255,160,76,.17)','rgba(255,140,40,0)'],'screen')}
  else{wash(W*.8,W/2,H*.42,['#fff6df','#ffe9bd','#a5714a'],'multiply');for(const s of[-1,1])wash(W*.3,W/2+s*W*.32,H*.36,['rgba(255,226,150,.55)','rgba(255,206,120,.16)','rgba(255,200,110,0)'],'screen');for(const [x,y]of lights)wash(W*.05,x,y,['rgba(255,240,190,.95)','rgba(255,200,110,.25)','rgba(255,190,90,0)'],'screen')}
  g.globalCompositeOperation='source-over';
  const a=px(info.project([-info.PX,info.PY+info.PH,info.Z])),b=px(info.project([info.PX,info.PY-info.PH,info.Z])),out={src:c.toDataURL('image/jpeg',.88),box:[a[0]/W*100,a[1]/H*100,(b[0]-a[0])/W*100,(b[1]-a[1])/H*100],lights:lights.map(([x,y])=>[x/W*100,y/H*100])};
  if(halls.size>3)halls.delete(halls.keys().next().value);halls.set(id,out);return out}
// Buildings share one scale with the troops, a little compressed so towns stay readable.
function house(c,h,px,py,s,pose){if(!start())return false;const sh=sheet('@'+h.kind+(BV?.o?.winter?'*':''),pose||(h.gone?'rubble':h.hit?'ruin':'whole'),h.yaw||0,NOBODY,h.v||0,0,true);if(!sh)return false;blit(c,sh,0,px,py,UNITS*s/PPM*(h.k||1));return true}
// A campaign building as a picture of the asked width, shrunk in steps so it stays crisp on a small map.
const stamps=new Map();
function site(kind,N,w,snow=false){if(snow)kind+='*';w=Math.max(8,Math.round(w));const id=kind+'|'+N.name+'|'+w;let c=stamps.get(id);if(c)return c;if(!start())return null;const src=sheet('@~'+kind,'whole',0,N,0,0,true);if(!src)return null;
  let from=src.c,fw=src.cw,fh=src.ch;while(fw>w*2){const d=document.createElement('canvas');d.width=Math.ceil(fw/2);d.height=Math.ceil(fh/2);const g=d.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(from,0,0,fw,fh,0,0,d.width,d.height);from=d;fw=d.width;fh=d.height}
  c=document.createElement('canvas');c.width=w;c.height=Math.round(w*src.ch/src.cw);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(from,0,0,fw,fh,0,0,c.width,c.height);c.ax=.5;c.ay=src.ay/src.ch;if(stamps.size>260)stamps.clear();stamps.set(id,c);return c}
// Horses, limbers, wagons, loose wheels and wrecks: one picture at a place on the field, looking along (fx,fy).
function piece(c,key,pose,o,f,N,px,py,s,colour=0,v=0){if(dead||!start())return false;const sh=sheet(key,pose,dirOf(o,turn(o,Math.atan2(o.fx,o.fy),frameDt)),key==='draft'?NOBODY:N,v,colour);if(!sh)return false;const n=FRAMES[pose];blit(c,sh,sh.n===n?f:0,px,py+3*s,UNITS*s/PPM);return true}
return{court,piece,ready,prepare,house,site,draw,drawFall,drawPlunge,drawDead,begin,remember,sheet,blit,start,clear(){sheets.clear();bytes=0},get size(){return sheets.size},get mb(){return Math.round(bytes/1e6)},get todo(){return plan?plan.first.length+'/'+plan.later.length:''},FRAMES,build,CELL,PPM}
})();
