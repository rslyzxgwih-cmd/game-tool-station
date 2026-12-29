import { combatChecks } from "@/lib/combatChecks";

export function CombatCheck({ path }: { path: string }) {
  const check = combatChecks[path];
  if (!check) return null;
  return (
    <section className="mt-6 rounded-lg border border-cyan-300/20 bg-cyan-950/20 p-5">
      <p className="text-xs font-bold uppercase tracking-widest text-cyan-200">Troubleshooting</p>
      <h2 className="mt-2 text-xl font-bold text-white">{check[0]}</h2>
      <p className="mt-2 max-w-3xl text-sm leading-7 text-zinc-200">{check[1]}</p>
    </section>
  );
}
