const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
const read = file => fs.readFileSync(file, "utf8");
require.extensions[".ts"] = (m,file) => m._compile(ts.transpileModule(read(file), {
  compilerOptions: { module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020, esModuleInterop:true }
}).outputText,file);
const {points,readProfile,baseline,initialRows,compareResistance,types}=require("../src/lib/resistances.ts");
const {initialLibrary,appendCharacter,updateCharacter,importCharacter,exportCharacter,loadLibrary}=require("../src/lib/characters.ts");
const rows=initialRows();
assert.equal(baseline(rows),undefined);
const filled=rows.map((r,i)=>({...r,total:["92","75","62","−15%"][i]}));
const profile=baseline(filled);
assert.equal(profile[3].total,-15);
assert.deepEqual(baseline(initialRows(profile)),profile);
for(const type of types) {
  const result=compareResistance(type,filled[0],"15","5");
  assert.equal(result.after,type==="Chaos"?92:82);
  assert.equal(result.change,0);
  assert.equal(result.margin,type==="Chaos"?17:7);
}
assert.equal(compareResistance("Chaos",filled[3],"bad","12").effective,-15);
assert(compareResistance("Fire",filled[0],"bad","12").error);
const r=compareResistance("Cold",{...filled[1],old:"20",next:"10",newCap:"80"},"","5");
assert.deepEqual(r,{after:70,current:75,effective:70,change:-5,margin:-10,previous:0});
assert.equal(compareResistance("Fire",{...filled[0],newCap:"90"},"","").change,15);
assert.equal(compareResistance("Fire",{...filled[0],newCap:"70"},"","").change,-5);
for(const newCap of ["91","-1","a","4.5"]) assert(compareResistance("Fire",{...filled[0],newCap},"","").error);
for(const v of ["1e3","1.2","-","%","++4","10000"]) assert.equal(points(v),undefined);
assert.equal(points("＋１２％"),12);
const original=initialLibrary(),one=updateCharacter(original,{resistances:profile});
const two=appendCharacter(one,original.characters[0]);
assert.equal(two.characters[1].resistances,undefined);
for(const lib of [original,two]){
  assert.deepEqual(loadLibrary(JSON.stringify({version:2,...lib}),null,[],[]),lib);
  assert.deepEqual(importCharacter(exportCharacter(lib.characters[0]),[],[]),lib.characters[0]);
}
for(const v of [null,[],[...profile,null],profile.map(r=>({...r,cap:91})),profile.map(r=>({...r,total:"10"}))])assert.throws(()=>readProfile(v));
console.log("Resistance caps, negative totals, elemental scope, character isolation and backup passed");
