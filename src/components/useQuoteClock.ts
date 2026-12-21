import { useEffect, useState } from "react";

// 回到标签页或跨过七天边界时重新计算；重新渲染时立即计入刚保存的报价。
export function useQuoteClock(){
  const [,setNow]=useState(0);
  useEffect(()=>{
    const refresh=()=>setNow(Date.now());
    document.addEventListener("visibilitychange",refresh);
    const timer=setInterval(refresh,60000);
    return ()=>{document.removeEventListener("visibilitychange",refresh);clearInterval(timer);};
  },[]);
  return Date.now();
}
