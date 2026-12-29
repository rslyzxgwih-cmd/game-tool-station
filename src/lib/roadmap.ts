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
  // 优先接续已经开始的清单，其次按技能起始等级和名称排序。
  const checks = new Map(plans.map(p=>[p.slug,p.found]));
  const tasks = now.map(entry=>({
    entry, done:entry.supports.filter(s=>checks.get(entry.slug)?.includes(s)).length
  })).filter(t=>t.done<t.entry.supports.length).sort((a,b)=>
    Number(b.done>0)-Number(a.done>0) || (a.entry.level ?? 0)-(b.entry.level ?? 0) || byName(a.entry,b.entry));
  return {groups, missing, list, future, tasks, now:now.sort(byName), unknown:unknown.sort(byName)};
}

export function setChecked(plans:Plan[],entry:Entry,support:string,checked:boolean) {
  if (!entry.supports.includes(support)) return plans;
  return plans.map(p=>p.slug!==entry.slug || p.found.includes(support)===checked ? p :
    {...p,found:checked ? [...p.found,support] : p.found.filter(s=>s!==support)});
}

// 对比预览不写入角色，未保存的技能按未勾选展示。
export function pairChecklist(pair: Entry[], plans: Plan[], level: number) {
  const index = new Map(pair.map(entry => [entry.slug, entry]));
  const selected = pair.map(({slug}) => plans.find(plan => plan.slug === slug) ?? {slug, found: []});
  const {groups, missing, list} = roadmap(index, selected, level);
  return {groups, missing, list, unverified: pair.filter(entry => !entry.supports.length).map(entry => entry.name)};
}
