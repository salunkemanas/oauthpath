// JSON Schema the writer model must fill. It mirrors lib/types.ts Guide minus the
// fields we set ourselves (slug, origin, model, generatedAt, verification).
// Every property is required (structured-output engines want that); "optional"
// values come back as "" and are normalised away in normalize.ts.

const str = { type: "string" } as const;
const strArr = { type: "array", items: str } as const;
const evidence = { type: "string", enum: ["probed", "documented", "reported", "inferred"] } as const;

const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

const claim = obj({ text: str, evidence, sourceIds: strArr });

export const GUIDE_JSON_SCHEMA = obj({
  name: str,
  website: str,
  category: str,
  verdict: obj({
    difficulty: { type: "string", enum: ["self-serve", "light-review", "formal-review", "gated"] },
    headline: str,
    summary: str,
    confidence: { type: "string", enum: ["high", "medium", "low"] },
  }),
  timeline: obj({ handsOn: str, firstConnection: str, approvalWait: str, production: str, notes: str }),
  oauth: obj({ consoleUrl: str, docsUrl: str, authorizeUrl: str, tokenUrl: str, flows: str, tokens: str, redirectRules: str }),
  requirements: { type: "array", items: claim },
  steps: {
    type: "array",
    items: obj({
      title: str,
      phase: { type: "string", enum: ["prepare", "build", "test", "review", "launch"] },
      owner: { type: "string", enum: ["agent", "you", "provider"] },
      effort: str,
      wait: str,
      details: strArr,
      agentNote: str,
      evidence,
      sourceIds: strArr,
    }),
  },
  gotchas: { type: "array", items: claim },
  blockers: { type: "array", items: obj({ title: str, symptom: str, whatToDo: str, sourceIds: strArr }) },
  scopes: {
    type: "array",
    items: obj({ scope: str, tier: { type: "string", enum: ["basic", "sensitive", "restricted", "gated"] }, note: str }),
  },
  handoff: obj({ agentCan: strArr, youMust: strArr }),
  askProvider: obj({ channel: str, questions: strArr }),
  uncertainties: strArr,
  sources: {
    type: "array",
    items: obj({ id: str, title: str, url: str, kind: { type: "string", enum: ["official", "community", "third-party"] } }),
  },
});
