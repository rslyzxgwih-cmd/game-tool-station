// 生产构建后运行。仅检查本地 HTML 和模拟事件，不联系统计或推广平台。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const read = file => fs.readFileSync(file, "utf8");
const root = ".next/server/app/";
const sitemap = read(root + "sitemap.xml.body");
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]));
const inbound = new Set(), titles = new Set();
let articles = 0, websites = 0;
assert(urls.length > 0);
for (const url of urls) {
  const path = url.pathname;
  const html = read(root + (path.slice(1) || "index") + ".html");
  const title = html.match(/<title>(.*?)<\/title>/)[1].replaceAll("&amp;", "&");
  assert(!/鈥|�/.test(title) && title.length <= 60 && !titles.has(title), title);
  titles.add(title);
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1, path);
  assert.equal(new URL(html.match(/rel="canonical" href="([^"]+)"/)[1]).href, url.href);
  for (const [,href] of html.matchAll(/<a [^>]*?href="(\/[^"]*)"/g)) {
    if (href !== path) inbound.add(href);
  }
  for (const [,raw] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) {
    const data = JSON.parse(raw);
    if (data["@type"] === "WebSite") websites++;
    if (data["@graph"]?.some(item => item["@type"] === "Article")) {
      articles++;
      assert.equal(html.match(/property="og:url" content="([^"]+)"/)?.[1],url.href,path);
      assert.notEqual(html.match(/property="og:title" content="([^"]+)"/)?.[1]??"POE2 Starter Tools","POE2 Starter Tools",path);
      assert(data["@graph"].some(item => item["@type"] === "BreadcrumbList"));
    }
  }
}
assert.equal(websites, 1);
assert(articles > 0);
for (const u of urls) assert(inbound.has(u.pathname), u.pathname);
console.log({ pages: urls.length, articles, websites, maxTitle: Math.max(...Array.from(titles, t => t.length)) });

// 模拟慢加载和 React 严格模式下 effect 重入。
const vm = require("node:vm");
const { outputText } = ts.transpileModule(read("src/components/GoogleAnalytics.tsx"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 }
});
const listeners = new Set();
const ctx = {
  exports: {}, window: {}, location: new URL("https://example.org/skills/rapid-shot"),
  Element: class { closest() { return this.link; } },
  document: {
    addEventListener: (type, fn) => { listeners.add(fn); bindings.set(type,fn); },
    removeEventListener: (type, fn) => { listeners.delete(fn); bindings.delete(type); }
  },
  require: id => id === "react" ? { useEffect: fn => { ctx.cleanup = fn(); } } :
    id === "react/jsx-runtime" ? { jsx: () => null } : {}
};
vm.runInNewContext(outputText, ctx);
const bindings = new Map();
const mount = () => ctx.exports.GoogleAnalytics({ measurementId: "G-TEST" });
mount();
ctx.cleanup();
mount();
assert.equal(listeners.size, 1);
for (const href of ["/skills", "/tools/exitlag", "https://www.exitlag.com/refer/test"]) {
  const target = new ctx.Element();
  target.link = Object.assign(new URL(href, ctx.location), { dataset: {} });
  for (const fn of listeners) fn({ target });
}
const queue = Array.from(ctx.window.dataLayer);
assert.deepEqual(queue.map(args => args[0] === "event" ? args[1] : args[0]),
  ["js", "config", "lag_guide_open", "affiliate_click"]);
assert.notEqual(queue[1][2]?.send_page_view, false);
{
  const target = new ctx.Element();
  const entry = ctx.window.lagEntry = {placement:"skills"};
  const aux = (button, defaultPrevented=false) => bindings.get("auxclick")({type:"auxclick",button,target,defaultPrevented});
  target.link = Object.assign(new URL("/tools/exitlag",ctx.location),{dataset:{}});
  aux(1);
  target.link = Object.assign(new URL("https://www.exitlag.com/refer/test"),{dataset:{}});
  aux(2); aux(1,true); aux(1);
  assert.equal(ctx.window.lagEntry,entry);
  assert.deepEqual(Array.from(ctx.window.dataLayer.splice(queue.length)).map(a=>a[1]),["lag_guide_open","affiliate_click"]);
}
ctx.cleanup();
assert.equal(bindings.size,0);
assert.equal(listeners.size, 0);
// 模拟后台标签页、滚动、动态插入、导航及卸载。
const observed = new Set();
let notify, changed, visibility;
let links = [];
ctx.document.hidden = true;
ctx.document.querySelectorAll = () => links;
ctx.document.addEventListener = (type, cb) => {
  if (type === "visibilitychange") visibility = cb;
  else listeners.add(cb);
};
ctx.document.removeEventListener = (type, cb) => {
  if (type === "visibilitychange") visibility = null;
  else listeners.delete(cb);
};
ctx.IntersectionObserver = class {
  constructor(fn, options) { notify = fn; assert.equal(options.threshold, 0.5); }
  observe(x) { observed.add(x); }
  unobserve(x) { observed.delete(x); }
  disconnect() { observed.clear(); }
};
ctx.MutationObserver = class {
  constructor(fn) { changed = fn; }
  observe() {}
  disconnect() { changed = null; }
};
const makeLink = (href, placement) => Object.assign(new URL(href, ctx.location),
  {dataset:{placement}, isConnected:true});
const show = (target, ratio) => notify([{target, intersectionRatio:ratio,
  isIntersecting:true, boundingClientRect:{width:100,height:30}}]);
const internal = makeLink("/tools/exitlag", "skills");
links = [internal];
mount();
assert.equal(observed.size,0);
show(internal,1);
ctx.document.hidden = false;
visibility();
assert(observed.has(internal));
show(internal,0.49);
assert.equal(ctx.window.dataLayer.length,4);
show(internal,0.5);
changed();
assert(!observed.has(internal));
show(internal,1);
ctx.location = new URL("https://example.org/tools/exitlag");
// 后台核验过的公开推荐链接。只读构建文件，禁止为测试发出真实联盟点击。
const affiliateUrl="https://www.exitlag.com/refer/10318560";
const lagHtml=read(root+"tools/exitlag.html");
const chunks=[...lagHtml.matchAll(/<script[^>]* src="\/_next\/(static\/chunks\/[^"?]+\.js)/g)].map(m=>read(".next/"+m[1]));
assert(chunks.some(c=>c.includes(affiliateUrl) && c.includes("lag_result")),"构建中缺少已核验的 ExitLag 推荐链接或来源标记");
assert(chunks.some(c=>c.includes("affiliate_click")&&c.includes("affiliate_cta_view")),"缺少联盟点击或曝光统计");
const external = makeLink(affiliateUrl,"lag_result");
external.target="_blank";
links = [external];
changed();
assert(observed.has(external));
show(external,0.49);
assert.equal(ctx.window.dataLayer.length,5);
show(external,0.5);
show(external,1);
for(const fn of listeners) fn({target:Object.assign(new ctx.Element(),{link:external})});
const events = Array.from(ctx.window.dataLayer).slice(4);
assert.deepEqual(events.map(e=>[e[1],e[2].source_path,e[2].placement]),[
  ["lag_cta_view","/skills/rapid-shot","skills"],
  ["affiliate_cta_view","/tools/exitlag","lag_result"],
  ["affiliate_click","/tools/exitlag","lag_result"]
]);
ctx.location = new URL("https://example.org/skills/rapid-shot?ignore=test#private");
for (const [tool,path] of [["weapon","weapon-dps"],["planner","support-gems"]]) {
  const link = makeLink("/tools/"+path+"#private");
  link.dataset.guideTool=tool;
  const target = Object.assign(new ctx.Element(),{link});
  const before=ctx.window.dataLayer.length;
  show(link,0.5);
  show(link,1);
  for (const fn of listeners) fn({target});
  link.dataset.guideTool="unknown";
  for (const fn of listeners) fn({target});
  const sent=Array.from(ctx.window.dataLayer).slice(before);
  assert.deepEqual(sent.map(e=>e[1]),["guide_tool_view","guide_tool_click"]);
  assert(sent.every(e=>e[2].tool===tool && e[2].source_path==="/skills/rapid-shot"));
  assert(!JSON.stringify(sent).includes("private"));
}
// 只在模拟 DOM 内验证合作入口，不访问外站或发送真实事件。
for(const mode of ["cpc","cpm","affiliate"]){
  const link=makeLink("https://example.net/?test=private","skill");
  Object.assign(link.dataset,{partnerMode:mode,partnerId:"test_campaign"});
  const before=ctx.window.dataLayer.length;
  show(link,0.49);show(link,0.5);show(link,1);
  for(const fn of listeners)fn({target:Object.assign(new ctx.Element(),{link})});
  const sent=Array.from(ctx.window.dataLayer).slice(before);
  assert.deepEqual(sent.map(e=>e[1]),mode==="affiliate"?["partner_view","partner_click"]:["sponsor_view","sponsor_click"]);
  assert(sent.every(e=>e[2].pricing_model===mode));
  assert(!JSON.stringify(sent).includes("private"));
}
// 用模拟时钟检查同标签页归因，事件不连接线上统计。
let clock=1000;
ctx.Date={now:()=>clock};
function followWeapon(options={},path="/skills/rapid-shot"){
  ctx.location=new URL("https://example.org"+path+"?ignore=test#private");
  const link=makeLink("/tools/weapon-dps");
  link.dataset.guideTool="weapon";
  const target=Object.assign(new ctx.Element(),{link});
  for(const fn of listeners)fn({target,...options});
  ctx.location=new URL("https://example.org/tools/weapon-dps");
}
const lagPages=["skills/spark","skills/ice-strike","skills/lightning-arrow",
  "builds/poe2-sorceress-spark-starter-build","builds/poe2-monk-ice-strike-build","builds/poe2-ranger-lightning-arrow-starter-build",
  "skills/ice-nova","skills/perfect-strike","skills/toxic-growth","skills/stormcaller-arrow",
  "builds/poe2-sorceress-ice-nova-build","builds/poe2-warrior-perfect-strike-build",
  "builds/poe2-ranger-toxic-growth-build","builds/poe2-ranger-stormcaller-arrow-build"];
for(const path of lagPages){
  const page=read(root+path+".html");
  assert.equal(page.split('href="/tools/exitlag"').length,2,path);
  assert(page.includes('data-placement="'+path.split("/")[0]+'"'));
  assertStaticOffer(page,path);
  if(path.startsWith("skills/")){
    const position=page.indexOf('href="/tools/exitlag"');
    assert(page.indexOf("Common Mistakes and Misunderstandings")<position && position<page.indexOf(">Related Builds<"),path);
  }
  ctx.location=new URL("https://example.org/"+path+"?secret=123#private");
  const target=Object.assign(new ctx.Element(),{link:makeLink("/tools/exitlag",path.split("/")[0])});
  for(const fn of listeners)fn({target});
  assert.equal(ctx.window.lagEntry.guide,"/"+path);
  for(const fn of listeners)fn({target,ctrlKey:true});
  assert.equal(ctx.window.lagEntry,undefined);
}
ctx.location=new URL("https://example.org/skills/unlisted?hidden");
for(const fn of listeners)fn({target:Object.assign(new ctx.Element(),{link:internal})});
assert.equal(ctx.window.lagEntry.guide,undefined);
ctx.location=new URL("https://example.org/tools/exitlag");
ctx.window.lagGuide="/skills/ice-nova";
for(const fn of listeners)fn({target:Object.assign(new ctx.Element(),{link:external})});
assert.equal(ctx.window.dataLayer.at(-1)[2].entry_guide,"/skills/ice-nova");
const guideEvents=()=>Array.from(ctx.window.dataLayer).filter(e=>e[0]==="event" && e[1].startsWith("guide_weapon_"));
assert.equal(ctx.window.claimWeaponGuide(),undefined);
for(const opts of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{button:1},{altKey:true}]){
  followWeapon(opts);
  assert.equal(ctx.window.claimWeaponGuide(),undefined);
}
followWeapon({},"/skills/unknown");
assert.equal(ctx.window.claimWeaponGuide(),undefined);
followWeapon();
clock+=15001;
assert.equal(ctx.window.claimWeaponGuide(),undefined);
followWeapon();
const complete=ctx.window.claimWeaponGuide();
assert.equal(ctx.window.claimWeaponGuide(),undefined);
complete();complete();
assert.deepEqual(guideEvents().map(e=>e[1]),["guide_weapon_arrive","guide_weapon_compare"]);
assert(guideEvents().every(e=>e[2].source_path==="/skills/rapid-shot" && Object.keys(e[2]).sort().join(",")==="send_to,source_path,tool"));
followWeapon({},"/builds/poe2-ranger-rain-of-arrows-build");
const expired=ctx.window.claimWeaponGuide();
clock+=1800001;
expired();
assert.equal(guideEvents().length,3);
function followSkill(slug,hash=slug,opts={}){
  ctx.location=new URL("https://example.org/skills/"+slug+"?ignore=test#private");
  const link=makeLink("/tools/support-gems#"+hash);
  link.dataset.guideTool="planner";
  for(const fn of listeners)fn({target:Object.assign(new ctx.Element(),{link}),...opts});
  ctx.location=new URL(link.href);
}
const skillEvents=()=>Array.from(ctx.window.dataLayer).filter(e=>e[0]==="event" && e[1].startsWith("guide_skill_"));
assert.equal(ctx.window.claimSkillGuide("bonestorm"),undefined);
followSkill("bonestorm","ice-nova");
assert.equal(ctx.window.claimSkillGuide("ice-nova"),undefined);
followSkill("ice-nova","ice-nova",{ctrlKey:true});
assert.equal(ctx.window.claimSkillGuide("ice-nova"),undefined);
followSkill("perfect-strike");
assert.equal(ctx.window.claimSkillGuide("bonestorm"),undefined);
const checklistSlugs=["bonestorm","ice-nova","perfect-strike","rain-of-arrows","rapid-shot","skeletal-warrior","rolling-magma"];
for(const slug of checklistSlugs){
  const page=read(root+"skills/"+slug+".html");
  assert.equal(page.split('data-guide-tool="planner"').length,2);
  assert(page.includes('href="/tools/support-gems#'+slug+'"'));
  for(const gem of require("../src/lib/supportOptions.json")[slug].supports)assert(page.includes(gem));
  followSkill(slug);
  const use=ctx.window.claimSkillGuide(slug);
  use();use();
  assert.equal(skillEvents().at(-1)[2].source_path,"/skills/"+slug);
}
assert.deepEqual(skillEvents().map(e=>e[1]),Array(checklistSlugs.length).fill(["guide_skill_arrive","guide_skill_use"]).flat());
assert(!JSON.stringify(skillEvents()).includes("private"));
const oldLocation=ctx.location;
ctx.location=new URL("https://poe2startertools.com/builds/poe2-mercenary-rapid-shot-build?private=1");
const marker={dataset:{placement:"build_middle"},getAttribute:()=>"adsterra-300x250"};
const frame={dataset:{pilotFrame:"banner",placement:"build_middle"},isConnected:true};
const start=ctx.window.dataLayer.length;
links=[marker];changed();changed();
links.push(frame);changed();show(frame,.49);
assert.equal(ctx.window.dataLayer.length,start+1);
frame.dataset.frameLoaded="yes";changed();changed();
show(frame,.51);show(frame,1);changed();
const sample=Array.from(ctx.window.dataLayer).slice(start);
assert.deepEqual(sample.map(e=>e[1]),["guide_banner_page","guide_frame_loaded","guide_banner_visible"]);
assert(!JSON.stringify(sample).includes("private"));
frame.dataset.bannerBox="missing";changed();changed();
assert.deepEqual(Array.from(ctx.window.dataLayer).slice(start+3).map(e=>e[1]),["guide_box_missing"]);
for(const [route,placement] of [["/","home"],["/skills/ice-nova","skill_middle"],["/tools/weapon-dps","tool_result"]]){
  ctx.location=new URL("https://poe2startertools.com"+route+"?test=private");
  const slot={dataset:{placement},getAttribute:()=> "adsterra-300x250"};
  const ad={dataset:{placement,pilotFrame:"banner",frameLoaded:"yes"},isConnected:true};
  const before=ctx.window.dataLayer.length;
  links=[slot,ad];changed();show(ad,1);changed();
  const sent=Array.from(ctx.window.dataLayer).slice(before);
  assert.equal(sent.length,3);
  assert(sent.every(e=>e[2].placement===placement&&e[2].source_path===route));
  ad.dataset.bannerBox="found";changed();changed();
  assert.deepEqual(Array.from(ctx.window.dataLayer).slice(before+3).map(e=>e[1]),["guide_box_found"]);
}
const mobile={dataset:{placement:"skill_middle",adSlot:"adsterra-320x50",size:"320x50",delivery:"ready"},
  getAttribute:()=> "adsterra-320x50",isConnected:true};
const offset=ctx.window.dataLayer.length;
links=[mobile];changed();changed();show(mobile,1);show(mobile,1);
for(const stage of ["loaded","empty","error","timeout","narrow","context"]){
  mobile.dataset.delivery=stage;changed();changed();
}
const outcomes=Array.from(ctx.window.dataLayer).slice(offset);
assert.deepEqual(outcomes.map(e=>e[1]),["guide_banner_page","guide_slot_ready","guide_slot_reached","guide_script_loaded",
  "guide_slot_empty","guide_script_error","guide_script_timeout","guide_slot_narrow"]);
assert(outcomes.every(e=>e[2].banner_size==="320x50"));
function marketVisit(options={},delay=0){
  ctx.location=new URL("https://example.org/builds/poe2-warrior-shield-wall-build?private=1");
  const link=makeLink("/tools/market");
  link.dataset.featureSlot="build_middle";
  const target=Object.assign(new ctx.Element(),{link});
  for(const fn of listeners)fn({target,...options});
  clock+=delay;
  ctx.location=new URL("https://example.org/tools/market");
  return ctx.window.claimMarketGuide();
}
const marketEvents=()=>Array.from(ctx.window.dataLayer).filter(e=>e[0]==="event"&&e[1].startsWith("guide_market_"));
assert.equal(marketVisit({ctrlKey:true}),undefined);
assert.equal(marketVisit({},15001),undefined);
const useMarket=marketVisit();
assert.equal(ctx.window.claimMarketGuide(),undefined);
useMarket("search");useMarket("search");useMarket("target");useMarket("target");useMarket("private");
assert.deepEqual(marketEvents().map(e=>e[1]),["guide_market_arrive","guide_market_search","guide_market_target"]);
assert(!JSON.stringify(marketEvents()).includes("private"));
const expiredMarket=marketVisit();clock+=1800001;expiredMarket("search");
const withdrawn=marketVisit();
ctx.location=oldLocation;
followWeapon();
const revoked=ctx.window.claimWeaponGuide();
ctx.cleanup();
ctx.location=new URL("https://example.org/tools/market");
withdrawn("target");
assert.equal(marketEvents().length,5);
assert.equal(ctx.window.claimMarketGuide,undefined);
ctx.location=oldLocation;
revoked();
assert.equal(guideEvents().length,4);
assert.equal(ctx.window.claimWeaponGuide,undefined);
assert.equal(ctx.window.claimSkillGuide,undefined);
assert.equal(ctx.window.lagGuide,undefined);
assert(!changed && !visibility && !listeners.size && !observed.size);
const entries = ["skills/bonestorm","skills/rapid-shot","skills/rain-of-arrows",
  "builds/poe2-witch-bonestorm-build","builds/poe2-mercenary-rapid-shot-build",
  "builds/poe2-ranger-rain-of-arrows-build"];
for (const entry of entries) {
  const page = read(root + entry + ".html");
  assert.equal(page.split('href="/tools/exitlag"').length,2,entry);
  if (!entry.includes("bonestorm")) {
    for(const tool of ["planner","weapon"]) assert.equal(page.split('data-guide-tool="'+tool+'"').length,2,entry);
    if(entry.startsWith("skills/")) {
      assert(page.indexOf('id="direct-answer"') < page.indexOf('data-guide-tool="weapon"'));
      assert(page.replaceAll("<!-- -->","").includes(entry.endsWith("rapid-shot")?"100 bolts":"Compare bows"));
    }
  }
  assertStaticOffer(page,entry);
  assert(!page.includes("Best POE2 skill guide for"),entry);
}
console.log("GA4 初始化、点击、可见事件和十四个延迟排查入口检查通过");

function assertStaticOffer(page,path){
  const html=page.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
  const refs=html.match(/<a [^>]*href="https:\/\/www\.exitlag\.com\/refer\/[^"]+"[^>]*>/g)??[];
  const eligible=html.includes('data-ad-slot="adsterra-300x250"') && (process.env.EXITLAG_PROMOTION??"route")==="route";
  assert.equal(refs.length,Number(eligible),path);
  for(const ref of refs){
    assert(ref.includes('/refer/10318560"') && ref.includes('rel="noopener noreferrer sponsored"'),path);
    assert(html.includes("Affiliate link"),path);
  }
}
