// The looks of night, dawn and mist: the hours run forward, the field never gets too dark to read, rules stay untouched.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'../game/atmosphere.part.js'),'utf8'),script=fs.readFileSync(path.join(__dirname,'../game/script.js'),'utf8'),models=fs.readFileSync(path.join(__dirname,'../game/models.part.js'),'utf8'),war=fs.readFileSync(path.join(__dirname,'../game/warriors.part.js'),'utf8');
const ctx=vm.createContext({clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),segOf:()=>0,wallHash:()=>.5,Math,console});
vm.runInContext(src.replace(/^(const|let) /gm,'var '),ctx);
const at=(light,t,o={})=>ctx.airOf({B:{t},o:{light,...o}});
assert.equal(at('',5),null,'an ordinary battle keeps its daylight');
assert.ok(at('night',0).night>.99&&at('night',0).smoke===0);assert.ok(at('night',999).night<.01&&at('night',999).smoke>.99,'a night siege ends in a smoky morning');
let last=-1;for(let t=0;t<200;t+=5){const h=at('night',t).h;assert.ok(h>=last);last=h}
assert.equal(at('night',60,{dawnAt:20,dawnFor:40}).h,1,'the battle decides when dawn comes');
assert.ok(at('mist',0).mist>at('mist',200).mist+.4,'the mist burns off');
for(let h=0;h<=1;h+=.02)for(const c of ctx.skyAt(h))assert.ok(c[0]*.3+c[1]*.59+c[2]*.11>80,'too dark to read at '+h.toFixed(2));
assert.equal(ctx.tearOf({n:100,n0:100}),0);assert.equal(ctx.tearOf({n:20,n0:100}),3);
const frozen=Object.freeze({t:30,regs:Object.freeze([]),seg:null});ctx.airOf({B:frozen,o:{light:'night'}});
assert.ok(!/\b(v\.)?B\.[a-zA-Z]+(\[[^\]]*\])?\s*(=(?!=)|\+=|-=|\+\+|--)/.test(src),'the atmosphere writes nothing into the battle');
for(const k of['airGround(v)','airTick(v,dt)','airItems(v,list)','airShadows(c,v,list)','airItem(c,v,r.air','drawAir(c,v,L,Tp,vw,vh)','/*__AIR__*/'])assert.ok(script.includes(k),'missing call: '+k);
for(const k of['/*__WARRIORS__*/','/*__CAMP__*/','warPose(m,r,T','warPlan(','warOutfit(key,N)','warBuild(g,'])assert.ok(models.includes(k),'missing call: '+k);
for(const p of war.matchAll(/pose:'(war\w+|lurk)'/g))assert.ok(new RegExp(p[1]+':').test(war),'no such pose '+p[1]);
console.log('Atmosphere: hours, darkness limit, torn colours and call list pass.');
