"use client";

import { useEffect, useState } from "react";

// 只供本机检查正文与广告的间距，不请求广告网络。
export function GuideAdPreview() {
  const [preview,setPreview]=useState(false);
  const [rectangle,setRectangle]=useState(false);
  useEffect(()=>{
    if (!["localhost","127.0.0.1","[::1]"].includes(location.hostname)) return;
    const update=()=>setPreview(location.hash==="#ad-preview");
    update();
    window.addEventListener("hashchange",update);
    return ()=>window.removeEventListener("hashchange",update);
  },[]);
  if (!preview) return null;
  return <aside aria-label="Advertisement layout preview" className="bg-zinc-950 px-4 py-10 text-center">
    <div role="group" aria-label="Local preview size" className="mb-5 flex flex-wrap justify-center gap-2">
      {["Responsive banner","300 × 250"].map((label,index)=>
        <button key={label} type="button" aria-pressed={rectangle===(index===1)}
          className="min-h-11 rounded border border-zinc-600 px-3 text-sm text-zinc-200 aria-pressed:border-cyan-300 aria-pressed:text-cyan-200"
          onClick={()=>setRectangle(index===1)}>{label}</button>)}
    </div>
    <p className="mb-3 text-xs uppercase tracking-widest text-zinc-400">Advertisement</p>
    <div className={"mx-auto grid w-full place-items-center border border-dashed border-zinc-600 bg-zinc-900 px-4 text-sm text-zinc-300 "+
      (rectangle?"min-h-[250px] max-w-[300px]":"min-h-[100px] max-w-[728px] md:min-h-[90px]")}>
      Local layout preview · No ad request
    </div>
  </aside>;
}
