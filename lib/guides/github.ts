import type { Guide } from "../types";

export const github: Guide = {
  slug: "github",
  name: "GitHub",
  website: "https://github.com",
  category: "Developer tools",
  origin: "curated",
  generatedAt: "2026-12-04",
  verdict: {
    difficulty: "self-serve",
    headline: "Minutes, no review. The real decision is OAuth App vs GitHub App.",
    summary:
      "Anyone with a GitHub account can register an OAuth app and let any GitHub user connect immediately. There is no approval step; Marketplace listing is optional and only matters if you want to sell through GitHub. The thing that bites agent builders later is organization access: an org can block OAuth apps until an owner approves yours.",
    confidence: "high",
  },
  timeline: {
    handsOn: "15–30 min",
    firstConnection: "Minutes",
    approvalWait: "None",
    production: "Same day",
    notes:
      "Add ~1 day if you choose a GitHub App and need to design fine-grained permissions and installation handling.",
  },
  oauth: {
    consoleUrl: "https://github.com/settings/developers",
    docsUrl: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps",
    authorizeUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    flows: "Authorization code (web) with optional PKCE (S256 only), device flow (CLI/headless).",
    tokens:
      "New OAuth Apps have 'Expire user access tokens' ticked by default, which issues a refresh_token alongside expiring access tokens. Untick it for classic non-expiring tokens. GitHub App user tokens expire after 8 hours (6-month refresh token).",
    redirectRules:
      "Up to 10 callback URLs per app. redirect_uri must match one exactly (sub-paths only with wildcard matching).",
  },
  requirements: [
    { text: "A GitHub account (personal or an organization that will own the app).", evidence: "tested", sourceIds: ["s1"] },
    { text: "An application name, homepage URL and at least one redirect URI (up to 10). No privacy policy, logo or review is required to register.", evidence: "tested", sourceIds: ["s1"] },
    { text: "Nothing to pay. Marketplace listing is optional.", evidence: "documented", sourceIds: ["s5"] },
  ],
  steps: [
    {
      title: "Choose OAuth App or GitHub App",
      phase: "prepare",
      owner: "you",
      effort: "10 min",
      details: [
        "OAuth App: acts as the user with coarse scopes (e.g. `repo` = read/write every private repo they can see). Simplest, closest to a classic OAuth integration.",
        "GitHub App: fine-grained permissions, installed per org/repo, expiring user tokens, higher rate limits that scale with installs. GitHub recommends it for new integrations.",
        "For an AI agent that touches code, a GitHub App is usually the safer pitch to customers' security teams.",
      ],
      agentNote: "An agent can lay out the trade-off for your use case; the choice is yours.",
      evidence: "documented",
      sourceIds: ["s2"],
    },
    {
      title: "Register the app",
      phase: "build",
      owner: "agent",
      effort: "5 min",
      details: [
        "Settings → Developer settings → OAuth Apps → New OAuth App (or GitHub Apps → New GitHub App).",
        "Use an org as owner if a team will maintain it, so it doesn't live on one person's account.",
        "You can register up to 10 callback URLs (local, staging, production) on one app, but many teams still keep a separate production app so dev secrets can't touch prod.",
      ],
      agentNote: "Tested: a browser agent filled and submitted this form in a signed-in session and got a client ID immediately. It stopped before generating a client secret.",
      evidence: "tested",
      sourceIds: ["s1"],
    },
    {
      title: "Generate a client secret and store it",
      phase: "build",
      owner: "you",
      effort: "5 min",
      details: [
        "Click 'Generate a new client secret'. It's shown once.",
        "Put client ID + secret in your secret manager / your auth platform's integration config, never in code.",
      ],
      agentNote: "Keep secrets out of the agent's context. You generate and paste it.",
      evidence: "documented",
      sourceIds: ["s1"],
    },
    {
      title: "Connect your own account end-to-end",
      phase: "test",
      owner: "agent",
      effort: "10 min",
      details: [
        "Send yourself through /login/oauth/authorize, exchange the code at /login/oauth/access_token (ask for JSON with `Accept: application/json`).",
        "Call `GET https://api.github.com/user` with the token to confirm.",
      ],
      evidence: "probed",
      sourceIds: ["s3"],
    },
    {
      title: "Plan for customers' organization approval",
      phase: "launch",
      owner: "you",
      effort: "15 min",
      details: [
        "OAuth app access restrictions are enabled by default for every new organization. Until an org owner approves your OAuth App, it has no API access to that org's private resources. Users can still authorize, but org repos won't show up.",
        "Add a 'Request org access' step to your onboarding and a doc for admins. GitHub Apps avoid this, since the org installs the app explicitly.",
      ],
      evidence: "documented",
      sourceIds: ["s4"],
    },
  ],
  gotchas: [
    { text: "OAuth App scopes are coarse: `repo` grants read/write to all private repos the user can access. Enterprise customers may push back; GitHub Apps let you ask for exactly 'Contents: read'.", evidence: "documented", sourceIds: ["s2"] },
    { text: "GitHub issues at most 10 tokens per user/app/scope combination; creating an 11th silently revokes the oldest. Don't mint a fresh token on every login.", evidence: "documented", sourceIds: ["s3"] },
    { text: "REST rate limit is 5,000 requests/hour per user token. GitHub App installation tokens scale higher with org size.", evidence: "documented", sourceIds: ["s6"] },
    { text: "GitHub App user tokens expire after 8 hours; your token store must refresh them (refresh token lasts 6 months).", evidence: "documented", sourceIds: ["s7"] },
    { text: "The OAuth App registration form now ticks 'Expire user access tokens' by default. Unless you untick it, your integration must store and use refresh tokens. Many older tutorials assume tokens never expire.", evidence: "tested", sourceIds: ["s1"] },
  ],
  blockers: [
    {
      title: "Org repos are missing after a user connects",
      symptom: "API calls succeed but return no repos/issues for the customer's organization.",
      whatToDo: "The org has OAuth app access restrictions. Ask an org owner to approve your app (Org settings → Third-party access), or switch to a GitHub App they install.",
      sourceIds: ["s4"],
    },
    {
      title: "redirect_uri mismatch",
      symptom: "'The redirect_uri MUST match the registered callback URL for this application.'",
      whatToDo: "The redirect_uri must exactly match one of the registered callback URLs (up to 10). Add the missing one in the app settings.",
      sourceIds: ["s3"],
    },
  ],
  scopes: [
    { scope: "read:user, user:email", tier: "basic", note: "Profile + email. Enough for identity." },
    { scope: "repo", tier: "sensitive", note: "Full read/write to all private repos. Consider a GitHub App instead." },
    { scope: "read:org", tier: "basic", note: "Read org membership, teams." },
    { scope: "workflow", tier: "sensitive", note: "Modify GitHub Actions workflow files." },
  ],
  handoff: {
    agentCan: [
      "Compare OAuth App vs GitHub App for your use case",
      "Fill in and submit the registration form in a signed-in browser",
      "Run the authorize → token → /user round-trip and report the result",
      "Draft the org-admin approval instructions for your customers",
    ],
    youMust: [
      "Own the GitHub account/org that owns the app",
      "Generate and store the client secret",
      "Decide the scopes/permissions you'll ask customers to grant",
    ],
  },
  uncertainties: [
    "Whether a given customer org has OAuth app access restrictions on is only known per-customer.",
  ],
  verification: {
    checkedAt: "2026-12-04",
    method: "Hands-on: registered a test OAuth App in a signed-in browser (no secret generated), then probed the authorize/token endpoints with its client ID; plus reading GitHub Docs.",
    findings: [
      { claim: "No review is needed to register an OAuth App", result: "confirmed", note: "Tested 2026-12-04: registered an OAuth App in a signed-in browser; client ID issued instantly, no review step, Marketplace listing offered as optional." },
      { claim: "OAuth App tokens don't expire", result: "corrected", note: "Tested: the registration form has 'Expire user access tokens' ticked by default (issues a refresh_token). Our draft said OAuth App tokens never expire." },
      { claim: "Authorize endpoint is live", result: "confirmed", note: "Probe: GET /login/oauth/authorize without client_id → 302 within github.com." },
      { claim: "OAuth Apps allow only one callback URL", result: "corrected", note: "Our first draft said one. GitHub Docs now say 'You can enter up to 10 callback URLs.' Redirect, step and blocker text fixed." },
      { claim: "Org access restrictions are on by default", result: "confirmed", note: "'When you create a new organization, OAuth app access restrictions are enabled by default.'" },
      { claim: "PKCE support", result: "confirmed", note: "Authorize parameters include code_challenge; only S256, 'plain' is not supported." },
      { claim: "Token endpoint is live", result: "confirmed", note: "Anonymous probe was inconclusive (404 for unknown client). With the test app's real client_id and no secret, it returned 200 {error: incorrect_client_credentials}, so the endpoint is live." },
    ],
  },
  sources: [
    { id: "s1", title: "Creating an OAuth app", url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app", kind: "official" },
    { id: "s2", title: "Differences between GitHub Apps and OAuth apps", url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps", kind: "official" },
    { id: "s3", title: "Authorizing OAuth apps", url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps", kind: "official" },
    { id: "s4", title: "About OAuth app access restrictions", url: "https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions", kind: "official" },
    { id: "s5", title: "About GitHub Marketplace for apps", url: "https://docs.github.com/en/apps/github-marketplace/github-marketplace-overview/about-github-marketplace-for-apps", kind: "official" },
    { id: "s6", title: "Rate limits for the REST API", url: "https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api", kind: "official" },
    { id: "s7", title: "Refreshing user access tokens (GitHub Apps)", url: "https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/refreshing-user-access-tokens", kind: "official" },
  ],
};
