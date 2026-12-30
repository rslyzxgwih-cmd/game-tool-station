"use client";

import { useEffect, useRef, useState } from "react";
import { ContextOffer } from "./ContextOffer";
import { adEvent, readAdPreference } from "./adPreference";

// 仅在访客主动允许后创建隔离页面，测试和预览不请求广告网络。
type Units=Partial<Record<"728x90"|"320x50"|"160x600",string>>;
const standard={width:300,height:250,key:"dbbd9b359de6b95a9912d2458a5908d9"};
export function selectBanner(units:Units,viewport:number,width:number,guide:boolean){
  if(viewport<360||width<300)return null;
  const size=guide&&viewport>=1640&&units["160x600"]?"160x600":
    width>=728?"728x90":viewport<768&&width>=320?"320x50":null;
  if(!size)return standard;
  const key=units[size];
  if(!key||!/^[a-f0-9]{32}$/.test(key)||key===standard.key||Object.values(units).filter(k=>k===key).length!==1)return standard;
  const [w,h]=size.split("x").map(Number);
  return {width:w,height:h,key};
}
const adDocument = ({width,height,key}:typeof standard)=>`<!doctype html><html><head><meta name="referrer" content="strict-origin"></head>
<body style="margin:0;overflow:hidden">
<script>
const deadline=setTimeout(()=>parent.postMessage('poe2:timeout','https://poe2startertools.com'),15000);
function checkBannerBox(){
  clearTimeout(deadline);
  const found=Array.from(document.querySelectorAll('iframe,img,video,canvas')).some(el=>{
    const box=el.getBoundingClientRect();
    return box.width>=${width*.8} && box.height>=${height*.8};
  });
  parent.postMessage(found?'poe2:box-found':'poe2:box-missing','https://poe2startertools.com');
}
atOptions = {
  'key' : '${key}',
  'format' : 'iframe', 'height' : ${height}, 'width' : ${width}, 'params' : {}
};
</script>
<script data-cfasync="false" onload="clearTimeout(deadline);setTimeout(checkBannerBox,6000);parent.postMessage('poe2:banner-script-loaded','https://poe2startertools.com')" onerror="parent.postMessage('poe2:banner-script-error','https://poe2startertools.com')" src="https://bauval.org/22/${key}"></script>
</body></html>`;

const empty:Units={};
export function GuideBanner({live,path,affiliate,units=empty}:{live:boolean;path:string;affiliate:boolean;units?:Units}) {
  const [allowed,setAllowed]=useState<typeof standard|null>(null);
  const frame=useRef<HTMLIFrameElement>(null);
  const container=useRef<HTMLDivElement>(null);
  const failed=useRef(false);
  const slot=path==="/"?"home":path.startsWith("/tools/")?"tool_result":path.startsWith("/builds/")?"build_middle":"skill_middle";
  useEffect(()=>{
    const sync=()=>{
      const permitted=readAdPreference()==="allow";
      if(!permitted)failed.current=false;
      const unit=selectBanner(units,window.innerWidth,container.current?.clientWidth??0,/^\/(builds|skills)\//.test(path));
      if(container.current&&!failed.current){
        const data=container.current.dataset;
        const size=unit?unit.width+"x"+unit.height:"";
        if(data.size!==size||!permitted||data.delivery!=="loaded"){
          data.size=size;
          data.delivery=!permitted?"context":unit?"ready":"narrow";
        }
      }
      setAllowed(permitted && !failed.current ? unit:null);
    };
    function fallback(reason:string){
      failed.current=true;
      if(container.current)container.current.dataset.delivery=reason;
      setAllowed(null);
    }
    // 只接收本广告框的固定状态，不读取跨域素材或把脚本成功视为计费。
    function report(event:MessageEvent) {
      if(!frame.current || event.source!==frame.current.contentWindow || event.origin!=="null" ||
        window.location.pathname!==path || readAdPreference()!=="allow")return;
      if(event.data==="poe2:timeout"&&!frame.current.dataset.reported){fallback("timeout");return;}
      if(event.data==="poe2:box-found" || event.data==="poe2:box-missing"){
        const state=frame.current.dataset;
        if(state.reported==="yes" && !state.bannerBox){
          state.bannerBox=event.data==="poe2:box-found"?"found":"missing";
          if(state.bannerBox==="missing")fallback("empty");
        }
        return;
      }
      const error=event.data==="poe2:banner-script-error";
      if(!error && event.data!=="poe2:banner-script-loaded")return;
      if(frame.current.dataset.reported)return;
      frame.current.dataset.reported="yes";
      if(error)fallback("error");
      else if(container.current)container.current.dataset.delivery="loaded";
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
  },[path,slot,units]);

  const production=allowed && live && window.location.origin==="https://poe2startertools.com"
    && window.location.pathname===path;
  const unit=allowed||standard;
  const size=unit.width+"x"+unit.height;
  return <div ref={container} id="advertisement" data-ad-slot={live?"adsterra-"+size:"offline-preview"}
    data-placement={slot} className="relative mx-auto my-8 min-h-px w-full max-w-3xl scroll-mt-48 sm:scroll-mt-24 text-sm text-zinc-300">
    {production || !live ? <aside aria-label="Advertisement" className={unit.width===160?"absolute left-[calc(50%+600px)] top-0 w-[160px] text-center":"text-center"}>
    <p className="mb-2 font-semibold">{live?"Advertisement · Adsterra":"Banner preview · offline"}</p>
    {production ?
      <iframe key={unit.key} ref={frame} data-pilot-frame="banner" data-size={size} data-placement={slot} onLoad={event=>{event.currentTarget.dataset.frameLoaded="yes";}} loading="lazy" title="Adsterra advertisement" className="mx-auto block max-w-full border-0" width={String(unit.width)} height={String(unit.height)}
        sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin" srcDoc={adDocument(unit)} />
      : <div style={{width:unit.width,height:unit.height}} className="mx-auto grid max-w-full place-items-center border border-dashed border-zinc-600">{size} · No ad request</div>}
  </aside> : <ContextOffer path={path} slot={slot} affiliate={affiliate} />}
  </div>;
}
