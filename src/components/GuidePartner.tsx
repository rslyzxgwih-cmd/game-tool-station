import Link from "next/link";

export function GuidePartner({placement}:{placement:"skill"|"build"}) {
  const mode=process.env.GUIDE_PARTNER_MODE;
  const id=process.env.GUIDE_PARTNER_ID??"";
  const name=process.env.GUIDE_PARTNER_NAME?.trim();
  const href=process.env.GUIDE_PARTNER_URL?.trim();
  if(!mode || !["cpc","cpm","affiliate"].includes(mode) ||
    !/^[a-z][a-z0-9_-]{1,39}$/.test(id) || !name || name.length>64 || !href)return null;
  let url:URL;
  try { url=new URL(href); } catch { return null; }
  if(url.protocol!=="https:" || url.username || url.password || url.port ||
    !url.hostname.includes(".") || /(^|\.)poe2startertools\.com\.?$/.test(url.hostname))return null;
  return <aside aria-label="Advertisement" className="mx-auto max-w-5xl px-5 py-6 text-sm text-zinc-300">
    <div className="rounded-lg border border-white/15 bg-zinc-950 p-4">
      <p className="mb-2 text-xs text-amber-200">{mode==="affiliate"
        ?"Affiliate link · We may earn a commission on qualifying purchases."
        :"Advertisement · Paid placement"}</p>
      <a href={url.href} target="_blank" rel="sponsored noopener noreferrer"
        data-partner-mode={mode} data-partner-id={id} data-placement={placement}
        className="inline-flex min-h-11 max-w-full items-center break-all font-semibold text-cyan-200 underline">
        Visit {name} ↗
      </a>
      <p className="break-all text-xs">{url.hostname} · <Link href="/privacy" className="underline">Privacy</Link></p>
    </div>
  </aside>;
}
