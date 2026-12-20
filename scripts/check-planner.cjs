// 验证实际数据和浏览器清单逻辑，不访问外部网站。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const vm = require("node:vm");
const read = file => fs.readFileSync(file, "utf8");
const keys={exports:{}};
vm.runInNewContext(ts.transpileModule(read("src/lib/characterKeys.ts"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,keys);
const ctx = { exports: {},require:id=>{assert.equal(id,"./characterKeys");return keys.exports;} };
vm.runInNewContext(ts.transpileModule(read("src/lib/planner.ts"), {
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText, ctx);
const {search,restore,toggleFound} = ctx.exports;
const root = ".next/server/app/";
const html = read(root + "tools/support-gems.html");
assert(html.includes("Support Gem Finder"));
const slugs = [...read(root+"sitemap.xml.body").matchAll(/<loc>https:\/\/poe2startertools\.com\/skills\/([^/<]+)<\/loc>/g)].map(m=>m[1]);
const data = {};
for (const file of ["gemIndex","gemWaveTwo","gemWaveThree","supportOptions"]) {
  for (const [slug,item] of Object.entries(JSON.parse(read("src/lib/"+file+".json")))) {
    assert(!data[slug] && slugs.includes(slug),slug);
    assert(item.source.startsWith("https://poe2db.tw/us/"));
    assert.equal(item.supports.length,new Set(item.supports).size,slug);
    data[slug]={...item,slug,name:item.name ?? slug.replaceAll("-"," ")};
  }
}
for(const slug of slugs) assert(read(root+"skills/"+slug+".html").includes('href="/tools/support-gems#'+slug+'"'),slug);
const entries = Object.values(data);
for (const name of new Set(entries.flatMap(e=>e.supports))) {
  assert.deepEqual(search(entries,name,"",true).map(e=>e.slug),entries.filter(e=>e.supports.includes(name)).map(e=>e.slug),name);
}
const rapid = data["rapid-shot"];
assert.equal(search(entries,"SHOT rapid","Crossbow",false)[0],rapid);
assert.equal(search(entries,"Rapid Shot","Bow",false).length,0);
const a = toggleFound([],rapid,rapid.supports[0]);
const b = toggleFound(a,data.bonestorm,data.bonestorm.supports[0]);
const restored = restore(JSON.stringify([...b,...b,{slug:"invalid",found:[]}]),entries);
assert.equal(JSON.stringify(restored),JSON.stringify(b));
assert.equal(toggleFound(restored,rapid,rapid.supports[0])[0].found.length,0);
assert.equal(toggleFound(restored,rapid,"invalid"),restored);
assert.throws(()=>restore("bad",entries));
console.log({skills:slugs.length,shortlists:entries.filter(e=>e.supports.length).length,supports:new Set(entries.flatMap(e=>e.supports)).size});
