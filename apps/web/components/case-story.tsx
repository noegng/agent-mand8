// What the selected ballot is, in the left column: where its votes come from, and for the incident the whole story
// in one place. The promise, what was left, the vote expected and the vote recorded; then the consequence, the holder
// taking her 60 votes from Reserve to Growth, and the next ballot where the weights have moved.
import { remainingMonths, redelegation, INCIDENT, NEXT_BALLOT, type Ballot, type BallotView, type Origin } from '@/lib/ballot';
import { External } from '@/components/ballot-sections';
import { fmtWeight } from '@/components/calorimeter';
import { cn } from '@/utils/cn';
import { RiArrowLeftLine, RiArrowRightLine } from '@remixicon/react';

const ORIGIN: Record<Origin, string> = {
  injected: 'Injected example',
  autonomous: 'Decided by the hosted agents',
  scripted: 'Recorded by a demo script',
  live: 'Opened from this site',
};
const VOTE = { for: 'For', against: 'Against', abstain: 'Abstain' } as const;

function Fact({ label, value, tone }: { label: string; value: string; tone?: 'diverge' }) {
  return (
    <div className='flex flex-col gap-1'>
      <dt className='text-[12px] text-steel'>{label}</dt>
      <dd className={cn('font-mono text-[20px] leading-none', tone === 'diverge' ? 'text-diverge' : 'text-ink')}>{value}</dd>
    </div>
  );
}

/** Reserve 60 → 0, Growth 40 → 100: the holder's move, then the ballot where it shows. */
function Consequence({ selected, onSelect }: { selected: string; onSelect: (label: string) => void }) {
  return (
    <div className='flex flex-col gap-3 rounded-xl border border-line bg-panel p-4 text-[14px] text-steel'>
      <p>
        <b className='font-semibold text-ink'>Then the holder reacted.</b> She moved her 60 votes from Reserve to Growth, effective from the
        next snapshot. Recorded historical action: <External href={redelegation.link}>receipt</External>
      </p>
      <p className='font-mono text-[14px] text-ink'>
        Reserve 60 → 0 · Growth 40 → 100
      </p>
      {selected === INCIDENT ? (
        <button type='button' onClick={() => onSelect(NEXT_BALLOT)} className='inline-flex w-fit items-center gap-1.5 font-medium text-ink underline decoration-hair hover:decoration-steel'>
          See the next ballot
          <RiArrowRightLine className='size-4' aria-hidden />
        </button>
      ) : (
        <button type='button' onClick={() => onSelect(INCIDENT)} className='inline-flex w-fit items-center gap-1.5 font-medium text-ink underline decoration-hair hover:decoration-steel'>
          <RiArrowLeftLine className='size-4' aria-hidden />
          Back to the incident
        </button>
      )}
    </div>
  );
}

export function CaseStory({ ballot, view, onSelect }: { ballot: Ballot; view: BallotView | null; onSelect: (label: string) => void }) {
  const broken = view?.rows.find((r) => r.verdict.status === 'divergent');
  const promise = broken && view?.mandates.find((m) => m.name === broken.name)?.mandate?.minimumMonths;
  const left = view && remainingMonths(view);
  const incident = ballot.label === INCIDENT;

  return (
    <div className='flex flex-col gap-4'>
      {incident && broken && broken.verdict.status === 'divergent' && (
        <dl className='grid w-fit grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4'>
          <Fact label={`${broken.name} promised`} value={promise ? `${promise} months` : '—'} />
          <Fact label='Left after it' value={left ? `${left} months` : '—'} />
          <Fact label='Expected' value={VOTE[broken.verdict.expected]} />
          <Fact label='Recorded' value={`${VOTE[broken.verdict.recorded.vote]} · ${fmtWeight(BigInt(broken.verdict.recorded.weight))}`} tone='diverge' />
        </dl>
      )}

      <div className='flex flex-col gap-2'>
        <span
          className={cn(
            'w-fit rounded border px-1.5 text-[12px] font-medium',
            ballot.origin === 'injected' ? 'border-diverge/70 text-diverge' : 'border-steel/50 text-steel',
          )}
        >
          {ORIGIN[ballot.origin]}
        </span>
        <p className='max-w-[52ch] text-[15px] leading-relaxed text-steel'>{ballot.note}</p>
      </div>

      {(incident || ballot.label === NEXT_BALLOT) && <Consequence selected={ballot.label} onSelect={onSelect} />}
    </div>
  );
}
