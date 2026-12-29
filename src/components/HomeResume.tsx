"use client";

import Link from "next/link";
import { useEffect,useRef,useState } from "react";
import { hiddenKey,legacyKey,libraryKey } from "@/lib/characterKeys";
import type { HomeSummary } from "@/lib/homeProgress";

export function HomeResume(){
  const [summary,setSummary]=useState<HomeSummary|null>(null);
  const localChoice=useRef<boolean|null>(null);
  const [hidden,setHidden]=useState(false);
  useEffect(()=>{
    let revision=0;
    let timer:number|undefined;
    async function refresh(){
      const current=++revision;
      window.clearTimeout(timer);
      try{
        const raw=localStorage.getItem(libraryKey);
        const legacy=raw===null?localStorage.getItem(legacyKey):null;
        if(!raw&&!legacy){setSummary(null);return;}
        const {homeProgress}=await import("@/lib/homeProgress");
        if(current!==revision)return;
        const hide=localChoice.current??(localStorage.getItem(hiddenKey)==="1");
        const next=homeProgress(raw,legacy);
        setHidden(hide);setSummary(next);
        // 页面停留跨过复查期限时更新计数，无未到期报价时不轮询。
        if(next && next.pending>next.due && !hide && !document.hidden){
          timer=window.setTimeout(refresh,60000);
        }
      }catch{if(current===revision)setSummary(null);}
    }
    function changed(event:StorageEvent){
      if(event.key===null||[libraryKey,legacyKey,hiddenKey].includes(event.key))void refresh();
    }
    function visible(){
      if(!document.hidden)void refresh();
    }
    void refresh();
    document.addEventListener("visibilitychange",visible);
    window.addEventListener("storage",changed);
    window.addEventListener("pageshow",refresh);
    return ()=>{
      revision++;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange",visible);
      window.removeEventListener("storage",changed);
      window.removeEventListener("pageshow",refresh);
    };
  },[hidden]);
  if(!summary)return null;
  function toggle(){
    setHidden(!hidden);
    try{
      if(hidden)localStorage.removeItem(hiddenKey);
      else localStorage.setItem(hiddenKey,"1");
      localChoice.current=null;
    }catch{localChoice.current=!hidden;}
  }
  function track(destination:string){
    window.gtag?.("event","home_character_resume",{tool:"support_gems",destination});
  }
  if(hidden)return <button className="peer min-h-11 self-start text-sm font-semibold text-amber-100 underline" onClick={toggle}>Show saved progress</button>;
  const {name,level,done,goals,skills,loadouts,hasGear,pending,due,hits,plans}=summary;
  const counts=[pending?pending+" to buy":"",plans?plans+" saved plan"+(plans===1?"":"s"):""].filter(Boolean);
  const shortcut=hits?["targets",hits+" price target"+(hits===1?"":"s")+" met"]:
    plans?["history","Saved plans"]:pending?["shopping","Shopping list"]:null;
  const shortcuts = [
    ...(skills ? [["skills", "Skill checklist", skills+" saved"]] : []),
    ...(hasGear ? [["gear", "Gear check", loadouts ? loadouts+" saved" : "Base stats"]] : []),
    ...(goals ? [["goals", "Leveling", done===goals ? "Complete" : (goals-done)+" left"]] : []),
  ];
  return <aside aria-label="Saved character" className="peer relative flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-amber-200/35 bg-zinc-950/90 px-4 py-3 shadow-lg sm:pr-20">
    <div className="min-w-0 flex-1 basis-64">
      <p className="pr-12 text-xs font-bold uppercase tracking-widest text-amber-200 sm:pr-0">Saved locally · Level {level}</p>
      <p className="mt-1 break-words text-xl font-bold leading-tight">{name}</p>
      {!!counts.length && <p className="mt-1 text-sm text-zinc-300">{counts.join(" · ")}</p>}
    </div>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold">
      <Link href="/tools/support-gems#resume-dashboard" prefetch={false} onClick={()=>track("dashboard")}
        className="inline-flex min-h-11 items-center rounded-md bg-amber-200 px-4 text-zinc-950 hover:bg-amber-100">Continue character →</Link>
      {due>0 && <Link href="/tools/support-gems#resume-quotes" prefetch={false} onClick={()=>track("quotes")}
        className="inline-flex min-h-11 items-center rounded-md border border-amber-200/50 px-3 text-amber-100 hover:border-amber-200">
        Review {due} {due===1?"price":"prices"} →
      </Link>}
      {shortcut && <Link href={"/tools/support-gems#resume-"+shortcut[0]} prefetch={false} onClick={()=>track(shortcut[0])}
        className="inline-flex min-h-11 items-center text-cyan-100 underline underline-offset-4">{shortcut[1]}</Link>}
      <button className="absolute right-1 top-0 min-h-11 min-w-12 text-xs text-zinc-300 hover:text-white" aria-label="Hide saved progress" onClick={toggle}>Hide</button>
    </div>
    {shortcuts.length>0 && <nav aria-label="Resume saved activities" className="flex w-full min-w-0 flex-wrap gap-2">
      {shortcuts.map(([key,title,value])=>
        <Link key={key} href={"/tools/support-gems#resume-"+key} prefetch={false} onClick={()=>track(key)}
          className="flex min-h-11 flex-1 basis-20 flex-col justify-center rounded-md border border-cyan-200/20 bg-cyan-200/5 px-2 py-2 text-sm font-semibold leading-tight text-cyan-100 hover:border-cyan-200 focus-visible:outline focus-visible:outline-amber-200 sm:flex-row sm:items-center sm:justify-between sm:px-3">
          <span>{title}</span>
          <span className="mt-1 text-xs font-medium text-zinc-300 sm:mt-0">{value} →</span>
        </Link>
      )}
    </nav>}
  </aside>;
}
