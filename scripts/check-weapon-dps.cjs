const fs=require("node:fs"),assert=require("node:assert/strict"),ts=require("typescript");
const ctx={exports:{}};
require("node:vm").runInNewContext(ts.transpileModule(fs.readFileSync("src/lib/weaponDps.ts","utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,ctx);
const {blankWeapon,weaponDps,parseWeapon}=ctx.exports;
const text="Rarity: Rare\nPhysical Damage: 80-120 (augmented)\nElemental Damage: 8-16, 1-35 (augmented)\nAttacks per Second: 1.50 (augmented)\nAdds 8 to 16 Fire Damage\n50% increased Physical Damage";
const a=weaponDps(parseWeapon(text));
assert.equal(a.physical,150);
assert.equal(a.elemental,45);
assert.equal(a.total,195);
assert.equal(a.avg,130);
const b=weaponDps(parseWeapon("物理伤害：115–165\n混沌伤害：5至11\n每秒攻击次数：1.40"));
assert.equal(b.chaos,11.2);
assert.equal(b.total,207.2);
assert.equal(weaponDps(parseWeapon("Attacks per Second: 1,25\nFire Damage: 1-3\nLightning Damage: 1-5\nCold Damage: 0-2")).total,7.5);
assert.equal(weaponDps(blankWeapon),null);
for(const physical of ["1-","9-2","-1-4","1-2, 1-2","3%","0-0"])
  assert(weaponDps({...blankWeapon,aps:"1",physical}).error);
for(const aps of ["0","1e3","2.","-1","NaN","1.2345"])
  assert(weaponDps({...blankWeapon,aps,chaos:"4-8"}).error);
for(const raw of [text+"\n"+text,text+"\nFire Damage: 4-8",text+"\nAttacks per Second: 1.5","Adds 1 to 2 Cold Damage","x".repeat(16001)])
  assert.throws(()=>parseWeapon(raw));
const dir=".next/server/app/";
for(const page of ["index","tools/support-gems","skills/rapid-shot","skills/rain-of-arrows","builds/poe2-mercenary-rapid-shot-build","builds/poe2-ranger-rain-of-arrows-build"])
  assert(fs.readFileSync(dir+page+".html","utf8").includes('href="/tools/weapon-dps"'),page);
console.log("Weapon DPS calculations, multilingual import, duplicate handling, range validation and six entry links passed");

const shelfCtx={exports:{},require:()=>ctx.exports};
require("node:vm").runInNewContext(ts.transpileModule(fs.readFileSync("src/lib/weaponShelf.ts","utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,shelfCtx);
const {readShelf,updateShelf,upgradeCost}=shelfCtx.exports;
assert(Math.abs(upgradeCost(195,207.2,"24.4").value-2)<1e-9);
assert.equal(upgradeCost(195,207.2,"0").value,0);
assert.equal(upgradeCost(195,195,"1").gain,false);
assert.equal(upgradeCost(200,195,"1").gain,false);
assert.equal(upgradeCost(200,210,""),null);
for(const value of ["-1","1.12345","1,000","1e3","1."])assert.throws(()=>upgradeCost(195,200,value));
const weapon={...parseWeapon(text),raw:"discard"};
let data=null;
const storage={getItem:()=>data,setItem:(key,value)=>{data=value},removeItem:()=>{data=null}};
const fav={name:"Bow",weapon};
const compare={time:100,a:weapon,b:weapon,price:{amount:"10",unit:"Divine Orb"}};
updateShelf(storage,()=>({favorites:[fav],history:[compare]}));
assert(!data.includes("discard"));
const valid=data;
for(const mutate of [s=>s.favorites.push({...fav,name:" ＢＯＷ "}),s=>s.history.push(compare),s=>s.history[0].price.unit="unknown",
  s=>s.history[0].a.aps="-5",s=>s.history[0].price.amount="-10",s=>s.history=Array(11).fill(compare),
  s=>s.favorites=Array.from({length:31},(_,i)=>({...fav,name:String(i)}))]){
  assert.throws(()=>updateShelf(storage,s=>{mutate(s);return s}));
  assert.equal(data,valid);
}
updateShelf(storage,s=>({...s,favorites:[]}));
assert.equal(weaponDps(readShelf(data).history[0].a).total,195);
updateShelf(storage,s=>({...s,history:[]}));
assert.equal(data,null);
data="broken";
assert.throws(()=>updateShelf(storage,s=>s));
assert.equal(data,"broken");
console.log("Saved weapons, history isolation, cost per DPS, limits and malformed storage passed");
