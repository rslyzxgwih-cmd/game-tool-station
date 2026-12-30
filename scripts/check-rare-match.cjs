const assert=require("node:assert/strict"),ts=require("typescript");
require.extensions[".ts"]=(m,file)=>m._compile(ts.transpileModule(require("node:fs").readFileSync(file,"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}
}).outputText,file);
const {analyze,review,keepVerdict}=require("../src/lib/rareAdvisor.ts");
const {affixes}=require("../src/lib/rareAffixes.ts");
const {filters,matchGroups,groupDigest}=require("../src/lib/rareSales.ts");
const {createClient}=require("@libsql/client");
const {initPool,pool}=require("../src/lib/rarePool.ts");
const base="Item Class: Amulets\nRarity: Rare\nSun Loop\nGold Amulet\n--------\nItem Level: 80\n--------\n";
const raw=base+"+80 to maximum Life\n+2 to Level of all Fire Spell Skills\n+30 to Spirit (implicit)\n14% increased Cast Speed";
const item=analyze(raw);
assert.equal(item.special.length,3);
assert.equal(item.itemLevel,"80");
assert(filters(item).includes("Fire Spell Skills level ≥ 2"));
assert.equal(affixes(["+1(1–2) to Level of all Spell Skills","+2 to Level of all Spell Skills"])[0].value,3);
assert.equal(affixes(["+20 to Spirit if you have a minion","15% increased Attack Speed per 10 Dexterity","Critical Hit Chance: 15%","Allies have 23% increased Critical Hit Chance","+1 to Level of all Skills while moving"]).length,0);
assert.equal(affixes(["+2.5% to Critical Hit Chance","11% increased Critical Hit Chance","20% increased Critical Hit Chance for Spells","+15% to Critical Damage Bonus","45% increased Critical Damage Bonus","+25 to maximum Energy Shield","50% increased Energy Shield"]).length,7);
const loss=review({current:raw,candidate:raw.replace("80 to","100 to").replace("Fire","Cold"),cost:"1"},"Life","5");
assert.equal(loss.comparison.status,"Review losses");
assert.match(keepVerdict(loss,"Life","").reason,/Fire Spell/);
const w=analyze("Item Class: Bows\nRarity: Rare\nSun Bow\nShortbow\n--------\nPhysical Damage: 100-200\nAttacks per Second: 2.00\n20% increased Attack Speed");
assert.equal(w.values.DPS,300);
(async()=>{
 const sale={...item,mods:[...item.counted,...item.other],unit:"Divine",league:"Standard"};
 const g=await matchGroups(sale);
 const other=await matchGroups({...sale,base:"Amber Amulet"});
 const close=await matchGroups({...sale,values:{...sale.values,Life:103}});
 assert.equal(g.similar,close.similar);assert.notEqual(g.bucket,close.bucket);
 assert.notEqual(g.similar,other.similar);assert.equal(g.family,other.family);
 for(const patch of [{league:"Hardcore"},{slot:"Rings"},{unit:"Exalted"},{mods:sale.mods.concat("Corrupted")},{mods:sale.mods.map(m=>m.replace("Fire","Cold"))},{mods:sale.mods.map(m=>m.replace("+2 to Level","+1 to Level"))}]){
   const groups=await matchGroups({...sale,...patch});
   for(const k of Object.keys(g))assert.notEqual(g[k],groups[k]);
 }
 const db=createClient({url:"file::memory:"});
 await initPool(db);await initPool(db);
 const day=new Date().toISOString().slice(0,10);
 const call=async(n,args)=>pool(db,"mock".repeat(10),"test"+n,args);
 const lookup=async(groups=g)=>(await call(0,{action:"lookup",...groups})).data;
 const share=async(n,groups,amount=10,receipt=crypto.randomUUID())=>{
   const r=await call(n,{action:"share",...groups,consent:true,day,amount,receipt});
   assert.equal(r.status,200);return receipt;
 };
 const legacy=await groupDigest(sale);
 for(let i=0;i<5;i++)await share(i,{bucket:legacy});
 assert.equal((await lookup({...g,legacy})).tier,"legacy");
 assert.equal((await lookup()).stats,null);
 for(let i=0;i<4;i++)await share(i,g);
 await share(0,close);
 assert.equal((await lookup()).stats,null);
 await share(8,other,500);
 assert.equal((await lookup()).stats,null);
 const id=await share(5,other);
 assert.equal((await lookup()).tier,"family");
 assert.equal((await lookup()).stats.count,5);
 await call(5,{action:"withdraw",receipt:id});
 assert.equal((await lookup()).stats,null);
 const id2=await share(6,close);
 assert.equal((await lookup()).tier,"similar");
 assert.equal((await lookup({bucket:g.bucket})).stats,null);
 const id3=await share(7,g);
 assert.equal((await lookup()).tier,"exact");
 assert.equal((await lookup()).stats.count,5);
 for(const receipt of [id2,id3])await call(0,{action:"withdraw",receipt});
 assert.equal((await lookup()).stats,null);
 assert.equal((await db.execute("SELECT COUNT(*) AS n FROM rare_groups_v2")).rows[0].n,6);
 assert.equal((await call(1,{action:"lookup",...g,family:"invalid"})).status,400);
 db.close();console.log("PASS: special rolls, loss guard, 3 match tiers, source dedup, legacy, outliers, withdrawal");
})().catch(e=>{console.error(e);process.exitCode=1});
