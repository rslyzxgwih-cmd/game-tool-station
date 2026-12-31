// 只检查组件输出，不执行任何广告脚本。
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),ts=require("typescript");
const code=ts.transpileModule(fs.readFileSync("src/components/GuideBanner.tsx","utf8"),{compilerOptions:{
  module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022
}}).outputText;
const path="/builds/poe2-mercenary-rapid-shot-build", origin="https://poe2startertools.com";
function test(live,site,pathname,expected,formats,screen=390,space=350,size="300x250",key="dbbd9b359de6b95a9912d2458a5908d9"){
  let allowed=false,preference=null,mounted=false,cleanup;
  const handlers=new Map();
  const jsx=(type,props)=>typeof type==="function"?type(props):({type,props});
  const refs=[{current:null},{current:{clientWidth:350,dataset:{}}},{current:false}];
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
  const render=()=>{cursor=0;return context.exports.GuideBanner({live,path,affiliate:true,units:formats})};
  refs[1].current.clientWidth=space;
  window.innerWidth=screen;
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
    assert.equal(ad.props.width+"x"+ad.props.height,size);
    assert(ad.props.srcDoc.includes('src="https://bauval.org/22/'+key+'"'));
    assert(ad.props.srcDoc.includes("'key' : '"+key+"'"));
    assert(ad.props.srcDoc.includes("'height' : "+ad.props.height+", 'width' : "+ad.props.width+","));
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
    assert.equal(refs[1].current.dataset.delivery,"empty");
    assert(!JSON.stringify(render()).includes("bauval.org"));
    preference="deny";handlers.get("choice")();preference="allow";handlers.get("choice")();
    refs[0].current={dataset:{},contentWindow:source};
    report({source,origin:"null",data:"poe2:timeout"});
    assert.equal(refs[1].current.dataset.delivery,"timeout");
    assert(!JSON.stringify(render()).includes("bauval.org"));
    preference="deny";handlers.get("choice")();preference="allow";handlers.get("choice")();
    refs[0].current={dataset:{},contentWindow:source};
    report({source,origin:"null",data:"poe2:banner-script-error"});
    handlers.get("resize")();
    assert(!JSON.stringify(render()).includes("bauval.org"));
    assert(JSON.stringify(render()).includes("exitlag.com/refer/10318560"));
    assert.equal(refs[1].current.dataset.delivery,"error");
    assert.equal(sent.length,0);
  }
  preference="deny";handlers.get("storage")();assert(!JSON.stringify(render()).includes("bauval.org"));cleanup();assert.equal(handlers.size,0);
  mounted=false;preference="allow";render();assert.equal(render().props.children.type,"aside");cleanup();
}
test(true,origin,path,true);
test(true,origin,"/skills",false);
test(true,"http://localhost:3000",path,false);
test(true,"https://preview.vercel.app",path,false);
test(false,origin,path,false);
const actual=Object.fromEntries([...fs.readFileSync("src/components/AdPlacement.tsx","utf8")
  .matchAll(/"(\d+x\d+)":"([a-f0-9]{32})"/g)].map(([,size,key])=>[size,key]));
assert.equal(Object.keys(actual).length,3);
test(true,origin,path,true,actual,390,350,"320x50","1300423efd565584c0c44749833d282d");
test(true,origin,path,true,actual,1366,768,"728x90","ad8ba0988c94b0dbe7b87e3f1feec3a3");
test(true,origin,path,true,actual,1920,768,"160x600","31e421cb789ac67a38b95d55e0d039f9");
const policy={exports:{},require:()=>({})};
vm.runInNewContext(code,policy);
const choose=policy.exports.selectBanner;
const units={"728x90":"a".repeat(32),"160x600":"b".repeat(32),"320x50":"c".repeat(32)};
for(const [screen,space,guide,width] of [[375,319,true,300],[390,340,true,320],[1080,728,true,728],[1920,768,true,160],[1920,768,false,728]]){
  assert.equal(choose(units,screen,space,guide).width,width);
}
assert.equal(choose({"320x50":"invalid"},390,340,true).width,300);
assert.equal(choose({...units,"728x90":units["320x50"]},390,340,true).width,300);
assert.equal(choose(units,390,298,true),null);
const expected=new Set(["/builds/poe2-warrior-shield-wall-build","/builds/poe2-monk-flicker-strike-build","/","/skills","/skills/skeletal-warrior","/skills/rain-of-arrows","/skills/bonestorm","/skills/ice-nova","/skills/rapid-shot","/skills/rolling-magma","/skills/perfect-strike","/builds/poe2-mercenary-rapid-shot-build","/skills/toxic-growth","/skills/raise-zombie","/builds/poe2-monk-lightning-staff-build","/skills/stormcaller-arrow","/skills/spearfield","/skills/flame-wall","/builds/monk-crossbow-build","/skills/spark","/skills/galvanic-rounds","/skills/armour-piercing-rounds","/skills/resonating-shield","/tools/weapon-dps","/tools/support-gems"]);
expected.add("/skills/shield-wall");
expected.add("/skills/flicker-strike");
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
  if(["/builds/poe2-warrior-shield-wall-build","/builds/poe2-monk-flicker-strike-build","/builds/poe2-mercenary-rapid-shot-build","/builds/poe2-monk-lightning-staff-build"].includes(route))
    assert.equal((body.match(/<a\s(?=[^>]*\bhref="\/tools\/market")(?=[^>]*\bdata-feature-slot="build_middle")[^>]*>/g)||[]).length,1,route);
  if(enabled)slots++;
  total++;
}
assert(total>0);
assert.equal(slots,active?27:0);
console.log({total,slots});
