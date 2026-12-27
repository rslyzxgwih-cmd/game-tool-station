// 对照构建后的真实技能链接和宝石表检查武器冲突，避免只验证源数据。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const gems = require("../src/lib/supportOptions.json");
const root = ".next/server/app/";
const read = path => fs.readFileSync(root + path, "utf8");
const routes = [...read("sitemap.xml.body").matchAll(/<loc>[^<]+\/builds\/(poe2-[^/<]+)<\/loc>/g)];
const sequences = new Set(), observations = new Set();
let references = 0;
for (const [, slug] of routes) {
  const html = read("builds/" + slug + ".html").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  assert.doesNotMatch(html, /gives this build a clear first job|Use this V2 page/, slug);
  if (!html.includes(">Combat sequence</h2>")) continue;
  for (const [heading, seen] of [["Combat sequence", sequences], ["What to check after the fight", observations]]) {
    const body = html.split(">" + heading + "</h2>")[1]?.split("</section>")[0];
    const copy = body?.replace(/<[^>]*>/g, "").trim();
    assert(copy && copy.length > 45 && !seen.has(copy), slug);
    seen.add(copy);
  }
  const cards = html.split(">Skill requirements</h2>")[1].split("</section>")[0];
  const skills = [...cards.matchAll(/href="\/skills\/([^"]+)"/g)].map(match => match[1]);
  assert(skills.length >= 2 && new Set(skills).size === skills.length, slug);
  const weapons = new Set();
  for (const skill of skills) {
    const gem = gems[skill];
    if (!gem) {
      assert(["spear-throw", "raise-spectre"].includes(skill) && cards.includes("Check in game"), skill);
      continue;
    }
    assert(cards.includes(gem.source) && cards.includes(gem.weapon), slug + " " + skill);
    references++;
    if (!["No specific weapon", "Any martial weapon"].includes(gem.weapon)) weapons.add(gem.weapon);
  }
  assert(weapons.size <= 1, slug + " " + [...weapons].join(", "));
  const target = html.match(/href="\/tools\/support-gems#([a-z0-9-]+)"/)?.[1];
  assert(skills.includes(target) && gems[target], slug);
}
assert(sequences.size >= 43 && observations.size === sequences.size);
console.log({ routes: routes.length, uniqueTrials: sequences.size, references });
