const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
const read = file => fs.readFileSync(file, "utf8");
require.extensions[".ts"] = (m,file) => m._compile(ts.transpileModule(read(file), {
  compilerOptions: { module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020, esModuleInterop:true }
}).outputText,file);
const {parseItemText}=require("../src/lib/itemText.ts");
const {itemSwap}=require("../src/lib/affixes.ts");
const {initialRows,compareResistance,types}=require("../src/lib/resistances.ts");
const {replaceSide}=require("../src/lib/resistanceText.ts");
const old=parseItemText("+2 to Dexterity\n+15% to all Elemental Resistances\n+10% to Fire and Cold Resistances (implicit)\n-5% to Chaos Resistance\n+1% to maximum Fire Resistance");
assert.equal(old.error,"");
assert.equal(old.bonuses.Dex,"2");
assert.equal(old.skipped.length,1);
assert.deepEqual(old.res,{Fire:"10",Cold:"10",Lightning:"",Chaos:"-5",Elemental:"15"});
const next=parseItemText("＋５％ 所有元素抗性\n火焰抗性 +10%\n+8% 冰霜和闪电抗性\n+3% 閃電抗性\n+1 敏捷");
assert.deepEqual(next.res,{Fire:"10",Cold:"8",Lightning:"11",Chaos:"",Elemental:"5"});
assert.equal(next.bonuses.Dex,"1");
assert.equal(itemSwap({Str:17,Dex:17,Int:10},old.bonuses,next.bonuses).after.Dex,16);
const rows=initialRows().map(r=>({...r,newCap:"80",total:"75",next:"9"}));
const first=replaceSide(rows,"Old",old.res);
const both=replaceSide(first,"New",next.res);
assert.equal(first[0].next,"9");
assert.equal(both[0].old,"10");
assert(both.every(r=>r.newCap==="80" && r.total==="75" && r.cap==="75"));
assert.deepEqual(types.map((t,i)=>compareResistance(t,both[i],old.res.Elemental,next.res.Elemental).after),[65,63,76,80]);
for(const line of ["+1% to maximum Cold Resistance","10% increased Fire Resistance","+20% to Cold Resistance while moving","+5% to Fire Resistance per level","+5% to all Resistances","+3% 火焰抗性上限","-2% to Chaos Resistance if hit recently","+9999% to Fire Resistance\n+1% to Fire Resistance"])
  assert(parseItemText(line).error,line);
assert.equal(parseItemText("+10(8-12)% to Lightning Resistance (rune)").res.Lightning,"10");
console.log("Mixed paste, elemental and chaos separation, cap preservation, dual lines and exclusions passed");
