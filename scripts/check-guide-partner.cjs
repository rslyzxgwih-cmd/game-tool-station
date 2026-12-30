// 离线渲染合作位，无网络请求。
const fs=require("node:fs"),ts=require("typescript"),vm=require("node:vm"),assert=require("node:assert/strict");
const code=ts.transpileModule(fs.readFileSync("src/components/GuidePartner.tsx","utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
}).outputText;
const jsx=(type,props)=>({type,props});
const env={GUIDE_PARTNER_NAME:"Test",GUIDE_PARTNER_ID:"test_01",GUIDE_PARTNER_URL:"https://example.org/offer"};
const ctx={URL,exports:{},process:{env},require:()=>({jsx,jsxs:jsx})};
vm.runInNewContext(code,ctx);
const render=()=>ctx.exports.GuidePartner({placement:"build"});
assert.equal(render(),null);
for(const mode of ["off","typo","cpc","cpm","affiliate"]){
  env.GUIDE_PARTNER_MODE=mode;
  const slot=render();
  if(["off","typo"].includes(mode)){assert.equal(slot,null);continue;}
  const anchor=slot.props.children.props.children.props.children.find(n=>n.type==="a");
  assert.equal(anchor.props["data-partner-mode"],mode);
  assert.equal(anchor.props["data-placement"],"build");
  assert.equal(anchor.props.href,env.GUIDE_PARTNER_URL);
  assert.match(anchor.props.rel,/sponsored/);
  assert.match(JSON.stringify(slot),mode==="affiliate"?/Affiliate link/:/Advertisement · Paid/);
}
env.BUILD_PARTNER_MODE="affiliate";
assert.equal(render(),null);
Object.assign(env,{BUILD_PARTNER_NAME:"Build only",BUILD_PARTNER_ID:"build_test",BUILD_PARTNER_URL:"https://example.org/build"});
assert.match(JSON.stringify(render()),/Build only/);
assert.doesNotMatch(JSON.stringify(ctx.exports.GuidePartner({placement:"skill"})),/Build only/);
delete env.BUILD_PARTNER_MODE;
for(const url of ["","http://example.org","javascript:void(0)","https://a:b@example.org","https://poe2startertools.com"]){
  env.GUIDE_PARTNER_URL=url;
  assert.equal(render(),null);
}
console.log("Guide partner placement settings and disclosures passed");
