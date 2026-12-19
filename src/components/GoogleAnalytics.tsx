"use client";

import { useEffect } from "react";
import Script from "next/script";


type GoogleAnalyticsProps = {
  measurementId?: string;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let configured: string | undefined;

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

    const selector = 'a[href="/tools/exitlag"],a[href^="https://www.exitlag.com/refer/"]';
    function track(link: HTMLAnchorElement, view: boolean) {
      const internal = link.origin === location.origin && link.pathname === "/tools/exitlag";
      const external = link.origin === "https://www.exitlag.com" && link.pathname.startsWith("/refer/");
      if (!internal && !external) return;
      const name = internal
        ? (view ? "lag_cta_view" : "lag_guide_open")
        : (view ? "affiliate_cta_view" : "affiliate_click");
      window.gtag?.("event", name, {
        send_to: measurementId,
        partner: "exitlag",
        source_path: location.pathname,
        placement: link.dataset.placement ?? (internal ? "recommendation" : "guide"),
      });
    }
    function click(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>(selector);
      if (link) track(link, false);
    }
    document.addEventListener("click", click, true);

    // 仅在前台统计至少一半进入视口的链接，同一元素滚动进出只记一次。
    const seen = new WeakSet<Element>();
    const observer = typeof IntersectionObserver === "undefined" ? null :
      new IntersectionObserver(entries => {
        for (const entry of entries) {
          const link = entry.target as HTMLAnchorElement;
          if (document.hidden || !link.isConnected || seen.has(link) ||
              !entry.isIntersecting || entry.intersectionRatio < 0.5 ||
              !entry.boundingClientRect.width || !entry.boundingClientRect.height) continue;
          seen.add(link);
          observer?.unobserve(link);
          track(link, true);
        }
      }, { threshold: 0.5 });

    function scan() {
      observer?.disconnect();
      if (!observer || document.hidden) return;
      document.querySelectorAll(selector).forEach(link => {
        if (!seen.has(link)) observer.observe(link);
      });
    }
    // Next.js 导航和首页选项会动态插入或替换链接。
    const changes = observer && new MutationObserver(scan);
    changes?.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });
    if (observer) document.addEventListener("visibilitychange", scan);
    scan();
    return () => {
      document.removeEventListener("click", click, true);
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
