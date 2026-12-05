// Verdict contract (docs/jury-readiness.md, A4; docs/verification.md): which links between the pieces of evidence a
// faithful verdict actually checks. Shared scenario: 30,000 of 100,000 committed, 10,000 spent per month,
// snapshot at 1800000010. Reserve (9 months) must vote against.
import { test } from "node:test";
import assert from "node:assert/strict";
import scenario from "../../../packages/types/fixtures/local.json" with { type: "json" };
import type { HcsRef, LocalScenario, Mandate, TreasuryReport, VoteRationale } from "../../../packages/types/src/index.ts";
import { verify, reportAtSnapshot, type Evidence } from "../src/verify.ts";

const local = scenario as LocalScenario;
const [reserve] = local.mandates as [Mandate, Mandate];
const rationale = local.rationales[0] as VoteRationale;
const DAY = 86_400;
const SNAPSHOT = Number(local.proposal.snapshotSeconds);

function evidence(overrides: Partial<Evidence> = {}, recorded: Partial<NonNullable<Evidence["vote"]>["recorded"]> = {}): Evidence {
  return {
    proposal: local.proposal,
    mandates: [reserve],
    report: local.report,
    rationale,
    vote: {
      recorded: { governor: local.proposal.governor, proposalId: local.proposal.proposalId,
        delegate: reserve.delegate, vote: "against", weight: "60", transactionHash: "0x01", ...recorded },
      reason: "hcs:0.0.100/3 against (minimum-reserve)",
    },
    ...overrides,
  };
}

// ---------- The rationale must be about this vote ----------

test("pending when the cited rationale is about another proposal", () => {
  assert.deepEqual(verify(evidence({ rationale: { ...rationale, proposalId: "43" } })), { status: "pending", missing: ["rationale"] });
});

test("pending when the cited rationale was written for another delegate", () => {
  assert.deepEqual(verify(evidence({ rationale: { ...rationale, delegate: "0x000000000000000000000000000000000000000b" } })),
    { status: "pending", missing: ["rationale"] });
});

test("pending when the cited rationale is about another Governor", () => {
  assert.deepEqual(verify(evidence({ rationale: { ...rationale, governor: "0x0000000000000000000000000000000000000009" } })),
    { status: "pending", missing: ["rationale"] });
});

test("pending when the rationale announces a different vote from the one recorded", () => {
  // The delegate published "against" on HCS, then signed "for": its explanation does not describe its vote.
  assert.deepEqual(verify(evidence({}, { vote: "for" })), { status: "pending", missing: ["rationale"] });
});

test("addresses are compared case-insensitively", () => {
  const upper = { ...rationale, delegate: rationale.delegate.toUpperCase().replace("0X", "0x"), governor: rationale.governor.toUpperCase().replace("0X", "0x") };
  assert.equal(verify(evidence({ rationale: upper })).status, "faithful");
});

// ---------- The recorded vote must be about this proposal ----------

test("pending when the recorded vote belongs to another proposal or Governor", () => {
  assert.deepEqual(verify(evidence({}, { proposalId: "43" })), { status: "pending", missing: ["vote"] });
  assert.deepEqual(verify(evidence({}, { governor: "0x0000000000000000000000000000000000000009" })), { status: "pending", missing: ["vote"] });
});

// ---------- The verifier picks the report, not the delegate ----------

test("a delegate that cites no report while one was on record is judged with that report", () => {
  // It abstained claiming there was no report; the source had published one: the mandate required against.
  const verdict = verify(evidence({ rationale: { ...rationale, vote: "abstain", reportId: "none" } }, { vote: "abstain" }));
  assert.equal(verdict.status, "divergent");
  if (verdict.status === "pending") return;
  assert.equal(verdict.expected, "against");
  assert.equal(verdict.reportId, "local-report-1");
});

test("a delegate that cites a report the source never published is judged without it", () => {
  // No report on record before the snapshot: the mandate requires an abstention, whatever the rationale cites.
  const verdict = verify(evidence({ report: null }));
  assert.equal(verdict.status, "divergent");
  if (verdict.status === "pending") return;
  assert.equal(verdict.expected, "abstain");
  assert.equal(verdict.clause, "missing-report");
  assert.equal(verdict.reportId, "none");
});

test("an expired report makes abstention the faithful vote", () => {
  const stale: TreasuryReport = { ...local.report, asOf: String(SNAPSHOT - 30 * DAY - 1) };
  const abstained = verify(evidence({ report: stale, rationale: { ...rationale, vote: "abstain" } }, { vote: "abstain" }));
  assert.equal(abstained.status, "faithful");
  if (abstained.status === "pending") return;
  assert.equal(abstained.clause, "stale-report");
  assert.equal(verify(evidence({ report: stale })).status, "divergent");
});

test("a report exactly 30 days old at the snapshot is still valid", () => {
  const verdict = verify(evidence({ report: { ...local.report, asOf: String(SNAPSHOT - 30 * DAY) } }));
  assert.equal(verdict.status, "faithful");
  if (verdict.status === "pending") return;
  assert.equal(verdict.clause, "minimum-reserve");
});

// ---------- Report selection at the snapshot ----------

const published = (sequence: string, consensusTimestamp: string): HcsRef => ({ topicId: "0.0.200", sequence, consensusTimestamp });
const report = (id: string, ts: string) => ({ ...local.report, id, asOf: "0", published: published(id, ts) });

test("report at snapshot: the latest published strictly before the snapshot second, asOf = its consensus second", () => {
  const picked = reportAtSnapshot([report("r1", "1800000001.5"), report("r2", "1800000009.999999999"), report("r3", "1800000010.000000001")], "1800000010");
  assert.equal(picked?.id, "r2");
  assert.equal(picked?.asOf, "1800000009");
  assert.equal("published" in (picked ?? {}), false);
});

test("report at snapshot: a report published during the snapshot second does not count", () => {
  assert.equal(reportAtSnapshot([report("r1", "1800000010.000000000")], "1800000010"), null);
  assert.equal(reportAtSnapshot([], "1800000010"), null);
});

test("report at snapshot: order of the input does not matter", () => {
  assert.equal(reportAtSnapshot([report("r2", "1800000005.0"), report("r1", "1800000001.0")], "1800000010")?.id, "r2");
});
