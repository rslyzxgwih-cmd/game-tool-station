const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");
const ctx = {exports:{}};
require("node:vm").runInNewContext(ts.transpileModule(fs.readFileSync("src/lib/lag.ts","utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,ctx);
const values = ["","yes","no","unknown"];
const counts = {};
for (const p of values) for (const f of values) for (const r of values) {
  const result = ctx.exports.checkLag(p,f,r);
  assert.equal(result === "route", p==="yes" && f==="no" && r==="yes");
  assert.equal(result === null,!p || !f || (p==="yes" && f==="no" && !r));
  counts[result]=(counts[result]||0)+1;
}
assert.deepEqual(counts,{null:29,observe:20,mixed:4,stable:4,graphics:4,route:1,retest:1,improved:1});
const data = ["gemIndex","gemWaveTwo","gemWaveThree","supportOptions"]
  .flatMap(file=>Object.values(require("../src/lib/"+file+".json")));
assert.equal(data.length,232);
for(const entry of data){
  assert(Number.isInteger(entry.level) && entry.level>=1 && entry.level<=100);
  assert(entry.weapon && entry.attributes && entry.source);
}
assert.equal(data.filter(e=>e.supports.length).length,229);
assert(!fs.readFileSync(".next/server/app/tools/exitlag.html","utf8").includes("www.exitlag.com/refer/"));
console.log("64 lag combinations, 232 requirements and 229 support lists verified");
