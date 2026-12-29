"use client";

import { useEffect, useState } from "react";
import { adEvent, readAdPreference } from "./adPreference";

// 仅在访客主动允许后创建隔离页面，测试和预览不请求广告网络。
const adDocument = `<!doctype html><html><head><meta name="referrer" content="strict-origin"></head>
<body style="margin:0;overflow:hidden">
<script>
atOptions = {
  'key' : 'dbbd9b359de6b95a9912d2458a5908d9',
  'format' : 'iframe', 'height' : 250, 'width' : 300, 'params' : {}
};
</script>
<script data-cfasync="false" src="https://bauval.org/22/dbbd9b359de6b95a9912d2458a5908d9"></script>
</body></html>`;

export function GuideBanner({live,path,affiliate}:{live:boolean;path:string;affiliate:boolean}) {
  const [allowed,setAllowed]=useState(false);
  useEffect(()=>{
    const sync=()=>setAllowed(readAdPreference()==="allow" && window.innerWidth>=360);
    sync();
    window.addEventListener("resize",sync);
    window.addEventListener(adEvent,sync);
    window.addEventListener("storage",sync);
    return ()=>{
      window.removeEventListener("resize",sync);
      window.removeEventListener(adEvent,sync);
      window.removeEventListener("storage",sync);
    };
  },[]);

  const production=allowed && live && window.location.origin==="https://poe2startertools.com"
    && window.location.pathname===path;
  const slot=path==="/"?"home":path.startsWith("/tools/")?"tool_result":path.startsWith("/builds/")?"build_middle":"skill_middle";
  return <div id="advertisement" data-ad-slot={live?"adsterra-300x250":"offline-preview"}
    data-placement={slot} className="mx-auto my-8 w-full max-w-3xl scroll-mt-32 text-sm text-zinc-300">
    {production || !live ? <aside aria-label="Advertisement" className="text-center">
    <p className="mb-2 font-semibold">{live?"Advertisement · Adsterra":"Banner preview · offline"}</p>
    {production ?
      <iframe data-pilot-frame="banner" data-placement={slot} onLoad={event=>{event.currentTarget.dataset.frameLoaded="yes";}} loading="lazy" title="Adsterra advertisement" className="mx-auto block max-w-full border-0" width="300" height="250"
        sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin" srcDoc={adDocument} />
      : <div className="mx-auto grid h-[250px] w-[300px] place-items-center border border-dashed border-zinc-600">300 × 250 · No ad request</div>}
  </aside> : <aside aria-label="Advertisement" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-cyan-300/25 bg-gradient-to-br from-slate-900 to-cyan-950 p-5">
    <div className="min-w-0 flex-1 basis-64">
      <p className="text-xs font-semibold uppercase tracking-widest text-cyan-200">Advertisement · {affiliate ? "ExitLag" : "POE2 Starter Tools"}</p>
      <p className="mt-2 text-lg font-bold text-white">{affiliate ? "Ping spikes during boss fights?" : "Reach players planning a build"}</p>
      <p className="mt-1 leading-5">{affiliate ? "Compare your usual route with ExitLag. Results vary by connection." : "Ask about sponsorships on our guides and tools."}</p>
      {affiliate && <p className="mt-2 text-xs">Affiliate link · We may earn a commission on eligible subscriptions.</p>}
    </div>
    {affiliate ? <a href="https://www.exitlag.com/refer/10318560" rel="noopener noreferrer sponsored" target="_blank" data-placement={slot}
      className="inline-flex min-h-11 items-center rounded-md bg-cyan-200 px-4 font-bold text-zinc-950 hover:bg-cyan-100">View ExitLag plans ↗</a>
      : <a href="/contact#partnerships" className="font-bold text-cyan-200 underline">Advertise here →</a>}
  </aside>}
  </div>;
}
