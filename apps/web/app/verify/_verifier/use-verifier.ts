'use client';
// Everything the live verifier knows, without any markup: the ballots on show, the one selected and its reading,
// the agents backend, opening a live ballot, and the demo holder's delegation. Lifted from components/live-ballot.tsx
// and components/delegation-picker.tsx unchanged in behaviour, so every layout shows the same verified data.
import * as React from 'react';
import { ballots as recorded, INCIDENT, NEXT_BALLOT, loadBallot, localView, type Ballot, type BallotView } from '@/lib/ballot';
import { BACKEND_URL, currentDelegate, delegateTo, getStatus, openBallot, type LastBallot, type Status } from '@/lib/backend';
import deployment from '../../../../../deployments/testnet.json';

export const LIVE = 'live';
const REFRESH_MS = 8_000;
const now = () => Math.floor(Date.now() / 1000);
const and = new Intl.ListFormat('en', { type: 'conjunction' });
const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

const names: Record<string, string> = { reserve: 'Reserve', growth: 'Growth' };
export type DelegateOption = { key: string; address: string; name: string; minimumMonths: number; topic: string };
export const delegates: DelegateOption[] = deployment.delegates.map((d) => ({
  key: d.name,
  address: d.address,
  name: names[d.name] ?? d.name,
  minimumMonths: d.minimumMonths,
  topic: d.topic,
}));
export const governorAddress = deployment.governor;

type Reading = { attempt: number; ms: number } & ({ status: 'ready'; view: BallotView } | { status: 'failed' });
export type Opening = { status: 'idle' } | { status: 'sending' } | { status: 'done'; tx: string } | { status: 'refused'; message: string };
export type AgentsState = { state: 'loading' } | { state: 'ok'; status: Status } | { state: 'failed' };
export type Sending = { status: 'idle' } | { status: 'sending' } | { status: 'done'; tx: string; name: string } | { status: 'refused'; message: string };
/** The five states a reader must tell apart (jury-readiness B3). */
export type StateKind = 'resolving' | 'verified' | 'missing' | 'local' | 'pending' | 'live';

const idOf = (b: Ballot) => `${b.label}:${b.proposalId}`;
const liveBallot = (b: { proposalId: string; voteEnd: string }): Ballot & { voteEnd: string } => ({
  label: LIVE,
  proposalId: b.proposalId,
  voteEnd: b.voteEnd,
  title: 'Live ballot',
  origin: 'live',
  note: 'Opened from this site: both agents read it, vote and publish their rationale, with no human in the loop.',
});

/** What this browser just checked, counted from the view itself. */
function checkedLine(view: BallotView, ms: number) {
  const mandates = view.mandates.filter((m) => m.mandate).length;
  const votes = view.rows.filter((r) => r.verdict.status !== 'pending').length;
  const rationales = view.rows.filter((r) => r.rationale).length;
  const read = [count(mandates, 'mandate'), view.report ? 'a treasury report' : null, count(votes, 'vote'), rationales ? count(rationales, 'rationale') : null];
  return `Recomputed in this browser in ${(ms / 1000).toFixed(1)} s from ${and.format(read.filter((x) => x !== null))}.`;
}

export function useVerifier() {
  const [live, setLive] = React.useState<(Ballot & { voteEnd: string }) | null>(null);
  const [selected, setSelected] = React.useState(INCIDENT);
  const [attempt, setAttempt] = React.useState(0);
  const [readings, setReadings] = React.useState<Record<string, Reading>>({});
  const [agents, setAgents] = React.useState<AgentsState>({ state: 'loading' });
  const [statusAttempt, setStatusAttempt] = React.useState(0);
  const [opening, setOpening] = React.useState<Opening>({ status: 'idle' });
  const requested = React.useRef(new Set<string>());

  const list = live ? [live, ...recorded] : recorded;
  const ballot = list.find((b) => b.label === selected) ?? recorded[0];
  const isLive = ballot.label === LIVE;
  const shown = readings[idOf(ballot)] ?? null;

  const read = React.useCallback((b: Ballot, n: number) => {
    const id = idOf(b);
    if (requested.current.has(`${id}:${n}`)) return;
    requested.current.add(`${id}:${n}`);
    const started = performance.now();
    const keep = (r: Reading) => setReadings((prev) => (prev[id] && prev[id].attempt > n ? prev : { ...prev, [id]: r }));
    loadBallot(b).then(
      (view) => keep({ attempt: n, ms: performance.now() - started, status: 'ready', view }),
      (e: unknown) => {
        console.warn('[ballot] sources unavailable:', e);
        keep({ attempt: n, ms: 0, status: 'failed' });
      },
    );
  }, []);

  // A recorded ballot can be linked to: /verify#live-check opens on the agents' own decision. The hash only exists in
  // the browser, so it is read once after hydration rather than during render (which also runs on the server).
  React.useEffect(() => {
    const want = decodeURIComponent(window.location.hash.slice(1));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL, an external value
    if (recorded.some((b) => b.label === want)) setSelected(want);
  }, []);

  React.useEffect(() => read(ballot, attempt), [read, ballot, attempt]);
  // The incident's follow-up is one click away on arrival: read it ahead once the first ballot is in.
  const firstIn = Object.keys(readings).length > 0;
  React.useEffect(() => {
    const next = recorded.find((b) => b.label === NEXT_BALLOT);
    if (firstIn && next) read(next, 0);
  }, [read, firstIn]);

  React.useEffect(() => {
    if (!BACKEND_URL) return;
    let cancelled = false;
    getStatus().then((reply) => {
      if (cancelled) return;
      if (!reply.ok) return setAgents({ state: 'failed' });
      setAgents({ state: 'ok', status: reply.data });
      const last = reply.data.lastBallot;
      if (last && BigInt(last.voteEnd) > BigInt(now())) setLive(liveBallot(last));
    });
    return () => {
      cancelled = true;
    };
  }, [statusAttempt]);
  const retryStatus = () => {
    setAgents({ state: 'loading' });
    setStatusAttempt((n) => n + 1);
  };

  const waiting =
    isLive &&
    live !== null &&
    BigInt(live.voteEnd) > BigInt(now()) &&
    (!shown || shown.status === 'failed' || shown.view.rows.some((r) => r.verdict.status === 'pending'));
  const current = shown?.attempt === attempt;
  React.useEffect(() => {
    if (!waiting || !current) return;
    const timer = setTimeout(() => setAttempt((n) => n + 1), REFRESH_MS);
    return () => clearTimeout(timer);
  }, [waiting, current]);

  async function open() {
    setOpening({ status: 'sending' });
    const reply = await openBallot();
    if (reply.ok) {
      setLive(liveBallot(reply.data));
      setSelected(LIVE);
      setOpening({ status: 'done', tx: reply.data.tx });
    } else if (reply.retryAfterSeconds !== undefined) {
      // Every visitor shares one ballot and one cooldown: show the ballot already open rather than a dead end.
      const minutes = Math.ceil(reply.retryAfterSeconds / 60);
      const last: LastBallot | null | undefined = reply.lastBallot;
      if (last && BigInt(last.voteEnd) > BigInt(now())) {
        setLive(liveBallot(last));
        setSelected(LIVE);
        setOpening({ status: 'refused', message: `A ballot opened a few minutes ago is still running: showing it. A new one can open in ${minutes} min.` });
      } else {
        setOpening({ status: 'refused', message: `A ballot was opened less than 10 minutes ago: retry in ${minutes} min.` });
      }
    } else {
      setOpening({ status: 'refused', message: `Could not open a ballot: ${reply.error}. The recorded ballots stay verifiable in your browser.` });
    }
  }

  const retry = () => setAttempt((n) => n + 1);
  const view: BallotView | null = shown?.status === 'ready' ? shown.view : shown?.status === 'failed' && !isLive ? localView() : null;
  const sourcesDown = shown?.status === 'failed' && !isLive;
  const missing = view?.rows.some((r) => r.verdict.status === 'pending') ?? false;
  const state: StateKind = isLive ? (waiting ? 'pending' : 'live') : !shown ? 'resolving' : sourcesDown ? 'local' : missing ? 'missing' : 'verified';
  const stateLabel: Record<StateKind, string> = {
    pending: 'Transaction pending',
    live: 'Live · verified in your browser',
    resolving: 'Resolving…',
    local: 'Sources unavailable · local example',
    missing: 'Missing evidence',
    verified: 'Verified in your browser',
  };
  const liveFailed = isLive && !waiting && shown?.status === 'failed';
  const paused = agents.state === 'ok' ? (agents.status.paused ?? null) : null;
  const canOpen = BACKEND_URL !== null && agents.state !== 'failed' && !paused;
  /** The line under the open button: what it does, or why it cannot. */
  const openNote =
    agents.state === 'failed'
      ? 'The agents’ backend is unreachable, so no new ballot can open. The recorded ballots stay verifiable.'
      : paused
        ? `Agents paused (${paused}). The recorded ballots stay verifiable in your browser.`
        : opening.status === 'sending'
          ? 'Opening a proposal on the Hedera Governor…'
          : opening.status === 'refused'
            ? opening.message
            : opening.status === 'done'
              ? 'Ballot opened. Both delegates vote within a minute.'
              : BACKEND_URL
                ? 'Opens a real testnet proposal. Both AI delegates read it and vote on their own within a minute.'
                : null;
  const checked = shown?.status === 'ready' && view?.source === 'live' && !waiting ? checkedLine(shown.view, shown.ms) : null;

  return {
    /** Ballots on show: the live one first when there is one, then the recorded ones (incident first). */
    list,
    ballot,
    select: setSelected,
    view,
    state,
    stateLabel: stateLabel[state],
    isLive,
    waiting,
    liveFailed,
    /** True while a re-read of the current ballot is in flight. */
    rereading: !current,
    retry,
    checked,
    agents,
    retryStatus,
    canOpen,
    open,
    opening,
    openNote,
  };
}
export type Verifier = ReturnType<typeof useVerifier>;

/** The demo holder's delegate, read on chain, and the move to the other delegate (signed by the backend). */
export function useDelegation() {
  // undefined: still reading the chain; null: the read failed.
  const [current, setCurrent] = React.useState<string | null | undefined>(undefined);
  const [reads, setReads] = React.useState(0);
  const [sending, setSending] = React.useState<Sending>({ status: 'idle' });

  React.useEffect(() => {
    currentDelegate().then(setCurrent);
  }, [reads]);
  const reread = () => {
    setCurrent(undefined);
    setReads((n) => n + 1);
  };
  const carrier = delegates.find((d) => d.address.toLowerCase() === current) ?? null;

  async function moveTo(key: string) {
    const target = delegates.find((d) => d.key === key);
    if (!target) return;
    setSending({ status: 'sending' });
    const reply = await delegateTo(target.key);
    if (reply.ok) {
      setCurrent(target.address.toLowerCase());
      setSending({ status: 'done', tx: reply.data.tx, name: target.name });
    } else if (reply.retryAfterSeconds !== undefined) {
      setSending({ status: 'refused', message: `Another transaction is in progress: retry in ${reply.retryAfterSeconds} s.` });
    } else {
      setSending({ status: 'refused', message: `Delegation failed: ${reply.error}.` });
    }
  }

  return { current, carrier, reread, sending, moveTo, enabled: BACKEND_URL !== null };
}
export type Delegation = ReturnType<typeof useDelegation>;
