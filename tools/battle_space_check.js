// The armies start close enough to fight within seconds, with every arm on its own ground.
const fs=require('fs'),assert=require('assert');
const UT=['mil','inf','cav','hus','art','how'],zeroU=()=>Object.fromEntries(UT.map(t=>[t,0])),addU=(a,b)=>Object.fromEntries(UT.map(t=>[t,(a[t]||0)+(b[t]||0)])),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
eval(fs.readFileSync(__dirname+'/../game/battle.js','utf8')+'\nvar fieldHeight=FH,footType=isFoot;');
assert.equal(fieldHeight,900);
for(const fortKind of ['', 'fort','palisade','capital'])for(const army of [{inf:1},{inf:10,mil:2,cav:2,art:2,how:1},{inf:20,mil:20,cav:20,hus:20,art:20,how:20}]){
 const B=makeBattle({att:{...zeroU(),...army},def:{...zeroU(),inf:6,cav:2,art:2},terrain:'plains',fortKind});
 const att=B.regs.filter(r=>!r.side),def=B.regs.filter(r=>r.side),a=att.filter(r=>r.type==='inf'),d=def.filter(r=>r.type==='inf');
 assert(Math.min(...a.map(r=>r.y))-Math.max(...d.map(r=>r.y))>=(fortKind?170:200),`Dense gap ${fortKind} ${JSON.stringify(army)}: ${Math.min(...a.map(r=>r.y))-Math.max(...d.map(r=>r.y))}`);
 for(const r of att){for(const m of r.men){assert(m.y>=0&&m.y<900,`${r.type}: figure inside field`);assert.equal(m.y,m.py,'No interpolation jump on first frame')}
 for(const crew of r.crews)assert(Math.abs(crew.y-crew.gun.y)<6,'Crews move with their guns')}
 if(!fortKind&&army.inf===1)assert.equal(a[0].y-d[0].y,260);
 B.player=0;B.cmdT=9999;B.orders[0]={foot:'stand',horse:'wait',guns:'stand'};B.orders[1]={foot:'stand',horse:'wait',guns:'stand'};
 for(const r of att.filter(r=>footType(r.type)))for(const other of att.filter(o=>footType(o.type)&&o.row===r.row+1&&Math.abs(o.x-r.x)<10)){assert(Math.min(...other.men.filter(m=>!m.role).map(m=>m.y))-Math.max(...r.men.filter(m=>!m.role).map(m=>m.y))>=6,'Deep foot reserves keep distinct rows')}
 const strength=[sideStr(B,0),sideStr(B,1)];for(let i=0;i<150;i++)stepBattle(B,1/30);assert.deepEqual([sideStr(B,0),sideStr(B,1)],strength,'No opening volleys before orders can be given');
}
// Lines in the open keep a little air between the files.
{const B=makeBattle({att:{...zeroU(),inf:9,cav:2},def:{...zeroU(),inf:9},terrain:'plains'});for(const r of B.regs.filter(r=>r.type==='inf')){const f=r.men.filter(m=>!m.role&&m.oy===0).map(m=>m.ox).sort((x,y)=>x-y);for(let i=1;i<f.length;i++)assert(f[i]-f[i-1]>=10.7);assert(r.men.every(m=>m.x>0&&m.x<400),'The wider line fits the field')}}
const B=makeBattle({att:{...zeroU(),inf:1},def:{...zeroU(),inf:1},terrain:'plains'});B.player=0;B.cmdT=9999;B.orders[0].foot='advance';B.orders[1].foot='stand';const r=B.regs.find(r=>!r.side&&r.type==='inf');let first=0;
for(let i=0;i<7500;i++){stepBattle(B,1/30);if(r.fired){first=B.t;break}}
assert(first>5&&first<32,`Infantry must be in action within about half a minute: ${first}`);
console.log(`Battle space: 900-pace depth, 260-pace opening lines, dense/siege placement, crew alignment, quiet deployment and infantry engagement at ${Math.round(first)}s pass.`);
