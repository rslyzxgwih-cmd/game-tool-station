const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm"),ts=require("typescript");
const modules={};
function compile(file){
 return ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{
   module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX
 }}).outputText;
}
for(const name of ["weaponDps","weaponShelf","upgradePlan","gearExchange","rateHistory"]){
 const ctx={exports:{},require:id=>modules[id.slice(2)]};
 vm.runInNewContext(compile("src/lib/"+name+".ts"),ctx);
 modules[name]=ctx.exports;
}
const {freshDrops,recordQuote}=modules.upgradePlan;
const {rateKey,rateChange,saveRates,loadRates,removeRate,cleanRates}=modules.rateHistory;
const [ex,div,chaos]=modules.weaponShelf.currencies;
let raw=null;
const storage={
 getItem(k){assert.equal(k,rateKey);return raw},
 setItem(k,v){assert.equal(k,rateKey);raw=v},
 removeItem(k){assert.equal(k,rateKey);raw=null}
};
assert.equal(loadRates(storage).length,0);
for(const r of [{},{[div]:"0"},{[div]:"-1"},{[div]:"1.12345"},{[div]:"3",[chaos]:"bad"},{[div]:2},null])assert.equal(cleanRates(r),null);
for(let i=1;i<=8;i++)saveRates(storage,{[div]:String(i),[chaos]:"",note:"private"},i);
assert.equal(loadRates(storage).map(r=>r.at).join(","),"8,7,6,5,4,3");
assert(!raw.includes("private"));
assert.throws(()=>saveRates(storage,{[div]:"1"},8));
assert.equal(rateChange("125","100"),"Up 25%");
assert.equal(rateChange("100","125"),"Down 20%");
assert.equal(rateChange("100","100.00"),"Unchanged");
assert.equal(rateChange("0.0001"),"");
assert.equal(rateChange("1","0"),"");
assert.equal(rateChange("100.0001","100"),"Up <0.01%");
for(const row of loadRates(storage))removeRate(storage,row.at);
assert.equal(raw,null);
for(const bad of ["broken","null","[{}]",JSON.stringify([{at:1,rates:{[div]:"0"}}])]){
 raw=bad;assert.throws(()=>saveRates(storage,{[div]:"1"},99));assert.equal(raw,bad);
}
const week=7*86400000,now=week*3;
const prior=recordQuote(undefined,{name:"Bow",amount:"2",unit:div,bought:false},now-week);
const quote=(amount,unit=div,at=now)=>recordQuote(prior,{...prior,amount,unit},at,true);
const rows=[quote("1.5"),quote("1",ex),quote("2"),quote("3"),quote("1",div,now-week),{...quote("1"),bought:true},quote("1",div,now+1)];
const drops=freshDrops({items:rows,budgets:{}},now);
assert.equal(drops.length,1);assert.equal(drops[0],rows[0]);
assert.equal(freshDrops({items:[quote("0",div,now-week+1)]},now).length,1);
// 验证组件重载后不自动改写玩家输入，恢复覆盖要确认。
raw=null;
let state=[],cursor=0,boot=true,allowed=false,rates={[div]:"50"},refresh;
const react={useState(v){const i=cursor++;if(boot)state[i]=v;return [state[i],value=>state[i]=value]},
 useEffect(fn){if(boot)fn()}};
const jsx=(type,props)=>({type,props});
let clock=now;
const ctx={exports:{},window:{addEventListener:(k,fn)=>refresh=fn},localStorage:storage,
 confirm:()=>allowed,Date:class extends Date{static now(){return ++clock}},
 require:id=>id==="react"?react:id==="react/jsx-runtime"?{jsx,jsxs:jsx}:modules.rateHistory};
vm.runInNewContext(compile("src/components/RateHistory.tsx"),ctx);
function render(){
 cursor=0;const nodes=[];
 function walk(n){if(Array.isArray(n))n.forEach(walk);else if(n?.props){nodes.push(n);walk(n.props.children)}}
 walk(ctx.exports.RateHistory({rates,now:now-1000,restore:v=>rates=v}));boot=false;return nodes;
}
const click=label=>render().find(n=>n.type==="button"&&n.props.children===label).props.onClick();
render();click("Save rates");assert.equal(loadRates(storage)[0].rates[div],"50");
assert(!render().some(n=>n.props.children===" · Recheck rates"));
clock+=week;assert(render().some(n=>n.props.children===" · Recheck rates"));
rates={[div]:"100",[chaos]:"4"};boot=true;render();click("Restore");assert.equal(rates[div],"100");
allowed=true;click("Restore");assert.equal(rates[div],"50");assert.equal(rates[chaos],undefined);
click("Delete");assert.equal(raw,null);
raw="broken";refresh({key:rateKey});assert(render().some(n=>n.props.role==="alert"));
click("Clear unreadable history");assert.equal(raw,null);
storage.setItem=()=>{throw Error("quota")};click("Save rates");assert(render().some(n=>n.props.role==="alert"));
console.log("Rate history, restoration, change math, corruption, quota and fresh drop boundaries passed");
