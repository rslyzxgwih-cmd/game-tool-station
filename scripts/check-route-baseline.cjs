// 离线检查基准读数保存、重载、冲突及异常，不发送统计。
const fs=require("node:fs"),vm=require("node:vm"),ts=require("typescript"),assert=require("node:assert/strict");
const compile=file=>ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{
  module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022
}}).outputText;
const lib={exports:{}};
vm.runInNewContext(compile("src/lib/routeComparison.ts"),lib);
const key="poe2-route-baseline-v1";
let raw=null,allow=false,blocked=false;
const storage={
 getItem(k){assert.equal(k,key);if(blocked)throw Error();return raw},
 setItem(k,v){assert.equal(k,key);if(blocked)throw Error();raw=v},
 removeItem(k){assert.equal(k,key);if(blocked)throw Error();raw=null}
};
const code=compile("src/components/useRouteBaseline.ts");
function openTab(){
 const state=[];
 let idx=0,init=true,refresh,cleanup;
 const react={
  useState(v){const i=idx++;if(init)state[i]=v;return [state[i],next=>state[i]=next]},
  useEffect(fn){if(init)cleanup=fn()}
 };
 const ctx={exports:{},localStorage:storage,require:id=>id==="react"?react:lib.exports,window:{
   confirm:()=>allow,
   addEventListener:(type,fn)=>{assert.equal(type,"storage");refresh=fn},
   removeEventListener:(type,fn)=>{assert.equal(refresh,fn);refresh=null}
 }};
 vm.runInNewContext(code,ctx);
 function render(){idx=0;return ctx.exports.useRouteBaseline()}
 render();init=false;
 return {render,sync:k=>refresh({key:k}),close:cleanup};
}
const a=openTab(),b=openTab();
for(const bad of ["", "1.2","100000","-1"])a.render().save([bad,"","0",""]);
assert.equal(raw,null);
a.render().save([" 59 ","29","0","3"]);
const saved=JSON.parse(raw);
assert.deepEqual(saved,{time:saved.time,ping:"59",spikes:"0"});
assert.equal(openTab().render().draft.ping,"59");
b.sync("other");assert.equal(b.render().draft,null);
b.sync(key);assert.equal(b.render().draft.spikes,"0");
a.render().save(["91","","2",""]);assert.equal(JSON.parse(raw).ping,"59");
allow=true;a.render().save(["91","","2",""]);assert.equal(a.render().draft.ping,"91");
blocked=true;a.render().remove();assert(a.render().error);assert(raw);
assert(openTab().render().error);
blocked=false;a.render().remove();b.sync(null);assert.equal(b.render().draft,null);
for(const bad of ["broken","null",'{"ping":"30","spikes":0,"time":100}','{"ping":"30","spikes":"0","time":-1}']){
 raw=bad;b.sync(key);assert(b.render().error);assert.equal(b.render().draft,null);
 b.render().save(["40","","5",""]);assert.equal(raw,bad);
 b.render().remove();assert.equal(raw,null);assert.equal(b.render().error,"");
}
a.close();b.close();
console.log("Route baseline validation, local save, reload, replacement, deletion and cross-tab sync passed");

const med=lib.exports.routeMedians;
const samples=[["10","9","1","2"],["70","60","4","1"],["25","90","2","2"]];
const original=JSON.stringify(samples);
assert.equal(med([]),null);
assert.equal(med(samples.slice(0,1)),null);
assert.equal(med([...samples,["1","","0","0"]]),null);
assert.equal(med(samples).ping,-1);
assert.equal(med(samples).spikes,0);
assert.equal(med(samples.slice(0,2)).ping,-5.5);
assert.equal(med(samples.slice(0,2)).spikes,-1);
assert.equal(JSON.stringify(samples),original);
console.log("Paired median deltas and invalid samples passed");
