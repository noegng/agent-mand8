import { test } from "node:test";
import assert from "node:assert/strict";
import { currentMandate, latestReport, ownRationale, type TopicMessage } from "../src/evidence.ts";

const DELEGATE = "0xbbc4dcab2b43fe27f6f6b0e4636d4f2f1002b71a";
const GOVERNOR = "0xd94acd0193c970aee44a8c6c35d0e59f1fa30224";
const SNAPSHOT = "1764900000";

const at = (seconds: number, sequence: number, topicId = "0.0.11719659") =>
  ({ topicId, sequence: String(sequence), consensusTimestamp: `${seconds}.000000100` });
const mandate = (minimumMonths: number, seconds: number, seq: number, delegate = DELEGATE): TopicMessage =>
  ({ type: "mandate", v: 1, delegate, version: 1, minimumMonths, onMissingEvidence: "abstain", published: at(seconds, seq) });
const report = (id: string, seconds: number, seq: number): TopicMessage =>
  ({ type: "report", v: 1, id, source: "treasury", asset: "0xtoken", treasury: "100000", monthlyCosts: "10000", asOf: "ignored", published: at(seconds, seq, "0.0.11719662") });
const rationale = (proposalId: string, delegate: string, seq: number): TopicMessage =>
  ({ type: "rationale", v: 1, governor: GOVERNOR, proposalId, delegate, vote: "against", mandate: at(1, 1), reportId: "r1", explanation: "x", published: at(1764900100, seq) });

test("le mandat en vigueur est le dernier publié avant la seconde du snapshot, sans type ni v", () => {
  const messages = [mandate(9, 1764800000, 1), mandate(8, 1764899999, 2), mandate(3, 1764900000, 3)];
  const found = currentMandate(messages, DELEGATE, SNAPSHOT);
  assert.equal(found?.minimumMonths, 8);
  assert.ok(found && !("type" in found) && !("v" in found));
});

test("un mandat publié pour une autre adresse est ignoré", () => {
  assert.equal(currentMandate([mandate(9, 1764800000, 1, "0x0000000000000000000000000000000000000001")], DELEGATE, SNAPSHOT), null);
});

test("l'adresse du délégué est comparée sans tenir compte de la casse", () => {
  assert.equal(currentMandate([mandate(9, 1764800000, 1, DELEGATE.toUpperCase().replace("0X", "0x"))], DELEGATE, SNAPSHOT)?.minimumMonths, 9);
});

test("le rapport retenu est le dernier strictement avant le snapshot, asOf = seconde du consensus", () => {
  const found = latestReport([report("r1", 1764000000, 1), report("r2", 1764899999, 2), report("r3", 1764900000, 3)], SNAPSHOT);
  assert.equal(found?.id, "r2");
  assert.equal(found?.asOf, "1764899999");
  assert.ok(found && !("published" in found) && !("type" in found));
});

test("aucun rapport avant le snapshot donne null", () => {
  assert.equal(latestReport([report("r3", 1764900000, 3)], SNAPSHOT), null);
});

test("retrouve la justification déjà publiée par ce délégué pour ce scrutin", () => {
  const messages = [rationale("7", DELEGATE, 4), rationale("42", "0x0000000000000000000000000000000000000001", 5), rationale("42", DELEGATE, 6)];
  const found = ownRationale(messages, GOVERNOR, "42", DELEGATE);
  assert.equal(found?.published.sequence, "6");
  assert.ok(found && !("type" in found));
  assert.equal(ownRationale(messages, GOVERNOR, "43", DELEGATE), null);
});
