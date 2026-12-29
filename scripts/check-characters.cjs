// 测试角色隔离、跨版本迁移、导入校验与全部攻略入口。
const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
const read = file => fs.readFileSync(file, "utf8");
require.extensions[".ts"] = (m,file) => m._compile(ts.transpileModule(read(file), {
  compilerOptions: { module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020, esModuleInterop:true }
}).outputText,file);
const { skills,builds } = require("../src/lib/content.ts");
const options = require("../src/lib/supportOptions.json");
const { toggleFound } = require("../src/lib/planner.ts");
const { addCore,appendCharacter,updateCharacter,removeCharacter,loadLibrary,
  exportCharacter,importCharacter } = require("../src/lib/characters.ts");
const root = ".next/server/app/";
const entries = skills.map(s => ({...s,supports:(s.gem ?? options[s.slug])?.supports ?? []}));
const templates = builds.map(b => ({
  slug:b.slug,hero:b.class,steps:b.levelingPlan,core:b.coreSkills.map(name=>skills.find(s=>s.name===name).slug)
}));
const rapid = entries.find(e=>e.slug==="rapid-shot");
const legacy = toggleFound([],rapid,rapid.supports[0]);
const library = loadLibrary(null,JSON.stringify(legacy),entries,templates);
assert.deepEqual(library.characters[0].plans,legacy);
assert.equal(library.characters[0].name,"Original checklist");
const roundTrip = c => importCharacter(exportCharacter(c),entries,templates);
const skillPair=entries.slice(0,2).map(e=>e.slug);
const pinned=updateCharacter(library,{skillPair});
assert.deepEqual(roundTrip(pinned.characters[0]).skillPair,skillPair);
assert.deepEqual(loadLibrary(JSON.stringify({version:2,...pinned}),null,entries,templates).characters[0].skillPair,skillPair);
assert.equal(appendCharacter(pinned,library.characters[0]).characters[1].skillPair,undefined);
assert.deepEqual(roundTrip(updateCharacter(pinned,{skillPair:undefined}).characters[0]),library.characters[0]);
for(const invalid of [[skillPair[0],skillPair[0]],["unknown-slug",skillPair[1]],[],null,123]){
  assert.deepEqual(roundTrip({...library.characters[0],skillPair:invalid}),library.characters[0]);
}
for (const t of templates) {
  assert(read(root+"builds/"+t.slug+".html").includes('href="/tools/support-gems#build='+t.slug+'"'),t.slug);
  const plans = addCore(legacy,t);
  assert.deepEqual(addCore(plans,t),plans);
  assert.deepEqual(plans[0],legacy[0]);
  const character = {name:"Rook",hero:t.hero,build:t.slug,level:24,
    goals:t.steps.map((text,i)=>({text,done:i===0})),plans};
  assert.deepEqual(roundTrip(character),character);
  const two = appendCharacter(library,character);
  const edited = updateCharacter(two,{level:25,plans:[]});
  assert.deepEqual(edited.characters[0],library.characters[0]);
  assert.equal(edited.characters[1].level,25);
  assert.equal(two.characters[1].level,24);
  assert.deepEqual(loadLibrary(JSON.stringify({version:2,...edited}),null,entries,templates),edited);
  const copied = appendCharacter(edited,roundTrip(edited.characters[1]));
  assert.equal(copied.characters[2].name,"Rook (2)");
  assert.deepEqual(removeCharacter(copied),edited);
  assert.deepEqual(removeCharacter(edited),library);
}
const c=library.characters[0];
for(const patch of [{name:""},{name:"A".repeat(33)},{level:0},{level:101},{level:1.25},
  {hero:"unknown"},{build:"unknown"},{goals:[{text:"goal",done:"yes"}]},
  {plans:[{slug:"rapid-shot",found:["unknown"]}]},{plans:[{slug:"missing",found:[]}]}]) {
  assert.throws(()=>roundTrip({...c,...patch}));
}
for(const text of ["bad","null","[]",'{"version":3}']) {
  assert.throws(()=>importCharacter(text,entries,templates));
  assert.throws(()=>loadLibrary(text,null,entries,templates));
}
assert.equal(removeCharacter(library).characters.length,1);
console.log({templates:templates.length,classes:new Set(templates.map(t=>t.hero)).size,checks:"通过"});

const shopping={items:[{name:"Bow",unit:"Exalted Orb",amount:"12.5",bought:true}],budgets:{"Exalted Orb":"15"}};
const tracked=updateCharacter(library,{shopping});
const renamed=updateCharacter(tracked,{name:"Ranger"});
assert.deepEqual(roundTrip(renamed.characters[0]).shopping,shopping);
const second=appendCharacter(renamed,{...library.characters[0],name:"Monk"});
assert.equal(second.characters[1].shopping,undefined);
const other=updateCharacter(second,{shopping:{items:[],budgets:{"Divine Orb":"4"}}});
const resumed=loadLibrary(JSON.stringify({version:2,...other}),null,entries,templates);
assert.deepEqual(resumed.characters[0].shopping,shopping);
assert.equal(resumed.characters[1].shopping.budgets["Divine Orb"],"4");
assert.deepEqual(removeCharacter(resumed).characters[0].shopping,shopping);
assert.equal(library.characters[0].shopping,undefined);
for(const bad of [null,{...shopping,budgets:{"Divine Orb":"-1"}},{...shopping,items:[...shopping.items,...shopping.items]}])
  assert.throws(()=>roundTrip({...library.characters[0],shopping:bad}));
console.log("Character shopping list isolation, validation and backups passed");

{
  const {homeProgress}=require("../src/lib/homeProgress.ts");
  const {initialLibrary}=require("../src/lib/characters.ts");
  const raw=lib=>JSON.stringify({version:2,...lib});
  assert.equal(homeProgress(null,null),null);
  assert.equal(homeProgress(raw(initialLibrary()),null),null);
  assert.equal(homeProgress(null,JSON.stringify(legacy)).skills,1);
  const active=homeProgress(raw(other),null);
  assert.equal(active.name,"Monk");
  const original=homeProgress(raw({...other,active:0}),null);
  assert.equal(original.name,"Ranger");
  assert.equal(original.pending,0);
  assert.equal(original.skills,1);
  const char={...other.characters[0],goals:[{text:"Private note",done:false}],shopping:{...shopping,items:shopping.items.map(i=>({...i,bought:false}))}};
  const summary=homeProgress(raw({characters:[char],active:0}),null);
  assert.equal(summary.pending,1);
  assert.equal(summary.due,1);
  assert.equal(original.due,0);
  assert.equal(active.due,0);
  assert.equal(homeProgress(null,JSON.stringify(legacy)).due,0);
  const at=1700000000000,week=7*86400000;
  const stored=raw({characters:[{...char,shopping:{budgets:{},items:[
    {name:"Hidden gloves",unit:"Divine Orb",amount:"123.45",bought:false,quotes:[{amount:"123.45",at}]},
    {name:"Hidden boots",unit:"Chaos Orb",amount:"",bought:false},
    {name:"Purchased",unit:"Exalted Orb",amount:"",bought:true}
  ]}},other.characters[1]],active:0});
  const recent=homeProgress(stored,null,at+week-1);
  assert.equal(recent.due,1);
  assert.equal(recent.pending,2);
  assert.equal(homeProgress(stored,null,at+week).due,2);
  assert.equal(homeProgress(raw({...JSON.parse(stored),active:1}),null,at+week).due,0);
  assert(!/Hidden gloves|Hidden boots|123\.45|1700000000000/.test(JSON.stringify(recent)));
  assert.equal(summary.goals,1);
  const gear = { ...char, loadouts:[{name:"Private armour",totals:{Str:30,Dex:20,Int:10}}] };
  const resume = homeProgress(raw({active:0,characters:[gear,char]}),null);
  // 同时渲染所有回访入口，检查隐藏状态和跳转地址。
  const compiled=ts.transpileModule(read("src/components/HomeResume.tsx"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
  }).outputText;
  function renderHome(summary, hidden=false) {
    const links=[];
    const jsx=(_,props)=>{if(props.href)links.push(props.href);return props.children;};
    const sandbox={exports:{},require:id=>{
      if(id==="react/jsx-runtime")return {jsx,jsxs:jsx};
      if(id==="react")return {useState:start=>[start===null?summary:hidden],useRef:()=>({}),useEffect:()=>{}};
      if(id==="@/lib/characterKeys")return require("../src/lib/characterKeys.ts");
      assert.equal(id,"next/link");return {};
    }};
    require("node:vm").runInNewContext(compiled,sandbox);
    const view=JSON.stringify(sandbox.exports.HomeResume());
    return {links,view};
  }
  const card=renderHome(resume);
  assert.deepEqual(card.links.sort(),["dashboard","gear","goals","quotes","shopping","skills"].map(key=>"/tools/support-gems#resume-"+key));
  assert(card.view.includes("1 left"));
  assert(!renderHome({...resume,done:1}).view.includes("1 left"));
  assert.deepEqual(renderHome(resume,true).links,[]);
  assert.deepEqual(renderHome(null).links,[]);
  assert.equal(resume.hasGear,true);
  assert.equal(resume.loadouts,1);
  assert.equal(resume.goals-resume.done,1);
  assert(!/Private armour|Private note/.test(JSON.stringify(resume)));
  assert.equal(homeProgress(raw({active:1,characters:[gear,char]}),null).loadouts,0);
  assert.equal(homeProgress(null,JSON.stringify(legacy)).hasGear,false);
  assert.equal(homeProgress(raw({active:0,characters:[{...char,baseline:{Str:30,Dex:20,Int:10}}]}),null).hasGear,true);
  assert.equal(JSON.stringify(summary).includes("Private note"),false);
  for(const invalid of ["broken","{}",raw({...other,active:99}),raw({characters:[{...char,shopping:{}}],active:0})])
    assert.equal(homeProgress(invalid,null),null);
  assert(!read(root+"index.html").includes("Saved locally · Level"));
  console.log("Homepage summary: active character, legacy, empty, corrupt and private goal text passed");
}

const historyShopping={...shopping,items:[{...shopping.items[0],buyAt:"12.5",bought:false,quotes:[{amount:"12.5",at:1700000000000},{amount:"13",at:null}]}]};
assert.deepEqual(roundTrip({...library.characters[0],shopping:historyShopping}).shopping,historyShopping);

const withReview={...historyShopping,lastReview:{at:1700000000000,impacts:[
  {unit:"Exalted Orb",before:13,after:12.5,delta:-0.5,lower:1,higher:0,same:0,added:0,newCost:0}]}};
assert.deepEqual(roundTrip({...library.characters[0],shopping:withReview}).shopping,withReview);

const receiptPlan={...historyShopping,items:[{...historyShopping.items[0],bought:true,paid:"11.5"}]};
assert.deepEqual(roundTrip({...library.characters[0],shopping:receiptPlan}).shopping,receiptPlan);
