import Link from "next/link";

export function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  return <main className="min-h-[65vh] bg-zinc-950 text-zinc-100">
    <article className="mx-auto max-w-3xl space-y-5 px-5 py-12 leading-7 text-zinc-300 [&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-white [&_a]:text-cyan-200 [&_a]:underline">
      <Link href="/">POE2 Starter Tools</Link>
      <h1 className="text-4xl font-black text-white">{title}</h1>
      {children}
    </article>
  </main>;
}
