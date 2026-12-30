// 只检查组件输出，不执行任何广告脚本。
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),ts=require("typescript");
const code=ts.transpileModule(fs.readFileSync("src/components/GuideBanner.tsx","utf8"),{compilerOptions:{
  module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022
}}).outputText;
const path="/builds/poe2-mercenary-rapid-shot-build", origin="https://poe2startertools.com";
function test(live,site,pathname,expected){
  let allowed=false,preference=null,mounted=false,cleanup;
  const handlers=new Map();
  const jsx=(type,props)=>typeof type==="function"?type(props):({type,props});
  const refs=[{current:null},{current:{clientWidth:350}},{current:false}];
  let cursor=0;
  const sent=[];
  const offers={exports:{},require:()=>({jsx,jsxs:jsx})};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/components/ContextOffer.tsx","utf8"),{compilerOptions:{
    module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022
  }}).outputText,offers);
  const window={innerWidth:390,location:{origin:site,pathname},addEventListener:(k,fn)=>handlers.set(k,fn),removeEventListener:k=>handlers.delete(k)};
  window.gtag=(...args)=>sent.push(args);
  const hooks={useRef:()=>refs[cursor++],useState:()=>[allowed,v=>allowed=v],useEffect:fn=>{if(!mounted){cleanup=fn();mounted=true}}};
  const context={exports:{},window,document:{hidden:false},require:id=>id==="./ContextOffer"?offers.exports:id==="react"?hooks:id==="./adPreference"?{adEvent:"choice",readAdPreference:()=>preference}:{jsx,jsxs:jsx}};
  vm.runInNewContext(code,context);
  const render=()=>{cursor=0;return context.exports.GuideBanner({live,path,affiliate:true})};
  const initial=JSON.stringify(render());
  assert.equal(initial.includes("exitlag.com/refer/10318560"),live);
  assert(!initial.includes("bauval.org"));
  preference="deny";handlers.get("choice")();assert(!JSON.stringify(render()).includes("bauval.org"));
  preference="allow";handlers.get("choice")();
  const ad=render().props.children.props.children[1];
  assert.equal(ad.type==="iframe",expected);
  if(expected){
    const frame={dataset:{}};ad.props.onLoad({currentTarget:frame});assert.equal(frame.dataset.frameLoaded,"yes");
    assert.equal(ad.props.sandbox,"allow-scripts allow-popups");
    assert.equal(ad.props.width,"300");assert.equal(ad.props.height,"250");
    assert.match(ad.props.srcDoc,/https:\/\/bauval\.org\/22\/dbbd9b359de6b95a9912d2458a5908d9"/);
  }else assert(!JSON.stringify(ad).includes("bauval.org"));
  window.innerWidth=320;handlers.get("resize")();assert(!JSON.stringify(render()).includes("bauval.org"));
  window.innerWidth=390;handlers.get("resize")();assert.equal(JSON.stringify(render()).includes("bauval.org"),expected);
  if(expected){
    refs[1].current.clientWidth=295;handlers.get("resize")();assert(!JSON.stringify(render()).includes("bauval.org"));
    refs[1].current.clientWidth=350;handlers.get("resize")();
    const source={};
    refs[0].current={dataset:{},contentWindow:source};
    const report=handlers.get("message");
    report({source:{},origin:"null",data:"poe2:banner-script-error"});
    report({source,origin:"https://example.org",data:"poe2:banner-script-error"});
    assert.equal(sent.length,0);
    report({source,origin:"null",data:"poe2:box-found"});
    assert.equal(refs[0].current.dataset.bannerBox,undefined);
    refs[0].current.dataset.reported="yes";
    report({source:{},origin:"null",data:"poe2:box-found"});
    assert.equal(refs[0].current.dataset.bannerBox,undefined);
    report({source,origin:"null",data:"poe2:box-missing"});
    report({source,origin:"null",data:"poe2:box-found"});
    assert.equal(refs[0].current.dataset.bannerBox,"missing");
    refs[0].current={dataset:{},contentWindow:source};
    report({source,origin:"null",data:"poe2:banner-script-error"});
    handlers.get("resize")();
    assert(!JSON.stringify(render()).includes("bauval.org"));
    assert(JSON.stringify(render()).includes("exitlag.com/refer/10318560"));
    assert.equal(sent[0][1],"guide_script_error");
  }
  preference="deny";handlers.get("storage")();assert(!JSON.stringify(render()).includes("bauval.org"));cleanup();assert.equal(handlers.size,0);
  mounted=false;preference="allow";render();assert.equal(render().props.children.type,"aside");cleanup();
}
test(true,origin,path,true);
test(true,origin,"/skills",false);
test(true,"http://localhost:3000",path,false);
test(true,"https://preview.vercel.app",path,false);
test(false,origin,path,false);
const expected=new Set(["/builds/poe2-warrior-shield-wall-build","/builds/poe2-monk-flicker-strike-build","/","/skills","/skills/skeletal-warrior","/skills/rain-of-arrows","/skills/bonestorm","/skills/ice-nova","/skills/rapid-shot","/skills/rolling-magma","/skills/perfect-strike","/builds/poe2-mercenary-rapid-shot-build","/skills/toxic-growth","/skills/raise-zombie","/builds/poe2-monk-lightning-staff-build","/skills/stormcaller-arrow","/skills/spearfield","/skills/flame-wall","/builds/monk-crossbow-build","/skills/spark","/skills/galvanic-rounds","/skills/armour-piercing-rounds","/skills/resonating-shield","/tools/weapon-dps","/tools/support-gems"]);
const root=".next/server/app";
const pages=fs.readFileSync(root+"/sitemap.xml.body","utf8").matchAll(/<loc>https:\/\/poe2startertools\.com(\/.*?)<\/loc>/g);
const mode=process.env.ADSTERRA_BANNER_MODE??(process.env.VERCEL_ENV==="production"?"live":"off");
const live=mode==="live"&&process.env.VERCEL_ENV==="production";
const active=mode==="preview"||live;
let total=0,slots=0;
for(const [,route] of pages){
  const html=fs.readFileSync(root+(route==="/"?"/index":route)+".html","utf8");
  assert(!html.includes("bauval.org"),route);
  assert(!html.includes("Allow this ad"));
  const body=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
  const enabled=active&&expected.has(route);
  assert.equal(body.split("data-ad-slot=").length-1,Number(enabled),route);
  assert.equal(body.includes('id="advertisement"'),enabled,route);
  assert.equal(body.includes('data-house-ad="build-footer"'),enabled&&route.startsWith("/builds/"),route);
  if(route!=="/tools/exitlag"){
    const offer=enabled&&live&&(process.env.EXITLAG_PROMOTION??"route")==="route";
    assert.equal(body.split('href="https://www.exitlag.com/refer/10318560"').length-1,Number(offer),route);
    if(offer)assert(body.includes("Affiliate link")&&body.includes('rel="noopener noreferrer sponsored"'),route);
  }
  if(enabled && live){
    assert(body.includes("url(/images/builds/"),route);
    if(route!=="/")assert(body.includes("data-feature-slot="),route);
    if(route.startsWith("/skills/"))assert(body.includes("/tools/support-gems#"+route.slice(8)),route);
  }
  if(["/builds/poe2-warrior-shield-wall-build","/builds/poe2-monk-flicker-strike-build","/builds/poe2-mercenary-rapid-shot-build","/builds/poe2-monk-lightning-staff-build"].includes(route))assert(body.includes('href="/tools/market" data-feature-slot="build_middle"'),route);
  if(enabled)slots++;
  total++;
}
assert(total>0);
assert.equal(slots,active?25:0);
console.log({total,slots});
