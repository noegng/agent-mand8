// Demo operating budget (docs/jury-readiness.md, A6; docs/operations.md). Pure: no network, tested in CI.
//
// - Model calls: at most `dailyCap` calls to the paid model per UTC day. Past the cap, the delegate still votes, with
//   the rule only (RuleModel): the vote is the same (the rule guard decides either way), only the wording changes.
// - Signer balances: the agents pause while a delegate holds less than `minDelegateHbar`, and resume once every
//   delegate is back above it. The holder's actions (open a ballot, move the delegation) are refused below
//   `minHolderHbar`. Historical evidence is unaffected: the verifier runs in the browser and needs no key.

import type { DelegateInput, Model } from "../../agent/src/vote.ts";
import { RuleModel } from "../../agent/src/adapters/model.ts";

type Proposed = Awaited<ReturnType<Model["decide"]>>;

export type ModelUsage = { name: string; mode: "model" | "rule-only" | "rule-only (daily cap reached)"; callsToday: number; dailyCap: number; day: string };

const utcDay = (now: number) => new Date(now).toISOString().slice(0, 10);

export class BudgetedModel implements Model {
  private calls = 0;
  private day: string;
  private readonly rule = new RuleModel();
  private readonly inner: Model;
  private readonly name: string;
  private readonly now: () => number;
  readonly dailyCap: number;

  // Plain fields, not parameter properties: Node runs this file with type stripping only.
  constructor(inner: Model, name: string, dailyCap: number, now: () => number = Date.now) {
    this.inner = inner; this.name = name; this.dailyCap = dailyCap; this.now = now;
    this.day = utcDay(now());
  }

  private rollover() {
    const today = utcDay(this.now());
    if (today !== this.day) { this.day = today; this.calls = 0; }
  }

  async decide(input: DelegateInput): Promise<Proposed> {
    this.rollover();
    if (this.inner instanceof RuleModel || this.calls >= this.dailyCap) return this.rule.decide(input);
    this.calls += 1;
    return this.inner.decide(input);
  }

  usage(): ModelUsage {
    this.rollover();
    const mode = this.inner instanceof RuleModel ? "rule-only" : this.calls >= this.dailyCap ? "rule-only (daily cap reached)" : "model";
    return { name: this.inner instanceof RuleModel ? "rule" : this.name, mode, callsToday: this.calls, dailyCap: this.dailyCap, day: this.day };
  }
}

export type Balances = Record<string, number | null>;

/**
 * Why the agents must pause, or null if they can run. A balance that could not be read (null) does not pause them:
 * a mirror hiccup must not stop the demo, and a real shortfall shows up on the next read.
 */
export function pauseReason(delegateBalances: Balances, minDelegateHbar: number, manual: boolean): string | null {
  if (manual) return "paused by the operator (AM_AGENTS_PAUSED)";
  const low = Object.entries(delegateBalances).filter(([, hbar]) => hbar !== null && hbar < minDelegateHbar);
  return low.length ? `low balance: ${low.map(([name, hbar]) => `${name} ${hbar!.toFixed(2)} HBAR`).join(", ")} (minimum ${minDelegateHbar} HBAR per delegate)` : null;
}

/** Why a holder action is refused, or null. Same rule: an unknown balance does not block. */
export function holderRefusal(holderHbar: number | null, minHolderHbar: number): string | null {
  return holderHbar !== null && holderHbar < minHolderHbar
    ? `the demo holder has ${holderHbar.toFixed(2)} HBAR, below the ${minHolderHbar} HBAR floor` : null;
}
