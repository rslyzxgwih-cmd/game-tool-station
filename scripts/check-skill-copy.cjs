// 在生产构建后检查最终正文，避免把 Next.js 内嵌数据当作玩家可见内容。
const fs = require("node:fs");
const assert = require("node:assert/strict");
const options = require("../src/lib/supportOptions.json");
const root = ".next/server/app/";
const pages = [...fs.readFileSync(root + "sitemap.xml.body", "utf8").matchAll(/<loc>(.*?)<\/loc>/g)];
const setups = new Set(), observations = new Set();
let skills = 0, references = 0;
for (const [, url] of pages) {
  const path = new URL(url).pathname.slice(1) || "index";
  const html = fs.readFileSync(root + path + ".html", "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  assert.doesNotMatch(text, /specifically needs|needs players who need|players who need covering|Assign One Job/i, path);
  if (!/^skills\/[^/]+$/.test(path)) continue;
  skills++;
  if (!html.includes(">What to watch for</h2>")) continue;
  for (const [heading, seen] of [['id="direct-answer"', setups], [">What to watch for", observations]]) {
    const copy = html.split(heading)[1]?.match(/<p[^>]*>(.*?)<\/p>/s)?.[1];
    assert(copy && copy.length > 35 && !seen.has(copy), path);
    seen.add(copy);
  }
  const gem = options[path.slice(7)];
  if (gem) {
    assert(html.includes(gem.source) && text.includes(gem.weapon), path);
    references++;
  } else assert(text.includes("No verified supports yet"), path);
}
assert(setups.size > 0 && setups.size === observations.size);
console.log({ pages: pages.length, skills, distinctTests: setups.size, references });
