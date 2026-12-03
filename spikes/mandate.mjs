// Scénario local. Les deux votes représentent des événements VoteCast de test.
import assert from "node:assert/strict";

const proposal = { treasury: 100_000n, allocation: 30_000n, monthlyCosts: 10_000n };
const mandates = [
  { delegate: "Réserve", minimumMonths: 9n },
  { delegate: "Croissance", minimumMonths: 6n },
];

function expectedVote(mandate, facts) {
  if (facts.monthlyCosts == null || facts.monthlyCosts <= 0n) return "abstention";
  const remaining = facts.treasury - facts.allocation;
  return remaining >= mandate.minimumMonths * facts.monthlyCosts ? "pour" : "contre";
}

function audit(mandate, facts, recordedVote) {
  const expected = expectedVote(mandate, facts);
  return { attendu: expected, enregistré: recordedVote, fidèle: expected === recordedVote };
}

for (const [index, vote] of ["contre", "pour"].entries()) {
  const mandate = mandates[index];
  const result = audit(mandate, proposal, vote);
  assert.equal(result.fidèle, true);
  console.log(mandate.delegate, result);
}
const breach = audit(mandates[0], proposal, "pour");
assert.equal(breach.fidèle, false);
console.log("Vote divergent injecté", breach);
assert.equal(expectedVote(mandates[0], { ...proposal, allocation: 10_000n }), "pour");
assert.equal(expectedVote(mandates[0], { ...proposal, monthlyCosts: null }), "abstention");
