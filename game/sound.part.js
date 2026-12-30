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
function drumVoice(d,hard){const f=(158+Math.random()*9)*(hard>.8?1:.97),modes=[[1,1,17],[1.59,.62,23],[2.14,.44,29],[2.3,.36,31],[2.92,.24,38],[3.6,.17,46]].map(([m,g,k])=>({m:m*(.99+Math.random()*.02),g:g*(.8+Math.random()*.4),k,ph:0})),wire=bandpass(2100+Math.random()*400,.55),wood=bandpass(520,2.2);let hp=0;
  for(let i=0;i<d.length;i++){const t=i/SOUND_RATE,n=white(),up=1+.22*hard*Math.exp(-t*60);let x=0;for(const q of modes){q.ph+=2*Math.PI*f*q.m*up/SOUND_RATE;x+=Math.sin(q.ph)*q.g*Math.exp(-t*q.k)}hp+=.42*(n-hp);
    const rattle=(1-Math.exp(-t*420))*(Math.exp(-t*(hard>.8?19:27))+.12*Math.exp(-t*8))*(.62+.38*Math.sin(modes[0].ph*2));
    d[i]=Math.tanh(1.2*(x*.62*hard*Math.min(1,t*1600)+(wire(n)*2.6+(n-hp)*.34)*rattle*(.55+.45*hard)+wood(n)*1.5*Math.exp(-t*60)+(n-hp)*.8*hard*Math.exp(-t*520)))}}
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
  // A rope-tension field drum: a tight calfskin over a deep wooden shell, gut snares rattling against the lower head.
  stick:[5,.42,d=>drumVoice(d,1)],tap:[5,.26,d=>drumVoice(d,.55)],
  bigDrum:[2,.95,d=>{const f=58+Math.random()*4,ph=[0,0,0,0];let a=0,c=0;for(let i=0;i<d.length;i++){const t=i/SOUND_RATE,k=1+.55*Math.exp(-t*30);let x=0;[[1,1,5.2],[1.59,.55,9],[2.14,.34,13],[3.3,.2,19]].forEach(([m,g,q],j)=>{ph[j]+=2*Math.PI*f*m*k/SOUND_RATE;x+=Math.sin(ph[j])*g*Math.exp(-t*q)});const n=white();a+=onePole(700)*(n-a);c+=onePole(190)*(n-c);d[i]=Math.tanh(1.3*(x*Math.min(1,t*900)+a*2.6*Math.exp(-t*55)+c*2.2*Math.exp(-t*17)))}}],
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
// Sustained instruments are levelled by their average, so that no note of a scale sticks out.
const LEVEL={harpsichord:.2,strings:.3,oboe:.4,bassoon:.4,trumpet:.4,flute:.4,horn:.28};
function evenLoud(d,k){if(!LEVEL[k])return;let q=0;const a=Math.round(SOUND_RATE*(k==='harpsichord'?.01:.1)),n=Math.round(SOUND_RATE*(k==='harpsichord'?.3:.9));for(let i=a;i<a+n;i++)q+=d[i]*d[i];const g=LEVEL[k]/Math.sqrt(q/n||1);for(let i=0;i<d.length;i++)d[i]*=g}
/* ============ the orchestra: instruments computed on the device ============ */
// One period of a tone from its harmonics, read at any speed: cheap enough for a phone.
function waveTable(f,amp){const n=2048,t=new Float32Array(n+1),top=Math.min(40,Math.floor(SOUND_RATE*.42/f));for(let h=1;h<=top;h++){const a=amp(h,h*f);if(a<.0005)continue;const ph=h*h*.7;for(let i=0;i<n;i++)t[i]+=a*Math.sin(2*Math.PI*h*i/n+ph)}t[n]=t[0];return t}
const readWave=(t,ph)=>{const x=(ph-Math.floor(ph))*2048,i=x|0;return t[i]+(t[i+1]-t[i])*(x-i)};
const bump=(f,c,w,g)=>g*Math.exp(-Math.pow(Math.log2(f/c)/w,2));
// A wooden body: each resonance [frequency, narrowness, strength] lifts or dips the tone around it.
function wood(d,list){for(const[fc,q,k]of list){const w=2*Math.PI*fc/SOUND_RATE,al=Math.sin(w)/(2*q),A=Math.sqrt(k),a0=1+al/A,b0=(1+al*A)/a0,b1=-2*Math.cos(w)/a0,b2=(1-al*A)/a0,a2=(1-al/A)/a0;let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<d.length;i++){const x=d[i],y=b0*x+b1*(x1-y1)+b2*x2-a2*y2;x2=x1;x1=x;y2=y1;y1=y;d[i]=y}}}
const ORCHESTRA={
  // Six players on each line. Each bows a bright, plain tone with his own pitch, vibrato and moment of entry; all of them sound
  // through one wooden body, whose resonances the vibrato sweeps across. That shimmer is what makes a bowed string sing.
  strings:{roots:[36,41,46,51,55,59,63,67,71,75,79,83,87],dur:2.6,fn(d,f){const size=f<130?.5:f<262?.72:1,bow=.11+Math.random()*.03,tone=(slope,top)=>waveTable(f,(h,x)=>Math.pow(h,-slope)*(.35+.65*Math.abs(Math.sin(Math.PI*h*bow)))/(1+Math.pow(x/top,4))),dark=tone(1.45,2600*size+900),open=tone(1,6200*size+1500);
    for(let v=0;v<6;v++){let ph=Math.random()*2048,drift=0,aim=0,sway=0;const off=1+(v-2.5)*.0011+(Math.random()-.5)*.0009,rate=5.1+Math.random()*1.1,p0=Math.random()*6.3,late=.16+Math.random()*.2,on=v?Math.random()*.014:0,wide=.0026+Math.random()*.0016;
      // the slow movements of arm and finger are worked out every 16 samples, which spares a phone
      const from=Math.ceil(on*SOUND_RATE);let o=0,step=0,vol=0;for(let i=from;i<d.length;i++){const q=i-from;if(q%16===0){const s=q/SOUND_RATE;if(q%640===0)aim=white();drift+=.0096*(aim-drift);const grow=Math.min(1,Math.max(0,(s-late)*2.4)),vib=Math.sin(2*Math.PI*rate*s+p0);sway=wide*grow*vib+drift*.0014-.004*Math.exp(-s*60);step=f*off*(1+sway)/SOUND_RATE*2048;
          o=.52+.3*Math.exp(-s*9)+.14*Math.sin(Math.PI*Math.min(1,s/1.4))*grow+.09*drift;vol=Math.min(1,s*85)*(.9+.12*drift)}
        ph+=step;if(ph>=2048)ph-=2048;const x=ph|0,w=ph-x,k=dark[x]+(dark[x+1]-dark[x])*w,l=open[x]+(open[x+1]-open[x])*w;d[i]+=(k+(l-k)*o)*vol}}
    const hiss=bandpass(2600*size,.7);let g=0;for(let i=0;i<d.length;i++){const s=i/SOUND_RATE;g+=.35*(white()-g);d[i]+=g*.8*Math.exp(-s*34)+hiss(white())*(.07+.3*Math.exp(-s*26))}
    wood(d,[[275,5,1.7],[455,7,2.2],[560,8,1.8],[760,6,.62],[1050,5,1.5],[1420,6,.6],[1850,7,1.35],[2350,3,1.9],[3050,4,1.7],[3900,5,1.15]].map(([x,q,k])=>[x*size,q,k]))}},
  // the same strings plucked with a finger
  pizz:{roots:[38,45,52,59,66,73],dur:1.1,fn(d,f){for(const[m,g]of[[1,1],[1.0024,.8],[.9979,.7]]){const len=SOUND_RATE/(f*m),n=Math.floor(len-.5),fr=len-.5-n,b=new Float32Array(n+1);let lp=0;for(let i=0;i<=n;i++){lp+=.3*(white()-lp);b[i]=lp}let i0=0,last=0,ap=0,x1=0;const c=(1-fr)/(1+fr),k=Math.pow(.001,1/(f*(.55+60/f)));
    for(let i=0;i<d.length;i++){const x=b[i0],y=k*(.5*x+.5*last);last=x;const o=c*y+x1-c*ap;x1=y;ap=o;b[i0]=o;i0=(i0+1)%Math.max(1,n);d[i]+=x*g}}
    let a=0;for(let i=0;i<d.length;i++){const s=i/SOUND_RATE;a+=.05*(white()-a);d[i]=d[i]*Math.min(1,s*500)+Math.sin(2*Math.PI*f*s)*.22*Math.exp(-s*7)+a*1.1*Math.exp(-s*70)}}},
  oboe:{roots:[60,66,72,78,84],dur:2.6,fn(d,f){const t=waveTable(f,(h,x)=>Math.pow(h,-.75)*(.16+bump(x,1050,.42,1)+bump(x,2850,.32,.55))/(1+Math.pow(x/5200,4)));let ph=0;const p0=Math.random()*6;
    for(let i=0;i<d.length;i++){const s=i/SOUND_RATE,v=Math.min(1,Math.max(0,(s-.2)*2.6)),w=Math.sin(2*Math.PI*5.4*s+p0);ph+=f*(1+.0034*v*w-.006*Math.exp(-s*45))/SOUND_RATE;d[i]=readWave(t,ph)*(1+.09*v*w)+white()*.012}}},
  bassoon:{roots:[38,45,52,59],dur:2.4,fn(d,f){const t=waveTable(f,(h,x)=>Math.pow(h,-.8)*(.12+bump(x,470,.4,1)+bump(x,1150,.35,.35))/(1+Math.pow(x/2600,4)));let ph=0;for(let i=0;i<d.length;i++){const s=i/SOUND_RATE;ph+=f*(1+.002*Math.sin(s*31)-.008*Math.exp(-s*40))/SOUND_RATE;d[i]=readWave(t,ph)+white()*.008}}},
  trumpet:{roots:[59,65,71,77,83],dur:2.2,fn(d,f){const soft=waveTable(f,(h,x)=>Math.pow(h,-1.3)*(1+bump(x,1200,.6,.8))),loud=waveTable(f,(h,x)=>Math.pow(h,-.62)*(1+bump(x,1300,.6,.9))/(1+Math.pow(x/4300,4)));let ph=0;for(let i=0;i<d.length;i++){const s=i/SOUND_RATE,b=Math.min(1,s*16)*(.4+.6*Math.exp(-s*3));ph+=f*(1-.015*Math.exp(-s*40)+.0014*Math.sin(s*32))/SOUND_RATE;d[i]=readWave(soft,ph)*(1-b)+readWave(loud,ph)*b*.75}}},
  flute:{roots:[62,67,72,77,82,87],dur:2.8,fn(d,f){const t=waveTable(f,h=>[0,1,.36,.15,.05,.025,.01][h]||0),bp=bandpass(Math.min(f*2,5000),2.2);let ph=0;const p0=Math.random()*6;
    for(let i=0;i<d.length;i++){const s=i/SOUND_RATE,v=Math.min(1,Math.max(0,(s-.22)*2.4)),w=Math.sin(2*Math.PI*5.1*s+p0);ph+=f*(1+.0042*v*w-.012*Math.exp(-s*38))/SOUND_RATE;d[i]=readWave(t,ph)*(1+.1*v*w)+bp(white())*(.1+.5*Math.exp(-s*26))}}},
  // A two-manual harpsichord: two strings at pitch and one an octave up, each plucked by its own quill a moment apart,
  // ringing in a cypress case. High notes die sooner than low ones.
  harpsichord:{roots:[36,41,46,51,55,59,63,67,71,75,79,83,87],dur:3,fn(d,f){const quill=(m,g,at,near,ring)=>{const len=SOUND_RATE/(f*m)-.05,n=Math.floor(len-.1),fr=len-n,b=new Float32Array(n),k=Math.pow(.001,1/(f*m*ring));
      for(let h=1;h<=Math.min(90,n>>1);h++){const a=Math.pow(h,-.48)*Math.sin(Math.PI*h*near),q=h*h*.012;for(let i=0;i<n;i++)b[i]+=a*Math.sin(2*Math.PI*h*i/n+q)}
      let p=0,last=0,ap=0,x1=0;const c=(1-fr)/(1+fr);for(let i=Math.round(at*SOUND_RATE);i<d.length;i++){const x=b[p],y=k*(.95*x+.05*last);last=x;const o=c*y+x1-c*ap;x1=y;ap=o;b[p]=o;if(++p>=n)p=0;d[i]+=x*g}};
    const ring=Math.max(2.4,6.6-Math.log2(f/65)*1.15);quill(1,1,0,.12,ring);quill(1.0009,.8,.004,.19,ring*.92);quill(2.0011,.42,.007,.15,ring*.62);
    let a=0;for(let i=0;i<2600;i++){const s=i/SOUND_RATE;a+=.3*(white()-a);d[i]+=a*.5*Math.exp(-s*190)+Math.sin(2*Math.PI*155*s)*.12*Math.exp(-s*46)}
    wood(d,[[190,3,1.5],[410,4,1.5],[820,3,1.25],[1700,2,1.35],[3300,1.5,1.5],[6500,1.2,.7]])}},
  horn:{roots:[45,50,55,60,65,70],dur:2.6,fn(d,f){const soft=waveTable(f,(h,x)=>Math.pow(h,-1.9)*(1+bump(x,420,.6,1))),loud=waveTable(f,(h,x)=>Math.pow(h,-1.05)*(1+bump(x,600,.7,1))/(1+Math.pow(x/2100,4)));let ph=0,q=.3;
    for(let i=0;i<d.length;i++){const s=i/SOUND_RATE,b=Math.min(1,s*9)*(.45+.55*Math.exp(-s*2.2));ph+=f*(1-.02*Math.exp(-s*30)+.0016*Math.sin(s*29))/SOUND_RATE;q+=f*1.0016/SOUND_RATE;d[i]=(readWave(soft,ph)*(1-b)+readWave(loud,ph)*b*.8)+.5*readWave(soft,q)}}},
  timpani:{roots:[41,48],dur:1.9,fn(d,f){const m=[[1,1,2.1],[1.504,.55,3],[1.742,.2,5],[2,.3,3.8],[2.245,.14,6],[2.98,.1,8]];let a=0;for(let i=0;i<d.length;i++){const s=i/SOUND_RATE;let x=0;for(const[r,g,k]of m)x+=g*Math.sin(2*Math.PI*f*r*s*(1+.012*Math.exp(-s*22)))*Math.exp(-s*k);a+=.12*(white()-a);d[i]=x+a*2.2*Math.exp(-s*38)}}},
};
/* The music. Themes by Beethoven, Mozart, Vivaldi and Petzold (all long free to use) and a few written for this game, set for
   this small orchestra: strings carry the tune, woodwinds answer, horns, trumpets and timpani join when it grows loud.
   The harpsichord only fills in quietly behind the baroque pieces.
   A note is name+octave, then /units when longer than one; r rests. sub: units in one step. A chord lasts a bar, or /steps;
   "!" after a chord: everybody plays the tune together. Each entry of passes is one time through, with its own players:
   v [instrument, shift, loudness, side], fig the inner parts, bass the lower ones. */
const TURCA_A='c5/2 r/2 d5 c5 b4 c5 e5/2 r/2 f5 e5 d#5 e5 b5 a5 g#5 a5 b5 a5 g#5 a5 c6/4 a5/2 c6/2 b5/2 a5/2 g5/2 a5/2 b5/2 a5/2 g5/2 a5/2 b5/2 a5/2 g5/2 f#5/2 e5/4',TURCA_AC='Am Am Am Am Em Em Em/2 B7/2 Em';
const JOY_A='f#5/2 f#5/2 g5/2 a5/2 a5/2 g5/2 f#5/2 e5/2 d5/2 d5/2 e5/2 f#5/2',JOY_AC='D A7/4 D/2 A7/2 Bm/4 A7/2 D/2';
/* Two concertos written for this game, in the manner of the Italian and German concertos of 1720: three groups of strings that
   hand one lively figure to each other, over a harpsichord that never rests and now and then plays alone. The map piece is in
   G major; the battle piece turns the same figure to G minor, on the drummers' pace.
   Each section: c chords, v and w the violins, a violas, b cellos and double bass, h harpsichord, p loudness. Without a line of
   their own the second violins and violas play along under the first; a word instead names a way to accompany. */
const G_THEME={key:'G',p:1,cem:'cont',c:'G/8 C/4 G/4 D7/8 G/4 D7/4 Em7/4 Am7/4 D7/4 G/4 C/4 G/2 D/2 G!/8',
  v:'d6/2 b5 c6 d6/2 g5 a5 b5/2 g5 a5 b5/2 d5 d5 e5/2 c6 b5 c6/2 e5 f#5 g5/2 b5 a5 b5/2 d5 e5 f#5/2 d6 c6 d6/2 f#5 g5 a5/2 c6 b5 c6/2 a5 c6 b5 d6 c6 b5 g5 b5 a5 g5 a5 c6 b5 a5 f#5 a5 g5 f#5 d6/4 b5 c6 d6 b5 c6/8 c6/4 a5 b5 c6 a5 b5/8 e6/2 d6 c6 e6/2 c6 a5 b5/2 c6 d6 a5/3 g5 g5/2 b4 c5 d5/2 g4 a4 b4/2 g4 a4 g4/4',
  w:'b5/2 g5 a5 b5/2 d5 f#5 g5/2 d5 f#5 g5/2 b4 b4 c5/2 g5 g5 g5/2 c5 d5 d5/2 g5 f#5 g5/2 b4 c5 d5/2 f#5 a5 f#5/2 d5 e5 f#5/2 a5 g5 a5/2 f#5 a5 g5 b5 a5 g5 d5 g5 f#5 e5 f#5 a5 g5 f#5 d5 f#5 e5 d5 g5/8 g5/4 e5 f#5 g5 e5 f#5/8 f#5/4 d5 e5 f#5 d5 e5/2 g5 g5 g5/2 e5 e5 g5/2 a5 b5 f#5/3 g5 g5/2 b4 c5 d5/2 g4 a4 b4/2 g4 a4 g4/4',
  a:'d5/2 d5 d5 d5/2 b4 d5 d5/2 b4 d5 d5/2 g4 g4 g4/2 e5 d5 e5/2 g4 a4 b4/2 d5 d5 d5/2 g4 g4 a4/2 a4 e5 a4/2 a4 c5 d5/2 f#5 e5 f#5/2 d5 f#5 d5/2 d5 d5 d5/2 d5 b4 c5/2 a4 b4 c5/2 a4 c5 b4/2 e4 e4 g4/2 b4 b4 e4/2 a4 a4 c5/2 e4 e4 a4/2 d4 d4 f#4/2 a4 a4 d4/2 g4 g4 b4/2 d4 d4 g4/2 b4 c5 g4/2 a4 c5 d5/2 e5 g5 d5/3 b4 g4/2 b3 c4 d4/2 g3 a3 b3/2 g3 a3 g3/4',
  b:'g3/2 d3/2 b2/2 d3/2 g2/2 b2/2 d3/2 b2/2 c3/2 e3/2 g3/2 c3/2 b2/2 d3/2 g3/2 g2/2 d3/2 f#3/2 a3/2 d3/2 c3/2 a2/2 f#2/2 d2/2 g2/2 g3/2 b2/2 g2/2 f#2/2 a2/2 d3/2 f#2/2 e3/2 g3/2 b3/2 e3/2 a2/2 c3/2 e3/2 a2/2 d3/2 f#3/2 a3/2 d3/2 g2/2 b2/2 d3/2 g2/2 c3/2 d3/2 e3/2 c3/2 d3/2 d3/2 d2/2 d2/2 g3/2 b2 c3 d3/2 g2 a2 b2/2 g2 a2 g2/4'};
const GM_THEME={key:'Gm',p:1,cem:'cont',c:'Gm/8 Cm/4 D7/4 Gm/4 F/4 Eb/4 D/4 Gm/4 Cm/4 F/4 Bb/4 Eb/4 D7/4 Gm!/8',
  v:'d6/2 bb5 c6 d6/2 g5 a5 bb5/2 g5 a5 bb5/2 d5 d5 eb5/2 c6 bb5 c6/2 eb5 eb5 d5/2 c6 bb5 c6/2 f#5 a5 bb5 g5 d5 g5 bb5 g5 d5 g5 a5 f5 c5 f5 a5 f5 c5 f5 g5 eb5 bb4 eb5 g5 eb5 bb4 eb5 f#5 d5 a4 d5 f#5 a5 g5 f#5 g5/2 bb5 a5 bb5/2 g5 bb5 c6/2 eb6 d6 eb6/2 g5 g5 f5/2 a5 g5 a5/2 f5 a5 bb5/2 d6 c6 d6/2 f5 f5 g5/2 bb5 a5 bb5/2 eb6 d6 c6 bb5 a5 g5 f#5 g5 a5 f#5 g5/2 bb4 c5 d5/2 g4 a4 bb4/2 g4 a4 g4/4',
  a:'d5/2 d5 d5 d5/2 bb4 d5 d5/2 bb4 d5 d5/2 g4 g4 g4/2 eb5 d5 eb5/2 g4 g4 f#4/2 a4 g4 a4/2 d5 d5 d5/2 bb4 bb4 d5/2 bb4 bb4 c5/2 a4 a4 c5/2 a4 a4 bb4/2 g4 g4 bb4/2 g4 g4 a4/2 f#4 f#4 a4/2 d5 d5 bb4/2 d5 d5 d5/2 bb4 bb4 g4/2 c5 bb4 c5/2 eb5 eb5 c5/2 f5 e5 f5/2 c5 c5 d5/2 bb4 a4 bb4/2 d5 d5 bb4/2 eb5 eb5 g5/2 bb4 bb4 a4/2 d5 d5 d5/2 d5 c5 bb4/2 bb3 c4 d4/2 g3 a3 bb3/2 g3 a3 g3/4',
  b:'g2/2 g3/2 d3/2 bb2/2 g2/2 bb2/2 d3/2 g2/2 c3/2 eb3/2 g3/2 c3/2 d3/2 f#3/2 a3/2 d3/2 g3/2 g3/2 g2/2 g2/2 f3/2 f3/2 f2/2 f2/2 eb3/2 eb3/2 eb2/2 eb2/2 d3/2 d3/2 d2/2 d2/2 g2/2 bb2/2 d3/2 g3/2 c3/2 eb3/2 g3/2 c3/2 f2/2 a2/2 c3/2 f3/2 bb2/2 d3/2 f3/2 bb2/2 eb3/2 g3/2 eb3/2 c3/2 d3/2 d3/2 d2/2 d2/2 g3/2 bb2 c3 d3/2 g2 a2 bb2/2 g2 a2 g2/4'};
const SCORES={
  concerto:{by:'written for this game',loud:1,spb:.33,bar:8,sub:2,concert:[G_THEME,
    // the harpsichord alone, with plucked basses, on its way to D
    {key:'G',p:.8,solo:1,v:'rest',a:'touch',c:'G/8 D/8 Em/4 C/4 G/4 D7/4 Em/4 A7/4',
      h:'b5 g5 a5 b5 d6 b5 c6 d6 g6 d6 b5 d6 g5 b5 a5 g5 a5 f#5 g5 a5 c6 a5 b5 c6 d6 a5 f#5 a5 d5 f#5 e5 d5 g5 e5 f#5 g5 b5 g5 a5 b5 c6 g5 e5 g5 c6 e6 d6 c6 b5 d6 g5 b5 d5 g5 b4 d5 c5 a4 b4 c5 d5 f#5 e5 d5 e5 g5 b5 g5 e6 b5 g5 b5 c#6 a5 g5 a5 e5 a5 c#5 e5',
      b:'g2/4 b2/4 d3/4 g3/4 f#3/4 d3/4 f#2/4 a2/4 e3/4 b2/4 c3/4 e3/4 d3/4 g3/4 d3/4 d2/4 g2/4 e2/4 c#3/4 a2/4'},
    {key:'D',p:.85,solo:1,w:'rest',a:'touch',c:'D/4 Bm/4 Em/4 A7/4 D/8',v:'r/46 f#5 g5',
      h:'d5 f#5 a5 f#5 d6 a5 f#5 a5 b5 d6 c#6 d6 f#5 b5 a5 b5 g5 b5 a5 g5 e5 g5 f#5 e5 c#5 e5 g5 e5 a5 g5 f#5 e5 f#5 a5 d6 a5 f#5 a5 d5 f#5 d5/2 a4/2 d4/4',
      b:'d3/4 f#3/4 b2/4 d3/4 e3/4 g3/4 a3/4 a2/4 d3/4 a2/4 d2/8'},
    {key:'D',p:1,cem:'cont',c:'D/8 G/4 D/4 Em/4 A7/4 D!/8',
      v:'a5/2 f#5 g5 a5/2 d5 e5 f#5/2 d5 e5 f#5/2 a4 a4 b4/2 g5 f#5 g5/2 b4 c#5 d5/2 f#5 e5 f#5/2 d5 e5 g5/2 b5 a5 g5/2 e5 f#5 e5/2 c#5 d5 e5/2 a5 c#6 d6/2 f#5 g5 a5/2 d5 e5 f#5/2 d5 e5 d5/4',
      b:'d3/2 a2/2 f#2/2 a2/2 d3/2 f#3/2 a3/2 f#3/2 g3/2 b3/2 g3/2 g2/2 f#2/2 a2/2 d3/2 d2/2 e3/2 g3/2 b2/2 g2/2 a2/2 c#3/2 e3/2 a2/2 d3/2 f#2 g2 a2/2 d2 e2 f#2/2 d2 e2 d2/4'},
    // violins and violas answer each other down the circle of fifths
    {key:'G',p:.8,cem:'cont',c:'Bm/4 Em/4 Am/4 D/4 G/4 C/4 F#o/4 B7/4',
      v:'d6/2 b5 c6 d6/2 f#5 f#5 g5/8 c6/2 a5 b5 c6/2 e5 e5 f#5/8 b5/2 g5 a5 b5/2 d5 d5 e5/8 a5/2 f#5 g5 a5/2 c6 a5 b5/8',
      w:'b5/2 f#5 a5 b5/2 d5 d5 e5/8 a5/2 e5 g5 a5/2 c5 c5 d5/8 g5/2 d5 f#5 g5/2 b4 b4 c5/8 f#5/2 c5 e5 f#5/2 a5 f#5 d#5/8',
      a:'f#4/8 b4/2 g4 a4 b4/2 e4 e4 e4/8 a4/2 f#4 g4 a4/2 d4 d4 d4/8 g4/2 e4 f#4 g4/2 c4 c4 c4/8 f#4/2 d#4 e4 f#4/2 b3 b3',
      b:'b2/2 d3/2 f#3/2 b2/2 e3/2 g3/2 b3/2 e3/2 a2/2 c3/2 e3/2 a2/2 d3/2 f#3/2 a3/2 d3/2 g2/2 b2/2 d3/2 g2/2 c3/2 e3/2 g3/2 c3/2 f#2/2 a2/2 c3/2 f#3/2 b2/2 d#3/2 f#3/2 b2/2'},
    // the strings sing, the harpsichord ripples beneath
    {key:'G',p:.78,cem:'arp',c:'Em/8 Am/4 D7/4 G/4 C/4 Am/4 G/2 D/2',a:'hold',
      v:'b5/6 c6 b5 e6/6 d6/2 c6/6 b5 a5 d6/6 c6/2 b5/6 a5 g5 c6/6 b5/2 a5/4 c6/4 b5/2 g5/2 a5/2 f#5/2',
      w:'g5/8 b5/6 b5/2 a5/6 g5 e5 f#5/6 a5/2 g5/6 f#5 d5 e5/6 g5/2 e5/4 a5/4 g5/2 d5/2 f#5/2 d5/2',
      b:'e3/4 g3/4 e3/4 e2/4 a2/4 c3/4 f#3/4 d3/4 g3/4 b2/4 e3/4 c3/4 c3/4 a2/4 d3/4 d2/4'},
    // the harpsichord runs over a held D until everybody returns
    {key:'G',p:.8,solo:1,swell:1,c:'D/8 G/8 Am/4 D7/4 D7/8',w:'rest',a:'hold',v:'r/62 b5 c6',
      h:'d5 f#5 a5 f#5 d6 a5 f#5 a5 d5 f#5 a5 c6 b5 a5 g5 f#5 g5 b5 d6 b5 g6 d6 b5 d6 g5 b5 e6 d6 c6 b5 a5 g5 a5 c6 e6 c6 a6 e6 c6 e6 c6 a5 f#5 a5 d6 c6 b5 a5 d5 e5 f#5 g5 a5 g5 a5 b5 c6 b5 c6 d6 e6 d6 e6 f#6',
      b:'d3/16 d3/8 d2/8 d3/16 d2/8 d2/8'},
    G_THEME]},
  fieldconcerto:{by:'written for this game',loud:1,spb:.26,bar:8,sub:2,concert:[GM_THEME,
    // the cellos lead, the violins hold on above
    {key:'Gm',p:.9,cem:'arp',c:'Gm/8 Cm/4 F/4 Bb/4 Eb/4 Cm/4 D/4',a:'motor',
      v:'g5/8 bb5/8 eb6/8 c6/8 d6/8 bb5/8 c6/4 eb6/4 d6/4 f#5/4',w:'d5/8 g5/8 g5/8 a5/8 f5/8 g5/8 g5/4 c6/4 a5/4 a4/4',
      b:'g3/2 bb2 c3 d3/2 g2 a2 bb2/2 g2 a2 bb2/2 g2 bb2 c3/2 eb3 d3 eb3/2 c3 d3 a2/2 c3 bb2 c3/2 f2 a2 bb2/2 d3 c3 d3/2 bb2 d3 eb3/2 g3 f3 g3/2 eb3 d3 c3/2 eb3 d3 c3/2 g2 c3 d3/2 f#3 e3 f#3/2 d3 d3'},
    {key:'Gm',p:.85,solo:1,c:'Bb/4 F/4 Gm/4 D/4 Eb/4 Bb/4 Cm/4 D/4',v:'rest',a:'stab',
      h:'d6 bb5 f5 bb5 d6 f6 eb6 d6 c6 a5 f5 a5 c6 eb6 d6 c6 bb5 g5 d5 g5 bb5 d6 c6 bb5 a5 f#5 d5 f#5 a5 c6 bb5 a5 g5 eb5 bb4 eb5 g5 bb5 a5 g5 f5 d5 bb4 d5 f5 bb5 a5 bb5 c6 g5 eb5 g5 c6 eb6 d6 c6 d6 a5 f#5 a5 d5 f#5 a5 d6',
      b:'bb2/4 bb3/4 a3/4 f3/4 g3/4 g2/4 f#3/4 d3/4 eb3/4 eb2/4 d3/4 bb2/4 c3/4 c3/4 d3/4 d2/4'},
    {key:'Dm',p:1,cem:'cont',c:'Dm/8 Gm/4 A7/4 Dm/4 C/4 Bb/4 A/4',a:'motor',
      v:'a5/2 f5 g5 a5/2 d5 e5 f5/2 d5 e5 f5/2 a5 a5 bb5/2 g5 a5 bb5/2 d6 bb5 a5/2 c#6 b5 c#6/2 a5 a5 d6 a5 f5 a5 d6 a5 f5 a5 e5 g5 c6 g5 e5 g5 c6 g5 d5 f5 bb5 f5 d5 f5 bb5 f5 c#5 e5 a5 g5 a5 g5 f5 e5',
      b:'d3/2 a2/2 f2/2 a2/2 d3/2 f3/2 a3/2 d3/2 g2/2 bb2/2 d3/2 g3/2 a2/2 c#3/2 e3/2 a2/2 d3/2 d3/2 d2/2 d2/2 c3/2 c3/2 c2/2 c2/2 bb2/2 bb2/2 bb2/2 bb2/2 a2/2 a2/2 a2/2 a2/2'},
    // first and second violins lean on each other's notes, falling by fifths
    {key:'Gm',p:.95,cem:'arp',c:'Dm7/4 Gm7/4 C7/4 F/4 Bb/4 Eb/4 Ao/4 D/4',a:'motor',
      v:'c6/4 a5 bb5 c6 a5 bb5/8 bb5/4 g5 a5 bb5 g5 a5/8 a5/4 f5 g5 a5 f5 g5/8 eb6/4 c6 d6 eb6 c6 d6/4 c6/2 a5/2',
      w:'f5/8 f5/4 d5 eb5 f5 d5 e5/8 e5/4 c5 d5 e5 c5 d5/8 d5/4 bb4 c5 d5 bb4 g5/8 f#5/4 a5/2 f#5/2',
      b:'d3/2 f3/2 a3/2 d3/2 g2/2 bb2/2 d3/2 g3/2 c3/2 e3/2 g3/2 c3/2 f2/2 a2/2 c3/2 f3/2 bb2/2 d3/2 f3/2 bb2/2 eb3/2 g3/2 bb3/2 eb3/2 a2/2 c3/2 eb3/2 a2/2 d3/2 f#3/2 a3/2 d3/2'},
    GM_THEME]},
  joy:{by:'Beethoven, Ninth Symphony',loud:1,spb:.25,bar:8,
    chords:`${JOY_AC} D/4 A/4 ${JOY_AC} A7/4 D/4 A/4 D/4 A/4 D/4 A7/4 B7/2 Em/2 E7/4 A7/2 D/2 ${JOY_AC} A7/4 D/4`,
    tune:`${JOY_A} f#5/3 e5 e5/4 ${JOY_A} e5/3 d5 d5/4 e5/2 e5/2 f#5/2 d5/2 e5/2 f#5 g5 f#5/2 d5/2 e5/2 f#5 g5 f#5/2 e5/2 d5/2 e5/2 a4/2 f#5/4 f#5/2 g5/2 a5/2 a5/2 g5/2 f#5/2 e5/2 d5/2 d5/2 e5/2 f#5/2 e5/3 d5 d5/4`,
    passes:[{v:[['strings',-12,.24,-.2],['bassoon',-24,.1,.1]],fig:'none',bass:'hold'},{v:[['strings',0,.24,.15],['oboe',0,.07,.05]],fig:'murmur',bass:'walk',winds:1},{v:[['strings',0,.27,.2],['strings',12,.1,.3],['trumpet',0,.13,-.1],['oboe',0,.08,0]],fig:'pulse',bass:'walk',winds:1,horns:1,timp:1}]},
  sonata:{by:'Mozart, Piano Sonata in A',loud:1.15,spb:.19,bar:12,pulse:6,
    chords:'A E F#m/6 E/6 A/6 E/6 A E F#m/4 E/2 A/4 D/2 A/4 E7/2 A/6 A E A E F#m/4 E/2 A/4 D/2 A/4 E7/2 A/6 A/8 D/4 A/4 E7/2 A/6',
    tune:'c#5/3 d5 c#5/2 e5/4 e5/2 b4/3 c#5 b4/2 d5/4 d5/2 a4/4 a4/2 b4/4 b4/2 c#5/4 e5/2 d5/2 c#5/2 b4/2 c#5/3 d5 c#5/2 e5/4 e5/2 b4/3 c#5 b4/2 d5/4 d5/2 a4/4 b4/2 c#5/4 d5/2 c#5/4 b4/2 a4/6 e5/3 f#5 e5/2 e5/2 d5/2 c#5/2 d5/3 e5 d5/2 d5/2 c#5/2 b4/2 c#5/3 d5 c#5/2 e5/4 e5/2 b4/3 c#5 b4/2 d5/4 d5/2 a4/4 b4/2 c#5/4 d5/2 c#5/4 b4/2 a4/6 c#5/3 d5 c#5/2 e5/4 a5/2 c#5/4 b4/2 a4/6',
    bass:'a3/3 b3 a3/2 c#4/4 c#4/2 g#3/3 a3 g#3/2 b3/4 b3/2 f#3/4 f#3/2 g#3/4 g#3/2 a3/6 e3/6 a3/3 b3 a3/2 c#4/4 c#4/2 g#3/3 a3 g#3/2 b3/4 b3/2 f#3/4 g#3/2 a3/4 d3/2 e3/4 e3/2 a2/6 a3/6 a3/6 g#3/6 e3/6 a3/3 b3 a3/2 c#4/4 c#4/2 g#3/3 a3 g#3/2 b3/4 b3/2 f#3/4 g#3/2 a3/4 d3/2 e3/4 e3/2 a2/6 a3/6 a3/2 d3/4 e3/4 e3/2 a2/6',
    passes:[{v:[['strings',0,.24,.15]],fig:'hold',soft:.8},{v:[['oboe',0,.12,.1],['flute',12,.05,-.15]],fig:'murmur',soft:.8,horns:.6},{v:[['strings',0,.24,.2],['strings',12,.08,.3],['oboe',0,.06,-.1]],fig:'murmur',winds:1,horns:1}]},
  spring:{by:'Vivaldi, The Four Seasons',loud:1.4,spb:.27,bar:8,sub:2,continuo:1,
    chords:'E E E/4 B/4 E E E/4 B/2 E/2 E/4 A/2 E/2 E/4 A/2 E/2 A/2 E/2 B7/2 E/2 E/4 A/2 E/2 E/4 A/2 E/2 A/2 E/2 B7/2 E/2',
    tune:Array(2).fill('g#5/2 g#5/2 g#5/2 f#5 e5 b5/6 b5 a5 g#5/2 g#5/2 g#5/2 f#5 e5 b5/6 b5 a5 g#5/2 a5 b5 a5/2 g#5/2 f#5/2 d#5/2 b4/2 e5/2').join(' ')+' '+Array(2).fill('b5/2 a5 g#5 a5/2 b5/2 c#6/2 b5/4 e5/2 b5/2 a5 g#5 a5/2 b5/2 c#6/2 b5/4 e5/2 c#6/2 b5/2 a5/2 g#5/2 f#5/3 e5 e5/4').join(' '),
    passes:[{v:[['strings',0,.24,.2],['strings',-12,.08,-.2]],fig:'pulse',bass:'eighth'},{v:[['strings',0,.15,.25],['flute',0,.09,-.2]],fig:'pizz',bass:'pizz',soft:.75},{v:[['strings',0,.24,.2],['oboe',0,.07,0],['strings',-12,.08,-.2]],fig:'pulse',bass:'eighth',horns:.6}]},
  minuet:{by:'Petzold, Minuet in G',loud:1.2,spb:.235,bar:6,continuo:1,
    chords:'G G C G Am G D D G G C G Am G D G G D Em A A G D D G C G D D C G G',
    tune:'d5/2 g4 a4 b4 c5 d5/2 g4/2 g4/2 e5/2 c5 d5 e5 f#5 g5/2 g4/2 g4/2 c5/2 d5 c5 b4 a4 b4/2 c5 b4 a4 g4 f#4/2 g4 a4 b4 g4 a4/6 d5/2 g4 a4 b4 c5 d5/2 g4/2 g4/2 e5/2 c5 d5 e5 f#5 g5/2 g4/2 g4/2 c5/2 d5 c5 b4 a4 b4/2 c5 b4 a4 g4 a4/2 b4 a4 g4 f#4 g4/6 b5/2 g5 a5 b5 g5 a5/2 d5 e5 f#5 d5 g5/2 e5 f#5 g5 d5 c#5/2 b4 c#5 a4/2 a4 b4 c#5 d5 e5 f#5 g5/2 f#5/2 e5/2 f#5/2 a4/2 c#5/2 d5/6 d5/2 g4 f#4 g4/2 e5/2 g4 f#4 g4/2 d5/2 c5/2 b4/2 a4 g4 f#4 g4 a4/2 d4 e4 f#4 g4 a4 b4 c5/2 b4/2 a4/2 b4 d5 g4/2 f#4/2 g4/6',
    bass:'g3/4 a3/2 b3/6 c4/6 b3/6 a3/6 g3/6 d4/2 b3/2 g3/2 d4/2 d3 c4 b3 a3 b3/4 a3/2 g3/2 b3/2 g3/2 c4/6 b3/2 c4 b3 a3 g3 a3/4 f#3/2 g3/4 b3/2 c4/2 d4/2 d3/2 g3/4 g2/2 g3/6 f#3/6 e3/2 g3/2 e3/2 a3/4 a2/2 a3/6 b3/2 d4/2 c#4/2 d4/2 f#3/2 a3/2 d4/2 d3/2 c4/2 b3/6 c4/6 b3/2 a3/2 g3/2 d4/4 r/2 d3/4 f#3/2 e3/2 g3/2 f#3/2 g3/2 b2/2 d3/2 g3/2 d3/2 g2/2',
    passes:[{v:[['strings',0,.23,.15]],fig:'hold',soft:.8},{v:[['oboe',0,.12,.1],['flute',12,.05,-.15]],fig:'pizz',soft:.8,winds:1}]},
  pastoral:{loud:1,spb:.27,bar:6,continuo:1,
    chords:'Em Am D G C Am B B Em C G D Am Em B Em',
    tune:'e5/3 g5/2 f#5 e5/3 c5/2 d5 f#5/3 a5/2 g5 d5/3 b4/3 e5/2 g5 c6/2 b5 a5/3 e5/2 c5 b4/2 d#5 f#5/2 a5 f#5/3 d#5/3 g5/3 b5/2 a5 g5/3 e5/2 c5 d5/2 g5 b5/2 a5 f#5/3 d5/3 c5/2 e5 a5/2 g5 g5/2 f#5 e5/2 b4 d#5/2 f#5 b5/2 a5 e5/6',
    passes:[{v:[['flute',0,.15,-.1]],fig:'pizz',bass:'pizz',soft:.85},{v:[['strings',0,.22,.2],['oboe',0,.07,-.1]],fig:'murmur',bass:'walk',winds:1},{v:[['flute',0,.12,-.1],['strings',-12,.15,.25]],fig:'murmur',bass:'walk',horns:.7}]},
  forty:{by:'Mozart, Symphony No. 40',loud:1,spb:.155,bar:8,
    chords:'Gm Gm Gm Gm Cm D7 D7 D7 Gm D7 Gm D7 Gm Cm/4 A7/4 D Gm/4 D/4 D!',
    tune:'r/6 eb5 d5 d5/2 eb5 d5 d5/2 eb5 d5 d5/2 bb5/2 r/2 bb5 a5 g5/2 g5 f5 eb5/2 eb5 d5 c5/2 c5/2 r/2 d5 c5 c5/2 d5 c5 c5/2 d5 c5 c5/2 a5/2 r/2 a5 g5 f#5/2 f#5 eb5 d5/2 d5 c5 bb4/2 bb4/2 r/2 bb5 a5 a5/2 c6/2 f#5/2 a5/2 g5/2 d5/2 r/2 bb5 a5 a5/2 c6/2 f#5/2 a5/2 g5/2 g5 a5 bb5/2 g5/2 eb5/4 c#5/4 d5/2 d5 d5 d5/2 d5/2 bb5/4 a5/4 d5/2 d5 d5 d5/4',
    passes:[{v:[['strings',0,.2,.2],['strings',-12,.12,.05]],fig:'pulse',bass:'root'},{v:[['strings',0,.23,.2],['strings',-12,.12,.05],['oboe',0,.07,-.1]],fig:'pulse',bass:'root',winds:1},{v:[['strings',0,.25,.2],['strings',-12,.12,.05],['flute',0,.08,-.1]],fig:'tremolo',bass:'eighth',winds:1,horns:1}]},
  winter:{loud:.95,spb:.29,bar:8,
    chords:'Am F C G Dm Am E E Am G F C Dm Am E Am',
    tune:'a4/2 e5/4 d5 c5 c5/3 b4 a4/2 f4/2 g4/2 c5/2 e5/3 d5 d5/4 b4/4 f5/3 e5 d5/2 a4/2 e5/3 d5 c5/4 b4/2 c5 d5 e5/2 g#4/2 b4/8 a5/3 g5 e5/2 c5/2 g5/3 f5 d5/2 b4/2 f5/3 e5 c5/2 a4/2 e5/4 g5/4 f5/2 e5 d5 a5/4 e5/3 d5 c5/2 a4/2 b4/2 g#4/2 e5/2 d5 b4 a4/8',
    passes:[{v:[['strings',0,.24,.2],['strings',-12,.09,-.1]],fig:'murmur',bass:'walk',timp:.6},{v:[['oboe',0,.12,.1],['strings',-12,.14,.25]],fig:'pulse',bass:'walk',winds:1,horns:1,timp:1}]},
  folia:{by:'La Folia, a dance of the 1600s',loud:1.1,spb:.27,bar:6,continuo:1,
    chords:'Dm A Dm C F C Dm A Dm A Dm C F C Dm/2 A/4 Dm',
    tune:'d5/2 d5/3 e5 c#5/4 a4/2 d5/2 d5/3 e5 e5/4 c5/2 f5/2 f5/3 g5 e5/4 c5/2 d5/2 d5/3 e5 c#5/4 a4/2 d5/2 d5/3 e5 c#5/4 a4/2 d5/2 d5/3 e5 e5/4 c5/2 f5/2 f5/3 g5 e5/4 c5/2 d5/2 c#5/3 d5 d5/6',
    passes:[{v:[['strings',0,.24,.15],['strings',-9,.06,-.1]],fig:'hold',bass:'walk',soft:.85},{v:[['oboe',0,.12,.1],['bassoon',-24,.08,-.1]],fig:'murmur',bass:'pizz'},{v:[['strings',0,.26,.2],['strings',12,.09,.3],['strings',-12,.09,-.1]],fig:'run',bass:'eighth',winds:1,horns:1,timp:1}]},
  // Battle pieces keep the drummers' pace: .26 a step, two steps to a footfall.
  fate:{by:'Beethoven, Fifth Symphony',loud:.95,spb:.26,bar:8,sub:2,
    chords:'Cm! G! Cm Cm/4 G/4 Cm Cm/4 G/4 Cm/4 G/4 Fm! G/4 G7/4 Cm/4 G/4 Cm/4 Fm/4 Cm Cm/2 G/2 Cm/4 Bb! Eb/4 Bb7/4 Eb/4 Bb7/4 Eb/4 Bb7/4 Eb/4 Cm/4 Fm/4 Cm/4 G! G',
    tune:'r g4 g4 g4 eb4/12 r f4 f4 f4 d4/12 r g4 g4 g4 r ab4 ab4 ab4 r eb5 eb5 eb5 c5/4 r g4 g4 g4 r ab4 ab4 ab4 r f5 f5 f5 d5/4 r g5 g5 f5 eb5/4 r g5 g5 f5 eb5/4 r g5 g5 f5 eb5/4 r g5 g5 f5 d5/4 r g5 g5 f5 eb5/4 d5/4 g5/4 r ab5 ab5 ab5 f5/12 r d5 d5 d5 b4/4 r g4 g4 g4 f5/4 r c5 c5 c5 eb5/4 r d5 d5 d5 f5/4 r eb5 eb5 eb5 g5/4 r f5 f5 f5 ab5/4 c6/2 g5/2 eb5/2 c5/2 g5/2 eb5/2 c5/2 g4/2 c6/4 b5/4 c6/4 r/4 r bb4 bb4 bb4 eb5/4 f5/4 bb4/4 bb4/2 eb5/2 d5/2 eb5/2 f5/2 c5/2 c5/2 bb4/2 bb4/2 eb5/2 d5/2 eb5/2 f5/2 c5/2 c5/2 bb4/2 g5/2 c6/2 b5/2 c6/2 d6/2 bb5/2 ab5/2 f5/2 eb5/2 g5/2 f5/2 eb5/2 c5/2 eb5/2 d5/2 c5/2 ab5/4 f5/4 eb5/4 c5/4 r g5 g5 g5 r g5 g5 g5 g5/8 r g4 a4 b4 c5 d5 eb5 f5 g5/8',
    passes:[{v:[['strings',0,.26,.2],['strings',-12,.12,-.1]],fig:'drive',bass:'root'},{v:[['strings',0,.26,.2],['strings',-12,.12,-.1],['oboe',0,.08,.05]],fig:'drive',bass:'eighth',winds:1,horns:1}]},
  turca:{by:'Mozart, Turkish March',loud:.95,spb:.26,bar:4,sub:2,
    chords:`Am ${TURCA_AC} ${TURCA_AC} C G C G Am E Am E Am Am Am Am/2 F/2 Am/2 E/2 Am/2 Dm/2 Am/2 E/2 Am/2 A/2 A A/2 E/2 D E A A/2 E/2 Bm/2 E7/2 A A`,
    tune:`r/4 b4 a4 g#4 a4 ${TURCA_A} b4 a4 g#4 a4 ${TURCA_A} e5/2 f5/2 g5/2 g5/2 a5 g5 f5 e5 d5/4 e5/2 f5/2 g5/2 g5/2 a5 g5 f5 e5 d5/4 c5/2 d5/2 e5/2 e5/2 f5 e5 d5 c5 b4/4 c5/2 d5/2 e5/2 e5/2 f5 e5 d5 c5 b4/4 b4 a4 g#4 a4 c5/2 r/2 d5 c5 b4 c5 e5/2 r/2 f5 e5 d#5 e5 b5 a5 g#5 a5 b5 a5 g#5 a5 c6/4 a5/2 b5/2 c6/2 b5/2 a5/2 g#5/2 a5/2 e5/2 f5/2 d5/2 c5/4 b4/3 a4 a4/4 a5/2 b5/2 c#6/4 a5/2 b5/2 c#6/2 b5/2 a5/2 g#5/2 f#5/2 g#5/2 a5/2 b5/2 g#5/2 e5/2 a5/2 b5/2 c#6/4 a5/2 b5/2 c#6/2 b5/2 a5/2 g#5/2 f#5/2 b5/2 g#5/2 e5/2 a5/4 r/4 a5/2 e5/2 a4/4`,
    passes:[{v:[['strings',0,.23,.2],['flute',0,.08,-.1]],fig:'offbeat',bass:'root',band:1},{v:[['strings',0,.24,.2],['oboe',0,.08,0],['flute',12,.05,-.2]],fig:'offbeat',bass:'root',horns:1,band:1}]},
  steel:{loud:.95,spb:.26,bar:8,
    chords:'Dm Dm C Dm Bb F Gm/4 A/4 Dm F C Dm Am Bb Gm A A',
    tune:'d5/2 a4 d5 f5/2 e5 d5 a5/3 g5 f5/2 d5/2 e5/2 c5 e5 g5/2 f5 e5 f5/3 e5 d5/4 d5/2 bb4 d5 f5/2 g5 f5 a5/3 g5 f5/2 c5/2 bb5 a5 g5/2 a5 g5 e5 c#5 d5/6 a4/2 c6/2 a5 f5 a5/2 g5 f5 g5/3 a5 g5/2 e5/2 f5/2 d5 f5 a5/2 g5 f5 e5/3 d5 e5/4 d5 e5 f5 g5 f5/2 d5/2 bb5/2 a5 g5 d5/2 g5/2 a5/2 g5 f5 e5/2 f5 g5 a5/4 a4/2 c#5/2',
    passes:[{v:[['strings',0,.24,.2],['strings',-12,.1,-.1]],fig:'drive',bass:'walk'},{v:[['strings',0,.24,.2],['oboe',0,.08,0],['fife',12,.05,-.15]],fig:'drive',bass:'eighth',winds:1,horns:1}]},
};
const PITCH={c:0,d:2,e:4,f:5,g:7,a:9,b:11},CHORD={'':[0,4,7],m:[0,3,7],7:[0,4,7,10],m7:[0,3,7,10],o:[0,3,6]},
  KEYS={G:[7,9,11,0,2,4,6],D:[2,4,6,7,9,11,1],Gm:[7,9,10,0,2,3,5],Dm:[2,4,5,7,9,10,0]};
// The note a second player takes under this one: the next chord tone on the main notes, a third below in passing.
function under(m,c,key){const pc=x=>(x+120)%12,has=x=>c.includes(pc(x));if(has(m)){for(let d=3;d<10;d++)if(has(m-d))return m-d}
  const bent=x=>!has(x)&&c.some(q=>!key.includes(q)&&[1,11].includes((q-pc(x)+12)%12));return[m-3,m-4,m-5].find(x=>(key.includes(pc(x))||has(x))&&!bent(x))??m-3}
function readScore(k){const p=SCORES[k];if(p.len)return p;if(p.concert){p.chords=p.concert.map(s=>s.c).join(' ');p.tune='r'}
  const sub=p.sub=p.sub||1,line=txt=>{const out={};let at=0;for(const w of txt.split(' ')){const[n,l]=w.split('/'),d=+(l||1);if(n!=='r'){const m=n.match(/^([a-g])([#b]?)(\d)$/);out[at]=[12*(+m[3]+1)+PITCH[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0),d]}at+=d}return[out,at/sub]};
  [p.notes,p.len]=line(p.tune);if(p.bass)[p.low,p.lowLen]=line(p.bass);let at=0;p.harmony=[];
  for(const w of p.chords.split(' ')){const[n,l]=w.split('/'),d=+(l||p.bar),m=n.match(/^([A-G])([#b]?)(m7|m|7|o)?(!?)$/),root=(PITCH[m[1].toLowerCase()]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12,c=CHORD[m[3]||''].map(x=>(root+x)%12);for(let i=0;i<d;i++)p.harmony[at++]={c,start:i===0,i,d,all:!!m[4]}}
  p.scale=new Set(p.harmony.flatMap(h=>h.c));if(p.concert)readConcert(p,line);return p}
function readConcert(p,line){const parts=p.parts={v:{},w:{},a:{},b:{},h:{}};p.plan=[];let at=0;
  for(const s of p.concert){const len=s.c.split(' ').reduce((n,w)=>n+ +(w.split('/')[1]||p.bar),0),own={},key=KEYS[s.key],put=(k,notes)=>{own[k]=notes;for(const i in notes)parts[k][at*p.sub+ +i]=notes[i]},below=notes=>Object.fromEntries(Object.entries(notes).map(([i,[n,d]])=>[i,[under(n,p.harmony[at+Math.floor(i/p.sub)].c,key),d]]));
    for(const k of['v','b','h','w','a']){const t=s[k];if(t&&/[ /]/.test(t)){const[n,l]=line(t);if(k!=='h'&&l!==len)throw Error(`${k} is ${l} of ${len}`);put(k,n)}else if(!t&&(k==='w'&&own.v||k==='a'&&own.w))put(k,below(own[k==='w'?'v':'w']))}
    for(let i=0;i<len;i++)p.plan[at+i]={s,i,len};at+=len}
  p.notes=parts.v;p.len=at}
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
    this.musicBus=c.createGain();this.fxBus=c.createGain();const warmth=c.createBiquadFilter();warmth.type='lowpass';warmth.frequency.value=10500;warmth.Q.value=.45;this.musicDuck=c.createGain();this.musicBus.connect(this.musicDuck);this.musicDuck.connect(warmth);warmth.connect(this.master);this.fxBus.connect(this.master);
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
  bank:{},loops:{},voices:0,tuned:{},tuning:false,played:{},loud:1,
  // One voice at a time between frames, so opening a battle never stutters.
  loadBank(){if(typeof setTimeout!=='function')return;const c=this.ctx,band=Object.entries(ORCHESTRA).flatMap(([k,v])=>v.roots.map(root=>[k,v,root])),jobs=Object.entries(BANK).flatMap(([k,v])=>Array.from({length:v[0]},()=>[k,v]));
    this.tuning=true;
    const tune=()=>{const j=band.shift();if(this.ctx!==c)return;if(!j){this.tuning=false;setTimeout(next,12);return}const[k,v,root]=j;
      try{const d=renderVoice([1,v.dur,x=>v.fn(x,440*Math.pow(2,(root-69)/12))]);evenLoud(d,k);const b=c.createBuffer(1,d.length,SOUND_RATE);b.getChannelData(0).set(d);(this.tuned[k]=this.tuned[k]||[]).push([root,b])}catch(e){this.tuning=false;return}setTimeout(tune,8)};
    const next=()=>{const j=jobs.shift();if(!j||this.ctx!==c)return;try{const d=renderVoice(j[1]),b=c.createBuffer(1,d.length,SOUND_RATE);b.getChannelData(0).set(d);(this.bank[j[0]]=this.bank[j[0]]||[]).push(b)}catch(e){return}setTimeout(next,12)};setTimeout(tune,30)},
  // One note of an instrument, through the hall. Until the orchestra has tuned, a plain tone stands in.
  note(inst,t,n,dur,g=.2,pan=0){
    const src=inst==='fife'?'flute':inst,set=this.tuned[src];
    if(!set?.length){const f=440*Math.pow(2,(n-69)/12);if(inst==='timpani')this.tone(t,f,.5,'sine',g*.6,f*.7,'music',.004);else this.tone(t,f,dur,inst==='strings'||inst==='horn'||inst==='trumpet'?'sawtooth':'triangle',g*(inst==='strings'?.22:inst==='horn'?.25:.45),0,'music',.03);return}
    const c=this.ctx,[root,b]=set.reduce((a,x)=>Math.abs(x[0]-n)<Math.abs(a[0]-n)?x:a),s=c.createBufferSource(),e=c.createGain(),plucked=inst==='pizz',sus=inst!=='harpsichord'&&inst!=='timpani'&&!plucked,at=inst==='strings'?Math.min(.06,.012+dur*.12):sus?.022:.003,rel=inst==='strings'?Math.min(.24,.07+dur*.3):sus?.1:.3,hold=sus?dur:Math.min(2,dur+.5);
    s.buffer=b;s.playbackRate.value=Math.pow(2,(n-root)/12)*(1+(Math.random()-.5)*.0016);const v=g*(inst==='strings'?.95:plucked?1.5:1)*this.loud*(.94+Math.random()*.12);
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
    const state={paused,marching:false,rally:false,charge:false};
    if(!paused)for(const r of v.B.regs){if(!r.n||r.broken)continue;if(drumming(v.B,r))state.rally=true;if((r.moving||r.forming)&&r.men.some(m=>m.alive&&m.role==='drum'))state[r.bayonet&&r.moving?'charge':'marching']=true}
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
  // A rope-tension field drum. Every stroke is recorded with its hand, so that the drummers on the field beat along.
  strokes:[],hand:0,
  hit(name,t,g,rate=1,bus='drum'){const set=this.bank[name];if(!set?.length)return false;const c=this.ctx,s=c.createBufferSource(),e=c.createGain();s.buffer=set[(Math.random()*set.length)|0];s.playbackRate.value=rate*(.985+Math.random()*.03);e.gain.value=g*(.92+Math.random()*.16);s.connect(e);e.connect(this.bus(bus));if(bus==='drum'){const w=this.ctx.createGain();w.gain.value=.22;e.connect(w);w.connect(this.verbSend)}s.start(Math.max(t,c.currentTime));return true},
  fieldDrum(t,g,bus='drum'){
    if(this.hit(g>.1?'stick':'tap',t,g*(g>.1?1.05:1.6),1,bus))return;
    this.tone(t,138,.34,'sine',g,62,bus,.003);
    this.tone(t,205,.17,'triangle',g*.32,112,bus,.004);
    this.noise(t,.19,'bandpass',760,g*.3,.65,bus);
    this.noise(t,.065,'highpass',1800,g*.13,.7,bus);
  },
  rallyDrum(){if(!this.ctx||!PREFS.sound)return;this.syncBattle(BV)},
  stroke(t,g){const s=this.strokes;if(s.length>40)s.splice(0,20);s.push({t,h:this.hand});this.hand=this.hand?0:.5;this.fieldDrum(t,g)},
  // One sign of a cadence: X accent with a grace note, x stroke, o tap, d drag, r part of a roll.
  drumSign(ch,t,len,g=1){
    if(ch==='X'){this.fieldDrum(t-.026,.045*g);this.stroke(t,.2*g)}else if(ch==='x')this.stroke(t,.14*g);else if(ch==='o')this.stroke(t,.06*g);
    else if(ch==='d'){this.fieldDrum(t-.075,.05*g);this.fieldDrum(t-.04,.055*g);this.stroke(t,.17*g)}
    else if(ch==='r'){this.stroke(t,.1*g);this.fieldDrum(t+len/3,.062*g);this.fieldDrum(t+len*2/3,.07*g)}},
  // The deep company drum under the march: a low skin that gives the step.
  marchDrum(t,g=.16){if(this.hit('bigDrum',t,g*1.2))return;this.tone(t,92,.46,'sine',g*1.35,47,'drum',.003);this.tone(t,138,.2,'triangle',g*.5,74,'drum',.004);this.noise(t,.16,'bandpass',310,g*.42,.7,'drum')},
  // Where the drummers' hands are now, from 0 to 1: the right stick lands at 0, the left at .5. Null when no drum sounds.
  drumArms(){const s=this.strokes,c=this.ctx;if(!c||!s.length||!PREFS.sound||c.state!=='running')return null;const now=c.currentTime-(c.outputLatency||0);
    while(s.length>1&&s[1].t<=now)s.shift();const[a,b]=s,u=now-a.t,early=.16;if(u<0)return u>-.26?(a.h+1+early*u/.26)%1:null;
    if(!b)return u>.7?null:(a.h+early*Math.min(1,u/.1))%1;
    const gap=b.t-a.t,go=(b.h-a.h+1)%1||1;if(gap<.3)return(a.h+go*u/gap)%1;
    return(a.h+(u<.1?early*u/.1:u<gap-.26?early:early+(go-early)*(1-(gap-u)/.26)))%1},
  snare(t,g){this.fieldDrum(t,g,'music')},
  bassDrum(t,g){if(this.hit('bigDrum',t,g*1.5,1,'music'))return;this.tone(t,92,.38,'sine',g,43,'music',.004);this.tone(t,165,.16,'triangle',g*.23,92,'music',.004);this.noise(t,.08,'lowpass',260,g*.2,.7,'music')},
  // Peace and war sound different on the map; the menu has its own piece; battles take turns.
  choose(mode){const war=mode==='campaign'&&typeof S!=='undefined'&&S?.fac&&typeof anyWar==='function'&&anyWar(0),L=mode==='home'?['joy']:mode==='battle'?['fieldconcerto','fate','fieldconcerto','turca','steel']:war?['forty','folia','winter']:['concerto','spring','minuet','concerto','sonata','pastoral'],at=mode+(war?'!':'');return L[(this.played[at]=(this.played[at]??-1)+1)%L.length]},
  // The tune, for every player who has it this time through. Short notes are bowed short; each phrase swells and falls.
  tune1(t,p,i,k,pass,spb,g=1){if(p.concert)return this.concert(t,p,i,k,spb,g);
    const n=p.notes[i*p.sub+k];if(!n)return;const h=p.harmony[i],P=p.passes[pass%p.passes.length],d=n[1]*spb/p.sub,len=d*(d<.2?.78:d<.45?.9:.97),four=p.bar*4,swell=.88+.2*Math.sin(Math.PI*(i%four)/four),beat=i%p.bar===0&&k===0?1.12:k?.92:1,v=g*swell*beat*(P.soft||1);
    for(const[inst,shift,loud,pan]of P.v)this.note(inst,t,n[0]+shift,len,loud*v,pan);
    // Together: the low strings, horns and drums strike the same notes.
    if(h.all){this.note('strings',t,n[0]-24<36?n[0]-12:n[0]-24,len,.2*v,-.35);this.note('bassoon',t,n[0]-12,len,.09*v,-.1);if(pass%2){this.note('horn',t,n[0]>64?n[0]-12:n[0],len,.13*v,-.2)}if(d>.4)this.note('timpani',t,this.kettle(h.c[0]),1,.2*v)}
  },
  // One sixteenth of a concerto: every group of players has its own line. Long notes are leaned on, short ones lifted off the string.
  concert(t,p,i,k,spb,g=1){
    const{s,i:at,len}=p.plan[i],h=p.harmony[i],{c}=h,unit=spb/p.sub,pos=i*p.sub+k,beat=pos%(p.bar*p.sub),
      stress=beat===0?1.13:beat%8===0?1.07:beat%4===0?1:beat%2===0?.93:.86,shape=s.swell?.65+.55*at/len:.93+.12*Math.sin(Math.PI*(at%16)/16),v=g*s.p*stress*shape,
      bow=(line,inst,shift,loud,pan)=>{const n=p.parts[line][pos];if(!n)return;const d=n[1]*unit;this.note(inst,t,n[0]+shift,d*(n[1]===1?.86:n[1]===2?.72:n[1]<=4?.92:1),loud*v*(n[1]>=6?1.05:1),pan)};
    bow('v','strings',0,.235,-.42);bow('w','strings',0,.19,.12);bow('a','strings',0,.17,.45);
    if(s.solo){const n=p.parts.b[pos];if(n){if(n[1]<8){this.note('pizz',t,n[0],.7,.17*v,.2);this.note('harpsichord',t,n[0],n[1]*unit*.95,.15*v,.05)}else{this.note('strings',t,n[0],n[1]*unit,.13*v,.25);this.note('harpsichord',t,n[0],n[1]*unit,.16*v,.05)}}}
    else{bow('b','strings',0,.2,.3);bow('b','strings',-12,.11,.15);const n=p.parts.b[pos];if(n&&n[1]>1)this.note('harpsichord',t+.004,n[0],n[1]*unit*.9,.075*v,.05)}
    const lead=p.parts.h[pos];if(lead)this.note('harpsichord',t,lead[0],lead[1]*unit*1.15,.34*v,-.05);
    // the player fills in the harmony with his right hand
    if(k===0||s.cem==='arp'){const q=h.i,tones=[0,1,2].map(x=>above(c[x],60)).sort((a,b)=>a-b);
      if(s.cem==='cont'&&!h.all){if(q===0)tones.forEach((n,j)=>this.note('harpsichord',t+j*.013,n,spb*1.8,.1*v,.05));else if(q%2===0)tones.slice(1).forEach((n,j)=>this.note('harpsichord',t+j*.011,n,spb*1.2,.075*v,.05))}
      else if(s.cem==='arp'){const run=[...tones,tones[0]+12,tones[1]+12];this.note('harpsichord',t,run[[0,1,2,3,4,3,2,1][(q*p.sub+k)%8]],unit*2.2,.15*v,.05)}
      const mid=[0,1,2].map(x=>above(c[x],55)).sort((a,b)=>a-b),st=(x,n,l,w,pan)=>this.note('strings',t+x,n,l,w*v,pan);
      if(k===0&&s.a==='hold'){if(h.start)st(0,mid[1],spb*h.d,.11,.4),s.solo&&(st(0,mid[0],spb*h.d,.09,.1),st(0,mid[2],spb*h.d,.09,-.3))}
      else if(k===0&&s.a==='motor'){if(q%2===0)st(0,mid[q%4?2:1],unit*1.4,.17,.45);else{st(0,mid[0],unit*.85,.13,.45);st(unit,mid[0],unit*.85,.14,.45)}}
      else if(k===0&&(s.a==='touch'||s.a==='stab')&&at<len-(s.a==='touch'?0:1)){const loud=s.a==='stab'?.16:.075;if(s.a==='stab'?q===0||q===1:q===0||q===2)mid.forEach((n,j)=>st(0,n+(s.a==='stab'&&j===0?12:0),unit*1.2,loud,[.4,.1,-.35][j]))}}
  },
  kettle(pc){const n=above(pc,38);return n>49?n-12:n},
  // The players under the tune: inner strings, bass, then winds, horns, trumpets and timpani when the piece grows.
  backing(t,p,i,pass,spb,g=1){
    if(p.concert)return;const h=p.harmony[i];if(h.all)return;const{c}=h,P=p.passes[pass%p.passes.length],beat=i%p.bar,soft=g*(P.soft||1),mid=[0,1,2].map(k=>above(c[k],55)).sort((a,b)=>a-b),st=(n,x,len,v,pan)=>this.note('strings',t+x,n,len,v*soft,pan),bass=above(c[0],38),fig=P.fig;
    if(fig==='hold'){if(h.start)mid.forEach((n,k)=>st(n,0,spb*h.d*.98,.06,[-.3,.05,.35][k]))}
    else if(fig==='murmur'){st(mid[[0,2,1,2][h.i%4]],0,spb*1.15,.085,-.05);if(h.start)st(mid[0]-12<50?mid[0]:mid[0]-12,0,spb*h.d*.98,.05,.3)}
    else if(fig==='run'){st(mid[[0,2,1,2][h.i%4]],0,spb*.5,.08,-.1);st(mid[[2,1,2,0][h.i%4]]+(h.i%4===3?12:0),spb*.5,spb*.5,.075,-.1)}
    else if(fig==='pulse'){st(mid[h.i%2?1:0],0,spb*.62,.075,-.1);st(mid[2],0,spb*.62,.06,.3)}
    else if(fig==='tremolo'||fig==='drive'){const q=fig==='drive'?[0,.5]:[0,.25,.5,.75];for(const x of q)st(mid[x*4%2?2:(h.i>>1)%2],spb*x,spb*.4/(q.length/2),.075,x?.25:-.15);if(h.start)st(mid[1],0,spb*h.d*.96,.045,.05)}
    else if(fig==='offbeat'){for(const k of[0,1,2])st(mid[k],spb*(i%2?0:.5),spb*.36,i%2?.05:.035,[-.2,.05,.3][k])}
    else if(fig==='pizz'&&(p.bar===6?beat%3!==0:beat%2===1))mid.forEach((n,k)=>this.note('pizz',t+k*.006,n,.4,.07*soft,[-.2,.1,.35][k]));
    const cello=(n,len,v)=>{this.note('strings',t,n,len,v*soft,-.35);if(!P.soft)this.note('strings',t,n-12,len,v*.55*soft,-.25);if(pass%2)this.note('bassoon',t,n,len,v*.3*soft,-.1)};
    if(p.low){const n=p.low[i];if(n)cello(n[0],spb*n[1]*.94,.16)}
    else if(P.bass==='walk'){if(h.i%2===0)cello(walkBass(p,i),spb*1.8,.17)}
    else if(P.bass==='hold'){if(h.start)cello(bass,spb*h.d*.96,.1)}
    else if(P.bass==='pizz'){if(p.bar===6?beat%3===0:beat%2===0)this.note('pizz',t,beat&&beat%4?bass+7:bass,.6,.17*soft,-.3)}
    else if(P.bass==='eighth')cello(h.i%4===3?bass+7:bass,spb*.6,.15);
    else if(i%2===0)cello(p.bar===4&&beat?above(c[2],36):bass,spb*(p.bar===4?.9:1.5),.16);
    if(p.continuo&&h.start)[bass,...mid].forEach((n,k)=>this.note('harpsichord',t+k*.022,n,spb*Math.min(5,h.d),.15*g,.4));
    if(P.winds&&h.start){this.note('oboe',t,above(c[1],64),spb*h.d*.95,.03*soft,.1);this.note('bassoon',t,above(c[2],50),spb*h.d*.95,.045*soft,-.1)}
    if(P.horns&&h.start)for(const k of[0,2])this.note('horn',t,above(c[k],53),spb*Math.min(4,h.d)*.95,.065*P.horns*soft,-.3);
    if(P.timp&&(beat===0||h.start&&h.d<p.bar))this.note('timpani',t,this.kettle(c[0]),1,(beat?.1:.17)*P.timp*soft);
    // The Turkish band: big drum and cymbals.
    if(P.band){if(i%2===0)this.bassDrum(t,(beat?.05:.09)*g);if(p.harmony[i].c[1]===1||pass%2)this.noise(t,.3,'highpass',6200,(beat?.012:.024)*g,.7,'music')}
  },
  battleMusicStep(t,step,spb){
    if(!this.battleTune)this.battleTune=this.choose('battle');
    const p=readScore(this.battleTune),i=step%p.len,pass=Math.floor(step/p.len)%4,beat=step%8,h=p.harmony[i],c=h.c,state=this.battleState;
    const heat=state.paused?0:this.combatHeat(t),up=.9+heat*.3;
    this.loud=.8*p.loud; // the guns stay on top
    // Space for orders when paused; sustain only a quiet harmonic bed.
    if(state.paused){if(beat===0){this.note('strings',t,above(c[0],45),spb*7.4,.09,-.2);this.note('strings',t,above(c[2],55),spb*7.4,.06,.2)}return}
    // Field drummers and orchestra share this clock, even with Music set to zero.
    const cadence=state.rally?'rrrrrrX.rrrrrrX.rrX.rrX.rrrrrrX.':state.charge?'X.xxX.xxX.xxX.xxX.xxX.xxX.xxXrrr':state.marching?'X...x..oX.oox.d.X...x..oX.oorrrr':'';
    if(cadence){for(const k of[0,1])this.drumSign(cadence[(step*2+k)%32],t+spb*.5*k,spb*.5,state.marching&&!state.rally&&!state.charge?.85:1);if(!state.rally&&beat%4===0)this.marchDrum(t,beat?.1:.14)}
    else{if(beat===0||beat===4)this.bassDrum(t,(beat===0?.1:.06)*(1+heat*.4));if(heat>.3&&beat%2===0)this.snare(t,.03+heat*.03)}
    for(let k=0;k<p.sub;k++)this.tune1(t+k*spb/p.sub,p,i,k,pass,spb,up);
    this.backing(t,p,i,pass,spb,up);
    // The harder the fighting, the faster the bows, and the brass joins in.
    if(heat>.25)for(const x of heat>.6?[0,.25,.5,.75]:[0,.5])this.note('strings',t+spb*x,above(c[(i+(x?1:0))%3],62),spb*(heat>.6?.24:.42),.03+heat*.035,.3);
    if(h.start&&(heat>.5||i%32===0)){for(const k of[0,2])this.note('trumpet',t,above(c[k],62),spb*Math.min(3,h.d)*.9,.045+heat*.05,.2);this.note('timpani',t,this.kettle(c[0]),1,.14+heat*.12)}
  },
  // Returns the length of this step, so every piece keeps its own pace.
  musicStep(next,mode,step,spb){
    if(mode==='battle'){this.battleMusicStep(next,step,spb);return spb}
    let q=this.tune;if(!q||q.mode!==mode||step>=q.end){const k=this.choose(mode),p=readScore(k);q=this.tune={mode,k,from:step,all:p.len*(p.concert?1:p.len*p.spb>40?2:p.passes.length),end:0};q.end=step+q.all+p.bar*3}
    const p=readScore(q.k),i=step-q.from,pass=Math.floor(i/p.len);this.loud=p.loud;
    if(i<q.all){for(let k=0;k<p.sub;k++)this.tune1(next+k*p.spb/p.sub,p,i%p.len,k,pass,p.spb);this.backing(next,p,i%p.len,pass,p.spb)}
    else if(i===q.all)for(const[k,lo]of[[0,43],[2,50],[1,57]])this.note('strings',next,above(p.harmony[0].c[k],lo),p.spb*p.bar*1.6,.08);
    return p.concert&&i>=q.all-6&&i<q.all?p.spb*(1.06+.07*(i-q.all+6)):p.spb}, // the last bar broadens
  music(on,fast){const mode=fast?'battle':document.getElementById('home')?.hidden?'campaign':'home';if(on&&this.musicT&&mode===this.mode)return;
    if(!fast)for(const k in this.loops)this.loop(k,0);clearInterval(this.musicT);this.musicT=null;this.mode=mode;this.step=0;this.tune=null;this.battleTune=null;this.strokes=[];this.heat=0;this.heatAt=this.ctx?.currentTime||0;if(!on||!this.ctx||!PREFS.sound)return;if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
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
    this.fieldDrum(t,.2,'fx');this.fieldDrum(t+.26,.09,'fx');this.fieldDrum(t+.39,.09,'fx');this.fieldDrum(t+.52,.2,'fx');
    this.noise(t+.85,.055,'highpass',1150,.45);this.noise(t+.87,.7,'lowpass',290,.7,.6);this.tone(t+.85,100,.55,'sine',.5,36)},
};
document.addEventListener('pointerdown',()=>{if(!SND.ctx&&PREFS.sound){SND.init();SND.music(true,!!BV)}},{passive:true});
// Phones suspend audio when the page is hidden or a call arrives: stop cleanly, then wake on return or on the next touch.
document.addEventListener('visibilitychange',()=>{if(!SND.ctx)return;if(document.hidden)SND.ctx.suspend?.().catch(()=>{});else SND.ctx.resume?.().catch(()=>{})});
document.addEventListener('pointerup',()=>{if(SND.ctx&&SND.ctx.state!=='running'&&PREFS.sound)SND.ctx.resume().catch(()=>{})},{passive:true});
