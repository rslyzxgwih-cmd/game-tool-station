// 只检查组件输出，不执行任何广告脚本。
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),ts=require("typescript");
const code=ts.transpileModule(fs.readFileSync("src/components/GuideBanner.tsx","utf8"),{compilerOptions:{
  module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022
}}).outputText;
const path="/builds/poe2-mercenary-rapid-shot-build", origin="https://poe2startertools.com";
function test(live,site,pathname,expected){
  let allowed=false,preference=null,mounted=false,cleanup;
  const handlers=new Map();
  const jsx=(type,props)=>({type,props});
  const window={location:{origin:site,pathname},addEventListener:(k,fn)=>handlers.set(k,fn),removeEventListener:k=>handlers.delete(k)};
  const hooks={useState:()=>[allowed,v=>allowed=v],useEffect:fn=>{if(!mounted){cleanup=fn();mounted=true}}};
  const context={exports:{},window,require:id=>id==="react"?hooks:id==="./adPreference"?{adEvent:"choice",readAdPreference:()=>preference}:{jsx,jsxs:jsx}};
  vm.runInNewContext(code,context);
  const render=()=>context.exports.GuideBanner({live});
  assert.equal(render().props.hidden,true);
  preference="deny";handlers.get("choice")();assert.equal(render().props.hidden,true);
  preference="allow";handlers.get("choice")();
  const ad=render().props.children.props.children[1];
  assert.equal(ad.type==="iframe",expected);
  if(expected){
    const frame={dataset:{}};ad.props.onLoad({currentTarget:frame});assert.equal(frame.dataset.frameLoaded,"yes");
    assert.equal(ad.props.sandbox,"allow-scripts allow-popups");
    assert.equal(ad.props.width,"300");assert.equal(ad.props.height,"250");
    assert.match(ad.props.srcDoc,/https:\/\/bauval\.org\/22\/dbbd9b359de6b95a9912d2458a5908d9"/);
  }else assert(!JSON.stringify(ad).includes("bauval.org"));
  preference="deny";handlers.get("storage")();assert.equal(render().props.hidden,true);cleanup();assert.equal(handlers.size,0);
  mounted=false;preference="allow";render();assert.equal(render().props.children.type,"aside");cleanup();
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
  assert(!html.includes("Allow this ad"));
  if(html.includes("data-ad-slot=")){assert.equal(route,path);slots++;}
  total++;
}
assert(total>0);
const mode=process.env.ADSTERRA_BANNER_MODE??(process.env.VERCEL_ENV==="production"?"live":"off");
assert.equal(slots,Number(mode==="preview"||(mode==="live"&&process.env.VERCEL_ENV==="production")));
console.log({total,slots});
