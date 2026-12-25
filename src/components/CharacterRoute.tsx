import { useState } from "react";
import type { Entry, Plan } from "@/lib/planner";
import { roadmap, setChecked } from "@/lib/roadmap";

const button = "min-h-11 rounded-md border px-3 py-2 text-sm font-semibold ";
type View = "gems" | "route";

export function CharacterRoute({index,plans,level,commit,open}: {
  index:Map<string,Entry>; plans:Plan[]; level:number;
  commit:(plans:Plan[])=>void; open:(slug:string)=>void;
}) {
  const [view,setView] = useState<View|null>(null);
  const [metOnly,setMetOnly] = useState(false);
  const [pendingOnly,setPendingOnly] = useState(false);
  const [copy,setCopy] = useState<{text:string;success:boolean}|null>(null);
  const {groups,missing,list,future,tasks,now,unknown} = roadmap(index,plans,level,metOnly);
  const uncovered = (metOnly ? now : plans).filter(p=>!index.get(p.slug)?.supports.length).length;

  function toggle(key:View) {
    setCopy(null);
    setView(view===key ? null : key);
    if (view!==key) window.gtag?.("event",key==="gems"?"gem_summary_open":"level_route_open",{tool:"support_gems"});
  }
  async function copyList() {
    try {
      await navigator.clipboard.writeText(list);
      setCopy({text:list,success:true});
    } catch { setCopy({text:list,success:false}); }
  }
  function stage(title:string,skills:Entry[],highlight=false) {
    return <li key={title} className={"border-l-2 pl-4 "+(highlight?"border-amber-200":"border-zinc-700")}>
      <h4 className={highlight?"font-bold text-amber-200":"font-bold text-cyan-200"}>{title}</h4>
      {skills.map(e=><div key={e.slug} className="flex flex-wrap items-center justify-between gap-x-4 py-1">
        <button className="min-h-11 text-left font-semibold underline underline-offset-4" onClick={()=>open(e.slug)}>{e.name} →</button>
        <span className="text-zinc-300">{e.attributes ? e.attributes+" · "+e.weapon : "Verify requirements in game"}</span>
      </div>)}
    </li>;
  }

  return <div className="mt-4 border-t border-white/10 pt-4 text-sm">
    <div className="flex flex-wrap gap-2">
      {(["gems","route"] as const).map(key=><button key={key} aria-expanded={view===key}
        className={button+(view===key?"border-cyan-200 bg-cyan-950 text-cyan-100":"border-white/20 text-zinc-200")}
        onClick={()=>toggle(key)}>{key==="gems" ? (metOnly ? "Missing at Lv "+level+" · " : "Missing supports · ")+missing.length :
          "Level route"+(future.length?" · Next at "+future[0].target:"")}</button>)}
    </div>
    {view==="gems" && <div className="mt-4">
      <label className="flex min-h-11 cursor-pointer items-center gap-2">
        <input type="checkbox" checked={metOnly} onChange={e=>{setMetOnly(e.target.checked);setCopy(null);}}/>
        Only skills with a verified starting level of {level} or lower ({now.length}/{plans.length})
      </label>
      {metOnly && <p className="text-cyan-200">The copied list uses this filter. Check support requirements in game.</p>}
      {metOnly && !now.length && <p>No saved skills match. Clear the filter to see all skills.</p>}
      <h3 className="font-bold">{groups.length-missing.length} of {groups.length} support names fully checked</h3>
      <p className="mt-1 text-zinc-300">Suggestions are alternatives. Each check applies to one skill. The count groups identical names and does not estimate how many copies you need.</p>
      {!!uncovered && <p className="mt-2 text-amber-200">Saved skills without a shortlist · {uncovered}</p>}
      {!!groups.length && <>
        <div className="my-2 flex flex-wrap items-center justify-between gap-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-2"><input type="checkbox" checked={pendingOnly}
            onChange={e=>setPendingOnly(e.target.checked)}/>Only show unchecked</label>
          <button disabled={!list} className={button+"border-amber-200 text-amber-200 disabled:opacity-40"} onClick={copyList}>Copy missing list</button>
        </div>
        <div role="status">{copy?.text===list && (copy.success ? "Copied support and skill names." :
          <label>Copy manually<textarea className="block w-full bg-zinc-900 p-2" readOnly rows={4} value={list} onFocus={e=>e.target.select()}/></label>)}</div>
        {!missing.length && <p className="text-cyan-200">All listed pairs checked.</p>}
        <ul className="max-h-96 divide-y divide-zinc-800 overflow-y-auto">
          {(pendingOnly ? missing : groups).map(g=><li key={g.name} className="py-2">
            <h4 className="font-semibold text-amber-100">{g.name} · {g.skills.length-g.pending.length}/{g.skills.length}</h4>
            <div className="flex flex-wrap gap-x-5">{(pendingOnly ? g.pending : g.skills).map(({entry,checked})=>
              <label key={entry.slug} className="flex min-h-11 cursor-pointer items-center gap-2">
                <input type="checkbox" aria-label={g.name+" for "+entry.name} checked={checked} className="size-4 accent-amber-200"
                  onChange={e=>{
                    setCopy(null);
                    commit(setChecked(plans,entry,g.name,e.target.checked));
                    if (e.target.checked) window.gtag?.("event","gem_check",{tool:"support_gems"});
                  }}/>{entry.name}
              </label>)}</div>
          </li>)}
        </ul>
      </>}
    </div>}
    {view==="route" && <div className="mt-4">
      <h3 className="font-bold">Your saved skills · Level {level}</h3>
      <p className="my-2 text-zinc-300">Starting levels only. Check your actual gem, attributes and gear before equipping. Select a skill to review its supports.</p>
      {tasks.length>0 && <div className="my-3 rounded-lg border border-cyan-200/30 bg-cyan-950/30 p-3">
        <p className="text-zinc-200">Skills at your level with unchecked supports · {tasks.length}</p>
        <button type="button" className="min-h-11 text-left font-semibold text-cyan-200 underline underline-offset-4"
          onClick={()=>open(tasks[0].entry.slug)}>
          {tasks[0].done ? "Continue" : "Start"} {tasks[0].entry.name} · {tasks[0].done}/{tasks[0].entry.supports.length} checked →
        </button>
      </div>}
      <ol className="mt-4 space-y-4">
        {!!now.length && stage("Level met",now)}
        {future.map(({target,skills},i)=>stage((i===0?"Next · ":"")+"Level "+target+" · +"+(target-level)+" to go",skills,i===0))}
        {!!unknown.length && stage("Level unverified",unknown)}
      </ol>
    </div>}
  </div>;
}
