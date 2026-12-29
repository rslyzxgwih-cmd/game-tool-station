const fs=require("node:fs"),vm=require("node:vm"),ts=require("typescript"),assert=require("node:assert/strict");
const box={exports:{}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/lib/weaponFocus.ts","utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,box);
const compare=box.exports.compareFocus;
const a={physical:100,elemental:80,chaos:0,total:180},b={physical:140,elemental:10,chaos:10,total:160};
for(const bad of [null,{error:"Invalid"},{...a,total:0}])assert.equal(compare({a,b:bad},"physical"),null);
const winner=compare({a,b},"physical");
assert.equal(winner.delta,40);
assert.equal(winner.reversal,true);
assert.equal(winner.B.width,100);
assert.equal(winner.B.share,87.5);
assert.equal(compare({a,b},"elemental").reversal,false);
assert.equal(compare({a,b:a},"chaos").A.width,0);
assert.equal(compare({a,b:a},"physical").delta,0);
assert.equal(compare({a:b,b:a},"physical").delta,-40);
const html=fs.readFileSync(".next/server/app/tools/weapon-dps.html","utf8");
assert(html.includes('id="damage-focus"') && html.includes("Show a worked example"));
console.log("武器伤害构成、排序反转、零分量与无效输入通过");
