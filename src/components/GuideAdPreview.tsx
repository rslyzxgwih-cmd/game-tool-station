"use client";

import { useEffect, useState } from "react";

// 只供本机检查正文与广告的间距，不请求广告网络。
export function GuideAdPreview() {
  const [preview,setPreview]=useState(false);
  useEffect(()=>{
    if (!["localhost","127.0.0.1","[::1]"].includes(location.hostname)) return;
    const update=()=>setPreview(location.hash==="#ad-preview");
    update();
    window.addEventListener("hashchange",update);
    return ()=>window.removeEventListener("hashchange",update);
  },[]);
  if (!preview) return null;
  return <aside aria-label="Advertisement layout preview" className="bg-zinc-950 px-4 py-10 text-center">
    <p className="mb-3 text-xs uppercase tracking-widest text-zinc-400">Advertisement</p>
    <div className="mx-auto grid min-h-[100px] max-w-[728px] place-items-center border border-dashed border-zinc-600 bg-zinc-900 px-4 text-sm text-zinc-300 md:min-h-[90px]">
      Local layout preview · No ad request
    </div>
  </aside>;
}
