"use client";

import { useEffect, useRef, useState } from "react";
import { ContextOffer } from "./ContextOffer";
import { adEvent, readAdPreference } from "./adPreference";

// 仅在访客主动允许后创建隔离页面，测试和预览不请求广告网络。
const adDocument = `<!doctype html><html><head><meta name="referrer" content="strict-origin"></head>
<body style="margin:0;overflow:hidden">
<script>
function checkBannerBox(){
  const found=Array.from(document.querySelectorAll('iframe,img,video,canvas')).some(el=>{
    const box=el.getBoundingClientRect();
    return box.width>=250 && box.height>=200;
  });
  parent.postMessage(found?'poe2:box-found':'poe2:box-missing','https://poe2startertools.com');
}
atOptions = {
  'key' : 'dbbd9b359de6b95a9912d2458a5908d9',
  'format' : 'iframe', 'height' : 250, 'width' : 300, 'params' : {}
};
</script>
<script data-cfasync="false" onload="setTimeout(checkBannerBox,6000);parent.postMessage('poe2:banner-script-loaded','https://poe2startertools.com')" onerror="parent.postMessage('poe2:banner-script-error','https://poe2startertools.com')" src="https://bauval.org/22/dbbd9b359de6b95a9912d2458a5908d9"></script>
</body></html>`;

export function GuideBanner({live,path,affiliate}:{live:boolean;path:string;affiliate:boolean}) {
  const [allowed,setAllowed]=useState(false);
  const frame=useRef<HTMLIFrameElement>(null);
  const container=useRef<HTMLDivElement>(null);
  const failed=useRef(false);
  const slot=path==="/"?"home":path.startsWith("/tools/")?"tool_result":path.startsWith("/builds/")?"build_middle":"skill_middle";
  useEffect(()=>{
    const sync=()=>{
      const permitted=readAdPreference()==="allow";
      if(!permitted)failed.current=false;
      setAllowed(permitted && !failed.current && window.innerWidth>=360 && (container.current?.clientWidth??0)>=300);
    };
    // 只接收本广告框的固定状态，不读取跨域素材或把脚本成功视为计费。
    function report(event:MessageEvent) {
      if(!frame.current || event.source!==frame.current.contentWindow || event.origin!=="null" ||
        window.location.pathname!==path || readAdPreference()!=="allow")return;
      // 仅传递容器尺寸检查结果，不能推断填充、可见性或结算。
      if(event.data==="poe2:box-found" || event.data==="poe2:box-missing"){
        const state=frame.current.dataset;
        if(state.reported==="yes" && !state.bannerBox)
          state.bannerBox=event.data==="poe2:box-found"?"found":"missing";
        return;
      }
      const error=event.data==="poe2:banner-script-error";
      if(!error && event.data!=="poe2:banner-script-loaded")return;
      if(frame.current.dataset.reported)return;
      frame.current.dataset.reported="yes";
      if(error){failed.current=true;setAllowed(false);}
      if(!document.hidden)window.gtag?.("event",error?"guide_script_error":"guide_script_loaded",{source_path:path,placement:slot});
    }
    window.addEventListener("message",report);
    const observer=typeof ResizeObserver==="undefined"?null:new ResizeObserver(sync);
    if(container.current)observer?.observe(container.current);
    sync();
    window.addEventListener("resize",sync);
    window.addEventListener(adEvent,sync);
    window.addEventListener("storage",sync);
    return ()=>{
      observer?.disconnect();
      window.removeEventListener("message",report);
      window.removeEventListener("resize",sync);
      window.removeEventListener(adEvent,sync);
      window.removeEventListener("storage",sync);
    };
  },[path,slot]);

  const production=allowed && live && window.location.origin==="https://poe2startertools.com"
    && window.location.pathname===path;
  return <div ref={container} id="advertisement" data-ad-slot={live?"adsterra-300x250":"offline-preview"}
    data-placement={slot} className="mx-auto my-8 w-full max-w-3xl scroll-mt-48 sm:scroll-mt-24 text-sm text-zinc-300">
    {production || !live ? <aside aria-label="Advertisement" className="text-center">
    <p className="mb-2 font-semibold">{live?"Advertisement · Adsterra":"Banner preview · offline"}</p>
    {production ?
      <iframe ref={frame} data-pilot-frame="banner" data-placement={slot} onLoad={event=>{event.currentTarget.dataset.frameLoaded="yes";}} loading="lazy" title="Adsterra advertisement" className="mx-auto block max-w-full border-0" width="300" height="250"
        sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin" srcDoc={adDocument} />
      : <div className="mx-auto grid h-[250px] w-[300px] place-items-center border border-dashed border-zinc-600">300 × 250 · No ad request</div>}
  </aside> : <ContextOffer path={path} slot={slot} affiliate={affiliate} />}
  </div>;
}
