// Adaptive score timing, mixing and field-drum lifecycle; no audio device required.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
let audioNow=1,wall=1000,timerId=0;const timers=new Map(),automation=[];
function param(){return {value:1,...Object.fromEntries(['setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','setTargetAtTime','cancelScheduledValues'].map(k=>[k,function(...a){assert(a.every(Number.isFinite));if(k==='exponentialRampToValueAtTime')assert(a[0]>0);automation.push([this,k,...a]);return this}]))}}
function node(){return {connect(){},gain:param(),frequency:param(),Q:param(),pan:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),start(t){assert(Number.isFinite(t))},stop(t){assert(Number.isFinite(t))}}}
class AudioContext{constructor(){this.sampleRate=8000;this.state='running';this.destination=node()}get currentTime(){return audioNow}createGain(){return node()}createDynamicsCompressor(){return node()}createBiquadFilter(){return node()}createConvolver(){return node()}createWaveShaper(){return node()}createOscillator(){return node()}createBufferSource(){return node()}createStereoPanner(){return node()}createBuffer(ch,n){const data=Array.from({length:ch},()=>new Float32Array(n));return{getChannelData:i=>data[i]}}}
const ctx={Math,Float32Array,window:{AudioContext},PREFS:{sound:true,musicVol:65,effectsVol:75},UI:{headless:false},BV:null,document:{addEventListener(){},getElementById:()=>({hidden:true})},performance:{now:()=>wall},setInterval:fn=>{timers.set(++timerId,fn);return timerId},clearInterval:id=>timers.delete(id),drumming:(B,r)=>!!r.roll&&r.men.some(m=>m.alive&&m.role==='drum'),lineBeat:()=>false};vm.createContext(ctx);vm.runInContext(fs.readFileSync('game/sound.part.js','utf8')+'\nglobalThis.sound=SND;',ctx);const S=ctx.sound;
S.init();assert(S.ctx);const drummer={alive:true,role:'drum'},r={n:10,moving:true,men:[drummer]},v={B:{regs:[r],t:1}};ctx.BV=v;S.syncBattle(v);S.music(true,true);assert.equal(timers.size,1);S.music(true,true);assert.equal(timers.size,1);
// Run the actual synthesizers once to catch invalid Web Audio parameters.
for(let i=0;i<64;i++)S.musicStep(1+i*.26,'battle',i,.26);S.cannon();S.howitzer(.8,-.8);S.shellWhistle(.8);S.howitzerImpact(.9,.7);S.volley();S.explosion();S.preview();assert(automation.length>100);
const originalTone=S.tone,events=[];for(const fn of ['tone','noise'])S[fn]=(...args)=>events.push([fn,...args]);
S.fieldDrum(10,.2);assert(events.some(e=>e[0]==='tone'&&e[2]<150&&e[3]>=.3&&e[6]<70),'Drum needs a low, sustained membrane resonance');assert(events.every(e=>e[e[0]==='tone'?7:7]==='drum'));
events.length=0;ctx.PREFS.musicVol=0;S.setLevels();S.musicStep(20,'battle',0,.26);assert(events.some(e=>e[7]==='drum'),'Battle sounds retain live drums when music is muted');assert.equal(S.bus('drum'),S.drumBus);assert.notEqual(S.bus('music'),S.drumBus);
r.moving=false;r.forming=true;S.syncBattle(v);assert(S.battleState.marching,'Forming ranks must sound their drummer');r.forming=false;r.moving=true;
// No independent animation-frame cadence: all march hits land on the score clock.
const atStep=events.filter(e=>e[7]==='drum');assert(atStep.length&&atStep.every(e=>e[1]>19.9&&e[1]<20.26));
r.roll=true;S.syncBattle(v);events.length=0;S.musicStep(21,'battle',4,.26);assert(events.some(e=>e[7]==='drum'&&e[1]>21.12&&e[1]<21.26),'The rally roll fills the step');
S.strokes.length=0;S.hand=0;for(let i=0;i<32;i++)S.musicStep(40+i*.26,'battle',i,.26);assert(S.strokes.length>12&&S.strokes.every((x,i,a)=>!i||x.h!==a[i-1].h&&x.t>a[i-1].t),'Hands alternate');
for(const x of S.strokes.slice(0,12)){audioNow=x.t+1e-6;const u=S.drumArms(),d=Math.abs(u-x.h);assert(Math.min(d,1-d)<.02,`The stick lands on the sound: ${u} ${x.h}`)}audioNow=1;
drummer.alive=false;S.syncBattle(v);events.length=0;S.musicStep(22,'battle',0,.26);assert(!events.some(e=>e[7]==='drum'),'Lost drummers must stop');
drummer.alive=true;v.paused=true;S.syncBattle(v);events.length=0;S.musicStep(23,'battle',0,.26);assert(!events.some(e=>e[7]==='drum'));assert(events.every(e=>e[0]==='tone'&&e[7]==='music'),'Pause keeps only the quiet harmony');
v.paused=false;S.syncBattle(v);audioNow=30;S.heat=0;S.combatPulse(.8);assert.equal(S.combatHeat(30),.8);assert(S.combatHeat(40)<.12);S.combatPulse(.8);assert.equal(S.heat,1);
events.length=0;S.musicStep(30,'battle',2,.26);const busy=events.length;S.heat=0;events.length=0;S.musicStep(30,'battle',2,.26);assert(busy>events.length,'Firing adds musical accompaniment');
const volume=S.musicBus.gain;automation.length=0;S.duckMusic();assert(!automation.some(e=>e[0]===volume),'Gunfire ducking must not override volume preference');assert(automation.some(e=>e[0]===S.musicDuck.gain));
v.B.done=true;S.syncBattle(v);events.length=0;S.musicStep(31,'battle',0,.26);assert(!events.some(e=>e[7]==='drum'));
S.music(true,false);assert.equal(timers.size,1);assert.equal(S.mode,'campaign');assert.equal(S.heat,0);S.music(false);assert.equal(timers.size,0);
// Only the two pieces of our own: bright in the menu and in peace, dark at war and in battle.
assert.equal(vm.runInContext('Object.keys(SCORES).join()',ctx),'concerto,fieldconcerto,warconcerto,triumph');assert.equal(S.choose('home'),'concerto');assert.equal(S.choose('battle'),'fieldconcerto');
ctx.war=false;vm.runInContext('var S={fac:[1]},anyWar=()=>war',ctx);S.place={};S.music(true,false);let at=0;const play=n=>{for(let i=0;i<n;i++)S.musicStep(50+at*.3,S.mode,at++,.26)};
play(100);assert.equal(S.tune.k,'concerto');assert.equal(S.place.concerto,64);S.music(true,true);at=0;play(8);S.music(true,false);at=0;play(1);assert.equal(S.tune.k,'concerto');assert.equal(S.tune.from,-64,'The map takes the piece up again after a battle');
ctx.war=true;play(200);assert.equal(S.tune.k,'warconcerto','War changes the piece at the next section');const same=S.tune;ctx.war=false;play(600);assert.equal(S.tune.k,'concerto');assert.notEqual(S.tune,same);
// A won battle earns one round of the victory dance on the way back to the map; a lost one does not; a won campaign keeps it.
S.music(true,true);at=0;play(4);S.ending(true);S.music(true,false);at=0;play(2);assert.equal(S.tune.k,'triumph');play(60);assert.equal(S.tune.k,'concerto','One round only');S.music(true,true);at=0;play(4);S.ending(false);S.music(true,false);at=0;play(2);assert.equal(S.tune.k,'concerto');vm.runInContext('S.over={win:true}',ctx);play(120);assert.equal(S.tune.k,'triumph');play(300);assert.equal(S.tune.k,'triumph');vm.runInContext('S.over=null',ctx);
S.music(false);
console.log('Sound: deep drum synthesis, shared march/rally clock, intensity/decay, pause/end/drummer loss, separate volumes, ducking and scheduler lifecycle pass.');

const siege=[];for(const name of ['burst','thump','tone'])S[name]=(...args)=>siege.push([name,...args]);wall+=500;S.howitzer(1,-.6);assert(siege.some(e=>e[0]==='thump'&&e[3]<30&&e[4]>1),'Howitzer has a long, deep launch resonance');const count=siege.length;S.howitzer();assert.equal(siege.length,count,'Dense howitzer volleys are rate limited');wall+=500;siege.length=0;S.howitzerImpact();assert(siege.some(e=>e[0]==='burst'&&e[2]>2),'Shell impact has a rolling tail');wall+=500;siege.length=0;S.shellWhistle();assert(siege.some(e=>e[0]==='tone'&&e[2]>1000&&e[6]<400),'Descending shell pitch');ctx.PREFS.sound=false;wall+=500;const muted=siege.length;S.howitzer();S.howitzerImpact();S.shellWhistle();assert.equal(siege.length,muted);
console.log('Howitzers: distinct deep launch, descending whistle, rolling impact, rate limits and mute respected.');

// Every crown's soldiers answer an order in their own language; a free city or an empty bank falls back to the plain order.
{const names=[...fs.readFileSync(require('path').join(__dirname,'../game/script.js'),'utf8').split('const NATIONS=[')[1].split('\n];')[0].matchAll(/^  \{name:'(\w+)'/gm)].map(m=>m[1]);
assert.equal(vm.runInContext('Object.keys(ANSWERS).sort().join()',ctx),names.sort().join(),'Every playable crown has its own answer');
for(const n of names){ctx.nation=n;assert(vm.runInContext("(()=>{const d=renderVoice([1,answerLength(nation),x=>answerVoice(x,nation,3)]);let e=0;for(const x of d){if(!Number.isFinite(x))return false;e+=x*x}return Math.sqrt(e/d.length)>.05&&answerLength(nation)<1.6})()",ctx),n+' answers clearly and briefly')}
ctx.NF=f=>({name:['Prussia','Spain','Free City'][f]});assert.equal(S.tongue({o:{af:0,df:1},ps:1}),'Spain');assert.equal(S.tongue({o:{af:0,df:1},ps:0}),'Prussia');assert.equal(S.tongue({o:{af:2,df:1},ps:0}),'');
ctx.PREFS.sound=true;const said=[];S.play=n=>{said.push(n);return true};ctx.BV={o:{af:0,df:1},ps:1};S.bank={fewSpain:[1],allSpain:[1]};wall+=2000;S.command();wall+=2000;S.command(true);S.bank={};wall+=2000;S.command();assert.deepEqual(said,['fewSpain','allSpain','order']);ctx.BV=null}
console.log('Orders: eight crowns answer in eight languages, louder for the whole army.');
