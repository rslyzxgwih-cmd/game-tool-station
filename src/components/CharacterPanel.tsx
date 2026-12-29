"use client";

import { CharacterDashboard } from "./CharacterDashboard";
import type { Destination } from "@/lib/dashboard";
import Link from "next/link";
import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { addCore, appendCharacter, exportCharacter, importCharacter, removeCharacter, updateCharacter,
  type Character, type Library, type Template } from "@/lib/characters";
import type { Entry } from "@/lib/planner";

const base = "min-h-11 rounded-md border px-3 py-2 text-sm font-bold transition disabled:opacity-40";
const secondary = base + " border-white/15 bg-white/5 hover:border-cyan-200/70";
const primary = base + " border-amber-300 bg-amber-200 text-zinc-950 hover:bg-amber-100";
const field = "mt-1 block min-h-11 w-full min-w-0 rounded-md border border-white/20 bg-zinc-950 px-3 text-base text-white focus:border-amber-200";
const caption = "block min-w-0 text-xs font-semibold text-zinc-300";
type Props = {
  navigateGoals: Ref<() => void>;
  index:Map<string,Entry>; jump:(key:Exclude<Destination,"goals">)=>void;
  entries: Entry[];
  templates: Template[];
  library: Library;
  save: (next: Library, switchCharacter?: boolean) => void;
  preset?: string;
  dismiss: () => void;
};

export function CharacterPanel({navigateGoals,index,jump,entries,templates,library,save,preset,dismiss}: Props) {
  const character = library.characters[library.active];
  const template = templates.find(t => t.slug === character.build);
  const [editor,setEditor] = useState<"new" | "edit" | null>(null);
  const [expanded,setExpanded] = useState(false);
  function openGoals() {
    setExpanded(true);
    requestAnimationFrame(() => {
      const next = document.querySelector<HTMLInputElement>("#leveling-list input:not(:checked):enabled");
      const target = next ?? document.getElementById("leveling-goals");
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:next ? "center" : "start"});
    });
  }
  useImperativeHandle(navigateGoals, () => openGoals, []);
  const [notice,setNotice] = useState("");
  const [task,setTask] = useState("");
  const [busy,setBusy] = useState(false);
  const latest = useRef(library);
  latest.current = library;
  const file = useRef<HTMLInputElement>(null);
  const done = character.goals.filter(g => g.done).length;
  const total = character.goals.length;
  const patch = (p:Partial<Character>) => save(updateCharacter(library,p));

  function closeEditor() {
    setEditor(null);
    dismiss();
  }

  function download() {
    const url = URL.createObjectURL(new Blob([exportCharacter(character)], {type:"application/json"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "poe2-character.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  async function readFile(data: File) {
    setBusy(true);
    try {
      if (data.size > 1024 * 1024) throw new Error("File too large");
      const copy = importCharacter(await data.text(), entries, templates);
      save(appendCharacter(latest.current,copy),true);
      setNotice("Imported as a new character. Existing characters were kept.");
      setTask("");
      setExpanded(true);
    } catch {
      setNotice("Import failed. Choose a compatible character JSON file under 1 MB. Your list is unchanged.");
    } finally { setBusy(false); }
  }

  const incoming = templates.find(t => t.slug === preset);
  return <section aria-label="Character planner" className="min-w-0 rounded-xl border border-amber-300/25 bg-gradient-to-br from-amber-200/[.07] via-zinc-950 to-cyan-950/30 p-4 sm:p-6">
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-auto basis-52 text-xs font-bold uppercase tracking-widest text-amber-200">
        My characters · {library.characters.length}
        <select className={field} aria-label="Active character" value={library.active} disabled={busy}
          onChange={e => {
            save({...library,active:Number(e.target.value)},true);
            setNotice(""); setTask(""); closeEditor();
            window.gtag?.("event","character_switch",{tool:"support_gems"});
          }}>
          {library.characters.map((c,i) => <option key={i} value={i}>{c.name} · Lv {c.level}{c.hero ? " · "+c.hero[0].toUpperCase()+c.hero.slice(1) : ""}</option>)}
        </select>
      </label>
      <button className={primary} disabled={busy || !!editor || !!incoming} onClick={() => {dismiss();setNotice("");setEditor("new");}}>+ New character</button>
      <button className={secondary} disabled={busy || !!editor || !!incoming} onClick={() => {dismiss();setNotice("");setEditor("edit");}}>Edit</button>
      {!editor && !incoming && <button className={secondary} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? "Hide progress" : "Progress & backup"}
      </button>}
    </div>
    {editor || incoming ? <Editor key={(incoming?.slug ?? editor)+":"+library.active}
      character={editor === "edit" ? character : undefined} templates={templates} incoming={incoming}
      cancel={closeEditor} names={library.characters.filter((_,i)=> editor !== "edit" || i !== library.active).map(c=>c.name)}
      submit={c => {
        const editing = editor === "edit";
        save(editing ? updateCharacter(library,c) : appendCharacter(library,c),true);
        closeEditor(); setExpanded(true); setTask(""); setNotice(editing ? "Character updated." : "Character created.");
        if (!editing) window.gtag?.("event","character_create",{tool:"support_gems"});
      }}/> : <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        {template ? <Link href={"/builds/"+template.slug} className="font-bold text-cyan-200 underline">{template.title} →</Link> :
          <button disabled={busy} className="text-cyan-200 underline" onClick={()=>setEditor("edit")}>Choose a build or plan your own</button>}
        {total>0 && <span className="tabular-nums text-amber-100">{done} / {total} goals</span>}
      </div>
      {total>0 && <progress aria-label="Leveling progress" value={done} max={total} className="mt-2 block h-1.5 w-full accent-amber-200" />}
      <CharacterDashboard character={character} index={index} jump={key=>{
        if(key!=="goals"){jump(key);return;}
        openGoals();
      }}/>
      {expanded && <fieldset disabled={busy} className="mt-4 min-w-0 space-y-4 border-t border-white/10 pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <h3 id="leveling-goals" tabIndex={-1} className="mr-auto scroll-mt-40 font-bold">Leveling goals</h3>
          <button aria-label="Decrease level" className={secondary} disabled={character.level<=1} onClick={()=>patch({level:character.level-1})}>−</button>
          <span className="font-bold tabular-nums">Lv {character.level}</span>
          <button aria-label="Increase level" className={secondary} disabled={character.level>=100} onClick={()=>patch({level:character.level+1})}>+</button>
        </div>
        <ol id="leveling-list" className="divide-y divide-white/10">{character.goals.map((goal,i) =>
          <li className="flex items-center gap-2" key={i}>
            <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-start gap-3 py-3 text-sm leading-6">
              <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-amber-200" checked={goal.done}
                onChange={() => patch({goals:character.goals.map((g,j)=>j===i?{...g,done:!g.done}:g)})}/>
              <span className={goal.done ? "break-words text-zinc-400 line-through" : "break-words text-zinc-200"}>{goal.text}</span>
            </label>
            <button aria-label={"Remove goal "+(i+1)} className="min-h-11 px-3 text-xl text-zinc-400 hover:text-white"
              onClick={()=>patch({goals:character.goals.filter((_,j)=>j!==i)})}>×</button>
          </li>)}</ol>
        {total<100 && <div className="flex items-end gap-2">
          <label className={caption+" flex-1"}>Personal goal<input className={field} placeholder="Find a better bow" maxLength={160} value={task}
            onChange={e=>setTask(e.target.value)} /></label>
          <button disabled={!task.trim()} className={secondary} onClick={()=>{patch({goals:[...character.goals,{text:task.trim(),done:false}]});setTask("");}}>Add goal</button>
        </div>}
        <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
          <button className={secondary} onClick={download}>Export character</button>
          <button className={secondary} onClick={()=>file.current?.click()}>Import copy</button>
          <input ref={file} hidden type="file" accept=".json,application/json" onChange={e=>{
            const data=e.target.files?.[0]; e.target.value=""; if(data) void readFile(data);
          }}/>
          <button className={base+" border-red-200/20 text-red-200 sm:ml-auto"} onClick={()=>{
            if(!confirm("Delete "+character.name+" and its goals, gear, upgrade plans, price targets, shopping list and checklist? This cannot be undone.")) return;
            save(removeCharacter(library),true); setTask("");setNotice("Character deleted.");
          }}>Delete character</button>
        </div>
        <p className="text-xs leading-5 text-zinc-400">Export saves this character, goals, resistance baseline, gear loadouts, saved upgrade plans, price targets, personal shopping list and gem checklist to a JSON file. Import adds a copy. Keep your backup private.</p>
      </fieldset>}
    </>}
    {notice && <p role="status" className="mt-3 text-sm text-cyan-100">{notice}</p>}
  </section>;
}

function Editor({character,templates,incoming,cancel,submit,names}:{
  character?:Character; templates:Template[]; incoming?:Template; cancel:()=>void; submit:(c:Character)=>void; names:string[];
}) {
  const [name,setName] = useState(character?.name ?? "");
  const [hero,setHero] = useState(character?.hero ?? incoming?.hero ?? "");
  const [build,setBuild] = useState(character?.build ?? incoming?.slug ?? "");
  const [level,setLevel] = useState(String(character?.level ?? 1));
  const selected = templates.find(t=>t.slug===build);
  const changed = character?.build !== build;
  const duplicate = names.some(n => n.toLowerCase()===name.trim().toLowerCase());
  const validLevel = /^([1-9][0-9]?|100)$/.test(level);
  const combined = (character?.goals ?? []).slice();
  if (changed && selected) for (const text of selected.steps) {
    if (!combined.some(g=>g.text===text)) combined.push({text,done:false});
  }
  const canSave = name.trim() && validLevel && !duplicate && combined.length<=100;
  return <div className="mt-5 border-t border-white/10 pt-4">
    <h3 className="text-lg font-bold">{character ? "Edit character" : "New character"}</h3>
    <div className="mt-3 grid gap-3 md:grid-cols-[2fr_1fr_1.5fr_3fr]">
      <label className={caption}>Character name
        <input className={field} value={name} maxLength={32} placeholder="Character nickname" autoComplete="off" onChange={e=>setName(e.target.value)}/>
      </label>
      <label className={caption}>Level
        <input className={field} type="number" min={1} max={100} value={level} onChange={e=>setLevel(e.target.value)}/>
      </label>
      <label className={caption}>Class
        <select className={field+" capitalize"} value={hero} onChange={e=>{setHero(e.target.value);setBuild("");}}>
          <option value="">Undecided</option>
          {Array.from(new Set(templates.map(t=>t.hero))).sort().map(h=><option key={h} value={h}>{h[0].toUpperCase()+h.slice(1)}</option>)}
        </select>
      </label>
      <label className={caption}>Build
        <select className={field} disabled={!hero} value={build} onChange={e=>setBuild(e.target.value)}>
          <option value="">{hero ? "Custom build" : "Select a class first"}</option>
          {templates.filter(t=>t.hero===hero).map(t=><option key={t.slug} value={t.slug}>{t.title}</option>)}
        </select>
      </label>
    </div>
    {selected && changed && <p className="mt-3 text-sm text-zinc-300">Adds missing core skills and leveling goals. Your existing progress stays in place.</p>}
    {duplicate && <p role="alert">Choose a different name for this character.</p>}
    {!validLevel && <p role="alert">Enter a whole level from 1 to 100.</p>}
    {combined.length>100 && <p role="alert">Make room in your list of 100 goals before adding a build.</p>}
    <div className="mt-4 flex flex-wrap gap-2">
      <button className={primary} disabled={!canSave} onClick={()=>{
        const plans=character?.plans ?? [];
        submit({name:name.trim(),hero,build,level:Number(level),goals:combined,
          plans:changed && selected ? addCore(plans,selected) : plans});
      }}>{character ? "Save changes" : "Create character"}</button>
      <button className={secondary} onClick={cancel}>Cancel</button>
    </div>
  </div>;
}
