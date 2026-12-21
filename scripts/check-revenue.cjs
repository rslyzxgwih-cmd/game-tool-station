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
  const ctx={exports:{},window,require:id=>id==="./RouteHistory"?{useRouteHistory:()=>({runs:[]})}:id==="react"?react:id==="react/jsx-runtime"?{jsx,jsxs:jsx}:id==="@/lib/lag"?lag:{}};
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
// 模拟浏览器存储和刷新，不写入用户数据。
{
  let raw=null,clock=1000,runs,error,refresh;
  const storage={
    getItem:()=>raw,
    setItem:(key,value)=>{assert.equal(key,"poe2-route-runs-v1");raw=value;},
    removeItem:()=>{raw=null;}
  };
  const hooks={
    useEffect:fn=>fn(),
    useState:v=>[v,Array.isArray(v)?x=>runs=x:x=>error=x]
  };
  const context={exports:{},localStorage:storage,Date:{now:()=>++clock},
    window:{addEventListener:(name,cb)=>{refresh=cb}},
    require:id=>id==="react"?hooks:id==="react/jsx-runtime"?{jsx,jsxs:jsx}:{compareRoutes}};
  vm.runInNewContext(compile("src/components/RouteHistory.tsx"),context);
  const {update}=context.exports.useRouteHistory();
  assert.equal(update(["","1","2","3"]),false);
  assert.equal(raw,null);
  for(let i=0;i<12;i++)update(["050","40","3",String(i)]);
  assert.equal(runs.length,10);
  assert.equal(runs[0].fields[0],"50");
  assert.equal(runs[9].fields[3],"2");
  runs=[];
  refresh();
  assert.equal(runs.length,10);
  for(const run of runs)update(run.time);
  assert.equal(raw,null);
  raw="broken";
  assert.equal(update(["9","8","1","1"]),false);
  assert.equal(raw,"broken");
  storage.getItem=()=>{throw Error("blocked")};
  refresh();
  assert.match(error,/Cannot read/);
  raw=null;
  storage.getItem=()=>raw;
  storage.setItem=()=>{throw Error("quota")};
  assert.equal(update(["1","2","3","4"]),false);
  assert.equal(runs.length,0);
  console.log("Route history persistence, limits, deletion and storage errors passed");
}

assert.equal(report.extract("upgrade_suggest,20\nupgrade_pick_done,4\nupgrade_target_add,18").upgrade_suggest,20);
assert(report.analysisOf({pick_users:2,partner_users:3}).some(note=>note.includes("去重")));
assert.equal(report.rate(0,null),"—");
assert.equal(report.extract("gear_value_open,8").gear_value_open,8);
assert.equal(report.extract("gear_rank_open,3").gear_rank_open,3);
assert.equal(report.extract("gear_plan_save,7\ngear_plan_restore,3").gear_plan_restore,3);
assert.equal(report.extract("gear_prices_open,5").gear_prices_open,5);
assert.equal(report.extract("gear_price_target_save,4\ngear_price_targets_open,2").gear_price_targets_open,2);
assert.equal(report.extract("character_dashboard_open,2").character_dashboard_open,2);
assert.equal(report.extract("home_character_resume,3").home_character_resume,3);

assert.equal(report.extract("guide_tool_view,20\nweapon_dps_compare,3").weapon_dps_compare,3);
assert.equal(report.rate(7,100),"7.0%");
assert(report.analysisOf({page_view:2,session_start:3}).some(s=>s.includes("会话开始")));
assert(report.analysisOf({affiliate_click:1}).some(s=>s.includes("推广曝光未知")));

assert.equal(report.extract("guide_weapon_arrive,4\nguide_weapon_compare,2").guide_weapon_compare,2);
assert(report.analysisOf({guide_weapon_arrive:3,guide_weapon_compare:0}).some(s=>s.includes("双武器对比")));
