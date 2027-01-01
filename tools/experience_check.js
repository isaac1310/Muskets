// Experience and grenadiers: what battles teach, what recruits cost, the same for every crown, and one look for every unit.
const fs=require('fs'),assert=require('assert'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),els={},storage={};const handlers={};
const noop=new Proxy(function(){},{get:(_,k)=>k==='measureText'?()=>({width:40}):noop,apply:()=>noop});
const el=id=>els[id]||(els[id]={id,innerHTML:'',textContent:'',hidden:true,style:{},dataset:{},disabled:false,clientWidth:400,clientHeight:700,value:'gold',classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},getContext:()=>noop,getBoundingClientRect:()=>({left:0,top:0})});
const read=n=>fs.readFileSync(path.join(root,'game',n),'utf8');
const ctx={console,Math,Date,Set,Map,Promise,Uint8Array,Blob,URL,atob,setTimeout:()=>0,clearTimeout(){},clearInterval(){},setInterval:()=>0,document:{getElementById:el,createElement:()=>el('g'+Math.random()),addEventListener:(n,f)=>{handlers[n]=f}},window:{},location:{hash:'',protocol:'file:'},innerWidth:400,innerHeight:800,devicePixelRatio:1,addEventListener(){},matchMedia:()=>({matches:false}),performance:{now:()=>0},requestAnimationFrame(){},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v}};
let src=read('script.js').replace('/*__BATTLE__*/',()=>read('battle.js')).replace('/*__DIPLOMACY__*/',()=>read('diplomacy.part.js')).replace('/*__CITIES__*/',()=>read('cities.part.js')+read('unrest.part.js')).replace('/*__SOUND__*/',()=>read('sound.part.js')).replace('/*__MODELS__*/',()=>read('models.part.js')).replace('/*__TEST__*/','globalThis.g=x=>eval(x);');
vm.createContext(ctx);vm.runInContext(src,ctx);const g=ctx.g;g('UI.headless=true');
const fresh=()=>g(`newGame('normal',0,'balanced',false,'land');S.inbox=[];S.fac.forEach(F=>F.gold=500);1`);
g(`newGame('normal',0,'balanced',false,'land');S.inbox=[];1`);
g(`globalThis.TA=S.armies.find(a=>a.f===0);globalThis.TE=S.armies.find(a=>a.f===1);1`);assert.equal(g('skill(TA)'),0,'an army starts, and an old save loads, without experience');
// A victory teaches more than a defeat, a strong enemy more than a weak one, for both crowns alike.
const gain=(who,won,own,foe)=>g(`${who}.xp=0;${who}.gren=false;learn(${who},${won},${own},${foe});skill(${who})`);
assert(gain('TA',true,10,10)>gain('TA',false,10,10)&&gain('TA',false,10,10)>0);assert(gain('TA',true,10,10)>gain('TA',true,10,2));assert(gain('TA',true,10,1)>0);assert.equal(gain('TA',true,10,12),gain('TE',true,10,12));
// A few won battles make grenadiers; the army is stronger for it.
g('TA.u.inf=6;TA.xp=0;TA.gren=false');const plain=g('armyStr(TA)');let n=0;while(!g('TA.gren')){g('learn(TA,true,10,10)');n++;assert(n<9)}assert(n>=3&&n<=4,'battles to grenadiers '+n);assert(g('armyStr(TA)')>plain*1.03);
// One recruit lowers it a little; only many turn them back into line infantry, and losing experience takes more than gaining it.
g('TA.xp=50;mixArmy(TA,{...zeroU(),inf:1});TA.u.inf++');const x=g('skill(TA)');assert(x<50&&x>=44);assert(g('TA.gren'),'still grenadiers');g('mixArmy(TA,{...zeroU(),inf:20})');assert(!g('TA.gren'));
// Joining armies share, and a detachment takes its experience along.
g('TA.u={...zeroU(),inf:6};TA.xp=0;TA.gren=false;mixArmy(TA,{...zeroU(),inf:6},{xp:80,gren:true})');assert.equal(g('skill(TA)'),40);assert(g('TA.gren'),'as many grenadiers as others');g('TA.xp=0;TA.gren=false;mixArmy(TA,{...zeroU(),inf:5},{xp:80,gren:true})');assert(!g('TA.gren'));
// In battle: only their infantry, with a tall cap, better fire, a steadier heart and the same range.
const B=`makeBattle({gren:[true,false],att:{...zeroU(),inf:3,mil:1,cav:2},def:{...zeroU(),inf:3,cav:2},gar:zeroU(),fortKind:'',city:0,terrain:'plains'})`;
g(`globalThis.TB=${B};globalThis.QR=(s,t)=>TB.regs.filter(r=>r.side===s&&r.type===t);1`);assert(g(`QR(0,'inf').every(r=>r.gren&&r.look==='gren'&&/Grenadiers/.test(r.label))`));assert(g(`QR(1,'inf').every(r=>!r.gren&&r.look==='inf')&&QR(0,'mil').every(r=>!r.gren)`));
assert(g(`eff(TB,QR(0,'inf')[0])>eff(TB,QR(1,'inf')[0])*1.05`));assert.equal(g(`firingRange(QR(0,'inf')[0])`),g(`firingRange(QR(1,'inf')[0])`));
assert(g(`(()=>{const a=QR(0,'inf')[0],b=QR(1,'inf')[0],m=r=>r.men.find(x=>!x.role&&x.alive),A=a.mor,C=b.mor;kill(TB,m(a),1);kill(TB,m(b),1);return A-a.mor<C-b.mor})()`),'steadier');
// One look for every unit that can be trained.
assert(g(`[0,1].every(s=>['cav','mil'].every(t=>QR(s,t).every(r=>(r.look||t)===(r.ranger?'ranger':t))))&&QR(0,'mil').every(r=>r.ranger&&/Rangers/.test(r.label))&&QR(1,'mil').every(r=>!r.ranger)`),'one look for every unit; the militia of a hardened army are rangers');
assert(/Experience 36/.test(g('skillHtml(TA)')));
console.log('experience, grenadiers and one look for each unit: ok');
