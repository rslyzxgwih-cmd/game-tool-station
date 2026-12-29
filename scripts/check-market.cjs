const fs=require("node:fs");
const assert=require("node:assert/strict");
const ts=require("typescript");
require.extensions[".ts"]=(m,file)=>m._compile(ts.transpileModule(fs.readFileSync(file,"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}
}).outputText,file);
const {quotesFrom,leaguesFrom,watchKey,lookup,compareOffer}=require("../src/lib/market.ts");
const league={IsCurrent:true,DefaultCurrency:{ApiId:"exalted"}};
assert.deepEqual(leaguesFrom([{...league,Value:"HC One"},{...league,Value:"One"},{...league,Value:"Old",IsCurrent:false},{...league,Value:"Other",DefaultCurrency:null}]),["One","HC One"]);
const point={Time:"2026-01-01T00:00:00Z",Price:100};
const row={UniqueItemId:3,Name:"Test",CurrentPrice:400,PriceLogs:[null,{...point,Time:"2026-01-02T00:00:00Z"},point,point,{...point,Price:0},{...point,Time:"bad"},{...point,Time:"2027-01-01T00:00:00Z"}]};
const [a,b]=quotesFrom([row,{...row,PriceLogs:[]},null],Date.parse("2026-01-03"));
assert.deepEqual(a.points.map(p=>p.time),[Date.parse(point.Time),Date.parse("2026-01-02")]);
assert.deepEqual(b.points,[]);
assert.deepEqual(quotesFrom([{...row,Name:"INCOMPLETE"}],Date.now()),[]);
assert.equal(lookup("Item Class: Bows\r\nRarity: Unique\r\nStar Bow\r\nBow"),"star bow");
assert.notEqual(watchKey("HC One","weapon"),watchKey("One","weapon"));
assert.notEqual(watchKey("One","weapon"),watchKey("One","armour"));
assert.equal(Math.round(compareOffer("80",100)),-20);
for(const input of ["","-3","0","Infinity","?"]) assert.equal(compareOffer(input,1),null);
assert.equal(compareOffer("10",undefined),null);
console.log("Market checks passed");

const {ratesFrom,convert,orbNames,positive,readBudget,targetState,stale}=require("../src/lib/marketBudget.ts");
const now=Date.parse("2026-01-02T00:00:00Z"),yesterday=now-86400000;
const sample=orbNames.map((Text,i)=>({CurrencyItemId:i+1,Text,CategoryApiId:"currency",
  PriceLogs:[null,{Time:new Date(yesterday).toISOString(),Price:[1,300,20][i]}]}));
sample[1].PriceLogs.push({Time:new Date(now).toISOString(),Price:450});
const rates=ratesFrom(sample,now);
assert.equal(rates.time,yesterday);
assert.equal(convert("2",orbNames[1],orbNames[2],rates),30);
assert.equal(convert("1.5",orbNames[2],orbNames[0],rates),30);
assert.equal(convert("300",orbNames[0],orbNames[1],rates),1);
assert.equal(ratesFrom(sample.slice(1),now),null);
assert.equal(ratesFrom(sample.map((r,i)=>i===1?{...r,PriceLogs:r.PriceLogs.slice(2)}:r),now),null);
for(const invalid of ["","0","-1","NaN","1e5","2.12345","1000000000",null]) assert.equal(positive(invalid),false);
const budget={league:"A",amount:"1.2",time:yesterday};
assert.deepEqual(readBudget(budget,now),budget);
assert.equal(readBudget({...budget,time:now+1},now),null);
assert.equal(readBudget({...budget,amount:"1e5"},now),null);
assert.equal(stale(now-48*3600000,now),false);
assert.equal(targetState("3",{price:3,time:yesterday},now),"met");
assert.equal(targetState("3",{price:3.01,time:yesterday},now),"above");
assert.equal(targetState("3",{price:1,time:now-48*3600000-1},now),"review");
assert.equal(targetState("3",undefined,now),"review");
console.log("Currency, budget and target checks passed");
