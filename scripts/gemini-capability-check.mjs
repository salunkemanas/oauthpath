// Quick check of which Gemini tool combinations work with this key/model.
// Usage: node --env-file=.env.local scripts/gemini-capability-check.mjs [model]
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const model = process.argv[2] || "gemini-3.8-flash";

async function tryIt(label, config, contents) {
  const t = Date.now();
  try {
    const r = await ai.models.generateContent({ model, contents, config });
    const gm = r.candidates?.[0]?.groundingMetadata;
    console.log(`OK  ${label} (${Date.now() - t}ms)`, {
      text: (r.text || "").slice(0, 160).replace(/\n/g, " "),
      queries: gm?.webSearchQueries,
      chunks: gm?.groundingChunks?.length,
      urlCtx: r.candidates?.[0]?.urlContextMetadata?.urlMetadata?.map((u) => u.urlRetrievalStatus),
      calls: r.functionCalls?.map((c) => c.name),
    });
  } catch (e) {
    console.log(`ERR ${label}:`, String(e.message || e).slice(0, 300));
  }
}

const schema = {
  type: "object",
  properties: { tokenUrl: { type: "string" }, sourceUrl: { type: "string" } },
  required: ["tokenUrl", "sourceUrl"],
};
const q = "What is Notion's OAuth token endpoint URL? Check https://developers.notion.com/docs/authorization";

await tryIt("search+urlContext", { tools: [{ googleSearch: {} }, { urlContext: {} }] }, q);
await tryIt(
  "search+urlContext+jsonSchema",
  { tools: [{ googleSearch: {} }, { urlContext: {} }], responseMimeType: "application/json", responseJsonSchema: schema },
  q,
);
await tryIt(
  "search+function",
  {
    tools: [
      { googleSearch: {} },
      {
        functionDeclarations: [
          {
            name: "probe_url",
            description: "HTTP GET a URL and report status",
            parametersJsonSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] },
          },
        ],
      },
    ],
  },
  q + " Then call probe_url on the token endpoint.",
);
