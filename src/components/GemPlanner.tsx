"use client";

import type { GearDestination } from "@/lib/dashboard";
import { CharacterRoute } from "./CharacterRoute";
import { GearTools } from "./ResistanceCheck";
import { setChecked } from "@/lib/roadmap";
import { SkillCompare } from "./SkillCompare";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CharacterPanel } from "./CharacterPanel";
import { initialLibrary, libraryKey, loadLibrary, updateCharacter, type Library, type Template } from "@/lib/characters";
import { search, storageKey, toggleFound, type Entry, type Plan } from "@/lib/planner";

const button = "min-h-11 rounded-md border px-3 py-2 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200";
const off = " border-white/15 bg-white/5 text-zinc-200 hover:border-cyan-200/60";
const on = " border-amber-300 bg-amber-200 text-zinc-950";
const label = "text-xs font-semibold uppercase tracking-widest text-cyan-200";
const panel = "min-w-0 rounded-xl border border-white/10 bg-zinc-950 p-4 sm:p-6";
const size = 6;

// 分析组件仅在用户同意后初始化，事件不携带检索词或收藏内容。
function event(name: "gem_select" | "gem_save" | "gem_resume" | "gem_check") {
  window.gtag?.("event", name, { tool: "support_gems" });
}

export function GemPlanner({ entries, templates }: { entries: Entry[]; templates: Template[] }) {
  const navigateGoals=useRef<(()=>void)|null>(null);
  const navigateGear=useRef<((key:GearDestination)=>void)|null>(null);
  const [library, setLibrary] = useState<Library>(() => initialLibrary());
  const [preset, setPreset] = useState("");
  const character = library.characters[library.active];
  const plans = character.plans;
  const [session,setSession] = useState(0);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  const snapshot = useRef<string | null>(null);
  const storageWarning = "Storage unavailable. Export a backup before leaving this page.";
  const guide=useRef<{slug:string;used:()=>void}|null>(null);
  const [linkedSkill,setLinkedSkill]=useState("");
  const [current, setCurrent] = useState("rapid-shot");
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [reverse, setReverse] = useState(false);
  const [page, setPage] = useState(0);
  const [message, setMessage] = useState("");
  const index = new Map(entries.map(e => [e.slug, e]));
  const active = index.get(current) ?? entries[0];
  const saved = plans.find(p => p.slug === active.slug);
  const matches = search(entries, query, group, reverse);
  const groups = Array.from(new Set(entries.map(e => e.group))).sort();

  useEffect(() => {
    let previous = initialLibrary();
    try {
      const raw = localStorage.getItem(libraryKey);
      snapshot.current = raw;
      const legacy = localStorage.getItem(storageKey);
      previous = loadLibrary(raw, legacy, entries, templates);
      setLibrary(previous);
      // 新存档写入并回读成功后才移除旧清单。
      if (raw === null && legacy !== null) {
        const migrated = JSON.stringify({version:2,...previous});
        localStorage.setItem(libraryKey,migrated);
        if (localStorage.getItem(libraryKey) === migrated) {
          snapshot.current = migrated;
          localStorage.removeItem(storageKey);
        }
      }
    } catch { setStorageError(storageWarning); }
    setCurrent(previous.characters[previous.active].plans[0]?.slug ?? "rapid-shot");
    function openHash() {
      const slug = window.location.hash.slice(1);
      setPreset(slug.startsWith("build=") ? slug.slice(6) : "");
      guide.current=null;
      const linked=entries.some(e=>e.slug===slug);
      setLinkedSkill(linked?slug:"");
      if(linked)setCurrent(slug);
    }
    openHash();
    setReady(true);
    window.addEventListener("hashchange", openHash);
    return () => window.removeEventListener("hashchange", openHash);
  }, [entries,templates]);

  // 角色面板挂载后再定位，避免手机端停留在长列表顶部。手动切换技能不触发归因。
  useEffect(()=>{
    if(!ready || !linkedSkill || current!==linkedSkill)return;
    const detail=document.getElementById("gem-detail");
    if(!detail)return;
    detail.focus({preventScroll:true});
    detail.scrollIntoView({block:"start"});
    const used=window.claimSkillGuide?.(linkedSkill);
    if(used)guide.current={slug:linkedSkill,used};
    setLinkedSkill("");
  },[ready,linkedSkill,current]);

  function guideUse(slug:string){
    if(guide.current?.slug===slug)guide.current.used();
  }

  // 首页链接只带固定的工具名称。等角色存档加载后再定位折叠面板。
  useEffect(()=>{
    if(!ready)return;
    function resume(){
      const hash=location.hash;
      if(hash==="#advertisement"){
        document.getElementById("advertisement")?.scrollIntoView({block:"start"});
        return;
      }
      if(!hash.startsWith("#resume-"))return;
      if(hash==="#resume-goals")return navigateGoals.current?.();
      if(hash==="#resume-gear")return navigateGear.current?.("gear");
      if(hash==="#resume-history" && document.getElementById("upgrade-history"))return navigateGear.current?.("history");
      if(hash==="#resume-targets" && document.getElementById("price-targets"))return navigateGear.current?.("targets");
      if(hash==="#resume-quotes")return navigateGear.current?.("quotes");
      if(hash==="#resume-shopping")return navigateGear.current?.("shopping");
      const section=document.getElementById(hash==="#resume-skills"?"saved-skills":"character-overview");
      section?.focus({preventScroll:true});
      section?.scrollIntoView({block:"start"});
    }
    resume();
    window.addEventListener("hashchange",resume);
    return ()=>window.removeEventListener("hashchange",resume);
  },[ready]);

  function dismiss() {
    setPreset("");
    if (location.hash.startsWith("#build=")) window.history.replaceState(null,"",location.pathname+location.search);
  }

  function save(next: Library, switchCharacter = false) {
    setLibrary(next);
    if (switchCharacter) {
      guide.current=null;
      setSession(n=>n+1);
      const slug = next.characters[next.active].plans[0]?.slug ?? "rapid-shot";
      setCurrent(slug);
      filter("", "", false);
      setMessage("");
      setPreset("");
      window.history.replaceState(null, "", location.pathname + location.search);
    }
    if (!storageError) {
      try {
        // 防止旧标签页覆盖另一标签页刚更新的角色。
        if (localStorage.getItem(libraryKey) !== snapshot.current) {
          setStorageError("Another tab changed this list. Changes here are temporary. Export a backup before reloading.");
          return;
        }
        const nextRaw = JSON.stringify({version:2,...next});
        localStorage.setItem(libraryKey, nextRaw);
        snapshot.current = nextRaw;
      } catch { setStorageError(storageWarning); }
    }
  }

  function commit(plans: Plan[]) {
    save(updateCharacter(library, {plans}));
  }

  function choose(slug: string, resume = false) {
    if(slug!==current)guide.current=null;
    setCurrent(slug);
    setMessage("");
    window.history.replaceState(null, "", "#" + slug);
    if (window.matchMedia("(max-width: 767px)").matches) {
      document.getElementById("gem-detail")?.scrollIntoView({block:"start"});
    }
    event(resume ? "gem_resume" : "gem_select");
  }

  function filter(text: string, category: string, bySupport: boolean) {
    setQuery(text);
    setGroup(category);
    setReverse(bySupport);
    setPage(0);
  }

  async function copy() {
    const url = location.origin + location.pathname + "#" + active.slug;
    try { await navigator.clipboard.writeText(url); setMessage("Skill link copied. Your checklist stays private."); }
    catch { setMessage(url); }
  }

  return <div className="mt-7 space-y-5">
    {storageError && <p role="alert" className="rounded-md border border-amber-200/40 p-3 text-amber-200">{storageError}</p>}
    {ready && <CharacterPanel navigateGoals={navigateGoals} index={index} jump={key=>{
      if(key!=="skills"){navigateGear.current?.(key);return;}
      const target=document.getElementById(plans.length?"saved-skills":"support-search");
      target?.focus({preventScroll:true});target?.scrollIntoView({block:"start"});
    }} entries={entries} templates={templates} library={library}
      save={save} preset={preset} dismiss={dismiss} />}
    {ready && <GearTools navigateGear={navigateGear} key={"gear-"+session} level={character.level} baseline={character.baseline}
      archive={{watches:character.watches??[],saveWatches:watches=>save(updateCharacter(library,{watches})),
        records:character.rankings??[],update:rankings=>save(updateCharacter(library,{rankings}))}}
      owner={{name:character.name,plan:character.shopping,temporary:!!storageError,
        save:shopping=>save(updateCharacter(library,{shopping}))}}
      savedOnly={!!plans.length} entries={plans.length ? plans.map(p=>index.get(p.slug)!) : [active]}
      loadouts={character.loadouts ?? []} comparison={character.comparison}
      saveLoadouts={(loadouts,comparison)=>save(updateCharacter(library,{loadouts,comparison}))}
      save={baseline=>save(updateCharacter(library,{baseline}))}
      profile={character.resistances} temporary={!!storageError}
      saveResistance={resistances=>save(updateCharacter(library,{resistances}))} />}
    {ready && <SkillCompare key={library.active} saved={character.skillPair} temporary={!!storageError}
      remember={skillPair=>save(updateCharacter(library,{skillPair}))} entries={entries} active={active}
      plans={plans} level={library.characters[library.active].level}
      check={(item,support,checked) => {
        commit(setChecked(plans,item,support,checked));
        if (checked){event("gem_check");guideUse(item.slug);}
      }}
      add={slug => {commit([{slug,found:[]},...plans]);event("gem_save");guideUse(slug);}} />}
    <section id="saved-skills" tabIndex={-1} className={panel+" scroll-mt-40"} aria-label="Saved skills">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-bold text-white">My checklist <span className="text-amber-200">· {plans.length}</span></h2>
        <p className={!storageError ? "text-xs text-zinc-400" : "text-sm text-amber-200"} role="status">
          {!storageError ? "Saved in this browser only" : "Changes in this tab only"}
        </p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {!plans.length && <p className="text-sm text-zinc-400">Save a skill or check a support below to start your list.</p>}
        {plans.map(plan => {
          const item = index.get(plan.slug)!;
          return <button key={plan.slug} className={button + (active.slug === plan.slug ? on : off)}
            aria-pressed={active.slug === plan.slug} onClick={() => choose(plan.slug, true)}>
            {item.name} {item.supports.length > 0 && <span className="ml-1 tabular-nums">{plan.found.length}/{item.supports.length}</span>}
          </button>;
        })}
      </div>
      {!!plans.length && <CharacterRoute key={library.active} plans={plans} index={index}
        level={library.characters[library.active].level} commit={commit} open={slug=>{
          choose(slug,true);
          document.getElementById("gem-detail")?.focus({preventScroll:true});
          document.getElementById("gem-detail")?.scrollIntoView({block:"start"});
        }}/>}
    </section>
    <div className="grid items-start gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section className={panel} aria-label="Search gems">
        <div className="grid grid-cols-2 gap-2">
          {[false,true].map(mode => <button key={String(mode)} aria-pressed={reverse === mode}
            className={button + (reverse === mode ? on : off)} onClick={() => filter("", "", mode)}>
            {mode ? "By support" : "By skill"}
          </button>)}
        </div>
        <label className="mt-5 block">
          <span className={label}>{reverse ? "Support gem" : "Active skill"}</span>
          <input id="support-search" type="search" className="mt-1 w-full scroll-mt-52 rounded-md border border-white/20 bg-black px-3 py-3 text-base focus:border-cyan-300"
            value={query} onChange={e => filter(e.target.value, group, reverse)}
            placeholder={reverse ? "Try Rapid Attacks" : "Try Bonestorm"} />
        </label>
        <select aria-label="Skill group" className="mt-2 w-full rounded-md border border-white/15 bg-zinc-900 p-3 capitalize"
          value={group} onChange={e => filter(query, e.target.value, reverse)}>
          <option value="">All groups</option>
          {groups.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        <div className="mt-4 flex items-center justify-between">
          <span className="text-sm text-zinc-400" aria-live="polite">{matches.length} {matches.length === 1 ? "skill" : "skills"}</span>
          <button className="px-2 py-2 text-sm text-cyan-200 underline" onClick={() => filter("", "", reverse)}>Reset filters</button>
        </div>
        {matches.length === 0 && <p className="py-3 text-sm text-zinc-300">No match in this shortlist. Try fewer words or a different group.</p>}
        <ul className="divide-y divide-white/10">
          {matches.slice(page*size, (page+1)*size).map(item =>
            <li key={item.slug}><button className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left hover:text-amber-200 aria-pressed:text-amber-200"
              aria-pressed={item.slug === current} onClick={() => choose(item.slug)}>
              <span className="font-semibold">{item.name}</span>
              <span className="text-right text-xs capitalize text-zinc-400">{item.group}</span>
            </button></li>)}
        </ul>
        {matches.length > size && <div className="mt-3 flex items-center justify-between gap-1">
          <button className={button + off + " disabled:opacity-40"} disabled={!page} onClick={() => setPage(page-1)}>Prev</button>
          <span className="text-sm tabular-nums">{page+1} / {Math.ceil(matches.length/size)}</span>
          <button className={button + off + " disabled:opacity-40"} disabled={(page+1)*size >= matches.length} onClick={() => setPage(page+1)}>Next</button>
        </div>}
      </section>
      <section id="gem-detail" tabIndex={-1} className="scroll-mt-44 min-w-0 rounded-xl border border-cyan-300/25 bg-gradient-to-br from-cyan-950/50 to-zinc-950 p-5 sm:p-7" aria-label="Selected skill">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className={label}>{active.group}</p>
            <h2 className="mt-1 text-3xl font-black" aria-live="polite">{active.name}</h2></div>
          <button disabled={!ready} className={button + (saved ? off : on)} onClick={() => {
            if (saved) {
              commit(plans.filter(p => p.slug !== current));
              setMessage("Skill removed from this checklist.");
            } else {
              commit([{slug:current,found:[]},...plans]);
              event("gem_save");guideUse(current);
              setMessage("");
            }
          }}>{saved ? "Remove skill" : "+ Save skill"}</button>
        </div>
        {active.supports.length > 0 ? <>
          <div className="mb-2 mt-7 flex justify-between gap-3 text-sm text-zinc-200">
            <h3 className="font-bold">Suggested supports</h3>
            <span>{saved?.found.length ?? 0} of {active.supports.length} found</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-amber-200" style={{width: ((saved?.found.length ?? 0) * 100 / active.supports.length) + "%"}} /></div>
          <p className="mb-4 mt-3 text-sm leading-6 text-zinc-300">Mark gems you own. These are alternatives to try individually. Check socket limits and current in-game restrictions.</p>
          <ul className="space-y-2">{active.supports.map(s =>
            <li key={s} className="flex flex-wrap items-center justify-between gap-x-2 rounded-lg border border-white/15 bg-black/25 px-3">
              <label className="flex min-h-14 flex-1 cursor-pointer items-center gap-3 py-2 font-bold">
                <input className="size-5 shrink-0 accent-amber-200" type="checkbox" disabled={!ready}
                  checked={saved?.found.includes(s) ?? false}
                  onChange={e => {commit(toggleFound(plans,active,s));setMessage("");if (e.target.checked){event("gem_check");guideUse(current);}}}/>
                {s}
              </label>
              <button className="min-h-11 text-sm text-cyan-200 underline" aria-label={"Find other skills for " + s}
                onClick={() => {filter(s, "", true);document.getElementById("support-search")?.focus();}}>Find skills</button>
            </li>)}</ul>
        </> : <h3 className="mt-6 text-lg font-bold">{active.test ? "Special skill" : "No verified support list yet"}</h3>}
        {active.test && <p className="mt-5 border-l-2 border-amber-200 pl-4 text-sm leading-6 text-amber-50">{active.test}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-bold">
          <Link className="text-amber-200 underline" href={"/skills/"+current}>Skill guide →</Link>
          {active.source && <a className="text-cyan-200 underline" href={active.source}>PoE2DB reference</a>}
          <button className={button + off} onClick={copy}>Copy skill link</button>
        </div>
        <p className="mt-2 break-all text-sm text-cyan-200" role="status">{message}</p>
      </section>
    </div>
    <Link href="/tools/exitlag" data-placement="planner" className="block text-cyan-200 underline">Combat feels delayed? Check ping and frame time →</Link>
    <p className="text-xs leading-5 text-zinc-400">Shortlists for {entries.filter(e => e.supports.length).length} of {entries.length} skills · Reviewed 20 December 2026. Reverse search covers listed pairings only. Removing a skill also clears its checkmarks.</p>
  </div>;
}
