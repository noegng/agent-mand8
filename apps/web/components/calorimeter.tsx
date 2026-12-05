// Calorimeter: the recorded vote split (neon outer ring) over what each delegate's mandate required (dashed inner
// ring), with the readouts, the caption and the text alternative. The ring itself is drawn by NeonRing (canvas).
// Every value comes from the verdicts recomputed in the browser; nothing here is hard-coded data.
// For is blue, Against is amber, Abstain is steel: same design on every side, told apart by colour. Red means one
// thing only: a vote that broke its mandate.
import * as React from 'react';
import type { RowView } from '@/lib/ballot';
import type { Vote } from '@/lib/scenario';
import { cn } from '@/utils/cn';
import { NeonRing, RING, type Part } from '@/components/neon-ring';

const SIDES: Vote[] = ['against', 'for', 'abstain'];
const SIDE_LABEL: Record<Vote, string> = { against: 'Against', for: 'For', abstain: 'Abstain' };

export type Split = Record<Vote, bigint>;

export function splitOf(rows: RowView[], pick: 'recorded' | 'expected'): Split {
  const split: Split = { against: 0n, for: 0n, abstain: 0n };
  for (const { verdict } of rows) {
    if (verdict.status === 'pending') continue;
    const side = pick === 'recorded' ? verdict.recorded.vote : verdict.expected;
    split[side] += BigInt(verdict.recorded.weight);
  }
  return split;
}

const total = (s: Split) => s.against + s.for + s.abstain;
export const fmtWeight = (w: bigint) => new Intl.NumberFormat('en-US').format(w);
const percent = (w: bigint, t: bigint) => (t === 0n ? 0 : Math.round((Number(w) / Number(t)) * 100));

/** One ring part per confirmed vote, in row order: what was recorded, what the mandate required, and its share. */
function partsOf(rows: RowView[], all: bigint): Part[] {
  if (all === 0n) return [];
  return rows.flatMap(({ verdict, name }) =>
    verdict.status === 'pending'
      ? []
      : [{ side: verdict.recorded.vote, expected: verdict.expected, share: Number(verdict.recorded.weight) / Number(all), name, weight: fmtWeight(BigInt(verdict.recorded.weight)) }],
  );
}

function Swatch({ side, className }: { side: Vote; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block size-3 shrink-0 rounded-[3px]',
        side === 'against' && 'bg-against',
        side === 'for' && 'bg-for',
        side === 'abstain' && 'border-[1.5px] border-steel',
        className,
      )}
    />
  );
}

/** `off`: the weight recorded on this side by delegates whose mandate required another side; `offBy`: who they are. */
type ReadoutProps = { side: Vote; weight: bigint; expected: bigint; all: bigint; off: bigint; offBy: string[]; align: 'start' | 'end' | 'center' };

function Readout({ side, weight, expected, all, off, offBy, align }: ReadoutProps) {
  return (
    <div className={cn('flex flex-col gap-1', align === 'end' && 'items-end text-right', align === 'center' && 'items-center text-center')}>
      <span className='flex items-center gap-2 text-[14px] font-medium text-steel'>
        <Swatch side={side} />
        {SIDE_LABEL[side]}
      </span>
      <span className='flex items-baseline gap-2 font-mono'>
        <span className='text-[44px] leading-none text-ink'>{fmtWeight(weight)}</span>
        <span className='text-[15px] text-steel'>{percent(weight, all)} %</span>
      </span>
      {off > 0n && (
        <span className={cn('mt-1 flex flex-col gap-0.5 text-[13px] font-medium text-diverge', align === 'end' && 'items-end', align === 'center' && 'items-center')}>
          <span className='flex items-center gap-2' title={offBy.join(', ')}>
            <span aria-hidden className='inline-block h-1 w-4 rounded-full bg-diverge' />
            <b className='font-mono font-medium'>{fmtWeight(off)}</b> off-mandate
          </span>
          <span className='font-mono text-[12px]'>
            {percent(off, weight)} % of {SIDE_LABEL[side]}
          </span>
        </span>
      )}
      {expected !== weight && (
        <span className='flex items-center gap-2 text-[13px] text-steel'>
          <span aria-hidden className='inline-block h-1 w-4 bg-steel' />
          expected <b className='font-mono font-medium'>{fmtWeight(expected)}</b>
        </span>
      )}
    </div>
  );
}

export function Calorimeter({ rows, className }: { rows: RowView[]; className?: string }) {
  const recorded = splitOf(rows, 'recorded');
  const expected = splitOf(rows, 'expected');
  const all = total(recorded);
  const pending = rows.filter((r) => r.verdict.status === 'pending').length;
  const broken = rows.flatMap(({ verdict, name }) =>
    verdict.status === 'divergent'
      ? [`${name} voted ${SIDE_LABEL[verdict.recorded.vote]} with ${fmtWeight(BigInt(verdict.recorded.weight))}; its mandate required ${SIDE_LABEL[verdict.expected]}.`]
      : [],
  );

  // Fixed anchors so a side never moves: For reads top left, Against top right (its arc always starts at 12 and
  // runs clockwise), Abstain bottom left, shown only when someone abstained or was expected to.
  const offRows = (side: Vote) => rows.filter((r) => r.verdict.status === 'divergent' && r.verdict.recorded.vote === side);
  const shown = (s: Vote) => s !== 'abstain' || recorded.abstain > 0n || expected.abstain > 0n;
  const readout = (side: Vote, align: ReadoutProps['align']) => (
    <Readout
      side={side}
      weight={recorded[side]}
      expected={expected[side]}
      all={all}
      align={align}
      off={offRows(side).reduce((sum, r) => sum + (r.verdict.status === 'divergent' ? BigInt(r.verdict.recorded.weight) : 0n), 0n)}
      offBy={offRows(side).map((r) => r.name)}
    />
  );

  const summary =
    all === 0n
      ? pending
        ? 'No vote confirmed yet: verification pending.'
        : 'No vote recorded on this ballot.'
      : `Recorded votes: ${SIDES.filter((s) => recorded[s] > 0n)
          .map((s) => `${SIDE_LABEL[s]} ${fmtWeight(recorded[s])} (${percent(recorded[s], all)} %)`)
          .join(', ')}. Expected by the mandates: ${SIDES.filter((s) => expected[s] > 0n)
          .map((s) => `${SIDE_LABEL[s]} ${fmtWeight(expected[s])}`)
          .join(', ')}.${broken.length ? ` ${broken.join(' ')}` : ''}`;

  return (
    <figure className={cn('flex flex-col gap-4', className)}>
      {/* On phones the readouts move below, so the ring's empty side margins are cropped by the panel. */}
      <div
        className='relative w-full max-sm:-mx-[24%] max-sm:w-[148%]'
        style={{ aspectRatio: `${RING.W} / ${RING.H}` }}
        role='img'
        aria-label={summary}
      >
        <NeonRing parts={partsOf(rows, all)} className='absolute inset-0 size-full' />

        <div
          className='pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1'
          style={{ left: '50%', top: `${(RING.CY / RING.H) * 100}%` }}
        >
          <span className='font-mono text-[clamp(32px,5vw,52px)] leading-none text-ink'>{all === 0n ? '—' : fmtWeight(all)}</span>
          <span className='text-[15px] text-steel'>{all === 0n ? (pending ? 'awaiting votes' : 'no votes') : 'votes'}</span>
        </div>

        {/* Readouts in fixed corners (wide screens); below the ring on narrow ones, in the same order. */}
        <div className='absolute top-[3%] left-0 hidden sm:block'>{readout('for', 'start')}</div>
        <div className='absolute top-[3%] right-0 hidden sm:block'>{readout('against', 'end')}</div>
        {shown('abstain') && <div className='absolute bottom-[3%] left-0 hidden sm:block'>{readout('abstain', 'start')}</div>}
      </div>

      <div className='flex flex-wrap justify-center gap-x-10 gap-y-4 sm:hidden'>
        {(['for', 'against', 'abstain'] as Vote[]).filter(shown).map((s) => (
          <React.Fragment key={s}>{readout(s, 'center')}</React.Fragment>
        ))}
      </div>

      <figcaption className='flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13px] text-steel'>
        <span className={cn('font-medium', broken.length ? 'text-diverge' : 'text-steel')}>
          {all === 0n
            ? pending
              ? 'Waiting for the delegates’ votes'
              : 'No vote recorded'
            : broken.length
              ? broken.join(' ')
              : pending
                ? 'Votes confirmed so far match their mandates'
                : 'Every vote matches its mandate: the two rings align'}
        </span>
        <span className='flex items-center gap-4'>
          <span className='flex items-center gap-2'>
            <span aria-hidden className='inline-block h-1 w-6 bg-[repeating-linear-gradient(90deg,var(--color-steel)_0_6px,transparent_6px_9px)]' />
            expected by mandates
          </span>
          <span className='flex items-center gap-2'>
            <span aria-hidden className='inline-block h-1.5 w-6 rounded-full bg-[linear-gradient(90deg,var(--color-for),var(--color-against))]' />
            recorded votes
          </span>
          {broken.length > 0 && (
            <span className='flex items-center gap-2'>
              <span aria-hidden className='inline-block h-1.5 w-6 rounded-full bg-[linear-gradient(90deg,transparent,var(--color-diverge)_70%,color-mix(in_oklab,var(--color-diverge),white_35%))]' />
              broke its mandate
            </span>
          )}
        </span>
      </figcaption>
    </figure>
  );
}

export { Swatch };
