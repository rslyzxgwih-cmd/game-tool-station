import type { Metadata } from "next";
import Link from "next/link";

import { LagCheck } from "@/components/LagCheck";

export const metadata: Metadata = {
  title: "POE2 Lag Guide: Ping and Frame Drops",
  description:
    "Diagnose POE2 lag and compare ping and spike counts with and without a routing service on the same gateway.",
  alternates: {
    canonical: "/tools/exitlag",
  },
  keywords: [
    "poe 2 lag",
    "poe2 lag",
    "poe2 lagging",
    "poe2 latency",
    "poe2 ping",
    "poe2 delay",
    "poe2 延迟",
    "poe2 lag fix",
    "ExitLag POE2",
  ],
};

const relatedLinks = [
  { href: "/builds/monk", label: "Monk build responsiveness guide" },
  { href: "/builds/monk-crossbow-build", label: "Monk Crossbow timing guide" },
  { href: "/skills/tempest-bell", label: "Tempest Bell timing skill page" },
  { href: "/builds", label: "POE2 builds hub" },
];

export default function ExitLagPage() {
  return (
    <main className="bg-[#030304] text-zinc-100">
      <article className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
      <header className="border border-cyan-400/20 bg-[linear-gradient(135deg,rgba(10,14,20,0.98),rgba(12,21,34,0.92)_55%,rgba(31,22,8,0.82))] p-5 shadow-[0_0_50px_rgba(14,165,233,0.08)] sm:p-7">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-200">Performance Tool</p>
        <h1 className="mt-3 text-3xl font-black leading-tight text-white md:text-5xl">
          POE2 Lag Check · Ping or frame time?
        </h1>

      <p className="mt-4 text-sm leading-7 text-zinc-300">
        Rubberbanding and stuttering can feel similar. Check whether latency or frame time spikes during combat before paying for a routing tool.
      </p>
      </header>

      <LagCheck promotion={process.env.EXITLAG_PROMOTION ?? "route"} />

      <section className="mt-6 border border-cyan-400/15 bg-zinc-950/80 p-5">
        <h2 className="text-lg font-bold text-white">What a routing tool can change</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-300">
          ExitLag can try a different path to the game server. It may help if the usual route is
          congested, but it cannot fix low frame rates or an overloaded game server.
        </p>
      </section>

      <section className="mt-6 rounded-lg border border-zinc-700 p-5">
        <h2 className="text-lg font-bold text-white">Which run would you keep?</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-300">Example only. Use the same gateway and encounter for five minutes per run. Choose a spike threshold before you start, such as 100 ms, and count each continuous excursion once.</p>
        <table className="my-4 w-full text-left text-sm">
          <caption className="sr-only">Example latency comparison over equal five-minute runs</caption>
          <thead><tr><th scope="col">Run</th><th scope="col">Typical ping</th><th scope="col">Spikes</th></tr></thead>
          <tbody>
            <tr><th scope="row" className="py-2">A</th><td>45 ms</td><td>2</td></tr>
            <tr><th scope="row">B</th><td>38 ms</td><td>7</td></tr>
          </tbody>
        </table>
        <p className="text-sm leading-6 text-zinc-300">B saves 7 ms on typical ping but adds five spikes. If sudden stalls are the problem, keep A for now. Repeat in reverse order to check whether server load changed. If frame time jumps while ping stays flat, stop comparing routes and test graphics settings.</p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-white">Related Pages</h2>

        <div className="mt-3 space-y-2 text-sm">
          {relatedLinks.map((link) => (
            <Link key={link.href} href={link.href} className="block font-bold text-cyan-200 hover:text-cyan-100">
              {link.label}
            </Link>
          ))}
        </div>
      </section>
      </article>
    </main>
  );
}
