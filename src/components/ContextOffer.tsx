const affiliateUrl="https://www.exitlag.com/refer/10318560";

function offerFor(path:string) {
  if(path==="/tools/weapon-dps") return {
    title:"Will the upgrade fit your character?", description:"Compare attributes and resistances before swapping gear.",
    href:"/tools/support-gems#resume-gear", action:"Check a gear swap", art:"monk"};
  if(path==="/tools/support-gems") return {
    title:"Compare weapons by damage type", description:"See when physical, elemental or chaos DPS changes the winner.",
    href:"/tools/weapon-dps#damage-focus", action:"Compare weapons", art:"mercenary"};
  if(path.startsWith("/builds/")) return {
    title:"Take this build into the campaign", description:"Track leveling goals and keep your skill checklist on this device.",
    href:path==="/builds/monk-crossbow-build"?"/tools/support-gems":"/tools/support-gems#build="+path.slice(8),
    action:"Open build planner", art:path.includes("monk")?"monk":"mercenary"};
  if(path==="/skills") return {
    title:"Already have a support gem?", description:"Search by support to find compatible skills and save a shortlist.",
    href:"/tools/support-gems", action:"Find skills", art:"invoker"};
  if(path.startsWith("/skills/")) {
    const slug=path.slice(8);
    const name=slug.split("-").map(w=>w==="of"?w:w[0].toUpperCase()+w.slice(1)).join(" ");
    return {title:"Plan your "+name+" supports",description:"Check off the gems you own and see what’s missing next time.",
      href:"/tools/support-gems#"+slug,action:"Open gem checklist",art:/arrow|shot|rounds|growth/.test(slug)?"lightning-arrow":"invoker"};
  }
  return null;
}

export function ContextOffer({path,slot,affiliate}:{path:string;slot:string;affiliate:boolean}) {
  const tool=offerFor(path);
  const showPartner=affiliate&&!tool;
  const mainHref=tool?.href??(showPartner?affiliateUrl:"/contact#partnerships");
  return <aside aria-label="Advertisement" className="overflow-hidden rounded-xl border border-amber-300/30 bg-zinc-950">
    <div className="bg-cover bg-right px-5 py-6 sm:px-7" style={{backgroundImage:
      "linear-gradient(100deg, #090b11 8%, rgba(9,11,17,.92) 44%, rgba(9,11,17,.36)), url(/images/builds/"+(tool?.art??"lightning-arrow")+".webp)"}}>
      <p className="text-xs font-bold uppercase tracking-widest text-amber-200">{tool?"Free tool · POE2 Starter Tools":showPartner?"Advertisement · ExitLag":"Advertising space"}</p>
      <p className="mt-2 max-w-md text-xl font-bold leading-tight text-white sm:text-2xl">{tool?.title??(showPartner?"Ping spikes during boss fights?":"Reach players planning a build")}</p>
      <p className="mt-2 max-w-sm leading-5 text-zinc-100">{tool?.description??(showPartner?"Compare your usual route with ExitLag. Results vary by connection.":"Ask about sponsorships on guides and tools.")}</p>
      <a href={mainHref} {...(showPartner?{target:"_blank",rel:"noopener noreferrer sponsored","data-placement":slot}:tool?{"data-feature-slot":slot}:{})}
        className="mt-4 inline-flex min-h-11 items-center rounded-md bg-amber-200 px-4 font-bold text-zinc-950 hover:bg-amber-100">
        {tool?tool.action+" →":showPartner?"View ExitLag plans ↗":"Advertise here →"}
      </a>
      {showPartner&&<p className="mt-2 text-xs text-zinc-200">Affiliate link · We may earn a commission on eligible subscriptions.</p>}
    </div>
    {tool&&affiliate&&<div className="flex flex-wrap items-center justify-between gap-x-4 border-t border-white/15 bg-slate-950 px-5 py-3 sm:px-7">
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-bold text-cyan-100">Advertisement · ExitLag</p>
        <p className="mt-1 text-xs leading-5 text-zinc-300">Network lag? Compare routing options. Affiliate link · We may earn a commission.</p>
      </div>
      <a href={affiliateUrl} target="_blank" rel="noopener noreferrer sponsored" data-placement={slot}
        className="inline-flex min-h-11 items-center font-bold text-cyan-200 underline underline-offset-4">View ExitLag plans ↗</a>
    </div>}
  </aside>;
}
