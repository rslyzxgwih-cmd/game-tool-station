const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
const read = file => fs.readFileSync(file, "utf8");
require.extensions[".ts"] = (m,file) => m._compile(ts.transpileModule(read(file), {
  compilerOptions: { module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020, esModuleInterop:true }
}).outputText,file);
const { skills,builds } = require("../src/lib/content.ts");
const options = require("../src/lib/supportOptions.json");


const entries = skills.map(s=>({slug:s.slug,name:s.name,supports:[],...(s.gem??options[s.slug])}));
const index = new Map(entries.map(e=>[e.slug,e]));
const {compareGear,parseTotals}=require("../src/lib/gear.ts");
const {initialLibrary,appendCharacter,updateCharacter,importCharacter,exportCharacter,loadLibrary}=require("../src/lib/characters.ts");
const low={Str:0,Dex:0,Int:0}, high={Str:99999,Dex:99999,Int:99999};
const exact={Str:17,Dex:17,Int:0};
for(const value of [""," ","-1","1.2","1e3","100000","a"]) assert.equal(parseTotals(["17",value,"0"]),null);
assert.deepEqual(parseTotals(["17","17","0"]),exact);
const rapid=index.get("rapid-shot");
const row=(a,b,l=14)=>compareGear([rapid],l,a,b).rows[0];
assert.equal(row(exact,low).state,"lost");
assert.deepEqual(row(exact,{...exact,Dex:16}).gaps,["1 Dex"]);
assert.equal(row(low,exact).state,"gained");
assert.equal(row(exact,exact).state,"met");
assert.equal(row(low,low).state,"short");
assert.equal(row(exact,low,13).state,"future");
assert.equal(compareGear(entries,100,high,low).lost,232);
assert.equal(compareGear(entries,100,low,high).gained,232);
assert.equal(compareGear(entries,100,low,high).rows.filter(r=>r.state==="unknown").length,4);
assert.deepEqual(compareGear([rapid,rapid],14,low,high).target,exact);
for(const b of builds){
  const selected=entries.filter(e=>b.coreSkills.includes(e.name));
  const {target}=compareGear(selected,100,low,high);
  assert(compareGear(selected,100,target,target).rows.every(r=>["unknown","met"].includes(r.state)));
}
const old=initialLibrary();
const one=updateCharacter(old,{baseline:exact});
const two=appendCharacter(one,old.characters[0]);
assert.equal(two.characters[1].baseline,undefined);
assert.deepEqual(loadLibrary(JSON.stringify({version:2,...two}),null,entries,[]),two);
const readBack=baseline=>importCharacter(exportCharacter({...old.characters[0],baseline}),entries,[]);
assert.deepEqual(readBack({...exact,ignored:"extra"}).baseline,exact);
assert.throws(()=>readBack({Str:-1,Dex:2,Int:0}));
assert.throws(()=>readBack({Str:1,Dex:2}));
assert.equal(readBack(undefined).baseline,undefined);
console.log("232 skill checks, 4 unknown, 95 builds, stat boundaries, character isolation and backup passed");
