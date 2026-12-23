// 仅用模拟报价验证跨通货换算，不读写玩家存档。
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm"),ts=require("typescript");
const modules={};
for(const name of ["weaponDps","weaponShelf","upgradePlan","gearExchange"]){
 const ctx={exports:{},require:id=>modules[id.slice(2)]};
 vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/lib/"+name+".ts","utf8"),{
   compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
 }).outputText,ctx);
 modules[name]=ctx.exports;
}
const {exchange,readValue}=modules.gearExchange;
const [ex,div,chaos]=modules.weaponShelf.currencies;
const day=86400000,now=day*10;
const rates={[div]:"100",[chaos]:"2.5"};
const row=(name,unit,amount,bought=false)=>({name,unit,amount,bought,quotes:[{amount,at:now-day*7}]});
const plan={budgets:{[ex]:"4"},items:[row("Bow",div,"1.25"),row("Ring",chaos,"0.4"),row("Boots",ex,"0.75"),row("Paid",div,"50",true),row("Free",chaos,"0")]};
const snapshot=JSON.stringify(plan);
const result=exchange(plan,rates,ex,now);
assert.equal(result.total,"126.75");
assert.equal(result.rows.map(r=>r.item.name).join(","),"Free,Boots,Ring,Bow");
assert(result.rows.every(r=>r.due));
assert.equal(exchange(plan,rates,div,now).total,"1.2675");
assert.equal(exchange(plan,rates,chaos,now).total,"50.7");
assert.equal(exchange(plan,{},ex,now).missing,2);
assert.equal(exchange(plan,{},ex,now).total,null);
const unset=exchange(plan,{},div,now);
assert.equal(unset.convert(row("A",div,"2")).label,"2");
assert.equal(unset.convert(row("A",chaos,"0")).label,"0");
assert.equal(unset.convert(row("A",ex,"2")).value,null);
assert.equal(exchange({items:[row("?",ex,"")]},rates,ex,now).total,null);
assert.equal(exchange({items:[]},rates,ex,now).total,null);
assert.equal(exchange({items:[row("x",ex,"0")]},rates,div,now).total,"0");
for(const v of ["","-1","0","1e2","0.00001","Infinity","1,200","1000000000"])assert.equal(readValue(v,true),null);
const thirds=exchange({items:["A","B","C"].map(n=>row(n,ex,"1"))},{[div]:"3"},div,now);
assert.equal(thirds.rows[0].label,"0.3333");
assert.equal(thirds.total,"1");
assert.equal(thirds.convert(row("A",ex,"0.0001")).label,"<0.0001");
assert.equal(exchange(plan,{[div]:"999999999.9999"},ex,now).convert(row("A",div,"999999999.9999")).label,"999,999,999,999,800,000");
assert.equal(JSON.stringify(plan),snapshot);
console.log("Gear exchange: 3 currencies, exact totals, missing rates, zero, limits, age and plan isolation passed");
// 模拟输入、切换通货与清空操作，确保界面和清单使用同一组汇率。
const state=[];
let cursor=0;
modules.RateHistory={RateHistory:"rate-history"};
const jsx=(type,props)=>({type,props});
const context={exports:{},require:id=>{
 if(id==="react/jsx-runtime")return {jsx,jsxs:jsx};
 if(id==="react")return {useState(initial){const i=cursor++;if(!(i in state))state[i]=initial;return [state[i],value=>state[i]=value]}};
 return modules[id.split("/").pop()];
}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/components/GearExchange.tsx","utf8"),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}
}).outputText,context);
function render(){
 cursor=0;
 const nodes=[];
 function visit(node){if(Array.isArray(node))node.forEach(visit);else if(node?.props){nodes.push(node);visit(node.props.children)}}
 visit(context.exports.GearExchange({plan,now}));
 return nodes;
}
const enter=(index,value)=>render().filter(n=>n.type==="input")[index].props.onChange({target:{value}});
const click=label=>render().find(n=>n.type==="button"&&n.props.children===label).props.onClick();
const output=()=>render().find(n=>n.type==="output").props.children;
const historyProps=()=>render().find(n=>n.type==="rate-history").props;
historyProps().restore({[div]:"123"});
assert.equal(historyProps().rates[div],"123");
click("Clear rates and amount");
enter(2,"1.5");
assert.match(output(),/Set rate/);
enter(0,"100");enter(1,"2.5");
assert.equal(output(),"≈ 150 Exalted Orb");
assert(render().some(n=>n.props.role==="status"&&n.props.children.includes("126.75")));
click("Swap currencies");assert.equal(output(),"≈ 0.015 Divine Orb");
click("Clear rates and amount");assert(render().filter(n=>n.type==="input").every(n=>n.props.value===""));
assert.equal(JSON.stringify(plan),snapshot);
console.log("Gear exchange panel: entry, plan total, swap and reset passed");
