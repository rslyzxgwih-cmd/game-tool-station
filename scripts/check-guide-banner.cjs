// 只检查组件输出，不执行任何广告脚本。
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),ts=require("typescript");
const code=ts.transpileModule(fs.readFileSync("src/components/GuideBanner.tsx","utf8"),{compilerOptions:{
  module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022
}}).outputText;
const path="/builds/poe2-mercenary-rapid-shot-build", origin="https://poe2startertools.com";
function test(live,site,pathname,expected){
  let choice;
  const jsx=(type,props)=>({type,props});
  const context={exports:{},require:id=>id==="react"?{useState:init=>[choice??init,v=>choice=v]}:{jsx,jsxs:jsx}};
  vm.runInNewContext(code,context);
  const render=()=>context.exports.GuideBanner({live});
  const button=name=>render().props.children[2].props.children.find(n=>n?.props?.children===name).props.onClick();
  assert(!JSON.stringify(render()).includes("bauval.org"));
  button("No thanks");assert.equal(render(),null);
  choice=undefined;
  context.window={location:{origin:site,pathname}};
  button("Allow this ad");
  const ad=render().props.children[1];
  assert.equal(ad.type==="iframe",expected);
  if(expected){
    assert.equal(ad.props.sandbox,"allow-scripts allow-popups");
    assert.equal(ad.props.width,"300");assert.equal(ad.props.height,"250");
    assert.match(ad.props.srcDoc,/https:\/\/bauval\.org\/22\/dbbd9b359de6b95a9912d2458a5908d9"/);
  }else assert(!JSON.stringify(ad).includes("bauval.org"));
  button("Remove ad");assert.equal(render(),null);
}
test(true,origin,path,true);
test(true,origin,"/skills",false);
test(true,"http://localhost:3000",path,false);
test(true,"https://preview.vercel.app",path,false);
test(false,origin,path,false);
const root=".next/server/app";
const pages=fs.readFileSync(root+"/sitemap.xml.body","utf8").matchAll(/<loc>https:\/\/poe2startertools\.com(\/.*?)<\/loc>/g);
let total=0,slots=0;
for(const [,route] of pages){
  const html=fs.readFileSync(root+(route==="/"?"/index":route)+".html","utf8");
  assert(!html.includes("bauval.org"),route);
  if(html.includes("Optional advertisement")){assert.equal(route,path);slots++;}
  total++;
}
assert(total>0);
const mode=process.env.ADSTERRA_BANNER_MODE??(process.env.VERCEL_ENV==="production"?"live":"off");
assert.equal(slots,Number(mode==="preview"||(mode==="live"&&process.env.VERCEL_ENV==="production")));
console.log({total,slots});
