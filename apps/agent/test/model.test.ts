import { test } from "node:test";
import assert from "node:assert/strict";
import scenario from "../../../packages/types/fixtures/local.json" with { type: "json" };
import type { LocalScenario, Mandate } from "../../../packages/types/src/index.ts";
import { RuleModel } from "../src/adapters/model.ts";

const local = scenario as LocalScenario;
const [reserve, growth] = local.mandates as [Mandate, Mandate];
const model = new RuleModel();

test("propose le vote de la règle chiffrée", async () => {
  assert.equal((await model.decide({ mandate: reserve, proposal: local.proposal, report: local.report })).vote, "against");
  assert.equal((await model.decide({ mandate: growth, proposal: local.proposal, report: local.report })).vote, "for");
});

test("l'explication dit qu'aucun LLM n'est utilisé et cite les chiffres du compromis", async () => {
  const { explanation } = await model.decide({ mandate: reserve, proposal: local.proposal, report: local.report });
  assert.match(explanation, /^Rule-only \(no LLM\)/);
  assert.match(explanation, /7 months/);
  assert.match(explanation, /minimum 9/);
});

test("une abstention motivée donne sa raison", async () => {
  const { vote, explanation } = await model.decide({ mandate: growth, proposal: local.proposal, report: null });
  assert.equal(vote, "abstain");
  assert.match(explanation, /missing-report/);
});
