import type { Guide } from "../types";
import { github } from "./github";
import { slack } from "./slack";
import { hubspot } from "./hubspot";
import { salesforce } from "./salesforce";
import { gmail } from "./gmail";
import { linkedin } from "./linkedin";

/** Curated guides, ordered easiest → hardest so the library reads as a spectrum. */
export const GUIDES: Guide[] = [github, slack, hubspot, salesforce, gmail, linkedin];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
