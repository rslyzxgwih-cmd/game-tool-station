"use client";
import {useEffect,useState} from "react";
import Link from "next/link";

const key="poe2-brief-reminder-v1";
const today=()=>new Date().toISOString().slice(0,10);
function useReminder(){
  const [date,setDate]=useState<string|null>(null);
  const [day,setDay]=useState("");
  useEffect(()=>{
    function sync(){
      setDay(today());
      try{setDate(localStorage.getItem(key))}catch{setDate(null)}
    }
    sync();
    const timer=setInterval(sync,60000);
    window.addEventListener("storage",sync);window.addEventListener("pageshow",sync);
    document.addEventListener("visibilitychange",sync);
    return ()=>{clearInterval(timer);window.removeEventListener("storage",sync);window.removeEventListener("pageshow",sync);document.removeEventListener("visibilitychange",sync)};
  },[]);
  return {date,day,setDate};
}
export function BriefLink(){
  const {date,day}=useReminder();
  const due=date!==null&&date!==day;
  return <Link href="/tools/my-gear#brief" className="inline-flex min-h-12 items-center rounded-lg border border-zinc-600 px-5 py-3 font-bold text-cyan-200 hover:border-cyan-300">
    {due?<><span className="mr-2 h-2 w-2 rounded-full bg-amber-300"/>Today’s gear brief →</>:"My gear · Daily brief →"}
  </Link>
}
export function BriefReminder(){
  const {date,day,setDate}=useReminder();
  const [error,warn]=useState(false);
  function save(v:string|null){
    try{
      if(v===null)localStorage.removeItem(key);else localStorage.setItem(key,v);
      setDate(v);warn(false);
      if(v!==null)window.rareEvent?.(date===null?"brief_reminder_enabled":"brief_reviewed");
    }catch{warn(true)}
  }
  return <div className="flex flex-wrap items-center gap-3 text-xs">
    <label className="flex items-center gap-2"><input type="checkbox" checked={date!==null} onChange={e=>save(e.target.checked?today():null)}/> Show a daily reminder on the homepage</label>
    {date!==null&&(date===day?<span>Next reminder at 00:00 UTC</span>:
      <button className="rounded border border-zinc-500 p-2" onClick={()=>save(today())}>Dismiss for today · all leagues</button>)}
    {error&&<span role="alert">Cannot save reminder on this device.</span>}
  </div>
}
