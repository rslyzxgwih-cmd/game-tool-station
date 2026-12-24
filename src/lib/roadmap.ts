import type { Entry, Plan } from "./planner";

// 按技能保留勾选状态，同名辅助只合并展示，不推断持有数量。
export function roadmap(index: Map<string,Entry>, plans: Plan[], level: number, metOnly = false) {
  const supports = new Map<string,{name:string; skills:{entry:Entry; checked:boolean}[]}>();
  const stages = new Map<number,Entry[]>();
  const now: Entry[] = [], unknown: Entry[] = [];
  for (const plan of plans) {
    const entry = index.get(plan.slug);
    if (!entry) continue;
    if (!entry.level) unknown.push(entry);
    else if (entry.level <= level) now.push(entry);
    else {
      const stage = stages.get(entry.level) ?? [];
      stage.push(entry);
      stages.set(entry.level,stage);
    }
    if (metOnly && (!entry.level || entry.level > level)) continue;
    for (const name of entry.supports) {
      const group = supports.get(name) ?? {name,skills:[]};
      group.skills.push({entry,checked:plan.found.includes(name)});
      supports.set(name,group);
    }
  }
  const byName = (a:Entry,b:Entry) => a.name.localeCompare(b.name);
  const future = Array.from(stages,([target,skills])=>({target,skills:skills.sort(byName)}))
    .sort((a,b)=>a.target-b.target);
  const groups = Array.from(supports.values(),group=>({
    ...group, pending:group.skills.filter(s=>!s.checked)
  })).sort((a,b)=>b.skills.length-a.skills.length || a.name.localeCompare(b.name));
  const missing = groups.filter(g=>g.pending.length);
  const list = missing.map(g=>g.name+" — "+g.pending.map(s=>s.entry.name).sort().join(", ")).join("\n");
  return {groups, missing, list, future, now:now.sort(byName), unknown:unknown.sort(byName)};
}

export function setChecked(plans:Plan[],entry:Entry,support:string,checked:boolean) {
  if (!entry.supports.includes(support)) return plans;
  return plans.map(p=>p.slug!==entry.slug || p.found.includes(support)===checked ? p :
    {...p,found:checked ? [...p.found,support] : p.found.filter(s=>s!==support)});
}
