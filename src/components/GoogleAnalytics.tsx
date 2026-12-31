"use client";

import { useEffect } from "react";
import Script from "next/script";


type GoogleAnalyticsProps = {
  measurementId?: string;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    claimSkillGuide?:(slug:string)=>undefined|(()=>void);
    claimWeaponGuide?:()=>undefined|(()=>void);
    claimMarketGuide?:()=>undefined|((action:"search"|"target")=>void);
    rareEvent?:(event:typeof rareEvents[number])=>void;
    lagEntry?: { placement:string; until:number; guide?:string };
    lagGuide?:string;
    lagPlacement?:string;
    gtag?: (...args: unknown[]) => void;
  }
}

let configured: string | undefined;
const rareEvents=["brief_reminder_enabled","brief_reviewed","brief_listing_checked","portfolio_open","portfolio_return","portfolio_refresh","rare_tool_open","rare_return_visit","rare_item_analyzed","rare_upgrade_compared",
  "rare_trade_open","rare_ocr_success","rare_ocr_failed","rare_sales_import","rare_sale_saved",
  "rare_sale_shared","rare_lookup_match","rare_lookup_empty","rare_gear_saved","rare_gear_resumed","rare_gear_listed"] as const;

export function GoogleAnalytics({ measurementId }: GoogleAnalyticsProps) {
  useEffect(() => {
    if (!measurementId) return;

    // 先建立队列，首屏由 config 统计，后续导航使用 GA4 的历史记录增强型衡量。
    window.dataLayer ??= [];
    window.gtag ??= function () { window.dataLayer!.push(arguments); };
    if (configured !== measurementId) {
      window.gtag("js", new Date());
      window.gtag("config", measurementId);
      configured = measurementId;
    }

    const selector = 'a[href="/tools/exitlag"],a[href^="https://www.exitlag.com/refer/"],a[data-guide-tool],a[data-feature-slot],a[data-partner-mode]';
    function track(link: HTMLAnchorElement, view: boolean, sameTab = false) {
      const feature=link.dataset.featureSlot;
      if(feature && ["tool_result","build_middle","skill_middle"].includes(feature) && link.origin===location.origin &&
         ["/tools/support-gems","/tools/weapon-dps","/tools/market"].includes(link.pathname)){
        window.gtag?.("event",view?"guide_feature_view":"guide_feature_click",{send_to:measurementId,source_path:location.pathname,placement:feature,tool:link.pathname.split("/").pop()});
        return;
      }
      const mode=link.dataset.partnerMode;
      if(mode!==undefined){
        const {partnerId,placement}=link.dataset;
        if(!["cpc","cpm","affiliate"].includes(mode) || !partnerId ||
          !/^[a-z][a-z0-9_-]{1,39}$/.test(partnerId) || !["skill","build"].includes(placement??"") ||
          link.protocol!=="https:" || link.origin===location.origin)return;
        const name=mode==="affiliate" ? (view?"partner_view":"partner_click") : (view?"sponsor_view":"sponsor_click");
        window.gtag?.("event",name,{send_to:measurementId,partner:partnerId,placement,
          pricing_model:mode,source_path:location.pathname});
        return;
      }
      const tool = link.dataset.guideTool;
      if(tool==="rare" && link.origin===location.origin && link.pathname==="/tools/rare-gear"){
        const path=location.pathname;
        if(!/^\/(builds|skills)\/[a-z0-9-]+$/.test(path))return;
        window.gtag?.("event",view?"guide_tool_view":"guide_tool_click",{send_to:measurementId,tool:"rare",source_path:path});
        if(!view&&sameTab)rareEntry={path,until:Date.now()+15000};
        return;
      }
      if (link.origin === location.origin && (
        (tool === "planner" && link.pathname === "/tools/support-gems") ||
        (tool === "weapon" && link.pathname === "/tools/weapon-dps")
      )) {
        window.gtag?.("event", view ? "guide_tool_view" : "guide_tool_click", {
          send_to: measurementId, tool, source_path: location.pathname,
        });
        return;
      }
      const internal = link.origin === location.origin && link.pathname === "/tools/exitlag";
      const external = link.origin === "https://www.exitlag.com" && link.pathname.startsWith("/refer/");
      if (!internal && !external) return;
      const placement=link.dataset.placement ?? (internal ? "recommendation" : "guide");
      // 只传递固定来源类型和白名单攻略路径，不传查询或锚点。
      if (internal && sameTab) {
        const guide=/^\/(?:skills\/(?:spark|ice-strike|lightning-arrow|ice-nova|perfect-strike|toxic-growth|stormcaller-arrow|bonestorm|rapid-shot|rain-of-arrows)|builds\/poe2-(?:sorceress-spark-starter|monk-ice-strike|ranger-lightning-arrow-starter|sorceress-ice-nova|warrior-perfect-strike|ranger-toxic-growth|ranger-stormcaller-arrow|witch-bonestorm|mercenary-rapid-shot|ranger-rain-of-arrows)-build)$/.test(location.pathname)?location.pathname:undefined;
        window.lagEntry={guide,placement:["skills","builds","planner","class_picker"].includes(placement)?placement:"recommendation",until:Date.now()+15000};
      }
      const name = internal
        ? (view ? "lag_cta_view" : "lag_guide_open")
        : (view ? "affiliate_cta_view" : "affiliate_click");
      window.gtag?.("event", name, {
        send_to: measurementId,
        partner: "exitlag",
        source_path: location.pathname,
        placement,
        ...(!internal && placement==="lag_result" && window.lagGuide && {entry_guide:window.lagGuide}),
        ...(!internal && {entry_placement:placement==="lag_result" ? (window.lagPlacement ?? "unattributed") : placement}),
      });
    }
    // 同标签页内短暂衔接攻略和计算器，仅保留固定攻略路径。
    let pending:{path:string;until:number;skill?:string}|undefined;
    let active=true;
    let rareEntry:{path:string;until:number}|undefined,rareSource:string|undefined;
    window.rareEvent=event=>{
      if(!active||!["/tools/rare-gear","/tools/my-gear"].includes(location.pathname)||!rareEvents.includes(event))return;
      if(location.pathname==="/tools/my-gear")rareSource=undefined;
      if(event==="rare_tool_open"){
        rareSource=rareEntry&&rareEntry.until>=Date.now()?rareEntry.path:undefined;
        rareEntry=undefined;
      }
      window.gtag?.("event",event,{send_to:measurementId,tool:"rare",...(rareSource?{source_path:rareSource}:{})});
    };
    window.dispatchEvent?.(new Event("rare-analytics-ready"));
    function claim(skill?:string){
      const entry=pending;
      pending=undefined;
      const destination=skill?"/tools/support-gems":"/tools/weapon-dps";
      if(!entry || entry.skill!==skill || entry.until<Date.now() || location.pathname!==destination)return;
      const context={send_to:measurementId,tool:skill?"planner":"weapon",source_path:entry.path};
      window.gtag?.("event",skill?"guide_skill_arrive":"guide_weapon_arrive",context);
      const until=Date.now()+30*60000;
      let sent=false;
      return ()=>{
        if(sent || !active || Date.now()>until || location.pathname!==destination)return;
        sent=true;
        window.gtag?.("event",skill?"guide_skill_use":"guide_weapon_compare",context);
      };
    }
    let marketEntry:{path:string;until:number}|undefined;
    window.claimMarketGuide=()=>{
      const entry=marketEntry;
      marketEntry=undefined;
      if(!entry||entry.until<Date.now()||location.pathname!=="/tools/market")return;
      const context={send_to:measurementId,source_path:entry.path,tool:"market",placement:"build_middle"};
      window.gtag?.("event","guide_market_arrive",context);
      const until=Date.now()+1800000;
      const actions=new Set(["search","target"]);
      return action=>{
        if(active&&location.pathname==="/tools/market"&&Date.now()<=until&&actions.delete(action))
          window.gtag?.("event","guide_market_"+action,context);
      };
    };
    window.claimWeaponGuide=()=>claim();
    window.claimSkillGuide=slug=>claim(slug);
    function click(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>(selector);
      // 中键只记打开意图，保留当前标签页尚未完成的跳转来源。
      if (event.type === "auxclick") {
        if (event.button === 1 && !event.defaultPrevented && link) track(link, false);
        return;
      }
      if (event.button) return;
      marketEntry=undefined;
      rareEntry=undefined;
      pending=undefined;
      delete window.lagEntry;
      if (!link) return;
      const sameTab = !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey &&
        (!link.target || link.target==="_self");
      if(link.origin===location.origin && sameTab){
        const path=location.pathname,until=Date.now()+15000;
        if(link.dataset.featureSlot==="build_middle"&&link.pathname==="/tools/market"&&
          /^\/builds\/poe2-(warrior-shield-wall|monk-flicker-strike|mercenary-rapid-shot|monk-lightning-staff)-build$/.test(path))
          marketEntry={path,until};
        if(link.dataset.guideTool==="weapon" && link.pathname==="/tools/weapon-dps" &&
          ["/skills/rapid-shot","/skills/rain-of-arrows","/builds/poe2-mercenary-rapid-shot-build","/builds/poe2-ranger-rain-of-arrows-build"].includes(path)){
          pending={path,until};
        }
        const skill=link.hash.slice(1);
        if(link.dataset.guideTool==="planner" && link.pathname==="/tools/support-gems" &&
          ["bonestorm","ice-nova","perfect-strike","rain-of-arrows","rapid-shot","skeletal-warrior","rolling-magma"].includes(skill) && path==="/skills/"+skill){
          pending={path,until,skill};
        }
      }
      track(link, false, sameTab);
    }
    document.addEventListener("click", click, true);
    document.addEventListener("auxclick", click, true);

    // 仅在前台统计至少一半进入视口的链接，同一元素滚动进出只记一次。
    const seen = new WeakSet<Element>();
    const checkedBoxes=new WeakSet<Element>();
    const frames = new WeakSet<Element>();
    const pages = new WeakSet<Element>();
    const stages=new WeakMap<Element,Set<string>>();
    const events=new Map([["ready","guide_slot_ready"],["narrow","guide_slot_narrow"],["loaded","guide_script_loaded"],
      ["error","guide_script_error"],["empty","guide_slot_empty"],["timeout","guide_script_timeout"]]);
    function bannerEvent(name:string, element:Element){
      const placement=(element as HTMLElement).dataset.placement;
      if(!active || location.origin!=="https://poe2startertools.com" || document.hidden ||
        !["home","skill_middle","build_middle","tool_result"].includes(placement??""))return;
      const size=(element as HTMLElement).dataset.size;
      const banner_size=["300x250","728x90","160x600","320x50"].includes(size??"")?size:"default";
      window.gtag?.("event",name,{send_to:measurementId,source_path:location.pathname,placement,banner_size});
    }
    const observer = typeof IntersectionObserver === "undefined" ? null :
      new IntersectionObserver(entries => {
        for (const entry of entries) {
          const link = entry.target as HTMLAnchorElement;
          if (document.hidden || !link.isConnected || seen.has(link) ||
              !entry.isIntersecting || entry.intersectionRatio < 0.5 ||
              !entry.boundingClientRect.width || !entry.boundingClientRect.height) continue;
          seen.add(link);
          observer?.unobserve(link);
          if(link.dataset.adSlot?.startsWith("adsterra-"))bannerEvent("guide_slot_reached",link);
          else if(link.dataset.pilotFrame==="banner")bannerEvent("guide_banner_visible",link);
          else track(link, true);
        }
      }, { threshold: 0.5 });

    function scan() {
      observer?.disconnect();
      if (!observer || document.hidden) return;
      document.querySelectorAll(selector+', [data-ad-slot^="adsterra-"], iframe[data-pilot-frame="banner"]').forEach(link => {
        if(link.getAttribute?.("data-ad-slot")?.startsWith("adsterra-")){
          if(!pages.has(link)){pages.add(link);bannerEvent("guide_banner_page",link);}
          const stage=events.get((link as HTMLElement).dataset.delivery??"");
          if(stage){
            const recorded=stages.get(link)??new Set<string>();
            if(!recorded.has(stage)){recorded.add(stage);bannerEvent(stage,link);}
            stages.set(link,recorded);
          }
          if(!seen.has(link))observer.observe(link);
          return;
        }
        const box=(link as HTMLElement).dataset.bannerBox;
        if((link as HTMLElement).dataset.pilotFrame==="banner" && !checkedBoxes.has(link) &&
          (box==="found" || box==="missing")){
          checkedBoxes.add(link);
          bannerEvent(box==="found"?"guide_box_found":"guide_box_missing",link);
        }
        // iframe 的 load 仅反映外框状态，不代表广告素材填充或平台计费。
        if((link as HTMLElement).dataset.pilotFrame==="banner" &&
           (link as HTMLElement).dataset.frameLoaded==="yes" && !frames.has(link)){
          frames.add(link);
          bannerEvent("guide_frame_loaded",link);
        }
        if (!seen.has(link)) observer.observe(link);
      });
    }
    // Next.js 导航和首页选项会动态插入或替换链接。
    const changes = observer && new MutationObserver(scan);
    changes?.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href","data-frame-loaded","data-banner-box","data-delivery"] });
    if (observer) document.addEventListener("visibilitychange", scan);
    scan();
    return () => {
      delete window.lagEntry;
      active=false;
      delete window.rareEvent;
      delete window.claimSkillGuide;
      delete window.claimWeaponGuide;
      delete window.claimMarketGuide;
      delete window.lagGuide;
      delete window.lagPlacement;
      document.removeEventListener("click", click, true);
      document.removeEventListener("auxclick", click, true);
      document.removeEventListener("visibilitychange", scan);
      observer?.disconnect();
      changes?.disconnect();
    };
  }, [measurementId]);

  if (!measurementId) return null;
  return (
    <Script
      src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
      strategy="afterInteractive"
    />
  );
}
