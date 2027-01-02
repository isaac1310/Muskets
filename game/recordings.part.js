/* ============ recorded sound: real instruments, guns, drums and voices, fetched only when they are needed ============
   Joined to the page straight after sound.part.js. The files lie beside the page in sound/; where they come from is in sound/CREDITS.md.
   Until a file has arrived, or where there is none (a page opened from the disk), the voices computed on the device play on.
     ui.mp3 and calls.mp3 (buttons, trumpets, the bell) at the first touch, battle.mp3 and men.mp3 with the first battle, air.mp3 and wood.mp3 with a mood,
     each piece of music when it is about to be played.
   ------------ atmosphere ------------
     SND.mood('night'|'dawn'|'mist'|'forest'|null)  when a battle opens, and again when night turns to dawn. Back on the map it clears itself.
     SND.fires(0..1)                how much is burning in sight; 1 is a wooden fort in flames
     SND.hush(seconds)              everything holds its breath before the assault or the ambush; the first shots end it
     SND.ambush(pan,near,'warriors'|'militia')  the trap is sprung: voices, then shots between the trees
     SND.warCry(pan,near)           one warrior calls, the others answer: for a charge or a rally
     SND.lastFight(on)              the climbing piece of the last fight. It starts by itself in any battle that reaches its decisive moment
                                    (one army has lost close to half, or men fight hand to hand in a breach) and ends with the rout
   On the map the fiddle by the fire plays once by itself when an enemy can reach one of our cities or forts, and when an army makes camp. */
const MOODS={night:{echo:.62,fire:.3,tune:'fire'},dawn:{echo:.4,fire:.16,tune:'dawn'},mist:{echo:.3,fire:0,tune:'dawn'},forest:{echo:.5,fire:0,tune:''}};
// Fingerprints of the files, filled in by build.py, so that a changed recording is fetched again and an unchanged one never is.
const SOUND_FILES=/*__SOUND_FILES__*/{};
// Where each voice lies in its file: [first sample, samples] at 32 kHz.
const TAPES={"battle":{"cannon":[[3200,84390],[88550,82389],[171899,77950]],"howitzer":[[250809,128000],[379769,128000]],"explosion":[[508729,104119],[613808,94873],[709641,101928]],"musket":[[812529,48000],[861489,47658],[910107,48000],[959067,48000],[1008027,45314]],"musketFar":[[1054301,44800],[1100061,44800],[1145821,44800]],"volleyRoll":[[1191581,88115],[1280656,85662],[1367278,86935]],"crush":[[1455173,51158],[1507291,50698]],"steel":[[1558949,20800],[1580709,18607],[1600276,19914],[1621150,13614]],"scream":[[1635724,48310],[1684994,58144],[1744098,65600],[1810658,71509],[1883127,71803]],"cry":[[1955890,30696],[1987546,36143],[2024649,24097],[2049706,27302]],"groan":[[2077968,51642],[2130570,59200],[2190730,49927]],"whinny":[[2241617,49600],[2292177,64575]],"stick":[[2357712,17600],[2376272,17600],[2394832,17600],[2413392,17600]],"tap":[[2431952,12160],[2445072,12160],[2458192,12160],[2471312,12160]],"bigDrum":[[2484432,48000],[2533392,48000]],"thud":[[2582352,16010],[2599322,16010]],"collapse":[[2616292,83200],[2700452,83053]],"stoneHit":[[2784465,60800],[2846225,60800],[2907985,55686]],"woodHit":[[2964631,60800],[3026391,60800]],"wallFall":[[3088151,133505],[3222616,134400]],"whizz":[[3357976,5311],[3364247,3320],[3368527,6522],[3376009,9264]],"ricochet":[[3386233,23830],[3411023,21417],[3433400,18849]],"shell":[[3453209,52800]],"dismay":[[3506969,89046],[3596975,89600]],"tramp":[[3689135,133120]],"wind":[[3931055,256000]],"fire":[[4190255,224000]]},"air":{"farCannon":[[3200,140800],[144960,140800]],"farVolley":[[286720,127143]],"creak":[[414823,83200],[498983,83200]],"owl":[[583143,156800]],"crickets":[[742503,256000]],"songbird":[[1000103,108652],[1109715,115200],[1225875,90258]]},"calls":{"bugle":[[3200,74654]],"retreat":[[78814,87719]],"won":[[167493,116914]],"lost":[[285367,123923]],"fanfare":[[410250,113095]],"breach":[[524305,48000]],"ready":[[573265,38400]],"falter":[[612625,50722]],"toll":[[664307,288000]]},"ui":{"page":[[3200,19200],[23360,15135],[39455,7614]],"coins":[[48029,21628],[70617,11629]],"tapSoft":[[83206,7994],[92160,7454],[100574,7969]],"shut":[[109503,6191]],"blade":[[116654,12553],[130167,15186]],"build":[[146313,15563]],"stamp":[[162836,10463]]},"wood":{"leaves":[[4800,288000]],"twig":[[294400,12800],[308160,6588],[315708,7982]],"rustle":[[324650,48000],[373610,48000],[422570,48000]],"woodShot":[[471530,52645],[525135,51292],[577387,57132]],"warCall":[[635479,73282],[709721,89098]],"warHost":[[799779,92580],[893319,93439]]},"men":{"cheer":[[3200,102400],[106560,102400],[209920,102400]],"rush":[[313280,115200],[429440,115200]],"order":[[545600,35200],[581760,35200],[617920,35200],[654080,35200]],"gallop":[[691840,179200]]}};
const LOOPING=['tramp','gallop','wind','fire','crickets','leaves'];
/* The pieces. first: the second of the first beat. loop: seconds from there to the same beat of the next round. cut: the round ends exactly there,
   otherwise the last notes ring on over the next one. spb and bar: how the drummers' clock counts it. push: the drums lean on 1, 4 and 7. */
const REELS={
  fire:{first:1.2,loop:72,spb:.25,bar:16,gain:1.1},
  dawn:{first:1.2,loop:72,spb:.25,bar:16,gain:1.1},
  bed:{first:8*1152/44100,loop:51.2,spb:.2,bar:16,gain:1,push:1,cut:1},
  last:{first:.6,loop:76.8,spb:.2,bar:16,gain:1.25,push:1,once:1},
  // the game's own orchestra. secs: where a section begins; there war and peace change places, and there the piece is taken up again after a battle
  concerto:{first:.4,loop:114,spb:.25,bar:16,gain:.95,once:1,secs:[0,21.12,34.32,42.24,52.8,63.36,73.92,84.48]},
  warconcerto:{first:.4,loop:117.5,spb:.25,bar:16,gain:.95,once:1,secs:[0,21.76,35.36,48.96,65.28,76.16,87.04]},
  triumph:{first:.4,loop:57,spb:.25,bar:16,gain:1,once:1},
  // two readings of the battle concerto, note for note together: the second with trumpets, kettledrums and running bows for heavy fighting
  field:{first:8*1152/44100,loop:66.56,spb:.26,bar:8,gain:.85,cut:1,pair:1},
  fieldhot:{first:8*1152/44100,loop:66.56,spb:.26,bar:8,gain:.95,cut:1,pair:1}};
const MP3_FRAME=1152/44100,SLICE=306,BLEND=4;
// The start of every frame of a constant-rate mp3 without a shared reservoir: any run of frames can be decoded on its own.
function mp3Frames(u){const at=[];let i=0;while(i+4<=u.length&&u[i]===255&&(u[i+1]&224)===224){at.push(i);const rate=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320][u[i+2]>>4];if(!rate)break;i+=Math.floor(144000*rate/44100)+(u[i+2]>>1&1)}at.push(Math.min(i,u.length));return at}
{const plain={command:SND.command,shout:SND.shout,sync:SND.syncBattle,step:SND.musicStep,play:SND.play,music:SND.music,thud:SND.thud,init:SND.init,boom:SND.boom,signal:SND.signal,shellWhistle:SND.shellWhistle,bugle:SND.bugle,retreatCall:SND.retreatCall,ending:SND.ending,toll:SND.toll,fanfare:SND.fanfare,preview:SND.preview};
Object.assign(SND,{
  init(){if(this.ctx)return;plain.init.call(this);if(this.ctx){this.load('ui');this.load('calls')}},
  sky:null,burning:null,calm:1,hushTill:0,due:{},dark:0,stage:0,airAt:0,finale:false,field:null,
  // ---- files ----
  tapes:{},reels:{},reel:null,noReel:{},
  fetchSound(name){return typeof fetch==='function'&&SOUND_FILES[name]?fetch(`sound/${name}.mp3?v=${SOUND_FILES[name]}`).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}):Promise.reject(Error('no recording'))},
  decode(c,data){return new Promise((yes,no)=>{const p=c.decodeAudioData(data,yes,no);p?.then?.(yes,no)})},
  // Real voices take the place of the computed ones as soon as they are here. After a failure it is tried again with the next battle.
  load(name){if(!this.ctx||this.tapes[name])return;this.tapes[name]='coming';const c=this.ctx;
    this.fetchSound(name).then(a=>{const C=window.OfflineAudioContext||window.webkitOfflineAudioContext;let d=c;try{if(C)d=new C(1,1,SOUND_RATE)}catch(e){}return this.decode(d,a)}).then(b=>{
      if(this.ctx!==c)return;const x=b.getChannelData(0),r=b.sampleRate/SOUND_RATE;let tick=0;for(let i=0,top=0;i<3200*r;i++)if(Math.abs(x[i])>top){top=Math.abs(x[i]);tick=i}const late=tick-1600*r;
      for(const[n,cuts]of Object.entries(TAPES[name])){this.real[n]=this.bank[n]=cuts.map(([at,len])=>{const from=Math.round(at*r+late),part=x.subarray(from,from+Math.round(len*r)),q=c.createBuffer(1,part.length,b.sampleRate);q.getChannelData(0).set(part);return q});
        const l=this.loops[n];if(l){try{l.s.stop()}catch(e){}delete this.loops[n]}}
      this.tapes[name]='here'}).catch(()=>{this.tapes[name]=null})},
  loadReel(k){if(!this.ctx||this.reels[k]||performance.now()<this.noReel[k])return;const r=this.reels[k]={k,cuts:{},since:performance.now()},c=this.ctx;
    this.fetchSound(k).then(a=>{r.data=new Uint8Array(a);r.at=mp3Frames(r.data);r.n=r.at.length-1;if(r.n<SLICE)throw Error('short');return this.slice(r,0)}).then(()=>{if(this.ctx===c)r.ready=true}).catch(()=>{this.reels[k]=null;this.noReel[k]=performance.now()+60000})},
  // A piece on its way is worth a few seconds of silence; after that the computed orchestra begins, and gives way at its next section.
  awaited(k){const r=this.reels[k];return!!r&&!r.ready&&performance.now()-r.since<8000},
  // Eight seconds at a time: a whole piece would fill 30 MB of a phone's memory.
  slice(r,i){if(r.cuts[i])return r.cuts[i];const a=Math.max(0,i*SLICE-3),z=Math.min(r.n,(i+1)*SLICE+BLEND+2);return r.cuts[i]=this.decode(this.ctx,r.data.slice(r.at[a],r.at[z]).buffer)},
  // ---- the player ----
  startReel(k,t,from=0,rise=0){const c=this.ctx,g=c.createGain(),q=REELS[k];g.gain.value=0;g.gain.setValueAtTime(0,t-.02);g.gain.linearRampToValueAtTime(q.gain,t+(rise||(from?.8:.06)));g.connect(this.musicBus);this.reel={k,q,r:this.reels[k],g,level:q.gain,step:0,from,t0:t-q.first-from,next:Math.floor((from+q.first-.1)/MP3_FRAME/SLICE),open:t-.1,jobs:new Set()};this.feedReel()},
  // Keeps the next slices coming. Neighbours are blended over a tenth of a second of the same music.
  feedReel(){const z=this.reel,c=this.ctx;if(!z)return;const{q,r}=z,end=q.cut?Math.round((q.first+q.loop)/MP3_FRAME):r.n;
    while(!z.over){const i=z.next,at=i*SLICE,t=z.t0+at*MP3_FRAME;if(t>c.currentTime+5)break;
      const stop=Math.min(end,(i+1)*SLICE),t0=z.t0,open=z.open;this.slice(r,i).then(b=>{if(i>1)delete r.cuts[i-1];if(this.reel!==z||this.ctx!==c)return;
        const skip=i?3*MP3_FRAME:0,s=c.createBufferSource(),e=c.createGain(),x=BLEND*MP3_FRAME,begin=Math.max(t,open,c.currentTime+.02),into=begin-t,stopAt=t0+stop*MP3_FRAME;if(begin>stopAt)return;
        s.buffer=b;e.gain.setValueAtTime(0,begin);e.gain.linearRampToValueAtTime(1,begin+x);e.gain.setValueAtTime(1,Math.max(begin+x,stopAt));e.gain.linearRampToValueAtTime(0,Math.max(begin+x,stopAt)+x);s.connect(e);e.connect(z.g);s.start(begin,Math.max(0,skip+into));s.stop(Math.max(begin+x,stopAt)+x+.02);z.jobs.add(s);s.onended=()=>z.jobs.delete(s)}).catch(()=>{if(this.reel===z)this.dropReel(.3)});
      if(stop>=end){if(q.once){z.over=true;break}z.t0+=q.loop;z.next=0;if(q.cut)z.open=z.t0+q.first}else z.next++}},
  dropReel(fade=1.2){const z=this.reel,c=this.ctx;if(!z)return;this.reel=null;z.over=true;const t=c.currentTime,at=(z.from+z.step*z.q.spb)%z.q.loop;this.place['reel-'+z.k]=z.q.secs?(z.ended?0:z.q.secs.filter(x=>x<=at+.01).pop()):z.q.once||z.q.pair?0:Math.floor(at/16)*16;
    z.g.gain.cancelScheduledValues(t);z.g.gain.setTargetAtTime(0,t,fade/3);for(const s of z.jobs)try{s.stop(t+fade*1.6)}catch(e){}if(z.r)z.r.cuts={0:z.r.cuts[0]||this.slice(z.r,0)}},
  reelLevel(x,slow=.5){const z=this.reel;if(!z)return;const g=z.q.gain*x;if(Math.abs(g-z.level)<.02)return;z.level=g;z.g.gain.cancelScheduledValues(this.ctx.currentTime);z.g.gain.setTargetAtTime(g,this.ctx.currentTime,slow)},
  // ---- which piece ----
  // '' asks for silence.
  battlePiece(){const k=this.sky,done=this.battleState.over;if(this.finale&&!this.finale.done)return'last';if(!k){if(this.finale)return'bed';this.hot=!done&&this.stage>=(this.hot?2:3);return this.hot?'fieldhot':'field'}return this.finale||this.stage>=2&&!done?'bed':MOODS[k].tune},
  musicStep(next,mode,step,spb){
    if(mode!=='battle')return this.mapStep(next,mode,step,spb);
    const want=this.battlePiece();if(want)this.loadReel(want);if(this.sky?this.stage||this.combatHeat(next)>.3:this.near)this.loadReel('bed');if(this.near)this.loadReel('last');if(!this.sky&&this.stage>1)this.loadReel('fieldhot');
    let z=this.reel;const bar=!z||z.step%8===0;
    // a piece that has come to its end gives way; another one begins on the beat
    if(z&&z.q.once&&z.step*z.q.spb>=z.q.loop+4.8){if(this.finale)this.finale.done=true;this.dropReel(1);return this.musicStep(next,mode,step,spb)}
    if(bar&&want!==(z?z.k:null)){const r=want&&this.reels[want];
      if(!want&&z){this.dropReel(want===''?4:2);z=null}
      else if(r?.ready){const q=REELS[want],pair=z&&z.q.pair&&q.pair,from=pair?(z.from+z.step*z.q.spb)%q.loop:want==='last'?0:this.place['reel-'+want]||0;if(z)this.dropReel(pair?.25:q.push&&!z.q.push?.9:z.q.push?.35:2.5);this.startReel(want,next,from,pair?.12:0);z=this.reel}}
    if(z){this.feedReel();const s=this.battleState;this.reelLevel(s.paused?.34:this.hushTill>next?.22:z.k==='bed'?.72+.1*this.stage:1);this.fieldSteps(next,z.step,z.q.spb,z.q.push);z.step++;return z.q.spb}
    // forest before the ambush, or a piece still on its way: the drummers of the field alone. Without recordings the computed orchestra
    if(want===''||this.sky&&this.reels[want]||this.awaited(want)){this.fieldSteps(next,step,spb);return spb}
    if(!this.tuned.strings&&this.tuneUp)this.tuneUp();if(this.tuning){this.fieldSteps(next,step,spb);return spb}
    return plain.step.call(this,next,mode,step,spb)},
  // The drummers on the field keep to the clock of the piece. Under the pushing pieces they lean on 1, 4 and 7.
  fieldSteps(t,step,spb,push){const s=this.battleState;if(s.paused)return;
    const beat=push?s.rally?'rrrrrrrrrrrrX.rrrrrrrrX.rrrrrrX.':s.charge?'X.xxo.xxo.xxX.xxo.xxo.xxX.xxXrrr':s.marching?'X...o...x...X...o.x.o...X...oorr':'':s.rally?'rrrrrrX.rrrrrrX.rrX.rrX.rrrrrrX.':s.charge?'X.xxX.xxX.xxX.xxX.xxX.xxX.xxXrrr':s.marching?'X...x..oX.oox.d.X...x..oX.oorrrr':'';
    if(!beat)return;for(const k of[0,1])this.drumSign(beat[(step*2+k)%32],t+spb*.5*k,spb*.5,s.marching&&!s.rally&&!s.charge?.85:1);if(!s.rally&&(push?[0,6,12].includes(step%16):step%4===0))this.marchDrum(t,step%(push?16:8)?.1:.14)},
  // The fiddle by the fire on the map: once through, then the map's own music goes on. Never more often than every five minutes.
  worry(){const g=typeof S!=='undefined'&&S?.prov&&S.fac&&!S.over?S:null;if(!g||typeof hop!=='function')return'';const near=[];
    g.prov.forEach((p,i)=>{if(p.o===0&&wallsOf(p)&&g.armies.some(a=>a.f!==0&&atWar(0,a.f)&&hop(a.p,i)<=1))near.push(i)});
    if(near.length)return'danger'+near.join();const a=g.armies.findIndex(a=>a.f===0&&inCamp(a));return a<0?'':'camp'},
  mapStep(next,mode,step,spb){const now=performance.now();let z=this.reel;const at=z?z.step*z.q.spb+z.from:0;
    // the fiddle may interrupt, the won battle and the victory dance come before it
    if(step%8===0){const k=mode==='campaign'&&!this.won?this.worry():'';if(!k)this.worried='';this.alarm=k&&k!==this.worried&&now>(this.fiddleAt||0)?k:''}
    const due=this.alarm;if(due)this.loadReel('fire');
    const want=due&&this.reels.fire?.ready?'fire':z?.k==='fire'&&mode==='campaign'&&!this.won?'fire':this.choose(mode);this.loadReel(want);
    const start=(from=0)=>{if(want==='fire'){this.worried=due;this.alarm='';this.fiddleAt=now+300000}this.startReel(want,next+.1,from);if(want==='fire')this.reel.q={...this.reel.q,once:1};this.reel.step++;this.feedReel();return this.reel.q.spb+.1};
    if(z){const over=at>=z.q.loop+(z.k==='fire'?4:0),seam=z.q.secs?.some(x=>x>0&&at>=x&&at-z.q.spb<x);
      if(over){z.ended=true;if(z.k==='triumph')this.won=false;this.dropReel(1.5);return .25}
      if(want!==z.k&&this.reels[want]?.ready&&(seam||['triumph','fire'].includes(want)||z.k==='fire')){this.dropReel(seam||want==='fire'?1.4:.8);return want==='triumph'?.3:.9}
      this.feedReel();z.step++;return z.q.spb}
    // the computed orchestra, if it had to begin, finishes its section
    const q=this.tune,i=q&&SCORES[q.k].plan[step-q.from];if(this.reels[want]?.ready&&(!q||!i||i.i===0)){this.tune=null;return start(this.place['reel-'+want]||0)}
    if(!q&&this.awaited(want))return .25;
    if(!this.tuned.strings&&this.tuneUp){this.tuneUp();return .25}if(this.tuning)return .25;
    return plain.step.call(this,next,mode,step,spb)},
  // ---- the state of the battle ----
  mood(k){k=MOODS[k]?k:null;if(k===this.sky)return;const first=!this.sky;this.sky=k;this.due={};this.burning=null;this.hushTill=0;if(first||!k){this.calm=1;this.dark=0;this.stage=0}
    for(const n of['crickets','fire','leaves'])if(this.loops[n])this.loop(n,0);
    if(this.ctx){this.verbSend.gain.setTargetAtTime(k?MOODS[k].echo:.34,this.ctx.currentTime,.6);if(k)this.loadMood(k)}},
  loadMood(k){this.load('battle');this.load('men');this.load('air');if(k==='forest'||k==='mist')this.load('wood');if(MOODS[k].tune)this.loadReel(MOODS[k].tune)},
  fires(x){this.burning=Math.max(0,Math.min(1,+x||0))},
  hush(sec=6){if(this.ctx)this.hushTill=this.ctx.currentTime+sec},
  lastFight(on=true){this.finale=on?{}:null;this.noFinale=!on;if(on)this.loadReel('last')},
  // True once in a while: between lo and hi seconds after the last time.
  chance(k,t,lo,hi){const d=this.due[k];if(d==null){this.due[k]=t+lo*Math.random();return false}if(t<d)return false;this.due[k]=t+lo+Math.random()*(hi-lo);return true},
  // How bad it is, 0 to 1: our own losses weigh most, then the noise of the moment, a breach, and being the side that loses more.
  peril(v,t){const B=v.B,me=v.ps>=0?v.ps:-1,left=[0,0],had=[0,0];for(const r of B.regs)if(r.side===0||r.side===1){left[r.side]+=r.broken?r.n*.4:r.n;had[r.side]+=r.n0}
    const lost=[0,1].map(s=>had[s]?1-left[s]/had[s]:0),mine=me<0?Math.max(...lost):lost[me],foe=me<0?mine:lost[1-me],heat=this.combatHeat(t);
    if(B.routing>=0)return B.routing===me?.5:.2;
    const near=B.fightT!=null||heat>.05;if(!near&&!mine)return B.regs.some(r=>r.n&&r.moving)?.14:.02;
    return Math.min(1,.16+heat*.32+mine*1.05+Math.max(0,mine-foe)*.5+(B.breaches?.length?.1:0))},
  // The decisive moment: an army has lost close to half its men, or the breach has become a brawl.
  decisive(v,part=.55){const B=v.B;if(B.routing>=0||B.done)return false;const left=[0,0],had=[0,0];let brawl=false;for(const r of B.regs){if(r.side>1)continue;left[r.side]+=r.broken?0:r.n;had[r.side]+=r.n0;if(r.melee)brawl=true}return[0,1].some(s=>had[s]&&left[s]<had[s]*part)||part<.6&&brawl&&!!B.breaches?.length},
  air(v){const k=this.sky,c=this.ctx;if(!c||!v||v.closed)return;if(this.field!==v.B){this.field=v.B;this.finale=null;this.noFinale=false;this.near=false;this.dark=0;this.stage=0;this.load('battle');this.load('men');if(k){this.verbSend.gain.setTargetAtTime(MOODS[k].echo,c.currentTime,.6);this.loadMood(k)}}
    const t=c.currentTime,dt=Math.min(1,t-this.airAt);if(dt<.2)return;this.airAt=t;
    const over=v.B.done||v.B.routing>=0,still=!v.B.done&&(v.paused||v.resolving),heat=v.B.done?0:this.combatHeat(t),held=t<this.hushTill&&heat<.12;if(heat>=.12)this.hushTill=0;this.battleState.over=over;
    if(!still){const aim=v.B.done?.2:held?0:this.peril(v,t);this.dark+=(aim-this.dark)*(1-Math.exp(-dt/(held?1.1:aim>this.dark?2.6:11)));const up=[.08,.24,.46,.68];while(this.stage<4&&this.dark>up[this.stage])this.stage++;while(this.stage&&this.dark<up[this.stage-1]-.06)this.stage--;
      if(over){if(this.finale){this.finale=null;this.dark=.2;this.stage=1}this.near=false}else if(!this.finale&&!this.noFinale){if(this.decisive(v))this.finale={};else if(!this.near&&this.decisive(v,.75))this.near=true}}
    if(!k)return;
    // Animals fall silent at once and come back slowly.
    const rest=held?0:Math.max(0,1-heat*7);this.calm+=(rest-this.calm)*(1-Math.exp(-dt/(rest<this.calm?.35:7)));const q=this.calm,quiet=held?.35:1,burn=this.burning??MOODS[k].fire;
    this.loop('crickets',k==='night'?.1*q:0);this.loop('fire',k==='night'||k==='dawn'?burn*(k==='dawn'?.5:.7)*(held?.7:1):0);this.loop('leaves',k==='forest'?.16*quiet:k==='mist'?.06:0);
    if(still)return;const side=()=>Math.random()*1.6-.8,far=(n,g,near=.6)=>this.play(n,{gain:g,near,pan:side(),vary:.1,echo:.5}),busy=heat>.45;
    if(k==='night'){if(!busy&&!held){if(this.chance('gun',t,6,15))far('farCannon',.6);if(this.chance('volley',t,13,28))far('farVolley',.5)}if(q>.8&&this.chance('owl',t,18,40))far('owl',.16,.5);if(!busy&&this.chance('creak',t,14,30))far('creak',.3);if(burn>.45&&this.chance('fall',t,14,30))far('collapse',.3*burn+.1)}
    else if(k==='dawn'){if(q>.7&&this.chance('bird',t,6,14))far('songbird',.12,.6);if(!busy&&this.chance('fall',t,16,34))far('collapse',.24);if(!busy&&this.chance('creak',t,18,36))far('creak',.25);if(!busy&&this.chance('gun',t,24,45))far('farCannon',.32)}
    else if(k==='mist'){if(q>.6&&this.chance('bird',t,5,13))far('songbird',.12,.5);if(!busy&&this.chance('volley',t,20,40))far('farVolley',.3)}
    else{if(q>.55&&this.chance('bird',t,4,10))far('songbird',.15,.6);
      // Before the trap closes only a step in the leaves gives it away.
      if(heat<.1&&this.chance(held?'step':'branch',t,held?1.1:9,held?2.6:22))far(Math.random()<.5?'twig':'rustle',held?.2:.13,.7)}},
  // One throat, then the whole band. Until their voices are here the men cheer instead.
  warCry(pan=0,near=.8){if(!this.ok('warCry',2600))return;this.load('wood');this.duckMusic(.4);if(!this.play('warCall',{gain:.42,near,pan,vary:.05,echo:.6,must:true})){this.play('cheer',{gain:.5,near,pan,echo:.5,must:true});return}this.play('warHost',{gain:.42,near:near*.85,pan:pan*.6,delay:.75,vary:.05,echo:.6,must:true})},
  ambush(pan=0,near=.9,who='warriors'){if(!this.ok('ambush',4000))return;this.hushTill=0;this.calm=0;this.dark=Math.max(this.dark,.52);this.stage=Math.max(this.stage,3);this.duckMusic(.2);this.combatPulse(.35);
    for(let i=0;i<7;i++)this.play(this.bank.woodShot?.length?'woodShot':'musket',{gain:.7,near:near*(.75+Math.random()*.25),pan:Math.max(-1,Math.min(1,pan+(Math.random()-.5)*1.5)),delay:(i?.12+Math.pow(Math.random(),.8)*1.15:0),vary:.13,echo:.5});
    if(who==='militia'||!this.bank.warCall?.length){this.play('order',{gain:.4,near,pan,delay:.15,vary:.06,echo:.4,must:true});this.play('cheer',{gain:.5,near,pan:pan*.7,delay:.6,vary:.05,echo:.5,must:true})}
    else{this.last.warCry=performance.now();this.play('warCall',{gain:.5,near,pan,delay:.12,vary:.05,echo:.6,must:true});this.play('warCall',{gain:.34,near:near*.8,pan:-pan||.5,delay:.95,rate:.93,vary:.05,echo:.6,must:true});this.play('warHost',{gain:.5,near,pan:pan*.5,delay:.6,vary:.04,echo:.6,must:true})}
    for(let i=0;i<3;i++)this.play('rustle',{gain:.25,near,pan:pan+(Math.random()-.5),delay:Math.random()*.8,echo:0})},
  // Shots in a wood sound of the wood; at night big guns and volleys come back from the dark.
  play(name,o={}){const k=this.sky;if(k==='forest'&&name==='musket'&&this.bank.woodShot?.length)name='woodShot';const r=plain.play.call(this,name,o);
    if(k==='night'&&r&&(name==='volleyRoll'||name==='cannon'||name==='howitzer')&&this.ok('reply',1600))plain.play.call(this,name==='volleyRoll'?'farVolley':'farCannon',{gain:.34,near:.55,pan:-(o.pan||0)*.8,delay:(o.delay||0)+.75+Math.random()*.4,vary:.08,echo:.6});return r},
  thud(pan=0,near=.8){if(!this.bank.thud?.length)return plain.thud.call(this,pan,near);if(this.ok('thud',130))this.play('thud',{gain:.34,near,pan,vary:.12,echo:.1})},
  // ---- calls, walls and bullets ----
  timber(){return typeof BV!=='undefined'&&BV?.B?.fortKind==='palisade'},
  boom(at=null){const n=this.timber()?'woodHit':'stoneHit';if(!this.bank[n]?.length)return plain.boom.call(this,at);if(!this.ok('boom',170))return;this.combatPulse(.2);this.duckMusic(.48);this.play(n,{gain:.8,near:.85,pan:at??(Math.random()-.5)*.8,echo:.4,must:true})},
  shellWhistle(pan=0){if(!this.bank.shell?.length)return plain.shellWhistle.call(this,pan);if(this.ok('shellWhistle',180))this.play('shell',{gain:.3,near:.9,pan,vary:.08,echo:.3})},
  bugle(){if(!this.bank.bugle?.length)return plain.bugle.call(this);if(this.ok('bugle',1400))this.play('bugle',{gain:.34,near:1,vary:0,echo:.3,must:true})},
  retreatCall(){if(!this.bank.retreat?.length)return plain.retreatCall.call(this);if(this.ok('bugle',1400))this.play('retreat',{gain:.34,near:.9,vary:0,echo:.4,must:true})},
  // The words of an order are spoken on the device, in the tongue of the crown; real men shout along underneath. An attack is yelled by the whole line.
  command(all){const had=this.last.command,late=this.answerAt;plain.command.call(this,all);const tongue=typeof BV==='undefined'?'':this.tongue(BV);if(this.last.command!==had&&this.real.order&&this.bank[(all?'all':'few')+tongue]?.length)this.play('order',{gain:all?.3:.22,near:1,vary:.05,echo:all?.34:.2,delay:Math.max(0,Math.min(1.2,(late||0)-this.ctx.currentTime)),must:true})},
  shout(nation,cmd){const had=this.last.shout;plain.shout.call(this,nation,cmd);if(cmd==='charge'&&this.last.shout!==had&&this.real.rush)this.play('rush',{gain:.42,near:.9,vary:.05,echo:.4,delay:Math.max(.5,Math.min(1.3,(this.answerAt||0)-this.ctx.currentTime+.1)),must:true})},
  ending(won){const n=won?'won':'lost';if(!this.bank[n]?.length)return plain.ending.call(this,won);this.won=won;if(!this.ctx||!PREFS.sound)return;won?this.cheer(.62):this.dismay(.45);this.play(n,{gain:won?.5:.38,near:1,vary:0,delay:.1,echo:.35,must:true})},
  toll(){if(!this.bank.toll?.length)return plain.toll.call(this);if(this.ok('toll',1500)){this.duckMusic(.3);this.play('toll',{gain:.6,near:1,vary:0,echo:.3,must:true})}},
  fanfare(){if(!this.bank.fanfare?.length)return plain.fanfare.call(this);this.won=true;if(this.ok('fanfare',1500)){this.dropReel(.4);this.play('fanfare',{gain:.55,near:1,vary:0,echo:.35,must:true})}},
  signal(kind){const n={breach:'breach',morale:'falter',ready:'ready'}[kind];if(!this.bank[n]?.length)return plain.signal.call(this,kind);if(!this.ok('signal-'+kind,2400))return;this.play(n,{gain:.3,near:1,vary:0,delay:kind==='breach'?.5:0,echo:.3,must:true});
    if(kind==='breach'){this.duckMusic(.3);this.play(this.timber()?'collapse':'wallFall',{gain:1,near:1,vary:.05,echo:.4,must:true})}},
  preview(){this.init();this.load('battle');this.load('men');if(!this.bank.volleyRoll?.length)return plain.preview.call(this);if(!this.ok('preview',900))return;const t=this.ctx.currentTime+.03;for(const[x,g]of[[0,.2],[.26,.09],[.39,.09],[.52,.2]])this.fieldDrum(t+x,g,'fx');this.play('volleyRoll',{gain:.7,near:.9,delay:1});this.play('cannon',{gain:.9,near:.95,delay:2.1,must:true})},
  // Paper, coins, steel and wood under the fingers. Orders in a battle are answered by the men instead.
  button(act){const n={page:'tab card dip settings help inbox court landshow landopen people defs pick choose site new practice prebattle',coins:'tax hire peacegold spy road',blade:'recruit ptrain cwar threaten',build:'build',shut:'close endpeace bdone mapdeselect mourned',stamp:'start pgo gotalks appoint'};let k='tapSoft';for(const x in n)if(n[x].split(' ').includes(act))k=x;
    if(this.bank[k]?.length&&this.ok('button',60))this.play(k,{gain:k==='tapSoft'||k==='shut'?.16:.2,near:1,vary:.05,echo:0})},
  syncBattle(v){const over=this.battleState.over;plain.sync.call(this,v);this.battleState.over=over;this.air(v)},
  music(on,fast){if(on&&!fast)this.mood(null);const clock=this.musicT,r=plain.music.call(this,on,fast);if(this.musicT!==clock||!on)this.dropReel(on?.8:.1);return r},
})
if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target?.closest?.('button,summary,select');if(!b||!SND.ctx||typeof BV!=='undefined'&&BV&&!BV.closed&&b.dataset.act!=='bdone')return;SND.button(b.id==='endbtn'?'start':b.dataset.act||'')},{capture:true,passive:true});}
