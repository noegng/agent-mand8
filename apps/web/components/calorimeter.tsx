// Calorimeter: the recorded vote split (neon outer ring) over what each delegate's mandate required (dashed inner
// ring), the side readouts and the text alternative. The ring itself is drawn by NeonRing (canvas).
// Every value comes from the verdicts recomputed in the browser; nothing here is hard-coded data.
// For is blue, Against is amber, Abstain is steel: same design on every side, told apart by colour. Red means one
// thing only: a vote that broke its mandate.
import * as React from 'react';
import type { RowView } from '@/lib/ballot';
import type { Vote } from '@/lib/scenario';
import { cn } from '@/utils/cn';
import { NeonRing, RING, type Part } from '@/components/neon-ring';
import { Count } from '@/components/count';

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

export function Swatch({ side, className }: { side: Vote; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block size-2.5 shrink-0 rounded-full',
        side === 'against' && 'bg-against',
        side === 'for' && 'bg-for',
        side === 'abstain' && 'border-[1.5px] border-steel',
        className,
      )}
    />
  );
}

/** The broken mandates, one sentence each, for the caption and the text alternative. */
function brokenLines(rows: RowView[]) {
  return rows.flatMap(({ verdict, name }) =>
    verdict.status === 'divergent'
      ? [`${name} voted ${SIDE_LABEL[verdict.recorded.vote]} with ${fmtWeight(BigInt(verdict.recorded.weight))}; its mandate required ${SIDE_LABEL[verdict.expected]}.`]
      : [],
  );
}

/** The ring on its own, with the total in the middle and the legend underneath. */
export function RingDisplay({ rows }: { rows: RowView[] }) {
  const recorded = splitOf(rows, 'recorded');
  const expected = splitOf(rows, 'expected');
  const all = total(recorded);
  const pending = rows.filter((r) => r.verdict.status === 'pending').length;
  const broken = brokenLines(rows);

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
    <figure className='flex w-full flex-col items-center gap-4'>
      {/* Settles as the hero scrolls away (scroll-linked), after spinning in on the first visit. */}
      <div className='intro-ring w-full max-w-[680px]'>
        <div className='relative w-full' style={{ aspectRatio: `${RING.W} / ${RING.H}` }} role='img' aria-label={summary}>
          <NeonRing parts={partsOf(rows, all)} className='ring-settle absolute inset-0 size-full' />
          <div
            className='pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 select-none'
            style={{ left: '50%', top: `${(RING.CY / RING.H) * 100}%` }}
          >
            {all === 0n ? (
              <span className='figure text-[clamp(48px,7vw,96px)] leading-none text-ink'>—</span>
            ) : (
              <Count value={Number(all)} className='figure text-[clamp(48px,7vw,96px)] leading-none text-ink' />
            )}
            <span className='label text-steel'>{all === 0n ? (pending ? 'awaiting votes' : 'no votes') : 'votes cast'}</span>
          </div>
        </div>
      </div>
      <figcaption className='flex flex-wrap items-center justify-center gap-x-5 gap-y-2 label text-steel'>
        <span className='flex items-center gap-2'>
          <span aria-hidden className='inline-block h-px w-5 border-t-2 border-dashed border-steel' />
          required by the mandates
        </span>
        <span className='flex items-center gap-2'>
          <span aria-hidden className='inline-block h-1.5 w-5 rounded-full bg-[linear-gradient(90deg,var(--color-for),var(--color-against))]' />
          recorded on chain
        </span>
        {broken.length > 0 && (
          <span className='flex items-center gap-2 text-diverge'>
            <span aria-hidden className='inline-block h-0.5 w-5 rounded-full bg-diverge' />
            broke its mandate
          </span>
        )}
      </figcaption>
    </figure>
  );
}

/** One side of the vote: the recorded weight, its share, and how far it sits from what the mandates required. */
function Readout({ side, weight, expected, all, off }: { side: Vote; weight: bigint; expected: bigint; all: bigint; off: bigint }) {
  const share = percent(weight, all);
  const want = percent(expected, all);
  return (
    <div className='flex flex-col gap-3 border-t border-line pt-4'>
      <div className='flex items-center justify-between gap-3 label text-steel'>
        <span className='flex items-center gap-2 text-ink'>
          <Swatch side={side} />
          {SIDE_LABEL[side]}
        </span>
        <Count value={share} suffix='%' />
      </div>
      <Count value={Number(weight)} className='figure text-[clamp(3.5rem,6vw,5.5rem)] leading-[0.85] text-ink' />
      {/* Recorded share as a bar, the mandates' share as a tick on the same scale. Bars grow with scaleX. */}
      <div className='relative h-1 w-full rounded-full bg-line' aria-hidden>
        <div
          className={cn(
            'absolute inset-0 origin-left rounded-full transition-[scale] duration-1000 ease-expo',
            side === 'for' ? 'bg-for' : side === 'against' ? 'bg-against' : 'bg-steel',
          )}
          style={{ scale: `${share / 100} 1` }}
        />
        <div className='absolute inset-0 origin-left rounded-full bg-diverge transition-[scale] delay-150 duration-1000 ease-expo' style={{ scale: `${percent(off, all) / 100} 1` }} />
        <div className='absolute -top-1.5 h-4 w-px bg-ink transition-[left] duration-1000 ease-expo' style={{ left: `calc(${want}% - ${want === 100 ? 1 : 0}px)` }} />
      </div>
      <p className='flex flex-col gap-0.5 text-meta text-steel'>
        <span>
          Mandates required <b className='font-mono font-medium text-ink'>{fmtWeight(expected)}</b>
        </span>
        {off > 0n && (
          <span className='font-medium text-diverge'>
            <b className='font-mono font-medium'>{fmtWeight(off)}</b> cast against a mandate
          </span>
        )}
      </p>
    </div>
  );
}

/** For, Against, and Abstain when anyone abstained or was expected to. */
export function Readouts({ rows }: { rows: RowView[] }) {
  const recorded = splitOf(rows, 'recorded');
  const expected = splitOf(rows, 'expected');
  const all = total(recorded);
  const offOf = (side: Vote) =>
    rows.reduce((sum, { verdict }) => sum + (verdict.status === 'divergent' && verdict.recorded.vote === side ? BigInt(verdict.recorded.weight) : 0n), 0n);
  const shown = (s: Vote) => s !== 'abstain' || recorded.abstain > 0n || expected.abstain > 0n;

  return (
    <div className='grid grid-cols-2 gap-x-8 gap-y-8'>
      {(['for', 'against', 'abstain'] as Vote[]).filter(shown).map((side) => (
        <Readout key={side} side={side} weight={recorded[side]} expected={expected[side]} all={all} off={offOf(side)} />
      ))}
    </div>
  );
}
