// What the selected ballot is, beside the ring: its verdict in one line, where its votes come from, and for the
// incident the whole story in one place. The promise, what was left, the vote expected and the vote recorded; then the
// consequence, the holder taking her 60 votes from Reserve to Growth, and the next ballot where the weights have moved.
import { remainingMonths, redelegation, INCIDENT, NEXT_BALLOT, type Ballot, type BallotView, type Origin } from '@/lib/ballot';
import { External } from '@/components/ballot-sections';
import { fmtWeight } from '@/components/calorimeter';
import { cn } from '@/utils/cn';
import { RiArrowLeftLine, RiArrowRightLine } from '@remixicon/react';

export const ORIGIN: Record<Origin, string> = {
  injected: 'Injected example',
  autonomous: 'Decided by the hosted agents',
  scripted: 'Recorded by a demo script',
  live: 'Opened from this site',
};
const VOTE = { for: 'For', against: 'Against', abstain: 'Abstain' } as const;

function Fact({ label, value, tone }: { label: string; value: string; tone?: 'diverge' }) {
  return (
    <div className='flex flex-col gap-2 border-t border-line pt-3'>
      <dt className='label text-steel'>{label}</dt>
      <dd className={cn('display text-[1.75rem] leading-none tracking-[-0.04em]', tone === 'diverge' ? 'text-diverge' : 'text-ink')}>{value}</dd>
    </div>
  );
}

/** Reserve 60 → 0, Growth 40 → 100: the holder's move, then the ballot where it shows. */
function Consequence({ selected, onSelect }: { selected: string; onSelect: (label: string) => void }) {
  const link =
    'group/c relative inline-flex w-fit items-center gap-2 text-ui font-medium text-ink before:absolute before:-inset-x-2 before:-inset-y-3';
  return (
    <div className='flex flex-col gap-4 rounded-[20px] border border-line p-5 text-ui text-steel'>
      <p>
        <b className='font-semibold text-ink'>Then the holder reacted.</b> She moved her 60 votes from Reserve to Growth, effective from the
        next snapshot. <External href={redelegation.link}>Receipt</External>
      </p>
      <p className='flex flex-wrap gap-x-6 gap-y-1 font-mono text-meta text-ink'>
        <span>Reserve 60 → 0</span>
        <span>Growth 40 → 100</span>
      </p>
      {selected === INCIDENT ? (
        <button type='button' onClick={() => onSelect(NEXT_BALLOT)} className={link}>
          See the next ballot
          <RiArrowRightLine className='size-4 transition-[translate] duration-300 ease-expo group-hover/c:translate-x-1' aria-hidden />
        </button>
      ) : (
        <button type='button' onClick={() => onSelect(INCIDENT)} className={link}>
          <RiArrowLeftLine className='size-4 transition-[translate] duration-300 ease-expo group-hover/c:-translate-x-1' aria-hidden />
          Back to the incident
        </button>
      )}
    </div>
  );
}

export function CaseStory({ ballot, view, onSelect }: { ballot: Ballot; view: BallotView | null; onSelect: (label: string) => void }) {
  const broken = view?.rows.find((r) => r.verdict.status === 'divergent');
  const pending = view?.rows.some((r) => r.verdict.status === 'pending');
  const promise = broken && view?.mandates.find((m) => m.name === broken.name)?.mandate?.minimumMonths;
  const left = view && remainingMonths(view);
  const incident = ballot.label === INCIDENT;

  // The verdict as one sentence, its turning word in the serif.
  const verdict = !view ? (
    <>
      Recomputing the <span className='serif'>verdicts</span>…
    </>
  ) : broken ? (
    <>
      {broken.name} <span className='serif'>broke</span> its mandate.
    </>
  ) : pending ? (
    <>
      Waiting for <span className='serif'>every</span> vote.
    </>
  ) : (
    <>
      Every vote <span className='serif'>kept</span> its mandate.
    </>
  );

  return (
    <div className='flex flex-col gap-7'>
      <div className='flex flex-col gap-4'>
        <span className={cn('flex items-center gap-2 label', ballot.origin === 'injected' ? 'text-diverge' : 'text-steel')}>
          {ballot.origin === 'injected' && <span aria-hidden className='hazard h-2.5 w-6' />}
          {ORIGIN[ballot.origin]}
        </span>
        <p className={cn('display text-[clamp(2.25rem,3.6vw,3.5rem)] leading-[0.95]', broken ? 'text-diverge' : 'text-ink')}>{verdict}</p>
        <p className='max-w-[52ch] text-ui text-steel'>{ballot.note}</p>
      </div>

      {incident && broken && broken.verdict.status === 'divergent' && (
        <dl className='grid grid-cols-2 gap-x-6 gap-y-5'>
          <Fact label='Promised' value={promise ? `${promise} months` : '—'} />
          <Fact label='Left after the vote' value={left ? `${left} months` : '—'} />
          <Fact label='Mandate required' value={VOTE[broken.verdict.expected]} />
          <Fact label='Recorded' value={`${VOTE[broken.verdict.recorded.vote]} ${fmtWeight(BigInt(broken.verdict.recorded.weight))}`} tone='diverge' />
        </dl>
      )}

      {(incident || ballot.label === NEXT_BALLOT) && <Consequence selected={ballot.label} onSelect={onSelect} />}
    </div>
  );
}
