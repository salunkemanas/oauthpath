"use client";

import { useEffect, useMemo, useState } from "react";
import { compressToEncodedURIComponent } from "lz-string";
import { DIFFICULTY_META, EVIDENCE_META, type Guide, type EvidenceKind } from "@/lib/types";
import { guideToMarkdown } from "@/lib/markdown";
import { DifficultyBadge, DifficultyMeter, EvidenceTag, OwnerTag } from "./badges";

function SourceRefs({ ids, guide }: { ids: string[]; guide: Guide }) {
  if (!ids?.length) return null;
  return (
    <span className="ml-1 inline-flex gap-0.5 align-baseline">
      {ids.map((id) => {
        const s = guide.sources.find((x) => x.id === id);
        if (!s) return null;
        return (
          <a key={id} href={s.url} target="_blank" rel="noreferrer" title={s.title} className="text-[11px] font-medium text-violet-700 hover:underline">
            [{id}]
          </a>
        );
      })}
    </span>
  );
}

function Section({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="mb-3 text-lg font-semibold tracking-tight text-zinc-900">{title}</h2>
      {children}
    </section>
  );
}

export default function GuideView({ guide, shareable = false }: { guide: Guide; shareable?: boolean }) {
  const storageKey = `oauthpath:progress:${guide.slug}:${guide.generatedAt}`;
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(storageKey) || "{}"));
    } catch {}
  }, [storageKey]);

  const toggle = (k: string) => {
    const next = { ...done, [k]: !done[k] };
    setDone(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  };

  const totalItems = guide.steps.length;
  const doneSteps = guide.steps.filter((_, i) => done[`step-${i}`]).length;

  const evidenceCounts = useMemo(() => {
    const c: Record<EvidenceKind, number> = { tested: 0, probed: 0, documented: 0, reported: 0, inferred: 0 };
    [...guide.requirements, ...guide.gotchas, ...guide.steps].forEach((x) => (c[x.evidence] += 1));
    return c;
  }, [guide]);

  const shareUrl = () => {
    if (!shareable) return window.location.href.split("#")[0];
    return `${window.location.origin}/shared#${compressToEncodedURIComponent(JSON.stringify(guide))}`;
  };

  const copy = async (what: "link" | "md") => {
    const text = what === "link" ? shareUrl() : guideToMarkdown(guide, shareUrl());
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard API refused (unfocused page, older browser): fall back to a selected textarea.
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      if (!ok) {
        window.prompt("Copy this:", text);
        return;
      }
    }
    setCopied(what);
    setTimeout(() => setCopied(null), 1800);
  };

  const download = () => {
    const blob = new Blob([guideToMarkdown(guide, shareUrl())], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${guide.slug}-oauth-guide.md`;
    a.click();
  };

  const d = guide.verdict.difficulty;

  return (
    <article className="mx-auto max-w-5xl px-5 pb-24">
      {/* Header */}
      <header className="border-b border-zinc-200 pb-8 pt-10">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span className="rounded bg-zinc-100 px-2 py-0.5">{guide.category}</span>
          <span>·</span>
          <span>
            {guide.origin === "curated" ? "Curated guide" : `Generated live by agent (${guide.model ?? "model"})`} · {guide.generatedAt}
          </span>
          <span>·</span>
          <span>Confidence: {guide.verdict.confidence}</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">{guide.name}</h1>
        <p className="mt-3 max-w-3xl text-lg leading-snug text-zinc-800">{guide.verdict.headline}</p>
        <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-zinc-600">{guide.verdict.summary}</p>
        <div className="mt-5 flex flex-wrap gap-2 print:hidden">
          <button onClick={() => copy("link")} className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700">
            {copied === "link" ? "Link copied ✓" : "Copy share link"}
          </button>
          <button onClick={() => copy("md")} className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50">
            {copied === "md" ? "Markdown copied ✓" : "Copy as Markdown"}
          </button>
          <button onClick={download} className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50">
            Download .md
          </button>
          <button onClick={() => window.print()} className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50">
            Print / PDF
          </button>
        </div>
      </header>

      {guide.origin === "agent" && guide.verdict.confidence === "low" && (
        <div className="mt-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Low-confidence draft.</strong> {guide.uncertainties[0] ?? "Treat every claim as a hypothesis until checked against the sources."}
        </div>
      )}

      {/* At a glance */}
      <div className="grid gap-px overflow-hidden rounded-xl border border-zinc-200 bg-zinc-200 sm:grid-cols-2 lg:grid-cols-5 mt-8">
        <div className="bg-white p-4 sm:col-span-2 lg:col-span-1">
          <div className="text-xs font-medium uppercase tracking-wide text-zinc-500">Difficulty</div>
          <div className="mt-2">
            <DifficultyBadge d={d} size="lg" />
          </div>
          <div className="mt-3">
            <DifficultyMeter d={d} />
          </div>
          <p className="mt-2 text-xs text-zinc-500">{DIFFICULTY_META[d].blurb}</p>
        </div>
        {[
          ["Hands-on effort", guide.timeline.handsOn],
          ["First test connection", guide.timeline.firstConnection],
          ["Provider approval wait", guide.timeline.approvalWait],
          ["Production-ready", guide.timeline.production],
        ].map(([k, v]) => (
          <div key={k} className="bg-white p-4">
            <div className="text-xs font-medium uppercase tracking-wide text-zinc-500">{k}</div>
            <div className="mt-2 text-[15px] font-medium leading-snug text-zinc-900">{v}</div>
          </div>
        ))}
      </div>
      {guide.timeline.notes && <p className="mt-2 text-sm text-zinc-500">Note: {guide.timeline.notes}</p>}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_280px]">
        <div className="space-y-12 min-w-0">
          {/* Steps */}
          <Section title={`Your path (${doneSteps}/${totalItems} done)`} id="steps">
            <ol className="space-y-3">
              {guide.steps.map((s, i) => {
                const k = `step-${i}`;
                return (
                  <li key={k} className={`rounded-xl border p-4 transition ${done[k] ? "border-emerald-200 bg-emerald-50/40" : "border-zinc-200 bg-white"}`}>
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={!!done[k]}
                        onChange={() => toggle(k)}
                        className="mt-1 h-4 w-4 accent-emerald-600"
                        aria-label={`Mark step ${i + 1} done`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                            {i + 1} · {s.phase}
                          </span>
                          <OwnerTag o={s.owner} />
                          <span className="text-xs text-zinc-500">⏱ {s.effort}</span>
                          {s.wait && <span className="text-xs font-medium text-orange-700">⌛ wait: {s.wait}</span>}
                          <EvidenceTag e={s.evidence} />
                          <SourceRefs ids={s.sourceIds} guide={guide} />
                        </div>
                        <h3 className={`mt-1.5 font-semibold text-zinc-900 ${done[k] ? "line-through decoration-zinc-400" : ""}`}>{s.title}</h3>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-zinc-700">
                          {s.details.map((x, j) => (
                            <li key={j} dangerouslySetInnerHTML={{ __html: inlineCode(x) }} />
                          ))}
                        </ul>
                        {s.agentNote && (
                          <p className="mt-3 rounded-md bg-violet-50 px-3 py-2 text-sm text-violet-900">
                            <span className="font-semibold">Agent:</span> {s.agentNote}
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Section>

          {/* Gotchas */}
          <Section title="Nuances that change your plan" id="gotchas">
            <ul className="space-y-2">
              {guide.gotchas.map((g, i) => (
                <li key={i} className="rounded-lg border border-zinc-200 bg-white p-3 text-sm leading-relaxed text-zinc-800">
                  <span dangerouslySetInnerHTML={{ __html: inlineCode(g.text) }} /> <EvidenceTag e={g.evidence} />
                  <SourceRefs ids={g.sourceIds} guide={guide} />
                </li>
              ))}
            </ul>
          </Section>

          {/* Blockers */}
          <Section title="If you get blocked" id="blockers">
            <div className="space-y-3">
              {guide.blockers.map((b, i) => (
                <details key={i} className="group rounded-lg border border-zinc-200 bg-white p-3" open={i === 0}>
                  <summary className="cursor-pointer font-medium text-zinc-900">{b.title}</summary>
                  <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[110px_1fr]">
                    <dt className="text-zinc-500">You&apos;ll see</dt>
                    <dd className="text-zinc-800">{b.symptom}</dd>
                    <dt className="text-zinc-500">What to do</dt>
                    <dd className="text-zinc-800">
                      {b.whatToDo}
                      <SourceRefs ids={b.sourceIds} guide={guide} />
                    </dd>
                  </dl>
                </details>
              ))}
            </div>
          </Section>

          {/* Requirements */}
          <Section title="Requirements" id="requirements">
            <ul className="space-y-2">
              {guide.requirements.map((r, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed text-zinc-800">
                  <span className="mt-0.5 text-zinc-400">▸</span>
                  <span>
                    {r.text} <EvidenceTag e={r.evidence} />
                    <SourceRefs ids={r.sourceIds} guide={guide} />
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          {/* Scopes */}
          {guide.scopes.length > 0 && (
            <Section title="Scopes and their review tier" id="scopes">
              <div className="overflow-x-auto rounded-lg border border-zinc-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                    <tr>
                      <th className="px-3 py-2">Scope</th>
                      <th className="px-3 py-2">Tier</th>
                      <th className="px-3 py-2">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 bg-white">
                    {guide.scopes.map((s, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-mono text-xs text-zinc-900">{s.scope}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded px-1.5 py-0.5 text-xs font-medium ${
                              s.tier === "basic"
                                ? "bg-emerald-50 text-emerald-800"
                                : s.tier === "sensitive"
                                  ? "bg-amber-50 text-amber-900"
                                  : "bg-rose-50 text-rose-800"
                            }`}
                          >
                            {s.tier}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-zinc-700">{s.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          {/* Uncertainty + verification */}
          <Section title="What we're unsure about" id="uncertain">
            <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">
              {guide.uncertainties.map((u, i) => (
                <li key={i}>{u}</li>
              ))}
            </ul>
          </Section>

          {guide.verification && (
            <Section title="How this guide was checked" id="verification">
              <p className="mb-3 text-sm text-zinc-600">
                {guide.verification.method} <span className="text-zinc-400">({guide.verification.checkedAt})</span>
              </p>
              <ul className="space-y-2">
                {guide.verification.findings.map((f, i) => (
                  <li key={i} className="flex gap-3 rounded-lg border border-zinc-200 bg-white p-3 text-sm">
                    <span
                      className={`h-fit shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        f.result === "confirmed"
                          ? "bg-emerald-100 text-emerald-800"
                          : f.result === "corrected"
                            ? "bg-violet-100 text-violet-800"
                            : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {f.result}
                    </span>
                    <span>
                      <span className="font-medium text-zinc-900">{f.claim}.</span> <span className="text-zinc-600">{f.note}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Sources" id="sources">
            <ol className="space-y-1 text-sm">
              {guide.sources.map((s) => (
                <li key={s.id} className="flex gap-2">
                  <span className="w-7 shrink-0 font-medium text-violet-700">[{s.id}]</span>
                  <a href={s.url} target="_blank" rel="noreferrer" className="text-zinc-800 hover:underline break-all">
                    {s.title}
                  </a>
                  <span className="shrink-0 text-xs text-zinc-400">{s.kind}</span>
                </li>
              ))}
            </ol>
          </Section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-zinc-900">Who does what</h3>
            <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-violet-700">🤖 An agent can</div>
            <ul className="mt-1 space-y-1 text-sm text-zinc-700">
              {guide.handoff.agentCan.map((x, i) => (
                <li key={i}>· {x}</li>
              ))}
            </ul>
            <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-zinc-900">You must</div>
            <ul className="mt-1 space-y-1 text-sm text-zinc-700">
              {guide.handoff.youMust.map((x, i) => (
                <li key={i}>· {x}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4 text-sm">
            <h3 className="font-semibold text-zinc-900">OAuth basics</h3>
            <dl className="mt-2 space-y-2 text-zinc-700">
              <div>
                <dt className="text-xs text-zinc-500">Developer console</dt>
                <dd>
                  <a className="break-all text-violet-700 hover:underline" href={guide.oauth.consoleUrl} target="_blank" rel="noreferrer">
                    {guide.oauth.consoleUrl.replace(/^https?:\/\//, "")}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500">Docs</dt>
                <dd>
                  <a className="break-all text-violet-700 hover:underline" href={guide.oauth.docsUrl} target="_blank" rel="noreferrer">
                    {guide.oauth.docsUrl.replace(/^https?:\/\//, "")}
                  </a>
                </dd>
              </div>
              {guide.oauth.authorizeUrl && (
                <div>
                  <dt className="text-xs text-zinc-500">Authorize URL</dt>
                  <dd className="break-all font-mono text-xs">{guide.oauth.authorizeUrl}</dd>
                </div>
              )}
              {guide.oauth.tokenUrl && (
                <div>
                  <dt className="text-xs text-zinc-500">Token URL</dt>
                  <dd className="break-all font-mono text-xs">{guide.oauth.tokenUrl}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-zinc-500">Flows</dt>
                <dd>{guide.oauth.flows}</dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500">Tokens</dt>
                <dd>{guide.oauth.tokens}</dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500">Redirect URIs</dt>
                <dd>{guide.oauth.redirectRules}</dd>
              </div>
            </dl>
          </div>

          {guide.askProvider && (
            <div className="rounded-xl border border-zinc-200 bg-white p-4 text-sm">
              <h3 className="font-semibold text-zinc-900">Ask the provider</h3>
              <p className="mt-1 text-xs text-zinc-500">{guide.askProvider.channel}</p>
              <ul className="mt-2 space-y-1.5 text-zinc-700">
                {guide.askProvider.questions.map((q, i) => (
                  <li key={i}>“{q}”</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl border border-zinc-200 bg-white p-4 text-sm">
            <h3 className="font-semibold text-zinc-900">Evidence in this guide</h3>
            <ul className="mt-2 space-y-1.5">
              {(Object.keys(evidenceCounts) as EvidenceKind[]).map((k) => (
                <li key={k} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <EvidenceTag e={k} /> <span className="text-xs text-zinc-500">{EVIDENCE_META[k].blurb}</span>
                  </span>
                  <span className="font-medium tabular-nums text-zinc-900">{evidenceCounts[k]}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </article>
  );
}

/** Minimal, safe inline-code rendering for `backticks` in guide text. */
function inlineCode(s: string): string {
  const esc = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return esc.replace(/`([^`]+)`/g, '<code class="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[12px] text-zinc-900">$1</code>');
}
