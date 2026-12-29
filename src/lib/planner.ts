export type Entry = {
  name: string;
  slug: string;
  group: string;
  supports: string[];
  source?: string;
  test?: string;
  use?: string;
  level?: number;
  attributes?: string;
  weapon?: string;
};

export type Plan = { slug: string; found: string[] };
export { legacyKey as storageKey } from "./characterKeys";

function normalize(value: string) {
  return value.toLowerCase().replace(/['’]/g, "").replace(/[-_]+/g, " ").trim();
}

export function search(entries: Entry[], query: string, group: string, reverse: boolean) {
  const exact = reverse && entries.some(e => e.supports.some(s => normalize(s) === normalize(query)));
  const words = normalize(query).split(/\s+/);
  return entries.filter(e => (!group || e.group === group) &&
    (reverse ? e.supports : [e.name]).some(name => exact
      ? normalize(name) === normalize(query)
      : words.every(word => normalize(name).includes(word))));
}

// 宝石列表更新后只保留仍可核对的勾选项。
export function restore(raw: string | null, entries: Entry[]): Plan[] {
  const list: unknown = JSON.parse(raw ?? "[]");
  if (!Array.isArray(list)) throw new Error("Unexpected plan data");
  const plans: Plan[] = [];
  for (const item of list) {
    const entry = entries.find(e => e.slug === item?.slug);
    if (!entry || !Array.isArray(item.found) || plans.some(p => p.slug === entry.slug)) continue;
    plans.push({ slug: entry.slug, found: entry.supports.filter(s => item.found.includes(s)) });
  }
  return plans;
}

export function toggleFound(plans: Plan[], entry: Entry, support: string): Plan[] {
  if (!entry.supports.includes(support)) return plans;
  const found = plans.find(p => p.slug === entry.slug)?.found ?? [];
  const next = found.includes(support) ? found.filter(s => s !== support) : [...found, support];
  return [{slug: entry.slug, found: next}, ...plans.filter(p => p.slug !== entry.slug)];
}

// 攻略只读当前角色的一个清单。忽略已移除的宝石，迁移与写入留给规划工具。
export function guideProgress(raw: string | null, legacy: string | null, slug: string, supports: readonly string[]) {
  if (!supports.length) return null;
  try {
    const data = JSON.parse(raw ?? legacy ?? "null");
    const plans = raw === null ? data :
      data?.version === 2 && Number.isInteger(data.active) && Array.isArray(data.characters)
        ? data.characters[data.active]?.plans : null;
    if (!Array.isArray(plans)) return null;
    const found = plans.find(p => p?.slug === slug)?.found;
    if (!Array.isArray(found) || !found.every(s => typeof s === "string")) return null;
    const missing = supports.filter(s => !found.includes(s));
    return { slug, count: supports.length - missing.length, next: missing[0] ?? null };
  } catch { return null; }
}
