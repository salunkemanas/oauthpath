import type { Guide, VerificationFinding } from "../types";
import { slugify } from "../catalog";
import type { Emit } from "./events";
import { probeEndpoints, type EndpointClaims, type ProbeResult } from "./probe";
import { ANTHROPIC_MODEL, researchWithClaude, writeWithClaude, claudeErrorMessage } from "./anthropic";
import { ApiError } from "@google/genai";
import { GEMINI_MODEL, researchWithGemini, writeWithGemini, geminiErrorMessage } from "./gemini";

export type Provider = "anthropic" | "gemini";

export function detectProvider(key: string): Provider | null {
  if (key.startsWith("sk-ant-")) return "anthropic";
  if (key.startsWith("AIza")) return "gemini";
  return null;
}

function extractEndpoints(dossier: string): EndpointClaims {
  const m = dossier.match(/```json\s*([\s\S]*?)```/g);
  if (!m) return {};
  try {
    const last = m[m.length - 1].replace(/```json|```/g, "");
    return JSON.parse(last) as EndpointClaims;
  } catch {
    return {};
  }
}

function formatProbes(results: ProbeResult[]): string {
  return results.map((r) => `- ${r.label} ${r.method} ${r.url}: ${r.ok ? "OK" : "NOT CONFIRMED"}. ${r.detail}`).join("\n");
}

const s = (x: unknown) => (typeof x === "string" ? x.trim() : "");
const EMPTYISH = /^(none|n\/a|na|null|unknown|-|—)$/i;
const arr = <T,>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : []);

/** Coerce model output into a valid Guide; drop dangling source refs; attach probe-based verification. */
function normalize(raw: Record<string, unknown>, app: string, model: string, today: string, probes: ProbeResult[], grounded: boolean): Guide {
  const r = raw as unknown as Guide & { timeline: Guide["timeline"] & { notes: string } };
  const sources = arr<Guide["sources"][number]>(r.sources).filter((x) => /^https?:\/\//.test(s(x.url)));
  const ids = new Set(sources.map((x) => x.id));
  const refs = (x: unknown) => arr<string>(x).filter((id) => ids.has(id));
  const opt = (x: unknown) => (EMPTYISH.test(s(x)) ? undefined : s(x) || undefined);

  const findings: VerificationFinding[] = probes.map((p) => ({
    claim: `${p.label}: ${p.url}`,
    result: p.ok ? "confirmed" : "unverified",
    note: p.detail,
  }));

  const name = s(r.name) || app;
  // Without live research, nothing but the probes is better than a hypothesis.
  const cap = <T extends { evidence: Guide["steps"][number]["evidence"] }>(x: T): T =>
    grounded || x.evidence === "probed" ? x : { ...x, evidence: "inferred" };
  const guide: Guide = {
    slug: slugify(name) || "app",
    name,
    website: s(r.website),
    category: s(r.category) || "Other",
    origin: "agent",
    model,
    generatedAt: today,
    verdict: {
      difficulty: r.verdict?.difficulty ?? "formal-review",
      headline: s(r.verdict?.headline),
      summary: s(r.verdict?.summary),
      confidence: r.verdict?.confidence ?? "low",
    },
    timeline: {
      handsOn: s(r.timeline?.handsOn) || "Unknown",
      firstConnection: s(r.timeline?.firstConnection) || "Unknown",
      approvalWait: s(r.timeline?.approvalWait) || "Unknown",
      production: s(r.timeline?.production) || "Unknown",
      notes: opt(r.timeline?.notes),
    },
    oauth: {
      consoleUrl: s(r.oauth?.consoleUrl),
      docsUrl: s(r.oauth?.docsUrl),
      authorizeUrl: opt(r.oauth?.authorizeUrl),
      tokenUrl: opt(r.oauth?.tokenUrl),
      flows: s(r.oauth?.flows),
      tokens: s(r.oauth?.tokens),
      redirectRules: s(r.oauth?.redirectRules),
    },
    requirements: arr<Guide["requirements"][number]>(r.requirements).map((c) => ({ ...c, sourceIds: refs(c.sourceIds) })),
    steps: arr<Guide["steps"][number]>(r.steps).map((st) => ({
      ...st,
      wait: opt(st.wait),
      agentNote: opt(st.agentNote),
      details: arr<string>(st.details),
      sourceIds: refs(st.sourceIds),
    })),
    gotchas: arr<Guide["gotchas"][number]>(r.gotchas).map((c) => ({ ...c, sourceIds: refs(c.sourceIds) })),
    blockers: arr<Guide["blockers"][number]>(r.blockers).map((b) => ({ ...b, sourceIds: refs(b.sourceIds) })),
    scopes: arr<Guide["scopes"][number]>(r.scopes),
    handoff: { agentCan: arr<string>(r.handoff?.agentCan), youMust: arr<string>(r.handoff?.youMust) },
    askProvider: r.askProvider && arr<string>(r.askProvider.questions).length ? r.askProvider : undefined,
    uncertainties: arr<string>(r.uncertainties),
    verification: {
      checkedAt: today,
      method:
        "Generated live: web research by the agent, then real HTTP probes of the OAuth endpoints it found (no credentials). Nothing in this guide was tried with a real account. Treat 'documented' claims as only as good as the cited page.",
      findings,
    },
    sources,
  };
  if (!grounded) {
    guide.verdict.confidence = "low";
    guide.requirements = guide.requirements.map(cap);
    guide.steps = guide.steps.map(cap);
    guide.gotchas = guide.gotchas.map(cap);
    guide.uncertainties = [
      "This guide was written WITHOUT live web research (the API key had no search quota). It reflects the model's training knowledge and may be out of date; only the probed endpoints were checked live.",
      ...guide.uncertainties,
    ];
    guide.verification!.method =
      "Model knowledge only (web search unavailable) plus live HTTP probes of the OAuth endpoints. Re-run with a search-enabled key before relying on it.";
  }
  return guide;
}

export async function runAgent(opts: { app: string; provider: Provider; apiKey: string; emit: Emit }) {
  const { app, provider, apiKey, emit } = opts;
  const today = new Date().toISOString().slice(0, 10);
  const model = provider === "anthropic" ? ANTHROPIC_MODEL : GEMINI_MODEL;
  try {
    emit({ type: "phase", phase: "research", message: `Researching ${app} with ${model} (web search + page reading)…` });
    let grounded = true;
    let dossier: string;
    if (provider === "anthropic") dossier = await researchWithClaude(apiKey, app, emit);
    else {
      try {
        dossier = await researchWithGemini(apiKey, app, emit, true);
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 429)) throw e;
        grounded = false;
        emit({
          type: "phase",
          phase: "research",
          message: "No Google Search quota on this key. Falling back to model knowledge; every claim will be marked Inferred unless probed.",
        });
        dossier = await researchWithGemini(apiKey, app, emit, false);
      }
    }
    if (!dossier.trim()) throw new Error("Research returned nothing.");
    const unknown = dossier.match(/UNKNOWN_APP:\s*(.+)/);
    if (unknown && dossier.trim().length < 400) {
      emit({ type: "error", message: `Can't make an OAuth guide for "${app}": ${unknown[1].trim()} If you meant a specific product, try its exact name or website.` });
      return;
    }

    emit({ type: "phase", phase: "probe", message: "Probing the OAuth endpoints it found with live HTTP requests…" });
    const probes = await probeEndpoints(extractEndpoints(dossier));
    probes.forEach((result) => emit({ type: "probe", result }));

    emit({ type: "phase", phase: "write", message: "Writing the guide against the shared schema…" });
    const raw =
      provider === "anthropic"
        ? await writeWithClaude(apiKey, app, dossier, formatProbes(probes), today)
        : await writeWithGemini(apiKey, app, dossier, formatProbes(probes), today, emit);

    const guide = normalize(raw as Record<string, unknown>, app, model, today, probes, grounded);
    emit({ type: "guide", guide });
    emit({ type: "phase", phase: "done", message: "Done." });
  } catch (e) {
    console.error("[agent] run failed:", e instanceof Error ? `${e.name}: ${e.message}` : e);
    const msg = claudeErrorMessage(e) ?? geminiErrorMessage(e) ?? (e instanceof Error ? e.message : "Unknown error");
    emit({ type: "error", message: msg });
  }
}
