import type { Guide } from "../types";
import type { ProbeResult } from "./probe";

/** Events streamed to the browser as NDJSON while the agent works. */
export type AgentEvent =
  | { type: "phase"; phase: "research" | "probe" | "write" | "done"; message: string }
  | { type: "search"; query: string }
  | { type: "read"; url: string; title?: string }
  | { type: "note"; text: string } // streamed research text (dossier)
  | { type: "probe"; result: ProbeResult }
  | { type: "guide"; guide: Guide }
  | { type: "error"; message: string };

export type Emit = (e: AgentEvent) => void;
