// Probe every curated guide's OAuth endpoints, docs and console URLs, and check
// that every cited source URL still resolves. Output feeds VERIFICATION.md.
// Usage: npx tsx scripts/verify-curated.mts
import { GUIDES } from "../lib/guides/index.ts";
import { probeEndpoints } from "../lib/agent/probe.ts";

async function head(url: string) {
  try {
    const r = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(10000), headers: { "User-Agent": "OAuthPath-verify/1.0" } });
    return r.status;
  } catch (e) {
    return `ERR ${(e as Error).name}`;
  }
}

for (const g of GUIDES) {
  console.log(`\n## ${g.name}`);
  const probes = await probeEndpoints(g.oauth);
  for (const p of probes) console.log(`${p.ok ? "OK  " : "FAIL"} ${p.label} ${p.method} ${p.url} | ${p.detail}`);
  for (const s of g.sources) {
    const st = await head(s.url);
    console.log(`${st === 200 ? "src " : "SRC?"} [${s.id}] ${st} ${s.url}`);
  }
}
