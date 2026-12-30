import Link from "next/link";

export const profiles={
  crossbow:{cta:"Compare rare crossbows",focus:"DPS",hint:"Paste two crossbows. Check weapon DPS first, then compare reload and damage types separately."},
  bow:{cta:"Compare rare bows",focus:"DPS",hint:"Compare bow DPS, then review damage types and quiver bonuses separately."},
  shield:{cta:"Check a rare shield",focus:"Life",hint:"Start with maximum life and resistance changes. Check shield armour and block separately."},
  melee:{cta:"Compare rare weapons",focus:"DPS",hint:"Start with weapon DPS. It does not include skill scaling or critical strikes."},
  caster:{cta:"Check defensive gear",focus:"Life",hint:"Compare life and resistances. Review spell levels, spirit and energy shield separately."},
  gear:{cta:"Check a rare upgrade",focus:"Life",hint:"Compare life and resistances first, or change the priority to fit your character."}
} as const;
export type Profile=keyof typeof profiles;
export function profileFor(slug:string,weapon?:string,tags:readonly string[]=[]):Profile{
  if(/rapid-shot|crossbow/.test(slug))return "crossbow";
  if(/shield-wall|shield-charge/.test(slug))return "shield";
  if(/rain-of-arrows|lightning-arrow|stormcaller-arrow|bow-shot/.test(slug))return "bow";
  if(/flicker-strike|perfect-strike|ice-strike|boneshatter|rolling-slam/.test(slug))return "melee";
  if(weapon==="Armoured shield")return "shield";
  if(tags.includes("spell")||tags.includes("summoner")||/bonestorm|ice-nova|spark|skeletal-|raise-zombie|flame-wall|minion|spell|summoner/.test(slug))return "caster";
  if(weapon==="Bow")return "bow";
  if(weapon==="Crossbow")return "crossbow";
  if(tags.includes("attack")&&weapon&&!/unarmed|Trap|No specific/.test(weapon))return "melee";
  return "gear";
}
export function RareGuideLink({slug,weapon,tags}:{slug:string;weapon?:string;tags?:readonly string[]}){
  const profile=profileFor(slug,weapon,tags);
  return <Link href={"/tools/rare-gear#check-"+profile} prefetch={false} data-guide-tool="rare"
    className="inline-flex min-h-11 max-w-full items-center justify-center rounded-md border border-amber-300/40 bg-amber-200/5 px-3 py-2 text-center text-sm font-bold text-amber-200 hover:bg-amber-300/15 focus-visible:outline focus-visible:outline-amber-200">
    {profiles[profile].cta} →
  </Link>
}
