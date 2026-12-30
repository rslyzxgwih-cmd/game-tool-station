const assert=require("node:assert/strict"),ts=require("typescript");
require.extensions[".ts"]=(m,file)=>m._compile(ts.transpileModule(require("node:fs").readFileSync(file,"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}
}).outputText,file);
const {portfolio,savedMarkets,proceeds}=require("../src/lib/portfolio.ts");
const {watchKey}=require("../src/lib/market.ts");
const {gearKey,validGear}=require("../src/lib/marketGear.ts");
const now=Date.UTC(2026,11,30),day=86400000;
const owned={name:"Sun",id:5,qty:2,paid:"12",sell:"10"};
for(const sell of ["0","-5","abc","1.22222"])assert(!validGear({...owned,sell}));
const key=watchKey("Standard","weapon");
const db=new Map([[key,"[5]"],[key+":targets",'{"5":"10","6":"20"}'],
  [gearKey("Standard","weapon"),JSON.stringify([owned,{id:6,name:"Ring",qty:1,paid:""}])],
  [gearKey("Other","armour"),JSON.stringify([owned])]]);
const store={getItem:k=>db.get(k)??null,key:i=>[...db.keys()][i],get length(){return db.size}};
const groups=savedMarkets(store).markets.get("Standard");
assert.equal(groups.length,1);
const point=(price,time=now)=>({price,time});
const report=(price,time=now,name="Sun")=>portfolio(groups,{weapon:[
  {id:5,name,points:[point(8,now-day),point(price,time)]},
  {id:6,name:"Ring",points:[point(1,now-2*day),point(3)]}
]},now);
const a=report(10);
assert.deepEqual(a.alerts.map(x=>x.side),["Buy","Sell"]);
assert.deepEqual([a.units,a.priced,a.value,a.compared,a.difference,a.paired,a.change],[3,3,23,2,-4,2,4]);
assert.equal(report(11).alerts[0].side,"Sell");
assert.equal(report(9).alerts[0].side,"Buy");
assert.equal(report(9).waiting[0].price,9);
assert.equal(report(9,now-3*day).waiting[0].price,undefined);
assert.equal(report(11,now,"Wrong").alerts.length,0);
for(const time of [now+1,now-2*day-1])assert.equal(report(10,time).missing,2);
assert.equal(report(10,now-2*day).missing,0);
assert.equal(portfolio(groups,{weapon:null},now).value,null);
const sale={day:"2026-12-24",unit:"Chaos",league:"Standard",amount:1.003};
const rows=[sale,{...sale,cost:0},{...sale,cost:3},{...sale,unit:"Divine"},{...sale,league:"Other"},{...sale,day:"2026-12-23"}];
assert.deepEqual(proceeds(rows,"Standard",7,now),[
  {unit:"Divine",total:1.003,profit:null,count:1,known:0},
  {unit:"Chaos",total:3.009,profit:-0.994,count:3,known:2}
]);
assert.equal(proceeds(rows,"Standard",0,now)[1].count,4);
db.set(key+":targets","bad");
assert(savedMarkets(store).incomplete);
assert.equal(savedMarkets(store).markets.get("Standard")[0].gear.length,2);
console.log("Portfolio checks PASS");
