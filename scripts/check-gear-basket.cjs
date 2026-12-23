// 用小清单穷举所有子集，独立验证两种组合目标。
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm"),ts=require("typescript");
const compile=file=>ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{
 module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX
}}).outputText;
const modules={};
for(const name of ["weaponDps","weaponShelf","upgradePlan"]){
 const ctx={exports:{},require:id=>modules[id.slice(2)]};
 vm.runInNewContext(compile("src/lib/"+name+".ts"),ctx);
 modules[name]=ctx.exports;
}
const {purchaseBasket,priorities}=modules.upgradePlan;
const [ex,div]=modules.weaponShelf.currencies;
const week=604800000,now=week*2;
const item=(name,n,priority="Standard",unit=ex)=>({name,priority,amount:String(n),unit,bought:false,quotes:[{at:now,amount:String(n)}]});
const list=(items,budget="10")=>({items,budgets:{[ex]:budget}});
const sample=list([item("Bow",9,"Essential"),item("Boots",3),item("Ring",3),item("Amulet",3)]);
const saved=JSON.stringify(sample);
const pick=(plan,reserve="",mode="priority")=>purchaseBasket(plan,ex,now,reserve,mode);
assert.equal(pick(sample).selected[0].name,"Bow");
assert.equal(pick(sample,"","quantity").selected.length,3);
assert.equal(pick(sample,"2").selected.length,2);
assert.equal(pick(sample,"2").left,2);
assert.equal(pick(sample,"10.0001").short,0.0001);
for(const bad of ["-1","0.12345","NaN","1e2"])assert.equal(pick(sample,bad).blocked,"invalid");
assert.equal(pick(list(sample.items,"")).blocked,"budget");
assert.equal(JSON.stringify(sample),saved);
const bought={...item("Bought",7),paid:"0.1",bought:true};
assert.equal(pick(list([{...bought,paid:""}])).blocked,"receipt");
assert.equal(pick(list([bought,item("Free",0)],"0")).blocked,"short");
const mixed=pick(list([bought,{...bought,paid:"",unit:div},item("Ring",0.2,"Essential"),item("Boots",0.0001),item("Free",0),
 {...item("Waiting",0.1),buyAt:"0"},{...item("Unknown",1),quotes:undefined},
 {...item("Old",1),quotes:[{amount:"1",at:now-week}]},item("No price","")],"0.4"),"0.1");
assert.equal(mixed.cost,0.2);assert.equal(mixed.spent,0.1);assert.equal(mixed.left,0);
assert.equal(mixed.selected.length,2);
assert.equal(mixed.excluded.map(e=>e.reason).sort().join(","),"funds,old,old,price,target");
assert.equal(pick(list([item("Free",0)],"0")).selected.length,1);
assert.equal(pick(list([{...item("Exact",1),buyAt:"1",quotes:[{amount:"1",at:now-week+1}]}])).selected.length,1);
assert.equal(pick(list(Array.from({length:50},(_,i)=>item(String(i),"0.0001")),"0.005")).selected.length,50);
function score(items,mode){
 const cost=items.reduce((n,i)=>n+Number(i.amount),0);
 return [...(mode==="priority"?priorities.map(t=>items.filter(i=>i.priority===t).length):[items.length]),-cost];
}
let seed=5001;
function rand(n){seed=seed*16807%2147483647;return seed%n}
for(let j=0;j<120;j++){
 const items=Array.from({length:7},(_,k)=>item(String(k),rand(12),priorities[rand(3)]));
 const budget=rand(24);
 for(const mode of ["priority","quantity"]){
  const best=pick(list(items,String(budget)),"",mode);
  assert(best.cost<=budget);
  const actual=score(best.selected,mode);
  for(let mask=0;mask<128;mask++){
   const candidate=score(items.filter((_,i)=>mask & (1<<i)),mode);
   if(-candidate.at(-1)>budget)continue;
   const diff=candidate.findIndex((v,i)=>v!==actual[i]);
   assert(diff<0 || actual[diff]>candidate[diff]);
  }
 }
}
const state=[];let cursor=0;
const jsx=(type,props)=>({type,props});
const ctx={exports:{},require:id=>id==="react"?{useState(v){const i=cursor++;if(!(i in state))state[i]=v;return [state[i],next=>state[i]=next]}}:
 id==="react/jsx-runtime"?{jsx,jsxs:jsx}:modules[id.split("/").pop()]};
vm.runInNewContext(compile("src/components/GearBasket.tsx"),ctx);
function render(){
 cursor=0;const nodes=[];
 function visit(node){if(Array.isArray(node))node.forEach(visit);else if(node?.props){
   if(typeof node.type==="function")return visit(node.type(node.props));
   nodes.push(node);visit(node.props.children);
 }}
 visit(ctx.exports.GearBasket({plan:sample,now}));return nodes;
}
const has=name=>render().some(n=>n.type==="span" && n.props.children?.[0]===name);
assert(has("Bow"));assert(!has("Ring"));
render().filter(n=>n.type==="button")[1].props.onClick();assert(!has("Bow"));assert(has("Ring"));
render().find(n=>n.type==="input").props.onChange({target:{value:"11"}});
assert.match(render().find(n=>n.props.role==="status").props.children,/exceed/);
assert.equal(JSON.stringify(sample),saved);
console.log("Basket strategies, 30,720 subset checks, budget exceptions and panel interactions passed");
