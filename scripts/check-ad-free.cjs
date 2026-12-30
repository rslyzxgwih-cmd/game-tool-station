// 模拟会员状态，验证过期、登出和异步响应乱序。不连接账号服务。
const fs=require("node:fs"),vm=require("node:vm"),ts=require("typescript"),assert=require("node:assert/strict");
const code=ts.transpileModule(fs.readFileSync("src/components/AdFreeGate.tsx","utf8"),{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}
}).outputText;
let visible=false,cleanup,timer;
const events=new Map(),pending=[];
const hooks={useState:()=>[visible,v=>visible=v],useEffect:fn=>{if(!cleanup)cleanup=fn()}};
const ctx={exports:{},AbortSignal,require:()=>hooks,clearTimeout:()=>timer=null,
  window:{addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name),
    setTimeout:(fn,ms)=>{assert(ms>0&&ms<=2147483647);timer=fn;return 1}},
  fetch:(url,init)=>new Promise(resolve=>{
    assert.equal(url,"/api/account");assert.equal(init.body,'{"action":"adFree"}');
    pending.push(until=>resolve({ok:true,json:async()=>({until})}));
  })};
vm.runInNewContext(code,ctx);
const render=()=>ctx.exports.AdFreeGate({children:"ad"});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
  assert.equal(render(),null);
  pending.shift()(Date.now()+30*86400000);await flush();
  assert.equal(render(),null);
  timer();pending.shift()(Date.now()-1);await flush();assert.equal(render(),"ad");
  events.get("focus")();events.get("gear-membership")();
  pending.pop()(Date.now()+60000);await flush();
  pending.shift()(0);await flush();assert.equal(render(),null);
  events.get("gear-membership")();pending.shift()(0);await flush();
  assert.equal(render(),"ad");
  cleanup();assert.equal(events.size,0);assert.equal(timer,null);
  console.log("Ad-free gate PASS");
})().catch(e=>{console.error(e);process.exitCode=1});
