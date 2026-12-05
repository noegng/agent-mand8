// Demo operating budget (apps/backend/src/limits.ts): no network, no model call.
import { test } from "node:test";
import assert from "node:assert/strict";
import scenario from "../../../packages/types/fixtures/local.json" with { type: "json" };
import type { LocalScenario } from "../../../packages/types/src/index.ts";
import type { DelegateInput, Model } from "../../agent/src/vote.ts";
import { RuleModel } from "../../agent/src/adapters/model.ts";
import { BudgetedModel, holderRefusal, pauseReason } from "../src/limits.ts";

const local = scenario as LocalScenario;
const input: DelegateInput = { mandate: local.mandates[0]!, proposal: local.proposal, report: local.report };

class CountingModel implements Model {
  calls = 0;
  async decide() { this.calls += 1; return { vote: "against" as const, explanation: "model wrote this" }; }
}

test("the paid model is called at most dailyCap times a day, then the rule decides alone", async () => {
  const inner = new CountingModel();
  const model = new BudgetedModel(inner, "claude-haiku-5-5", 2, () => Date.UTC(2026, 11, 5, 12));
  assert.equal((await model.decide(input)).explanation, "model wrote this");
  await model.decide(input);
  const third = await model.decide(input);
  assert.equal(inner.calls, 2);
  assert.equal(third.vote, "against");
  assert.match(third.explanation, /^Rule-only/);
  assert.deepEqual(model.usage(), { name: "claude-haiku-5-5", mode: "rule-only (daily cap reached)", callsToday: 2, dailyCap: 2, day: "2026-12-05" });
});

test("the model budget resets at midnight UTC", async () => {
  let now = Date.UTC(2026, 11, 5, 23, 59);
  const inner = new CountingModel();
  const model = new BudgetedModel(inner, "m", 1, () => now);
  await model.decide(input);
  await model.decide(input);
  now = Date.UTC(2026, 11, 6, 0, 1);
  await model.decide(input);
  assert.equal(inner.calls, 2);
  assert.equal(model.usage().callsToday, 1);
});

test("without an API key the usage says rule-only and nothing is counted", async () => {
  const model = new BudgetedModel(new RuleModel(), "claude-haiku-5-5", 5);
  await model.decide(input);
  assert.deepEqual({ ...model.usage(), day: "" }, { name: "rule", mode: "rule-only", callsToday: 0, dailyCap: 5, day: "" });
});

test("agents pause when a delegate falls below the floor, not when a balance is unknown", () => {
  assert.equal(pauseReason({ reserve: 26, growth: 25 }, 2, false), null);
  assert.equal(pauseReason({ reserve: 26, growth: null }, 2, false), null);
  assert.equal(pauseReason({ reserve: 1.5, growth: 25 }, 2, false), "low balance: reserve 1.50 HBAR (minimum 2 HBAR per delegate)");
  assert.equal(pauseReason({ reserve: 26, growth: 25 }, 2, true), "paused by the operator (AM_AGENTS_PAUSED)");
});

test("holder actions are refused below the holder floor only", () => {
  assert.equal(holderRefusal(55, 5), null);
  assert.equal(holderRefusal(null, 5), null);
  assert.equal(holderRefusal(4.2, 5), "the demo holder has 4.20 HBAR, below the 5 HBAR floor");
});
