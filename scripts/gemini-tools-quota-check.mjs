// Which built-in tools does this key have quota for? Prints the quota id on 429.
// Usage: node --env-file=.env.local scripts/gemini-tools-quota-check.mjs [model]
const key = process.env.GEMINI_API_KEY;
const model = process.argv[2] || "gemini-3.8-flash";
const cases = {
  none: undefined,
  googleSearch: [{ googleSearch: {} }],
  urlContext: [{ urlContext: {} }],
};
for (const [label, tools] of Object.entries(cases)) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: "In one sentence: what is at https://developers.notion.com/docs/authorization ?" }] }],
      ...(tools ? { tools } : {}),
    }),
  });
  const d = await res.json().catch(() => ({}));
  if (d.error) {
    const v = (d.error.details || []).flatMap((x) => x.violations || []);
    console.log(label.padEnd(14), "ERR", d.error.code, JSON.stringify(v).slice(0, 400));
  } else console.log(label.padEnd(14), "OK", (d.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "").slice(0, 100));
}
