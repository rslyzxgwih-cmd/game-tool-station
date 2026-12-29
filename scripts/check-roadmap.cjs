const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
const read = file => fs.readFileSync(file, "utf8");
require.extensions[".ts"] = (m,file) => m._compile(ts.transpileModule(read(file), {
  compilerOptions: { module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020, esModuleInterop:true }
}).outputText,file);
const { skills,builds } = require("../src/lib/content.ts");
const options = require("../src/lib/supportOptions.json");
const {roadmap,setChecked} = require("../src/lib/roadmap.ts");
const {restore} = require("../src/lib/planner.ts");
const entries = skills.map(s=>({slug:s.slug,name:s.name,supports:[],...(s.gem??options[s.slug])}));
const index = new Map(entries.map(e=>[e.slug,e]));
const all = entries.map(e=>({slug:e.slug,found:[]}));
const start = roadmap(index,all,1);
assert.equal(start.unknown.length,4);
assert.equal(start.missing.length,89);
assert.equal(start.list.split("\n").length,89);
assert.equal(roadmap(index,all,100).now.length,232);
assert.equal(roadmap(index,[],1).list,"");
for(const build of builds){
  const plans = all.filter(p=>build.coreSkills.includes(index.get(p.slug).name));
  for(const level of [1,14,40,75,100]){
    const {now,unknown,future}=roadmap(index,plans,level);
    const filtered=roadmap(index,plans,level,true);
    const eligible=plans.filter(p=>now.some(e=>e.slug===p.slug));
    assert.equal(filtered.list,roadmap(index,eligible,level).list);
    assert.deepEqual(filtered.future,future);
    assert(now.every(s=>s.level<=level));
    assert(unknown.every(s=>!s.level));
    let previous=level;
    for(const {target,skills} of future){
      assert(target>previous && skills.every(s=>s.level===target));
      previous=target;
    }
    assert.equal(now.length+unknown.length+future.flatMap(s=>s.skills).length,plans.length);
  }
}
const rapid=index.get("rapid-shot"), armour=index.get("armour-piercing-rounds");
const pair=[rapid,armour].map(e=>({slug:e.slug,found:[]}));
const gem="Multishot I";
const one=setChecked(pair,rapid,gem,true);
assert.equal(pair[0].found.length,0);
assert.equal(one[1].found.length,0);
assert.deepEqual(setChecked(one,rapid,gem,true),one);
assert.deepEqual(restore(JSON.stringify(one),entries),one);
assert.deepEqual(setChecked(one,rapid,gem,false),pair);
assert(roadmap(index,one,1).list.includes(gem+" — "+armour.name));
assert(!roadmap(index,setChecked(one,armour,gem,true),1).list.includes(gem+" — "));
assert.equal(roadmap(index,pair,13).future[0].target,14);
assert.equal(roadmap(index,pair,14).future.length,0);
assert.equal(roadmap(index,entries.map(e=>({slug:e.slug,found:e.supports})),1).list,"");
assert.equal(roadmap(index,pair,14,true).list,roadmap(index,pair,14).list);
assert.equal(roadmap(index,one,13,true).list,roadmap(index,one.filter(p=>index.get(p.slug).level<=13),13).list);
assert.equal(roadmap(index,pair,0,true).list,"");
const sample=new Map([["a",2],["b",5],["c",9],["d",undefined],["e",1]].map(([slug,level])=>[slug,{slug,name:slug,level,supports:slug==="e"?[]:["x","y"]}]));
const queue=[...sample.keys()].reverse().map(slug=>({slug,found:slug==="b"?["x"]:[]}));
const order=(q,l)=>roadmap(sample,q,l).tasks.map(t=>t.entry.slug);
assert.deepEqual(order(queue,4),["a"]);
assert.deepEqual(order(queue,5),["b","a"]);
assert.deepEqual(order(restore(JSON.stringify(queue),[...sample.values()]),9),["b","a","c"]);
const finished=setChecked(queue,sample.get("b"),"y",true);
assert.deepEqual(order(finished,5),["a"]);
assert.deepEqual(order([],9),[]);
assert.deepEqual(order(queue,1),[]);
assert.equal(roadmap(sample,queue,5,true).tasks[0].done,1);
console.log("95 builds × 5 levels, 89 support groups, shared checks and restore passed");

{
  const {pairChecklist} = require("../src/lib/roadmap.ts");
  const pair = [{name:"Left",slug:"left",level:20,supports:["Shared","Solo"]},
    {name:"Right",slug:"right",supports:["Shared"]}];
  const saved = [{slug:"left",found:["Shared","Solo"]},{slug:"outside",found:[]}];
  const before = JSON.stringify(saved);
  assert.equal(pairChecklist(pair,saved,1).list,"Shared — Right");
  assert.equal(pairChecklist(pair,[],1).missing.length,2);
  assert.deepEqual(pairChecklist([{...pair[0],supports:[]}],saved,1).unverified,["Left"]);
  assert.equal(pairChecklist(pair,[...saved,{slug:"right",found:["Shared"]}],1).list,"");
  assert.equal(JSON.stringify(saved),before);
}
