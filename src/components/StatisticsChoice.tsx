"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GoogleAnalytics } from "./GoogleAnalytics";

const key = "poe2-analytics-v1";

export function StatisticsChoice({ measurementId }: { measurementId?: string }) {
  const [choice, setChoice] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function sync() {
      let saved = null;
      try { saved = localStorage.getItem(key); } catch { /* 存储被禁用时只在本页记住选择。 */ }
      setChoice(saved);
      setOpen(saved !== "allow" && saved !== "deny");
    }
    function changed(event: StorageEvent) {
      if (event.key === key || event.key === null) location.reload();
    }
    sync();
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);

  function save(value: "allow" | "deny") {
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
    {open && <section aria-label="Analytics preferences" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-3xl rounded-lg border border-zinc-600 bg-zinc-950 p-4 text-left text-sm text-zinc-200 shadow-xl">
      <p>Allow Google Analytics to measure page views, referral link visibility and clicks? You can use every guide without it. Change your choice in Cookie settings. <Link className="underline" href="/privacy">Privacy details</Link></p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" className="rounded border px-4 py-2" onClick={() => save("deny")}>No analytics</button>
        <button type="button" className="rounded border px-4 py-2" onClick={() => save("allow")}>Allow analytics</button>
      </div>
    </section>}
  </>;
}
