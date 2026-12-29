// 仅使用模拟统计队列、虚构读数及本地周报，不发送请求。
const fs=require("node:fs"),vm=require("node:vm"),ts=require("typescript"),assert=require("node:assert/strict");
const read=file=>fs.readFileSync(file,"utf8");
const markup=read("ops/revenue.html");
const script=markup.split("<script>")[1].split("</script>")[0];
new vm.Script(script);
const estimate=vm.runInNewContext(script.split("const el=id=>")[0]+";bannerEstimate");
assert.match(estimate("10000","0.50","10"),/USD 5\.00.*20000.*还差 10000/);
assert.match(estimate("0","3","1"),/需要 334 次/);
assert.match(estimate("1000","0","1"),/无法达到目标/);
assert.match(estimate("","2","10"),/填入/);
assert.match(estimate("1000","1.01","1"),/还差 0 次/);
for(const invalid of ["-1","1.2","1e2","NaN"])assert.throws(()=>estimate(invalid,"2",""));
assert.throws(()=>estimate("10","1.234",""));
const report=vm.runInNewContext(script.split("const el=id=>")[0]+";({extract,numberValue,rate,analysisOf,weaponRate,weaponWindow})");
const three=report.extract("事件名称,事件次数,总用户数\nsession_start,261,251\npage_view,131,38");
assert.deepEqual({...three},{session_start:261,page_view:131,pageview_users:38});
assert.equal(report.extract('Event name,Event count,Total users\npage_view,"1,200",100').pageview_users,100);
assert.equal(report.extract("Event name\tEvent count\tTotal users\npage_view\t0\t0").pageview_users,0);
assert.equal(report.extract("Event name,Event count,Total users\npage_view,4,").pageview_users,undefined);
assert.throws(()=>report.extract("page_view,131,100"));
assert.throws(()=>report.extract("事件名称,事件次数,活跃用户数\npage_view,131,100"));
assert.throws(()=>report.extract("事件名称,事件次数,总用户数\npage_view,1,3"));
assert.throws(()=>report.extract("page_view,2\naffiliate_click,1,100"));
const charts=vm.runInNewContext(script.split("const el=id=>")[0]+";({fourWeeks,deltaText,trendValue,overviewGroups,keys})");
assert(report.analysisOf({active_users:124,page_view:72}).some(s=>s.includes("少于活跃用户")));
assert(!report.analysisOf({active_users:124}).some(s=>s.includes("少于活跃用户")));
assert(report.analysisOf({search_clicks:20,page_view:0}).some(s=>s.includes("搜索有点击")));
assert(report.analysisOf({ad_clicks:1,ad_impressions:0}).some(s=>s.includes("展示为零")));
for(const [data,expected] of [
  [{page_view:10},"展示未知"],[{page_view:10,ad_impressions:0},"展示为零"],
  [{ad_impressions:10,estimated:0},"预估收入为零"],[{estimated:1,ad_paid:0},"广告预估收入"],
  [{affiliate_click:1},"平台点击未知"],[{clicks:1,orders:0},"核准首订为零"],
  [{orders:1,commission:0},"佣金为零"],[{commission:5,paid:0},"本周未到账"],
  [{commission:5},"实际到账未知"],[{partner_click:1},"核准转化未知"],
  [{partner_orders:1,partner_paid:0},"攻略联盟已有核准转化"]
])assert(report.analysisOf(data).some(s=>s.includes(expected)),expected);
assert(!report.analysisOf({page_view:10,affiliate_click:1,commission:1}).some(s=>s.includes("为零")||s.includes("未到账")));
assert(!report.analysisOf({commission:5,paid:5,orders:1}).some(s=>s.includes("到账")));
assert.equal(charts.trendValue({ad_clicks:2,ad_impressions:100},"ad_clicks","ad_impressions"),"2.0%");
const anchor={week:"2027-01-04",currency:"USD",paid:0,search_clicks:5,search_impressions:100};
const prior={...anchor,week:"2026-12-21",paid:2};
const series=charts.fourWeeks([anchor,prior,{...prior,currency:"EUR",week:"2026-12-28"}],anchor);
assert.deepEqual(Array.from(series,w=>w.week),["2026-12-14","2026-12-21","2026-12-28","2027-01-04"]);
assert.equal(series[1].data,prior);
assert.equal(series[2].data,undefined);
assert.equal(charts.trendValue(series[2].data,"paid"),"—");
assert.equal(charts.trendValue(anchor,"paid"),"0.00");
assert.equal(charts.trendValue(anchor,"search_clicks","search_impressions"),"5.0%");
assert.equal(charts.trendValue({...anchor,search_impressions:0},"search_clicks","search_impressions"),"—");
assert.equal(charts.deltaText(0.3,0.1,true),"较上周 +0.20");
assert.equal(charts.deltaText(0,0,false),"与上周持平");
assert.equal(charts.deltaText(0,3,false),"较上周 -3");
assert.match(charts.deltaText(5,null,false),/缺数据/);
const coverage=charts.overviewGroups["搜索与访问"].find(([label])=>label==="浏览用户覆盖率");
assert(coverage);
for(const [pageview_users,total_users,expected] of [[38,251,"15.1%"],[0,251,"0.0%"],[null,251,"—"],[0,0,"—"],[38,null,"—"]]){
  assert.equal(charts.trendValue({pageview_users,total_users},...coverage.slice(1)),expected);
}
for(const rows of Object.values(charts.overviewGroups)){
  for(const [,key,den] of rows)assert(charts.keys.includes(key)&&(!den||charts.keys.includes(den)));
}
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
function simulate(enabled,guide,promotion){
  let resumed=null,draft=null,answers=["","",""],mounted=false,idx=0;
  const refs=[],queue=[],window=enabled?{lagEntry:{placement:guide?"skills":"planner",guide,until:Date.now()+5000},gtag:(...args)=>queue.push(args)}:{};
  const react={useEffect:fn=>{if(!mounted){fn()?.();fn();mounted=true}},
    useState:v=>v===null?[resumed,a=>resumed=a]:[answers,a=>answers=a],useRef:v=>refs[idx++]??={current:v}};
  const ctx={exports:{},window,require:id=>id==="./useRouteBaseline"?{useRouteBaseline:()=>({draft})}:id==="./RouteHistory"?{useRouteHistory:()=>({runs:[]})}:id==="react"?react:id==="react/jsx-runtime"?{jsx,jsxs:jsx}:id==="@/lib/lag"?lag:{}};
  vm.runInNewContext(compile("src/components/LagCheck.tsx"),ctx);
  function render(){
    idx=0;
    const nodes=[];
    function walk(n){if(Array.isArray(n))n.forEach(walk);else if(n?.props){nodes.push(n);walk(n.props.children);}}
    walk(ctx.exports.LagCheck({promotion}));return nodes;
  }
  draft={time:123456,ping:"84",spikes:"0"};
  render().find(n=>n.props.children==="Resume comparison").props.onClick();
  const resumedNode=render().find(n=>n.props.onComplete);
  assert.deepEqual(Array.from(resumedNode.props.initial),["84","","0",""]);
  assert(!render().some(n=>n.props.href));
  assert.equal(queue.length,0);
  render().find(n=>n.props.children==="Back to lag check").props.onClick();
  draft=null;
  const pick=i=>render().filter(n=>n.type==="input")[i].props.onChange();
  const shortcut=()=>render().find(n=>n.props.children==="Yes, all of that matches. Compare routes");
  assert(!render().some(n=>n.props.href));
  if(promotion){
    shortcut().props.onClick();
    assert.deepEqual(Array.from(answers),["yes","no","yes"]);
  }else{
    pick(0);assert(!shortcut());pick(4);pick(6);
  }
  assert(!shortcut());
  assert.equal(render().some(n=>n.props.href?.includes("/refer/")), !["off","invalid"].includes(promotion));
  const compare=render().find(n=>n.props.onComplete);
  compare.props.onBaseline();compare.props.onBaseline();
  compare.props.onComplete();compare.props.onComplete();
  compare.props.onSaved();compare.props.onSaved();
  pick(3);
  assert(!render().some(n=>n.props.href));
  pick(4);pick(6);
  render().find(n=>n.type==="button").props.onClick();
  pick(1);pick(3);
  assert.deepEqual(queue.map(a=>a[1]),enabled?["lag_check_start","lag_check_complete","lag_route_ready","lag_baseline_ready","lag_comparison_done","lag_comparison_saved","lag_check_start","lag_check_complete"]:[]);
  for(const e of queue){
    assert.equal(e[2].entry_placement,guide?"skills":"planner");
    assert.equal(e[2].entry_guide,guide);
    assert.deepEqual(Object.keys(e[2]).sort(),[...(guide?["entry_guide"]:[]),"entry_placement","partner","tool"]);
  }
}
simulate(true);simulate(true,"/skills/ice-nova");simulate(false);
for(const mode of ["route","baseline","off","invalid"])simulate(true,undefined,mode);
// 按页面输入顺序录入，核对保存格式、失败重试与推广入口可见性。
{
  const state=[],stages=[];
  let cursor=0,canSave=false;
  const react={useState:value=>{
    const i=cursor++;
    if(!(i in state))state[i]=value;
    return [state[i],v=>state[i]=v];
  }};
  const context={exports:{},require:id=>id==="react"?react:id==="react/jsx-runtime"?{jsx,jsxs:jsx}:lib("routeComparison")};
  vm.runInNewContext(compile("src/components/RouteComparison.tsx"),context);
  const history={runs:[],update:fields=>{
    assert.deepEqual(Array.from(fields),["60","35","4","0"]);
    return canSave?42:false;
  }};
  function render(){
    cursor=0;
    const nodes=[];
    function walk(n){if(Array.isArray(n))n.forEach(walk);else if(n?.props){nodes.push(n);walk(n.props.children);}}
    walk(context.exports.RouteComparison({history,baseline:{},requireBaseline:true,children:jsx("aside",{}),
      onBaseline:()=>stages.push("baseline"),onComplete:()=>stages.push("complete"),onSaved:()=>stages.push("saved")}));
    return nodes;
  }
  const input=(label,value)=>render().find(n=>n.props["aria-label"]===label).props.onChange({target:{value}});
  input("Without Ping (ms)","60");input("Without Spikes","-1");
  assert.equal(stages.length,0);
  assert(!render().some(n=>n.type==="aside"));
  input("Without Spikes","4");input("With Ping (ms)","35");
  assert(render().some(n=>n.type==="aside"));
  input("With Spikes","0");
  assert(!render().some(n=>n.type==="aside"));
  const save=()=>render().find(n=>n.props.children==="Save comparison").props.onClick();
  save();assert.deepEqual(stages,["baseline","complete"]);
  canSave=true;save();
  assert.deepEqual(stages,["baseline","complete","saved"]);
  render().find(n=>n.props.children==="Clear readings").props.onClick();
  assert(!render().some(n=>n.type==="aside"));
}
assert.equal(report.extract("lag_baseline_ready,4\nlag_comparison_saved,2").lag_comparison_saved,2);
assert(report.analysisOf({lag_baseline_ready:3,lag_comparison_done:0}).some(s=>s.includes("第二次对比")));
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

const weaponStats=report.extract("Event name,Event count,Total users\nweapon_comparison_save,16,9\nweapon_comparison_restore,12,6");
assert.equal(weaponStats.weapon_save_users,9);
assert.equal(weaponStats.weapon_restore_users,6);
assert.equal(weaponStats.weapon_day7_users,undefined);
assert.equal(report.extract("weapon_comparison_restore,12").weapon_restore_users,undefined);
const baseWeaponWeek={...weaponStats,weapon_prior_users:8};
for(const [count,expected] of [[null,"—"],[0,"0.0%"],[2,"25.0%"],[7,"—"]]){
 const week={...baseWeaponWeek,weapon_day7_users:count};
 assert.equal(report.weaponRate(week),expected);
 assert.equal(charts.trendValue(week,"weapon_day7_users","weapon_prior_users"),expected);
}
assert.equal(report.weaponRate({weapon_prior_users:0,weapon_day7_users:0}),"—");
assert.match(report.weaponWindow("2027-01-04"),/2026-12-28 至 2027-01-03.*2027-01-04 至 2027-01-10/);
assert(report.analysisOf(baseWeaponWeek).some(s=>s.includes("第 7 天")));

assert.equal(report.extract("guide_banner_page,5\nguide_banner_visible,2").guide_banner_visible,2);
assert(report.analysisOf({guide_banner_page:4,guide_banner_visible:2,guide_frame_loaded:0}).some(x=>x.includes("可见但未记录加载")));
assert(!report.analysisOf({guide_banner_page:4}).some(x=>x.includes("没有可见记录")));
