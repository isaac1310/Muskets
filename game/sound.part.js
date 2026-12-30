/* ============ sound bank: battlefield recordings computed once on the device, no downloaded files ============
   Each voice is modelled from its parts (crack, powder body, chest thump, rolling tail; hooves; steel; throats),
   then replayed with pitch, distance and position changes. Until the bank is ready the live synthesizer plays. */
const SOUND_RATE=32000;
const bandpass=(fc,q)=>{const w=2*Math.PI*Math.min(fc,SOUND_RATE*.45)/SOUND_RATE,al=Math.sin(w)/(2*q),a0=1+al,b=al/a0,a1=-2*Math.cos(w)/a0,a2=(1-al)/a0;let x1=0,x2=0,y1=0,y2=0;return x=>{const y=b*(x-x2)-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;return y}};
const onePole=fc=>1-Math.exp(-2*Math.PI*fc/SOUND_RATE);
const white=()=>Math.random()*2-1;
// Gunpowder: a bright crack over a body whose brightness collapses, a falling chest thump and a rolling tail.
function gunVoice(d,{lag=0,crack,crackDecay,bright,brightDecay,floor,body,bodyDecay,f0,f1,fDecay,thump,thumpDecay,tail,tailFc,tailDecay,drive}){
  let a=0,b=0,c=0,e=0,ph=0,mod=.6,aim=.6;
  for(let i=0;i<d.length;i++){const t=i/SOUND_RATE-lag,n=white();
    if(t<0){a+=.5*(n-a);d[i]=(n-a)*.09*(1+t/lag);continue}
    const k=onePole(floor+bright*Math.exp(-t*brightDecay));a+=k*(n-a);b+=k*(a-b);
    if(i%1400===0)aim=.35+Math.random()*.65;mod+=(aim-mod)*.0012;c+=onePole(tailFc)*(n-c);e+=onePole(tailFc)*(c-e);
    ph+=2*Math.PI*(f1+(f0-f1)*Math.exp(-t*fDecay))/SOUND_RATE;
    d[i]=Math.tanh(drive*((n-a)*crack*Math.exp(-t*crackDecay)+b*body*Math.exp(-t*bodyDecay)+Math.sin(ph)*thump*Math.exp(-t*thumpDecay)+e*tail*mod*(1-Math.exp(-t*30))*Math.exp(-t*tailDecay)))}
}
// A flintlock heard from its lock to the far hedge: flint and pan, the sharp muzzle blast, a hollow bark
// from the barrel, a chest thump, the shot slapping back from trees, then smoke-dull thunder.
function musketVoice(d,at,gain,close,slaps=1){
  const o=Math.floor(at*SOUND_RATE),lock=close>.9?.034+Math.random()*.024:0,hard=.85+Math.random()*.3,br=close*(4300+Math.random()*1500)+(1-close)*900,f0=(118+Math.random()*30),
    bark=[bandpass(215+Math.random()*60,2.6),bandpass(430+Math.random()*110,3),bandpass(900+Math.random()*260,3)],echo=[[.083+Math.random()*.03,.3],[.15+Math.random()*.04,.2],[.27+Math.random()*.06,.13]].map(([t,g])=>({t,g:g*slaps,l:0,k:onePole(950-t*1700)}));
  let a=0,b=0,c=0,e=0,ph=0,m=.6,aim=.6;const N=Math.min(d.length-o,Math.floor(SOUND_RATE*(slaps<1?.5:1.5)));
  for(let i=0;i<N;i++){const T=i/SOUND_RATE,t=T-lock,n=white();let x=0;
    if(lock&&T<.2){x+=n*.34*Math.exp(-T*900)+(Math.sin(T*24500)+Math.sin(T*17100))*.07*Math.exp(-T*420);if(t<0){a+=.45*(n-a);x+=(n-a)*.13*Math.min(1,T*90)}}
    if(t>=0){const k=onePole(330+br*Math.exp(-t*34));a+=k*(n-a);b+=k*(a-b);
      const blast=t<.0024?Math.sin(t/.0024*6.283)*2.1*close*hard:0,edge=(n-a)*.8*close*Math.exp(-t*250),body=b*(4.6*Math.exp(-t*17)+1.9*Math.exp(-t*5.6));
      let hollow=0;if(t<.3)hollow=(bark[0](n)*4.2+bark[1](n)*3.1+bark[2](n)*.9*close)*Math.exp(-t*25);
      ph+=2*Math.PI*(54+(f0-54)*Math.exp(-t*24))/SOUND_RATE;const thump=(Math.sin(ph)*(.42+.2*close)+Math.sin(ph*3+.4)*.3+Math.sin(ph*5+1)*.17)*Math.exp(-t*12);
      let back=0;for(const q of echo)if(t>q.t){const u=t-q.t;q.l+=q.k*(n-q.l);back+=q.l*q.g*4.2*(1-Math.exp(-u*700))*Math.exp(-u*32)}
      if(i%1500===0)aim=.35+Math.random()*.65;m+=(aim-m)*.0012;c+=onePole(420)*(n-c);e+=onePole(420)*(c-e);
      x+=blast+edge+body+hollow+thump+back+e*(2.7+1.6*(1-close))*m*(1-Math.exp(-t*26))*Math.exp(-t*3.9)}
    d[o+i]+=Math.tanh(x*1.45*hard)*gain}
}
function scatter(d,from,to,count,lo,hi,gain){for(let k=0;k<count;k++){const at=Math.floor((from+(to-from)*Math.pow(Math.random(),1.7))*SOUND_RATE),f=bandpass(lo+Math.random()*(hi-lo),1.6),g=gain*(.3+Math.random()*.7),len=.05*SOUND_RATE;for(let i=0;i<len&&at+i<d.length;i++)d[at+i]+=f(white())*g*Math.exp(-i/SOUND_RATE*85)*4}}
// Loops wrap their tails round to the start so they repeat without a seam.
function hit(d,at,len,fn){const o=Math.floor(at*SOUND_RATE),n=Math.floor(len*SOUND_RATE);for(let i=0;i<n;i++)d[(o+i+d.length)%d.length]+=fn(i/SOUND_RATE,i)}
function throat(d,voices,f0,vowels,rough){
  const banks=vowels.map(v=>v.f.map((f,i)=>({g:[1,.62,.3][i],p:bandpass(f,[5,8,10][i])}))),vs=Array.from({length:voices},()=>({f:f0.lo+Math.random()*(f0.hi-f0.lo),ph:Math.random(),on:Math.random()*f0.spread,w:Math.random()*6,j:0}));
  const dur=d.length/SOUND_RATE;
  for(let i=0;i<d.length;i++){const t=i/SOUND_RATE;let x=0;
    for(const v of vs){const u=t-v.on;if(u<0)continue;const env=f0.env(u/(dur-f0.spread));if(env<=0)continue;if(i%64===0)v.j=(Math.random()-.5)*rough;
      v.ph+=v.f*f0.pitch(u/(dur-f0.spread))*(1+v.j+.012*Math.sin(u*33+v.w))/SOUND_RATE;v.ph-=Math.floor(v.ph);x+=(Math.exp(-v.ph*5)*2-.4+white()*.22)*env}
    let y=0;for(let b=0;b<banks.length;b++){const g=vowels[b].at(t/dur);for(const q of banks[b]){const o=q.p(x);y+=o*q.g*g}}
    d[i]=y}
}
const AH=[760,1180,2550],OO=[360,820,2300],AY=[520,1750,2500];
const BANK={
  musket:[7,1.5,d=>musketVoice(d,0,1,1)],
  musketFar:[4,1.5,d=>musketVoice(d,0,1,0)],
  // A whole company: a ripple of single muskets that melts into one long roll across the field.
  volleyRoll:[3,2.6,d=>{const n=20;for(let k=0;k<n;k++){const u=k/n,at=.01+.5*Math.pow(u,1.25)+Math.random()*.05;musketVoice(d,at,(k<3?1:.42+Math.random()*.42)*(1-.35*u),Math.random()<.35?1:.55,.55)}
    let c=0,e=0,m=.7,aim=.7,ph=0;for(let i=0;i<d.length;i++){const t=i/SOUND_RATE,n2=white();if(i%1700===0)aim=.4+Math.random()*.6;m+=(aim-m)*.001;c+=onePole(400)*(n2-c);e+=onePole(400)*(c-e);ph+=2*Math.PI*(36+46*Math.exp(-t*6))/SOUND_RATE;const up=1-Math.exp(-t*14);d[i]=Math.tanh(1.05*d[i]+e*8*m*up*Math.exp(-t*1.7)+(Math.sin(ph)*.55+Math.sin(ph*3)*.32+Math.sin(ph*5+1)*.16)*up*Math.exp(-t*4))}}],
  ricochet:[3,.6,d=>{const f0=2500+Math.random()*900,w=24+Math.random()*16;let ph=0,f=bandpass(f0,9);for(let i=0;i<d.length;i++){const t=i/SOUND_RATE,u=i/d.length,f1=f0*(1-.55*u);if(i%128===0)f=bandpass(f1,9);ph+=2*Math.PI*f1*(1+.05*Math.sin(t*w*6.28))/SOUND_RATE;d[i]=(Math.sin(ph)*.45+f(white())*1.6)*Math.exp(-t*7)*(1-Math.exp(-t*400))+white()*.5*Math.exp(-t*260)}}],
  // Horses and men meeting at the gallop: heavy bodies, splintering wood, ringing steel.
  crush:[3,1.3,d=>{for(let k=0;k<15;k++){const at=Math.pow(Math.random(),1.5)*.42,f=48+Math.random()*60,g=(.5+Math.random()*.6)*(1-at);let a=0,ph=0;hit(d,at,.32,t=>{const n=white();a+=onePole(520+Math.random()*30)*(n-a);ph+=2*Math.PI*f*(1+1.4*Math.exp(-t*34))/SOUND_RATE;return g*(Math.sin(ph)*1.1*Math.exp(-t*15)+a*2.6*Math.exp(-t*30)+(n-a)*.18*Math.exp(-t*90))})}
    scatter(d,.02,.7,44,700,2900,1);for(let k=0;k<5;k++){const f=1300+Math.random()*2100,at=.05+Math.random()*.5;hit(d,at,.4,t=>(Math.sin(6.283*f*t)+.6*Math.sin(6.283*f*1.51*t))*.16*Math.exp(-t*14))}}],
  cannon:[3,2.7,d=>gunVoice(d,{crack:1.2,crackDecay:85,bright:5200,brightDecay:9,floor:290+Math.random()*80,body:4.6,bodyDecay:4.6,f0:128,f1:40,fDecay:13,thump:1.15,thumpDecay:3.6,tail:4.2,tailFc:340,tailDecay:1.7,drive:1.9})],
  howitzer:[2,2.9,d=>gunVoice(d,{crack:.8,crackDecay:60,bright:3600,brightDecay:7,floor:240,body:5,bodyDecay:3.6,f0:104,f1:32,fDecay:9,thump:1.35,thumpDecay:2.7,tail:4.8,tailFc:290,tailDecay:1.4,drive:2})],
  explosion:[3,3,d=>{gunVoice(d,{crack:1.3,crackDecay:42,bright:6500,brightDecay:7,floor:280,body:5,bodyDecay:3,f0:100,f1:30,fDecay:9,thump:1.2,thumpDecay:2.6,tail:4.6,tailFc:230,tailDecay:1.5,drive:2.1});scatter(d,.12,1.9,70,900,4200,.4)}],
  steel:[6,.55,d=>{const f=1150+Math.random()*1500,ps=[1,1.48,2.11,2.63,3.37].map(m=>({f:f*m*(.985+Math.random()*.03),g:1/(1+m*.5),k:9+m*5+Math.random()*6}));for(let i=0;i<d.length;i++){const t=i/SOUND_RATE;let x=white()*.9*Math.exp(-t*75);for(const p of ps)x+=Math.sin(2*Math.PI*p.f*t)*p.g*Math.exp(-t*p.k)*.7;d[i]=x}}],
  whizz:[4,.26,d=>{const hi=3600+Math.random()*1200;let f=bandpass(hi,7);for(let i=0;i<d.length;i++){const u=i/d.length;if(i%96===0){const g=bandpass(hi*(1-.62*u),7);f=g}d[i]=f(white())*Math.pow(Math.sin(Math.PI*Math.pow(u,.7)),2)*3}}],
  cheer:[2,2.1,d=>throat(d,20,{lo:112,hi:235,spread:.16,env:u=>u<.16?Math.min(1,u*22):u<.2?.12:u<1?Math.min(1,(u-.2)*14)*Math.pow(1-u,.55):0,pitch:u=>u<.18?.86:1.12+.16*Math.sin(Math.min(1,(u-.18)*2.2)*Math.PI*.5)-.3*u},[{f:OO,at:u=>u<.2?1:0},{f:AH,at:u=>u<.2?0:1}],.05)],
  dismay:[2,1.7,d=>throat(d,13,{lo:115,hi:220,spread:.35,env:u=>u<1?Math.min(1,u*7)*Math.pow(1-u,.9):0,pitch:u=>1.16-.42*u},[{f:AH,at:u=>1-u},{f:OO,at:u=>u}],.06)],
  cry:[4,.55,d=>{const top=1.05+Math.random()*.3;throat(d,1,{lo:165,hi:250,spread:.01,env:u=>u<1?Math.min(1,u*16)*Math.pow(1-u,1.2):0,pitch:u=>top-.45*u},[{f:Math.random()<.5?AH:AY,at:()=>1}],.09)}],
  order:[4,.62,d=>throat(d,1,{lo:140,hi:185,spread:.01,env:u=>u<.3?Math.min(1,u*30)*(1-u*1.8):u<.38?.04:u<1?Math.min(1,(u-.38)*24)*Math.pow(1-u,.6)*1.3:0,pitch:u=>u<.34?1:1.42-.34*u},[{f:AY,at:u=>u<.35?1:0},{f:AH,at:u=>u<.35?0:1}],.08)],
  whinny:[2,1.35,d=>throat(d,1,{lo:560,hi:680,spread:.01,env:u=>u<1?Math.min(1,u*18)*Math.pow(1-u,.8)*(.72+.28*Math.sin(u*78)):0,pitch:u=>(u<.2?.9+u*2.4:1.38-.85*(u-.2))*(1+.09*Math.sin(u*78))},[{f:[1250,2350,3700],at:()=>1}],.05)],
  // loops
  gallop:[1,1.6,d=>{for(let h=0;h<9;h++){const off=Math.random()*.4,g=.35+Math.random()*.65;for(let c=0;c<4;c++)for(const b of[0,.1,.19]){const f=70+Math.random()*30;let a=0;const at=off+c*.4+b+(Math.random()-.5)*.03;hit(d,at,.13,t=>{const n=white();a+=onePole(900)*(n-a);return g*(a*2.4*Math.exp(-t*52)+Math.sin(2*Math.PI*f*t)*.4*Math.exp(-t*42)+(n-a)*.22*Math.exp(-t*80))})}}},true],
  tramp:[1,2.08,d=>{for(let s=0;s<4;s++){const left=s%2?1:.86;
    // the ground itself: a low double blow, heel then sole, with overtones for small speakers
    for(let k=0;k<7;k++){const at=s*.52+(Math.random()+Math.random()-1)*.03,f=(46+Math.random()*16)*left,g=.5+Math.random()*.4;let ph=0;hit(d,at,.3,t=>{ph+=2*Math.PI*f*(1+.9*Math.exp(-t*40))/SOUND_RATE;const x=Math.sin(ph)*Math.exp(-t*15)*Math.min(1,t*260);return g*(x*.42+(Math.sin(ph*3)*.3+Math.sin(ph*5+1)*.2)*Math.exp(-t*19)*Math.min(1,t*260))})}
    for(let m=0;m<30;m++){let a=0,b=0,a2=0;const g=.45+Math.random()*.6,fc=(210+Math.random()*260)*left,at=s*.52+(Math.random()+Math.random()-1)*.05;hit(d,at,.17,t=>{const n=white();a+=onePole(fc)*(n-a);a2+=onePole(fc*1.5)*(a-a2);b+=onePole(60)*(n-b);return g*(a2*4.4-b*.9)*Math.min(1,t*140)*Math.exp(-t*21)})}
    for(let m=0;m<10;m++){let a=0;const fc=900+Math.random()*700;hit(d,s*.52+.03+Math.random()*.07,.05,t=>{const n=white();a+=onePole(fc)*(n-a);return a*.17*Math.exp(-t*60)})}}},true],
  wind:[1,7,d=>{let a=0,b=0;const n=d.length;for(let i=0;i<n;i++){const u=i/n*Math.PI*2,k=onePole(620+330*Math.sin(u)+180*Math.sin(u*3+1));a+=k*(white()-a);b+=k*(a-b);d[i]=b*(.62+.25*Math.sin(u*2)+.13*Math.sin(u*5))}const x=Math.floor(SOUND_RATE*.3);for(let i=0;i<x;i++){const m=i/x;d[i]=d[i]*m+d[n-x+i]*(1-m)}},true],
};
function renderVoice([,dur,fn,loop]){const d=new Float32Array(Math.round(dur*SOUND_RATE));fn(d);let peak=0,mean=0;for(const x of d)mean+=x;mean/=d.length;for(let i=0;i<d.length;i++){d[i]-=mean;peak=Math.max(peak,Math.abs(d[i]))}const g=.92/(peak||1),fade=loop?0:Math.min(d.length,Math.round(SOUND_RATE*.06));for(let i=0;i<d.length;i++)d[i]*=g*(i>d.length-fade?(d.length-i)/fade:1);return d}
/* ============ the orchestra: instruments computed on the device ============ */
// One period of a tone from its harmonics, read at any speed: cheap enough for a phone.
function waveTable(f,amp){const n=2048,t=new Float32Array(n+1),top=Math.min(40,Math.floor(SOUND_RATE*.42/f));for(let h=1;h<=top;h++){const a=amp(h,h*f);if(a<.0005)continue;const ph=h*h*.7;for(let i=0;i<n;i++)t[i]+=a*Math.sin(2*Math.PI*h*i/n+ph)}t[n]=t[0];return t}
const readWave=(t,ph)=>{const x=(ph-Math.floor(ph))*2048,i=x|0;return t[i]+(t[i+1]-t[i])*(x-i)};
const bump=(f,c,w,g)=>g*Math.exp(-Math.pow(Math.log2(f/c)/w,2));
const ORCHESTRA={
  // four players on each line, each with a slightly different pitch and vibrato
  strings:{roots:[38,43,48,53,58,63,68,73,78,83],dur:3,fn(d,f){const t=waveTable(f,(h,x)=>Math.pow(h,-1.15)*(.45+bump(x,290,.5,.7)+bump(x,520,.45,.5)+bump(x,1200,.5,.55)+bump(x,2700,.45,.7))/(1+Math.pow(x/4200,4)));
    for(let v=0;v<4;v++){let ph=Math.random();const off=1+(v-1.5)*.0021,rate=4.9+Math.random()*.9,p0=Math.random()*6.3,late=.12+Math.random()*.2;for(let i=0;i<d.length;i++){const s=i/SOUND_RATE;ph+=f*off*(1+.0036*Math.min(1,Math.max(0,(s-late)*3))*Math.sin(2*Math.PI*rate*s+p0))/SOUND_RATE;d[i]+=readWave(t,ph)*(.9+.1*Math.sin(s*2.3+p0))}}
    let a=0;for(let i=0;i<d.length;i++){a+=.18*(white()-a);d[i]+=a*.12*Math.exp(-i/SOUND_RATE*9)}}},
  flute:{roots:[62,67,72,77,82,87],dur:2.8,fn(d,f){const t=waveTable(f,h=>[0,1,.36,.15,.05,.025,.01][h]||0),bp=bandpass(Math.min(f*2,5000),2.2);let ph=0;const p0=Math.random()*6;
    for(let i=0;i<d.length;i++){const s=i/SOUND_RATE,v=Math.min(1,Math.max(0,(s-.22)*2.4)),w=Math.sin(2*Math.PI*5.1*s+p0);ph+=f*(1+.0042*v*w-.012*Math.exp(-s*38))/SOUND_RATE;d[i]=readWave(t,ph)*(1+.1*v*w)+bp(white())*(.1+.5*Math.exp(-s*26))}}},
  // a plucked string that rings: two strings a hair apart and a third an octave up
  harpsichord:{roots:[43,48,53,58,63,68,73,78,83],dur:2.8,fn(d,f){for(const[m,g,k]of[[1,1,.9972],[1.0016,.75,.9967],[2.0011,.55,.9955]]){const len=SOUND_RATE/(f*m),n=Math.floor(len-.5),fr=len-.5-n,b=new Float32Array(n+1);let lp=0;for(let i=0;i<=n;i++){lp+=.88*(white()-lp);b[i]=lp*(i%Math.max(2,Math.round(n*.13))?1:.4)}let i0=0,last=0,ap=0,x1=0;const c=(1-fr)/(1+fr);
    for(let i=0;i<d.length;i++){const x=b[i0],y=k*.5*(x+last);last=x;const o=c*y+x1-c*ap;x1=y;ap=o;b[i0]=o;i0=(i0+1)%Math.max(1,n);d[i]+=x*g}}}},
  horn:{roots:[45,50,55,60,65,70],dur:2.6,fn(d,f){const soft=waveTable(f,(h,x)=>Math.pow(h,-1.9)*(1+bump(x,420,.6,1))),loud=waveTable(f,(h,x)=>Math.pow(h,-1.05)*(1+bump(x,600,.7,1))/(1+Math.pow(x/2100,4)));let ph=0,q=.3;
    for(let i=0;i<d.length;i++){const s=i/SOUND_RATE,b=Math.min(1,s*9)*(.45+.55*Math.exp(-s*2.2));ph+=f*(1-.02*Math.exp(-s*30)+.0016*Math.sin(s*29))/SOUND_RATE;q+=f*1.0016/SOUND_RATE;d[i]=(readWave(soft,ph)*(1-b)+readWave(loud,ph)*b*.8)+.5*readWave(soft,q)}}},
  timpani:{roots:[41,48],dur:1.9,fn(d,f){const m=[[1,1,2.1],[1.504,.55,3],[1.742,.2,5],[2,.3,3.8],[2.245,.14,6],[2.98,.1,8]];let a=0;for(let i=0;i<d.length;i++){const s=i/SOUND_RATE;let x=0;for(const[r,g,k]of m)x+=g*Math.sin(2*Math.PI*f*r*s*(1+.012*Math.exp(-s*22)))*Math.exp(-s*k);a+=.12*(white()-a);d[i]=x+a*2.2*Math.exp(-s*38)}}},
};
/* Baroque manners: the harpsichord leads and fills every bar with running figures over a walking bass, long notes are
   trilled from above, and solo passes answer full ones. The folia is a dance tune of the 1600s that everybody varied.
   Scores. A note is name+octave, then /steps when longer than one; r rests. Chords fill a bar, or /steps.
   The minuet is Christian Petzold's, about 1725. The others were written for this game. */
const SCORES={
  crown:{spb:.25,bar:8,style:'overture',lead:'strings',
    chords:'D A Bm F#m G D Em/4 A/4 D A D G D Bm E A A',
    tune:'d5/3 e5 f#5/2 a5/2 e5/3 d5 c#5/2 e5/2 d5/3 e5 f#5/2 b5/2 a5/3 f#5 c#5/4 b4/2 d5 e5 g5/2 f#5 e5 f#5/3 e5 d5/2 a4/2 g5 f#5 e5/2 a5 g5 f#5 e5 d5/6 a4/2 c#5/2 e5/2 a5/3 g5 f#5/3 g5 a5/4 b5/2 a5 g5 d5/2 g5/2 f#5/2 e5 d5 a5/4 b5/2 f#5/2 d5/2 b4 c#5 e5/3 f#5 g#5/2 b5/2 a5/2 g5 f#5 e5/2 c#5/2 e5/4 a4/2 b4 c#5'},
  minuet:{loud:1.75,spb:.235,bar:6,style:'minuet',lead:'flute',
    chords:'G G C G Am G D D G G C G Am G D G G D Em A A G D D G C G D D C G G',
    tune:'d5/2 g4 a4 b4 c5 d5/2 g4/2 g4/2 e5/2 c5 d5 e5 f#5 g5/2 g4/2 g4/2 c5/2 d5 c5 b4 a4 b4/2 c5 b4 a4 g4 f#4/2 g4 a4 b4 g4 a4/6 d5/2 g4 a4 b4 c5 d5/2 g4/2 g4/2 e5/2 c5 d5 e5 f#5 g5/2 g4/2 g4/2 c5/2 d5 c5 b4 a4 b4/2 c5 b4 a4 g4 a4/2 b4 a4 g4 f#4 g4/6 b5/2 g5 a5 b5 g5 a5/2 d5 e5 f#5 d5 g5/2 e5 f#5 g5 d5 c#5/2 b4 c#5 a4/2 a4 b4 c#5 d5 e5 f#5 g5/2 f#5/2 e5/2 f#5/2 a4/2 c#5/2 d5/6 d5/2 g4 f#4 g4/2 e5/2 g4 f#4 g4/2 d5/2 c5/2 b4/2 a4 g4 f#4 g4 a4/2 d4 e4 f#4 g4 a4 b4 c5/2 b4/2 a4/2 b4 d5 g4/2 f#4/2 g4/6',
    bass:'g3/4 a3/2 b3/6 c4/6 b3/6 a3/6 g3/6 d4/2 b3/2 g3/2 d4/2 d3 c4 b3 a3 b3/4 a3/2 g3/2 b3/2 g3/2 c4/6 b3/2 c4 b3 a3 g3 a3/4 f#3/2 g3/4 b3/2 c4/2 d4/2 d3/2 g3/4 g2/2 g3/6 f#3/6 e3/2 g3/2 e3/2 a3/4 a2/2 a3/6 b3/2 d4/2 c#4/2 d4/2 f#3/2 a3/2 d4/2 d3/2 c4/2 b3/6 c4/6 b3/2 a3/2 g3/2 d4/4 r/2 d3/4 f#3/2 e3/2 g3/2 f#3/2 g3/2 b2/2 d3/2 g3/2 d3/2 g2/2'},
  pastoral:{loud:.9,spb:.27,bar:6,style:'pastoral',lead:'flute',
    chords:'Em Am D G C Am B B Em C G D Am Em B Em',
    tune:'e5/3 g5/2 f#5 e5/3 c5/2 d5 f#5/3 a5/2 g5 d5/3 b4/3 e5/2 g5 c6/2 b5 a5/3 e5/2 c5 b4/2 d#5 f#5/2 a5 f#5/3 d#5/3 g5/3 b5/2 a5 g5/3 e5/2 c5 d5/2 g5 b5/2 a5 f#5/3 d5/3 c5/2 e5 a5/2 g5 g5/2 f#5 e5/2 b4 d#5/2 f#5 b5/2 a5 e5/6'},
  winter:{spb:.29,bar:8,style:'march',lead:'strings',
    chords:'Am F C G Dm Am E E Am G F C Dm Am E Am',
    tune:'a4/2 e5/4 d5 c5 c5/3 b4 a4/2 f4/2 g4/2 c5/2 e5/3 d5 d5/4 b4/4 f5/3 e5 d5/2 a4/2 e5/3 d5 c5/4 b4/2 c5 d5 e5/2 g#4/2 b4/8 a5/3 g5 e5/2 c5/2 g5/3 f5 d5/2 b4/2 f5/3 e5 c5/2 a4/2 e5/4 g5/4 f5/2 e5 d5 a5/4 e5/3 d5 c5/2 a4/2 b4/2 g#4/2 e5/2 d5 b4 a4/8'},
  folia:{spb:.27,bar:6,style:'sarabande',lead:'strings',
    chords:'Dm A Dm C F C Dm A Dm A Dm C F C Dm/2 A/4 Dm',
    tune:'d5/2 d5/3 e5 c#5/4 a4/2 d5/2 d5/3 e5 e5/4 c5/2 f5/2 f5/3 g5 e5/4 c5/2 d5/2 d5/3 e5 c#5/4 a4/2 d5/2 d5/3 e5 c#5/4 a4/2 d5/2 d5/3 e5 e5/4 c5/2 f5/2 f5/3 g5 e5/4 c5/2 d5/2 c#5/3 d5 d5/6'},
  steel:{spb:.26,bar:8,style:'battle',lead:'fife',
    chords:'Dm Dm C Dm Bb F Gm/4 A/4 Dm F C Dm Am Bb Gm A A',
    tune:'d5/2 a4 d5 f5/2 e5 d5 a5/3 g5 f5/2 d5/2 e5/2 c5 e5 g5/2 f5 e5 f5/3 e5 d5/4 d5/2 bb4 d5 f5/2 g5 f5 a5/3 g5 f5/2 c5/2 bb5 a5 g5/2 a5 g5 e5 c#5 d5/6 a4/2 c6/2 a5 f5 a5/2 g5 f5 g5/3 a5 g5/2 e5/2 f5/2 d5 f5 a5/2 g5 f5 e5/3 d5 e5/4 d5 e5 f5 g5 f5/2 d5/2 bb5/2 a5 g5 d5/2 g5/2 a5/2 g5 f5 e5/2 f5 g5 a5/4 a4/2 c#5/2'},
  colours:{spb:.26,bar:8,style:'battle',lead:'fife',
    chords:'G D Em C G D C/4 D/4 G Em Bm C G Am Em D D',
    tune:'g4/2 b4/2 d5/2 b4 d5 f#5/3 e5 d5/4 e5/2 g5 f#5 e5/2 b4/2 c5/2 e5/2 g5/4 d5/2 g5 a5 b5/2 a5 g5 a5/3 f#5 d5/4 e5 f#5 g5/2 f#5 e5 d5 c5 g5/6 r/2 b5/2 g5 b5 e5/2 f#5 g5 f#5/3 g5 f#5/2 d5/2 e5/2 c5 e5 g5/2 f#5 e5 d5/3 e5 d5/2 b4/2 c5/2 a4 c5 e5/2 f#5 e5 g5/3 f#5 e5/4 f#5 g5 a5 f#5 d5/2 e5 f#5 a5/4 d5/2 c5/2'},
};
const PITCH={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
function readScore(k){const p=SCORES[k];if(p.len)return p;
  const line=txt=>{const out={};let at=0;for(const w of txt.split(' ')){const[n,l]=w.split('/'),d=+(l||1);if(n!=='r'){const m=n.match(/^([a-g])([#b]?)(\d)$/);out[at]=[12*(+m[3]+1)+PITCH[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0),d]}at+=d}return[out,at]};
  [p.notes,p.len]=line(p.tune);if(p.bass)p.low=line(p.bass)[0];let at=0;p.harmony=[];
  for(const w of p.chords.split(' ')){const[n,l]=w.split('/'),d=+(l||p.bar),m=n.match(/^([A-G])([#b]?)(m?)$/),root=(PITCH[m[1].toLowerCase()]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12,c=[root,(root+(m[3]?3:4))%12,(root+7)%12];for(let i=0;i<d;i++)p.harmony[at++]={c,start:i===0,i,d}}
  p.scale=new Set(p.harmony.flatMap(h=>h.c));return p}
// The next note of the piece's own scale above (1) or below (-1).
const neighbour=(p,n,dir)=>p.scale.has((n+dir+120)%12)?n+dir:n+dir*2;
// A bass that walks: root, third, fifth, then a step that leads into the next chord.
function walkBass(p,i){const h=p.harmony[i],{c}=h,root=above(c[0],38),nx=p.harmony[(i-h.i+h.d)%p.len].c[0],q=h.i>>1,left=h.d-h.i;
  if(left<=2&&h.d>2){const to=above(nx,38),from=root;return neighbour(p,to,to>from?-1:1)}return[root,root+((c[1]-c[0]+12)%12),root+7,root+12][q%4]}
// The nearest chord tone at or above a pitch.
const above=(pc,lo)=>lo+((pc-lo)%12+12)%12;
/* ============ sound: procedural Web Audio, no downloaded files ============ */
const SND={ctx:null,master:null,musicBus:null,fxBus:null,nb:null,musicT:null,step:0,mode:'',last:{},heat:0,heatAt:0,battleState:{paused:true,marching:false,rally:false},
  init(){if(this.ctx||!PREFS.sound||UI.headless)return;try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    const c=this.ctx=new C(),limit=c.createDynamicsCompressor();limit.threshold.value=-18;limit.knee.value=18;limit.ratio.value=3;limit.attack.value=.004;limit.release.value=.22;
    this.master=c.createGain();this.master.connect(limit);limit.connect(c.destination);
    this.musicBus=c.createGain();this.fxBus=c.createGain();const warmth=c.createBiquadFilter();warmth.type='lowpass';warmth.frequency.value=7200;warmth.Q.value=.45;this.musicDuck=c.createGain();this.musicBus.connect(this.musicDuck);this.musicDuck.connect(warmth);warmth.connect(this.master);this.fxBus.connect(this.master);
    this.drumBus=c.createGain();this.drumBus.connect(this.fxBus);
    const len=c.sampleRate*2;this.nb=c.createBuffer(1,len,c.sampleRate);const d=this.nb.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    // a generated open-field echo: early reflections off woods and walls, then a diffuse tail
    const ir=c.createBuffer(2,Math.round(c.sampleRate*1.8),c.sampleRate);
    for(let ch=0;ch<2;ch++){const o=ir.getChannelData(ch);for(let i=0;i<o.length;i++){const tt=i/c.sampleRate;o[i]=(Math.random()*2-1)*Math.exp(-tt*3.4)*(tt<.03?tt/.03:1)*.55}
      for(const[et,eg]of[[.085+ch*.012,.5],[.16+ch*.02,.34],[.29+ch*.03,.22],[.47,.12]]){const k=Math.round(et*c.sampleRate);for(let j=0;j<240;j++)o[k+j]+=(Math.random()*2-1)*eg*Math.exp(-j/60)}}
    this.verb=c.createConvolver();this.verb.buffer=ir;this.verbSend=c.createGain();this.verbSend.gain.value=.34;this.verbSend.connect(this.verb);this.verb.connect(this.fxBus);
    // gentle saturation gives gunfire its grit
    this.grit=c.createWaveShaper();const cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(x*2.4)}this.grit.curve=cv;this.grit.connect(this.fxBus);this.grit.connect(this.verbSend);
    // a hall for the orchestra, apart from the open field where the guns sound
    const hall=c.createBuffer(2,Math.round(c.sampleRate*2.3),c.sampleRate);for(let ch=0;ch<2;ch++){const o=hall.getChannelData(ch);let a=0;for(let i=0;i<o.length;i++){const tt=i/c.sampleRate;a+=(.5*Math.exp(-tt*1.4)+.06)*((Math.random()*2-1)-a);o[i]=a*Math.exp(-tt*2.7)*Math.min(1,tt/.018)*.5}}
    this.hall=c.createConvolver();this.hall.buffer=hall;this.hallSend=c.createGain();this.hallSend.gain.value=.5;this.hallSend.connect(this.hall);this.hall.connect(this.musicBus);
    this.setLevels();this.loadBank();
  }catch(e){this.ctx=null;this.master=null;this.musicBus=null;this.fxBus=null}},
  bank:{},loops:{},voices:0,tuned:{},tuning:false,played:0,loud:1,
  // One voice at a time between frames, so opening a battle never stutters.
  loadBank(){if(typeof setTimeout!=='function')return;const c=this.ctx,band=Object.entries(ORCHESTRA).flatMap(([k,v])=>v.roots.map(root=>[k,v,root])),jobs=Object.entries(BANK).flatMap(([k,v])=>Array.from({length:v[0]},()=>[k,v]));
    this.tuning=true;
    const tune=()=>{const j=band.shift();if(this.ctx!==c)return;if(!j){this.tuning=false;setTimeout(next,12);return}const[k,v,root]=j;
      try{const d=renderVoice([1,v.dur,x=>v.fn(x,440*Math.pow(2,(root-69)/12))]),b=c.createBuffer(1,d.length,SOUND_RATE);b.getChannelData(0).set(d);(this.tuned[k]=this.tuned[k]||[]).push([root,b])}catch(e){this.tuning=false;return}setTimeout(tune,8)};
    const next=()=>{const j=jobs.shift();if(!j||this.ctx!==c)return;try{const d=renderVoice(j[1]),b=c.createBuffer(1,d.length,SOUND_RATE);b.getChannelData(0).set(d);(this.bank[j[0]]=this.bank[j[0]]||[]).push(b)}catch(e){return}setTimeout(next,12)};setTimeout(tune,30)},
  // One note of an instrument, through the hall. Until the orchestra has tuned, a plain tone stands in.
  note(inst,t,n,dur,g=.2,pan=0){
    const src=inst==='fife'?'flute':inst,set=this.tuned[src];
    if(!set?.length){const f=440*Math.pow(2,(n-69)/12);if(inst==='timpani')this.tone(t,f,.5,'sine',g*.6,f*.7,'music',.004);else this.tone(t,f,dur,inst==='strings'||inst==='horn'?'sawtooth':'triangle',g*(inst==='strings'?.22:inst==='horn'?.25:.45),0,'music',.03);return}
    const c=this.ctx,[root,b]=set.reduce((a,x)=>Math.abs(x[0]-n)<Math.abs(a[0]-n)?x:a),s=c.createBufferSource(),e=c.createGain(),sus=inst!=='harpsichord'&&inst!=='timpani',at=inst==='strings'?.07:sus?.03:.003,rel=inst==='strings'?.22:sus?.11:.3,hold=sus?dur:Math.min(2,dur+.5);
    s.buffer=b;s.playbackRate.value=Math.pow(2,(n-root)/12)*(1+(Math.random()-.5)*.0016);const v=g*(inst==='harpsichord'?1.75:inst==='strings'?.78:1)*this.loud*(.93+Math.random()*.14); // the harpsichord sits in front of the strings
    e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+at);e.gain.setValueAtTime(v*(sus?.92:1),t+Math.max(at,hold-.02));e.gain.linearRampToValueAtTime(0,t+hold+rel);
    s.connect(e);let out=e;if(c.createStereoPanner&&pan){out=c.createStereoPanner();out.pan.value=pan;e.connect(out)}out.connect(this.musicBus);out.connect(this.hallSend);s.start(t+Math.random()*.008);s.stop(t+hold+rel+.05)},
  // Where a point on the field is heard: left to right, and nearer when the camera is on it.
  at(x,y){const v=typeof BV==='undefined'?null:BV;if(!v?.view)return[Math.max(-1,Math.min(1,(x-200)/200)),.7];
    const q=P(x,y),w=(v.viewW||400)/v.view.z,h=900/v.view.z,dx=(q[0]-v.view.L-w/2)/(w/2),dy=(q[1]-v.view.Tp-h/2)/(h/2),off=Math.max(0,Math.max(Math.abs(dx),Math.abs(dy))-.8);
    if(!Number.isFinite(dx+dy+off))return[0,.7];
    return[Math.max(-.9,Math.min(.9,dx*.8)),Math.max(.25,Math.min(1,.62+.16*v.view.z-off*.5))]},
  // Play a computed recording. Returns false when it is not ready, so the live synthesizer can stand in.
  play(name,{gain=1,pan=0,near=.8,rate=1,vary=.09,delay=0,echo=.3,must=false}={}){
    const set=this.bank[name];if(!set?.length||!this.ctx)return false;if(this.voices>(must?40:26))return true;
    const c=this.ctx,t=c.currentTime+delay,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=set[(Math.random()*set.length)|0];
    s.playbackRate.value=rate*(1-vary+Math.random()*vary*2);f.type='lowpass';f.frequency.value=900+near*near*13000;g.gain.value=gain*(.35+.65*near);
    s.connect(f);f.connect(g);let out=g;if(c.createStereoPanner){out=c.createStereoPanner();out.pan.value=Math.max(-1,Math.min(1,pan));g.connect(out)}
    out.connect(this.fxBus);if(echo){const e=c.createGain();e.gain.value=echo*(1.5-near);out.connect(e);e.connect(this.verbSend)}
    this.voices++;s.onended=()=>{this.voices--};s.start(t);return true},
  loop(name,level){const set=this.bank[name];if(!set?.length||!this.ctx)return;let l=this.loops[name];
    if(!l){if(level<=0)return;const c=this.ctx,s=c.createBufferSource(),g=c.createGain();s.buffer=set[0];s.loop=true;g.gain.value=0;s.connect(g);g.connect(this.fxBus);s.start(0,Math.random());l=this.loops[name]={s,g,level:0}}
    if(Math.abs(l.level-level)<.004)return;l.level=level;l.g.gain.setTargetAtTime(level,this.ctx.currentTime,level?.25:.12)},
  setLevels(){if(!this.ctx)return;const t=this.ctx.currentTime;
    this.master.gain.setTargetAtTime(PREFS.sound?.78:0,t,.025);
    this.musicBus.gain.setTargetAtTime(Math.max(0,Math.min(100,PREFS.musicVol))/100*.52,t,.025);
    this.fxBus.gain.setTargetAtTime(Math.max(0,Math.min(100,PREFS.effectsVol))/100*.86,t,.025)},
  duckMusic(depth=.58){if(!this.ctx)return;const t=this.ctx.currentTime,g=this.musicDuck.gain;
    g.cancelScheduledValues(t);g.setTargetAtTime(depth,t,.018);g.setTargetAtTime(1,t+.4,.3)},
  combatHeat(t){return this.heat*Math.exp(-Math.max(0,t-this.heatAt)/5)},
  combatPulse(amount){if(!this.ctx||this.mode!=='battle')return;const t=this.ctx.currentTime;this.heat=Math.min(1,this.combatHeat(t)+amount);this.heatAt=t},
  syncBattle(v){
    const paused=!v||v.closed||v.paused||v.resolving||v.B.done;
    const state={paused,marching:false,rally:false};
    if(!paused)for(const r of v.B.regs){if(!r.n||r.broken)continue;if(drumming(v.B,r))state.rally=true;if((r.moving||r.forming)&&r.men.some(m=>m.alive&&m.role==='drum'))state.marching=true}
    if(this.ctx&&this.battleState.paused!==paused)this.drumBus.gain.setTargetAtTime(paused?0:1,this.ctx.currentTime,.025);
    this.battleState=state;
    if(!this.ctx||!this.bank.wind)return;let foot=0,horse=0;
    if(!paused)for(const r of v.B.regs)if(r.n&&r.moving){if(r.type==='cav'||r.type==='hus')horse+=r.n*(r.mode==='charge'?1+(r.rush||0):1);else if(r.type==='inf'||r.type==='mil')foot+=r.n}
    this.loop('wind',!v||v.closed||v.B.done?0:.05);this.loop('tramp',foot?Math.min(.5,.16+foot/620):0);this.loop('gallop',horse?Math.min(.6,.18+horse/90):0);
  },
  bus(name){return name==='music'?this.musicBus:name==='drum'?this.drumBus:this.fxBus},
  ok(k,gap){if(!this.ctx||!PREFS.sound)return false;const t=performance.now();if(this.last[k]&&t-this.last[k]<gap)return false;this.last[k]=t;if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return true},
  noise(t,dur,type,freq,gain,q=1,bus='fx'){
    const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(.001,gain),t+.006);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    s.connect(f);f.connect(g);g.connect(this.bus(bus));s.start(t,Math.random());s.stop(t+dur+.02)},
  tone(t,freq,dur,type,gain,slide=0,bus='fx',attack=.014){
    const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(.001,gain),t+attack);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(g);g.connect(this.bus(bus));o.start(t);o.stop(t+dur+.02)},
  // crisp burst: instant attack, optional stereo position, routed through grit and the echo
  burst(t,dur,type,freq,gain,q=1,pan=0,echo=true){
    const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;
    g.gain.setValueAtTime(Math.max(.001,gain),t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    let out=g;if(c.createStereoPanner){const pn=c.createStereoPanner();pn.pan.value=Math.max(-1,Math.min(1,pan));g.connect(pn);out=pn}
    s.connect(f);f.connect(g);out.connect(echo?this.grit:this.fxBus);s.start(t,Math.random()*1.5);s.stop(t+dur+.02)},
  thump(t,f0,f1,dur,gain,pan=0){const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur*.6);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+.002);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    let out=g;if(c.createStereoPanner){const pn=c.createStereoPanner();pn.pan.value=pan;g.connect(pn);out=pn}o.connect(g);out.connect(this.grit);o.start(t);o.stop(t+dur+.02)},
  cannon(near=1,at=null){if(!this.ok('cannon',70))return;this.combatPulse(.22);this.duckMusic(.48);const t=this.ctx.currentTime,k=Math.max(.35,Math.min(1,near)),pan=at??(Math.random()-.5)*.9;if(this.play('cannon',{gain:.95,near:k,pan,echo:.5,must:true}))return;
    this.burst(t,.018,'highpass',2600,.9*k,.7,pan);
    this.burst(t+.002,.05,'bandpass',1500,.55*k,.9,pan);
    this.thump(t,120,38,.75,.95*k,pan);
    this.burst(t+.008,.9,'lowpass',170+120*k,.8*k,.7,pan);
    this.burst(t+.12,1.6,'lowpass',95,.28*k,.5,pan*.5);
    this.burst(t+.38+Math.random()*.15,.7,'lowpass',260,.09*k,.6,-pan*.6)},
  howitzer(near=1,pan=0){if(!this.ok('howitzer',140))return;this.combatPulse(.3);this.duckMusic(.36);const t=this.ctx.currentTime,k=Math.max(.35,Math.min(1,near));if(this.play('howitzer',{gain:1,near:k,pan,echo:.5,must:true}))return;
    this.burst(t,.028,'highpass',1700,.7*k,.7,pan);
    this.thump(t,105,27,1.15,1.05*k,pan);this.thump(t+.035,58,24,1.5,.38*k,pan);
    this.burst(t+.006,.48,'bandpass',360,.72*k,.65,pan);
    this.burst(t+.04,1.8,'lowpass',155,.7*k,.6,pan);
    this.burst(t+.32,.9,'lowpass',240,.2*k,.5,-pan*.5)},
  shellWhistle(pan=0){if(!this.ok('shellWhistle',180))return;const t=this.ctx.currentTime;
    this.tone(t,1600,.65,'sine',.065,310);this.tone(t+.03,1080,.57,'triangle',.025,190);
    this.burst(t,.55,'bandpass',1350,.07,5,pan,false)},
  howitzerImpact(near=1,pan=0){if(!this.ok('howitzerImpact',150))return;this.combatPulse(.4);this.duckMusic(.28);const t=this.ctx.currentTime,k=Math.max(.35,Math.min(1,near));if(this.play('explosion',{gain:1.05,near:k,pan,echo:.55,must:true}))return;
    this.burst(t,.055,'highpass',1200,.92*k,.6,pan);this.thump(t,94,20,1.9,1.1*k,pan);
    this.burst(t+.012,1.5,'bandpass',440,.72*k,.5,pan);this.burst(t+.05,2.5,'lowpass',160,.9*k,.5,pan);
    for(let i=0;i<8;i++)this.burst(t+.1+i*.075,.04+i*.008,'highpass',1800+i*310,.14*k,.8,Math.max(-1,Math.min(1,pan+(i%2?-.4:.4))),false);
    this.burst(t+.45,2.2,'lowpass',90,.3*k,.5,-pan*.4)},
  explosion(k=1,at=null){if(!this.ok('explosion',140))return;this.combatPulse(.28);this.duckMusic(.42);const t=this.ctx.currentTime,pan=at??(Math.random()-.5)*.9;if(this.play('explosion',{gain:1.05*k,near:.95,pan,rate:.9,echo:.6,must:true}))return;
    this.burst(t,.045,'highpass',1400,1*k,.7,pan);this.thump(t,82,22,1.7,1*k,pan);
    this.burst(t+.006,1.9,'lowpass',260,1*k,.6,pan);this.burst(t+.03,.75,'bandpass',620,.45*k,.5,pan);
    for(let i=0;i<10;i++)this.burst(t+.09+Math.random()*1.1,.03+Math.random()*.05,'highpass',2000+Math.random()*2400,(.12+Math.random()*.16)*k,.9,pan+(Math.random()-.5)*.9);
    this.burst(t+.45,2.4,'lowpass',85,.34*k,.5,0)},
  boom(at=null){if(!this.ok('boom',170))return;this.combatPulse(.2);this.duckMusic(.48);const t=this.ctx.currentTime,pan=at??(Math.random()-.5)*.8;if(this.play('explosion',{gain:.7,near:.8,pan,rate:1.25,echo:.4,must:true}))return;
    this.burst(t,.03,'highpass',1800,1,.7,pan);this.thump(t,95,28,1.1,1,pan);
    this.burst(t+.01,1.4,'lowpass',230,1,.65,pan);this.burst(t+.05,.5,'bandpass',700,.35,.5,pan);
    for(let i=0;i<5;i++)this.burst(t+.08+Math.random()*.4,.05,'highpass',3000,.18,.8,pan+(Math.random()-.5)*.6);
    this.burst(t+.25,1.5,'lowpass',110,.3,.5,0)},
  musket(pan,near=.8){if(!this.ok('musket',38))return;this.combatPulse(.02);const far=near<.52||Math.random()<.22;if(this.play(far&&this.bank.musketFar?'musketFar':'musket',{gain:far?.5:.62,near:far?Math.max(.45,near):near,pan:(pan??0)+(Math.random()-.5)*.2,delay:Math.random()*.05,vary:.12,echo:.42})){const k=Math.random();if(k<.17)this.play('whizz',{gain:.15,near:.95,pan:-(pan??0)*1.2,delay:.1+Math.random()*.2,echo:0});else if(k<.215)this.play('ricochet',{gain:.12,near:.9,pan:-(pan??0),delay:.12+Math.random()*.2,echo:.3});return}this.shot(this.ctx.currentTime,pan==null?(Math.random()-.5)*1.2:pan,1)},
  shot(t,pan,g){const j=Math.random(),d=.035+j*.03;
    this.burst(t,.03,'bandpass',3400,.07*g,2.5,pan,false);
    this.burst(t+d,.011,'highpass',3200+j*1500,1.05*g,.6,pan);
    this.burst(t+d+.001,.045,'bandpass',900+j*500,.6*g,.8,pan);
    this.thump(t+d,190+j*60,80,.12,.32*g,pan);
    this.burst(t+d+.02,.28,'lowpass',520,.12*g,.5,pan)},
  volley(n=12,at=null,near=.8){if(!this.ok('volley',220))return;this.combatPulse(.18);this.duckMusic();if(this.bank.volleyRoll&&this.bank.musket){const o=at??0,big=Math.min(1,n/26);this.play('volleyRoll',{gain:.62+.3*big,near,pan:o*.8,vary:.07,echo:.5,must:true});if(big>.7)this.play('volleyRoll',{gain:.34,near:near*.6,pan:-o*.4,rate:.86,delay:.07+Math.random()*.06,echo:.55});
      for(let i=0,m=Math.min(6,Math.max(3,Math.round(n*.2)));i<m;i++)this.play('musket',{gain:.6,near,pan:o+(Math.random()-.5)*.9,delay:Math.random()*.42,vary:.14,echo:.35});this.play('whizz',{gain:.14,near:1,pan:-o,delay:.22,echo:0});return}
    const t=this.ctx.currentTime,count=Math.min(12,Math.max(4,Math.round(n*.6))),centre=(Math.random()-.5)*.8;
    for(let i=0;i<count;i++)this.shot(t+Math.random()*.32+i*.012,centre+(Math.random()-.5)*.9,.55+Math.random()*.25);
    this.burst(t+.05,.55,'lowpass',380,.22,.5,centre)},
  hooves(){if(this.bank.gallop)return;if(!this.ok('hooves',340))return;const t=this.ctx.currentTime;
    for(let i=0;i<4;i++){this.noise(t+i*.075,.065,'lowpass',220+i*35,.11,.7);this.tone(t+i*.075,95+i*8,.06,'triangle',.07,45)}},
  neigh(){if(!this.ok('neigh',7000))return;if(this.play('whinny',{gain:.2,near:.7,pan:Math.random()*1.4-.7}))return;const t=this.ctx.currentTime;this.tone(t,420,.34,'sawtooth',.025,760);this.tone(t+.3,760,.55,'sawtooth',.022,340)},
  wounded(pan=0){if(!this.ok('wounded',1100))return;if(this.play('cry',{gain:.13,near:.65,pan}))return;const t=this.ctx.currentTime;this.tone(t,230,.36,'triangle',.018,125)},
  command(){if(!this.ok('command',900))return;if(this.play('order',{gain:.34,near:1,vary:.05,echo:.2}))return;const t=this.ctx.currentTime;
    this.tone(t,185,.13,'sawtooth',.035,155);this.tone(t+.19,220,.16,'sawtooth',.028,176)},
  whistle(){if(!this.ok('whistle',350))return;const t=this.ctx.currentTime;
    this.tone(t,1250,.55,'sine',.04,290);this.noise(t,.5,'bandpass',1100,.035,7)},
  cheer(gain=.5){if(this.ok('cheer',1500))this.play('cheer',{gain,near:.85,vary:.05,echo:.4,must:true})},
  dismay(gain=.42){if(this.ok('dismay',1500))this.play('dismay',{gain,near:.7,vary:.05,echo:.4,must:true})},
  ambience(){if(this.bank.wind)return;if(!this.ok('ambience',3000))return;const t=this.ctx.currentTime;
    this.noise(t,2.7,'lowpass',180,.018,.35);this.noise(t+.2,1.9,'bandpass',680,.012,.3)},
  clash(pan=0,near=.8){if(!this.ok('clash',70))return;if(this.play('steel',{gain:.2,near,pan,vary:.16,echo:.15}))return;const t=this.ctx.currentTime,f=780+Math.random()*350;
    this.noise(t,.045,'highpass',3200,.11);this.tone(t,f,.18,'sine',.085);this.tone(t,f*1.49,.12,'sine',.045)},
  chargeHit(pan=0,near=.9){if(!this.ok('chargeHit',260))return;this.combatPulse(.3);this.duckMusic(.4);if(this.play('crush',{gain:1,near,pan,echo:.35,must:true})){for(let i=0;i<4;i++)this.play('steel',{gain:.2,near,pan:pan+(Math.random()-.5)*.8,delay:.08+Math.random()*.5,vary:.18,echo:.2});this.play('whinny',{gain:.24,near,pan:pan*.7,delay:.12});this.play('cry',{gain:.16,near:.7,pan,delay:.25});return}
    const t=this.ctx.currentTime;this.thump(t,110,40,.4,.8,pan);this.burst(t,.2,'lowpass',500,.5,.6,pan)},
  panic(pan=0,near=.8){if(!this.ok('panic',900))return;this.play('dismay',{gain:.3,near,pan,rate:1.12,vary:.08,echo:.3});for(let i=0;i<3;i++)this.play('cry',{gain:.12,near,pan:pan+(Math.random()-.5)*.6,delay:.2+i*.35+Math.random()*.2,vary:.16})},
  // A natural brass call: the tone brightens as each note is blown.
  horn(t,f,dur,g=.1){const c=this.ctx,o=c.createOscillator(),o2=c.createOscillator(),lp=c.createBiquadFilter(),e=c.createGain();o.type='sawtooth';o2.type='sawtooth';o.frequency.setValueAtTime(f*.985,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);o2.frequency.setValueAtTime(f*1.004,t);
    lp.type='lowpass';lp.Q.value=1.1;lp.frequency.setValueAtTime(f*1.6,t);lp.frequency.linearRampToValueAtTime(f*5,t+Math.min(.09,dur*.5));lp.frequency.linearRampToValueAtTime(f*2.6,t+dur);
    e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(g,t+.03);e.gain.setValueAtTime(g*.85,t+dur*.7);e.gain.linearRampToValueAtTime(.0001,t+dur);
    o.connect(lp);o2.connect(lp);lp.connect(e);e.connect(this.fxBus);e.connect(this.verbSend);for(const x of[o,o2]){x.start(t);x.stop(t+dur+.03)}},
  call(notes,g){let t=this.ctx.currentTime+.02;for(const[f,d]of notes){if(f)this.horn(t,f,d*.94,g);t+=d}},
  bugle(){if(!this.ok('bugle',1400))return;this.call([[392,.13],[523,.13],[659,.13],[784,.3],[659,.13],[784,.5]],.085)},
  retreatCall(){if(!this.ok('bugle',1400))return;this.call([[659,.26],[523,.26],[392,.3],[523,.22],[392,.55]],.07)},
  ending(won){if(!this.ctx||!PREFS.sound)return;if(won){this.cheer(.62);this.call([[0,.5],[523,.16],[523,.16],[523,.16],[659,.42],[523,.2],[659,.2],[784,.9]],.08)}else{this.dismay(.45);this.call([[0,.4],[440,.4],[392,.4],[349,.5],[294,1]],.055)}},
  // A rope-tension field drum: low membrane resonance, wooden body and a soft snare rattle.
  fieldDrum(t,g,bus='drum'){
    this.tone(t,138,.34,'sine',g,62,bus,.003);
    this.tone(t,205,.17,'triangle',g*.32,112,bus,.004);
    this.noise(t,.19,'bandpass',760,g*.3,.65,bus);
    this.noise(t,.065,'highpass',1800,g*.13,.7,bus);
  },
  rallyDrum(){if(!this.ctx||!PREFS.sound)return;this.syncBattle(BV)},
  // Deep-shelled march drums: a big low skin under the lighter field drum.
  marchDrum(t,g=.16){this.tone(t,92,.46,'sine',g*1.35,47,'drum',.003);this.tone(t,138,.2,'triangle',g*.5,74,'drum',.004);this.noise(t,.16,'bandpass',310,g*.42,.7,'drum');this.fieldDrum(t,g*.32)},
  snare(t,g){this.fieldDrum(t,g,'music')},
  bassDrum(t,g){this.tone(t,92,.38,'sine',g,43,'music',.004);this.tone(t,165,.16,'triangle',g*.23,92,'music',.004);this.noise(t,.08,'lowpass',260,g*.2,.7,'music')},
  // Peace and war sound different on the map; the menu has its own overture; battles take turns.
  choose(mode){const war=mode==='campaign'&&typeof S!=='undefined'&&S?.fac&&typeof anyWar==='function'&&anyWar(0),L=mode==='home'?['crown']:mode==='battle'?['steel','colours']:war?['folia','winter']:['minuet','pastoral'];return L[this.played++%L.length]},
  // The harpsichord's right hand: running sixteenths through the chord. The left hand walks below.
  cembalo(t,p,i,spb,g=.13,{run=true,lo=62,bass=.2}={}){
    const h=p.harmony[i],{c}=h,a=above(c[0],lo),tones=[a,above(c[1],lo),above(c[2],lo)].sort((x,y)=>x-y);tones.push(tones[0]+12);
    if(run){const f=[[0,2],[1,2],[3,2],[1,2]][h.i%4];f.forEach((k,x)=>this.note('harpsichord',t+spb*.5*x,tones[k],spb*1.1,g*(x?.72:h.i%2?.86:1),.22))}
    else if(h.start)tones.slice(0,3).forEach((n,k)=>this.note('harpsichord',t+k*.028,n,spb*Math.min(4,h.d),g*1.05,.22)); // a rolled chord
    if(bass&&h.i%2===0)this.note('harpsichord',t,walkBass(p,i),spb*1.9,bass,-.22);
  },
  // A trill from the note above, or a quick turn on shorter notes.
  ornament(t,p,n,d,spb,g,pan){
    const up=neighbour(p,n,1),low=neighbour(p,n,-1),q=spb*.26,play=(x,m,len,k=1)=>this.note('harpsichord',t+x,m,len,g*k,pan);
    if(d>=4){for(let k=0;k<6;k++)play(q*k,k%2?n:up,q*1.3,.82);play(q*6,n,spb*d-q*6,1)}
    else{play(0,n,q*1.2,.9);play(q*.8,low,q*1.2,.75);play(q*1.6,n,spb*d-q*1.6,1)}
  },
  phrase(t,p,i,pass,spb,o={}){
    const h=p.harmony[i],n=p.notes[i],{c}=h,bar=Math.floor(i/p.bar),beat=i%p.bar,end=p.len-i<=p.bar,full=pass%2===1,st=p.style;
    const pad=(g,len=h.d)=>[above(c[0],55),above(c[1],57),above(c[2],60)].forEach((m,k)=>this.note('strings',t,m,spb*len*.98,g,[-.35,.1,.4][k]));
    const cello=g=>{if(h.i%2===0)this.note('strings',t,walkBass(p,i),spb*1.7,g,-.3)};
    if(n)this.lead(t,p,n,spb,pass,{...o,beat,end});
    if(st==='minuet'){
      const low=p.low[i];if(low){this.note('harpsichord',t,low[0],spb*low[1],.3,-.15);if(full)this.note('strings',t,low[0]-(low[0]>50?12:0),spb*low[1]*.95,.13,-.3)}
      if(h.start&&full)pad(.05);if(beat&&!low&&(full||beat%2===0))this.note('harpsichord',t,above(c[beat%3],full?64:60),spb*1.4,.11,.25);
    }else if(st==='sarabande'){
      this.cembalo(t,p,i,spb,full?.15:.17,{run:full,bass:.24});if(!full&&beat===2)this.cembalo(t,{...p,harmony:p.harmony.map(x=>({...x,start:true}))},i,spb,.12,{run:false,bass:0});
      cello(full?.17:.11);if(h.start)pad(full?.085:.055);if(full&&beat===0&&bar%4===0)this.note('timpani',t,above(c[0],38),1,.16);
    }else if(st==='pastoral'){
      this.cembalo(t,p,i,spb,full?.13:.1,{bass:.2});if(h.start)pad(full?.07:.04);if(full)cello(.13);
    }else if(st==='march'){
      this.cembalo(t,p,i,spb,full?.14:.11,{bass:.22});cello(.15);if(h.start)pad(.06);
      if(beat===0||beat===4)this.note('timpani',t,above(c[0],38)>48?41:above(c[0],38),1,beat===0?.12:.06);
      if(full&&(beat===0||beat===4))this.note('horn',t,above(c[beat?2:0],52),spb*3.4,.06,.3);
    }else{
      // French overture: rolled chords and dotted basses first, then everything runs.
      this.cembalo(t,p,i,spb,.15,{run:full||bar%4===3,bass:.24});cello(.17);
      if(h.start){pad(.08);if(bar%4===0||bar%8===7)this.note('timpani',t,above(c[0],38),1,.26)}
      if(full&&(beat===0||beat===4))for(const k of[0,2])this.note('horn',t,above(c[k],54),spb*3,.07,.35);
      if(end&&beat===6)this.note('timpani',t,45,1,.18);
    }
  },
  lead(t,p,[n,d],spb,pass,{soft=1,beat=0,end=false}={}){
    const len=spb*d*.96,full=pass%2===1,g=(p.style==='minuet'?.27:p.style==='sarabande'?.29:.24)*soft,grace=d>=4||d>=3&&(full||end)||d===2&&full&&beat===0&&p.style==='minuet';
    if(grace)this.ornament(t,p,n,d,spb,g,.12);else this.note('harpsichord',t,n,len,g,.12);
    if(p.style==='minuet'){if(full)this.note('flute',t,n,len,.12*soft,.05)}
    else if(p.lead==='flute'){this.note('flute',t,n,len,.12*soft,-.1);if(full)this.note('strings',t,n-12,len,.08*soft,.3)}
    else{if(full||p.style!=='sarabande')this.note('strings',t,n,len,(full?.15:.1)*soft,.3);if(full)this.note('strings',t,n-(n>72?9:12),len,.05*soft,-.15)}
  },
  battleMusicStep(t,step,spb){
    if(!this.battleTune)this.battleTune=this.choose('battle');
    const p=readScore(this.battleTune),i=step%p.len,pass=Math.floor(step/p.len)%4,beat=i%8,h=p.harmony[i],c=h.c,state=this.battleState;
    const heat=state.paused?0:this.combatHeat(t);
    this.loud=.74; // the guns stay on top
    // Space for orders when paused; sustain only a quiet harmonic bed.
    if(state.paused){if(beat===0){this.note('strings',t,above(c[0],45),spb*7.4,.09,-.2);this.note('strings',t,above(c[2],55),spb*7.4,.06,.2)}return}
    // Field drummers and accompaniment share this clock, even with Music set to zero.
    if(state.rally){const strength=[1,.38,.7,.42,1,.4,.75,.55][beat];this.fieldDrum(t,.18*strength);if(beat===7)this.fieldDrum(t+spb*.5,.075)}
    else if(state.marching){if(beat%2===0)this.marchDrum(t,beat===0?.18:.13);else if(beat===3||beat===7)this.fieldDrum(t,.05)}
    const liveDrums=state.rally||state.marching;
    if(beat===0||beat===4)this.bassDrum(t,(beat===0?.13:.085)*(1+heat*.3));
    if(!liveDrums&&(beat===2||beat===6))this.snare(t,.04+heat*.025);
    if(!liveDrums&&heat>.55&&beat===7)this.snare(t,.03);
    // Low strings drive the march; the harder the fighting, the faster the bows.
    if(h.start)for(const[k,lo,pan]of[[0,55,-.3],[1,57,.1],[2,60,.35]])this.note('strings',t,above(c[k],lo),spb*h.d*.96,.055+heat*.02,pan);
    const low=walkBass(p,i);if(beat%2===0){this.note('strings',t,low,spb*1.5,.17+heat*.05,-.35);this.note('harpsichord',t,low,spb*1.6,.17,-.2)}else this.note('harpsichord',t,low>50?low-12:low+12,spb*.9,.1,-.2);
    this.cembalo(t,p,i,spb,.15,{bass:0,lo:pass%2?67:62});
    if(heat>.25){for(const x of heat>.6?[0,.5]:[0])this.note('strings',t+spb*x,above(c[(i+(x?1:0))%3],62),spb*.42,.055+heat*.06,.3)}
    const n=p.notes[i];
    if(n){const len=spb*n[1]*.95;if(n[1]>=3&&pass!==1)this.ornament(t,p,n[0],n[1],spb,.2,.12);else this.note('harpsichord',t,n[0],len,.19,.12);if(pass%2===1)this.note('fife',t,n[0]+(pass===1?0:12)-(n[0]>81?12:0),len,.15-heat*.04,.1);this.note('strings',t,n[0],len,(pass?.12:.09)+heat*.03,.3);if(pass===2)this.note('horn',t,n[0]-12,len,.13,-.1)}
    if(h.start&&(Math.floor(i/8)%4===0||heat>.65)){for(const k of[0,2])this.note('horn',t,above(c[k],54),spb*3,.1+heat*.06,.35);this.note('timpani',t,above(c[0],38),1,.2+heat*.12)}
  },
  // Returns the length of this step, so every piece keeps its own pace.
  musicStep(next,mode,step,spb){
    if(mode==='battle'){this.battleMusicStep(next,step,spb);return spb}
    let q=this.tune;if(!q||q.mode!==mode||step>=q.end){const k=this.choose(mode),p=readScore(k);q=this.tune={mode,k,from:step,end:step+p.len*(p.len>150?1:2)+(mode==='home'?0:p.bar*3)}}
    const p=SCORES[q.k];this.loud=p.loud||1;const i=step-q.from,pass=Math.floor(i/p.len)+(mode==='home'?1:p.len>150&&this.played%2?1:0);
    if(i<p.len*(p.len>150?1:2))this.phrase(next,p,i%p.len,pass,p.spb);else if(i%p.bar===0&&i===p.len*(p.len>150?1:2))for(const[k,lo]of[[0,43],[2,50],[1,57]])this.note('strings',next,above(p.harmony[0].c[k],lo),p.spb*p.bar*1.6,.09);
    return p.spb},
  music(on,fast){const mode=fast?'battle':document.getElementById('home')?.hidden?'campaign':'home';if(on&&this.musicT&&mode===this.mode)return;
    if(!fast)for(const k in this.loops)this.loop(k,0);clearInterval(this.musicT);this.musicT=null;this.mode=mode;this.step=0;this.tune=null;this.battleTune=null;this.heat=0;this.heatAt=this.ctx?.currentTime||0;if(!on||!this.ctx||!PREFS.sound)return;if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
    const now=this.ctx.currentTime,target=Math.max(0,Math.min(100,PREFS.musicVol))/100*.52;
    this.musicBus.gain.cancelScheduledValues(now);this.musicBus.gain.setValueAtTime(this.musicBus.gain.value,now);
    this.musicBus.gain.linearRampToValueAtTime(.005,now+.12);this.musicBus.gain.linearRampToValueAtTime(target,now+.45);
    this.musicDuck.gain.cancelScheduledValues(now);this.musicDuck.gain.setTargetAtTime(1,now,.08);
    this.drumBus.gain.setTargetAtTime(fast&&!this.battleState.paused?1:0,now,.025);
    const spb=.26;let next=now+.2;
    this.musicT=setInterval(()=>{if(!this.ctx)return;next=Math.max(next,this.ctx.currentTime+.02);if(this.tuning&&mode!=='battle')return;
      while(next<this.ctx.currentTime+.3)next+=this.musicStep(next,mode,this.step++,spb)},75)},
  signal(kind){if(!this.ok('signal-'+kind,2400))return;const t=this.ctx.currentTime,notes=kind==='morale'?[392,330,262]:kind==='breach'?[262,392,523]:[392,523];notes.forEach((f,i)=>this.tone(t+i*.16,f,.18,'triangle',.07,0,'fx',.02))},
  preview(){this.init();if(!this.ok('preview',900))return;const t=this.ctx.currentTime+.03;
    this.fieldDrum(t,.22,'fx');this.fieldDrum(t+.26,.12,'fx');this.fieldDrum(t+.52,.2,'fx');
    this.noise(t+.85,.055,'highpass',1150,.45);this.noise(t+.87,.7,'lowpass',290,.7,.6);this.tone(t+.85,100,.55,'sine',.5,36)},
};
document.addEventListener('pointerdown',()=>{if(!SND.ctx&&PREFS.sound){SND.init();SND.music(true,!!BV)}},{passive:true});
// Phones suspend audio when the page is hidden or a call arrives: stop cleanly, then wake on return or on the next touch.
document.addEventListener('visibilitychange',()=>{if(!SND.ctx)return;if(document.hidden)SND.ctx.suspend?.().catch(()=>{});else SND.ctx.resume?.().catch(()=>{})});
document.addEventListener('pointerup',()=>{if(SND.ctx&&SND.ctx.state!=='running'&&PREFS.sound)SND.ctx.resume().catch(()=>{})},{passive:true});
