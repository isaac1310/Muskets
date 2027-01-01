// ============ Rangers, and how men of the woods hide and run ============
// Militia who have seen enough fighting: a short forest-green jacket over a linen shirt, brown leather leggings, the dark cocked hat with a sprig
// of green, powder horn across the chest, hatchet in the belt. Collar and cuffs carry the colour of their crown.
// The rules say who is one: r.look='ranger' on a militia unit (r.ranger=true works too).
// Hiding and running are shared with plain militia: r.hidden, r.fallT. Lives inside M3D, after the warriors, whose poses it borrows.
// Called from: outfit, person (three places), props, build0, modelOf, draw and prepare.
const WOODS=new Set(['mil','ranger']),WILD=/^(war|lurk|trail)/,isRanger=r=>r.look==='ranger'||r.ranger&&r.type==='mil';
const RGREEN='#2f5a36',BUCKSKIN=rgb('#8a5f35',.05),LEAF=[rgb('#6fa044'),rgb('#4f8436'),rgb('#8dbb58')];
const rangerOutfit=(base,N)=>({...base,mil:true,rng:true,hat:'tri',coat:RGREEN,vest:'#efe7d4',breech:'#70492a',legs:'#855a33',neck:'#efe7d4',short:.5,belts:false,side:deep(N.col)});
// Everything he wears over the jacket.
function rangerKit(g,p,{at,right,t,fwd}){const ring=(y,rx,rz)=>({c:at(0,y,0),u:mul(right,rx),v:mul(fwd,rz)});
  limb(at(-.07,.5,-.005),at(.07,.5,-.005),.07,.07,g.side,7);for(const s of[1,-1])path([at(s*.075,.47,.1),at(s*.06,.38,.15)],[.034,.016],g.side,5);
  loft([ring(-.045,.196,.152),ring(.02,.186,.142)],LEATHER,11);ell(at(.02,-.012,.155),[.03,.03,.012],BRASS,6);
  // horn on the chest, its strap over the left shoulder; the pouch under the right arm
  path([at(.15,.5,.02),at(.07,.36,.14),at(-.06,.16,.165),at(-.19,-.02,.06)],.021,BUCKSKIN,5);path([at(.15,.5,-.02),at(.04,.32,-.14),at(-.12,.08,-.14),at(-.19,-.02,-.03)],.021,BUCKSKIN,5);
  path([at(.1,.25,.175),at(.0,.16,.2),at(-.1,.15,.19),at(-.17,.2,.165)],[.016,.036,.05,.052],HORNC,8);ell(at(-.185,.215,.16),[.03,.05,.045],DARKWOOD,6);
  {const c=at(-.215,-.12,.0);limb(add(c,mul(fwd,-.08)),add(c,mul(fwd,.08)),.08,.08,rgb('#5b3b22'),7,.65)}
  if(!p.hawk)tomahawk(at(.1,-.3,-.17),norm(add(mul(t,1),mul(right,.3))),.33)}
// The fringe down the outside of a legging.
function rangerLeg(k,a,s){for(let i=0;i<5;i++){const b=mix(k,a,.06+i*.19);face(add(b,[s*.085,0,.01]),add(mix(k,a,.06+i*.19+.15),[s*.08,0,.01]),add(mix(k,a,.06+i*.19+.17),[s*.125,-.03,-.02]),add(b,[s*.13,-.03,-.02]),BUCKSKIN)}limb(mix(k,a,.04),mix(k,a,.12),.098,.096,LEATHER,7)}
function sprig(){const b=[.108,.1,.05];for(let i=0;i<7;i++){const q=i/6,e=add(b,[.02+.035*Math.sin(i*2.1),.05+q*.19,-.02-q*.07+.03*Math.cos(i*2.6)]);limb(i?add(b,[.01,.03+q*.14,-.02-q*.05]):b,e,.008,.006,LEAF[1],3);ell(e,[.034,.046,.022],LEAF[i%3],6)}}
Object.assign(POSE,{
  // A fast, low run with the musket at the trail. 1 looks back over the shoulder.
  trailrun:(u,v)=>{const a=step(u,.58,.4,.32),b=step(u+.5,.58,.4,.32),s=Math.sin(u*TAU),c=Math.cos(u*TAU);return{hip:[.014*s,.84+.06*Math.cos(u*TAU*2+.6),0],lean:.36,twist:.14*s,fl:[.08,a[1],a[0]-.06],fr:[-.08,b[1],b[0]-.06],toe:q=>(q>0?a:b)[1]>.08?-.6:.1,hl:[.3,1.06+.07*s,.12-.27*c],hr:[-.28,.82+.03*s,.06+.09*c],elbow:[[.7,-.5,-.7],[-.7,-.3,-.7]],headPitch:v?-.1:-.3,headYaw:v?1.15:.1*s,gun:[[-.3,.72+.03*s,-.52+.09*c],[-.25,.96+.03*s,.72+.09*c]],swing:.09*s,flare:.12}}});
FRAMES.trailrun=PPM0<40?10:12;
function wildBuild(g,pose,u,v,yaw,N){const p=POSE[pose](u,v),go=()=>{person(g,p);props(g,{...p,brush:0},u,yaw,N)};
  if(p.lay)withXf((q,w)=>{const r=pitch(1.5,[0,.1,0])(q,w);return w?add(r,[0,.05,-.95]):r},go);else go();if(p.brush)brush(p.brush)}
// The picture for a man of the woods, or nothing when the ordinary drill will do.
function woodsPose(m,r,key,T,o){const{h,moving,fleeing,run,since,dist,idle}=o,ranger=key==='ranger',low=h<.5?1:0;
  if(fleeing)return null;
  if(moving&&r.fallT)return{pose:'trailrun',f:Math.floor(dist*FRAMES.trailrun/15),v:h>.62?1:0};
  if(r.hidden)return moving?{pose:'warwalk',f:Math.floor(dist*FRAMES.warwalk/14),v:0}:{pose:'lurk',f:idle(4,2),v:h<.34?1:h>.86?2:0};
  if(!ranger||r.wallPost!=null||m.post||hiding(r))return null;
  if(r.melee)return{pose:'warfight',f:Math.floor(T*(10+h*4)+h*10),v:0};
  if(run)return{pose:'warrush',f:Math.floor(dist*FRAMES.warrush/15),v:0};
  if(moving)return{pose:'warwalk',f:Math.floor(dist*FRAMES.warwalk/14),v:0};
  if(m.shotT!=null&&T<m.shotT&&m.shotT-T<.6)return{pose:'warfire',f:m.shotT-T>.48?0:m.shotT-T>.38?1:2,v:low};
  if(since<.6)return{pose:'warfire',f:since<.1?3:since<.22?4:since<.45?2:5,v:low};
  if(r.reload>0&&since<30){const q=(since-.6-h*.25)/Math.max(1,o.reload*(.86+h*.14)-.85);if(q<1)return low?{pose:'warload',f:Math.max(0,Math.min(7,Math.floor(q*8))),v:0}:null}
  return r.lastShot3||m.shotT!=null?null:{pose:'warstand',f:idle(6),v:h>.55?1:0}}
function woodsPlan(a,key,face,sides,away,forest){if(key==='mil'){if(forest)a('later','lurk',[face],[0,1]);a('later','trailrun',[away],[0,1]);return}
  a('first','warwalk',[face]);a('first','warstand',[face],[0,1]);if(forest)a('first','lurk',[face],[0,1]);a('soon','warfire',[face],[0,1]);a('soon','warload',[face]);a('soon','warrush',[face]);a('soon','trailrun',[away],[0,1]);a('later','warfight',[face,...sides]);a('later','warrush',sides)}
