const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
const read = file => fs.readFileSync(file, "utf8");
require.extensions[".ts"] = (m,file) => m._compile(ts.transpileModule(read(file), {
  compilerOptions: { module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020, esModuleInterop:true }
}).outputText,file);
const {putLoadout,readLoadouts}=require("../src/lib/loadouts.ts");
const {initialLibrary,appendCharacter,updateCharacter,importCharacter,exportCharacter,loadLibrary}=require("../src/lib/characters.ts");
const base={Str:17,Dex:17,Int:0},alt={...base,Dex:16};
const first=putLoadout([],"  Boss ",base);
const pair=putLoadout(first,"Maps",alt);
assert.equal(first.length,1);
assert.equal(pair[0].name,"Boss");
assert.throws(()=>putLoadout(pair," BOSS ",alt));
assert.throws(()=>putLoadout(pair,"Maps",alt,"Boss"));
assert.throws(()=>putLoadout(pair," A ",alt,"Missing"));
assert.throws(()=>putLoadout(pair,"   ",alt));
assert.throws(()=>putLoadout(pair,"X".repeat(41),alt));
const renamed=putLoadout(pair,"Upgrade",base,"Maps");
assert.equal(renamed[1].name,"Upgrade");
assert.equal(renamed[1].totals.Dex,17);
assert.equal(pair[1].totals.Dex,16);
const original=initialLibrary();
const library=appendCharacter(updateCharacter(original,{baseline:base,loadouts:pair}),original.characters[0]);
assert.equal(library.characters[1].loadouts,undefined);
const roundTrip=c=>importCharacter(exportCharacter(c),[],[]);
assert.deepEqual(roundTrip(library.characters[0]),library.characters[0]);
assert.deepEqual(roundTrip(original.characters[0]),original.characters[0]);
assert.deepEqual(loadLibrary(JSON.stringify({version:2,...library}),null,[],[]),library);
for(const value of [null,{},[null],[...pair,...pair],[{name:"test",totals:{...base,Dex:-1}}]])
  assert.throws(()=>roundTrip({...original.characters[0],loadouts:value}));
assert.deepEqual(readLoadouts([{name:"Boss",totals:{...base,extra:1},extra:2}]),first);
console.log("Loadout creation, naming, replacement, isolation, legacy restore and backup validation passed");

const {compareLoadouts}=require("../src/lib/loadouts.ts");
const skills=[{name:"Rapid Shot",level:14,attributes:"17 Str, 17 Dex"},{name:"Unknown"}];
const left={...pair[0],resistances:[100,75,80,-20].map(total=>({total,cap:75}))};
const right={...pair[1],resistances:[81,75,70,-5].map((total,i)=>({total,cap:i?75:82}))};
const originalPair=JSON.stringify([left,right]);
const forward=compareLoadouts(left,right,skills,14);
assert.equal(forward.gear.lost,1);
assert.deepEqual(forward.gear.rows[0].gaps,["1 Dex"]);
assert.deepEqual(forward.resists.map(r=>r.delta),[6,0,-5,15]);
assert.deepEqual(forward.resists.map(r=>r.margin),[-1,0,-5,-80]);
assert.equal(compareLoadouts(right,left,skills,14).gear.gained,1);
assert.equal(compareLoadouts(left,right,skills,13).gear.lost,0);
assert.equal(compareLoadouts(left,pair[1],[],14).resists,null);
assert.equal(JSON.stringify([left,right]),originalPair);
console.log("Read-only comparison, reverse direction, changing caps and missing data passed");

const {loadoutChecklist}=require("../src/lib/loadouts.ts");
const checklist=(a,b,entries=skills,lvl=14)=>loadoutChecklist(b,compareLoadouts(a,b,entries,lvl).gear,lvl);
const shared=checklist(pair[0],right,[...skills,{name:"Higher Dex",level:14,attributes:"20 Dex"},
  {name:"Future",level:15,attributes:"200 Dex"}]);
assert.equal(shared.lines[0],"Starting attributes: +4 Dex");
assert.equal(shared.lines[1],"Resistance caps: Fire +1 pt, Lightning +5 pts, Chaos +80 pts");
assert.match(shared.text,/2 of 4 skills checked at level 14/);
assert.match(shared.text,/Future \(level 15\)/);
assert.match(shared.text,/Unknown \(unverified\)/);
assert(!shared.text.includes(left.name));
assert.match(checklist(right,left).text,/Requirements met/);
assert.match(checklist(left,pair[1],[]).text,/No eligible skills/);
assert.match(checklist(left,pair[1]).text,/No data saved/);
assert.match(checklist(left,{...right,resistances:left.resistances.map(r=>({...r,total:r.cap}))}).text,/All four reached/);
console.log("Destination checklist, shared skill gaps, independent caps and exclusions passed");

const {previewChanges}=require("../src/lib/netChanges.ts");
const testNet=(inputs,b=left)=>previewChanges(b,inputs,skills,14);
assert.equal(testNet({Dex:" "}),null);
assert.equal(testNet({Dex:"−1"}).gear.lost,1);
assert.equal(testNet({Dex:"＋１"},right).gear.gained,1);
assert.deepEqual(testNet({"All attributes":"2",Dex:"-1"}).proposed.totals,{Str:19,Dex:18,Int:2});
assert.deepEqual(testNet({"All elemental":"-6",Cold:"+1"}).resists.map(r=>r.delta),[0,-5,-1,0]);
assert.equal(testNet({Chaos:"+10"}).resists[3].after,-10);
assert.equal(testNet({Dex:"2"},pair[1]).resists,null);
assert.equal(testNet({Fire:"-25"}).resists[0].margin,0);
for (const v of ["-18","3.2","1e2","12%","+99999","-"]) assert(testNet({Dex:v}).error);
assert(testNet({Cold:"9999"}).error);
assert.equal(JSON.stringify([left,right]),originalPair);
console.log("Net upgrade preview, shared bonuses, overcap buffers and validation passed");

const caps=testNet({"Fire cap":"+2","Cold cap":"+3","Lightning cap":"-5","Chaos cap":"-1"});
assert.deepEqual(caps.resists.map(r=>r.cap),[77,78,70,74]);
assert.deepEqual(caps.resists.map(r=>r.after),[77,75,70,-20]);
assert.deepEqual(caps.resists.map(r=>r.margin),[23,-3,10,-94]);
assert.match(caps.lines[1],/Cold \+3 pts, Chaos \+94 pts/);
assert.equal(testNet({"Fire cap":"15"}).resists[0].cap,90);
assert.equal(testNet({"Cold cap":"-75"}).resists[1].cap,0);
assert.match(testNet({"Cold cap":"-76"}).error,/Cold cap/);
assert.match(testNet({"Fire cap":"16"}).error,/Fire cap/);
assert.match(testNet({"Chaos cap":"1.5"}).error,/whole number/);
assert.equal(testNet({"Cold cap":"+3","All elemental":"+2",Cold:"1"}).resists[1].margin,0);
assert.equal(testNet({"Fire cap":"+1"},pair[0]),null);
assert.equal(JSON.stringify([left,right]),originalPair);
console.log("Cap changes, effective values, buffers, range checks and legacy sets passed");

const {upgradeName}=require("../src/lib/loadouts.ts");
assert.equal(upgradeName(pair,"Boss"),"Boss upgrade");
assert.equal(upgradeName([...pair,{name:"ＢＯＳＳ UPGRADE"},{name:"Boss upgrade 2"}],"Boss"),"Boss upgrade 3");
const longName=upgradeName([],"x".repeat(31)+"🎮");
assert.equal(longName,"x".repeat(31)+" upgrade");
const upgraded=testNet({Dex:"+4","Fire cap":"+2",Fire:"-5","Chaos":"+8"}).proposed;
const stored=putLoadout([left,right],upgradeName([left,right],left.name),upgraded.totals,undefined,upgraded.resistances);
const restored=roundTrip({...original.characters[0],loadouts:stored}).loadouts;
assert.deepEqual(restored.slice(0,2),[left,right]);
assert.equal(restored[2].totals.Dex,21);
assert.deepEqual(restored[2].resistances[0],{total:95,cap:77});
assert.equal(restored[2].resistances[3].total,-12);
assert.equal(testNet({Dex:"1"},restored[2]).proposed.totals.Dex,22);
const legacyUpgrade=testNet({Dex:"4"},pair[0]).proposed;
assert.equal(putLoadout(pair,"Extra",legacyUpgrade.totals,undefined,legacyUpgrade.resistances)[2].resistances,undefined);
console.log("Preview naming, original isolation, absolute values, backup and legacy data passed");

const {readPair}=require("../src/lib/loadouts.ts");
const savedPair=["Maps","Boss"];
const withPair=updateCharacter(library,{loadouts:pair,comparison:savedPair});
assert.deepEqual(roundTrip(withPair.characters[1]).comparison,savedPair);
const reloaded=loadLibrary(JSON.stringify({version:2,...withPair}),null,[],[]);
assert.deepEqual(reloaded.characters[1].comparison,savedPair);
assert.equal(reloaded.characters[0].comparison,undefined);
assert.equal(roundTrip(library.characters[0]).comparison,undefined);
for(const bad of [null,[],{},["Maps"],["Maps","Maps"],["Maps","Missing"],["Maps","Boss","More"],[1,2]]) {
  const restoredPair=roundTrip({...withPair.characters[1],comparison:bad});
  assert.equal(restoredPair.comparison,undefined);
  assert.deepEqual(restoredPair.loadouts,pair);
}
assert.equal(readPair(first,savedPair),undefined);
assert.deepEqual(readPair(renamed,["Upgrade","Boss"]),["Upgrade","Boss"]);
console.log("Comparison direction, character isolation, backup, stale references and legacy import passed");

const draft={Dex:"+4","Fire cap":"+2",Chaos:"-3"};
const drafted=readLoadouts([{...left,draft:{...draft,extra:"ignore"}},right]);
assert.deepEqual(drafted[0].draft,draft);
assert.equal(drafted[1].draft,undefined);
assert.deepEqual(roundTrip({...original.characters[0],loadouts:drafted}).loadouts,drafted);
assert.deepEqual(putLoadout(drafted,"Renamed",left.totals,left.name,left.resistances)[0].draft,draft);
assert.equal(putLoadout(drafted,"Renamed",alt,left.name,left.resistances)[0].draft,undefined);
assert.equal(putLoadout(drafted,"Renamed",left.totals,left.name,right.resistances)[0].draft,undefined);
assert.deepEqual(readLoadouts([{...pair[0],draft}])[0].draft,{Dex:"+4"});
for(const bad of [[],null,{Int:"-1"},{Dex:4},{Dex:"bad"},{"Fire cap":"20"},{Dex:"  "}])
  assert.deepEqual(readLoadouts([{...left,draft:bad}]),[left]);
const resumed=testNet(drafted[0].draft,drafted[0]);
assert.equal(resumed.proposed.totals.Dex,21);
assert.equal(resumed.proposed.resistances[0].cap,77);
assert.equal(resumed.proposed.draft,undefined);
console.log("Upgrade draft validation, isolated backup, rename, changed baseline and restore passed");

// 直接运行对比组件的回调，确保单套方案不产生自我比较记录。
{
  const vm=require("node:vm");
  const react={useState:v=>[v,()=>{}],useRef:()=>({current:null}),useEffect:()=>{}};
  const ctx={exports:{},window:{},require:id=>id==="react"?react:
    id==="./LoadoutRanking"?{LoadoutRanking:"ranking"}:
    id==="./UpgradeValue"?{UpgradeValue:"value"}:
    id==="./NetChanges"?{NetChanges:"preview"}:
    id.startsWith("@/lib/")?require("../src/"+id.slice(2)+".ts"):require(id)};
  const code=ts.transpileModule(read("src/components/LoadoutComparison.tsx"),{compilerOptions:{
    module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2020
  }}).outputText;
  vm.runInNewContext(code,ctx);
  let list=[left],comparison;
  const render=()=>ctx.exports.LoadoutComparison({list,entries:skills,level:14,comparison,
    save:(next,pair)=>{list=next;comparison=pair;}});
  assert.equal(render().type,"preview");
  render().props.saveDraft(draft);
  assert.equal(comparison,undefined);
  assert.deepEqual(list[0].draft,draft);
  render().props.addPreview("Trial",testNet(draft).proposed);
  assert.deepEqual(Array.from(comparison),[left.name,"Trial"]);
  assert.deepEqual(list[0],{...left,draft});
  assert.equal(list[1].draft,undefined);
  assert.equal(list[1].totals.Dex,21);
  assert.equal(render().type,"details");
  const value=()=>render().props.children.find(c=>c?.type==="value");
  assert.equal(value().props.before.Dex,left.totals.Dex);
  assert.equal(value().props.after.Dex,21);
  const firstKey=value().key;
  comparison=["Trial",left.name];
  assert.notEqual(value().key,firstKey);
  assert.equal(value().props.before.Dex,21);
  assert.equal(value().props.after.Dex,left.totals.Dex);
  console.log("Single set draft and first upgrade comparison passed");
}

// 报价按完整配装区分，改动抗性或属性后不可复用旧报价。
{
  const {rankLoadouts,loadoutKey}=require("../src/lib/loadoutRanking.ts");
  const safe={...left,name:"Safe"},unknown={...first[0],name:"Legacy"},free={...safe,name:"Free"};
  const sets=[left,right,safe,unknown,free];
  const quotes=new Map([[right,{dps:"200",amount:"25"}],[safe,{dps:"140",amount:"8"}],
    [unknown,{dps:"160",amount:""}],[free,{dps:"100",amount:"0"}]].map(([item,v])=>[loadoutKey(item),v]));
  const run=(mode="risk",budget="",strict=false,dps="100",entries=skills.slice(0,1))=>
    rankLoadouts(left,sets,entries,14,quotes,dps,budget,mode,strict);
  const names=(...args)=>run(...args).ranked.map(r=>r.item.name);
  assert.deepEqual(names(),["Safe","Free","Legacy","Maps"]);
  assert.deepEqual(names("risk","",true),["Safe","Free"]);
  assert.deepEqual(names("damage"),["Maps","Legacy","Safe","Free"]);
  assert.deepEqual(names("cost","0"),["Free"]);
  assert.deepEqual(names("rate"),["Safe","Maps"]);
  assert.deepEqual(names("rate","8"),["Safe"]);
  assert.deepEqual(names("risk","",true,"100",skills),[]);
  assert.deepEqual(names("damage","","", ""),[]);
  assert.deepEqual(names("cost","8"),["Free","Safe"]);
  assert.throws(()=>run("risk","-1"));
  assert.throws(()=>run("risk","",false,"20e1"));
  const risk=run().ranked.at(-1);
  assert.equal(risk.lost,1);
  assert.equal(risk.impact.lines.find(l=>l.label==="Lightning").delta,-5);
  assert.equal(run().ranked[0].damage.rate,0.2);
  quotes.set(loadoutKey(safe),{amount:"?",dps:"20"});
  assert(!names().includes("Safe"));
  quotes.set(loadoutKey(safe),{amount:"0",dps:"98"});
  assert.equal(run().rows.find(r=>r.item===safe).risk,true);
  assert.notEqual(loadoutKey({...safe,totals:alt}),loadoutKey(safe));
  assert.equal(loadoutKey({...safe,draft:{}}),loadoutKey(safe));
  console.log("Loadout ranking, strict coverage, incomplete quotes, numeric sorts and budget passed");
}

{
  const {readRankings,resumeRanking}=require("../src/lib/rankingArchive.ts");
  const {loadoutKey}=require("../src/lib/loadoutRanking.ts");
  const ex="Exalted Orb",div="Divine Orb";
  const third={...left,name:"Spare"};
  const sample={title:"Pinned",time:123,pinned:true,base:{...left,draft:{}},start:"100",unit:ex,mode:"rate",strict:true,
    budgets:{[ex]:"15",[div]:"0"},rows:[{item:right,dps:"120",prices:{[ex]:"12",[div]:"0.25"}},{item:third,dps:"90",prices:{[ex]:"0"}}]};
  const [record]=readRankings([sample]);
  assert.equal(record.base.draft,undefined);
  const saved=roundTrip({...original.characters[0],rankings:[record]});
  assert.deepEqual(saved.rankings,[record]);
  assert.equal(original.characters[0].rankings,undefined);
  const changed={...right,totals:base};
  const restored=resumeRanking(record,[left,changed,third]);
  assert.equal(restored.first,"Spare");
  assert.deepEqual(restored.skipped,["Maps"]);
  assert.equal(restored.prices.get(ex+loadoutKey(third)),"0");
  assert.equal(restored.prices.size,1);
  assert.equal(restored.scores.size,1);
  const [chosen]=readRankings([{...sample,selected:"Spare"}]);
  assert.equal(resumeRanking(chosen,[left,right,third]).first,"Spare");
  assert.equal(resumeRanking(chosen,[left,right]).first,right.name);
  assert.throws(()=>readRankings([{...sample,selected:"Deleted"}]));
  const full=resumeRanking(record,[left,right,third]);
  assert.equal(full.prices.get(div+loadoutKey(right)),"0.25");
  assert.equal(full.scores.get(loadoutKey(right)),"120");
  for(const list of [[right,third],[{...left,resistances:right.resistances},right],[left,changed]]){
    const r=resumeRanking(record,list);
    assert(r.blocked);assert.equal(r.prices.size,0);assert.equal(r.scores.size,0);
  }
  for(const patch of [{time:-2},{pinned:1},{mode:"bad"},{start:"-1"},{budgets:{[div]:"oops"}},{rows:[]},
      {rows:[{...sample.rows[0],item:left}]},{rows:[{...sample.rows[0],prices:{[ex]:"-2"}}]}])
    assert.throws(()=>readRankings([{...sample,...patch}]));
  assert.throws(()=>readRankings([record,record]));
  assert.throws(()=>readRankings(Array.from({length:11},(_,i)=>({...sample,time:i+1}))));
  console.log("Plan backup, currency history, stale baselines and partial restoration passed");
}

{
  const {quoteTrends}=require("../src/lib/quoteTrends.ts");
  const {loadoutKey}=require("../src/lib/loadoutRanking.ts");
  const ex="Exalted Orb",div="Divine Orb",key=loadoutKey(right);
  const quote=(time,cost,dps="120",base=left,item=right)=>({time,title:"Plan "+time,base,start:"100",
    rows:[{item,dps,prices:{[ex]:cost,[div]:"1"}}]});
  const records=[quote(1,"12"),quote(5,""),quote(4,"9"),quote(3,"4","130"),
    quote(10,"2","120",right),quote(11,"7","120",left,{...right,totals:left.totals})];
  const run=(amount="12",touched=false,unit=ex,dps="120",start="100",data=records)=>quoteTrends(data,left,[left,right],unit,
    new Map([[key,{amount,dps}]]),new Set(touched?[unit+key]:[]),start,"8")[0];
  const saved=run();
  assert.equal(saved.current,9);
  assert.equal(saved.previous,12);
  assert.equal(saved.change,-3);
  assert.equal(saved.percent,-25);
  assert.equal(saved.skipped,1);
  assert.equal(saved.balance,-1);
  assert.deepEqual(saved.points.map(p=>p.time),[4,1]);
  assert.equal(records[0].time,1);
  const live=run("6",true);
  assert.equal(live.balance,2);
  assert.equal(live.low,6);
  assert.equal(live.high,12);
  assert.equal(live.previous,9);
  assert.equal(run("0",true).percent,-100);
  assert.equal(run("",true).draft,false);
  assert.equal(run("-1",true),undefined);
  assert.equal(run("1",true,div).change,0);
  assert.equal(run("2",true,"Chaos Orb"),undefined);
  assert.equal(run("10",true,ex,"130").change,6);
  assert.equal(run("10",true,ex,"150").change,null);
  assert.equal(run("10",true,ex,"120","90").change,null);
  assert.equal(run("10",true,ex,"120","100",[quote(2,"0")]).percent,null);
  assert.equal(run("0.2",true,ex,"120","100",[quote(2,"0.3")]).change,-0.1);
  console.log("Quote history: saved vs edited, currency, loadout identity, DPS, zero and missing prices passed");
}

{
  const {readWatches,watchResults,priceGap}=require("../src/lib/priceWatch.ts");
  const unit="Exalted Orb";
  const watch={base:left,item:right,from:"100",to:"120",unit,target:"10"};
  const restored=roundTrip({...original.characters[0],watches:[watch]});
  assert.deepEqual(restored.watches,[watch]);
  assert.equal(original.characters[0].watches,undefined);
  const record=(time,cost,dps="120",currency=unit)=>({base:left,time,start:"100.0",title:"Plan",
    rows:[{item:right,dps,prices:{[currency]:cost}}]});
  const run=(records,list=[left,right],w=watch)=>watchResults([w],records,list)[0];
  const prior=record(2,"9"),later=record(3,"11");
  assert.equal(run([prior,later]).gap,1);
  assert.equal(run([later,prior]).hit,false);
  assert.equal(run([prior,record(4,"10")]).hit,true);
  assert.equal(run([prior,record(4,"10")]).gap,0);
  assert.equal(run([prior,record(4,"15","120","Divine Orb")]).gap,-1);
  assert.equal(run([prior,record(4,"3","150")]).hit,false);
  assert.equal(run([prior,record(4,"3","150")]).quote,undefined);
  assert.equal(run([prior],[left,{...right,totals:base}]).hit,false);
  assert.equal(run([prior],[right]).hit,false);
  assert.equal(run([]).gap,null);
  assert.equal(run([record(1,"0")],undefined,{...watch,target:"0"}).hit,true);
  assert.equal(priceGap(0.3,"0.2"),0.1);
  assert.throws(()=>readWatches([watch,{...watch,from:"100.00"}]));
  for(const patch of [{unit:"gold"},{target:""},{target:"-1"},{target:"0.12345"},{to:"NaN"},{base:right}])
    assert.throws(()=>readWatches([{...watch,...patch}]));
  assert.throws(()=>readWatches(Array.from({length:31},(_,i)=>({...watch,from:String(i)}))));
  console.log("Price targets, character backup, exact matches, DPS changes and stale quote checks passed");
}

// 仪表盘复用角色存档，不将共享清单、跨通货金额或未知价格混入余额。
{
  const {dashboardData}=require("../src/lib/dashboard.ts");
  const initial=original.characters[0];
  const ex="Exalted Orb",div="Divine Orb",chaos="Chaos Orb";
  const skill={name:"A",slug:"a",level:12,supports:["X","Y"]},index=new Map([["a",skill]]);
  const record={title:"Trial",time:1,base:left,pinned:true,start:"100",rows:[{item:right,dps:"150",prices:{[ex]:"10"}}]};
  const watch={base:left,item:right,from:"100",to:"150",unit:ex,target:"10"};
  const items=[{name:"Boots",unit:ex,bought:true,amount:"0.1"},{name:"Belt",unit:ex,bought:false,amount:"0.2"},
    {name:"Ring",unit:div,bought:false,amount:""},{name:"Shield",unit:chaos,bought:true,amount:""}];
  const char={...initial,plans:[{slug:"a",found:["X"]}],goals:[{text:"Done",done:true},{text:"Next",done:false}],
    shopping:{items,budgets:{[ex]:"0.3",[div]:"0",[chaos]:"5"}},loadouts:[left,right],rankings:[record],watches:[watch]};
  const d=dashboardData(char,index);
  assert.equal(d.review,null);
  const reviewed=require("../src/lib/upgradePlan.ts").reviewPrices(char.shopping,new Map([["Belt","0.1"],["Ring","2"]])).preview;
  const summary=dashboardData({...char,shopping:{...reviewed,items:[]}},index).review;
  const at=reviewed.lastReview.at;
  const drops=(shopping,now=at)=>dashboardData({...char,shopping},index,now).drops;
  assert.equal(d.drops.length,0);
  assert.equal(drops(reviewed).length,1);
  const drop=drops(reviewed)[0];
  const buyChar={...char,shopping:{...reviewed,items:reviewed.items.map(i=>({...i,buyAt:"0.1"}))}};
  assert.equal(dashboardData(buyChar,index,at).buyHits.length,1);
  assert.equal(dashboardData(buyChar,index,at).buyHits[0].name,"Belt");
  assert.equal(dashboardData(buyChar,index,at+604800000).buyHits.length,0);
  assert.equal(dashboardData(initial,index).buyHits.length,0);
  assert.equal(drop.name,"Belt");
  assert.equal(drop.saving,0.1);
  assert.equal(drop.remaining,0.1);
  assert.equal(drops(reviewed,at-1).length,0);
  assert.equal(drops(reviewed,at+604800000).length,0);
  assert.equal(drops(reviewed,at+604799999)[0].days,6);
  const belt=reviewed.items.find(i=>i.name==="Belt");
  const withEarlier=item=>drops({...reviewed,items:[item,belt]});
  assert.equal(withEarlier(items[3])[0].remaining,0.2);
  assert.equal(drops({...reviewed,items:[{...belt,bought:true}]}).length,0);
  assert.equal(withEarlier({...items[0],bought:false,priority:"Essential",amount:"0.3"})[0].remaining,-0.1);
  assert.equal(withEarlier({...items[0],amount:""})[0].remaining,null);
  assert.equal(drops({...reviewed,budgets:{}})[0].missing,"Set budget");
  for(const amount of ["0.1","0.05"]){
    assert.equal(drops({...reviewed,items:[{...belt,quotes:[belt.quotes[0],{amount,at:at-1}]}]}).length,0);
  }
  assert.equal(summary.count,2);
  assert.equal(summary.at,reviewed.lastReview.at);
  assert.equal(summary.impacts.find(r=>r.unit===ex).delta,-0.1);
  assert.equal(summary.impacts.find(r=>r.unit===div).added,1);
  assert.equal(dashboardData(initial,index).review,null);
  assert.equal(d.done,1);
  assert.equal(d.next,"Next");
  assert.equal(d.missing,1);
  assert.equal(d.nextLevel,12);
  assert.equal(d.met,1);
  assert.equal(d.firstHit,right.name);
  assert.equal(d.resume.title,"Trial");
  assert.equal(d.bought,2);
  assert.equal(d.dueCount,2);
  assert.equal(dashboardData(initial,index).dueCount,0);
  assert.equal(d.balances[0].pick.kind,"refresh");
  assert.equal(d.balances[1].pick.kind,"quote");
  assert.equal(d.balances[2].pick,null);
  assert.deepEqual(d.balances.map(b=>[b.left,b.after]),[[0.2,0],[0,null],[null,null]]);
  assert.equal(d.balances[0].spent,0.1);
  assert.equal(d.balances[0].planned,0.2);
  assert.equal(d.balances[0].paid.comparisons.length,0);
  assert.equal(d.balances[1].steps[0].item.name,"Ring");
  assert.equal(d.balances[1].paid,undefined);
  assert.equal(d.balances[2].paid.missing,1);
  const paidBelt={...belt,bought:true,paid:"0.05"};
  const overview=dashboardData({...char,shopping:{...reviewed,items:[paidBelt,
    {...items[0],bought:false,buyAt:"0.1",quotes:[{amount:"0.1",at}]},items[3]]}},index,at);
  const primary=overview.balances[0];
  assert.equal(primary.paid.net,0.15);
  assert.equal(primary.spent,0.05);
  assert.equal(primary.left,0.25);
  assert.equal(primary.after,0.15);
  assert.equal(primary.steps[0].remaining,primary.after);
  assert.equal(primary.pick.item,primary.steps[0].item);
  assert.equal(overview.buyHits[0],primary.steps[0].item);
  assert.equal(overview.balances[1].budget,0);
  assert.equal(overview.balances[1].steps.length,0);
  assert.equal(overview.balances[2].left,null);
  const noBudget=dashboardData({...char,shopping:{items:[paidBelt],budgets:{}}},index,at);
  assert.equal(noBudget.balances[0].left,null);
  assert.equal(noBudget.balances[0].paid.net,0.15);
  const stale=dashboardData({...char,loadouts:[left]},index);
  assert.equal(stale.met,0);
  assert.equal(stale.unverified,1);
  assert.equal(stale.resume,undefined);
  assert.equal(dashboardData(initial,index).balances.length,0);
  assert.equal(dashboardData(initial,index).met,0);
  console.log("Dashboard progress, target visibility and currency balances passed");
}
