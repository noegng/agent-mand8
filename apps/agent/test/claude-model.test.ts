import { test } from "node:test";
import assert from "node:assert/strict";
import scenario from "../../../packages/types/fixtures/local.json" with { type: "json" };
import type { LocalScenario, Mandate } from "../../../packages/types/src/index.ts";
import { ClaudeModel, RuleModel, modelFromEnv, type Ask } from "../src/adapters/model.ts";
import { EXPLANATION_MAX_BYTES } from "../src/envelope.ts";

// Aucun appel réseau : la réponse du modèle est simulée par `ask` (contrat Dev A, plan.md, 4 déc.).
const local = scenario as LocalScenario;
const [reserve] = local.mandates as [Mandate, Mandate];
const input = { mandate: reserve, proposal: local.proposal, report: local.report }; // règle : against
const answer = (body: unknown): Ask => async () => JSON.stringify(body);
const silent = { onFallback: () => {} };

test("le vote et l'explication du modèle sont repris quand ils suivent la règle", async () => {
  const model = new ClaudeModel({ ask: answer({ vote: "against", explanation: "Leaves 7 months, below the 9-month floor." }), ...silent });
  assert.deepEqual(await model.decide(input), { vote: "against", explanation: "Leaves 7 months, below the 9-month floor." });
});

test("le modèle reçoit les chiffres du mandat, de la proposition et du rapport", async () => {
  let prompt = "";
  const model = new ClaudeModel({ ask: async (p) => { prompt = p; return JSON.stringify({ vote: "against", explanation: "x" }); }, ...silent });
  await model.decide(input);
  for (const fact of ["9", "30000", "100000", "10000"]) assert.ok(prompt.includes(fact), `${fact} absent du prompt`);
});

test("garde-fou : si le modèle contredit la règle, on signe le vote de la règle et l'explication le dit", async () => {
  const model = new ClaudeModel({ ask: answer({ vote: "for", explanation: "Growth matters more." }), ...silent });
  const { vote, explanation } = await model.decide(input);
  assert.equal(vote, "against");
  assert.match(explanation, /rule guard/i);
  assert.match(explanation, /proposed for/);
});

test("erreur de l'API : repli sur la règle seule, et l'explication le dit", async () => {
  const reasons: string[] = [];
  const model = new ClaudeModel({ ask: async () => { throw new Error("529 overloaded"); }, onFallback: (r) => reasons.push(r) });
  const { vote, explanation } = await model.decide(input);
  assert.equal(vote, "against");
  assert.match(explanation, /^Rule-only/);
  assert.match(reasons[0] ?? "", /529 overloaded/);
});

test("refus du modèle (pas de texte) : repli sur la règle seule", async () => {
  const model = new ClaudeModel({ ask: async () => null, ...silent });
  assert.match((await model.decide(input)).explanation, /^Rule-only/);
});

test("réponse invalide (JSON cassé, vote inconnu, explication vide) : repli sur la règle seule", async () => {
  for (const ask of [async () => "{not json", answer({ vote: "yes", explanation: "x" }), answer({ vote: "against", explanation: "" })] as Ask[]) {
    const { vote, explanation } = await new ClaudeModel({ ask, ...silent }).decide(input);
    assert.equal(vote, "against");
    assert.match(explanation, /^Rule-only/);
  }
});

test("une explication trop longue est ramenée à 500 octets UTF-8", async () => {
  const model = new ClaudeModel({ ask: answer({ vote: "against", explanation: "é".repeat(1_000) }), ...silent });
  const { explanation } = await model.decide(input);
  assert.ok(Buffer.byteLength(explanation, "utf8") <= EXPLANATION_MAX_BYTES);
});

test("modelFromEnv choisit Claude si la clé est présente, sinon la règle seule", () => {
  assert.ok(modelFromEnv({ ANTHROPIC_API_KEY: "test-key", AM_MODEL: "claude-haiku-5-5" }) instanceof ClaudeModel);
  assert.ok(modelFromEnv({}) instanceof RuleModel);
  assert.ok(modelFromEnv({ ANTHROPIC_API_KEY: "" }) instanceof RuleModel);
});
