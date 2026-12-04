import Link from "next/link";
import { EVIDENCE_META, OWNER_META, type EvidenceKind, type Owner } from "@/lib/types";
import { EvidenceTag, OwnerTag } from "@/components/badges";

export const metadata = { title: "Method · OAuthPath" };

export default function MethodPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 text-[15px] leading-relaxed text-zinc-700">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">How OAuthPath works</h1>

      <h2 className="mt-10 text-lg font-semibold text-zinc-900">The problem</h2>
      <p className="mt-2">
        When an AI agent acts in a user&apos;s Gmail, Slack or Salesforce, the user grants access to an <em>OAuth app</em>. That&apos;s a
        client registered with the provider that names who is asking and what they want. Platforms like Composio offer shared
        &ldquo;managed&rdquo; apps for some providers, but a serious product usually needs its own: your name on the consent screen, your
        rate limits, your compliance story, and many providers have no managed option at all.
      </p>
      <p className="mt-2">
        Registering the client is usually easy. What developers can&apos;t predict is everything after it: verification, marketplace
        reviews, partner programs, install caps, admin approval in customer orgs, and token rules that only show up in production. Each
        guide answers four questions: <strong>how hard is it</strong>, <strong>how long will it take</strong> (hands-on vs. waiting on
        the provider), <strong>what could block us</strong>, and <strong>what can an agent do vs. what must I do</strong>.
      </p>

      <h2 className="mt-10 text-lg font-semibold text-zinc-900">Difficulty means &ldquo;how far from real customers&rdquo;</h2>
      <p className="mt-2">
        We rate the path to letting <em>arbitrary customers</em> connect, not the path to a working demo. Almost every provider lets you
        connect your own account within an hour. The spread is in what comes after.
      </p>

      <h2 className="mt-10 text-lg font-semibold text-zinc-900">Every claim says how we know it</h2>
      <ul className="mt-3 space-y-2">
        {(Object.keys(EVIDENCE_META) as EvidenceKind[]).map((k) => (
          <li key={k} className="flex items-center gap-3">
            <EvidenceTag e={k} />
            <span>{EVIDENCE_META[k].blurb}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3">
        Timelines are the least certain part of any guide: providers rarely publish review SLAs. Where a number is our estimate, the guide
        says so.
      </p>

      <h2 className="mt-10 text-lg font-semibold text-zinc-900">Who does each step</h2>
      <ul className="mt-3 space-y-2">
        {(Object.keys(OWNER_META) as Owner[]).map((k) => (
          <li key={k} className="flex items-center gap-3">
            <OwnerTag o={k} />
            <span>{OWNER_META[k].blurb}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3">
        Agents stop at: generating or handling client secrets, accepting legal terms, verifying domain ownership, paying, and submitting
        anything for review in your name.
      </p>

      <h2 className="mt-10 text-lg font-semibold text-zinc-900">Live generation</h2>
      <p className="mt-2">
        For apps outside the library, an agent (1) researches the provider&apos;s developer docs, changelog and community reports with web
        search, (2) <strong>probes</strong> the OAuth endpoints and OIDC discovery documents it found, with real HTTP requests from our
        server, and (3) writes the guide against the same schema as the curated ones, citing sources and marking uncertainty. You bring
        your own API key (Anthropic or Gemini). It&apos;s used for that one request and never stored.
      </p>
      <p className="mt-8">
        <Link href="/" className="text-violet-700 hover:underline">
          ← Back to the library
        </Link>
      </p>
    </div>
  );
}
