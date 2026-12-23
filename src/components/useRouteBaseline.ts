import { useEffect, useState } from "react";
import { validReading } from "@/lib/routeComparison";

const key="poe2-route-baseline-v1";
export type Baseline={ping:string;spikes:string;time:number};

export function readBaseline():Baseline|null {
  const raw=localStorage.getItem(key);
  if(raw===null)return null;
  const row=JSON.parse(raw);
  if(typeof row?.ping!=="string" || typeof row.spikes!=="string" ||
    !validReading(row.ping) || !validReading(row.spikes) ||
    !Number.isSafeInteger(row.time) || row.time<=0 || row.time>8640000000000000)
    throw new Error("Invalid baseline");
  return {ping:row.ping,spikes:row.spikes,time:row.time};
}

export function useRouteBaseline(){
  const [draft,setDraft]=useState<Baseline|null>(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    function refresh(){
      try{setDraft(readBaseline());setError("");}
      catch{setDraft(null);setError("Cannot read the saved first run. You can still compare here.");}
    }
    refresh();
    function sync(e:StorageEvent){if(e.key===key || e.key===null)refresh();}
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[]);
  function save(fields:string[]){
    if(fields.length!==4 || !validReading(fields[0]) || !validReading(fields[2]))return;
    try{
      const previous=readBaseline();
      if(previous && !window.confirm("Replace the first run saved in this browser?"))return;
      const row={ping:fields[0].trim(),spikes:fields[2].trim(),time:Date.now()};
      localStorage.setItem(key,JSON.stringify(row));
      setDraft(row);setError("");
    }catch{setError("Could not save the first run. Keep this tab open or clear the stored first run.");}
  }
  function remove(){
    try{localStorage.removeItem(key);setDraft(null);setError("");}
    catch{setError("Could not delete the first run. Check your browser storage.");}
  }
  return {draft,error,save,remove};
}
