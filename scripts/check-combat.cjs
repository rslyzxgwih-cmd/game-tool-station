// 运行生产构建后，核对技能详情、流派入口与双向导航。
const fs = require("node:fs");
const assert = require("node:assert/strict");
const first = require("../src/lib/gemIndex.json");
const second = require("../src/lib/gemWaveTwo.json");
const third = require("../src/lib/gemWaveThree.json");
assert.equal(Object.keys(third).length,49);
const gems = {...first,...second,...third};
assert.equal(Object.keys(first).length,40);
assert.equal(Object.keys(second).length,43);
const load = key => fs.readFileSync(".next/server/app/" + key, "utf8");
const paths = [...load("sitemap.xml.body").matchAll(/<loc>https:\/\/poe2startertools.com\/([^<]*)<\/loc>/g)].map(x=>x[1]);
const builds = paths.filter(x=>x.startsWith("builds/poe2-"));
const skills = paths.filter(x=>/^skills\/[^/]+$/.test(x));
const links = html => new Set([...html.matchAll(/<a [^>]*href="\/([^"]*)"/g)].map(m=>m[1]));
const hub = links(load("builds.html")), directory = links(load("skills.html"));
const set = new Set();
const report = [];
for (const [slug, gem] of Object.entries(gems)) {
  const path = "skills/" + slug;
  const page = load(path + ".html");
  const targets = links(page);
  assert(directory.has(path), path);
  assert(skills.includes(path));
  assert.equal(slug,gem.slug);
  const capture = ["bind-spectre","tame-beast"].includes(slug);
  const heading = capture ? "Capture checks" : slug === "detonate" ? "Trigger order" : "Support gems to compare";
  assert.equal(gem.supports.length, capture || slug === "detonate" ? 0 : 2);
  assert(page.includes(heading),slug);
  assert.equal(new Set(gem.related).size,2,slug);
  for (const ref of gem.related) assert(ref !== slug && skills.includes("skills/"+ref),ref);
  assert(gem.keywords.length > 0 && gem.keywords.every(x => x && x.length < 35), slug);
  for (const word of [...gem.supports,gem.source,gem.attributes,"Campaign setup","Boss timing"]) {
    assert(page.includes(word),slug+" "+word);
  }
  for (const ref of gem.related) assert(targets.has("skills/"+ref),ref);
  const guide = builds.find(b=>b.endsWith("-"+gem.compare+"-build"));
  assert(guide && targets.has(guide),path);
  set.add(guide);
  assert(hub.has(guide),guide);
  const body = load(guide+".html");
  assert(body.includes("Boss rotation"), guide);
  const core = [...links(body)].filter(l=>l.startsWith("skills/"));
  assert.equal(core.length,3,guide);
  for (const item of core) {
    assert(skills.includes(item),item);
    if (gems[item.slice(7)]) assert(links(load(item+".html")).has(guide),item);
  }
  report.push([gem.group,gem.name,path,guide,core.includes(path)?"直接使用":"玩法对照",gem.source]);
}
assert.equal(set.size,40);
assert.equal(report.length,132);
console.log({pages:paths.length,skills:skills.length,builds:builds.length,reviewed:report.length,guides:set.size});
