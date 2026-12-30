// 先构建，再检查专题链接和统计选择。测试不加载谷歌脚本。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const vm = require("node:vm");
const read = name => fs.readFileSync(name, "utf8");
const root = ".next/server/app/";
const sitemap = read(root + "sitemap.xml.body");
const paths = [...sitemap.matchAll(/<loc>https:\/\/poe2startertools\.com([^<]+)<\/loc>/g)].map(x=>x[1]);
assert.equal(new Set(paths).size,paths.length);
const pages = new Set(paths);
// 本机管理页需要验收所有内链，但不能作为公开内容加入站点地图。
const hub="/tools/my-gear";
assert(!pages.has(hub));
assert.match(read(root+"tools/my-gear.html"),/<meta name="robots" content="noindex, follow"/);
pages.add(hub);
const witch=read(root+"builds/witch.html");
for(const [slug,detail] of [["bonestorm","Try Rapid Casting I first"],["skeletal-warrior","Only two warriors appear"]]){
  const page=read(root+"skills/"+slug+".html");
  assert(page.includes(detail),slug);
  assert(witch.includes('href="/skills/'+slug+'"')&&witch.includes('href="/tools/support-gems#'+slug+'"'),slug);
  assert(page.match(/<meta name="description" content="([^"]+)"/)[1].length<=160);
  const block=sitemap.split('/skills/'+slug+'</loc>')[1]?.split("</url>")[0];
  assert(block?.match(/<lastmod>([\d-]+)<\/lastmod>/)?.[1]>="2026-12-29",slug);
}
for (const path of pages) {
  const html = read(root + (path.slice(1) || "index") + ".html");
  for (const [, target] of html.matchAll(/<a [^>]*?href="(\/[^"?#]*)/g)) {
    assert(pages.has(target), path + " -> " + target);
  }
  for (const link of ["/privacy","/about","/contact"]) assert(html.includes('href="' + link + '"'));
  assert(!html.includes("www.googletagmanager.com/gtag/js"), path);
}
for (const [hero,skill] of [["witch","bonestorm"],["warrior","perfect-strike"],["ranger","toxic-growth"],["ranger","stormcaller-arrow"],["sorceress","ice-nova"]]) {
  const a = "skills/" + skill, b = "builds/poe2-" + hero + "-" + skill + "-build";
  assert(read(root + a + ".html").includes('href="/' + b + '"'), a);
  assert(read(root + b + ".html").includes('href="/' + a + '"'), b);
}
const compiled = ts.transpileModule(read("src/components/StatisticsChoice.tsx"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 }
});
const state = [], nodes = [];
let mounted=false, onStorage;
let cursor = 0, saved = null, reloads = 0;
const element = (type, props) => nodes.push({type, props});
const ctx = {
  exports: {}, document: {cookie: "_ga=example; _ga_TEST=example"},
  window: {addEventListener(type,fn){if(type==="storage")onStorage=fn}, removeEventListener(){}},
  location: {hostname:"example.org", reload(){reloads++}},
  localStorage: { getItem(){return saved}, setItem(k,v){saved=v} },
  require: id => id === "react" ? {
    useState(initial) { const n = cursor++; if (!(n in state)) state[n]=initial;
      return [state[n],value=>{state[n]=value}]; },
    useEffect(fn) { if (!mounted) { mounted=true; fn(); } }
  } : id==="react/jsx-runtime" ? {jsx:element,jsxs:element} : id==="./adPreference"?{readAdPreference:()=>null,saveAdPreference:()=>{}}:{GoogleAnalytics:"GA"}
};
vm.runInNewContext(compiled.outputText,ctx);
function render(){
  nodes.length=cursor=0;
  ctx.exports.StatisticsChoice({measurementId:"G-TEST"});
  return nodes.some(n=>n.type==="GA");
}
function click(text){nodes.find(n=>n.props.children===text).props.onClick()}
assert(!render());assert(!render());
click("Reject all");assert(!render());assert.equal(saved,"deny");
click("Cookie settings");render();click("Analytics only");assert(render());
click("Cookie settings");render();click("Reject all");assert.equal(saved,"deny");assert.equal(reloads,1);
function revisit(value){
  state.length=0;mounted=false;saved=value;
  assert(!render());return render();
}
assert(!revisit("deny"));assert(!revisit("invalid"));assert(revisit("allow"));
onStorage({key:"other"});assert.equal(reloads,1);
onStorage({key:"poe2-analytics-v1"});assert.equal(reloads,2);
onStorage({key:null});assert.equal(reloads,3);
ctx.localStorage.getItem=ctx.localStorage.setItem=()=>{throw Error("blocked")};
assert(!revisit("allow"));click("Analytics only");assert(render());assert(!revisit(null));
console.log("站内链接、专题双向链接、统计默认关闭、拒绝、同意和撤回模拟通过");
