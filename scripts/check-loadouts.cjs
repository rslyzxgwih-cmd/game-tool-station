const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
const read = file => fs.readFileSync(file, "utf8");
require.extensions[".ts"] = (m,file) => m._compile(ts.transpileModule(read(file), {
  compilerOptions: { module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020, esModuleInterop:true }
}).outputText,file);
const {putLoadout,readLoadouts}=require("../src/lib/loadouts.ts");
const {initialLibrary,appendCharacter,updateCharacter,importCharacter,exportCharacter,loadLibrary}=require("../src/lib/characters.ts");
const base={Str:17,Dex:17,Int:0},alt={...base,Dex:16};
const first=putLoadout([],"  Boss ",base);
const pair=putLoadout(first,"Maps",alt);
assert.equal(first.length,1);
assert.equal(pair[0].name,"Boss");
assert.throws(()=>putLoadout(pair," BOSS ",alt));
assert.throws(()=>putLoadout(pair,"Maps",alt,"Boss"));
assert.throws(()=>putLoadout(pair," A ",alt,"Missing"));
assert.throws(()=>putLoadout(pair,"   ",alt));
assert.throws(()=>putLoadout(pair,"X".repeat(41),alt));
const renamed=putLoadout(pair,"Upgrade",base,"Maps");
assert.equal(renamed[1].name,"Upgrade");
assert.equal(renamed[1].totals.Dex,17);
assert.equal(pair[1].totals.Dex,16);
const original=initialLibrary();
const library=appendCharacter(updateCharacter(original,{baseline:base,loadouts:pair}),original.characters[0]);
assert.equal(library.characters[1].loadouts,undefined);
const roundTrip=c=>importCharacter(exportCharacter(c),[],[]);
assert.deepEqual(roundTrip(library.characters[0]),library.characters[0]);
assert.deepEqual(roundTrip(original.characters[0]),original.characters[0]);
assert.deepEqual(loadLibrary(JSON.stringify({version:2,...library}),null,[],[]),library);
for(const value of [null,{},[null],[...pair,...pair],[{name:"test",totals:{...base,Dex:-1}}]])
  assert.throws(()=>roundTrip({...original.characters[0],loadouts:value}));
assert.deepEqual(readLoadouts([{name:"Boss",totals:{...base,extra:1},extra:2}]),first);
console.log("Loadout creation, naming, replacement, isolation, legacy restore and backup validation passed");
