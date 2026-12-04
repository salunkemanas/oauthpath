// The Guide is the core product object. Curated guides (lib/guides/*) and
// agent-generated guides (lib/agent/*) share this exact shape, so one renderer,
// one Markdown exporter and one share link format serve both.

/** How hard it is to get an OAuth app usable by real customers (not just you). */
export type Difficulty =
  | "self-serve" // create it and ship it; no provider review for normal use
  | "light-review" // self-serve to build, a light check/listing step before scale
  | "formal-review" // a formal provider review (security, policy, video) gates production
  | "gated"; // access needs a partner program / business approval; may be refused

/** Who does a step. "agent" = an AI agent with browser/API access could do it for you. */
export type Owner = "agent" | "you" | "provider";

/**
 * How we know a claim. Ordered strongest → weakest.
 * tested     – we performed it ourselves (screenshots/notes in verification log)
 * probed     – an automated live HTTP check (e.g. endpoint answered, discovery doc found)
 * documented – stated in the provider's own docs/changelog/support pages
 * reported   – third-party or community sources (forums, blog posts, assessor sites)
 * inferred   – our reasoning from the above; treat as a hypothesis
 */
export type EvidenceKind = "tested" | "probed" | "documented" | "reported" | "inferred";

export interface Source {
  id: string; // short id referenced by claims, e.g. "s1"
  title: string;
  url: string;
  kind: "official" | "community" | "third-party";
}

export interface Claim {
  text: string;
  evidence: EvidenceKind;
  sourceIds: string[];
}

export interface Step {
  title: string;
  phase: "prepare" | "build" | "test" | "review" | "launch";
  owner: Owner;
  effort: string; // hands-on time, e.g. "10 min"
  wait?: string; // calendar wait, e.g. "3–5 business days"
  details: string[];
  agentNote?: string; // what an agent can do here / where it must stop
  evidence: EvidenceKind;
  sourceIds: string[];
}

export interface Blocker {
  title: string;
  symptom: string; // what the developer sees
  whatToDo: string;
  sourceIds: string[];
}

export interface ScopeNote {
  scope: string;
  tier: "basic" | "sensitive" | "restricted" | "gated";
  note: string;
}

export interface VerificationFinding {
  claim: string;
  result: "confirmed" | "corrected" | "unverified";
  note: string;
}

export interface Guide {
  slug: string;
  name: string;
  website: string;
  category: string;
  origin: "curated" | "agent";
  model?: string; // for agent guides
  generatedAt: string; // ISO date
  verdict: {
    difficulty: Difficulty;
    headline: string; // one line a developer can repeat to their PM
    summary: string; // 2–4 sentences
    confidence: "high" | "medium" | "low";
  };
  timeline: {
    handsOn: string; // total hands-on effort
    firstConnection: string; // time until you can connect your own test account
    approvalWait: string; // calendar wait imposed by the provider
    production: string; // realistic time until arbitrary customers can connect
    notes?: string;
  };
  oauth: {
    consoleUrl: string;
    docsUrl: string;
    authorizeUrl?: string;
    tokenUrl?: string;
    flows: string; // e.g. "Authorization code (+PKCE)"
    tokens: string; // lifetimes + refresh behaviour
    redirectRules: string;
  };
  requirements: Claim[];
  steps: Step[];
  gotchas: Claim[];
  blockers: Blocker[];
  scopes: ScopeNote[];
  handoff: { agentCan: string[]; youMust: string[] };
  askProvider?: { channel: string; questions: string[] };
  uncertainties: string[];
  verification?: { checkedAt: string; method: string; findings: VerificationFinding[] };
  sources: Source[];
}

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; rank: number; blurb: string; color: string }
> = {
  "self-serve": {
    label: "Self-serve",
    rank: 1,
    blurb: "Create the app and ship. No provider review for normal use.",
    color: "emerald",
  },
  "light-review": {
    label: "Light review",
    rank: 2,
    blurb: "Build freely; a listing or light check stands between you and scale.",
    color: "sky",
  },
  "formal-review": {
    label: "Formal review",
    rank: 3,
    blurb: "A provider review (policy, security, demo) gates production users.",
    color: "amber",
  },
  gated: {
    label: "Gated",
    rank: 4,
    blurb: "Needs partner/business approval. Can be slow or refused.",
    color: "rose",
  },
};

export const EVIDENCE_META: Record<EvidenceKind, { label: string; blurb: string }> = {
  tested: { label: "Tested", blurb: "We did this ourselves." },
  probed: { label: "Probed", blurb: "Automated live HTTP check." },
  documented: { label: "Documented", blurb: "Provider's own docs say so." },
  reported: { label: "Reported", blurb: "Community / third-party sources." },
  inferred: { label: "Inferred", blurb: "Our reasoning. Treat as a hypothesis." },
};

export const OWNER_META: Record<Owner, { label: string; blurb: string }> = {
  agent: { label: "Agent can do", blurb: "An AI agent with browser/API access can do this." },
  you: { label: "You", blurb: "Needs your identity, judgment, legal or payment authority." },
  provider: { label: "Provider", blurb: "Out of your hands: you wait on the provider." },
};
