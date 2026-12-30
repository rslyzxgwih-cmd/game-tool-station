"use client";

import { useEffect, useState, type ReactNode } from "react";

// 仅在本机会员沙盒挂载。请求不返回装备、身份或订单数据。
export function AdFreeGate({children}:{children:ReactNode}){
  const [show,setShow]=useState(false);
  useEffect(()=>{
    let timer:number|undefined;
    let generation=0;
    async function refresh(){
      const current=++generation;
      clearTimeout(timer);
      try{
        const res=await fetch("/api/account",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({action:"adFree"}),cache:"no-store",signal:AbortSignal.timeout(5000)});
        const until=res.ok?(await res.json()).until:0;
        if(generation!==current)return;
        const remaining=Number.isSafeInteger(until)?until-Date.now():0;
        setShow(remaining<=0);
        if(remaining>0)timer=window.setTimeout(refresh,Math.min(remaining,2147483647));
      }catch{if(generation===current)setShow(true)}
    }
    void refresh();
    window.addEventListener("gear-membership",refresh);
    window.addEventListener("focus",refresh);
    return ()=>{
      generation++;
      clearTimeout(timer);
      window.removeEventListener("gear-membership",refresh);
      window.removeEventListener("focus",refresh);
    };
  },[]);
  return show?children:null;
}
