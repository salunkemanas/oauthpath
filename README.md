# OAuthPath

**How long will it take to get an OAuth app ready, and what will block approval?**

**Live:** https://oauthpath-roan.vercel.app · Live generation works without a key (a free-tier Gemini fallback with no web search, so guides are labelled low-confidence drafts). Paste your own Anthropic or Gemini key on the Generate page for web-researched guides.

Developers building AI agents need their users to connect apps like Gmail, Slack or Salesforce. That usually means creating their own OAuth app with each provider, and sometimes getting it approved. OAuthPath gives each provider a shareable guide covering difficulty, hands-on effort vs. provider wait, the requirements and nuances that change the plan, what an agent can do vs. what you must do, and **how we know each claim**.

- **Library:** 6 curated guides chosen to span the spectrum, from GitHub (self-serve in minutes) through Slack, HubSpot and Salesforce to Gmail (formal review plus paid security assessment) and LinkedIn (partner-gated). The rest of a 100-app catalog is one click from live generation.
- **Live generation:** submit any app name or URL. An agent researches the provider's docs, changelog and community reports, **probes the OAuth endpoints it found with real HTTP requests**, and writes a guide in the same schema, streaming its progress as it goes.
- **Share:** every guide has a copy-link, Markdown export and print/PDF view. Generated guides travel inside the link (compressed into the URL fragment), so no database or account is needed.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: an operator key used when reviewers don't bring one
npm run dev                  # http://localhost:3000
```

Live generation uses **your own key**, pasted into the Generate page: an Anthropic key (`sk-ant-…`, Claude Sonnet 5.5 with server-side web search and fetch) or a Gemini key (`AIza…`, Gemini with Google Search grounding). The key is sent to the server once for that request and is never logged or stored. One guide costs about $0.10–0.30.

### Deploy (Vercel)

Import the repo in Vercel. No env vars are required. Optionally set `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` as a fallback for visitors without a key, and `GEMINI_MODEL` (e.g. `gemini-3.1-flash-lite` for free-tier keys). The generate route sets `maxDuration = 300`.

## Key decisions

1. **Define difficulty as "distance from arbitrary customers", not "distance from a demo".** Almost every provider lets you connect your own account within an hour, so a "how hard is OAuth setup" rating is meaningless. The real differences are verification, marketplace review, install caps, partner programs and customer-admin approval. Four levels: Self-serve, Light review, Formal review, Gated.
2. **Split time into hands-on effort vs. provider wait.** A PM asking "how long?" needs to know whether it's 2 hours of work or 2 hours of work plus 6 weeks of waiting. Each guide has four numbers: hands-on, first test connection, approval wait, production-ready.
3. **Label every claim with its evidence:** Tested > Probed > Documented > Reported > Inferred. Timelines are the least reliable thing providers publish, so the guides say "(estimate)" or "not published" rather than inventing precision. Each guide ends with what we're unsure about and a verification log.
4. **Make "who does it" explicit on every step:** an agent, you, or the provider. Agents stop at secrets, legal terms, domain verification, payment and review submission. This answers "what can an agent do for me?" concretely.
5. **The agent probes, not just reads.** Research is followed by real HTTP requests to the authorize, token and OIDC-discovery endpoints, which is the safe, credential-free part of "attempting setup". Probe results are the only way a generated claim earns `Probed`.
6. **One schema for curated and generated guides.** The same renderer, Markdown export and share links serve both, and generated guides can be promoted into the library after review.
7. **Bring your own key and no database.** This keeps the demo free to host, credentials out of the repo and the server stateless. Share links carry the guide in the URL fragment, which never reaches the server.
8. **An honest fallback.** If a Gemini key has no Search-grounding quota (common on free tier), the agent falls back to model knowledge. Every non-probed claim is then forced to `Inferred`, confidence to low, and a warning banner is shown. See VERIFICATION.md for why this matters: ungrounded output rated Notion wrongly.

## What I verified

See **[VERIFICATION.md](VERIFICATION.md)**. In short: a hands-on GitHub OAuth App registration (which corrected two claims), live probes of all six providers' endpoints and all cited sources, and targeted primary-source checks of about 20 claims, which led to 7 corrections in my own guides.

## Architecture

```
app/
  page.tsx                 library + 100-app catalog + search
  guides/[slug]/page.tsx   curated guide (static)
  generate/                live generation UI (streams NDJSON)
  shared/                  renders a guide from the URL fragment
  api/generate/route.ts    POST → runs the agent, streams events
lib/
  types.ts                 the Guide schema (single source of truth)
  guides/*.ts              curated guides
  agent/
    anthropic.ts           Claude Sonnet 5.5 + web_search/web_fetch server tools (pause_turn handled)
    gemini.ts              Gemini + Google Search grounding + URL context (retry, model fallback)
    probe.ts               SSRF-guarded HTTP probes of OAuth endpoints / OIDC discovery
    prompts.ts             research + writer prompts (difficulty rubric, evidence rules)
    schema.ts              JSON Schema for structured output
    run.ts                 research → probe → write → normalise
scripts/verify-curated.mts re-run probes for the library
```

## Limitations

- **6 curated guides, not 100.** The catalog lists 100 apps; the other 94 generate on demand.
- **Generated guides aren't saved server-side.** They live in their share link. A real product would persist them, re-verify on a schedule and let humans promote them into the library.
- **Only one hands-on attempt (GitHub).** Other providers need accounts (Google Cloud project, Slack workspace, Salesforce org) that I didn't create for this exercise.
- **The Claude path wasn't run end to end** (no Anthropic key during development). It type-checks against the current SDK; the Gemini path ran end to end.
- **Free-tier Gemini is unreliable:** 503s, timeouts, and no Search-grounding quota. The agent retries, falls back to a lighter model, and finally falls back to labelled, ungrounded mode.
- **Review timelines are estimates** wherever providers don't publish them, and are marked as such.
