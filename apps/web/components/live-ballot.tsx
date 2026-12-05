'use client';
// Ballot picker and live loading in the browser (verifier A1, no server, no key).
// - Recorded ballots (deployments/evidence.json, the incident first): proofs already on chain, re-verified here.
// - Ballot opened from the site (Railway backend): "Live". Until the agents have voted, the page re-reads
//   every 8 s; a ballot not yet indexed by the mirror stays "pending", with no local fallback.
// - Sources unavailable on a recorded ballot: labelled local scenario, with a retry button.
// - Agents backend unreachable or paused: said once, with a retry; the recorded ballots stay verifiable.
import * as React from 'react';
import { Calorimeter } from '@/components/calorimeter';
import { BallotDetails, DelegateRows, External, short } from '@/components/ballot-sections';
import { SiteNav } from '@/components/site-nav';
import { CaseStory } from '@/components/case-story';
import { ballots as recorded, INCIDENT, loadBallot, localView, type Ballot, type BallotView } from '@/lib/ballot';
import { BACKEND_URL, currentDelegate, getStatus, HASHSCAN_TX, openBallot, type LastBallot, type Status } from '@/lib/backend';
import type { DelegateOption } from '@/components/delegation-picker';
import { cn } from '@/utils/cn';
import { RiArrowRightLine, RiErrorWarningLine, RiLoader4Line } from '@remixicon/react';

const LIVE = 'live';
const REFRESH_MS = 8_000;
const now = () => Math.floor(Date.now() / 1000);
const fmt = (amount: string) => new Intl.NumberFormat('en-US').format(BigInt(amount));

type Result = { key: string; label: string } & ({ status: 'ready'; view: BallotView } | { status: 'failed'; message: string });
type Opening = { status: 'idle' } | { status: 'sending' } | { status: 'done'; tx: string } | { status: 'refused'; message: string };
/** The agents backend, as the page knows it: still asking, answered, or failed (said once, with a retry). */
export type AgentsState = { state: 'loading' } | { state: 'ok'; status: Status } | { state: 'failed' };

const liveBallot = (b: { proposalId: string; voteEnd: string }): Ballot & { voteEnd: string } => ({
  label: LIVE,
  proposalId: b.proposalId,
  voteEnd: b.voteEnd,
  title: 'Live ballot',
  origin: 'live',
  note: 'Ballot opened from this site: both agents read it, vote and publish their rationale, with no human in the loop.',
});

export function LiveBallot({ delegates, how, delegation }: { delegates: DelegateOption[]; how: React.ReactNode; delegation: React.ReactNode }) {
  const [live, setLive] = React.useState<(Ballot & { voteEnd: string }) | null>(null);
  const [selected, setSelected] = React.useState(INCIDENT);
  const [attempt, setAttempt] = React.useState(0);
  const [result, setResult] = React.useState<Result | null>(null);
  const [agents, setAgents] = React.useState<AgentsState>({ state: 'loading' });
  const [statusAttempt, setStatusAttempt] = React.useState(0);
  const [opening, setOpening] = React.useState<Opening>({ status: 'idle' });
  const [carrier, setCarrier] = React.useState<string | null>(null);

  const list = live ? [live, ...recorded] : recorded;
  const ballot = list.find((b) => b.label === selected) ?? recorded[0];
  const isLive = ballot.label === LIVE;
  const key = `${ballot.label}:${ballot.proposalId}:${attempt}`;
  // Keep showing the same ballot while re-reading it: no flash back to "loading" every 8 s.
  const shown = result && result.label === `${ballot.label}:${ballot.proposalId}` ? result : null;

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

  React.useEffect(() => {
    let cancelled = false;
    const label = `${ballot.label}:${ballot.proposalId}`;
    loadBallot(ballot).then(
      (view) => !cancelled && setResult({ key, label, status: 'ready', view }),
      (e: unknown) => {
        // The verifier's own wording stays in the console for debugging; the page says it in plain English.
        console.warn('[ballot] sources unavailable:', e);
        if (!cancelled) setResult({ key, label, status: 'failed', message: e instanceof Error ? e.message : String(e) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [ballot, key]);

  // Live ballot: re-read while a vote is missing (or the mirror has not indexed it yet) and the voting window is open.
  const waiting =
    isLive &&
    live !== null &&
    BigInt(live.voteEnd) > BigInt(now()) &&
    (!shown || shown.status === 'failed' || shown.view.rows.some((r) => r.verdict.status === 'pending'));
  React.useEffect(() => {
    if (!waiting || shown?.key !== key) return;
    const timer = setTimeout(() => setAttempt((n) => n + 1), REFRESH_MS);
    return () => clearTimeout(timer);
  }, [waiting, shown, key]);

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
      setOpening({ status: 'refused', message: `Could not open a ballot: ${reply.error}. The recorded ballots below are still verified in your browser.` });
    }
  }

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
  const canOpen = BACKEND_URL && agents.state !== 'failed' && !paused;

  return (
    <>
      <SiteNav agents={agents} onRetry={retryStatus} onOpen={canOpen ? open : undefined} sending={sending} />

      <section id='ballot' className='mx-auto grid w-full max-w-[1440px] scroll-mt-20 gap-8 px-5 pt-8 pb-12 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:px-12 lg:pt-10'>
        {/* Left column, top: the hook, which ballot the instrument shows, and its story (directly above the panel on phones). */}
        <div className='flex flex-col gap-6 sm:gap-8 lg:col-start-1 lg:row-start-1 lg:pt-6'>
          <div className='flex flex-col gap-5'>
            <h1 className='text-[38px] leading-[1.04] font-semibold tracking-[-0.035em] text-balance text-ink sm:text-[52px] xl:text-[56px]'>
              Every vote, verified in your browser.
            </h1>
            <p className='max-w-[46ch] text-[16px] leading-relaxed text-steel sm:text-[18px]'>
              AI delegates publish a mandate on Hedera before each ballot; your browser checks every vote against it. No server to take at its
              word.
            </p>
          </div>

          <div className='flex flex-col gap-3'>
            <div role='radiogroup' aria-label='Ballot shown' className='flex w-fit max-w-full flex-wrap gap-1 rounded-lg border border-line bg-panel p-1'>
              {list.map((b) => {
                const active = b.label === ballot.label;
                return (
                  <button
                    key={b.label}
                    type='button'
                    role='radio'
                    aria-checked={active}
                    onClick={() => setSelected(b.label)}
                    className={cn(
                      'inline-flex h-10 items-center gap-2 rounded-md px-3.5 text-[14px] font-medium transition-colors',
                      active ? 'bg-ink text-ground' : 'text-steel hover:text-ink',
                    )}
                  >
                    {b.label === LIVE && <span aria-hidden className='size-2 rounded-full bg-live' />}
                    {b.title}
                  </button>
                );
              })}
            </div>
          </div>
          <CaseStory ballot={ballot} view={view} onSelect={setSelected} />
        </div>

        {/* Right: the instrument panel. */}
        <div className='flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-panel lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start'>
          <div className='flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4'>
            <p className='min-w-0 font-mono text-[13px] text-steel'>
              <span className='text-ink'>Proposal #{short(view?.proposal.proposalId ?? ballot.proposalId)}</span>
              {view &&
                (view.rows.some((r) => r.verdict.status !== 'pending' && r.verdict.clause === 'unknown-action') ? (
                  <> · transfer {fmt(view.proposal.allocation)} to an unlisted address</>
                ) : (
                  <> · commit {fmt(view.proposal.allocation)}{view.report && ` of ${fmt(view.report.treasury)}`} treasury tokens</>
                ))}
            </p>
            <span
              className={cn(
                'inline-flex h-7 items-center gap-2 rounded-full border px-3 text-[12px] font-medium',
                isLive ? 'border-live/60 text-ink' : 'border-hair text-steel',
              )}
            >
              {isLive && <span aria-hidden className={cn('size-2 rounded-full bg-live', waiting && 'animate-pulse')} />}
              {stateLabel}
            </span>
          </div>

          <div className='flex flex-col gap-4 p-5 sm:px-6 sm:pt-3 sm:pb-6'>
            {sourcesDown && shown?.status === 'failed' && (
              <div className='flex flex-wrap items-center gap-3 rounded-lg border border-steel/40 bg-panel-2 px-4 py-3 text-[13px] text-steel' role='status'>
                <RiErrorWarningLine className='size-4 text-ink' aria-hidden />
                <span className='flex-1'>
                  Hedera or ENS did not answer, so this is the local example: same rule, but its identifiers are not on chain.
                </span>
                <button type='button' onClick={() => setAttempt((n) => n + 1)} className='rounded-md border border-hair px-3 py-1 font-medium text-ink hover:border-steel'>
                  Retry
                </button>
              </div>
            )}
            {view && waiting && (
              <p className='flex items-center gap-2 text-[13px] text-steel' role='status'>
                <RiLoader4Line className='size-4 animate-spin' aria-hidden />
                Waiting for both delegates to vote
              </p>
            )}

            <Calorimeter rows={view?.rows ?? []} />

            {view ? (
              <DelegateRows view={view} />
            ) : liveFailed ? (
              <p className='flex flex-wrap items-center gap-3 rounded-lg border border-steel/40 px-4 py-3 text-[13px] text-steel' role='status'>
                <RiErrorWarningLine className='size-4 text-ink' aria-hidden />
                <span className='flex-1'>This ballot could not be read from the Hedera mirror.</span>
                <button type='button' onClick={() => setAttempt((n) => n + 1)} className='rounded-md border border-hair px-3 py-1 font-medium text-ink hover:border-steel'>
                  Retry
                </button>
              </p>
            ) : (
              <p className='flex items-center gap-2 rounded-lg border border-dashed border-line px-4 py-4 text-[13px] text-steel' role='status'>
                <RiLoader4Line className='size-4 animate-spin' aria-hidden />
                {isLive
                  ? 'Waiting for the Hedera mirror…'
                  : 'Recomputing the verdicts in your browser…'}
              </p>
            )}
          </div>
        </div>
        {/* Left column, bottom: the live demo, opening a ballot and who carries the demo holder's votes (below the panel on phones). */}
        <div className='flex flex-col gap-6 lg:col-start-1 lg:row-start-2'>
          <div className='flex flex-col gap-3'>
            <div className='flex flex-wrap gap-3'>
              {canOpen && (
                <button
                  type='button'
                  onClick={open}
                  disabled={sending}
                  className='inline-flex h-12 items-center gap-2 rounded-md bg-cta px-6 font-semibold text-cta-ink transition-opacity hover:opacity-90 disabled:cursor-progress disabled:opacity-70'
                >
                  {sending && <RiLoader4Line className='size-4 animate-spin' aria-hidden />}
                  {sending ? 'Transaction in progress…' : 'Open a ballot'}
                </button>
              )}
              <a
                href='#how'
                className='inline-flex h-12 items-center rounded-md border border-hair px-6 font-semibold text-ink no-underline transition-colors hover:border-steel'
              >
                How verification works
              </a>
            </div>
            <p className={cn('text-[14px] text-steel', opening.status === 'idle' && canOpen && 'max-sm:sr-only')} role='status'>
              {agents.state === 'failed' ? (
                <>
                  The agents’ backend is unreachable, so no new ballot can open. The recorded ballots below are still verified in your browser.{' '}
                  <button type='button' onClick={retryStatus} className='font-medium text-ink underline'>
                    Retry
                  </button>
                </>
              ) : paused ? (
                <>Agents paused ({paused}). The recorded ballots below are still verified in your browser.</>
              ) : opening.status === 'done' ? (
                <>
                  Ballot opened (<External href={HASHSCAN_TX(opening.tx)}>transaction</External>): the ring fills as both delegates vote
                </>
              ) : opening.status === 'refused' ? (
                opening.message
              ) : BACKEND_URL ? (
                'Both AI delegates vote on their own within a minute'
              ) : null}
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-6 text-[14px] text-steel'>
            <span>
              Shared testnet demo, today: the demo holder’s votes go to <b className='font-semibold text-ink'>{carrier ?? '…'}</b>
            </span>
            <a href='#delegation' className='inline-flex items-center gap-1 text-ink underline'>
              Change delegate
              <RiArrowRightLine className='size-4' aria-hidden />
            </a>
          </div>
        </div>
      </section>

      {how}

      <section id='verify' className='mx-auto flex w-full max-w-[1440px] scroll-mt-20 flex-col gap-8 px-5 py-20 sm:px-8 lg:px-12'>
        <div className='flex max-w-3xl flex-col gap-3'>
          <h2 className='text-[32px] leading-tight font-semibold tracking-[-0.03em] text-ink sm:text-[40px]'>What the verdict was computed from</h2>
          <p className='text-[17px] leading-relaxed text-steel'>
            The mandates published before the snapshot, and the proposal with its treasury report.{' '}
            {view?.source === 'live' ? 'Every identifier opens on HashScan.' : 'Local demo data: identifiers are not on chain.'}
          </p>
        </div>
        {view ? <BallotDetails view={view} /> : <p className='text-[14px] text-steel'>Loading the ballot…</p>}
      </section>

      {delegation}
    </>
  );
}
