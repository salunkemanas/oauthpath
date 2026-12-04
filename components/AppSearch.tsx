"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CATALOG } from "@/lib/catalog";

/** One box: if the app has a curated guide, go there; otherwise start live generation. */
export default function AppSearch({ curatedSlugs }: { curatedSlugs: string[] }) {
  const [q, setQ] = useState("");
  const router = useRouter();

  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return CATALOG.filter((c) => c.name.toLowerCase().includes(s) || c.website.includes(s)).slice(0, 6);
  }, [q]);

  const go = (name: string, slug?: string) => {
    if (slug && curatedSlugs.includes(slug)) router.push(`/guides/${slug}`);
    else router.push(`/generate?app=${encodeURIComponent(name)}`);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!q.trim()) return;
        const exact = CATALOG.find((c) => c.name.toLowerCase() === q.trim().toLowerCase());
        go(exact?.name ?? q.trim(), exact?.slug);
      }}
      className="relative"
    >
      <div className="flex rounded-xl border border-zinc-300 bg-white shadow-sm focus-within:border-zinc-900 focus-within:ring-2 focus-within:ring-zinc-900/10">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="App name or website, e.g. Notion, xero.com, Procore"
          className="w-full rounded-xl bg-transparent px-4 py-3.5 text-base outline-none placeholder:text-zinc-400"
          aria-label="App name or website"
        />
        <button className="m-1.5 shrink-0 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-700">Get guide</button>
      </div>
      {matches.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-zinc-200 bg-white text-sm shadow-lg">
          {matches.map((m) => {
            const curated = curatedSlugs.includes(m.slug);
            return (
              <li key={m.slug}>
                <button
                  type="button"
                  onClick={() => go(m.name, m.slug)}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-zinc-50"
                >
                  <span>
                    <span className="font-medium text-zinc-900">{m.name}</span>{" "}
                    <span className="text-zinc-400">{m.website.replace("https://", "")}</span>
                  </span>
                  <span className={`text-xs font-medium ${curated ? "text-emerald-700" : "text-violet-700"}`}>
                    {curated ? "Guide ready →" : "Generate live →"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </form>
  );
}
