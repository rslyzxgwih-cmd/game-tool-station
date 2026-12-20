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
