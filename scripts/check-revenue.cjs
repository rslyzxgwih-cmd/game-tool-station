// 仅使用模拟统计队列、虚构读数及本地周报，不发送请求。
const fs=require("node:fs"),vm=require("node:vm"),ts=require("typescript"),assert=require("node:assert/strict");
const read=file=>fs.readFileSync(file,"utf8");
const markup=read("ops/revenue.html");
const script=markup.split("<script>")[1].split("</script>")[0];
new vm.Script(script);
const report=vm.runInNewContext(script.split("const el=id=>")[0]+";({extract,numberValue,rate,analysisOf})");
assert.equal(report.extract('事件名称,事件次数\nlag_check_complete,"1,250"\naffiliate_click\t9').lag_check_complete,1250);
assert.equal(report.extract("affiliate_click\t0").affiliate_click,0);
assert.throws(()=>report.extract("affiliate_click,1\naffiliate_click,2"));
assert.throws(()=>report.extract("not_known,123"));
assert.equal(report.numberValue(""),null);
assert.equal(report.numberValue("0.05",true),0.05);
assert.throws(()=>report.numberValue("1.001",true));
assert.equal(report.rate(0,10),"0.0%");
assert.equal(report.rate(1,0),"—");
assert.equal(report.rate(null,10),"—");
assert(report.analysisOf({clicks:0,affiliate_click:2}).some(s=>s.includes("核对时区")));
assert(!markup.includes("https:"));
const compile=file=>ts.transpileModule(read(file),{compilerOptions:{
  module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022
}}).outputText;
function lib(file){
  const ctx={exports:{}};
  vm.runInNewContext(compile("src/lib/"+file+".ts"),ctx);
  return ctx.exports;
}
const {compareRoutes}=lib("routeComparison");
assert.equal(compareRoutes(["40","30","5","0"]).ping,-10);
assert.equal(compareRoutes(["40","30","5","0"]).spikes,-5);
assert.match(compareRoutes(["40","45","5","0"]).verdict,/Mixed/);
assert.match(compareRoutes(["40","45","0","0"]).verdict,/No improvement/);
assert.match(compareRoutes(["40","40","0","0"]).verdict,/No change/);
for(const n of ["","-1","1e2","0.5","100000"])assert.equal(compareRoutes([n,"45","5","1"]),null);
const jsx=(type,props)=>({type,props});
const lag=lib("lag");
function simulate(enabled){
  let answers=["","",""],mounted=false,idx=0;
  const refs=[],queue=[],window=enabled?{lagEntry:{placement:"planner",until:Date.now()+5000},gtag:(...args)=>queue.push(args)}:{};
  const react={useEffect:fn=>{if(!mounted){fn()?.();fn();mounted=true}},
    useState:()=>[answers,a=>answers=a],useRef:v=>refs[idx++]??={current:v}};
  const ctx={exports:{},window,require:id=>id==="react"?react:id==="react/jsx-runtime"?{jsx,jsxs:jsx}:id==="@/lib/lag"?lag:{}};
  vm.runInNewContext(compile("src/components/LagCheck.tsx"),ctx);
  function render(){
    idx=0;
    const nodes=[];
    function walk(n){if(Array.isArray(n))n.forEach(walk);else if(n?.props){nodes.push(n);walk(n.props.children);}}
    walk(ctx.exports.LagCheck());return nodes;
  }
  const pick=i=>render().filter(n=>n.type==="input")[i].props.onChange();
  pick(0);pick(4);pick(6);
  assert(render().some(n=>n.props.href?.includes("/refer/")));
  const compare=render().find(n=>n.props.onComplete);
  compare.props.onComplete();compare.props.onComplete();
  pick(3);
  assert(!render().some(n=>n.props.href));
  pick(4);pick(6);
  render().find(n=>n.type==="button").props.onClick();
  pick(1);pick(3);
  assert.deepEqual(queue.map(a=>a[1]),enabled?["lag_check_start","lag_check_complete","lag_route_ready","lag_comparison_done","lag_check_start","lag_check_complete"]:[]);
  for(const e of queue){
    assert.equal(e[2].entry_placement,"planner");
    assert.deepEqual(Object.keys(e[2]).sort(),["entry_placement","partner","tool"]);
  }
}
simulate(true);simulate(false);
console.log("Referral stages, repeat answers, consent off, comparison, CSV and revenue maths passed");
