# Verification log

What I checked, what changed because of it, and what is still unverified. Checked on 2026-12-04.

## How

| Method | What it covers | Evidence label it earns |
|---|---|---|
| **Hands-on attempt** in a signed-in browser (agent-driven) | GitHub OAuth App registration, end to end, stopping before secret generation | `Tested` |
| **Live HTTP probes** (`lib/agent/probe.ts`, run by `scripts/verify-curated.mts`) | Authorize + token endpoints, OIDC discovery, docs and console reachability, all cited source URLs (all six guides) | `Probed` |
| **Primary-source reading** (sub-agents asked for verbatim quotes on targeted claims) | about 20 claims I was least sure of, across GitHub, Slack, HubSpot, Google, LinkedIn, Notion | `Documented` |
| **Community / third-party** | Cost and timing figures providers don't publish | `Reported` |

## What the checks changed

### Corrections to my own curated guides

| Guide | First draft said | Evidence | Now says |
|---|---|---|---|
| GitHub | OAuth Apps have exactly **one** callback URL | Docs: "You can enter up to 10 callback URLs"; registration form confirms | Up to 10 redirect URIs; exact match unless wildcard matching is on |
| GitHub | OAuth App user tokens **don't expire** | **Tested:** the registration form ticks "Expire user access tokens" by default and issues a `refresh_token` | Expiring tokens are the default for new OAuth Apps; plan for refresh |
| HubSpot | Minimum installs to list is unverified, so it was left out | Listing requirements: "at least three active, unique installs"; initial review "within 10 business days" | Added the 3-install rule, the review SLA and the one-app-at-a-time rule |
| HubSpot | (missing) | v1 token docs: deprecation on 2027-02-16 | Added as a gotcha |
| Slack | (missing) | Marketplace guidelines: apps with <10 active workspaces and <20 MAU are "unsuitable" | Added the traction bar; Marketplace is not an early-stage option |
| LinkedIn | Gated products start in a dev tier ("reported") | Community Management migration guide: 500 calls/app/day, 100/member, ≤12 months | Upgraded to Documented, with concrete limits |
| Google | CASA "Tier 2/3" | Current help page: assurance levels AL1/AL2 | Noted the rename |

### Confirmed as written

- GitHub org OAuth access restrictions are **on by default** for new orgs ("enabled by default"). PKCE is supported, `S256` only.
- Slack token rotation is irreversible, and rotated access tokens last 12 h (43,200 s). The May 2025 unlisted-app rate limit is 1 req/min with a max of 15 objects per call.
- Google scope tiers: `gmail.send` is sensitive; `gmail.readonly`, `gmail.modify`, `gmail.metadata` and `mail.google.com` are restricted. Testing-mode refresh tokens expire after 7 days. Unverified apps have a lifetime cap of 100 users.
- HubSpot's 25-install cap is enforced on new and migrated apps from 2025-09-22.
- Salesforce's Spring '26 change: new Connected Apps are disabled by default. Security review takes about 4–6 weeks.

### Endpoint probes (all six guides)

| Provider | Authorize | Token | OIDC discovery |
|---|---|---|---|
| GitHub | ✅ 302 | ✅ with a real client ID (anonymous probe inconclusive, see below) | none (OAuth-only) |
| Slack | ✅ 200 | ✅ OAuth error body | found, but lists the **Sign in with Slack** endpoints, not the bot-install ones |
| HubSpot | ✅ 200 | ✅ 400 OAuth error | none |
| Salesforce | ✅ 400 | ✅ 400 | ✅ matches |
| Google | ✅ 302 | ✅ 400 | ✅ matches (on accounts.google.com, not the token host) |
| LinkedIn | ✅ 200 | ✅ 400 | ✅ matches (under `/oauth/`, not the domain root) |

All 42 source URLs cited at verification time resolved (HTTP 200), except one HubSpot community thread that returns 403 to bots. Two sources were added afterwards.

## What I learned about verifying with agents

1. **Probes have false negatives, so I taught the probe to say "inconclusive".** GitHub answers an unknown client with `404 {"error":"Not Found"}` and hides `/settings/developers` behind a 404 when signed out. The first version of the probe reported both as broken. It now reports them as inconclusive, and the hands-on test (a real client ID) settled the question.
2. **OIDC discovery isn't always the API's OAuth server.** The first probe told the writer to "trust discovery" when endpoints differed. For Slack that is wrong, because discovery describes Sign in with Slack, not bot installs. The message now explains the difference.
3. **Discovery documents aren't always at the domain root.** LinkedIn serves its document under `/oauth/.well-known/…`. The probe now also tries the first path segment.
4. **A real attempt found what docs reading missed.** The token-expiry default on GitHub's form contradicted my draft, which I'd written from older docs.
5. **Ungrounded agent output is confidently wrong.** With no search quota, the live agent rated **Notion** "formal review, 2–4 weeks". Notion's docs say the opposite: "Marketplace submission or review is not required" to install a public integration; review (5–10 business days) applies only to an optional Marketplace listing. The app caught this the right way: with no search, every claim is forced to `Inferred`, confidence is set to low, and a warning banner is shown. That is why ungrounded mode exists only as a labelled fallback.

## Still unverified

- **Review durations** for Slack Marketplace, LinkedIn partner programs and Google restricted-scope verification. Providers don't publish them, so the guides give estimates and say so.
- **Fees:** Google CASA assessor fees (sources conflict; quoted as a range) and the current Salesforce security review fee (only older docs give $2,550).
- **Salesforce's uninstalled-app authorization restriction:** widely reported, but I didn't find the canonical release note. Labelled `Reported`.
- **Hands-on attempts beyond GitHub.** Slack, Google, HubSpot, Salesforce and LinkedIn app creation weren't attempted; their steps come from docs and probes only.
- **The Anthropic (Claude) agent path** type-checks against `@anthropic-ai/sdk` 1.17 but wasn't run end to end, because no Anthropic key was available. The Gemini path ran end to end (see `scripts/.last-run.ndjson`, git-ignored).

## Reproduce

```bash
npx tsx scripts/verify-curated.mts   # probes every curated guide + checks every source URL
```
