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

const {compareLoadouts}=require("../src/lib/loadouts.ts");
const skills=[{name:"Rapid Shot",level:14,attributes:"17 Str, 17 Dex"},{name:"Unknown"}];
const left={...pair[0],resistances:[100,75,80,-20].map(total=>({total,cap:75}))};
const right={...pair[1],resistances:[81,75,70,-5].map((total,i)=>({total,cap:i?75:82}))};
const originalPair=JSON.stringify([left,right]);
const forward=compareLoadouts(left,right,skills,14);
assert.equal(forward.gear.lost,1);
assert.deepEqual(forward.gear.rows[0].gaps,["1 Dex"]);
assert.deepEqual(forward.resists.map(r=>r.delta),[6,0,-5,15]);
assert.deepEqual(forward.resists.map(r=>r.margin),[-1,0,-5,-80]);
assert.equal(compareLoadouts(right,left,skills,14).gear.gained,1);
assert.equal(compareLoadouts(left,right,skills,13).gear.lost,0);
assert.equal(compareLoadouts(left,pair[1],[],14).resists,null);
assert.equal(JSON.stringify([left,right]),originalPair);
console.log("Read-only comparison, reverse direction, changing caps and missing data passed");

const {loadoutChecklist}=require("../src/lib/loadouts.ts");
const checklist=(a,b,entries=skills,lvl=14)=>loadoutChecklist(b,compareLoadouts(a,b,entries,lvl).gear,lvl);
const shared=checklist(pair[0],right,[...skills,{name:"Higher Dex",level:14,attributes:"20 Dex"},
  {name:"Future",level:15,attributes:"200 Dex"}]);
assert.equal(shared.lines[0],"Starting attributes: +4 Dex");
assert.equal(shared.lines[1],"Resistance caps: Fire +1 pt, Lightning +5 pts, Chaos +80 pts");
assert.match(shared.text,/2 of 4 skills checked at level 14/);
assert.match(shared.text,/Future \(level 15\)/);
assert.match(shared.text,/Unknown \(unverified\)/);
assert(!shared.text.includes(left.name));
assert.match(checklist(right,left).text,/Requirements met/);
assert.match(checklist(left,pair[1],[]).text,/No eligible skills/);
assert.match(checklist(left,pair[1]).text,/No data saved/);
assert.match(checklist(left,{...right,resistances:left.resistances.map(r=>({...r,total:r.cap}))}).text,/All four reached/);
console.log("Destination checklist, shared skill gaps, independent caps and exclusions passed");
