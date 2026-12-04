"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { decompressFromEncodedURIComponent } from "lz-string";
import GuideView from "@/components/GuideView";
import type { Guide } from "@/lib/types";

/**
 * Agent-generated guides are shared without a database: the whole guide is
 * compressed into the URL fragment. The fragment never reaches the server, so
 * sharing needs no storage and leaks nothing to us.
 */
export default function SharedGuidePage() {
  const [guide, setGuide] = useState<Guide | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    try {
      const raw = decompressFromEncodedURIComponent(window.location.hash.slice(1));
      const g = raw ? (JSON.parse(raw) as Guide) : null;
      if (!g?.verdict || !g?.steps) throw new Error("bad");
      setGuide(g);
    } catch {
      setError(true);
    }
  }, []);

  if (error)
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="text-xl font-semibold">This share link is incomplete</h1>
        <p className="mt-2 text-zinc-600">The guide is stored in the link itself, so it may have been cut off when copied.</p>
        <Link href="/" className="mt-6 inline-block text-violet-700 hover:underline">
          Back to the library
        </Link>
      </div>
    );
  if (!guide) return <div className="py-24 text-center text-zinc-500">Loading guide…</div>;
  return <GuideView guide={guide} shareable />;
}
