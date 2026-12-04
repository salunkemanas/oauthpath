import Link from "next/link";
import { GUIDES } from "@/lib/guides";
import { CATALOG } from "@/lib/catalog";
import { DIFFICULTY_META, type Difficulty } from "@/lib/types";
import { DifficultyBadge, DifficultyMeter } from "@/components/badges";
import AppSearch from "@/components/AppSearch";

export default function Home() {
  const curatedSlugs = GUIDES.map((g) => g.slug);
  const rest = CATALOG.filter((c) => !curatedSlugs.includes(c.slug));
  const categories = Array.from(new Set(rest.map((c) => c.category))).sort();

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-5 pb-14 pt-16">
          <p className="mb-4 text-sm font-medium text-violet-700">For developers building AI agents that connect to their users&apos; apps</p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight text-zinc-950 sm:text-5xl">
            Will your OAuth app take an hour, or wait weeks for approval?
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-600">
            Before your users can connect an app, you often need your own OAuth app with that provider, and sometimes the provider&apos;s
            approval. Look up an app to get a shareable guide: difficulty, time and wait, the requirements that block approval, what an
            agent can do for you, and how sure we are of each claim.
          </p>
          <div className="mt-8 max-w-2xl">
            <AppSearch curatedSlugs={curatedSlugs} />
            <p className="mt-2 text-xs text-zinc-500">
              Not in the library? An agent researches the provider&apos;s docs live, probes its OAuth endpoints and writes the guide in about
              a minute.
            </p>
          </div>
        </div>
      </section>

      {/* Difficulty legend */}
      <section className="mx-auto max-w-6xl px-5 pt-10">
        <div className="grid gap-3 sm:grid-cols-4">
          {(Object.keys(DIFFICULTY_META) as Difficulty[]).map((d) => (
            <div key={d} className="rounded-xl border border-zinc-200 bg-white p-4">
              <DifficultyBadge d={d} />
              <div className="mt-3">
                <DifficultyMeter d={d} />
              </div>
              <p className="mt-2 text-sm text-zinc-600">{DIFFICULTY_META[d].blurb}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Curated library */}
      <section id="library" className="mx-auto max-w-6xl scroll-mt-16 px-5 pt-12">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Curated guides</h2>
            <p className="mt-1 text-sm text-zinc-600">Researched and checked against sources. Picked to span the difficulty spectrum.</p>
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((g) => (
            <Link
              key={g.slug}
              href={`/guides/${g.slug}`}
              className="group flex flex-col rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-400 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-zinc-900">{g.name}</span>
                <DifficultyBadge d={g.verdict.difficulty} />
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-600">{g.verdict.headline}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-zinc-100 pt-3 text-xs">
                <div>
                  <dt className="text-zinc-500">Hands-on</dt>
                  <dd className="mt-0.5 font-medium text-zinc-900">{g.timeline.handsOn}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Production</dt>
                  <dd className="mt-0.5 font-medium text-zinc-900">{g.timeline.production}</dd>
                </div>
              </dl>
              <span className="mt-4 text-sm font-medium text-violet-700 group-hover:underline">Open guide →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Catalog */}
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-14">
        <h2 className="text-xl font-semibold tracking-tight">The rest of the 100</h2>
        <p className="mt-1 text-sm text-zinc-600">
          No curated guide yet. Click one and the agent will research it and generate a guide while you watch.
        </p>
        <div className="mt-6 space-y-6">
          {categories.map((cat) => (
            <div key={cat}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">{cat}</h3>
              <div className="flex flex-wrap gap-2">
                {rest
                  .filter((c) => c.category === cat)
                  .map((c) => (
                    <Link
                      key={c.slug}
                      href={`/generate?app=${encodeURIComponent(c.name)}`}
                      className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-800 hover:border-violet-400 hover:text-violet-800"
                    >
                      {c.name}
                    </Link>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
