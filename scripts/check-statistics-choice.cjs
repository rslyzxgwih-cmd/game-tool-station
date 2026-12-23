// 只模拟本地同意状态，不加载真实 GA4 或访问联盟链接。
const fs=require("node:fs"),vm=require("node:vm"),ts=require("typescript"),assert=require("node:assert/strict");
const code=ts.transpileModule(fs.readFileSync("src/components/StatisticsChoice.tsx","utf8"),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}
}).outputText;
function visit(saved,blocked=false){
 const state=[],removed=[];
 let cursor=0,boot=true,reloads=0,storage;
 const hooks={
  useState(initial){const i=cursor++;if(boot)state[i]=initial;return [state[i],v=>state[i]=v]},
  useEffect(fn){if(boot)fn()}
 };
 const jsx=(type,props)=>({type,props});
 const ctx={exports:{},location:{hostname:"www.example.org",reload(){reloads++}},
  localStorage:{getItem(){if(blocked)throw Error();return saved},setItem(k,v){if(blocked)throw Error();saved=v}},
  window:{addEventListener(k,fn){if(k==="storage")storage=fn}},
  document:{get cookie(){return "_ga=1; _ga_TEST=2; other=3"},set cookie(v){removed.push(v)}},
  require(id){return id==="react"?hooks:id==="react/jsx-runtime"?{jsx,jsxs:jsx}:{GoogleAnalytics:"GA4"}}
 };
 vm.runInNewContext(code,ctx);
 function render(){cursor=0;const tree=ctx.exports.StatisticsChoice({measurementId:"G-TEST"});boot=false;return tree.props.children}
 function click(label){
  function find(node){
   if(!node?.props)return;
   const c=node.props.children;
   if(node.type==="button"&&c===label)return node.props.onClick;
   if(Array.isArray(c))return c.map(find).find(Boolean);
  }
  const action=render().map(find).find(Boolean);assert(action,label);action();
 }
 const active=()=>render()[0]?.type==="GA4";
 assert(!active()); // 首次渲染不提前挂载
 return {active,click,removed,storage,saved:()=>saved,reloads:()=>reloads};
}
for(const initial of [null,"deny","invalid"])assert(!visit(initial).active());
const denied=visit(null);denied.click("No analytics");assert(!denied.active());assert.equal(denied.saved(),"deny");
const v=visit(null);v.click("Allow analytics");assert(v.active());assert(visit(v.saved()).active());
v.click("Cookie settings");v.click("No analytics");assert.equal(v.reloads(),1);assert.equal(v.saved(),"deny");
assert(v.removed.some(x=>x.startsWith("_ga_TEST=")));assert(!v.removed.some(x=>x.includes("other=")));
const blocked=visit(null,true);blocked.click("Allow analytics");assert(blocked.active());assert(!visit(null,true).active());
v.storage({key:"other"});assert.equal(v.reloads(),1);v.storage({key:"poe2-analytics-v1"});assert.equal(v.reloads(),2);
console.log("Analytics consent, denial, revocation, storage failure and cross-tab sync passed");
