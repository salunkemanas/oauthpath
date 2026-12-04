import Anthropic from "@anthropic-ai/sdk";
import type { Emit } from "./events";
import { RESEARCH_SYSTEM, WRITER_SYSTEM, researchUserPrompt, writerUserPrompt } from "./prompts";
import { GUIDE_JSON_SCHEMA } from "./schema";

export const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
const BETAS = ["server-side-fallback-2026-07-01"];

export async function researchWithClaude(apiKey: string, app: string, emit: Emit): Promise<string> {
  const client = new Anthropic({ apiKey });
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: researchUserPrompt(app) }];
  let dossier = "";

  // Server tools run inside Anthropic's loop; pause_turn means "resend to continue".
  for (let turn = 0; turn < 4; turn++) {
    const stream = client.beta.messages.stream({
      model: ANTHROPIC_MODEL,
      max_tokens: 32000,
      system: RESEARCH_SYSTEM,
      messages,
      tools: [
        { type: "web_search_20260209", name: "web_search", max_uses: 8 },
        { type: "web_fetch_20260209", name: "web_fetch", max_uses: 6 },
      ],
      output_config: { effort: "medium" },
      betas: BETAS,
      fallbacks: "default",
    });

    stream.on("text", (delta) => {
      dossier += delta;
      emit({ type: "note", text: delta });
    });
    stream.on("contentBlock", (block) => {
      if (block.type === "server_tool_use") {
        const input = block.input as { query?: string; url?: string };
        if (block.name === "web_search" && input.query) emit({ type: "search", query: input.query });
        if (block.name === "web_fetch" && input.url) emit({ type: "read", url: input.url });
      }
    });

    const msg = await stream.finalMessage();
    if (msg.stop_reason === "refusal") throw new Error("The model declined this research request.");
    if (msg.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: msg.content });
  }
  return dossier;
}

export async function writeWithClaude(apiKey: string, app: string, dossier: string, probes: string, today: string): Promise<unknown> {
  const client = new Anthropic({ apiKey });
  const msg = await client.beta.messages
    .stream({
      model: ANTHROPIC_MODEL,
      max_tokens: 32000,
      system: WRITER_SYSTEM,
      messages: [{ role: "user", content: writerUserPrompt(app, dossier, probes, today) }],
      output_config: { effort: "medium", format: { type: "json_schema", schema: GUIDE_JSON_SCHEMA } },
      betas: BETAS,
      fallbacks: "default",
    })
    .finalMessage();
  if (msg.stop_reason === "refusal") throw new Error("The model declined to write this guide.");
  if (msg.stop_reason === "max_tokens") throw new Error("The guide was cut off (max_tokens).");
  const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  return JSON.parse(text);
}

export function claudeErrorMessage(e: unknown): string | null {
  if (e instanceof Anthropic.AuthenticationError) return "That Anthropic API key was rejected. Check it and try again.";
  if (e instanceof Anthropic.PermissionDeniedError) return "This Anthropic key doesn't have access to the model or web tools (web search may need enabling in the Console).";
  if (e instanceof Anthropic.RateLimitError) return "Anthropic rate limit hit. Wait a minute and retry.";
  if (e instanceof Anthropic.APIError) return `Anthropic API error ${e.status}: ${e.message}`;
  return null;
}
