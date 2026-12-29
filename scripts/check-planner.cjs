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

// 用只读存储和模拟的浏览器事件验证攻略入口，不接触真实存档。
const {libraryKey,legacyKey,hiddenKey}=keys.exports;
const memory=new Map(),listeners=new Map();
let effect,progress,blocked=false;
const preview={exports:{},require:id=>{
  if(id==="@/lib/planner")return ctx.exports;
  if(id==="@/lib/characterKeys")return keys.exports;
  if(id==="react")return {useState:()=>[progress,p=>{progress=p}],useEffect:fn=>{effect=fn}};
  if(id==="react/jsx-runtime")return {jsx:(_,props)=>props.children,jsxs:(_,props)=>props.children};
  assert.equal(id,"next/link");return {};
},window:{
  addEventListener:(name,fn)=>listeners.set(name,fn),
  removeEventListener:(name,fn)=>{assert.equal(listeners.get(name),fn);listeners.delete(name)}
},localStorage:{getItem:key=>{if(blocked)throw Error("blocked");return memory.get(key)??null}}};
vm.runInNewContext(ts.transpileModule(read("src/components/SkillChecklistLink.tsx"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
}).outputText,preview);
const render=()=>JSON.stringify(preview.exports.SkillChecklistLink(rapid));
assert.match(render(),/Open/);
const cleanup=effect();
assert.equal(progress,null);
memory.set(legacyKey,JSON.stringify(a));
listeners.get("pageshow")();
assert.equal(progress.count,1);
assert.equal(progress.next,rapid.supports[1]);
assert.match(render(),/Resume/);
const characters=[{plans:a},{plans:[{slug:rapid.slug,found:[...rapid.supports,"removed"]}]}];
const select=active=>memory.set(libraryKey,JSON.stringify({version:2,active,characters}));
select(1);listeners.get("storage")();
assert.equal(progress.count,rapid.supports.length);
assert.match(render(),/Review/);
select(0);listeners.get("focus")();assert.equal(progress.count,1);
memory.set(hiddenKey,"1");listeners.get("storage")();assert.equal(progress,null);
memory.delete(hiddenKey);listeners.get("storage")();assert.equal(progress.count,1);
blocked=true;listeners.get("focus")();assert.equal(progress,null);blocked=false;
select(7);listeners.get("storage")();assert.equal(progress,null);
memory.set(libraryKey,"broken");listeners.get("pageshow")();assert.equal(progress,null);
cleanup();assert.equal(listeners.size,0);
for(const slug of slugs){
  const page=read(root+"skills/"+slug+".html").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
  assert.equal(page.split('data-guide-tool="planner"').length-1,1,slug);
  assert(page.includes(data[slug]?.supports.length?"Progress stays in this browser.":"No verified supports yet"),slug);
}
console.log("攻略进度与角色隔离检查通过");
