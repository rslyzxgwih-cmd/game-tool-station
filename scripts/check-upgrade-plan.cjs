const fs=require("node:fs"),assert=require("node:assert/strict"),ts=require("typescript");
function load(name,dependency){
  const ctx={exports:{},require:()=>dependency};
  require("node:vm").runInNewContext(ts.transpileModule(fs.readFileSync("src/lib/"+name+".ts","utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  }).outputText,ctx);
  return ctx.exports;
}
const shelf=load("weaponShelf",load("weaponDps"));
const {readPlan,savePlan,totals,listKey}=load("upgradePlan",shelf);
const [ex,div,chaos]=shelf.currencies;
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const row=(name,amount,unit=ex,bought=false)=>({name,amount,unit,bought});
const empty=readPlan(null);
const data=savePlan(storage,empty,{items:[row("Bow","0.1",ex,true),row("Boots","0.2"),row("Ring",""),row("Gloves","0"),row("Amulet","2",div)],budgets:{[ex]:"0.3",[div]:"0"}});
assert.equal(totals(data,ex).balance,0);
assert.equal(totals(data,ex).spent,0.1);
assert.equal(totals(data,ex).planned,0.2);
assert.equal(totals(data,ex).unknown,1);
assert.equal(totals(data,div).balance,-2);
assert.equal(totals(data,chaos).balance,null);
assert.throws(()=>savePlan(storage,empty,empty));
for(const bad of [row(" bow ","1"),row("Other","-1"),row("Other","1","gold"),row("Other","1",ex,1),row("","2")])
  assert.throws(()=>savePlan(storage,data,{...data,items:[...data.items,bad]}));
assert.throws(()=>savePlan(storage,data,{...data,budgets:{[ex]:"1.00001"}}));
assert.throws(()=>savePlan(storage,data,{...data,items:Array.from({length:51},(_,i)=>row(String(i),"1"))}));
assert.deepEqual(readPlan(store.get(listKey)),data);
const bought=savePlan(storage,data,{...data,items:data.items.map(i=>({...i,bought:true}))});
assert.equal(totals(bought,ex).spent,0.3);
assert.equal(totals(bought,ex).planned,0);
store.set(listKey,"broken");
assert.throws(()=>savePlan(storage,bought,empty));
assert.equal(store.get(listKey),"broken");
console.log("Gear shopping list checks passed");
