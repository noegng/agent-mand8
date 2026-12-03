// Choix des pièces d'un vote parmi les messages HCS déjà lus (mêmes conventions que le vérificateur,
// docs/interfaces.md). Pur et sans dépendance : testé en CI. La lecture du mirror est dans adapters/mirror.ts.

import type { HcsRef, Mandate, TreasuryReport, VoteRationale } from "../../../packages/types/src/index.ts";
import { mandateAtSnapshot } from "../../verifier/src/verify.ts";

/** Message HCS décodé : l'enveloppe {"type", "v", ...} plus `published`, reconstruit depuis le mirror. */
export type TopicMessage = { type: string; v: number; published: HcsRef; [field: string]: unknown };

function strip<T>(message: TopicMessage): T {
  const { type: _type, v: _v, ...rest } = message;
  return rest as T;
}
const consensusSecond = (ref: HcsRef) => ref.consensusTimestamp.split(".")[0]!;
const sameAddress = (a: unknown, b: string) => typeof a === "string" && a.toLowerCase() === b.toLowerCase();

/** Mandat en vigueur : le dernier publié strictement avant la seconde du snapshot, pour cette adresse. */
export function currentMandate(messages: TopicMessage[], delegate: string, snapshotSeconds: string): Mandate | null {
  const mandates = messages.filter(m => m.type === "mandate" && sameAddress(m.delegate, delegate)).map(m => strip<Mandate>(m));
  return mandateAtSnapshot(mandates, snapshotSeconds);
}

/** Rapport : le dernier dont le consensus précède strictement le snapshot ; asOf = seconde de ce consensus. */
export function latestReport(messages: TopicMessage[], snapshotSeconds: string): TreasuryReport | null {
  const found = messages
    .filter(m => m.type === "report" && BigInt(consensusSecond(m.published)) < BigInt(snapshotSeconds))
    .at(-1);
  if (!found) return null;
  const { published, ...report } = strip<TreasuryReport & { published: HcsRef }>(found);
  return { ...report, asOf: consensusSecond(published) };
}

/** Justification déjà publiée par ce délégué pour ce scrutin (reprise après crash). */
export function ownRationale(messages: TopicMessage[], governor: string, proposalId: string, delegate: string): VoteRationale | null {
  const found = messages.findLast(m => m.type === "rationale" && sameAddress(m.governor, governor)
    && m.proposalId === proposalId && sameAddress(m.delegate, delegate));
  return found ? strip<VoteRationale>(found) : null;
}
