// Recorded sound: every file is whole, every voice lies inside its file, pieces join without a gap, moods choose the right music,
// the map's fiddle plays once, and without the files the computed sound carries on. No audio device required.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const dir=path.join(__dirname,'../offline/sound'),read=n=>fs.readFileSync(path.join(dir,n+'.mp3'));
let now=1,wall=1000,online=true;const played=[],asked=[];
function param(){return{value:1,...Object.fromEntries(['setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','setTargetAtTime','cancelScheduledValues'].map(k=>[k,(...a)=>assert(a.every(Number.isFinite),k)]))}}
const node=()=>({connect(){},gain:param(),frequency:param(),Q:param(),pan:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),playbackRate:param(),start(t,o){assert(t===undefined||Number.isFinite(t));this.t=t;this.o=o||0;if(this.buffer?.reel)played.push(this)},stop(t){this.z=t}});
const buffer=(n,rate,extra={})=>{const a=new Float32Array(n);return{length:n,sampleRate:rate,duration:n/rate,getChannelData:()=>a,...extra}};
class AudioContext{constructor(a,b,rate){this.sampleRate=rate||8000;this.state='running';this.destination=node()}get currentTime(){return now}createBuffer(ch,n,r){return buffer(n,r)}
  decodeAudioData(data){const u=new Uint8Array(data),n=ctx.mp3Frames(u).length-1;assert(n>0,'a run of whole frames');const voices=(u[1]&8)===8&&(u[2]>>2&3)===0?0:1; // 44.1 kHz is music, 32 kHz the voices
    if(voices){const b=buffer(Math.round(u.length/8000*this.sampleRate),this.sampleRate);b.getChannelData()[1600+70]=.9;return Promise.resolve(b)}return Promise.resolve(buffer(n*1152,44100,{reel:true}))}}
for(const k of['Gain','DynamicsCompressor','BiquadFilter','Convolver','WaveShaper','Oscillator','BufferSource','StereoPanner'])AudioContext.prototype['create'+k]=node;
const names=fs.readdirSync(dir).filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4)),files=Object.fromEntries(names.map(n=>[n,'1']));
const ctx={Math,Float32Array,Uint8Array,Promise,console,window:{AudioContext,OfflineAudioContext:AudioContext},PREFS:{sound:true,musicVol:65,effectsVol:75},UI:{headless:false},BV:null,document:{addEventListener(){},getElementById:()=>({hidden:true})},performance:{now:()=>wall},setTimeout(){},setInterval:()=>({}),clearInterval(){},drumming:()=>false,lineBeat:()=>false,
  fetch:u=>{const n=u.match(/^sound\/(\w+)\.mp3\?v=1$/)[1];asked.push(n);return online?Promise.resolve({ok:true,arrayBuffer:()=>{const b=read(n);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}}):Promise.reject(Error('offline'))},
  anyWar:()=>false,atWar:()=>true,hop:(a,b)=>Math.abs(a-b),wallsOf:p=>p.b==='city'?'capital':'',inCamp:a=>!!a.camp,S:null};
vm.createContext(ctx);const src=f=>fs.readFileSync(path.join(__dirname,'../game',f),'utf8');
vm.runInContext(src('sound.part.js')+'\n'+src('recordings.part.js').replace('/*__SOUND_FILES__*/{}',JSON.stringify(files))+'\nObject.assign(globalThis,{Q:SND,MOODS,BANK,TAPES,REELS,LOOPING,mp3Frames,MP3_FRAME});',ctx);
const Q=ctx.Q,rest=()=>new Promise(r=>setImmediate(r));Q.loadBank=()=>{};
(async()=>{
// the files
let bytes=0;for(const n of names){const u=read(n);bytes+=u.length;if(ctx.REELS[n]){const at=ctx.mp3Frames(u);assert.equal(at[at.length-1],u.length,n+' is whole')};assert(ctx.TAPES[n]||ctx.REELS[n],n+' is used')}
for(const[n,t]of Object.entries(ctx.TAPES)){const end=read(n).length/8000;let last=0;for(const[v,cuts]of Object.entries(t))for(const[a,l]of cuts){assert(a>=last&&(a+l)/32000<=end+.05,v+' lies inside '+n);last=a+l}}
for(const[k,q]of Object.entries(ctx.REELS)){const u=read(k),n=ctx.mp3Frames(u).length-1;assert((u[2]>>2&3)===0,'44.1 kHz');if(q.secs||k==='triumph'){assert(n*ctx.MP3_FRAME<=q.first+q.loop+.1&&!q.secs?.some(x=>x>=q.loop),k+' has rung out before it begins again');continue}assert(n*ctx.MP3_FRAME>=q.first+q.loop,k+' is as long as its round');const bars=q.loop/q.spb/q.bar;assert(Math.abs(bars-Math.round(bars))<1e-9,k+' repeats on a full bar')}
assert(bytes<12e6,'All recordings together stay under 12 MB: '+bytes);
// a battle
const r=(side,n,n0=100)=>({side,n,n0,men:[],type:'inf'}),v={ps:0,B:{regs:[r(0,100),r(1,100)],routing:-1,breaches:[]}};
assert(!asked.length);Q.init();assert.deepEqual(asked,['ui','calls'],'Only the small files before they are needed');Q.syncBattle(v);assert.deepEqual(asked,['ui','calls','battle','men']);await rest();await rest();
for(const k of['cheer','rush','order','gallop'])assert(Q.real[k]?.length,'Real men and horses: '+k);
for(const n in ctx.TAPES.battle){assert.equal(Q.bank[n].length,ctx.TAPES.battle[n].length);}
const count={concert:0,drumSign:0};for(const k in count){const f=Q[k];Q[k]=function(...a){count[k]++;return f.apply(this,a)}}
let t=now+.2,step=0;Q.music(true,true);
const run=async(sec,f)=>{const end=now+sec;while(now<end){now+=.075;wall+=75;f?.();Q.syncBattle(v);while(t<now+.3)t+=Q.musicStep(t,'battle',step++,.26);await rest()}};
await run(4);assert.equal(Q.reel.k,'field','An ordinary battle has its concerto');assert(!count.concert&&!asked.includes('fieldhot'));
v.B.fightT=1;v.B.regs[0].n=82;await run(16,()=>Q.combatPulse(.03));assert.equal(Q.reel.k,'fieldhot','Trumpets when the fighting is heavy');const pos=z=>(now-z.t0-z.q.first)%z.q.loop;assert(Math.abs(pos(Q.reel)-(Q.reel.from+Q.reel.step*.26)%66.56)<.7,'at the same place in the piece');v.B={regs:[r(0,100),r(1,100)],routing:-1,breaches:[]};Q.heat=0;
Q.mood('night');const nightAt=now;await run(4);assert.equal(Q.reel.k,'fire');assert(!asked.includes('last')&&!asked.includes('wood'),'Only what this battle needs');count.concert=0;await run(80);assert.equal(Q.reel.k,'fire');assert(!count.concert);
// no gap between neighbours: each slice begins where the last one starts to fade, also where the piece comes round
let end=null;for(const s of played.filter(s=>s.t>nightAt+9).slice().sort((a,b)=>a.t-b.t)){assert(end==null||s.t<=end,'gap at '+s.t);assert(s.o>=0&&s.o+(s.z-s.t)<=s.buffer.duration+.13,'a slice is long enough '+(s.o+s.z-s.t-s.buffer.duration));end=Math.max(end||0,s.z)}assert(end>80)
v.B.fightT=1;v.B.regs[0].n=80;v.B.regs[1].n=85;await run(14,()=>Q.combatPulse(.03));assert.equal(Q.reel.k,'bed');assert(Q.stage>=2);assert(Q.calm<.1,'The animals are silent while guns fire');assert(asked.includes('last')===!!Q.near);
v.paused=true;await run(1);assert(Q.reel.level<.4,'Pause leaves room to think');v.paused=false;
v.B.regs[0].n=50;await run(6);assert.equal(Q.reel.k,'last','Half an army lost: the last fight');await run(84);assert.equal(Q.reel.k,'bed','After its last chord the fight goes on under the pushing piece');
v.B.routing=1;await run(5);assert.equal(Q.reel.k,'fire');assert(!Q.finale,'The rout ends it');
// the trap in the forest: nothing but the wood, then the fight
v.B={regs:[r(0,100),r(1,100)],routing:-1};Q.music(false);assert(!Q.reel);t=now+.2;Q.music(true,true);Q.mood('forest');count.concert=0;await run(5);assert(!Q.reel&&!count.concert,'No music before the ambush');Q.ambush(.4,.9);await run(4,()=>Q.combatPulse(.05));assert.equal(Q.reel.k,'bed');Q.warCry();
v.B={regs:[r(0,50),r(1,100)],routing:-1,fightT:1};Q.syncBattle(v);Q.lastFight(false);await run(3);assert(!Q.finale,'The game can forbid the last fight');
Q.battleState.marching=true;count.drumSign=0;for(const push of[0,1])for(let i=0;i<32;i++)Q.fieldSteps(now,i,.25,push);assert(count.drumSign>=120,'The drummers keep beating');
// the map
Q.music(true,false);assert.equal(Q.sky,null,'Back on the map the mood is gone');ctx.S={over:null,prov:[{o:0,b:'city'},{o:1},{o:1},{o:1}],fac:[{},{}],armies:[{f:1,p:3}]};let m=0;t=now+.2;
const map=async sec=>{const end=now+sec;while(now<end){now+=.075;wall+=75;while(t<now+.3)t+=Q.musicStep(t,'campaign',m++,.26);await rest()}};
await map(4);assert.equal(Q.reel.k,'concerto','The map has its concerto');ctx.S.armies[0].p=1;await map(6);assert.equal(Q.reel?.k,'fire','An enemy at the gates');await map(80);assert.equal(Q.reel.k,'concerto','It plays once, then the concerto goes on');ctx.anyWar=()=>true;await map(25);assert.equal(Q.reel.k,'warconcerto','War changes the piece at a section');ctx.anyWar=()=>false;Q.fanfare();await map(3);assert.equal(Q.reel.k,'triumph','A victory is danced to');await map(62);assert(!Q.won);assert.equal(Q.reel.k,'concerto');ctx.S.armies=[{f:0,p:2,camp:1}];wall+=3e5;await map(6);assert.equal(Q.reel?.k,'fire','An army makes camp');
// without the files
online=false;Q.music(false);Object.assign(Q,{reels:{},tapes:{},noReel:{},bank:{},real:{}});v.B={regs:[r(0,100),r(1,100)],routing:-1};const tuneUp=Q.tuneUp;Q.tuneUp=()=>{Q.tuned.strings=[[60,buffer(9,8000)]]};Q.music(true,true);Q.mood('night');t=now+.2;count.concert=0;asked.length=0;await run(20);assert(count.concert,'Without the recordings the orchestra of the device plays');assert(asked.length<6,'and they are not asked for again and again: '+asked.length);Q.ambush();Q.warCry();Q.thud();for(const f of['boom','bugle','retreatCall','toll','fanfare','preview','shellWhistle']){wall+=5000;Q[f]()}Q.ending(true);Q.signal('breach');
console.log(`Recorded sound: ${names.length} files, ${(bytes/1e6).toFixed(1)} MB; slices join, field, map and victory pieces, moods, last fight, map fiddle and playing without files pass.`);
})().catch(e=>{console.error(e);process.exit(1)});
