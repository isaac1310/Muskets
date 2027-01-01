// Rangers and militia: they hide, run and fight in the woods, and on a wall they do exactly what the infantry does.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path'),g=path.join(__dirname,'..','game');
const src=fs.readFileSync(path.join(g,'rangers.part.js'),'utf8'),models=fs.readFileSync(path.join(g,'models.part.js'),'utf8');
const ctx=vm.createContext({rgb:x=>[0,0,0,0],deep:x=>x,POSE:{},FRAMES:{warwalk:12,warrush:10},PPM0:30,hiding:r=>!!r.behindWall,LEATHER:0,BRASS:0,DARKWOOD:0,HORNC:0});
vm.runInContext(src+';globalThis.W={woodsPose,woodsPlan,isRanger}',ctx);const{woodsPose,woodsPlan,isRanger}=ctx.W;
const o=(x={})=>({h:.7,moving:false,fleeing:false,run:false,since:99,dist:3,idle:()=>0,reload:5,...x}),pose=(r,x,m={},key='ranger')=>woodsPose(m,r,key,50,o(x))?.pose;
assert(isRanger({type:'mil',ranger:true})&&isRanger({type:'mil',look:'ranger'})&&!isRanger({type:'mil',look:'mil'})&&!isRanger({type:'inf',look:'inf'}));
for(const key of['mil','ranger']){assert.equal(pose({hidden:true},{},{},key),'lurk');assert.equal(pose({fallT:1},{moving:true},{},key),'trailrun');assert.equal(pose({broken:true},{moving:true,fleeing:true},{},key),undefined)}
assert.equal(pose({},{moving:true}),'warwalk');assert.equal(pose({},{moving:true},{},'mil'),undefined);assert.equal(pose({melee:true},{}),'warfight');assert.equal(pose({},{since:.05}),'warfire');
// On a wall, or behind one under fire, the ordinary drill takes over: patrol, duck, rise, aim down, load.
for(const[r,m]of[[{wallPost:2},{}],[{},{post:{}}],[{behindWall:true},{}]])for(const x of[{},{moving:true},{since:.05},{since:3}])assert.equal(pose(r,x,m),undefined);
// Every figure of the line is drawn for them, and every picture the wall asks for is prepared.
assert(/FOOT3=new Set\(\[[^\]]*'mil'[^\]]*'ranger'/.test(models));for(const p of['duck','aimdown','peek','plunge','slump'])assert(models.includes(`'${p}'`));
const list=[];woodsPlan((l,p)=>list.push(p),'ranger',0,[1,7],4,true);for(const p of['lurk','trailrun','warfire','warload','warrush','warfight'])assert(list.includes(p),p);
console.log('Rangers: hiding, falling back, fighting in the woods and the infantry drill on walls pass.');
