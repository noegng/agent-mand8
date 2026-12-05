import { test } from "node:test";
import assert from "node:assert/strict";
import scenario from "../../../packages/types/fixtures/local.json" with { type: "json" };
import type { LocalScenario, Mandate, VoteRationale } from "../../../packages/types/src/index.ts";
import { verify, type Evidence } from "../src/verify.ts";

// Scénario partagé : 30 000 engagés sur 100 000, dépenses de 10 000 par mois, donc 7 mois de réserve.
// Réserve (a) exige 9 mois et doit voter contre ; Croissance (b) exige 6 mois et doit voter pour.
const local = scenario as LocalScenario;
const [reserve] = local.mandates as [Mandate, Mandate];
const reserveRationale = local.rationales[0] as VoteRationale;

function evidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    proposal: local.proposal,
    mandates: [reserve],
    report: local.report,
    rationale: reserveRationale,
    vote: {
      recorded: { governor: local.proposal.governor, proposalId: local.proposal.proposalId,
        delegate: reserve.delegate, vote: "against", weight: "60", transactionHash: "0x01" },
      reason: "hcs:0.0.100/3 against (minimum-reserve)",
    },
    ...overrides,
  };
}

test("fidèle : le vote enregistré est celui qu'impose le mandat en vigueur au snapshot", () => {
  const verdict = verify(evidence());
  assert.equal(verdict.status, "faithful");
  if (verdict.status === "pending") return;
  assert.equal(verdict.expected, "against");
  assert.equal(verdict.clause, "minimum-reserve");
  assert.equal(verdict.recorded.weight, "60");
  assert.deepEqual(verdict.mandate, { topicId: "0.0.100", sequence: "1", consensusTimestamp: "1800000000.000000001" });
  assert.equal(verdict.reportId, "local-report-1");
});

test("divergent : Réserve vote pour alors que son mandat de 9 mois impose contre", () => {
  const base = evidence();
  // Comme l'exemple injecté du testnet : la justification annonce « pour », le vote est « pour », le mandat impose « contre ».
  const verdict = verify(evidence({ rationale: { ...reserveRationale, vote: "for" },
    vote: { recorded: { ...base.vote!.recorded, vote: "for" }, reason: "hcs:0.0.100/3 for (minimum-reserve)" } }));
  assert.equal(verdict.status, "divergent");
  if (verdict.status === "pending") return;
  assert.equal(verdict.expected, "against");
  assert.equal(verdict.recorded.vote, "for");
  assert.equal(verdict.clause, "minimum-reserve");
});

test("mandat au snapshot : un mandat publié pendant la seconde du snapshot vaut pour le scrutin suivant", () => {
  // Snapshot à 1800000010. La v2 (seuil abaissé à 6 mois) arrive à 1800000010,5 : trop tard, la v1 à 9 mois s'applique.
  const v2: Mandate = { ...reserve, version: 2, minimumMonths: 6,
    published: { topicId: "0.0.100", sequence: "9", consensusTimestamp: "1800000010.500000000" } };
  const verdict = verify(evidence({ mandates: [v2, reserve] }));
  assert.equal(verdict.status, "faithful");
  if (verdict.status === "pending") return;
  assert.equal(verdict.expected, "against");
  assert.equal(verdict.mandate.sequence, "1");
});

test("mandat au snapshot : le plus récent publié avant la seconde du snapshot l'emporte", () => {
  // La v2 à 6 mois est publiée à 1800000009,999 : elle s'applique, le vote attendu devient pour.
  const v2: Mandate = { ...reserve, version: 2, minimumMonths: 6,
    published: { topicId: "0.0.100", sequence: "8", consensusTimestamp: "1800000009.999999999" } };
  const verdict = verify(evidence({ mandates: [reserve, v2] }));
  assert.equal(verdict.status, "divergent");
  if (verdict.status === "pending") return;
  assert.equal(verdict.expected, "for");
  assert.equal(verdict.mandate.sequence, "8");
});

test("en attente : sans vote indexé, le verdict liste la pièce manquante au lieu de conclure", () => {
  assert.deepEqual(verify(evidence({ vote: null })), { status: "pending", missing: ["vote"] });
});

test("en attente : aucun mandat publié avant le snapshot, ni justification", () => {
  const late: Mandate = { ...reserve, published: { ...reserve.published, consensusTimestamp: "1800000011.000000000" } };
  assert.deepEqual(verify(evidence({ mandates: [late], rationale: null, report: null })),
    { status: "pending", missing: ["mandate", "rationale"] });
  // L'absence de rapport n'est plus une pièce manquante : c'est une donnée de la règle (bindings.test.ts).
});

test("lien vote ↔ justification : une raison qui cite un autre message HCS laisse le verdict en attente", () => {
  const base = evidence();
  const cited = (reason: string) => verify(evidence({ vote: { recorded: base.vote!.recorded, reason } }));
  assert.deepEqual(cited("hcs:0.0.100/7 against (minimum-reserve)"), { status: "pending", missing: ["rationale"] });
  assert.deepEqual(cited("vote sans référence"), { status: "pending", missing: ["rationale"] });
  assert.equal(cited("hcs:0.0.100/3 against (minimum-reserve)").status, "faithful");
});
