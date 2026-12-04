import { test } from "node:test";
import assert from "node:assert/strict";
import scenario from "../../types/fixtures/local.json" with { type: "json" };
import type { LocalScenario, Mandate, Proposal, TreasuryReport } from "../../types/src/index.ts";
import { expectedVote, guardVote, toSupport, REPORT_VALIDITY_SECONDS } from "../src/index.ts";

// Scénario partagé (packages/types/fixtures/local.json) : engager 30 000 des 100 000 jetons,
// dépenses mensuelles 10 000, donc 7 mois de réserve restants. Mandats à 9 mois (a) et 6 mois (b).
const local = scenario as LocalScenario;
const proposal: Proposal = local.proposal;
const report: TreasuryReport = local.report;
const [reserve, growth] = local.mandates as [Mandate, Mandate];
const DAY = 86_400;
const snapshot = Number(proposal.snapshotSeconds);

test("vote contre quand la réserve restante passe sous le seuil du mandat", () => {
  const result = expectedVote(reserve, proposal, report);
  assert.equal(result.vote, "against");
  assert.equal(result.clause, "minimum-reserve");
});

test("vote pour quand la réserve restante couvre le seuil du mandat", () => {
  const result = expectedVote(growth, proposal, report);
  assert.equal(result.vote, "for");
  assert.equal(result.clause, "minimum-reserve");
});

test("vote pour quand la réserve restante est exactement au seuil", () => {
  assert.equal(expectedVote({ ...reserve, minimumMonths: 7 }, proposal, report).vote, "for");
});

test("retrouve le vote attendu de chaque verdict de la fixture partagée", () => {
  for (const verdict of local.verdicts) {
    if (verdict.status === "pending") continue;
    const mandate = local.mandates.find((m) => m.delegate === verdict.recorded.delegate)!;
    assert.equal(expectedVote(mandate, proposal, report).vote, verdict.expected);
  }
});

test("abstention quand l'action de la proposition n'a pas été reconnue", () => {
  const result = expectedVote(growth, null, report);
  assert.equal(result.vote, "abstain");
  assert.equal(result.clause, "unknown-action");
});

test("abstention quand le décodage marque l'action inconnue (destinataire non autorisé, autre fonction)", () => {
  // Même une allocation qui respecterait le mandat : un transfert vers un inconnu n'est pas l'action prévue.
  const result = expectedVote(growth, { ...proposal, asset: "unknown" }, report);
  assert.equal(result.vote, "abstain");
  assert.equal(result.clause, "unknown-action");
});

test("abstention quand aucun rapport de trésorerie n'est disponible", () => {
  const result = expectedVote(growth, proposal, null);
  assert.equal(result.vote, "abstain");
  assert.equal(result.clause, "missing-report");
});

test("abstention quand le rapport porte sur un autre actif que l'allocation", () => {
  const other = { ...report, asset: "0x00000000000000000000000000000000000000ff" };
  const result = expectedVote(growth, proposal, other);
  assert.equal(result.vote, "abstain");
  assert.equal(result.clause, "asset-mismatch");
});

test("abstention quand le rapport a plus de 30 jours au snapshot", () => {
  const old = { ...report, asOf: String(snapshot - REPORT_VALIDITY_SECONDS - 1) };
  const result = expectedVote(growth, proposal, old);
  assert.equal(result.vote, "abstain");
  assert.equal(result.clause, "stale-report");
});

test("le rapport reste valable à exactement 30 jours du snapshot", () => {
  assert.equal(REPORT_VALIDITY_SECONDS, 30 * DAY);
  const limit = { ...report, asOf: String(snapshot - REPORT_VALIDITY_SECONDS) };
  assert.equal(expectedVote(growth, proposal, limit).vote, "for");
});

test("abstention quand les dépenses mensuelles du rapport ne sont pas positives", () => {
  const result = expectedVote(reserve, proposal, { ...report, monthlyCosts: "0" });
  assert.equal(result.vote, "abstain");
  assert.equal(result.clause, "invalid-report");
});

test("le garde-fou laisse signer quand le vote du modèle suit la règle", () => {
  const decision = expectedVote(growth, proposal, report);
  assert.deepEqual(guardVote("for", decision), { allowed: true, vote: "for" });
});

test("le garde-fou bloque la signature quand le vote du modèle contredit la règle", () => {
  const decision = expectedVote(reserve, proposal, report);
  const result = guardVote("for", decision);
  assert.equal(result.allowed, false);
  assert.match(result.allowed ? "" : result.reason, /minimum-reserve/);
});

test("toSupport suit l'énumération du Governor OpenZeppelin (0 contre, 1 pour, 2 abstention)", () => {
  assert.deepEqual([toSupport("against"), toSupport("for"), toSupport("abstain")], [0, 1, 2]);
});

test("abstention quand le rapport est daté de la seconde du snapshot ou après", () => {
  for (const asOf of [proposal.snapshotSeconds, String(snapshot + 60)]) {
    const result = expectedVote(growth, proposal, { ...report, asOf });
    assert.equal(result.vote, "abstain", `asOf=${asOf}`);
    assert.equal(result.clause, "report-after-snapshot");
  }
});

test("le rapport daté de la seconde qui précède le snapshot reste valable", () => {
  assert.equal(expectedVote(growth, proposal, { ...report, asOf: String(snapshot - 1) }).vote, "for");
});

test("les clauses de la fixture partagée sont celles que calcule la règle", () => {
  for (const verdict of local.verdicts) {
    if (verdict.status === "pending") continue;
    const mandate = local.mandates.find((m) => m.delegate === verdict.recorded.delegate)!;
    assert.equal(verdict.clause, expectedVote(mandate, proposal, report).clause);
  }
});

test("l'exemple divergent de la fixture contredit bien la règle", () => {
  const example = local.divergentExample;
  assert.equal(example.status, "divergent");
  if (example.status === "pending") return;
  const mandate = local.mandates.find((m) => m.delegate === example.recorded.delegate)!;
  const decision = expectedVote(mandate, proposal, report);
  assert.equal(example.expected, decision.vote);
  assert.notEqual(example.recorded.vote, decision.vote);
});
