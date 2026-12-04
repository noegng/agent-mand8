'use client';
// Ballot picker and live loading in the browser (verifier A1, no server, no key).
// - Recorded ballots (deployments/ballots.json): "Replay", proofs already on chain.
// - Ballot opened from the site (Railway backend): "Live". Until the agents have voted, the page re-reads
//   every 8 s; a ballot not yet indexed by the mirror stays "pending", with no local fallback.
// - Sources unavailable on a recorded ballot: labelled local scenario, with a retry button.
import * as React from 'react';
import * as Alert from '@/components/ui/alert';
import * as Badge from '@/components/ui/badge';
import * as Button from '@/components/ui/button';
import * as SegmentedControl from '@/components/ui/segmented-control';
import { BallotSections } from '@/components/ballot-sections';
import { ballots as recorded, ballotTitle, loadBallot, localView, type Ballot, type BallotView } from '@/lib/ballot';
import { BACKEND_URL, getStatus, HASHSCAN_TX, openBallot, type Status } from '@/lib/backend';
import { RiErrorWarningFill, RiInformationFill, RiLoader4Line } from '@remixicon/react';

const LIVE = 'live';
const REFRESH_MS = 8_000;
const now = () => Math.floor(Date.now() / 1000);

type Result = { key: string; label: string } & ({ status: 'ready'; view: BallotView } | { status: 'failed'; message: string });
type Opening = { status: 'idle' } | { status: 'sending' } | { status: 'done'; tx: string } | { status: 'refused'; message: string };

const liveBallot = (b: { proposalId: string; voteEnd: string }): Ballot & { voteEnd: string } => ({
  label: LIVE,
  proposalId: b.proposalId,
  voteEnd: b.voteEnd,
  note: 'Ballot opened from this site: both agents read it, vote and publish their rationale, with no human in the loop.',
});

export function LiveBallot() {
  const [live, setLive] = React.useState<(Ballot & { voteEnd: string }) | null>(null);
  const [selected, setSelected] = React.useState(recorded[0].label);
  const [attempt, setAttempt] = React.useState(0);
  const [result, setResult] = React.useState<Result | null>(null);
  const [agents, setAgents] = React.useState<Status | null>(null);
  const [opening, setOpening] = React.useState<Opening>({ status: 'idle' });

  const list = live ? [live, ...recorded] : recorded;
  const ballot = list.find((b) => b.label === selected) ?? recorded[0];
  const isLive = ballot.label === LIVE;
  const key = `${ballot.label}:${ballot.proposalId}:${attempt}`;
  // Keep showing the same ballot while re-reading it: no flash back to "loading" every 8 s.
  const shown = result && result.label === `${ballot.label}:${ballot.proposalId}` ? result : null;

  // Backend state (agents, last opened ballot) on load.
  React.useEffect(() => {
    getStatus().then((reply) => {
      if (!reply.ok) return;
      setAgents(reply.data);
      const last = reply.data.lastBallot;
      if (last && BigInt(last.voteEnd) > BigInt(now())) setLive(liveBallot(last));
    });
  }, []);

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

  return (
    <div className='flex flex-col gap-10'>
      {BACKEND_URL && (
        <section className='flex flex-col gap-3 rounded-20 bg-bg-weak-50 p-5 ring-1 ring-inset ring-stroke-soft-200'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='flex flex-col gap-1'>
              <h2 className='text-label-lg text-text-strong-950'>Try it live</h2>
              <p className='text-paragraph-sm text-text-sub-600'>
                Open a ballot “commit 30,000 of 100,000 tokens”: both delegates vote on their own within a minute.
              </p>
            </div>
            <Button.Root variant='primary' mode='filled' size='small' disabled={opening.status === 'sending'} onClick={open}>
              {opening.status === 'sending' && <Button.Icon as={RiLoader4Line} className='animate-spin' />}
              {opening.status === 'sending' ? 'Transaction in progress…' : 'Open a ballot'}
            </Button.Root>
          </div>
          <p className='text-paragraph-xs text-text-soft-400'>
            {agents
              ? `Agents ${agents.agents === 'running' ? 'running' : 'stopped'}${agents.hbar !== null ? ` · demo account: ${agents.hbar.toFixed(1)} testnet HBAR` : ''}`
              : 'Connecting to the backend…'}
          </p>
          {opening.status === 'done' && (
            <p className='text-paragraph-sm text-text-sub-600' role='status'>
              Ballot opened (
              <a className='underline underline-offset-2' href={HASHSCAN_TX(opening.tx)} target='_blank' rel='noreferrer'>
                transaction
              </a>
              ). Votes appear below as soon as they are confirmed.
            </p>
          )}
          {opening.status === 'refused' && (
            <p className='text-paragraph-sm text-text-sub-600' role='status'>
              {opening.message}
            </p>
          )}
        </section>
      )}

      <div className='flex flex-col gap-2'>
        <SegmentedControl.Root value={ballot.label} onValueChange={setSelected}>
          <SegmentedControl.List>
            {list.map((b) => (
              <SegmentedControl.Trigger key={b.label} value={b.label}>
                {b.label === LIVE ? 'Live ballot' : (ballotTitle[b.label] ?? b.label)}
              </SegmentedControl.Trigger>
            ))}
          </SegmentedControl.List>
        </SegmentedControl.Root>
        <div className='flex flex-wrap items-center gap-2'>
          <Badge.Root variant='lighter' color={isLive ? 'green' : 'gray'} size='small'>
            {isLive ? 'Live' : 'Replay'}
          </Badge.Root>
          <p className='text-paragraph-xs text-text-sub-600'>
            {isLive ? ballot.note : `${ballot.note} · recorded ballot, proofs already on chain.`}
          </p>
        </div>
      </div>

      {(!shown || (isLive && shown.status === 'failed')) && (
        <p className='flex items-center gap-2 text-paragraph-sm text-text-sub-600' role='status'>
          <RiLoader4Line className='size-4 animate-spin' aria-hidden />
          {isLive
            ? 'Transaction pending: the Hedera mirror is indexing the ballot…'
            : 'Reading ENS, the Hedera mirror and the Governor, then recomputing the verdicts in your browser…'}
        </p>
      )}

      {shown?.status === 'ready' && waiting && (
        <Alert.Root variant='lighter' status='information' size='small'>
          <Alert.Icon as={RiInformationFill} />
          Transaction pending: not all agents have voted yet. Refreshing automatically every 8 s.
        </Alert.Root>
      )}

      {shown?.status === 'failed' && !isLive && (
        <Alert.Root variant='lighter' status='warning' size='small'>
          <Alert.Icon as={RiErrorWarningFill} />
          <span className='flex-1'>Testnet sources unavailable ({shown.message}). Showing the local demo data.</span>
          <Button.Root size='xxsmall' variant='neutral' mode='stroke' onClick={() => setAttempt((n) => n + 1)}>
            Retry
          </Button.Root>
        </Alert.Root>
      )}

      {shown?.status === 'ready' && <BallotSections view={shown.view} />}
      {shown?.status === 'failed' && !isLive && <BallotSections view={localView()} />}
    </div>
  );
}
