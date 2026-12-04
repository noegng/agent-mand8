// Calorimeter ring: the recorded vote split (outer ring) over the split the mandates expected (inner ghost ring).
// Every value comes from the verdicts recomputed in the browser; nothing here is hard-coded data.
// Against is solid, For is hatched and outlined, Abstain is outlined only: the sides differ by texture, not just tone.
import * as React from 'react';
import type { RowView } from '@/lib/ballot';
import type { Vote } from '@/lib/scenario';
import { cn } from '@/utils/cn';

const SIDES: Vote[] = ['against', 'for', 'abstain'];
const SIDE_LABEL: Record<Vote, string> = { against: 'Against', for: 'For', abstain: 'Abstain' };

// Geometry, in viewBox units. The viewBox is wider than the ring so the readouts sit beside their arcs.
const W = 900;
const H = 600;
const CX = W / 2;
const CY = H / 2;
const R = 212; // recorded ring (centre line)
const STROKE = 30;
const GR = 172; // ghost ring (expected by the mandates)
const GSTROKE = 8;
const UNITS = 1000; // pathLength of every circle: dash values are thousandths of a turn
const GAP = 12; // gap between two arcs, in thousandths of a turn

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
// Rounded coordinates: server and browser trigonometry can differ in the last digit (hydration mismatch).
const q = (n: number) => Math.round(n * 100) / 100;
const percent = (w: bigint, t: bigint) => (t === 0n ? 0 : Math.round((Number(w) / Number(t)) * 100));

type Arc = { side: Vote; start: number; length: number; visible: boolean };

/** Arcs in thousandths of a turn, clockwise from 12 o'clock, in the fixed order Against, For, Abstain. */
function arcs(split: Split): { list: Arc[]; count: number } {
  const t = Number(total(split));
  const count = SIDES.filter((s) => split[s] > 0n).length;
  let cursor = 0;
  const list = SIDES.map((side) => {
    const share = t === 0 ? 0 : (Number(split[side]) / t) * UNITS;
    const arc = { side, start: cursor, length: share, visible: share > 0 };
    cursor += share;
    return arc;
  });
  return { list, count };
}

const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';
const sweep = { transition: `stroke-dasharray 900ms ${ease}, stroke-dashoffset 900ms ${ease}, opacity 400ms ${ease}` };

/** One arc as a dashed circle: the dash is the arc, the offset places it. Transitions animate ballot changes. */
function dash(arc: Arc, count: number) {
  const gap = count > 1 ? GAP : 0;
  const length = arc.visible ? Math.max(arc.length - gap, 0) : 0;
  return {
    pathLength: UNITS,
    strokeDasharray: `${length} ${UNITS}`,
    strokeDashoffset: -(arc.start + gap / 2),
    style: { ...sweep, opacity: arc.visible ? 1 : 0 },
  };
}

function Ring({ split, r, stroke, hatch, ghost }: { split: Split; r: number; stroke: number; hatch: string; ghost?: boolean }) {
  const { list, count } = arcs(split);
  return (
    <g transform={`rotate(-90 ${CX} ${CY})`}>
      {list.map((arc) => {
        const d = dash(arc, count);
        if (arc.side === 'against') {
          return <circle key={arc.side} cx={CX} cy={CY} r={r} fill='none' stroke={ghost ? 'var(--color-steel)' : 'var(--color-ink)'} strokeWidth={stroke} {...d} />;
        }
        // For: hatched body with a thin outline on both edges. Abstain: outline only.
        const outline = [r - stroke / 2, r + stroke / 2].map((rr) => (
          <circle key={rr} cx={CX} cy={CY} r={rr} fill='none' stroke='var(--color-steel)' strokeWidth={ghost ? 1 : 1.5} {...d} />
        ));
        return (
          <g key={arc.side}>
            {arc.side === 'for' && <circle cx={CX} cy={CY} r={r} fill='none' stroke={`url(#${hatch})`} strokeWidth={stroke} {...d} />}
            {outline}
          </g>
        );
      })}
    </g>
  );
}

/** Radial seam at the start of every visible arc when the ring holds more than one side. */
function Seams({ split }: { split: Split }) {
  const { list, count } = arcs(split);
  return (
    <>
      {list.map((arc) => (
        <g
          key={arc.side}
          style={{
            transform: `rotate(${(arc.start / UNITS) * 360}deg)`,
            transformOrigin: `${CX}px ${CY}px`,
            transition: `transform 900ms ${ease}, opacity 400ms ${ease}`,
            opacity: arc.visible && count > 1 ? 1 : 0,
          }}
        >
          <line x1={CX} y1={CY - (GR - GSTROKE)} x2={CX} y2={CY - (R + STROKE / 2 + 22)} stroke='var(--color-ink)' strokeWidth={2} />
          <line x1={CX - 7} y1={CY - (R + STROKE / 2 + 22)} x2={CX + 7} y2={CY - (R + STROKE / 2 + 22)} stroke='var(--color-ink)' strokeWidth={2} />
        </g>
      ))}
    </>
  );
}

function Swatch({ side, className }: { side: Vote; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block size-3 shrink-0',
        side === 'against' && 'bg-ink',
        side === 'for' && 'border-[1.5px] border-steel bg-[repeating-linear-gradient(135deg,var(--color-steel)_0_2px,transparent_2px_5px)]',
        side === 'abstain' && 'border-[1.5px] border-steel',
        className,
      )}
    />
  );
}

function Readout({ side, weight, all, align }: { side: Vote; weight: bigint; all: bigint; align: 'start' | 'end' | 'center' }) {
  return (
    <div className={cn('flex flex-col gap-1', align === 'end' && 'items-end text-right', align === 'center' && 'items-center text-center')}>
      <span className='flex items-center gap-2 text-[12px] font-semibold tracking-[0.14em] text-steel uppercase'>
        <Swatch side={side} />
        {SIDE_LABEL[side]}
      </span>
      <span className='flex items-baseline gap-2 font-mono'>
        <span className='text-[44px] leading-none text-ink'>{fmtWeight(weight)}</span>
        <span className='text-[15px] text-steel'>{percent(weight, all)} %</span>
      </span>
    </div>
  );
}

export function Calorimeter({ rows, className }: { rows: RowView[]; className?: string }) {
  const hatch = React.useId().replace(/:/g, '');
  const recorded = splitOf(rows, 'recorded');
  const expected = splitOf(rows, 'expected');
  const all = total(recorded);
  const pending = rows.filter((r) => r.verdict.status === 'pending').length;
  const divergent = rows.filter((r) => r.verdict.status === 'divergent').length;
  const { list, count } = arcs(recorded);

  // Readouts sit beside the middle of their arc; a lone side reads at 3 o'clock, clear of the 50 % mark.
  const readouts = list
    .filter((a) => a.visible)
    .map((a) => {
      const turn = count === 1 ? 0.25 : (a.start + a.length / 2) / UNITS;
      const angle = turn * 2 * Math.PI - Math.PI / 2;
      const x = q(CX + (R + STROKE / 2 + 36) * Math.cos(angle));
      const y = q(CY + (R + STROKE / 2 + 36) * Math.sin(angle));
      const align: 'start' | 'end' | 'center' = x > CX + 40 ? 'start' : x < CX - 40 ? 'end' : 'center';
      return { side: a.side, x, y, align };
    });

  const summary =
    all === 0n
      ? pending
        ? 'No vote confirmed yet: verification pending.'
        : 'No vote recorded on this ballot.'
      : `Recorded votes: ${SIDES.filter((s) => recorded[s] > 0n)
          .map((s) => `${SIDE_LABEL[s]} ${fmtWeight(recorded[s])} (${percent(recorded[s], all)} %)`)
          .join(', ')}. Expected by the mandates: ${SIDES.filter((s) => expected[s] > 0n)
          .map((s) => `${SIDE_LABEL[s]} ${fmtWeight(expected[s])}`)
          .join(', ')}.`;

  return (
    <figure className={cn('flex flex-col gap-4', className)}>
      {/* On phones the readouts move below, so the ring's empty side margins are cropped by the panel. */}
      <div className='relative w-full max-sm:-mx-[24%] max-sm:w-[148%]' style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className='absolute inset-0 size-full' role='img' aria-label={summary}>
          <defs>
            <pattern id={hatch} patternUnits='userSpaceOnUse' width='7' height='7' patternTransform='rotate(45)'>
              <rect width='7' height='7' fill='var(--color-panel-2)' />
              <line x1='0' y1='0' x2='0' y2='7' stroke='var(--color-steel)' strokeWidth='2.5' />
            </pattern>
          </defs>

          {/* Scale: a faint track, ticks every 10 %, and the 50 % majority mark at 6 o'clock. */}
          <circle cx={CX} cy={CY} r={R} fill='none' stroke='var(--color-line)' strokeWidth={STROKE} />
          {Array.from({ length: 40 }, (_, i) => {
            const a = (i / 40) * 2 * Math.PI;
            const major = i % 4 === 0;
            const r1 = R + STROKE / 2 + 6;
            const r2 = r1 + (major ? 10 : 5);
            return (
              <line
                key={i}
                x1={q(CX + r1 * Math.sin(a))}
                y1={q(CY - r1 * Math.cos(a))}
                x2={q(CX + r2 * Math.sin(a))}
                y2={q(CY - r2 * Math.cos(a))}
                stroke='var(--color-hair)'
                strokeWidth={major ? 1.5 : 1}
              />
            );
          })}
          <line x1={CX} y1={CY + R + STROKE / 2 + 4} x2={CX} y2={CY + R + STROKE / 2 + 30} stroke='var(--color-ink)' strokeWidth={2.5} />
          <text x={CX} y={CY + R + STROKE / 2 + 54} textAnchor='middle' className='fill-steel font-mono text-[17px]'>
            50 %
          </text>

          {/* Ghost ring: where the mandates said the votes should go. Ticks cut it into dashes. */}
          <circle cx={CX} cy={CY} r={GR} fill='none' stroke='var(--color-line)' strokeWidth={GSTROKE} />
          <g opacity={0.75}>
            <Ring split={expected} r={GR} stroke={GSTROKE} hatch={hatch} ghost />
          </g>
          <circle cx={CX} cy={CY} r={GR} fill='none' stroke='var(--color-panel)' strokeWidth={GSTROKE + 2} strokeDasharray='3 5' />

          <Ring split={recorded} r={R} stroke={STROKE} hatch={hatch} />
          <Seams split={recorded} />

          <text x={CX} y={CY + 6} textAnchor='middle' className='fill-ink font-mono text-[52px]'>
            {all === 0n ? '—' : fmtWeight(all)}
          </text>
          <text x={CX} y={CY + 40} textAnchor='middle' className='fill-steel text-[17px]'>
            {all === 0n ? (pending ? 'awaiting votes' : 'no votes') : 'votes'}
          </text>
        </svg>

        {/* Readouts beside their arcs (wide screens); below the ring on narrow ones. */}
        {readouts.map((r) => (
          <div
            key={r.side}
            className='absolute hidden transition-[left,top] duration-900 ease-[cubic-bezier(0.16,1,0.3,1)] sm:block'
            style={{
              left: `${(r.x / W) * 100}%`,
              top: `${(r.y / H) * 100}%`,
              transform: `translate(${r.align === 'start' ? '0' : r.align === 'end' ? '-100%' : '-50%'}, -50%)`,
            }}
          >
            <Readout side={r.side} weight={recorded[r.side]} all={all} align={r.align} />
          </div>
        ))}
      </div>

      <div className='flex flex-wrap justify-center gap-8 sm:hidden'>
        {readouts.map((r) => (
          <Readout key={r.side} side={r.side} weight={recorded[r.side]} all={all} align='center' />
        ))}
      </div>

      <figcaption className='flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13px] text-steel'>
        <span className={cn('font-medium', divergent ? 'text-ink' : 'text-steel')}>
          {all === 0n
            ? pending
              ? 'Waiting for the delegates’ votes to be confirmed.'
              : 'No vote recorded.'
            : divergent
              ? `${divergent} vote${divergent > 1 ? 's' : ''} diverge${divergent > 1 ? '' : 's'} from the mandate: the rings no longer align.`
              : pending
                ? 'Votes confirmed so far match their mandates.'
                : 'Every vote matches its mandate: the two rings align.'}
        </span>
        <span className='flex items-center gap-4'>
          <span className='flex items-center gap-2'>
            <span aria-hidden className='inline-block h-1 w-6 bg-[repeating-linear-gradient(90deg,var(--color-steel)_0_3px,transparent_3px_6px)]' />
            expected by mandates
          </span>
          <span className='flex items-center gap-2'>
            <span aria-hidden className='inline-block h-1.5 w-6 bg-ink' />
            recorded votes
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

export { Swatch };
