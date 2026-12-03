import { test } from "node:test";
import assert from "node:assert/strict";
import scenario from "../../../packages/types/fixtures/local.json" with { type: "json" };
import type { LocalScenario, Mandate, RecordedVote, VoteRationale } from "../../../packages/types/src/index.ts";
import { runDelegate, type Chain, type Journal, type Model, type DraftRationale } from "../src/vote.ts";

// Faux ports en mémoire : ils imitent le Governor (hasVoted, reçu, vote) et le topic HCS,
// et notent l'ordre des appels pour vérifier « publier la justification, puis voter ».
const local = scenario as LocalScenario;
const [reserve, growth] = local.mandates as [Mandate, Mandate];

function fakes(opts: { voted?: RecordedVote; rationale?: VoteRationale } = {}) {
  const calls: string[] = [];
  let receipt = opts.voted ?? null;
  let stored = opts.rationale ?? null;
  let sequence = 10;
  const chain: Chain = {
    async hasVoted() { calls.push("hasVoted"); return receipt != null; },
    async findReceipt() { calls.push("findReceipt"); return receipt; },
    async castVoteWithReason(_proposalId, support, reason) {
      calls.push(`cast:${support}:${reason}`);
      receipt = { governor: local.proposal.governor, proposalId: local.proposal.proposalId, delegate: "", vote: (["against", "for", "abstain"] as const)[support], weight: "60", transactionHash: "0xabc" };
      return receipt;
    },
  };
  const journal: Journal = {
    async findRationale() { calls.push("findRationale"); return stored; },
    async publishRationale(draft: DraftRationale) {
      calls.push("publish");
      stored = { ...draft, published: { topicId: "0.0.100", sequence: String(++sequence), consensusTimestamp: "1800000012.000000001" } };
      return stored;
    },
  };
  return { chain, journal, calls };
}

const model = (vote: "for" | "against" | "abstain"): Model => ({
  async decide() { return { vote, explanation: `explication du modèle : ${vote}` }; },
});

const input = (mandate: Mandate) => ({ mandate, proposal: local.proposal, report: local.report });

test("publie la justification sur HCS puis vote avec le support donné par la règle", async () => {
  const { chain, journal, calls } = fakes();
  const outcome = await runDelegate(input(reserve), { chain, journal, model: model("against") });
  assert.equal(outcome.status, "voted");
  const publish = calls.indexOf("publish");
  const cast = calls.findIndex((c) => c.startsWith("cast:"));
  assert.ok(publish >= 0 && cast > publish, `ordre attendu publish puis cast : ${calls.join(", ")}`);
  assert.ok(calls[cast]!.startsWith("cast:0:"), "support 0 = contre");
});

test("la raison du vote cite la justification HCS pour que le vérificateur les relie", async () => {
  const { chain, journal, calls } = fakes();
  await runDelegate(input(growth), { chain, journal, model: model("for") });
  const cast = calls.find((c) => c.startsWith("cast:"))!;
  assert.match(cast, /hcs:0\.0\.100\/11/);
});

test("à la reprise, ne revote pas et ne republie rien si le vote est déjà enregistré", async () => {
  const already = local.verdicts[0]!.status === "pending" ? undefined : local.verdicts[0]!.recorded;
  const { chain, journal, calls } = fakes({ voted: already });
  const outcome = await runDelegate(input(reserve), { chain, journal, model: model("against") });
  assert.equal(outcome.status, "already-voted");
  assert.deepEqual(outcome.status === "already-voted" ? outcome.receipt : null, already);
  assert.ok(!calls.includes("publish"), "aucune publication");
  assert.ok(!calls.some((c) => c.startsWith("cast:")), "aucun nouveau vote");
});

test("après un crash entre publication et vote, réutilise la justification sans la republier", async () => {
  const published = local.rationales[0]!;
  const { chain, journal, calls } = fakes({ rationale: published });
  const outcome = await runDelegate(input(reserve), { chain, journal, model: model("against") });
  assert.equal(outcome.status, "voted");
  assert.ok(!calls.includes("publish"), "pas de seconde publication");
  assert.equal(calls.filter((c) => c.startsWith("cast:")).length, 1);
  assert.match(calls.find((c) => c.startsWith("cast:"))!, /hcs:0\.0\.100\/3/);
});

test("bloque la signature quand le modèle contredit la règle chiffrée", async () => {
  const { chain, journal, calls } = fakes();
  const outcome = await runDelegate(input(reserve), { chain, journal, model: model("for") });
  assert.equal(outcome.status, "blocked");
  assert.ok(!calls.includes("publish"));
  assert.ok(!calls.some((c) => c.startsWith("cast:")));
});

test("à la reprise, bloque si la justification publiée contredit la règle chiffrée", async () => {
  const contradicting = { ...local.rationales[0]!, vote: "for" as const };
  const { chain, journal, calls } = fakes({ rationale: contradicting });
  const outcome = await runDelegate(input(reserve), { chain, journal, model: model("against") });
  assert.equal(outcome.status, "blocked");
  assert.ok(!calls.some((c) => c.startsWith("cast:")), "aucun vote signé");
});
