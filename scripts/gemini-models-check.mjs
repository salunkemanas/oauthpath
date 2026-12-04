// Which Gemini models answer a trivial prompt with this key? (quota / availability check)
// Usage: node --env-file=.env.local scripts/gemini-models-check.mjs model1 model2 ...
const key = process.env.GEMINI_API_KEY;
for (const m of process.argv.slice(2)) try {
  const t0 = Date.now();
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: "Say hi" }] }] }),
    signal: AbortSignal.timeout(25000),
  });
  const d = await res.json().catch(() => ({}));
  if (d.error) {
    const ids = (d.error.details || []).flatMap((x) => x.violations || []).map((v) => `${v.quotaId}=${v.quotaValue}`);
    console.log(m.padEnd(26), "ERR", d.error.code, d.error.message.slice(0, 90).replace(/\n/g, " "), ids.slice(0, 2).join(" "));
  } else console.log(m.padEnd(26), "OK", Date.now() - t0, "ms");
} catch (e) { console.log(m.padEnd(26), "FAIL", e.name); }
