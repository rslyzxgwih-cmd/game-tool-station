import {GearHub} from "@/components/GearHub";

export const metadata={
  title:"My gear · POE2",
  description:"Organize saved rares, revisit listings and record your completed sales on this device.",
  robots:{index:false,follow:true}
};
export default function Page(){
  return <main className="min-h-screen bg-[#08090b] px-4 py-10 text-zinc-100">
    <div className="mx-auto max-w-5xl">
      <a href="/" className="text-sm text-amber-200">← POE2 Starter Tools</a>
      <div className="my-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-black">My gear</h1>
        <a href="/tools/rare-gear" className="rounded-lg bg-amber-200 px-4 py-3 font-bold text-black">+ Analyze a rare</a>
      </div>
      <p className="mb-5 text-sm text-zinc-300">Saved in this browser only. Review listings here, then record the actual price when a trade is complete.</p>
      <GearHub/>
    </div>
  </main>
}
