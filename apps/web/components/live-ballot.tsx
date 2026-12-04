'use client';
// Ballot picker and live loading in the browser (verifier A1, no server, no key).
// - Recorded ballots (deployments/ballots.json): "Replay", proofs already on chain.
// - Ballot opened from the site (Railway backend): "Live". Until the agents have voted, the page re-reads
//   every 8 s; a ballot not yet indexed by the mirror stays "pending", with no local fallback.
// - Sources unavailable on a recorded ballot: labelled local scenario, with a retry button.
import * as React from 'react';
import { Calorimeter } from '@/components/calorimeter';
import { BallotDetails, DelegateRows, External, short } from '@/components/ballot-sections';
import { SiteNav } from '@/components/site-nav';
import { ballots as recorded, ballotTitle, loadBallot, localView, type Ballot, type BallotView } from '@/lib/ballot';
import { BACKEND_URL, currentDelegate, getStatus, HASHSCAN_TX, openBallot, type Status } from '@/lib/backend';
import type { DelegateOption } from '@/components/delegation-picker';
import { cn } from '@/utils/cn';
import { RiArrowRightLine, RiErrorWarningLine, RiLoader4Line } from '@remixicon/react';

const LIVE = 'live';
const REFRESH_MS = 8_000;
const now = () => Math.floor(Date.now() / 1000);
const fmt = (amount: string) => new Intl.NumberFormat('en-US').format(BigInt(amount));

type Result = { key: string; label: string } & ({ status: 'ready'; view: BallotView } | { status: 'failed'; message: string });
type Opening = { status: 'idle' } | { status: 'sending' } | { status: 'done'; tx: string } | { status: 'refused'; message: string };

const liveBallot = (b: { proposalId: string; voteEnd: string }): Ballot & { voteEnd: string } => ({
  label: LIVE,
  proposalId: b.proposalId,
  voteEnd: b.voteEnd,
  note: 'Ballot opened from this site: both agents read it, vote and publish their rationale, with no human in the loop.',
});

export function LiveBallot({ delegates, how, delegation }: { delegates: DelegateOption[]; how: React.ReactNode; delegation: React.ReactNode }) {
  const [live, setLive] = React.useState<(Ballot & { voteEnd: string }) | null>(null);
  const [selected, setSelected] = React.useState(recorded[0].label);
  const [attempt, setAttempt] = React.useState(0);
  const [result, setResult] = React.useState<Result | null>(null);
  const [agents, setAgents] = React.useState<Status | null>(null);
  const [opening, setOpening] = React.useState<Opening>({ status: 'idle' });
  const [carrier, setCarrier] = React.useState<string | null>(null);

  const list = live ? [live, ...recorded] : recorded;
  const ballot = list.find((b) => b.label === selected) ?? recorded[0];
  const isLive = ballot.label === LIVE;
  const key = `${ballot.label}:${ballot.proposalId}:${attempt}`;
  // Keep showing the same ballot while re-reading it: no flash back to "loading" every 8 s.
  const shown = result && result.label === `${ballot.label}:${ballot.proposalId}` ? result : null;

  // Backend state (agents, last opened ballot) and the demo holder's delegate, on load.
  React.useEffect(() => {
    getStatus().then((reply) => {
      if (!reply.ok) return;
      setAgents(reply.data);
      const last = reply.data.lastBallot;
      if (last && BigInt(last.voteEnd) > BigInt(now())) setLive(liveBallot(last));
    });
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
      (e: unknown) => !cancelled && setResult({ key, label, status: 'failed', message: e instanceof Error ? e.message : String(e) }),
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
      const minutes = Math.ceil(reply.retryAfterSeconds / 60);
      setOpening({ status: 'refused', message: `A ballot was opened less than 10 minutes ago: retry in ${minutes} min.` });
    } else {
      setOpening({ status: 'refused', message: `Could not open a ballot: ${reply.error}.` });
    }
  }

  const view: BallotView | null = shown?.status === 'ready' ? shown.view : shown?.status === 'failed' && !isLive ? localView() : null;
  const sourcesDown = shown?.status === 'failed' && !isLive;
  const stateLabel = isLive ? (waiting ? 'Transaction pending' : 'Live') : sourcesDown ? 'Local demo data' : 'Replay';
  const sending = opening.status === 'sending';

  return (
    <>
      <SiteNav agents={agents} onOpen={BACKEND_URL ? open : undefined} sending={sending} />

      <section id='ballot' className='mx-auto grid w-full max-w-[1440px] scroll-mt-20 gap-8 px-5 pt-8 pb-12 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:px-12 lg:pt-10'>
        {/* Left column, top: the hook, the action, and which ballot the instrument shows (directly above the panel on phones). */}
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
            <div className='flex flex-wrap gap-3'>
              {BACKEND_URL && (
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
            <p className={cn('text-[14px] text-steel', opening.status === 'idle' && 'max-sm:sr-only')} role='status'>
              {opening.status === 'done' ? (
                <>
                  Ballot opened (<External href={HASHSCAN_TX(opening.tx)}>transaction</External>). Both delegates vote within a minute; the ring fills
                  as their votes are confirmed.
                </>
              ) : opening.status === 'refused' ? (
                opening.message
              ) : BACKEND_URL ? (
                'Opens “commit 30,000 of 100,000 tokens”: both delegates vote on their own within a minute.'
              ) : null}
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
                    {b.label === LIVE ? 'Live ballot' : (ballotTitle[b.label] ?? b.label)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: the instrument panel. */}
        <div className='flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-panel lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start shadow-[0_30px_90px_-40px_var(--color-glow)]'>
          <div className='flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4'>
            <p className='min-w-0 font-mono text-[13px] text-steel'>
              <span className='text-ink'>Proposal #{short(view?.proposal.proposalId ?? ballot.proposalId)}</span>
              {view && <> · commit {fmt(view.proposal.allocation)}{view.report && ` of ${fmt(view.report.treasury)}`} treasury tokens</>}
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
                <span className='flex-1'>Testnet sources unavailable ({shown.message}). Showing the local demo data.</span>
                <button type='button' onClick={() => setAttempt((n) => n + 1)} className='rounded-md border border-hair px-3 py-1 font-medium text-ink hover:border-steel'>
                  Retry
                </button>
              </div>
            )}
            {view && waiting && (
              <p className='flex items-center gap-2 text-[13px] text-steel' role='status'>
                <RiLoader4Line className='size-4 animate-spin' aria-hidden />
                Transaction pending: not all agents have voted yet. Refreshing every 8 s.
              </p>
            )}

            <Calorimeter rows={view?.rows ?? []} />

            {view ? (
              <DelegateRows view={view} />
            ) : (
              <p className='flex items-center gap-2 rounded-lg border border-dashed border-line px-4 py-4 text-[13px] text-steel' role='status'>
                <RiLoader4Line className='size-4 animate-spin' aria-hidden />
                {isLive
                  ? 'Transaction pending: the Hedera mirror is indexing the ballot…'
                  : 'Reading ENS, the Hedera mirror and the Governor, then recomputing the verdicts in your browser…'}
              </p>
            )}
          </div>
        </div>
        {/* Left column, bottom: what the selected ballot is, and who carries the demo holder's votes (below the panel on phones). */}
        <div className='flex flex-col gap-6 lg:col-start-1 lg:row-start-2'>
          <p className='max-w-[52ch] text-[14px] text-steel'>
            {isLive ? ballot.note : `${ballot.note}. Replay: recorded ballot, proofs already on chain.`}
          </p>
          <div className='flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-6 text-[14px] text-steel'>
            <span>
              Delegate carrying the demo holder’s votes: <b className='font-semibold text-ink'>{carrier ?? '…'}</b>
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
            {ballotTitle[ballot.label] ?? 'Live ballot'}: the mandates each delegate had published before the snapshot, and the proposal with
            the treasury report its rationale cites.{' '}
            {view?.source === 'live' ? 'Every identifier opens on HashScan.' : 'Local demo data: identifiers are not on chain.'}
          </p>
        </div>
        {view ? <BallotDetails view={view} /> : <p className='text-[14px] text-steel'>Loading the ballot…</p>}
      </section>

      {delegation}
    </>
  );
}
