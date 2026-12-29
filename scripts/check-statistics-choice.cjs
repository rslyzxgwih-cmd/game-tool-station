// 只模拟本地同意状态，不加载真实 GA4 或访问联盟链接。
const fs=require("node:fs"),vm=require("node:vm"),ts=require("typescript"),assert=require("node:assert/strict");
const code=ts.transpileModule(fs.readFileSync("src/components/StatisticsChoice.tsx","utf8"),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}
}).outputText;
function visit(saved,blocked=false,ads=null){
 const state=[],removed=[];
 let cursor=0,boot=true,reloads=0,storage;
 const hooks={
  useState(initial){const i=cursor++;if(boot)state[i]=initial;return [state[i],v=>state[i]=v]},
  useEffect(fn){if(boot)fn()}
 };
 const jsx=(type,props)=>({type,props});
 const ctx={exports:{},location:{hostname:"www.example.org",reload(){reloads++}},
  localStorage:{getItem(k){if(blocked)throw Error();return k==="poe2-adsterra-v1"?ads:saved},setItem(k,v){if(blocked)throw Error();if(k==="poe2-adsterra-v1")ads=v;else saved=v}},
  Event:class{},window:{dispatchEvent(){},addEventListener(k,fn){if(k==="storage")storage=fn}},
  document:{get cookie(){return "_ga=1; _ga_TEST=2; other=3"},set cookie(v){removed.push(v)}},
  require(id){return id==="react"?hooks:id==="react/jsx-runtime"?{jsx,jsxs:jsx}:id==="./adPreference"?pref.exports:{GoogleAnalytics:"GA4"}}
 };
 const pref={...ctx,exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/components/adPreference.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,pref);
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
 return {ads:pref.exports.readAdPreference,open:()=>!!render()[2],active,click,removed,storage,saved:()=>saved,reloads:()=>reloads};
}
for(const initial of [null,"deny","invalid"])assert(!visit(initial).active());
const denied=visit(null);denied.click("Reject all");assert(!denied.active());assert.equal(denied.saved(),"deny");
const v=visit(null);v.click("Analytics only");assert(v.active());assert(visit(v.saved()).active());
v.click("Cookie settings");v.click("Reject all");assert.equal(v.reloads(),1);assert.equal(v.saved(),"deny");
assert(v.removed.some(x=>x.startsWith("_ga_TEST=")));assert(!v.removed.some(x=>x.includes("other=")));
const blocked=visit(null,true);blocked.click("Analytics only");assert(blocked.active());assert(!visit(null,true).active());
v.storage({key:"other"});assert.equal(v.reloads(),1);v.storage({key:"poe2-analytics-v1"});assert.equal(v.reloads(),2);
console.log("Analytics consent, denial, revocation, storage failure and cross-tab sync passed");

const legacy=visit("allow");assert(legacy.active());assert(legacy.open());assert.equal(legacy.ads(),null);
legacy.click("Ads only");assert.equal(legacy.ads(),"allow");assert.equal(legacy.saved(),"deny");
const returning=visit("deny",false,"allow");assert(!returning.open());assert(!returning.active());
returning.click("Cookie settings");returning.click("Reject all");assert.equal(returning.ads(),"deny");
const all=visit(null);all.click("Allow all");assert(all.active());assert.equal(all.ads(),"allow");
all.click("Cookie settings");all.click("Analytics only");assert(all.active());assert.equal(all.ads(),"deny");
all.storage({key:"poe2-adsterra-v1"});assert.equal(all.reloads(),1);
const session=visit(null,true);session.click("Ads only");assert.equal(session.ads(),"allow");assert(!session.active());

const dismissed=visit(null);dismissed.click("Close");assert(!dismissed.open());assert(!dismissed.active());assert.equal(dismissed.saved(),null);assert.equal(dismissed.ads(),null);
dismissed.click("Cookie settings");assert(dismissed.open());
