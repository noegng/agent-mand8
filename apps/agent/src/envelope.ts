// Message HCS d'une justification (docs/interfaces.md, « Messages HCS ») : {"type":"rationale","v":1,...}.
// Pur et sans dépendance : testé en CI. Le lecteur du vérificateur (et scripts/lib.mjs) décode chaque message
// du mirror comme un JSON entier et ne recolle pas les fragments : le message doit tenir dans un seul fragment.

import type { VoteRationale } from "../../../packages/types/src/index.ts";

/** Taille d'un fragment de message HCS. Au-delà, le SDK découpe le message en plusieurs fragments. */
export const HCS_CHUNK_BYTES = 1024;

const ELLIPSIS = "…";
const bytes = (s: string) => new TextEncoder().encode(s).length;
const encode = (draft: Omit<VoteRationale, "published">) => JSON.stringify({ type: "rationale", v: 1, ...draft });

/** Enveloppe JSON de la justification, explication tronquée si besoin pour tenir dans un fragment. */
export function rationaleMessage(draft: Omit<VoteRationale, "published">): string {
  const whole = encode(draft);
  if (bytes(whole) <= HCS_CHUNK_BYTES) return whole;

  // Recherche du plus long préfixe d'explication qui tient (en caractères, mesuré en octets UTF-8).
  const chars = Array.from(draft.explanation);
  let lo = 0, hi = chars.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = encode({ ...draft, explanation: chars.slice(0, mid).join("") + ELLIPSIS });
    if (bytes(candidate) <= HCS_CHUNK_BYTES) lo = mid; else hi = mid - 1;
  }
  return encode({ ...draft, explanation: chars.slice(0, lo).join("") + ELLIPSIS });
}
