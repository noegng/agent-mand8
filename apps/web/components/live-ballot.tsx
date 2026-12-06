'use client';
// Ballot picker and live loading in the browser (verifier A1, no server, no key).
// - Recorded ballots (deployments/evidence.json, the incident first): proofs already on chain, re-verified here. Each
//   result is kept per ballot, and the incident's follow-up is read ahead, so switching between them is instant.
// - Ballot opened from the site (Railway backend): "Live". Until the agents have voted, the page re-reads
//   every 8 s; a ballot not yet indexed by the mirror stays "pending", with no local fallback.
// - Sources unavailable on a recorded ballot: labelled local scenario, with a retry button.
// - Agents backend unreachable or paused: said once, with a retry; the recorded ballots stay verifiable.
import * as React from 'react';
import { Readouts, RingDisplay } from '@/components/calorimeter';
import { BallotDetails, DelegateRows, External, short } from '@/components/ballot-sections';
import { SiteNav } from '@/components/site-nav';
import { CaseStory, ORIGIN } from '@/components/case-story';
import { Lit, MaskLine, SectionHead } from '@/components/section-head';
import { Marquee } from '@/components/marquee';
import { Scramble } from '@/components/scramble';
import { Decode } from '@/components/decode';
import { Button } from '@/components/button';
import { ballots as recorded, INCIDENT, NEXT_BALLOT, loadBallot, localView, type Ballot, type BallotView } from '@/lib/ballot';
import { BACKEND_URL, currentDelegate, getStatus, HASHSCAN_TX, openBallot, type LastBallot, type Status } from '@/lib/backend';
import type { DelegateOption } from '@/components/delegation-picker';
import { cn } from '@/utils/cn';
import { RiArrowRightLine, RiErrorWarningLine, RiLoader4Line } from '@remixicon/react';

const LIVE = 'live';
const REFRESH_MS = 8_000;
const now = () => Math.floor(Date.now() / 1000);
const fmt = (amount: string) => new Intl.NumberFormat('en-US').format(BigInt(amount));
const and = new Intl.ListFormat('en', { type: 'conjunction' });
const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** The latest reading of one ballot; `attempt` orders readings so a slow old one never overwrites a newer one. */
type Reading = { attempt: number; ms: number } & ({ status: 'ready'; view: BallotView } | { status: 'failed' });
type Opening = { status: 'idle' } | { status: 'sending' } | { status: 'done'; tx: string } | { status: 'refused'; message: string };
/** The agents backend, as the page knows it: still asking, answered, or failed (said once, with a retry). */
export type AgentsState = { state: 'loading' } | { state: 'ok'; status: Status } | { state: 'failed' };

const idOf = (b: Ballot) => `${b.label}:${b.proposalId}`;

const liveBallot = (b: { proposalId: string; voteEnd: string }): Ballot & { voteEnd: string } => ({
  label: LIVE,
  proposalId: b.proposalId,
  voteEnd: b.voteEnd,
  title: 'Live ballot',
  origin: 'live',
  note: 'Ballot opened from this site: both agents read it, vote and publish their rationale, with no human in the loop.',
});

/** What this browser just checked, counted from the view itself. */
function checkedLine(view: BallotView, ms: number) {
  const mandates = view.mandates.filter((m) => m.mandate).length;
  const votes = view.rows.filter((r) => r.verdict.status !== 'pending').length;
  const rationales = view.rows.filter((r) => r.rationale).length;
  const read = [count(mandates, 'mandate'), view.report ? 'a treasury report' : null, count(votes, 'vote'), rationales ? count(rationales, 'rationale') : null];
  return `Recomputed in this browser in ${(ms / 1000).toFixed(1)} s from ${and.format(read.filter((x) => x !== null))}.`;
}

/** Placeholder rows at the height of the real ones, so the ledger does not jump when the verdicts land. */
function RowSkeletons({ rows, label }: { rows: number; label: string }) {
  return (
    <div className='flex flex-col' role='status'>
      <span className='sr-only'>{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} aria-hidden className='flex min-h-[120px] items-center gap-3 border-b border-dashed border-line text-meta text-steel'>
          {i === 0 && (
            <>
              <RiLoader4Line className='size-4 animate-spin' />
              {label}
            </>
          )}
        </div>
      ))}
    </div>
  );
}

function Notice({ children, onRetry }: { children: React.ReactNode; onRetry: () => void }) {
  return (
    <div className='flex w-full flex-wrap items-center gap-3 rounded-[16px] border border-line bg-panel px-4 py-3 text-meta text-steel' role='status'>
      <RiErrorWarningLine className='size-4 shrink-0 text-ink' aria-hidden />
      <span className='flex-1'>{children}</span>
      <Button variant='secondary' size='sm' onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

export function LiveBallot({ delegates, how, delegation }: { delegates: DelegateOption[]; how: React.ReactNode; delegation: React.ReactNode }) {
  const [live, setLive] = React.useState<(Ballot & { voteEnd: string }) | null>(null);
  const [selected, setSelected] = React.useState(INCIDENT);
  const [attempt, setAttempt] = React.useState(0);
  const [readings, setReadings] = React.useState<Record<string, Reading>>({});
  const [agents, setAgents] = React.useState<AgentsState>({ state: 'loading' });
  const [statusAttempt, setStatusAttempt] = React.useState(0);
  const [opening, setOpening] = React.useState<Opening>({ status: 'idle' });
  const [carrier, setCarrier] = React.useState<string | null>(null);
  const [ctaInView, setCtaInView] = React.useState(true);
  const requested = React.useRef(new Set<string>());
  const heroCta = React.useRef<HTMLDivElement>(null);
  const channels = React.useRef<HTMLDivElement>(null);
  const indicator = React.useRef<HTMLSpanElement>(null);

  const list = live ? [live, ...recorded] : recorded;
  const ballot = list.find((b) => b.label === selected) ?? recorded[0];
  const isLive = ballot.label === LIVE;
  // Kept while the same ballot is re-read: no flash back to "loading" every 8 s, nor when coming back to a ballot.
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
        // The verifier's own wording stays in the console for debugging; the page says it in plain English.
        console.warn('[ballot] sources unavailable:', e);
        keep({ attempt: n, ms: 0, status: 'failed' });
      },
    );
  }, []);

  React.useEffect(() => read(ballot, attempt), [read, ballot, attempt]);
  // The incident's follow-up is one click away on arrival: read it ahead, once the first ballot is in, so the two
  // readings do not compete for the mirror node.
  const firstIn = Object.keys(readings).length > 0;
  React.useEffect(() => {
    const next = recorded.find((b) => b.label === NEXT_BALLOT);
    if (firstIn && next) read(next, 0);
  }, [read, firstIn]);

  // Backend state (agents, last opened ballot), on load and on retry.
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

  // The demo holder's delegate, read on chain.
  React.useEffect(() => {
    currentDelegate().then((address) => {
      const option = delegates.find((d) => d.address.toLowerCase() === address);
      if (option) setCarrier(option.name);
    });
  }, [delegates]);

  // The ballot indicator follows the chosen ballot. Measured and written straight to the DOM (no render); it appears
  // in place the first time, and only slides after that.
  React.useLayoutEffect(() => {
    const box = channels.current;
    const bar = indicator.current;
    if (!box || !bar) return;
    const place = () => {
      const btn = box.querySelector<HTMLElement>(`[data-ballot="${selected}"]`) ?? box.querySelector<HTMLElement>('[data-ballot]');
      if (!btn) return;
      bar.style.setProperty('--x', `${btn.offsetLeft}px`);
      bar.style.setProperty('--y', `${btn.offsetTop}px`);
      bar.style.setProperty('--w', `${btn.offsetWidth}px`);
      bar.style.setProperty('--h', `${btn.offsetHeight}px`);
      if (!bar.dataset.ready) requestAnimationFrame(() => (bar.dataset.ready = ''));
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => observer.disconnect();
  }, [selected, live]);

  // The nav repeats the primary action only once the hero's button has left the screen.
  React.useEffect(() => {
    const el = heroCta.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setCtaInView(entry.isIntersecting), { rootMargin: '-64px 0px 0px 0px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Live ballot: re-read while a vote is missing (or the mirror has not indexed it yet) and the voting window is open.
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
  const missing = view?.rows.some((r) => r.verdict.status === 'pending');
  // The five states a reader must tell apart: still resolving, verified, missing evidence, source unavailable, local example.
  const stateLabel = isLive
    ? waiting
      ? 'Transaction pending'
      : 'Live · verified in your browser'
    : !shown
      ? 'Resolving…'
      : sourcesDown
        ? 'Sources unavailable · local example'
        : missing
          ? 'Missing evidence'
          : 'Verified in your browser';
  const liveFailed = isLive && !waiting && shown?.status === 'failed';
  const sending = opening.status === 'sending';
  const paused = agents.state === 'ok' ? (agents.status.paused ?? null) : null;
  const canOpen = BACKEND_URL !== null && agents.state !== 'failed' && !paused;

  const status = (
    <p className='max-w-[48ch] text-meta text-steel' role='status'>
      {agents.state === 'failed' ? (
        <>
          The agents’ backend is unreachable, so no new ballot can open. The recorded ballots stay verifiable.{' '}
          <button type='button' onClick={retryStatus} className='relative font-medium text-ink underline decoration-hair before:absolute before:-inset-3 hover:decoration-steel'>
            Retry
          </button>
        </>
      ) : paused ? (
        <>Agents paused ({paused}). The recorded ballots stay verifiable in your browser.</>
      ) : sending ? (
        'Opening a proposal on the Hedera Governor…'
      ) : opening.status === 'done' ? (
        <>
          Ballot opened (<External href={HASHSCAN_TX(opening.tx)}>transaction</External>). The ring fills as both delegates vote.
        </>
      ) : opening.status === 'refused' ? (
        opening.message
      ) : BACKEND_URL ? (
        'Opens a real testnet proposal. Both AI delegates read it and vote on their own within a minute.'
      ) : null}
    </p>
  );
  const verified = isLive || stateLabel.startsWith('Verified');

  return (
    <>
      <SiteNav agents={agents} onRetry={retryStatus} onOpen={canOpen ? open : undefined} sending={sending} ctaShown={!ctaInView} />

      {/* The split: on wide screens the hero and the instrument panel scroll on the left while the ring stays pinned
          on the right, so every choice made in the panel shows on the ring at once. On phones: hero, ring, panel. */}
      <div id='top' className='mx-auto grid w-full max-w-[1600px] grid-cols-1 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,44%)] lg:gap-x-12 lg:px-10'>
        <header className='relative z-10 flex min-h-[92svh] flex-col justify-end gap-10 pt-28 pb-12 lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:min-h-[100svh] lg:pb-14'>
          <div className='intro-fade flex items-center gap-4 label text-steel lg:max-w-[52%]' style={{ '--d': '1500ms' } as React.CSSProperties}>
            <span className='text-ink'>AM-8</span>
            <span>Mandated voting delegates</span>
            <span aria-hidden className='h-px flex-1 bg-line' />
            <span className='hidden sm:inline'>Hedera testnet</span>
          </div>
          <h1 className='display text-giant text-ink'>
            <span className='drift-left block'>
              <MaskLine text='Every vote,' className='intro-word' />
            </span>
            <span className='drift-right block'>
              <MaskLine text='*checked* against' start={2} className='intro-word' />
            </span>
            <span className='drift-left block'>
              <MaskLine text='its mandate.' start={4} className='intro-word' />
            </span>
          </h1>
          <div className='intro-fade grid gap-8 sm:grid-cols-2 lg:max-w-[54%]' style={{ '--d': '1950ms' } as React.CSSProperties}>
            <p className='max-w-[40ch] text-lead text-steel'>
              AI delegates publish a mandate on Hedera before each ballot. <span className='text-ink'>This page reads the chain and checks every vote against it.</span>{' '}
              No server to take at its word.
            </p>
            <div ref={heroCta} className='flex flex-col items-start gap-4'>
              {canOpen && (
                <Button size='lg' onClick={open} busy={sending} magnetic>
                  <Scramble text='Open a live ballot' />
                </Button>
              )}
              {status}
            </div>
          </div>
        </header>

        <div className='flex flex-col pb-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pb-0'>
          <div className='flex flex-col items-center gap-6 lg:sticky lg:top-[8vh] lg:h-[86vh] lg:justify-center'>
            {sourcesDown && <Notice onRetry={retry}>Hedera or ENS did not answer, so this is the local example: same rule, but its identifiers are not on chain.</Notice>}
            <RingDisplay rows={view?.rows ?? []} />
            <div className='flex w-full max-w-[560px] flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-4 label text-steel'>
              <span className='min-w-0 truncate'>
                <span className='text-ink'>#{short(view?.proposal.proposalId ?? ballot.proposalId)}</span>
                {view &&
                  (view.rows.some((r) => r.verdict.status !== 'pending' && r.verdict.clause === 'unknown-action') ? (
                    <> · transfer {fmt(view.proposal.allocation)} to an unlisted address</>
                  ) : (
                    <> · commit {fmt(view.proposal.allocation)}{view.report && ` of ${fmt(view.report.treasury)}`}</>
                  ))}
              </span>
              <span className={cn('inline-flex items-center gap-2', verified ? 'text-ink' : 'text-steel')}>
                <span aria-hidden className={cn('size-1.5 rounded-full', isLive ? 'bg-live' : verified ? 'bg-for' : 'bg-hair', waiting && 'animate-pulse')} />
                <Decode text={stateLabel} />
              </span>
            </div>
            {view && waiting && (
              <p className='flex items-center gap-2 text-meta text-steel' role='status'>
                <RiLoader4Line className='size-4 animate-spin' aria-hidden />
                Waiting for both delegates to vote
              </p>
            )}
          </div>
        </div>

        <section id='ballot' aria-label='Ballot console' className='flex min-w-0 flex-col gap-14 pt-10 pb-24 lg:col-start-1 lg:row-start-2 lg:pt-24 lg:pb-32'>
          <SectionHead index='01' label='Instrument' title='Pick a ballot, *watch* the verdict.' />

          <nav aria-label='Ballots'>
            <div ref={channels} role='group' aria-label='Ballot shown' className='relative isolate flex flex-col border-t border-line'>
              {/* One highlight that slides to the chosen ballot. */}
              <span
                ref={indicator}
                aria-hidden
                className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-(--h) translate-y-(--y) rounded-[18px] bg-panel opacity-0 data-[ready]:opacity-100 data-[ready]:transition-[translate,height] data-[ready]:duration-700 data-[ready]:ease-expo'
              />
              {list.map((b, i) => {
                const active = b.label === ballot.label;
                return (
                  <button
                    key={b.label}
                    type='button'
                    data-ballot={b.label}
                    aria-pressed={active}
                    onClick={() => setSelected(b.label)}
                    className={cn(
                      'group/ch grid grid-cols-[2.75rem_minmax(0,1fr)] items-baseline gap-x-2 gap-y-1 border-b border-line px-4 py-5 text-left transition-[color,border-color] duration-300 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto]',
                      active ? 'border-transparent text-ink' : 'text-steel hover:text-ink',
                    )}
                  >
                    <span className='font-mono text-meta'>{String(i + 1).padStart(2, '0')}</span>
                    <span className='display flex items-center gap-3 text-[clamp(1.5rem,2.4vw,2.25rem)] leading-none transition-[translate] duration-500 ease-expo group-hover/ch:translate-x-2'>
                      {b.label === LIVE && <span aria-hidden className='size-2 rounded-full bg-live' />}
                      {b.title}
                    </span>
                    <span className={cn('col-start-2 label sm:col-start-3', b.origin === 'injected' ? 'text-diverge' : '')}>{ORIGIN[b.origin]}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          <div key={`${ballot.label}:${view ? 'v' : '-'}`} className='animate-enter'>
            <CaseStory ballot={ballot} view={view} onSelect={setSelected} />
          </div>

          <Readouts rows={view?.rows ?? []} />

          <p className='flex flex-wrap items-center gap-x-4 gap-y-1 text-ui text-steel'>
            <span>
              The demo holder’s votes go to <b className='font-medium text-ink'>{carrier ?? '…'}</b> today.
            </span>
            <a href='#delegation' className='group/d inline-flex min-h-11 items-center gap-1.5 text-ink underline decoration-hair underline-offset-4 hover:decoration-ink'>
              Change delegate
              <RiArrowRightLine className='size-4 transition-[translate] duration-300 ease-expo group-hover/d:translate-x-1' aria-hidden />
            </a>
          </p>
        </section>
      </div>

      <section aria-label='Votes and verdicts' className='mx-auto flex w-full max-w-[1600px] flex-col gap-14 px-5 pb-28 sm:px-8 lg:px-10'>
        <SectionHead index='02' label='The record' title='Who voted what, against what the mandate *required*.' />
        <div className='flex flex-col'>
          {view ? (
            <DelegateRows key={idOf(ballot)} view={view} />
          ) : liveFailed ? (
            <Notice onRetry={retry}>This ballot could not be read from the Hedera mirror.</Notice>
          ) : (
            <RowSkeletons rows={delegates.length} label={isLive ? 'Waiting for the Hedera mirror…' : 'Recomputing the verdicts in your browser…'} />
          )}
          <div className='flex min-h-16 flex-wrap items-center justify-between gap-3 pt-5'>
            <p className='label text-steel'>
              {shown?.status === 'ready' && view?.source === 'live' && !waiting ? checkedLine(shown.view, shown.ms) : 'Every figure above is computed in this tab, from public records.'}
            </p>
            {shown?.status === 'ready' && view?.source === 'live' && !waiting && (
              <Button variant='secondary' size='sm' busy={!current} onClick={retry}>
                Verify again
              </Button>
            )}
          </div>
        </div>
      </section>

      <Marquee />

      <section id='verify' className='mx-auto flex w-full max-w-[1600px] flex-col gap-20 px-5 py-28 sm:px-8 lg:px-10 lg:py-40'>
        <SectionHead index='03' label='Evidence' title='The arithmetic, *redone* here.' />
        <Lit
          className='display max-w-[26ch] text-[clamp(1.75rem,3.6vw,3.5rem)] leading-[1.02] tracking-[-0.045em] text-ink'
          text={`Nothing on this page is taken on *trust.* Your browser fetched the mandates, the treasury report and both votes from public records, then did the sums below. ${
            view?.source === 'live' ? 'Every identifier opens on HashScan.' : 'This is local demo data: its identifiers are not on chain.'
          }`}
        />
        {view ? <BallotDetails view={view} /> : <p className='text-ui text-steel'>Loading the ballot…</p>}
      </section>

      {how}

      {delegation}
    </>
  );
}
