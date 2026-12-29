// 生产构建后核对静态页面，排除 hydration 数据、页内自链和重复来源。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const vm = require("node:vm");

function loadData(name) {
  const context = { exports: {} };
  const src = fs.readFileSync("src/lib/" + name + ".ts", "utf8");
  vm.runInNewContext(ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, context);
  return context.exports[name];
}

const read = file => fs.readFileSync(".next/server/app/" + file, "utf8");
const paths = [...read("sitemap.xml.body").matchAll(/<loc>https:\/\/poe2startertools\.com(\/[^<]*)<\/loc>/g)].map(m => m[1]);
const incoming = new Map(paths.map(path => [path, new Set()]));
const checks = loadData("combatChecks");
const decisions = loadData("guideDecisions");
assert.ok(new Set(decisions.map(d => d.to)).size >= 96);
assert.equal(new Set(Object.values(checks).map(pair => pair[1])).size, Object.keys(checks).length);
for (const path of Object.keys(checks)) assert.ok(incoming.has(path), path);
for (const path of paths) {
  const html = read((path.slice(1) || "index") + ".html")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
  for (const [, target] of html.matchAll(/<a [^>]*?href="(\/[^"?#]*)/g)) {
    if (target !== path) incoming.get(target)?.add(path);
  }
  for (const text of checks[path] ?? []) assert.ok(html.includes(text), path + " missing " + text);
  for (const { from, reason } of decisions) {
    if (from.some(slug => path === "/skills/" + slug)) assert.ok(html.includes(reason), path + " missing " + reason);
  }
}
for (const [path, sources] of incoming) assert.ok(sources.size >= 3, path + " lacks incoming links");
for (const { from, to } of decisions) {
  assert.ok(incoming.get(to)?.size >= 3, to);
  assert.equal(new Set(from).size, 2);
  for (const slug of from) assert.ok(incoming.get(to).has("/skills/" + slug), slug + " -> " + to);
}
assert.ok(incoming.get("/builds/poe2-druid-elemental-hybrid-build")?.has("/skills/primal-strikes"));
assert.ok(incoming.get("/builds/poe2-monk-tempest-bell-build")?.has("/builds/monk"));
console.log("Guide depth OK", paths.length, decisions.length, Object.keys(checks).length);
