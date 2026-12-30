const assert=require("node:assert/strict"),ts=require("typescript");
require.extensions[".ts"]=(m,file)=>m._compile(ts.transpileModule(require("node:fs").readFileSync(file,"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}
}).outputText,file);
const {dailyBrief}=require("../src/lib/dailyBrief.ts");
const {portfolio}=require("../src/lib/portfolio.ts");
const now=Date.UTC(2027,0,1),day=86400000;
const group={category:"weapon",buys:[{id:2,target:10}],gear:[{id:1,name:"Sword",sell:"8",qty:3,paid:""}]};
function brief(offset=day,price=8){
  const rows=[{id:1,name:"Sword",points:[{time:now-offset,price:5},{time:now,price}]},
    {id:2,name:"Bow",points:[{time:now-offset,price:12},{time:now,price:10}]}];
  return dailyBrief([],[],"A",now,portfolio([group],{weapon:rows},now));
}
assert.equal(brief().crossed.length,2);
assert.equal(brief().mover.daily,9);
assert.equal(brief(day,4).mover.daily,-3);
assert.equal(brief(day*2).mover,undefined);
assert.equal(brief(day*2).crossed.length,0);
const item={league:"A",stage:"Listed",since:"2026-12-31"};
const gear=[{...item,id:"a"},{...item,id:"b",checked:"2027-01-01"},{...item,id:"c",league:"B"},
  {...item,id:"d",since:"2027-01-01"},{...item,id:"e"},{...item,id:"f",stage:"Keep"}];
const sale={day:"2027-01-01",league:"A",unit:"Chaos",amount:5,cost:8,gearId:"e"};
const sales=[sale,{...sale,league:"B"},{...sale,day:"2026-12-31",cost:undefined},{...sale,day:"2026-12-30"}];
const b=dailyBrief(gear,sales,"A",now);
assert.deepEqual(b.due.map(i=>i.id),["a"]);
assert.equal(b.previous[0].profit,null);
assert.equal(b.current[0].profit,-3);
assert.equal(b.previous[0].count,1);
assert.equal(b.yesterday,"2026-12-31");
assert.deepEqual(dailyBrief(gear,sales,"A",now+day).due.map(i=>i.id),["a","b","d"]);
console.log("Daily brief PASS");
