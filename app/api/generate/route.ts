import { runAgent, detectProvider, type Provider } from "@/lib/agent/run";
import type { AgentEvent } from "@/lib/agent/events";

// Research + probes + writing typically take 40–120 s.
export const maxDuration = 300;
// Stop cleanly with a readable error before the platform kills the function mid-stream.
const DEADLINE_MS = 270_000;

// A stray rejection from an abandoned SDK request must not take the whole function (and every
// stream it's serving) down with it. Log it so it shows in the platform logs instead.
const g = globalThis as { __oauthpathGuard?: boolean };
if (!g.__oauthpathGuard) {
  g.__oauthpathGuard = true;
  process.on("unhandledRejection", (r) => console.error("[generate] unhandled rejection:", r));
}

/**
 * POST { app, apiKey?, provider? } → NDJSON stream of AgentEvent.
 * The key is used for this request only: not logged, not stored, not echoed.
 * If no key is sent, an operator key from the environment is used when configured.
 */
export async function POST(req: Request) {
  let body: { app?: string; apiKey?: string; provider?: Provider };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const app = (body.app ?? "").trim().slice(0, 200);
  if (!app) return Response.json({ error: "Tell us which app (name or website)." }, { status: 400 });

  let apiKey = (body.apiKey ?? "").trim();
  if (apiKey && !detectProvider(apiKey))
    return Response.json(
      { error: "That doesn't look like an API key. Anthropic keys start with sk-ant-, Gemini keys with AIza. Or leave the field empty." },
      { status: 400 },
    );
  let provider: Provider | null = apiKey ? detectProvider(apiKey) : null;
  let keySource = "your";
  if (!apiKey) {
    keySource = "this site's demo";
    if (process.env.ANTHROPIC_API_KEY) {
      apiKey = process.env.ANTHROPIC_API_KEY;
      provider = "anthropic";
    } else if (process.env.GEMINI_API_KEY) {
      apiKey = process.env.GEMINI_API_KEY;
      provider = "gemini";
    }
  }
  if (!apiKey || !provider)
    return Response.json(
      { error: "Add an Anthropic (sk-ant-…) or Gemini (AIza…) API key to run the agent." },
      { status: 400 },
    );

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const emit = (e: AgentEvent) => {
        if (!closed) controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      };
      const label = provider === "anthropic" ? "Anthropic" : "Gemini";
      emit({ type: "phase", phase: "research", message: `Using ${keySource} ${label} key.` });
      const ping = setInterval(() => emit({ type: "ping" }), 10_000);
      let timer: ReturnType<typeof setTimeout> | undefined;
      const deadline = new Promise<void>((resolve) => {
        timer = setTimeout(() => {
          emit({
            type: "error",
            message: "This took too long (the model is probably overloaded) and was stopped before the 5-minute limit. Try again in a minute.",
          });
          resolve();
        }, DEADLINE_MS);
      });
      await Promise.race([runAgent({ app, provider: provider!, apiKey, emit }), deadline]);
      clearInterval(ping);
      clearTimeout(timer);
      closed = true;
      controller.close();
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}

/** Lets the UI say whether a reviewer can run without their own key (never reveals the key). */
export async function GET() {
  const fallback = process.env.ANTHROPIC_API_KEY ? "anthropic" : process.env.GEMINI_API_KEY ? "gemini" : null;
  return Response.json({ fallback });
}
