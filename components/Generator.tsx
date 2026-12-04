"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import GuideView from "./GuideView";
import type { Guide } from "@/lib/types";
import type { AgentEvent } from "@/lib/agent/events";

type LogItem = { kind: "phase" | "search" | "read" | "probe-ok" | "probe-bad" | "error"; text: string; sub?: string };

const KEY_STORAGE = "oauthpath:apiKey";

function providerOf(key: string) {
  if (key.startsWith("sk-ant-")) return "Anthropic · Claude Sonnet";
  if (key.startsWith("AIza")) return "Google · Gemini Flash";
  return key ? "Unrecognised key format" : "";
}

export default function Generator() {
  const params = useSearchParams();
  const [app, setApp] = useState(params.get("app") ?? "");
  const [apiKey, setApiKey] = useState("");
  const [remember, setRemember] = useState(true);
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState<LogItem[]>([]);
  const [notes, setNotes] = useState("");
  const [guide, setGuide] = useState<Guide | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [fallback, setFallback] = useState<"anthropic" | "gemini" | null>(null);
  const startedAt = useRef(0);
  const guideRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const k = sessionStorage.getItem(KEY_STORAGE);
    if (k) setApiKey(k);
    fetch("/api/generate")
      .then((r) => r.json())
      .then((j) => setFallback(j.fallback ?? null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setElapsed(Math.round((Date.now() - startedAt.current) / 1000)), 500);
    return () => clearInterval(t);
  }, [running]);

  const push = (i: LogItem) => setLog((l) => [...l, i]);

  const handle = (e: AgentEvent) => {
    switch (e.type) {
      case "phase":
        if (e.phase !== "done") push({ kind: "phase", text: e.message });
        break;
      case "search":
        push({ kind: "search", text: e.query });
        break;
      case "read":
        push({ kind: "read", text: e.title || e.url, sub: e.title ? undefined : undefined });
        break;
      case "note":
        setNotes((n) => n + e.text);
        break;
      case "probe":
        push({ kind: e.result.ok ? "probe-ok" : "probe-bad", text: `${e.result.label}: ${e.result.url}`, sub: e.result.detail });
        break;
      case "guide":
        setGuide(e.guide);
        setTimeout(() => guideRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
        break;
      case "error":
        setError(e.message);
        push({ kind: "error", text: e.message });
        break;
    }
  };

  const run = async (ev?: React.FormEvent) => {
    ev?.preventDefault();
    if (!app.trim() || running) return;
    if (apiKey.trim() && !providerOf(apiKey.trim()).match(/Anthropic|Gemini/)) {
      setLog([]);
      setNotes("");
      setError("That doesn't look like an API key. Anthropic keys start with sk-ant-, Gemini keys with AIza. Or leave the field empty.");
      return;
    }
    if (!apiKey.trim() && !fallback) {
      setLog([]);
      setNotes("");
      setError(
        "This site has no server key, so live generation needs your own: paste an Anthropic (sk-ant-…) or Gemini (AIza…) key above. The library guides need no key.",
      );
      return;
    }
    if (remember && apiKey) sessionStorage.setItem(KEY_STORAGE, apiKey);
    if (!remember) sessionStorage.removeItem(KEY_STORAGE);
    setRunning(true);
    setLog([]);
    setNotes("");
    setGuide(null);
    setError(null);
    startedAt.current = Date.now();
    setElapsed(0);
    let finished = false;
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ app: app.trim(), apiKey: apiKey.trim() || undefined }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `Request failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line) as AgentEvent;
          if (ev.type === "guide" || ev.type === "error") finished = true;
          handle(ev);
        }
      }
      if (!finished) throw new TypeError("stream ended early");
    } catch (e) {
      const msg = (e as Error).message;
      const dropped = e instanceof TypeError || /network/i.test(msg);
      const text = dropped
        ? "The connection dropped before the guide finished. The free model is often overloaded, so try again; it usually works on a second run."
        : msg;
      setError(text);
      if (dropped) push({ kind: "error", text });
    } finally {
      setRunning(false);
    }
  };

  const icon: Record<LogItem["kind"], string> = {
    phase: "▸",
    search: "🔎",
    read: "📄",
    "probe-ok": "✅",
    "probe-bad": "⚠️",
    error: "✖",
  };

  return (
    <div>
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-3xl px-5 py-12">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">Generate a guide for any app</h1>
          <p className="mt-2 text-zinc-600">
            An agent researches the provider&apos;s developer docs, changelog and community reports, probes the OAuth endpoints it finds with
            live HTTP requests, then writes a guide in the same format as the curated library, with every claim labelled by evidence.
            Takes about 1–2 minutes.
          </p>

          <form onSubmit={run} className="mt-8 space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-zinc-800">App name or website</span>
              <input
                value={app}
                onChange={(e) => setApp(e.target.value)}
                placeholder="e.g. Notion, xero.com, Procore"
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
              />
            </label>
            <label className="block">
              <span className="flex items-baseline justify-between text-sm font-medium text-zinc-800">
                Your API key{fallback ? " (optional)" : " (required)"}<span className="text-xs font-normal text-zinc-500">{providerOf(apiKey.trim())}</span>
              </span>
              <input
                type="password"
                autoComplete="off"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-ant-… (Anthropic) or AIza… (Gemini)"
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 font-mono text-sm outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
              />
              <span className="mt-1.5 block text-xs leading-relaxed text-zinc-500">
                Sent once to this site&apos;s server to call the model for this request, then discarded. It&apos;s never logged or stored on
                the server. Anthropic keys need web search enabled; Gemini keys need Google Search grounding quota (free-tier keys often
                lack it). One guide costs roughly $0.10–0.30.
                {fallback === "gemini" && (
                  <span className="mt-1 block text-amber-700">
                    Without a key, this demo uses the operator&apos;s free-tier Gemini key: no web search, so the guide is a low-confidence draft
                    from model knowledge plus live endpoint probes.
                  </span>
                )}
              </span>
            </label>
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-zinc-900" />
              Remember the key in this browser tab only (sessionStorage)
            </label>
            <button
              disabled={running || !app.trim()}
              className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {running ? `Agent working… ${elapsed}s` : "Generate guide"}
            </button>
            {error && !running && log.length === 0 && !notes && (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                {error}
              </p>
            )}
          </form>
        </div>
      </section>

      {(log.length > 0 || notes) && (
        <section className="mx-auto max-w-3xl px-5 py-8">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Agent activity</h2>
          <ol className="mt-3 space-y-1.5 text-sm">
            {log.map((l, i) => (
              <li key={i} className={`flex gap-2 ${l.kind === "phase" ? "pt-2 font-medium text-zinc-900" : "text-zinc-700"} ${l.kind === "error" ? "text-rose-700" : ""}`}>
                <span className="w-5 shrink-0 text-center">{icon[l.kind]}</span>
                <span className="min-w-0">
                  <span className="break-all">{l.kind === "search" ? `Searched “${l.text}”` : l.text}</span>
                  {l.sub && <span className="block text-xs text-zinc-500">{l.sub}</span>}
                </span>
              </li>
            ))}
            {running && (
              <li className="flex gap-2 text-zinc-400">
                <span className="w-5 animate-pulse text-center">●</span> working…
              </li>
            )}
          </ol>
          {notes && (
            <details className="mt-5 rounded-lg border border-zinc-200 bg-white p-3">
              <summary className="cursor-pointer text-sm font-medium text-zinc-800">Research notes (raw dossier, {notes.length.toLocaleString()} chars)</summary>
              <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-zinc-700">{notes}</pre>
            </details>
          )}
          {error && !running && (
            <p className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              {error}
            </p>
          )}
        </section>
      )}

      <div ref={guideRef}>
        {guide && (
          <>
            <div className="mx-auto max-w-5xl px-5">
              <p className="rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-900">
                Generated live in {elapsed}s. Nothing here was tried with a real account: endpoint checks are labelled{" "}
                <strong>Probed</strong>, everything else is from the cited sources. Use <em>Copy share link</em> to send it. The whole
                guide travels inside the link, so no account or database is needed.
              </p>
            </div>
            <GuideView guide={guide} shareable />
          </>
        )}
      </div>
    </div>
  );
}
