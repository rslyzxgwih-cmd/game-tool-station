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

export function GuideBanner({live}:{live:boolean}) {
  const [allowed,setAllowed]=useState(false);
  useEffect(()=>{
    const sync=()=>setAllowed(readAdPreference()==="allow");
    sync();
    window.addEventListener(adEvent,sync);
    window.addEventListener("storage",sync);
    return ()=>{
      window.removeEventListener(adEvent,sync);
      window.removeEventListener("storage",sync);
    };
  },[]);
  if(!allowed) return <span hidden data-ad-slot={live?"adsterra-300x250":"offline-preview"} />;
  const production=live && window.location.origin==="https://poe2startertools.com"
    && window.location.pathname==="/builds/poe2-mercenary-rapid-shot-build";
  return <aside aria-label="Optional advertisement" className="mx-auto my-8 hidden max-w-lg text-center text-sm text-zinc-300 min-[300px]:block">
    <p className="mb-2 font-semibold">{live?"Advertisement · Adsterra":"Banner preview · offline"}</p>
    {production ?
      <iframe loading="lazy" title="Adsterra advertisement" className="mx-auto block border-0" width="300" height="250"
        sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin" srcDoc={adDocument} />
      : <div className="mx-auto grid h-[250px] w-[300px] place-items-center border border-dashed border-zinc-600">300 × 250 · No ad request</div>}
  </aside>;
}
