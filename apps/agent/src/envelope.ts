// Message HCS d'une justification (docs/interfaces.md, « Messages HCS ») : {"type":"rationale","v":1,...}.
// Pur et sans dépendance : testé en CI. Les lecteurs recollent les messages découpés (#20, #21), mais
// l'explication reste sous 500 octets : avec les ~420 octets fixes (Governor, proposalId, adresse,
// mandat), la justification tient dans un seul fragment, moins cher et lisible d'un coup sur HashScan.

import type { VoteRationale } from "../../../packages/types/src/index.ts";

/** Taille maximale de l'explication, en octets UTF-8 (convenue avec Dev A, 4 déc.). */
export const EXPLANATION_MAX_BYTES = 500;

const ELLIPSIS = "…";
const encoder = new TextEncoder();
const bytes = (s: string) => encoder.encode(s).length;

/** Plus long préfixe (en caractères entiers) qui, suivi de « … », tient dans la limite. */
export function fitExplanation(explanation: string): string {
  if (bytes(explanation) <= EXPLANATION_MAX_BYTES) return explanation;
  let out = "";
  for (const char of explanation) {
    if (bytes(out + char + ELLIPSIS) > EXPLANATION_MAX_BYTES) break;
    out += char;
  }
  return out + ELLIPSIS;
}

/** Enveloppe JSON de la justification, explication tronquée si besoin. */
export function rationaleMessage(draft: Omit<VoteRationale, "published">): string {
  return JSON.stringify({ type: "rationale", v: 1, ...draft, explanation: fitExplanation(draft.explanation) });
}
