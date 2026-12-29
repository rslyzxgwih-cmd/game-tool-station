"use client";

import { useState } from "react";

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
  const [choice,setChoice]=useState<"ask"|"allow"|"hide">("ask");
  if(choice==="hide") return null;
  const allowed=choice==="allow";
  const production=allowed && live && window.location.origin==="https://poe2startertools.com"
    && window.location.pathname==="/builds/poe2-mercenary-rapid-shot-build";
  return <aside aria-label="Optional advertisement" className="mx-auto my-8 hidden max-w-lg text-center text-sm text-zinc-300 min-[300px]:block">
    <p className="mb-2 font-semibold">{live?"Advertisement · Adsterra":"Banner preview · offline"}</p>
    {allowed ? production ?
      <iframe title="Adsterra advertisement" className="mx-auto block border-0" width="300" height="250"
        sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin" srcDoc={adDocument} />
      : <div className="mx-auto grid h-[250px] w-[300px] place-items-center border border-dashed border-zinc-600">300 × 250 · No ad request</div>
      : <p className="px-4">Allow one optional ad on this page? Adsterra and its partners may receive your IP address and browser details and use cookies for advertising and measurement. <a href="/privacy#advertising" className="underline">Privacy details</a></p>}
    <div className="mt-3 flex flex-wrap justify-center gap-3">
      <button type="button" className="min-h-11 rounded border border-zinc-500 px-4" onClick={()=>setChoice("hide")}>{allowed?"Remove ad":"No thanks"}</button>
      {!allowed && <button type="button" className="min-h-11 rounded border border-zinc-500 px-4" onClick={()=>setChoice("allow")}>Allow this ad</button>}
    </div>
  </aside>;
}
