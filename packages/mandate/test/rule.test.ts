import { test } from "node:test";
import assert from "node:assert/strict";
import { expectedVote, guardVote, toSupport } from "../src/index.ts";

// Scénario de la démo (docs/demo-flow.md) : engager 30 000 des 100 000 jetons,
// dépenses mensuelles 10 000, donc 7 mois de réserve restants.
const DAY = 86_400;
const at = 1_765_000_000;
const allocation = { kind: "allocation", target: "0x00000000000000000000000000000000000000aa", amount: 30_000n } as const;
const report = { treasury: 100_000n, monthlyCosts: 10_000n, asOf: at - DAY, source: "fixture:treasury-2026-12" };
const reserve = { delegate: "Réserve", version: 1, minimumReserveMonths: 9n, maxReportAgeDays: 7 };
const growth = { delegate: "Croissance", version: 1, minimumReserveMonths: 6n, maxReportAgeDays: 7 };

test("vote contre quand la réserve restante passe sous le seuil du mandat", () => {
  const result = expectedVote(reserve, allocation, report, at);
  assert.equal(result.vote, "against");
  assert.equal(result.clause, "minimum-reserve");
});

test("vote pour quand la réserve restante couvre le seuil du mandat", () => {
  const result = expectedVote(growth, allocation, report, at);
  assert.equal(result.vote, "for");
  assert.equal(result.clause, "minimum-reserve");
});

test("vote pour quand la réserve restante est exactement au seuil", () => {
  const sevenMonths = { ...reserve, minimumReserveMonths: 7n };
  assert.equal(expectedVote(sevenMonths, allocation, report, at).vote, "for");
});

test("abstention quand l'action de la proposition n'est pas reconnue", () => {
  const result = expectedVote(growth, { kind: "unknown", target: "0x00000000000000000000000000000000000000bb" }, report, at);
  assert.equal(result.vote, "abstain");
  assert.equal(result.clause, "unknown-action");
});

test("abstention quand aucun rapport de trésorerie n'est disponible", () => {
  const result = expectedVote(growth, allocation, null, at);
  assert.equal(result.vote, "abstain");
  assert.equal(result.clause, "missing-report");
});

test("abstention quand le rapport dépasse l'âge maximal fixé par le mandat", () => {
  const old = { ...report, asOf: at - 8 * DAY };
  const result = expectedVote(growth, allocation, old, at);
  assert.equal(result.vote, "abstain");
  assert.equal(result.clause, "stale-report");
});

test("le rapport reste valable à exactement l'âge maximal", () => {
  const limit = { ...report, asOf: at - 7 * DAY };
  assert.equal(expectedVote(growth, allocation, limit, at).vote, "for");
});

test("abstention quand les dépenses mensuelles du rapport ne sont pas positives", () => {
  const result = expectedVote(reserve, allocation, { ...report, monthlyCosts: 0n }, at);
  assert.equal(result.vote, "abstain");
  assert.equal(result.clause, "invalid-report");
});

test("le garde-fou laisse signer quand le vote du modèle suit la règle", () => {
  const decision = expectedVote(growth, allocation, report, at);
  assert.deepEqual(guardVote("for", decision), { allowed: true, vote: "for" });
});

test("le garde-fou bloque la signature quand le vote du modèle contredit la règle", () => {
  const decision = expectedVote(reserve, allocation, report, at);
  const result = guardVote("for", decision);
  assert.equal(result.allowed, false);
  assert.match(result.allowed ? "" : result.reason, /minimum-reserve/);
});

test("toSupport suit l'énumération du Governor OpenZeppelin (0 contre, 1 pour, 2 abstention)", () => {
  assert.deepEqual([toSupport("against"), toSupport("for"), toSupport("abstain")], [0, 1, 2]);
});
