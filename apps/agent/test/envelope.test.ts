import { test } from "node:test";
import assert from "node:assert/strict";
import scenario from "../../../packages/types/fixtures/local.json" with { type: "json" };
import type { LocalScenario } from "../../../packages/types/src/index.ts";
import { rationaleMessage, HCS_CHUNK_BYTES } from "../src/envelope.ts";

const local = scenario as LocalScenario;
const { published: _published, ...draft } = local.rationales[0]!;
// proposalId réaliste : les identifiants du Governor font 77 chiffres.
const realistic = { ...draft, proposalId: "80869698774789057348956972035815622312397384210062822267350993731805672925845" };

test("l'enveloppe suit le format HCS convenu : type, version, puis l'objet sans published", () => {
  const body = JSON.parse(rationaleMessage(realistic));
  assert.equal(body.type, "rationale");
  assert.equal(body.v, 1);
  assert.equal(body.proposalId, realistic.proposalId);
  assert.equal(body.explanation, realistic.explanation);
  assert.ok(!("published" in body));
});

test("une explication trop longue est tronquée pour tenir dans un seul fragment HCS", () => {
  const long = { ...realistic, explanation: "é".repeat(2_000) };
  const message = rationaleMessage(long);
  assert.ok(Buffer.byteLength(message, "utf8") <= HCS_CHUNK_BYTES, `${Buffer.byteLength(message)} octets`);
  const body = JSON.parse(message);
  assert.ok(body.explanation.endsWith("…"));
  assert.ok(body.explanation.length > 100, "garde l'essentiel de l'explication");
});

test("une explication courte n'est pas modifiée", () => {
  assert.equal(JSON.parse(rationaleMessage(realistic)).explanation, realistic.explanation);
});
