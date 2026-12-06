'use client';
// The Trace vocabulary for the verifier: same tokens, fonts, keys and legends as the landing page
// (app/_trace/trace.module.css), plus the verifier's own pieces. Layouts arrange these; they do not restyle them.
import * as React from 'react';
import Link from 'next/link';
import { Mark as Logo } from '../../_trace/logo';
import s from '../../_trace/trace.module.css';
import { actionLabel, redelegation, remainingMonths, reportTopic, NEXT_BALLOT, INCIDENT, type Ballot, type BallotView, type Origin, type RowView } from '@/lib/ballot';
import { clauseLabel, fromSeconds, missingLabel, type Verdict, type Vote } from '@/lib/scenario';
import { HASHSCAN_TX } from '@/lib/backend';
import { delegates, type Delegation, type StateKind, type Verifier } from './use-verifier';

export { s };
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export const HASHSCAN = 'https://hashscan.io/testnet';
const MIRROR = 'https://testnet.mirrornode.hedera.com/api/v1';
export const hcsMessage = (topic: string, sequence: string) => `${MIRROR}/topics/${topic}/messages/${sequence}`;
export const fmt = (amount: string | bigint) => new Intl.NumberFormat('en-US').format(BigInt(amount));
export const short = (id: string) => (id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id);
export const VOTE: Record<Vote, string> = { for: 'For', against: 'Against', abstain: 'Abstain' };
export const day = (seconds: string) => fromSeconds(seconds).toLocaleString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' UTC';

export const ORIGIN: Record<Origin, string> = {
  injected: 'Injected test case',
  autonomous: 'Decided by the hosted agents',
  scripted: 'Recorded by a demo script',
  live: 'Opened from this site',
};

/** Each delegate keeps its channel colour from the landing page: CH1 yellow is Reserve, CH2 cyan is Growth. */
export const channel = (name: string) => (name === 'Reserve' ? 'var(--ch1)' : name === 'Growth' ? 'var(--ch2)' : 'var(--dim)');
export const channelNo = (name: string) => (name === 'Reserve' ? 'CH1' : name === 'Growth' ? 'CH2' : 'CH—');

/** The page shell: the landing page's root (tokens, fonts, selection), on its own background. */
export function Root({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cx(s.root, className)}>
      <style>{'html,body{background:#0c0d0c}'}</style>
      {children}
    </div>
  );
}

export function Legend({ children, className, color }: { children: React.ReactNode; className?: string; color?: string }) {
  return (
    <span className={cx(s.legend, className)} style={color ? { color } : undefined}>
      {children}
    </span>
  );
}

/** A panel key, as on the landing page. `primary` is yellow; there is one per screen. */
export function Key({
  children,
  onClick,
  primary,
  busy,
  disabled,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  primary?: boolean;
  busy?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type='button'
      onClick={onClick}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cx(s.key, primary ? s.keyPrimary : s.keyGhost, 'disabled:cursor-not-allowed disabled:opacity-50', className)}
    >
      {busy && <span aria-hidden className='size-2 animate-pulse bg-current' />}
      {children}
    </button>
  );
}

export function Ext({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target='_blank' rel='noreferrer' className={cx(s.link, className)}>
      {children}
      <span aria-hidden> ↗</span>
    </a>
  );
}

/** The state of the reading, as a scope shows its acquisition: a square lamp and a word. */
const LAMP: Record<StateKind, string> = {
  resolving: 'var(--dim)',
  pending: 'var(--ch1)',
  verified: 'var(--ink)',
  live: 'var(--ch1)',
  missing: 'var(--red)',
  local: 'var(--red)',
};
export function StateLamp({ v, className }: { v: Pick<Verifier, 'state' | 'stateLabel'>; className?: string }) {
  const blink = v.state === 'resolving' || v.state === 'pending';
  return (
    <span className={cx(s.legend, 'inline-flex items-center gap-2', className)} role='status' style={{ color: LAMP[v.state] }}>
      <span aria-hidden className={cx('size-2 bg-current', blink && 'animate-pulse')} />
      {v.stateLabel}
    </span>
  );
}

/** Kept / Broken / Pending: the verdict as a sharp tag. Red is kept for a broken mandate, as on the landing page. */
export function VerdictTag({ status, className }: { status: Verdict['status']; className?: string }) {
  const ui = {
    faithful: { label: 'Mandate kept', cls: 'border-[color:var(--frame)] text-[color:var(--ink)]' },
    divergent: { label: 'Mandate broken', cls: 'border-[color:var(--red)] bg-[color:var(--red)] text-black' },
    pending: { label: 'Pending', cls: 'border-dashed border-[color:var(--dim)] text-[color:var(--dim)]' },
  }[status];
  return <span className={cx(s.legend, 'inline-flex h-7 shrink-0 items-center border px-2.5 whitespace-nowrap', ui.cls, className)}>{ui.label}</span>;
}

/** The status strip, fixed at the top as on the landing page; here it carries the instrument's live state. */
export function TopBar({ v, children }: { v: Verifier; children?: React.ReactNode }) {
  const agents =
    v.agents.state === 'loading'
      ? { text: 'Agents · reading', color: 'var(--dim)' }
      : v.agents.state === 'failed'
        ? { text: 'Agents · unreachable', color: 'var(--red)' }
        : v.agents.status.paused
          ? { text: 'Agents · paused', color: 'var(--red)' }
          : { text: `Agents running${v.agents.status.hbar !== null ? ` · ${v.agents.status.hbar.toFixed(1)} ℏ` : ''}`, color: 'var(--ink)' };
  return (
    <header className={s.bar}>
      <Link href='/' className={cx('flex', s.cell, s.legend, 'text-[color:var(--ink)]')}>
        <Logo size={14} />
        Agent Mand8
      </Link>
      <div className={cx('flex', s.cell, s.legend, 'hidden md:flex')} style={{ color: agents.color }}>
        {agents.text}
        {v.agents.state === 'failed' && (
          <button type='button' onClick={v.retryStatus} className={cx(s.link, 'relative before:absolute before:-inset-3')}>
            Retry
          </button>
        )}
      </div>
      {delegates.map((d) => (
        <div key={d.key} className={cx('flex', s.cell, s.legend, 'hidden lg:flex')} style={{ color: channel(d.name) }}>
          {channelNo(d.name)} {d.name} ≥ {d.minimumMonths} mo
        </div>
      ))}
      <div className={cx('flex', s.cell, 'min-w-0 flex-1 overflow-hidden border-r-0')}>
        <StateLamp v={v} className='truncate' />
      </div>
      {children}
    </header>
  );
}

/** The bar's open key, for layouts that keep the primary action in the strip. */
export function BarOpen({ v }: { v: Verifier }) {
  if (!v.canOpen) return null;
  return (
    <button
      type='button'
      onClick={v.open}
      disabled={v.opening.status === 'sending'}
      className={cx('flex', s.cell, s.legend, 'border-r-0 border-l bg-[color:var(--ch1)] text-black disabled:opacity-60')}
    >
      {v.opening.status === 'sending' ? 'Opening…' : 'Open a live ballot'}
    </button>
  );
}

/** The ballot's one-line summary: what it does and what the treasury keeps. */
export function summaryOf(view: BallotView) {
  const left = remainingMonths(view);
  return { action: actionLabel(view), left, snapshot: day(view.proposal.snapshotSeconds) };
}

export type Step = { label: string; text: React.ReactNode; href?: string; hrefLabel?: string };

/** The calculation behind one verdict, step by step, each step opening the public record it rests on. */
export function workings(row: RowView, view: BallotView): { steps: Step[]; conclusion: string; broken: boolean } | null {
  const verdict = row.verdict;
  if (verdict.status === 'pending') return null;
  const live = view.source === 'live';
  const months = view.mandates.find((m) => m.name === row.name)?.mandate?.minimumMonths;
  const report = view.report;
  const left = report ? BigInt(report.treasury) - BigInt(view.proposal.allocation) : null;
  const need = report && months !== undefined ? BigInt(months) * BigInt(report.monthlyCosts) : null;
  const reserveRule = verdict.clause === 'minimum-reserve' && left !== null && need !== null;
  const link = (href: string, label: string) => (live ? { href, hrefLabel: label } : { hrefLabel: `${label} (local)` });
  const steps: Step[] = [
    {
      label: 'Mandate',
      text: months !== undefined ? `Keep at least ${months} months of spending.` : 'None found.',
      ...link(hcsMessage(verdict.mandate.topicId, verdict.mandate.sequence), `HCS ${verdict.mandate.topicId} #${verdict.mandate.sequence}`),
    },
    {
      label: 'Report',
      text: report ? `${fmt(report.treasury)} in the treasury, ${fmt(report.monthlyCosts)} spent a month.` : 'None found.',
      ...link(`${HASHSCAN}/topic/${reportTopic}`, `HCS ${reportTopic}`),
    },
    {
      label: 'Rule',
      text: reserveRule
        ? `${fmt(left!)} left after ${fmt(view.proposal.allocation)}; needs ${months} × ${fmt(report!.monthlyCosts)} = ${fmt(need!)}. ${left! >= need! ? 'Enough' : 'Not enough'} → ${VOTE[verdict.expected]}.`
        : `${clauseLabel[verdict.clause]} → ${VOTE[verdict.expected]}.`,
    },
    {
      label: 'Rationale',
      text: row.rationale ? `“${row.rationale.explanation}”` : 'Not found.',
      ...(row.rationale ? link(hcsMessage(row.rationale.published.topicId, row.rationale.published.sequence), `HCS ${row.rationale.published.topicId} #${row.rationale.published.sequence}`) : {}),
    },
    {
      label: 'Vote',
      text: `${VOTE[verdict.recorded.vote]} with ${fmt(verdict.recorded.weight)} on the Governor.`,
      ...link(`${HASHSCAN}/transaction/${verdict.recorded.transactionHash}`, 'VoteCast receipt'),
    },
  ];
  const broken = verdict.status === 'divergent';
  return { steps, broken, conclusion: `Required ${VOTE[verdict.expected]}, recorded ${VOTE[verdict.recorded.vote]}: ${broken ? 'mandate broken' : 'mandate kept'}.` };
}

/** The recorded ballot where the hosted agents decide on their own, with the model: shown right after the incident. */
export const AGENT_CASE = 'live-check';

type Done = RowView & { verdict: Exclude<Verdict, { status: 'pending' }> };
const isDone = (r: RowView): r is Done => r.verdict.status !== 'pending';
const and = new Intl.ListFormat('en', { type: 'conjunction' });

/**
 * The selected ballot's conclusion in one sentence, the first thing the page says. Before the chain is read, the
 * incident (a fixed, labelled test case) states its known outcome; the state lamp beside it says it is being verified.
 */
export function headline(ballot: Ballot, view: BallotView | null): { text: string; broken: boolean } {
  if (!view) {
    return ballot.label === INCIDENT
      ? { text: 'Reserve voted For with 60 votes. Its 9-month mandate required Against. Only 7 months remained.', broken: true }
      : { text: `Reading “${ballot.title}” from Hedera…`, broken: false };
  }
  const left = remainingMonths(view);
  const months = (name: string) => view.mandates.find((m) => m.name === name)?.mandate?.minimumMonths;
  const done = view.rows.filter(isDone);
  const broken = done.find((r) => r.verdict.status === 'divergent');
  if (broken) {
    const v = broken.verdict;
    const n = months(broken.name);
    const tail = left !== null && v.clause === 'minimum-reserve' ? ` Only ${left} months remained.` : '';
    return { broken: true, text: `${broken.name} voted ${VOTE[v.recorded.vote]} with ${fmt(v.recorded.weight)} votes. ${n !== undefined ? `Its ${n}-month mandate` : 'Its mandate'} required ${VOTE[v.expected]}.${tail}` };
  }
  if (done.length === 0) return { text: 'Waiting for both delegates to vote.', broken: false };
  if (done.every((r) => r.verdict.clause === 'unknown-action')) {
    return { text: 'Both agents abstained: the proposal pays an address outside the beneficiaries published on ENS.', broken: false };
  }
  const votes = and.format(done.map((r) => `${r.name} voted ${VOTE[r.verdict.recorded.vote]} with ${fmt(r.verdict.recorded.weight)}`));
  const rest = done.length < view.rows.length ? ' Waiting for the other delegate.' : '';
  return { text: `${votes}, each as its own mandate required.${left !== null ? ` ${left} months of spending would remain.` : ''}${rest}`, broken: false };
}

/** What the model proposed for this vote, read from how the published rationale starts (see authorOf). */
export function proposedBy(row: RowView): string | null {
  if (!row.rationale || row.verdict.status === 'pending') return null;
  const e = row.rationale.explanation;
  if (/^INJECTED/.test(e)) return 'Not asked: this vote was injected by a script';
  const guard = e.match(/^Rule guard: the model proposed (for|against|abstain)/);
  if (guard) return `Claude Haiku proposed ${VOTE[guard[1] as Vote]}; the rule overruled it before signing`;
  if (/^Rule-only|réserve restante/.test(e)) return 'Not asked: the rule decided alone';
  return `Claude Haiku proposed ${VOTE[row.verdict.recorded.vote]}; the rule agreed`;
}

/** Who wrote a rationale, read from how it starts (the model, the rule alone, the rule overruling the model, or a script). */
export function authorOf(explanation: string) {
  if (/^INJECTED/.test(explanation)) return 'Injected by a script';
  if (/^Rule guard:/.test(explanation)) return 'Model overruled before signing';
  if (/^Rule-only|réserve restante/.test(explanation)) return 'Rule only';
  return 'Claude Haiku, checked by the rule';
}

export const missingText = (row: RowView) => (row.verdict.status === 'pending' ? `Missing: ${row.verdict.missing.map((m) => missingLabel[m]).join(', ')}` : null);

/** The incident's consequence, the one link the landing page cannot give: the receipt and the ballot where it shows. */
export function Consequence({ ballot, select, className }: { ballot: Ballot; select: (label: string) => void; className?: string }) {
  if (ballot.label !== INCIDENT && ballot.label !== NEXT_BALLOT) return null;
  const incident = ballot.label === INCIDENT;
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
    <Legend className='text-[color:var(--dim)]'>After this historical incident</Legend>
    <p className='flex flex-wrap items-baseline gap-x-4 gap-y-2 text-[15px] text-[color:var(--dim)]'>
      <span className={s.mono}>
        <span style={{ color: 'var(--ch1)' }}>CH1 60 → 0</span> · <span style={{ color: 'var(--ch2)' }}>CH2 40 → 100</span>
      </span>
      <Ext href={redelegation.link}>Redelegation receipt</Ext>
      <button type='button' onClick={() => select(incident ? NEXT_BALLOT : INCIDENT)} className={cx(s.link, 'relative before:absolute before:-inset-y-3 before:inset-x-0')}>
        {incident ? 'Next ballot →' : '← The incident'}
      </button>
    </p>
    </div>
  );
}

/** Opening a live ballot: the one primary key, and its note. */
export function OpenControl({ v, className }: { v: Verifier; className?: string }) {
  return (
    <div className={cx('flex flex-col items-start gap-3', className)}>
      {v.canOpen && (
        <Key onClick={v.open} busy={v.opening.status === 'sending'}>
          Open a live ballot
        </Key>
      )}
      {v.openNote && (
        <p className='max-w-[44ch] text-[14px] leading-[1.5] text-[color:var(--dim)]' role='status'>
          {v.openNote}
          {v.opening.status === 'done' && (
            <>
              {' '}
              <Ext href={HASHSCAN_TX(v.opening.tx)}>Transaction</Ext>
            </>
          )}
          {v.agents.state === 'failed' && (
            <>
              {' '}
              <button type='button' onClick={v.retryStatus} className={cx(s.link, 'relative before:absolute before:-inset-3')}>
                Retry
              </button>
            </>
          )}
        </p>
      )}
    </div>
  );
}

/** Who carries the demo holder's votes, and the switch to the other delegate (a real testnet transaction). */
export function DelegationControl({ d, className }: { d: Delegation; className?: string }) {
  const busy = d.sending.status === 'sending';
  return (
    <div className={cx('flex flex-col gap-3', className)}>
      <div role='radiogroup' aria-label='Delegate carrying the demo holder’s votes' className='grid grid-cols-2 border border-[color:var(--frame)]'>
        {delegates.map((o, i) => {
          const on = d.carrier?.key === o.key;
          return (
            <button
              key={o.key}
              type='button'
              role='radio'
              aria-checked={on}
              disabled={!d.enabled || busy || on || d.current === undefined}
              onClick={() => d.moveTo(o.key)}
              className={cx(
                'flex min-h-14 flex-col items-start justify-center gap-1 px-4 py-2 text-left transition-[background-color,color] duration-150 ease-out',
                i > 0 && 'border-l border-[color:var(--frame)]',
                on ? 'text-black' : 'text-[color:var(--ink)] enabled:hover:bg-[color:var(--grid)] disabled:cursor-default',
              )}
              style={on ? { background: channel(o.name) } : undefined}
            >
              <span className={cx(s.legend, 'whitespace-nowrap')}>
                {channelNo(o.name)} {o.name}
              </span>
              <span className={cx(s.legend, 'text-[11px] whitespace-nowrap', on ? 'opacity-70' : 'text-[color:var(--dim)]')}>{on ? 'Carries the votes' : `≥ ${o.minimumMonths} months`}</span>
            </button>
          );
        })}
      </div>
      <p className='max-w-[48ch] text-[14px] leading-[1.5] text-[color:var(--dim)]' role='status'>
        {d.sending.status === 'done' ? (
          <>
            Moved to {d.sending.name}, from the next ballot. <Ext href={HASHSCAN_TX(d.sending.tx)}>Transaction</Ext>
          </>
        ) : d.sending.status === 'refused' ? (
          d.sending.message
        ) : busy ? (
          'Sending the delegation on Hedera testnet…'
        ) : d.current === undefined ? (
          'Reading the current delegate on chain…'
        ) : d.current === null ? (
          <>
            The current delegate could not be read.{' '}
            <button type='button' onClick={d.reread} className={cx(s.link, 'relative before:absolute before:-inset-3')}>
              Retry
            </button>
          </>
        ) : (
          'The shared demo holder. Moving it sends a real testnet transaction and applies from the next ballot.'
        )}
      </p>
    </div>
  );
}
