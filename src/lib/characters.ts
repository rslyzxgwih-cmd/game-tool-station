import { readWatches, type PriceWatch } from "./priceWatch";
import { readRankings, type RankingRecord } from "./rankingArchive";
import { readPlan, type Plan as ShoppingPlan } from "./upgradePlan";
import { readProfile, type Profile } from "./resistances";
import { readLoadouts, readPair, type Pair, type Loadout } from "./loadouts";
import { validTotals, type Totals } from "./gear";
import { restore, type Entry, type Plan } from "./planner";

export type Template = {
  slug: string;
  title: string;
  hero: string;
  core: string[];
  steps: string[];
};
export type Character = {
  watches?: PriceWatch[];
  rankings?: RankingRecord[];
  shopping?: ShoppingPlan;
  resistances?: Profile;
  baseline?: Totals;
  loadouts?: Loadout[];
  comparison?: Pair;
  skillPair?: [string,string];
  name: string;
  hero: string;
  build: string;
  level: number;
  goals: { text: string; done: boolean }[];
  plans: Plan[];
};
export type Library = { active: number; characters: Character[] };
export { libraryKey } from "./characterKeys";

export function initialLibrary(plans: Plan[] = []): Library {
  return {active: 0, characters: [{
    name: plans.length ? "Original checklist" : "My first character",
    hero: "", build: "", level: 1, goals: [], plans
  }]};
}

export function addCore(plans: Plan[], template: Template) {
  const missing = template.core.filter(slug => !plans.some(p => p.slug === slug));
  return [...plans, ...missing.map(slug => ({slug, found: []}))];
}

export function appendCharacter(library: Library, character: Character): Library {
  const taken = new Set(library.characters.map(c => c.name.toLowerCase()));
  let name = character.name;
  for (let i = 2; taken.has(name.toLowerCase()); i++) {
    name = character.name.slice(0, 32 - String(i).length - 3) + " (" + i + ")";
  }
  return {active: library.characters.length, characters: [...library.characters, {...character, name}]};
}

export function updateCharacter(library: Library, patch: Partial<Character>): Library {
  return {...library, characters: library.characters.map((c,i) => i === library.active ? {...c, ...patch} : c)};
}

export function removeCharacter(library: Library): Library {
  const characters = library.characters.filter((_,i) => i !== library.active);
  return characters.length ? {characters, active: Math.min(library.active,characters.length-1)} : initialLibrary();
}

function validText(value: unknown, max: number) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

// 仅复制受支持的字段，忽略文件中任意额外属性。未知版本不覆盖本地数据。
function decode(value: unknown, entries: Entry[], templates: Template[], strict: boolean): Character {
  const c = value as Character;
  if (!c || !validText(c.name,32) || !Number.isInteger(c.level) || c.level < 1 || c.level > 100 ||
      (c.hero !== "" && !templates.some(t => t.hero === c.hero)) ||
      (c.build !== "" && !templates.some(t => t.slug === c.build && t.hero === c.hero)) ||
      !Array.isArray(c.goals) || c.goals.length > 100 ||
      !c.goals.every(g => g && validText(g.text, 1000) && typeof g.done === "boolean") ||
      !Array.isArray(c.plans) || !c.plans.every(p => p && typeof p.slug === "string" &&
        Array.isArray(p.found) && p.found.every(s => typeof s === "string"))) {
    throw new Error("Invalid character");
  }
  const plans = restore(JSON.stringify(c.plans), entries);
  if (strict && (plans.length !== c.plans.length || plans.some((p,i) => p.found.length !== c.plans[i].found.length))) {
    throw new Error("Unknown skill or support");
  }
  if (c.baseline !== undefined && !validTotals(c.baseline)) throw new Error("Invalid attributes");
  const baseline = c.baseline;
  const loadouts=c.loadouts===undefined ? undefined : readLoadouts(c.loadouts);
  const comparison=readPair(loadouts??[],c.comparison);
  // 失效的可选对比不影响角色清单和装备恢复。
  const pair=c.skillPair;
  const validPair=Array.isArray(pair) && pair.length===2 && pair[0]!==pair[1]
    && pair.every(slug=>entries.some(entry=>entry.slug===slug));
  return { ...(validPair ? {skillPair:pair} : {}), ...(c.watches===undefined ? {} : {watches:readWatches(c.watches)}),
    ...(c.rankings===undefined ? {} : {rankings:readRankings(c.rankings)}),
    ...(c.shopping===undefined ? {} : {shopping:readPlan(JSON.stringify(c.shopping))}),
    ...(c.resistances===undefined ? {} : {resistances:readProfile(c.resistances)}),
    ...(loadouts ? {loadouts} : {}), ...(comparison ? {comparison} : {}),
    ...(baseline ? {baseline:{Str:baseline.Str,Dex:baseline.Dex,Int:baseline.Int}} : {}), name:c.name.trim(), level:c.level, hero:c.hero, build:c.build, plans,
    goals:c.goals.map(({text,done}) => ({text,done})) };
}

export function loadLibrary(raw: string | null, legacy: string | null, entries: Entry[], templates: Template[]): Library {
  if (raw === null) return initialLibrary(restore(legacy, entries));
  const data = JSON.parse(raw);
  if (data?.version !== 2 || !Array.isArray(data.characters) ||
      !Number.isInteger(data.active) || data.active < 0 || data.active >= data.characters.length) {
    throw new Error("Unknown character library");
  }
  return {active:data.active, characters:data.characters.map((c:unknown) => decode(c, entries, templates, false))};
}

export function exportCharacter(character: Character) {
  return JSON.stringify({format:"poe2-character",version:2,character}, null, 2);
}

export function importCharacter(raw: string, entries: Entry[], templates: Template[]) {
  const data = JSON.parse(raw);
  if (data?.version !== 2 || data.format !== "poe2-character") throw new Error("Unknown format");
  return decode(data.character, entries, templates, true);
}
