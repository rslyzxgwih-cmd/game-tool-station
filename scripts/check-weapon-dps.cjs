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

const shelfCtx={exports:{},require:()=>ctx.exports};
require("node:vm").runInNewContext(ts.transpileModule(fs.readFileSync("src/lib/weaponShelf.ts","utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,shelfCtx);
const {readShelf,updateShelf,upgradeCost}=shelfCtx.exports;
assert(Math.abs(upgradeCost(195,207.2,"24.4").value-2)<1e-9);
assert.equal(upgradeCost(195,207.2,"0").value,0);
assert.equal(upgradeCost(195,195,"1").gain,false);
assert.equal(upgradeCost(200,195,"1").gain,false);
assert.equal(upgradeCost(200,210,""),null);
for(const value of ["-1","1.12345","1,000","1e3","1."])assert.throws(()=>upgradeCost(195,200,value));
const weapon={...parseWeapon(text),raw:"discard"};
let data=null;
const storage={getItem:()=>data,setItem:(key,value)=>{data=value},removeItem:()=>{data=null}};
const fav={name:"Bow",weapon};
const compare={time:100,a:weapon,b:weapon,price:{amount:"10",unit:"Divine Orb"}};
updateShelf(storage,()=>({favorites:[fav],history:[compare]}));
assert(!data.includes("discard"));
const valid=data;
for(const mutate of [s=>s.favorites.push({...fav,name:" ＢＯＷ "}),s=>s.history.push(compare),s=>s.history[0].price.unit="unknown",
  s=>s.history[0].a.aps="-5",s=>s.history[0].price.amount="-10",s=>s.history=Array(11).fill(compare),
  s=>s.favorites=Array.from({length:31},(_,i)=>({...fav,name:String(i)}))]){
  assert.throws(()=>updateShelf(storage,s=>{mutate(s);return s}));
  assert.equal(data,valid);
}
updateShelf(storage,s=>({...s,favorites:[]}));
assert.equal(weaponDps(readShelf(data).history[0].a).total,195);
updateShelf(storage,s=>({...s,history:[]}));
assert.equal(data,null);
data="broken";
assert.throws(()=>updateShelf(storage,s=>s));
assert.equal(data,"broken");
console.log("Saved weapons, history isolation, cost per DPS, limits and malformed storage passed");

const {rankWeapons,candidateKey}=shelfCtx.exports;
const option=(name,phys,ele=0)=>({name,weapon:{...blankWeapon,aps:"1",physical:phys+"-"+phys,elemental:ele+"-"+ele}});
const base=option("Base",100).weapon;
const picks=[option("Elemental",80,70),option("Cheap",120),option("Free",105),option("Missing",180),option("Loss",95),option("Bad",160)];
const quotes=new Map(picks.map((f,i)=>[candidateKey(f),["100","10","0","","1","-5"][i]]));
const ranked=(metric="total",byCost=false,budget="",gains=false)=>rankWeapons(base,picks,quotes,metric,byCost,budget,gains);
const names=result=>Array.from(result.ranked,r=>r.f.name);
assert.deepEqual(names(ranked()),["Missing","Bad","Elemental","Cheap","Free","Loss"]);
assert.deepEqual(names(ranked("total",true)),["Free","Cheap","Elemental"]);
assert.deepEqual(names(ranked("physical",true)),["Free","Cheap"]);
assert.deepEqual(names(ranked("total",true,"0")),["Free"]);
assert.deepEqual(names(ranked("total",false,"10",true)),["Cheap","Free"]);
assert.deepEqual(names(ranked("elemental",true)),["Elemental"]);
assert.deepEqual(names(ranked("chaos",true)),[]);
assert.equal(ranked("total",true).ranked[1].rate,0.5);
assert.equal(ranked().rows[5].invalid,true);
assert.throws(()=>ranked("total",false,"-5"));
assert.equal(rankWeapons(blankWeapon,picks,quotes,"total",false,"",false),null);
assert.notEqual(candidateKey(option("Cheap",121)),candidateKey(picks[1]));
assert.equal(picks[0].name,"Elemental");
console.log("Favorite ranking, budget, missing prices, free upgrades, metric switching and non-gains passed");

// 用本地替身驱动输入框，示例和无效输入不能触发攻略对比。
{
  const slots=[],controls=new Map(),events=[];
  let cursor=0,comparisons=0,shelfProps,panel;
  const hooks={
    useState(value){
      const i=cursor++;
      if(!(i in slots))slots[i]=value;
      return [slots[i],v=>{slots[i]=typeof v==="function"?v(slots[i]):v;}];
    },
    useRef(value){return hooks.useState({current:value})[0];},
    useEffect(fn){fn();}
  };
  function jsx(type,props){
    if(props.setShelf)shelfProps=props;
    if(props.ref && type==="section")panel=props.ref;
    if(type==="button")controls.set(props.children,props.onClick);
    if(type==="input")controls.set(props["aria-label"],value=>props.onChange({target:{value}}));
  }
  const mock={exports:{},window:{gtag:(_,event)=>events.push(event),claimWeaponGuide:()=>()=>comparisons++},
    require:id=>id==="react"?hooks:id==="react/jsx-runtime"?{jsx,jsxs:jsx}:id==="@/lib/weaponDps"?ctx.exports:id==="@/lib/weaponShelf"?shelfCtx.exports:id==="./useQuoteClock"?{useQuoteClock:()=>1000}:{}};
  require("node:vm").runInNewContext(ts.transpileModule(fs.readFileSync("src/components/WeaponDps.tsx","utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}
  }).outputText,mock);
  const act=(name,value)=>{cursor=0;mock.exports.WeaponDps();controls.get(name)(value);};
  act("Try example");act("Weapon A Physical","5-10");
  assert.equal(events.length,0);
  act("Reset both");
  act("Weapon A Physical","5-10");act("Weapon A Attacks per second","1");
  act("Weapon B Physical","invalid");act("Weapon B Attacks per second","1");
  assert.equal(comparisons,0);
  act("Weapon B Physical","7-11");act("Weapon B Physical","7-12");
  assert.equal(comparisons,1);
  assert.deepEqual(events,["weapon_dps_calculate","weapon_dps_compare"]);
  const render=()=>{controls.clear();cursor=0;mock.exports.WeaponDps();};
  const entry={a:parseWeapon(text),b:parseWeapon(text),price:{unit:"Chaos Orb",amount:"0",quotedAt:500},time:1000};
  shelfProps.setShelf({history:[entry],favorites:[]});
  render();
  assert(!controls.has("Resume comparison"));
  mock.confirm=()=>false;
  assert.equal(shelfProps.resume(entry),false);
  act("Reset both");render();
  panel.current={querySelectorAll:()=>[{value:"unfinished paste"}],querySelector:()=>null};
  assert.equal(controls.get("Resume comparison")(),false);
  assert.equal(events.length,2);
  panel.current=null;
  assert.equal(controls.get("Resume comparison")(),true);
  render();
  assert.equal(shelfProps.price.amount,"0");
  assert.equal(shelfProps.items[1],entry.b);
  assert.equal(shelfProps.price.quotedAt,500);
  assert(!controls.has("Resume comparison"));
  assert.equal(events.at(-1),"weapon_comparison_restore");
  assert.equal(comparisons,1);
  mock.window.gtag=undefined;
  act("Reset both");render();controls.get("Resume comparison")();
  assert.equal(events.length,3);
  act("Weapon A Physical","90-110");render();
  assert.equal(shelfProps.price.quotedAt,undefined);
  assert.equal(shelfProps.price.amount,"");
  shelfProps.setShelf({history:[],favorites:[]});
  act("Reset both");render();
  assert(!controls.has("Resume comparison"));
}

// 模拟候选武器直接加入清单。保存失败保留输入，成功才清空。
{
  const source=fs.readFileSync("src/components/WeaponShelf.tsx","utf8");
  const code=source.slice(source.indexOf("function ShoppingTarget"),source.indexOf("export function WeaponShelf"));
  const forms=[];
  let label="",accepted=false;
  const jsx=(type,props)=>{if(type==="form")forms.push(props);};
  const env={require:()=>({jsx,jsxs:jsx}),exports:{},button:"",input:"",nameId:s=>s.trim(),
    useState:()=>[label,v=>{label=v}]};
  require("node:vm").runInNewContext(ts.transpileModule(code+"\nexport { ShoppingTarget };",{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
  }).outputText,env);
  const attempts=[];
  function send(amount,invalid=false){
    env.exports.ShoppingTarget({price:{unit:"Chaos",amount},invalid,add:(name,p)=>{
      attempts.push([name,p.amount,p.unit]);return accepted;
    }});
    forms.pop().onSubmit({preventDefault(){}});
  }
  label="  ";send("3");
  label="  Bow  ";send("-1",true);
  assert.equal(attempts.length,0);
  send("12.5");assert.equal(label,"  Bow  ");
  accepted=true;send("0");assert.equal(label,"");
  label="Crossbow";send("");
  assert.deepEqual(attempts,[["Bow","12.5","Chaos"],["Bow","0","Chaos"],["Crossbow","","Chaos"]]);
  assert(source.includes("!demo && <ShoppingTarget"));
}

// 保存日期晚于报价日期时，恢复再保存仍保留原始报价日期。
{
  const {enteredPrice}=shelfCtx.exports;
  const snapshot=(price,time)=>readShelf(JSON.stringify({favorites:[],history:[{...compare,price,time}]})).history[0].price;
  const early=snapshot(enteredPrice("Divine Orb","0",100),200);
  assert.equal(early.amount,"0");
  assert.equal(snapshot(early,900).quotedAt,100);
  assert.equal(snapshot(compare.price,900).quotedAt,undefined);
  for(const quotedAt of [0,-1,101,1.1,"10",null]){
    assert.equal(snapshot({...compare.price,quotedAt},100).quotedAt,undefined);
  }
  assert.equal(enteredPrice("Divine Orb"," ",200).quotedAt,undefined);
  assert.equal(snapshot(enteredPrice(early.unit,early.amount,800),900).quotedAt,800);
}

// 在恢复前区分存档日期和报价日期，七天边界与购物清单一致。
{
  const {weaponQuoteAge}=shelfCtx.exports;
  const price={unit:"Chaos Orb",amount:"0",quotedAt:1000};
  const end=1000+7*86400000;
  assert.equal(weaponQuoteAge(price,end-1).review,false);
  assert.equal(weaponQuoteAge(price,end).review,true);
  assert.equal(weaponQuoteAge(price,end).days,7);
  assert.equal(weaponQuoteAge(price,999).days,null);
  assert.equal(weaponQuoteAge(compare.price,end).review,true);
  assert.equal(weaponQuoteAge({...price,amount:""},end),null);
}
