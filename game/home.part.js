// ============ The home page comes alive: drifting smoke, far musket flashes, two flags in the wind ============
// Called from: showHome and the resize listener (homeLife). Stops by itself when the home page closes, and never starts when the device asks for less motion.
// All places are in pixels of the painting (940 x 1673), so they stay put at every screen size.
const HOME_FLAGS=[{x0:755,x1:868,end:836,y0:470,top:503,bot:594,y1:622,amp:5.2,wave:74,pace:2.5},{x0:130,x1:0,end:0,y0:196,top:240,bot:492,y1:520,amp:7,wave:190,pace:1.35}];
// What stands behind the near soldiers: smoke shows only here.
const HOME_FAR=[[134,300],[134,462],[176,470],[206,440],[196,560],[262,575],[340,540],[330,590],[446,578],[380,650],[478,640],[470,676],[560,672],[640,694],[640,752],[716,790],[728,716],[766,722],[772,800],[816,790],[828,706],[884,700],[940,712],[940,300]];
// Places where the painter put smoke: x, y and radius. Soft round pieces of that very smoke roll on over it.
const HOME_SMOKE=[[178,398,34],[252,448,42],[154,374,24],[322,478,44],[232,418,32],[290,498,36],[392,548,34],[456,572,42],[520,590,38],[628,598,34],[742,446,42],[884,552,46],[915,520,40],[742,672,32],[806,742,44]];
let homeRun=0,homeMask=null,homePuff=null,homeBits=null;
function homeView(){const W=Math.max(1,innerWidth),H=Math.max(1,innerHeight),iw=HOME_PAINTING.naturalWidth,ih=HOME_PAINTING.naturalHeight,k=iw/940,s=Math.max(W/iw,H/ih)*k;return{W,H,k,s,x:(W-940*s)/2,y:(H-ih/k*s)*homeRise(W,H)}}
// The cloth is cut into narrow strips; each rides up and down on a wave that grows away from the pole. The air above and below gives way, so no edge shows.
function homeFlag(g,q,f,T){const{k,s}=q,len=Math.abs(f.end-f.x0),X=x=>q.x+x*s,Y=y=>q.y+y*s;
  if(X(Math.max(f.x0,f.x1))<0||X(Math.min(f.x0,f.x1))>q.W)return;
  // Whole device pixels, so that the repainted patch meets the picture without a seam.
  const r=g.canvas.width/q.W,lo=v=>Math.floor(v*r)/r,hi=v=>Math.ceil(v*r)/r,bx=lo(X(Math.min(f.x0,f.x1))),bw=hi(X(Math.max(f.x0,f.x1)))-bx,by=lo(Y(f.y0)),bh=hi(Y(f.y1))-by;
  g.save();g.beginPath();g.rect(bx,by,bw,bh);g.clip();g.drawImage(HOME_PAINTING,(bx-q.x)/s*k,(by-q.y)/s*k,bw/s*k,bh/s*k,bx,by,bw,bh);
  const sw=2/r,n=Math.round(bw/sw);for(let i=0;i<n;i++){const dx=bx+i*sw,d=Math.abs((dx+sw/2-q.x)/s-f.x0),u=d/len,fade=u<=1?1:Math.max(0,1-(d-len)/Math.max(1,Math.abs(f.x1-f.end))),a=f.amp*Math.pow(Math.min(1,u),1.25)*fade,y=a*(Math.sin(d/f.wave*6.283-T*f.pace)+.35*Math.sin(d/f.wave*10.7-T*f.pace*1.7+1)),xa=(dx-q.x)/s;
    const cut=(s0,s1,d0,d1)=>g.drawImage(HOME_PAINTING,xa*k,s0*k,sw/s*k,(s1-s0)*k,dx,Y(d0),sw,(d1-d0)*s+.5);
    cut(f.y0,f.top,f.y0,f.top+y);cut(f.top,f.bot,f.top+y,f.bot+y);cut(f.bot,f.y1,f.bot+y,f.y1)}
  homeShade(g,q.W,q.H);g.restore()}
function homeShade(g,W,H){const a=g.createLinearGradient(0,0,0,H);a.addColorStop(0,'rgba(7,10,13,.28)');a.addColorStop(.45,'rgba(7,10,13,0)');a.addColorStop(.72,'rgba(7,10,13,.15)');a.addColorStop(1,'rgba(7,10,13,.6)');g.fillStyle=a;g.fillRect(0,0,W,H)}
function homeStamps(w,h,q){
  if(!homePuff){homePuff=document.createElement('canvas');homePuff.width=homePuff.height=96;const g=homePuff.getContext('2d');if(SMOKE_STAMP)for(let i=0;i<3;i++)g.drawImage(SMOKE_STAMP,0,0,96,96);g.globalCompositeOperation='source-atop';const a=g.createLinearGradient(20,10,76,90);a.addColorStop(0,'rgba(236,190,160,.9)');a.addColorStop(1,'rgba(150,118,122,.9)');g.fillStyle=a;g.fillRect(0,0,96,96)}
  if(!homeBits)homeBits=HOME_SMOKE.map(([x,y,R])=>{const c=document.createElement('canvas'),n=c.width=c.height=Math.ceil(R*2),g=c.getContext('2d');g.drawImage(HOME_PAINTING,(x-R)*q.k,(y-R)*q.k,R*2*q.k,R*2*q.k,0,0,n,n);g.globalCompositeOperation='destination-in';const a=g.createRadialGradient(R,R,0,R,R,R);a.addColorStop(0,'rgba(0,0,0,1)');a.addColorStop(.45,'rgba(0,0,0,.85)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(0,0,n,n);return c});
  // Drawn small and stretched, the mask gets a soft edge.
  const m=homeMask=document.createElement('canvas');m.width=Math.max(1,Math.round(w/5));m.height=Math.max(1,Math.round(h/5));const g=m.getContext('2d');g.scale(m.width/q.W,m.height/q.H);g.beginPath();HOME_FAR.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](q.x+x*q.s,q.y+y*q.s));g.fill()}
function homeLife(){const id=++homeRun,fx=$('homefx');if(!fx||typeof requestAnimationFrame!=='function'||!fx.getContext)return;
  const clear=()=>{const g=fx.getContext('2d');g?.clearRect?.(0,0,fx.width,fx.height)};clear();if(reducedMotion()||!HOME_PAINTING?.naturalWidth)return;
  const q=homeView(),w=fx.width=Math.round(q.W),h=fx.height=Math.round(q.H);homeStamps(w,h,q);const g=fx.getContext('2d'),base=$('homecv').getContext('2d'),X=x=>q.x+x*q.s,Y=y=>q.y+y*q.s,puffs=[],shots=[];let last=0,T=0,next=1.2;
  const top=Math.max(0,Math.floor(Y(300))),high=Math.min(h,Math.ceil(Y(840)))-top;
  const frame=now=>{if(id!==homeRun||$('home').hidden)return;requestAnimationFrame(frame);if(now-last<40||document.hidden)return;const dt=Math.min(.1,(now-last)/1000);last=now;T+=dt;
    for(const f of HOME_FLAGS)homeFlag(base,q,f,T);
    // A volley ripples along one of the far lines, and every shot leaves its own puff.
    if(T>next){next=T+1.8+Math.random()*2.4;const red=Math.random()<.68,n=red?7+Math.random()*7|0:4+Math.random()*3|0,x=red?545+Math.random()*120:262,len=red?230:120;for(let i=0;i<n;i++){const u=(i+Math.random()*.7)/n;shots.push({x:x+len*u,y:red?638+u*16+Math.random()*5:583+u*12+Math.random()*4,t:T+u*.55+Math.random()*.12,r:red?5+u*3:3.6,left:red})}}
    g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,top,w,high);
    // Standing smoke rolls slowly up and to the right, and thins out.
    for(const[i,[x,y,R]]of HOME_SMOKE.entries())for(let j=0;j<3;j++){const u=(T/(8.5+i%4*1.3)+j/3+i*.29)%1,r=R*(.92+.55*u)*q.s,e=Math.sin(Math.PI*u);g.globalAlpha=.8*e*e;g.drawImage(homeBits[i],X(x+R*(.95*u-.3)+Math.sin(T*.4+i*2+j)*3)-r,Y(y-R*(.85*u-.2))-r,r*2,r*2)}
    for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.l+=dt;const u=p.l/p.max;if(u>=1){puffs.splice(i,1);continue}const r=(5+26*Math.sqrt(u))*q.s;g.globalAlpha=.62*(1-u)*Math.min(1,u*14);g.drawImage(homePuff,X(p.x+p.dx*Math.sqrt(u)+18*u*u)-r,Y(p.y-26*u)-r*.8,r*2,r*1.6)}
    g.globalCompositeOperation='lighter';
    for(let i=shots.length-1;i>=0;i--){const p=shots[i],d=T-p.t;if(d<0)continue;if(!p.lit){p.lit=true;if(puffs.length<40)puffs.push({x:p.x+(p.left?-5:5),y:p.y,dx:p.left?-20:16,l:0,max:3.4+Math.random()*2})}if(d>.2){shots.splice(i,1);continue}
      const r=p.r*q.s*(1+d*3),x=X(p.x),y=Y(p.y),f=g.createRadialGradient(x,y,0,x,y,r*2.1);f.addColorStop(0,'rgba(255,244,205,1)');f.addColorStop(.25,'rgba(255,196,96,.85)');f.addColorStop(1,'rgba(255,120,30,0)');g.globalAlpha=1-d/.22;g.fillStyle=f;g.fillRect(x-r*2.2,y-r*2.2,r*4.4,r*4.4)}
    g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.save();g.beginPath();g.rect(0,top,w,high);g.clip();g.drawImage(homeMask,0,0,w,h);g.restore();g.globalCompositeOperation='source-over'};
  requestAnimationFrame(frame)}
