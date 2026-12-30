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
      try { localStorage.removeItem("poe2-rare-visit-v1"); } catch { /* 本地存储不可用 */ }
      try { localStorage.removeItem("poe2-portfolio-visit-v1"); } catch { /* 本地存储不可用 */ }
      delete window.rareEvent;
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
    {open && <section aria-label="Cookie preferences" className="fixed inset-x-3 bottom-0 sm:bottom-3 z-50 mx-auto max-h-[85dvh] max-w-3xl overflow-auto rounded-lg border border-zinc-600 bg-zinc-950 px-3 py-2 text-left text-xs leading-4 sm:text-sm text-zinc-200 shadow-xl">
      <p>Optional cookies: Google Analytics measures visits. Static offers need no ad cookies. Adsterra and partners may use IP and device data for ads. <Link className="underline" href="/privacy">Details</Link>{" "}<button type="button" className="min-h-6 underline" onClick={()=>setOpen(false)}>Close</button></p>
      {choice && <p className="mt-1">Analytics: {choice==="allow"?"on":"off"} · Third-party ads: {ads==="allow"?"on":"off"}</p>}
      <div className="mt-2 grid grid-cols-2 gap-1 min-[380px]:grid-cols-4">
        <button type="button" className="min-h-11 rounded border" onClick={() => save("deny","deny")}>Reject all</button>
        <button type="button" className="min-h-11 rounded border" onClick={() => save("allow","allow")}>Allow all</button>
        <button type="button" className="min-h-11 rounded border" onClick={() => save("allow","deny")}>Analytics only</button>
        <button type="button" className="min-h-11 rounded border" onClick={() => save("deny","allow")}>Ads only</button>
      </div>
    </section>}
  </>;
}
