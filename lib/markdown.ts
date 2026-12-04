import { DIFFICULTY_META, EVIDENCE_META, OWNER_META, type Guide } from "./types";

/** Render a guide as portable Markdown, for pasting into a ticket, PR or wiki. */
export function guideToMarkdown(g: Guide, shareUrl?: string): string {
  const src = (ids: string[]) =>
    ids.length
      ? " " +
        ids
          .map((id) => {
            const s = g.sources.find((x) => x.id === id);
            return s ? `[${id}]` : "";
          })
          .join("")
      : "";
  const L: string[] = [];
  L.push(`# ${g.name}: OAuth app setup & approval guide`);
  L.push("");
  L.push(
    `**Difficulty:** ${DIFFICULTY_META[g.verdict.difficulty].label} · **Confidence:** ${g.verdict.confidence} · ${
      g.origin === "curated" ? "Curated" : `Agent-generated (${g.model ?? "unknown model"})`
    } · ${g.generatedAt}`,
  );
  if (shareUrl) L.push(`\nLive version: ${shareUrl}`);
  L.push("");
  L.push(`> ${g.verdict.headline}`);
  L.push("");
  L.push(g.verdict.summary);
  L.push("");
  L.push("## Time & effort");
  L.push(`- Hands-on: ${g.timeline.handsOn}`);
  L.push(`- First test connection: ${g.timeline.firstConnection}`);
  L.push(`- Provider approval wait: ${g.timeline.approvalWait}`);
  L.push(`- Production-ready: ${g.timeline.production}`);
  if (g.timeline.notes) L.push(`- Note: ${g.timeline.notes}`);
  L.push("");
  L.push("## OAuth basics");
  L.push(`- Console: ${g.oauth.consoleUrl}`);
  L.push(`- Docs: ${g.oauth.docsUrl}`);
  if (g.oauth.authorizeUrl) L.push(`- Authorize URL: \`${g.oauth.authorizeUrl}\``);
  if (g.oauth.tokenUrl) L.push(`- Token URL: \`${g.oauth.tokenUrl}\``);
  L.push(`- Flows: ${g.oauth.flows}`);
  L.push(`- Tokens: ${g.oauth.tokens}`);
  L.push(`- Redirect URIs: ${g.oauth.redirectRules}`);
  L.push("");
  L.push("## Requirements");
  g.requirements.forEach((r) => L.push(`- ${r.text} _(${EVIDENCE_META[r.evidence].label})_${src(r.sourceIds)}`));
  L.push("");
  L.push("## Steps");
  g.steps.forEach((s, i) => {
    L.push(
      `### ${i + 1}. ${s.title}  \n_${OWNER_META[s.owner].label} · ${s.effort}${s.wait ? ` · wait: ${s.wait}` : ""} · ${
        EVIDENCE_META[s.evidence].label
      }_${src(s.sourceIds)}`,
    );
    s.details.forEach((d) => L.push(`- [ ] ${d}`));
    if (s.agentNote) L.push(`\n> Agent: ${s.agentNote}`);
    L.push("");
  });
  L.push("## Gotchas");
  g.gotchas.forEach((r) => L.push(`- ${r.text} _(${EVIDENCE_META[r.evidence].label})_${src(r.sourceIds)}`));
  L.push("");
  L.push("## If you get blocked");
  g.blockers.forEach((b) => L.push(`- **${b.title}.** You'll see: ${b.symptom} What to do: ${b.whatToDo}${src(b.sourceIds)}`));
  L.push("");
  if (g.scopes.length) {
    L.push("## Scopes");
    L.push("| Scope | Tier | Note |\n|---|---|---|");
    g.scopes.forEach((s) => L.push(`| \`${s.scope}\` | ${s.tier} | ${s.note} |`));
    L.push("");
  }
  L.push("## What an agent can do vs. what you must do");
  L.push("**Agent can:**");
  g.handoff.agentCan.forEach((x) => L.push(`- ${x}`));
  L.push("\n**You must:**");
  g.handoff.youMust.forEach((x) => L.push(`- ${x}`));
  L.push("");
  if (g.askProvider) {
    L.push(`## Questions to ask the provider (${g.askProvider.channel})`);
    g.askProvider.questions.forEach((q) => L.push(`- ${q}`));
    L.push("");
  }
  L.push("## What's uncertain");
  g.uncertainties.forEach((u) => L.push(`- ${u}`));
  L.push("");
  if (g.verification) {
    L.push(`## Verification log (${g.verification.checkedAt})`);
    L.push(g.verification.method);
    g.verification.findings.forEach((f) => L.push(`- **${f.result}**: ${f.claim}. ${f.note}`));
    L.push("");
  }
  L.push("## Sources");
  g.sources.forEach((s) => L.push(`- [${s.id}] ${s.title} (${s.kind}): ${s.url}`));
  return L.join("\n");
}
