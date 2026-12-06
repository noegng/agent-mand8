'use client';
// The live verifier, Scope layout: the ballots in memory on the left, the selected one on an oscilloscope screen (one
// lane per delegate, the recorded weight drawn against what its mandate required), the actions on the right, and the
// calculation behind each verdict below. The story itself is told on the landing page; this page is the instrument.
import * as React from 'react';
import type { RowView, BallotView } from '@/lib/ballot';
import {
  Root,
  TopBar,
  StateLamp,
  VerdictTag,
  Key,
  Ext,
  Consequence,
  OpenControl,
  DelegationControl,
  Legend,
  summaryOf,
  workings,
  authorOf,
  missingText,
  channel,
  channelNo,
  ORIGIN,
  VOTE,
  fmt,
  short,
  s,
  cx,
} from './_verifier/kit';
import { useVerifier, useDelegation, LIVE } from './_verifier/use-verifier';

const GROW = `@keyframes scope-grow{from{transform:scaleX(0)}}
@media (prefers-reduced-motion:no-preference){.scope-bar{animation:scope-grow 300ms var(--ease) both}}`;

/** Recorded weight as a share of the 100-vote screen width. */
const pct = (w: string) => Math.max(0, Math.min(100, Number(w)));

function Lane({ row, top, view }: { row: RowView; top: number; view: BallotView }) {
  const col = channel(row.name);
  const v = row.verdict;
  const ens = view.mandates.find((m) => m.name === row.name)?.ens;
  if (v.status === 'pending') {
    return (
      <div className='absolute inset-x-0 px-3' style={{ top: `${top}%` }}>
        <div className='border-t border-dashed' style={{ borderColor: 'var(--dim)' }} />
        <p className={cx(s.mono, 'mt-2 text-[12px] text-[color:var(--dim)]')}>
          <span style={{ color: col }}>{channelNo(row.name)} {row.name}</span> · pending{ens ? ` · ${ens}` : ''}
        </p>
      </div>
    );
  }
  const broken = v.status === 'divergent';
  const color = broken ? 'var(--red)' : col;
  const w = pct(v.recorded.weight);
  const flip = w > 55;
  return (
    <div className='absolute inset-x-0' style={{ top: `${top}%` }}>
      <div className='relative h-0'>
        <div className='scope-bar absolute left-0 h-0.5 origin-left' style={{ width: `${w}%`, background: color }} />
        <div
          className={cx(s.mono, 'absolute bottom-2 text-[12px] whitespace-nowrap')}
          style={{ color, left: `${w}%`, transform: flip ? 'translateX(-100%)' : undefined, marginLeft: flip ? -8 : 8 }}
        >
          {channelNo(row.name)} {row.name} · {VOTE[v.recorded.vote]} {fmt(v.recorded.weight)}
        </div>
        <div className='absolute top-3 left-0 w-full border-t border-dashed' style={{ borderColor: 'var(--dim)', opacity: 0.6 }} />
        <div className={cx(s.mono, 'absolute top-4 left-3 text-[12px] text-[color:var(--dim)]')}>
          required <span style={{ color: broken ? 'var(--red)' : 'var(--ink)' }}>{VOTE[v.expected]}</span>
        </div>
      </div>
    </div>
  );
}

function Facts({ row, view }: { row: RowView; view: BallotView }) {
  const v = row.verdict;
  const m = view.mandates.find((x) => x.name === row.name);
  const line = (k: string, val: React.ReactNode) => (
    <div className={cx('grid grid-cols-[96px_minmax(0,1fr)] gap-3 border-b border-[color:var(--grid)] py-3')}>
      <Legend className='text-[color:var(--dim)]'>{k}</Legend>
      <div className='min-w-0 text-[15px] leading-[1.5] break-words'>{val}</div>
    </div>
  );
  const w = workings(row, view);
  return (
    <section aria-label={`${channelNo(row.name)} ${row.name}`}>
      <div className='flex min-h-11 items-center justify-between gap-3 border-b border-[color:var(--frame)] pb-3' style={{ color: channel(row.name) }}>
        <h3 className={cx(s.display, 'text-[22px]')}>
          {channelNo(row.name)} {row.name}
        </h3>
        <VerdictTag status={v.status} />
      </div>
      {line('ENS', <span className={s.mono}>{m?.ens ?? '—'}</span>)}
      {line('Required', v.status === 'pending' ? missingText(row) : m?.mandate ? `At least ${m.mandate.minimumMonths} months · ${VOTE[v.expected]}` : VOTE[v.expected])}
      {v.status !== 'pending' && line('Recorded', `${VOTE[v.recorded.vote]} · ${fmt(v.recorded.weight)} votes`)}
      {row.rationale && line('Author', authorOf(row.rationale.explanation))}
      {w?.steps.map((st, i) => (
        <React.Fragment key={st.label}>
          {line(
            `${i + 1} ${st.label}`,
            <>
              <span>{st.text}</span>
              <div className='mt-1 text-[13px]'>{st.href ? <Ext href={st.href}>{st.hrefLabel}</Ext> : <span className='text-[color:var(--dim)]'>{st.hrefLabel}</span>}</div>
            </>,
          )}
        </React.Fragment>
      ))}
      {w && (
        <p className={cx(s.mono, 'pt-3 text-[14px]')} style={{ color: w.broken ? 'var(--red)' : 'var(--ink)' }}>
          {w.conclusion}
        </p>
      )}
    </section>
  );
}

function Skeleton() {
  return (
    <section aria-hidden>
      <div className='h-[45px] border-b border-[color:var(--frame)]' />
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className='flex h-[53px] items-center border-b border-[color:var(--grid)]'>
          <div className='h-2 bg-[color:var(--grid)]' style={{ width: `${40 + ((i * 17) % 40)}%` }} />
        </div>
      ))}
      <div className='h-12' />
    </section>
  );
}

export default function Page() {
  const v = useVerifier();
  const d = useDelegation();
  const view = v.view;
  const sum = view ? summaryOf(view) : null;
  const rows = view ? view.rows : [];

  return (
    <Root>
      <style>{GROW}</style>
      <TopBar v={v} />
      <main className='mx-auto max-w-[1440px] px-5 pt-[44px] pb-20 lg:px-12'>
        <div className='flex flex-wrap items-baseline gap-x-4 gap-y-1 pt-8 pb-6'>
          <h1 className={cx(s.display, 'text-[28px]')}>Live verifier</h1>
          <p className='text-[14px] text-[color:var(--dim)]'>Each vote, recomputed in your browser against its published mandate.</p>
        </div>

        <div className='grid grid-cols-1 gap-x-8 gap-y-8 lg:grid-cols-12'>
          {/* Memory */}
          <nav aria-label='Ballots' className='min-w-0 lg:col-span-3'>
            <Legend className='mb-3 block text-[color:var(--dim)]'>Memory</Legend>
            <div className='-mx-5 flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 pb-2 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:px-0 lg:pb-0'>
              {v.list.map((b, i) => {
                const on = b.label === v.ballot.label;
                const red = b.origin === 'injected';
                return (
                  <button
                    key={b.label}
                    type='button'
                    aria-pressed={on}
                    onClick={() => v.select(b.label)}
                    className={cx(
                      'relative flex min-h-[56px] w-[240px] shrink-0 snap-start items-start gap-3 border border-[color:var(--frame)] py-2.5 pr-3 pl-5 text-left transition-colors duration-150 ease-out lg:w-full lg:border-x-0 lg:border-t-0 lg:first:border-t',
                      on ? 'bg-[color:var(--grid)]' : 'hover:bg-[color:var(--grid)]/50',
                    )}
                  >
                    <span
                      aria-hidden
                      className='absolute inset-y-0 left-0 w-0.5 origin-left motion-safe:transition-opacity motion-safe:duration-150'
                      style={{ background: red ? 'var(--red)' : 'var(--ch1)', opacity: on ? 1 : 0 }}
                    />
                    <span className={cx(s.legend, 'pt-0.5 text-[color:var(--dim)]')}>M{i + 1}</span>
                    <span className='min-w-0 flex-1'>
                      <span className='flex items-center gap-2 text-[15px] leading-[1.3]'>
                        {b.label === LIVE && <span aria-hidden className='size-2 shrink-0 bg-[color:var(--ch1)]' />}
                        {b.title}
                      </span>
                      <span className={cx(s.legend, 'mt-1 block')} style={{ color: red ? 'var(--red)' : 'var(--dim)' }}>
                        {ORIGIN[b.origin]}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Screen */}
          <div className='min-w-0 lg:col-span-6'>
            <div className='relative mt-8'>
              <div role='group' className={s.screen} style={{ aspectRatio: '4 / 3' }} aria-label='Recorded votes against what each mandate required'>
                <div className={cx(s.screenHead, s.legend)}>
                  <span>
                    #{short(v.ballot.proposalId)} · {view ? sum!.action : '…'}
                  </span>
                  <span>10 votes / div</span>
                </div>
                {view ? (
                  <div key={`${v.ballot.label}:${view.source}`}>
                    {rows.slice(0, 2).map((r, i) => (
                      <Lane key={r.name} row={r} view={view} top={i === 0 ? 35 : 65} />
                    ))}
                  </div>
                ) : (
                  <div aria-hidden>
                    {[35, 65].map((t) => (
                      <div key={t} className='absolute inset-x-0 px-3' style={{ top: `${t}%` }}>
                        <div className='h-0.5 w-1/3 bg-[color:var(--grid)] motion-safe:animate-pulse' />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className='mt-4 flex min-h-[44px] flex-col justify-center gap-2'>
              <p className='text-[15px] leading-[1.5] text-[color:var(--dim)]'>
                {sum ? (
                  <>
                    {sum.action} · <span className={s.mono}>{sum.left}</span> months left · snapshot <span className={s.mono}>{sum.snapshot}</span>
                  </>
                ) : (
                  'Reading the ballot…'
                )}
              </p>
              <StateLamp v={v} />
            </div>
            {v.state === 'local' && (
              <p role='alert' className='mt-3 flex flex-wrap items-center gap-x-4 border border-[color:var(--red)] px-4 py-3 text-[14px] leading-[1.5]'>
                <span className='min-w-0 flex-1'>Hedera or ENS did not answer: this is the local example, same rule, identifiers not on chain.</span>
                <Key onClick={v.retry} busy={v.rereading}>Retry</Key>
              </p>
            )}
            {v.liveFailed && (
              <p role='alert' className='mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border border-[color:var(--red)] px-4 py-3 text-[14px] leading-[1.5]'>
                <span className='min-w-0 flex-1'>The live ballot could not be read from Hedera.</span>
                <Key onClick={v.retry} busy={v.rereading}>Retry</Key>
              </p>
            )}
            {v.waiting && <p className={cx(s.legend, 'mt-3 text-[color:var(--ch1)]')}>Waiting for both delegates to vote…</p>}
            <Consequence ballot={v.ballot} select={v.select} className='mt-4' />
          </div>

          {/* Actions */}
          <aside className='flex min-w-0 flex-col gap-8 lg:col-span-3'>
            <OpenControl v={v} />
            <div className='flex flex-col gap-3 border-t border-[color:var(--grid)] pt-6'>
              <h2 className={cx(s.display, 'text-[18px]')}>Who carries the demo holder’s votes</h2>
              <DelegationControl d={d} />
            </div>
            {v.checked && (
              <div className='flex flex-col items-start gap-3 border-t border-[color:var(--grid)] pt-6'>
                <p className='text-[14px] leading-[1.5] text-[color:var(--dim)]'>{v.checked}</p>
                <Key onClick={v.retry} busy={v.rereading}>Verify again</Key>
              </div>
            )}
          </aside>
        </div>

        {/* Measurements */}
        <section className='mt-14 border-t border-[color:var(--frame)] pt-4' aria-label='Measurements'>
          <Legend className='mb-4 block text-[color:var(--dim)]'>Measurements</Legend>
          <div className='grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2'>
            {view ? rows.map((r) => <Facts key={r.name} row={r} view={view} />) : (
              <>
                <Skeleton />
                <Skeleton />
              </>
            )}
          </div>
        </section>
      </main>
    </Root>
  );
}
