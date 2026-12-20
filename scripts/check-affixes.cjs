const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
const read = file => fs.readFileSync(file, "utf8");
require.extensions[".ts"] = (m,file) => m._compile(ts.transpileModule(read(file), {
  compilerOptions: { module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020, esModuleInterop:true }
}).outputText,file);
const {itemSwap,emptyBonuses,validBonus}=require("../src/lib/affixes.ts");
const {compareGear}=require("../src/lib/gear.ts");
const current=Object.freeze({Str:17,Dex:17,Int:10});
const swap=(oldItem,newItem)=>itemSwap(current,{...emptyBonuses,...oldItem},{...emptyBonuses,...newItem});
const result=swap({All:"+5",Dex:"2"},{All:"3",Str:"2",Dex:"3"});
assert.deepEqual(result.after,{Str:17,Dex:16,Int:8});
const rapid=require("../src/lib/supportOptions.json")["rapid-shot"];
const check=compareGear([rapid],14,current,result.after);
assert.equal(check.lost,1);
assert.deepEqual(check.rows[0].gaps,["1 Dex"]);
assert.deepEqual(swap({},{All:"0"}).after,current);
assert.deepEqual(swap({Int:"10"},{}).after,{Str:17,Dex:17,Int:0});
assert.equal(swap({All:"11"},{All:"12"}).after,null);
assert.equal(swap({},{Dex:"99999"}).after,null);
assert.equal(swap({},{}).after,null);
assert.equal(itemSwap(null,emptyBonuses,emptyBonuses).after,null);
for(const v of ["12%","1e2","-1","2.5","NaN","100000","++1","+","2 0"]) {
  assert(!validBonus(v));
  assert.equal(swap({Dex:v},{}).after,null);
  assert.equal(swap({},{All:v}).after,null);
}
for(let a=0;a<=10;a++) for(let b=0;b<=10;b++){
  const oldItem={All:String(a),Str:"1"},newItem={All:String(b),Dex:"2"};
  const after=swap(oldItem,newItem).after;
  assert.deepEqual(itemSwap(after,{...emptyBonuses,...newItem},{...emptyBonuses,...oldItem}).after,current);
}
console.log("121 reversible swaps, all attributes, missing points, invalid input and bounds passed");
