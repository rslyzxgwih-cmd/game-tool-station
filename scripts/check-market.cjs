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
