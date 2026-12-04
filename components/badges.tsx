import { DIFFICULTY_META, EVIDENCE_META, OWNER_META, type Difficulty, type EvidenceKind, type Owner } from "@/lib/types";

const DIFF_CLS: Record<Difficulty, string> = {
  "self-serve": "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "light-review": "bg-sky-50 text-sky-800 ring-sky-200",
  "formal-review": "bg-amber-50 text-amber-900 ring-amber-200",
  gated: "bg-rose-50 text-rose-800 ring-rose-200",
};
const DIFF_DOT: Record<Difficulty, string> = {
  "self-serve": "bg-emerald-500",
  "light-review": "bg-sky-500",
  "formal-review": "bg-amber-500",
  gated: "bg-rose-500",
};

export function DifficultyBadge({ d, size = "sm" }: { d: Difficulty; size?: "sm" | "lg" }) {
  return (
    <span
      title={DIFFICULTY_META[d].blurb}
      className={`inline-flex items-center gap-1.5 rounded-full ring-1 ring-inset font-medium ${DIFF_CLS[d]} ${
        size === "lg" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DIFF_DOT[d]}`} />
      {DIFFICULTY_META[d].label}
    </span>
  );
}

/** Four-segment meter: how far along the self-serve → gated spectrum. */
export function DifficultyMeter({ d }: { d: Difficulty }) {
  const rank = DIFFICULTY_META[d].rank;
  return (
    <div className="flex gap-1" aria-label={`Difficulty ${rank} of 4`}>
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={`h-1.5 w-8 rounded-full ${i <= rank ? DIFF_DOT[d] : "bg-zinc-200"}`} />
      ))}
    </div>
  );
}

const EV_CLS: Record<EvidenceKind, string> = {
  tested: "bg-emerald-600 text-white",
  probed: "bg-teal-100 text-teal-900",
  documented: "bg-zinc-100 text-zinc-700",
  reported: "bg-amber-100 text-amber-900",
  inferred: "bg-white text-zinc-500 ring-1 ring-inset ring-dashed ring-zinc-300",
};

export function EvidenceTag({ e }: { e: EvidenceKind }) {
  return (
    <span
      title={EVIDENCE_META[e].blurb}
      className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${EV_CLS[e]}`}
    >
      {EVIDENCE_META[e].label}
    </span>
  );
}

const OWNER_CLS: Record<Owner, string> = {
  agent: "bg-violet-50 text-violet-800 ring-violet-200",
  you: "bg-zinc-900 text-white ring-zinc-900",
  provider: "bg-orange-50 text-orange-800 ring-orange-200",
};

export function OwnerTag({ o }: { o: Owner }) {
  return (
    <span
      title={OWNER_META[o].blurb}
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${OWNER_CLS[o]}`}
    >
      {o === "agent" ? "🤖 " : o === "provider" ? "⏳ " : ""}
      {OWNER_META[o].label}
    </span>
  );
}
