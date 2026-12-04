import { runAgent, detectProvider, type Provider } from "@/lib/agent/run";
import type { AgentEvent } from "@/lib/agent/events";

// Research + probes + writing typically take 40–120 s.
export const maxDuration = 300;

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
  let provider: Provider | null = body.provider ?? (apiKey ? detectProvider(apiKey) : null);
  if (!apiKey) {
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
      const emit = (e: AgentEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      await runAgent({ app, provider: provider!, apiKey, emit });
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
