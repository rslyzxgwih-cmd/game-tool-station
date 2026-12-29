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

  const production=allowed && live && window.location.origin==="https://poe2startertools.com"
    && window.location.pathname==="/builds/poe2-mercenary-rapid-shot-build";
  return <div hidden={!allowed} data-ad-slot={live?"adsterra-300x250":"offline-preview"}>
    {allowed && <aside aria-label="Optional advertisement" className="mx-auto my-8 hidden max-w-lg text-center text-sm text-zinc-300 min-[300px]:block">
    <p className="mb-2 font-semibold">{live?"Advertisement · Adsterra":"Banner preview · offline"}</p>
    {production ?
      <iframe data-pilot-frame="rapid-shot" onLoad={event=>{event.currentTarget.dataset.frameLoaded="yes";}} loading="lazy" title="Adsterra advertisement" className="mx-auto block border-0" width="300" height="250"
        sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin" srcDoc={adDocument} />
      : <div className="mx-auto grid h-[250px] w-[300px] place-items-center border border-dashed border-zinc-600">300 × 250 · No ad request</div>}
  </aside>}
  </div>;
}
