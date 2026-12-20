const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
const read = file => fs.readFileSync(file, "utf8");
require.extensions[".ts"] = (m,file) => m._compile(ts.transpileModule(read(file), {
  compilerOptions: { module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020, esModuleInterop:true }
}).outputText,file);
const {parseItemText}=require("../src/lib/itemText.ts");
const {itemSwap}=require("../src/lib/affixes.ts");
const sample=["Item Class: Rings","Rarity: Rare","Test Ring","--------","Requirements:",
 "Level: 14","Dex: 30","+5 to all Attributes (implicit)","+2 to Dexterity","10% increased Strength",
 "+12 to Intelligence while on Full Life"].join("\r\n");
const old=parseItemText(sample);
assert.equal(old.error,"");
assert.deepEqual(old.bonuses,{Str:"",Dex:"2",Int:"",All:"5"});
assert.equal(old.matched.length,2);
assert.equal(old.skipped.length,8);
const next=parseItemText("稀有度：稀有\n＋３ 全属性\n力量 +2\n+3 敏捷");
assert.equal(next.error,"");
assert.deepEqual(itemSwap({Str:17,Dex:17,Int:10},old.bonuses,next.bonuses).after,{Str:17,Dex:16,Int:8});
assert.deepEqual(parseItemText("+4 to Strength and Dexterity\n+2(1-3) to Dexterity (rune)\n+6 智慧與敏捷\n+2 所有屬性").bonuses,
 {Str:"4",Dex:"12",Int:"6",All:"2"});
for(const raw of ["","Item Level: 78","+5% to Strength","25% increased Dexterity","-5 to Strength",
 "+1 to Dexterity per 10 Strength","Requires 45 Intelligence","Strength: 100","+3 to all Attributes if equipped",
 "+5 to maximum Life","+5 to Strength and Strength","+3 to Dexterity (disabled)","<script>+1 to Strength</script>",
 sample+"\n"+sample,"+99999 to Intelligence\n+1 to Intelligence","x".repeat(16001)])
  assert(parseItemText(raw).error,raw.slice(0,60));
assert.deepEqual(parseItemText("+1 to Strength\n+2 to Strength").bonuses.Str,"3");
console.log("Item text: English, Chinese, mixed lines, two-item swap, unsafe totals and conditional exclusions passed");
