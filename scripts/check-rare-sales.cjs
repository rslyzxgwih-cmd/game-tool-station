const assert=require("node:assert/strict"),ts=require("typescript");
require.extensions[".ts"]=(m,file)=>m._compile(ts.transpileModule(require("node:fs").readFileSync(file,"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}
}).outputText,file);
const {createClient}=require("@libsql/client");
const {analyze}=require("../src/lib/rareAdvisor.ts");
const {asks,filters,saleHint,readSales,daily,dayNow,duplicate,groupDigest}=require("../src/lib/rareSales.ts");
const {initPool,pool,poolConfig}=require("../src/lib/rarePool.ts");
const prod={VERCEL:"1",VERCEL_ENV:"production",RARE_TURSO_DATABASE_URL:"libsql://poe2-rare-sales-prod-vercel-icfg-6zhoo2vquyddcrz86pa4ajnc.aws-us-east-1.turso.io",RARE_TURSO_AUTH_TOKEN:"test-token"};
assert.equal(poolConfig(prod).url,prod.RARE_TURSO_DATABASE_URL);
assert.equal(poolConfig(prod).secret.length,64);
assert.equal(poolConfig({...prod,VERCEL_ENV:"preview"}).url,undefined);
assert.equal(poolConfig({...prod,RARE_TURSO_DATABASE_URL:"libsql://other"}).url,undefined);
assert.equal(poolConfig({...prod,RARE_TURSO_AUTH_TOKEN:"",RARE_DB_TOKEN:"other"}).url,undefined);
(async()=>{
const item=analyze("Item Class: Rings\nRarity: Rare\nIron Loop\nGold Ring\n--------\n+80 to maximum Life\n+25% to Fire Resistance");
assert.deepEqual(filters(item),["Max life ≥ 72","Fire res ≥ 22.5%"]);
assert.deepEqual(asks("20\n~price 10 ex\n35 Exalted Orb\n15","Exalted"),{low:10,high:35,median:17.5,count:4});
for(const bad of ["1 divine","-2","0","1,500","Infinity","1e5"])assert.throws(()=>asks(bad,"Exalted"));
assert.deepEqual(saleHint("Iron Loop sold for 5 Divine Orbs\nNo Currency 25"),[{name:"Iron Loop",amount:"5",unit:"Divine"}]);
const s={...item,id:crypto.randomUUID(),unit:"Exalted",day:dayNow(),amount:25,league:"Standard",mods:item.counted};
const rows=readSales(JSON.stringify([s]));
assert(duplicate(rows,s));assert(!duplicate(rows,{...s,unit:"Chaos"}));
assert.throws(()=>readSales("[{}]"));
assert.equal(daily([...rows,s,{...s,unit:"Divine"}]).length,2);
const bucket=await groupDigest(s);
for(const patch of [{league:"Other"},{unit:"Divine"},{base:"Ruby Ring"},{slot:"Boots"},{values:{...s.values,Life:30}}])assert.notEqual(await groupDigest({...s,...patch}),bucket);
const db=createClient({url:"file::memory:"});
await initPool(db);
const run=(ip,patch={})=>pool(db,"x".repeat(32),String(ip),{action:"share",consent:true,receipt:crypto.randomUUID(),day:s.day,amount:20,bucket,...patch});
const lookup=async()=> (await run(0,{action:"lookup"})).data.stats;
for(const bad of [{consent:false},{day:"2025-01-01"},{amount:0},{amount:Infinity},{bucket:"fake"}])assert.equal((await run(1,bad)).status,400);
const receipt=crypto.randomUUID();
for(let i=0;i<2;i++)assert.equal((await run(1,{receipt})).status,200);
assert.equal((await run(1)).status,409);
for(let i=2;i<=4;i++)await run(i);
assert.equal(await lookup(),null);
await run(5,{amount:999999});
assert.equal(await lookup(),null);
await run(6);
assert.deepEqual(await lookup(),{count:5,median:20,low:20,high:20});
await pool(db,"rotated".repeat(8),"other",{action:"withdraw",receipt});
assert.equal(await lookup(),null);
for(let i=0;i<12;i++)assert.equal((await run(7,{bucket:i.toString(16).padStart(64,"0")})).status,200);
assert.equal((await run(7)).status,409);
db.close();
console.log("PASS: comparable listings, OCR rows, ledger, group separation, consent, duplicates, outliers, minimum, withdrawal and rate limits");
})().catch(e=>{console.error(e);process.exitCode=1})
