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

    function track(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link) return;
      const internal = link.origin === location.origin && link.pathname === "/tools/exitlag";
      const external = link.origin === "https://www.exitlag.com" && link.pathname.startsWith("/refer/");
      if (!internal && !external) return;
      window.gtag?.("event", internal ? "lag_guide_open" : "affiliate_click", {
        send_to: measurementId,
        partner: "exitlag",
        source_path: location.pathname,
        placement: link.dataset.placement ?? (internal ? "recommendation" : "guide"),
      });
    }
    document.addEventListener("click", track, true);
    return () => document.removeEventListener("click", track, true);
  }, [measurementId]);

  if (!measurementId) return null;
  return (
    <Script
      src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
      strategy="afterInteractive"
    />
  );
}
