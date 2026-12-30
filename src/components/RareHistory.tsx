"use client";
import {useEffect,useState} from "react";
import {libraryKey} from "@/lib/characterKeys";
import {analyze} from "@/lib/rareAdvisor";

const key="poe2-rare-history-v1";
type Saved={text:string;character:string};
const button="rounded-md border border-zinc-600 px-3 py-2 hover:border-amber-300";
function read():Saved[]|null{
  const data=JSON.parse(localStorage.getItem(key)??"null");
  if(data===null)return null;
  if(!Array.isArray(data)||data.length>8)throw Error();
  return data.map(x=>{
    if(typeof x?.text!=="string"||typeof x.character!=="string"||x.character.length>100)throw Error();
    analyze(x.text);
    return {text:x.text,character:x.character};
  });
}
function plannerName(){
  try{
    const lib=JSON.parse(localStorage.getItem(libraryKey)??"null");
    const name=lib?.characters?.[lib.active]?.name;
    if(typeof name==="string")return name.slice(0,100);
  }catch{/* 角色档案不可用时不添加标签 */}
  return "";
}
export function RareHistory({source,restore}:{source:string;restore:(text:string,current:boolean)=>void}){
  const [list,setList]=useState<Saved[]|null>(null);
  const [error,setError]=useState("");
  const enabled=list!==null;
  function save(a:Saved[]|null){
    try{
      if(a===null)localStorage.removeItem(key);
      else localStorage.setItem(key,JSON.stringify(a));
      setList(a);setError("");
    }catch{setError("Could not change local history. Check browser storage.")}
  }
  useEffect(()=>{
    function sync(){
      try{setList(read());setError("")}
      catch{setList(null);setError("Cannot read history. Check browser storage.")}
    }
    sync();window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[]);
  useEffect(()=>{
    if(!enabled||!source)return;
    const timeout=setTimeout(()=>{
      try{
        const prior=read();
        if(!prior)return;
        const character=plannerName();
        const items=(JSON.parse(source) as string[]).map(text=>({character,text}));
        const combined=items.concat(prior).filter((v,i,a)=>a.findIndex(x=>x.text===v.text&&x.character===v.character)===i).slice(0,8);
        if(JSON.stringify(prior)!==JSON.stringify(combined))save(combined);
      }catch{setError("Could not save local history.")}
    },750);
    return ()=>clearTimeout(timeout);
  },[enabled,source]);
  return <div className="rounded-lg border border-zinc-800 px-4 py-3">
    <label className="flex items-center gap-2"><input type="checkbox" checked={enabled} disabled={!!error&&!enabled} onChange={e=>{
      if(e.target.checked)save([]);
      else if(!list?.length||confirm("Turn off history and remove saved tooltips on this device?"))save(null);
    }}/> Remember my last 8 rare tooltips and active planner name on this device</label>
    {error&&<p role="alert">{error}</p>}
    {list&&list.length>0&&<details className="mt-2">
      <summary className="cursor-pointer py-2 text-amber-200">Recent gear ({list.length})</summary>
      {list.map(({text,character},i)=>{
        const item=analyze(text);
        return <div key={i} className="flex flex-wrap items-center gap-2 border-t border-zinc-800 py-2">
          <span className="mr-auto min-w-0 break-words">{item.name} · {item.base}{character&&" · "+character}</span>
          <button className={button} onClick={()=>restore(text,false)}>Compare as new</button>
          <button className={button} onClick={()=>restore(text,true)}>Equip in slot 1</button>
          <button className={button} onClick={()=>save(list.filter((_,j)=>i!==j))}>Remove</button>
        </div>
      })}
    </details>}
  </div>
}
