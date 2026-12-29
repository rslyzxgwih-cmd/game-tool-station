"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GoogleAnalytics } from "./GoogleAnalytics";
import { adKey, readAdPreference, saveAdPreference } from "./adPreference";

const key = "poe2-analytics-v1";

export function StatisticsChoice({ measurementId }: { measurementId?: string }) {
  const [choice, setChoice] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [ads, setAds] = useState<string | null>(null);
  useEffect(() => {
    function sync() {
      let saved = null;
      try { saved = localStorage.getItem(key); } catch { /* 存储被禁用时只在本页记住选择。 */ }
      setChoice(saved);
      const preference = readAdPreference();
      setAds(preference);
      setOpen((saved !== "allow" && saved !== "deny") || (preference !== "allow" && preference !== "deny"));
    }
    function changed(event: StorageEvent) {
      if (event.key === key || event.key === adKey || event.key === null) location.reload();
    }
    sync();
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);

  function save(value: "allow" | "deny", advertising: "allow" | "deny") {
    saveAdPreference(advertising);
    setAds(advertising);
    try { localStorage.setItem(key, value); } catch { /* 仅在本页生效。 */ }
    if (value === "deny") {
      const host = location.hostname;
      for (const item of document.cookie.split(";")) {
        const name = item.trim().split("=")[0];
        if (!/^_ga(?:_|$)/.test(name)) continue;
        for (const domain of ["", "; Domain=" + host, "; Domain=" + host.replace(/^www\./, "")]) {
          document.cookie = name + "=; Max-Age=0; Path=/" + domain;
        }
      }
      if (choice === "allow") {
        location.reload();
        return;
      }
    }
    setChoice(value);
    setOpen(false);
  }

  return <>
    {choice === "allow" && <GoogleAnalytics measurementId={measurementId} />}
    <button type="button" className="underline" onClick={() => setOpen(true)}>Cookie settings</button>
    {open && <section aria-label="Cookie preferences" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-h-[85dvh] max-w-3xl overflow-auto rounded-lg border border-zinc-600 bg-zinc-950 p-4 text-left text-sm text-zinc-200 shadow-xl">
      <p>Google Analytics measures visits and link interactions. Adsterra and its partners may receive your IP address and browser details and use cookies to deliver and measure ads. Both are optional. Change your choices in Cookie settings. <Link className="underline" href="/privacy">Privacy details</Link></p>
      <p className="mt-2">Analytics: {choice==="allow"?"on":"off"} · Ads: {ads==="allow"?"on":"off"}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <button type="button" className="min-h-11 rounded border" onClick={() => save("deny","deny")}>Reject all</button>
        <button type="button" className="min-h-11 rounded border" onClick={() => save("allow","allow")}>Allow all</button>
        <button type="button" className="min-h-11 rounded border" onClick={() => save("allow","deny")}>Analytics only</button>
        <button type="button" className="min-h-11 rounded border" onClick={() => save("deny","allow")}>Ads only</button>
      </div>
    </section>}
  </>;
}
