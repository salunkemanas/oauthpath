import { GoogleGenAI, ApiError } from "@google/genai";
import type { Emit } from "./events";
import { RESEARCH_SYSTEM, WRITER_SYSTEM, researchUserPrompt, writerUserPrompt } from "./prompts";
import { GUIDE_JSON_SCHEMA } from "./schema";

const UNGROUNDED_NOTE = `

IMPORTANT: web search is unavailable for this run. Write the dossier from your own knowledge. Mark EVERY bullet (unverified), only list source URLs you are highly confident exist (official docs home pages), and say plainly where your knowledge may be out of date.`;

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

// Free-tier Gemini is often overloaded (503). Retry once on the main model, then
// fall back to a lighter model rather than failing a live demo.
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-3.1-flash-lite";
const ATTEMPT_MODELS = GEMINI_MODEL === FALLBACK_MODEL ? [GEMINI_MODEL, GEMINI_MODEL] : [GEMINI_MODEL, FALLBACK_MODEL];

// Our own per-attempt limit, well inside the SDK's transport timeout, so a hung call becomes an
// ordinary rejection we handle (and 2 attempts × 2 phases stay under the route's 270 s deadline).
const ATTEMPT_MS = 50_000;
const SDK_TIMEOUT_MS = 90_000;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timed out after ${ms / 1000}s`)), ms);
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    );
  });
}

async function withRetry<T>(fn: (model: string) => Promise<T>, onRetry: (msg: string) => void, retryOn = [429, 500, 503, 504]): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await withTimeout(fn(ATTEMPT_MODELS[attempt]), ATTEMPT_MS);
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      const timedOut = e instanceof Error && /abort|timed? ?out/i.test(e.message);
      if (attempt >= ATTEMPT_MODELS.length - 1 || !(retryOn.includes(status) || timedOut)) throw e;
      const wait = 3000 * (attempt + 1);
      const next = ATTEMPT_MODELS[attempt + 1];
      onRetry(`Gemini ${timedOut ? "timed out" : `returned ${status}`}; retrying${next !== ATTEMPT_MODELS[attempt] ? ` on ${next}` : ""} in ${wait / 1000}s…`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
}

export async function researchWithGemini(apiKey: string, app: string, emit: Emit, grounded = true): Promise<string> {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: SDK_TIMEOUT_MS } });
  return withRetry(
    async (model) => {
      let dossier = "";
      const seenQueries = new Set<string>();
      const seenUrls = new Set<string>();
      const stream = await ai.models.generateContentStream({
        model,
        contents: researchUserPrompt(app),
        config: grounded
          ? { systemInstruction: RESEARCH_SYSTEM, tools: [{ googleSearch: {} }, { urlContext: {} }] }
          : { systemInstruction: RESEARCH_SYSTEM + UNGROUNDED_NOTE },
      });
      for await (const chunk of stream) {
        const cand = chunk.candidates?.[0];
        for (const q of cand?.groundingMetadata?.webSearchQueries ?? []) {
          if (!seenQueries.has(q)) {
            seenQueries.add(q);
            emit({ type: "search", query: q });
          }
        }
        for (const u of cand?.urlContextMetadata?.urlMetadata ?? []) {
          if (u.retrievedUrl && !seenUrls.has(u.retrievedUrl)) {
            seenUrls.add(u.retrievedUrl);
            emit({ type: "read", url: u.retrievedUrl });
          }
        }
        for (const g of cand?.groundingMetadata?.groundingChunks ?? []) {
          const title = g.web?.title;
          const key = `t:${title}`;
          if (title && !seenUrls.has(key)) {
            seenUrls.add(key);
            emit({ type: "read", url: g.web?.uri ?? "", title });
          }
        }
        const t = chunk.text;
        if (t) {
          dossier += t;
          emit({ type: "note", text: t });
        }
      }
      return dossier;
    },
    (m) => emit({ type: "phase", phase: "research", message: m }),
    // A grounding quota 429 won't clear in seconds; let the caller fall back immediately.
    grounded ? [500, 503, 504] : [429, 500, 503, 504],
  );
}

export async function writeWithGemini(apiKey: string, app: string, dossier: string, probes: string, today: string, emit: Emit): Promise<unknown> {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: SDK_TIMEOUT_MS } });
  return withRetry(
    async (model) => {
      const res = await ai.models.generateContent({
        model,
        contents: writerUserPrompt(app, dossier, probes, today),
        config: { systemInstruction: WRITER_SYSTEM, responseMimeType: "application/json", responseJsonSchema: GUIDE_JSON_SCHEMA },
      });
      return JSON.parse(res.text ?? "");
    },
    (m) => emit({ type: "phase", phase: "write", message: m }),
  );
}

export function geminiErrorMessage(e: unknown): string | null {
  if (!(e instanceof ApiError)) return null;
  if (e.status === 400 && /API key/i.test(e.message)) return "That Gemini API key was rejected. Check it and try again.";
  if (e.status === 429)
    return "Gemini quota exceeded. Free-tier keys often have no quota for Google Search grounding; a key with billing enabled (or an Anthropic key) works.";
  if (e.status === 503) return "Gemini is overloaded right now (503). Try again in a minute.";
  return `Gemini API error ${e.status}: ${e.message.slice(0, 200)}`;
}
