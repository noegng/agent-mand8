#!/usr/bin/env python3
"""Second, independent implementation of the mandate rule (docs/jury-readiness.md, A8).

Written from the specification in docs/interfaces.md and docs/verification.md, not from packages/mandate, in another
language. It replays every case of deployments/evidence.json (produced by the TypeScript verifier from testnet data)
and checks that both implementations agree on the expected vote and the clause.

    python3 -I scripts/reference_rule.py            # exits 1 on any disagreement

Standard library only. Integers only: amounts are decimal strings, never floats.
"""
import json
import sys
from pathlib import Path

REPORT_VALIDITY_SECONDS = 30 * 86_400


def expected(minimum_months, proposal, report):
    """Vote a delegate with this mandate must cast, and the clause that decides it."""
    if proposal["asset"] == "unknown":
        return "abstain", "unknown-action"
    if report is None:
        return "abstain", "missing-report"
    if report["asset"] != proposal["asset"]:
        return "abstain", "asset-mismatch"
    age = int(proposal["snapshotSeconds"]) - int(report["asOf"])
    if age <= 0:
        return "abstain", "report-after-snapshot"
    if age > REPORT_VALIDITY_SECONDS:
        return "abstain", "stale-report"
    monthly = int(report["monthlyCosts"])
    if monthly <= 0:
        return "abstain", "invalid-report"
    remaining = int(report["treasury"]) - int(proposal["allocation"])
    return ("for" if remaining >= minimum_months * monthly else "against"), "minimum-reserve"


def main():
    path = Path(__file__).resolve().parent.parent / "deployments" / "evidence.json"
    evidence = json.loads(path.read_text())
    disagreements = 0
    for case in evidence["cases"]:
        for delegate in case["delegates"]:
            if delegate["verdict"] == "pending":
                print(f"{case['id']:<22} {delegate['ens']:<32} pending, skipped")
                continue
            vote, clause = expected(delegate["mandate"]["minimumMonths"], case, delegate["report"])
            agree = (vote, clause) == (delegate["expected"], delegate["clause"])
            verdict = "faithful" if vote == delegate["recorded"] else "divergent"
            agree = agree and verdict == delegate["verdict"]
            disagreements += not agree
            print(f"{case['id']:<22} {delegate['ens']:<32} expected {vote:<8} {clause:<16} recorded {delegate['recorded']:<8}"
                  f" {verdict:<9} {'agrees' if agree else 'DISAGREES with ' + delegate['expected'] + '/' + delegate['verdict']}")
    print(f"{disagreements} disagreement(s)")
    sys.exit(1 if disagreements else 0)


if __name__ == "__main__":
    main()
