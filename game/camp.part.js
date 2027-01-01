// ============ The besiegers' camp, burnt timber and torn colours ============
// Lives inside M3D. Called from: building (one line) and flagMesh (one line). FLAGTEAR is set in build0.
let FLAGTEAR=0;
const CAMP3={
  // A soldiers' tent: ridge along x like the houses, grey-white canvas, one flap tied back, guy ropes and pegs.
  tent(v,r,tint){const X=1.15,Z=1.15,H=1.75,C=()=>tint(v%2?'#cfc4a6':'#ddd3b8',.08),n=5;
    for(const s of[1,-1])for(let i=0;i<n;i++)for(let j=0;j<3;j++){const x0=-X+2*X*i/n,x1=-X+2*X*(i+1)/n,y0=j/3,y1=(j+1)/3,sag=q=>.1*Math.sin(Math.PI*q);face([x0,H*y0,s*(Z*(1-y0)-sag(y0))],[x1,H*y0,s*(Z*(1-y0)-sag(y0))],[x1,H*y1,s*(Z*(1-y1)-sag(y1))],[x0,H*y1,s*(Z*(1-y1)-sag(y1))],C())}
    for(const sx of[1,-1]){const g=C(),dark=rgb('#2a2118');for(const q of[[sx*X,0,-Z],[sx*X,0,Z],[sx*X,H,0]])put(q,[sx,0,0],g);for(const q of[[sx*X*1.012,0,-.34],[sx*X*1.012,0,.34],[sx*X*1.012,H*.74,0]])put(q,[sx,0,0],dark);face([sx*X*1.02,0,.34],[sx*(X+.22),0,.75],[sx*(X+.06),H*.5,.3],[sx*X*1.02,H*.74,0],C());rod([sx*X,0,0],[sx*X,H+.12,0],.03,WOOD)}
    limb([-X-.06,H+.02,0],[X+.06,H+.02,0],.035,.035,tint('#b9ab88'),5);for(const sx of[1,-1])for(const sz of[1,-1]){limb([sx*X*.9,H*.36,sz*Z*.68],[sx*X*1.05,.02,sz*(Z+.5)],.008,.008,rgb('#b7a67e'),4);limb([sx*X*1.05,0,sz*(Z+.5)],[sx*X*1.05,.14,sz*(Z+.52)],.018,.012,WOOD,4)}},
  // Cooking fire: a ring of stones, crossed logs, a kettle on three poles, a log to sit on.
  campfire(v,r,tint){for(let i=0;i<11;i++){const a=TAU*i/11;ell([Math.cos(a)*.52,.07,Math.sin(a)*.52],[.11,.09,.1],tint('#85806f',.3),6)}
    loft([{c:[0,.03,0],u:[.46,0,0],v:[0,0,.46]},{c:[0,.06,0],u:[.02,0,0],v:[0,0,.02]}],rgb('#3a1c0e'),12);for(let i=0;i<5;i++){const a=i*1.3;limb([Math.cos(a)*.42,.06,Math.sin(a)*.42],[-Math.cos(a)*.1,.3,-Math.sin(a)*.1],.06,.045,rgb(i%2?'#2a1b12':'#4b2c18'),6)}
    if(!(v%2)){for(let i=0;i<3;i++){const a=TAU*i/3+.4;limb([Math.cos(a)*.78,0,Math.sin(a)*.78],[0,1.42,0],.026,.02,WOOD,5)}rod([0,1.4,0],[0,.86,0],.009,IRON);ell([0,.72,0],[.17,.15,.17],IRON,8);limb([0,.82,0],[0,.85,0],.15,.15,IRON,8)}
    limb([-1.05,.13,.75],[.25,.13,1.15],.13,.12,tint('#6b4a2c'),7);limb([.95,.12,-.7],[1.2,.12,.35],.12,.11,tint('#6b4a2c'),7)},
  // What fire leaves of a stretch of palisade: black posts at all angles, some with pale wood where they broke.
  charred(v,r,tint){loft([[0,1.5],[.12,1.25],[.28,.6],[.34,.05]].map(([y,k])=>({c:[0,y,0],u:[k*1.25,0,0],v:[0,0,k*.7],col:tint('#4a4540',.2)})),'',13);
    for(let i=0;i<15;i++){const a=r()*TAU,l=.7+r()*1.3,x=(r()-.5)*3,z=(r()-.5)*1.5,up=.15+r()*r()*.9,c=tint(i%4===0?'#3d2c20':'#211a16',.3),e=[x+Math.cos(a)*l,up,z+Math.sin(a)*l*.6];limb([x,.11,z],e,.115,.1,c,6);if(i%3===0)limb(e,add(e,mul(norm(sub(e,[x,.11,z])),.12)),.085,.02,tint('#b58850'),6)}
    for(const x of[-1.6,-1.15,1.2,1.65]){const h=.5+r()*.9;limb([x,0,-.1],[x+(r()-.5)*.2,h,-.1],.16,.14,tint('#2a201a',.3),7);limb([x,h,-.1],[x+.02,h+.28,-.1],.1,.015,tint('#17120f'),5)}},
  // Wicker baskets filled with earth, and a few stakes: cover for the siege guns.
  gabions(v,r,tint){for(let i=0;i<4;i++){const x=(i-1.5)*.92,z=i%2*.12;loft([[0,.4],[.5,.45],[1,.41]].map(([k,q])=>({c:[x,k*.95,z],u:[q,0,0],v:[0,0,q]})),tint('#8d6e44',.2),10);for(let k=0;k<4;k++)loft([{c:[x,.12+k*.23,z],u:[.45,0,0],v:[0,0,.45]},{c:[x,.17+k*.23,z],u:[.455,0,0],v:[0,0,.455]}],tint('#6b5030',.2),10);ell([x,.95,z],[.38,.12,.38],tint('#6a5a3c',.2),8)}}};
// Colours that have been through fire: the fly end in rags, holes, powder stains. Level 1 to 3.
const tearHash=(i,j)=>{const x=Math.sin(i*41.7+j*289.3)*9631.7;return x-Math.floor(x)};
function tornFlagMesh(top,u,yaw,N,T){const w=1.25,h=1.02,cols=18,rows=11,tex=flagPixels(N),wind=[Math.cos(yaw),0,Math.sin(yaw)],side=[-wind[2],0,wind[0]],
    at=(i,j)=>{const x=i/cols,y=j/rows,b=Math.sin(x*6.2-u*TAU+y*.9)*.12*x+(T>1?Math.sin(x*11+y*7-u*TAU*2)*.02*x*T:0),sag=-.16*x*x*(1+.18*T);return add(top,add(mul(wind,x*w*.96),add(mul(side,b),[0,-y*h+sag+Math.sin(x*5-u*TAU)*.025*x,0])))},
    holes=[[.62,.34,.1],[.36,.7,.085],[.8,.72,.12],[.5,.18,.07],[.24,.4,.06]].slice(0,T*2-1);
  for(let j=0;j<rows;j++){const end=cols*(1-[0,.1,.2,.34][T]*(.25+tearHash(j,T)*1.1)*(j%3===1?1.25:.8));
    for(let i=0;i<cols;i++){if(i+.5>end)continue;const x=(i+.5)/cols,y=(j+.5)/rows,near=Math.min(9,...holes.map(([a,b,r])=>Math.hypot((x-a),(y-b)*.85)/(r*(.8+T*.14))));if(near<1)continue;if(T>2&&j>rows-3&&tearHash(i>>1,5)<.55)continue;
      const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1),k=(Math.min(29,Math.floor(x*30))+Math.min(17,Math.floor(y*18))*30)*4,m=(1-.07*T)*(near<1.5?.55:1)*(i+1.5>end?.72:1)*(1-.1*tearHash(i,j)),col=[tex[k]/255*m,tex[k+1]/255*m*.985,tex[k+2]/255*m*.95,0],q=norm(cross(sub(b,a),sub(d,a))),nn=q[2]*Math.cos(yaw)-q[0]*Math.sin(yaw)<0?mul(q,-1):q;for(const s of[a,b,c,a,c,d])put(s,nn,col)}}}
// The flag a bearer shows. A sheet that is still to be drawn is asked for, and the last one stays up meanwhile.
function flagTear(m,key,pose,dir,N,hurt,T){T=Math.max(m.tear3||0,T);if(T&&T!==m.tear3){const id=key+'|'+N.name+'|'+hurt+'|'+pose+'|'+dir+'|'+T;if(!sheets.has(id)){if(want.size<60&&!want.has(id))want.set(id,[key,pose,dir,N,T,hurt]);return m.tear3||0}}return m.tear3=T}
