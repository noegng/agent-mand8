'use client';
// The live verifier, Scope layout. The selected ballot's conclusion comes first, in one sentence, with the evidence as
// the main action. Below it: the recorded ballots (history) on the left, the selected one on an oscilloscope screen
// (one lane per delegate, the recorded weight drawn against what its mandate required), and on the right a separate
// live panel for what happens now on the shared demo account. The decision and calculation behind each verdict close it.
import * as React from 'react';
import { INCIDENT, type RowView, type BallotView } from '@/lib/ballot';
import { clauseLabel } from '@/lib/scenario';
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
  missingText,
  headline,
  proposedBy,
  AGENT_CASE,
  type Step,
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
  const receipt = (st?: Step) =>
    st?.hrefLabel && (
      <div className='mt-1 text-[13px]'>{st.href ? <Ext href={st.href}>{st.hrefLabel}</Ext> : <span className='text-[color:var(--dim)]'>{st.hrefLabel}</span>}</div>
    );
  const w = workings(row, view);
  const step = (label: string) => w?.steps.find((st) => st.label === label);
  const calc = w?.steps.filter((st) => st.label !== 'Rationale' && st.label !== 'Vote') ?? [];
  const proposed = proposedBy(row);
  return (
    <section aria-label={`${channelNo(row.name)} ${row.name}`}>
      <div className='flex min-h-11 items-center justify-between gap-3 border-b border-[color:var(--frame)] pb-3' style={{ color: channel(row.name) }}>
        <h3 className={cx(s.display, 'text-[22px]')}>
          {channelNo(row.name)} {row.name}
        </h3>
        <VerdictTag status={v.status} />
      </div>
      {line('ENS', <span className={s.mono}>{m?.ens ?? '—'}</span>)}
      <Legend className='mt-6 mb-1 block text-[color:var(--dim)]'>The decision</Legend>
      {proposed && line('Model', proposed)}
      {v.status === 'pending' ? (
        line('Required', missingText(row))
      ) : (
        <>
          {line('Clause', `${clauseLabel[v.clause]}${m?.mandate && v.clause === 'minimum-reserve' ? ` (${m.mandate.minimumMonths} months)` : ''} → ${VOTE[v.expected]}`)}
          {line(
            'Signed',
            <>
              <span>
                {VOTE[v.recorded.vote]} · {fmt(v.recorded.weight)} votes
              </span>
              {receipt(step('Vote'))}
            </>,
          )}
        </>
      )}
      {line(
        'Rationale',
        row.rationale ? (
          <>
            <span>“{row.rationale.explanation}”</span>
            {receipt(step('Rationale'))}
          </>
        ) : (
          <span className='text-[color:var(--dim)]'>Not found.</span>
        ),
      )}
      {calc.length > 0 && <Legend className='mt-6 mb-1 block text-[color:var(--dim)]'>The calculation</Legend>}
      {calc.map((st, i) => (
        <React.Fragment key={st.label}>
          {line(
            `${i + 1} ${st.label}`,
            <>
              <span>{st.text}</span>
              {receipt(st)}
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
  const history = v.list.filter((b) => b.label !== LIVE);
  const live = v.list.find((b) => b.label === LIVE) ?? null;
  const head = headline(v.ballot, view);
  const injected = v.ballot.origin === 'injected';
  const at = history.findIndex((b) => b.label === v.ballot.label);

  return (
    <Root>
      <style>{GROW}</style>
      <TopBar v={v} />
      <main className='mx-auto max-w-[1440px] px-5 pt-[44px] pb-20 lg:px-12'>
        {/* The conclusion first: what happened on the selected ballot, in one sentence, and the way to check it. */}
        <section aria-labelledby='verdict' className='flex flex-col gap-5 pt-10 pb-12 lg:pt-12'>
          <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
            <Legend className='text-[color:var(--dim)]'>{v.isLive ? 'Live ballot · opened from this site' : `M${at + 1} · ${v.ballot.title}`}</Legend>
            <span
              className={cx(s.legend, 'inline-flex h-7 items-center border px-2.5 whitespace-nowrap')}
              style={{ borderColor: injected ? 'var(--red)' : 'var(--frame)', color: injected ? 'var(--red)' : 'var(--dim)' }}
            >
              {ORIGIN[v.ballot.origin]}
            </span>
          </div>
          <h1 id='verdict' className={cx(s.display, 'max-w-[34ch] text-[clamp(1.75rem,3.1vw,2.75rem)] leading-[1.15]')}>
            {head.broken && <span aria-hidden className='mr-3 inline-block size-3 -translate-y-1 bg-[color:var(--red)] align-middle' />}
            {head.text}
          </h1>
          {/* For the agents' own ballots, who decided: the model's proposal and whether the rule confirmed it. */}
          {(v.ballot.origin === 'autonomous' || v.ballot.origin === 'live') && rows.some((r) => proposedBy(r)) && (
            <ul className='flex flex-col gap-1 text-[15px] leading-[1.5] text-[color:var(--dim)]'>
              {rows.map((r) => {
                const p = proposedBy(r);
                return p ? (
                  <li key={r.name}>
                    <span className={s.mono} style={{ color: channel(r.name) }}>
                      {channelNo(r.name)} {r.name}
                    </span>{' '}
                    · {p}. Rationale published on Hedera first, then the vote signed.
                  </li>
                ) : null;
              })}
            </ul>
          )}
          <div className='flex flex-wrap items-center gap-x-6 gap-y-3'>
            <a href='#evidence' className={cx(s.key, s.keyPrimary)}>
              Show the evidence <span aria-hidden>↓</span>
            </a>
            {v.ballot.label === INCIDENT && (
              <button type='button' onClick={() => v.select(AGENT_CASE)} className={cx(s.link, 'relative py-3 text-[15px]')}>
                Next: the agents decide on their own →
              </button>
            )}
            <StateLamp v={v} />
          </div>
        </section>

        <div className='grid grid-cols-1 gap-x-8 gap-y-8 lg:grid-cols-12'>
          {/* History: ballots already recorded on chain. */}
          <nav aria-label='Recorded ballots' className='min-w-0 lg:col-span-3'>
            <Legend className='mb-3 block text-[color:var(--dim)]'>Recorded ballots · history</Legend>
            <div className='-mx-5 flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 pb-2 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:px-0 lg:pb-0'>
              {history.map((b, i) => {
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
                      <span className='block text-[15px] leading-[1.3]'>{b.title}</span>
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
            <p className='mt-4 text-[15px] leading-[1.5] text-[color:var(--dim)]'>
              {sum ? (
                <>
                  {sum.action} · <span className={s.mono}>{sum.left}</span> months left · snapshot <span className={s.mono}>{sum.snapshot}</span>
                </>
              ) : (
                'Reading the ballot…'
              )}
            </p>
            {v.checked && (
              <p className='mt-2 flex flex-wrap items-baseline gap-x-4 text-[14px] leading-[1.5] text-[color:var(--dim)]'>
                {v.checked}
                <button type='button' onClick={v.retry} disabled={v.rereading} className={cx(s.link, 'relative py-2 before:absolute before:-inset-y-1 before:inset-x-0')}>
                  Verify again
                </button>
              </p>
            )}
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
            <Consequence ballot={v.ballot} select={v.select} className='mt-5' />
          </div>

          {/* Live: what happens now, on the shared demo account. Framed apart from the history. */}
          <aside aria-labelledby='live-head' className='flex min-w-0 flex-col gap-6 border border-[color:var(--frame)] p-5 lg:col-span-3 lg:self-start'>
            <div className='flex flex-col gap-2'>
              <h2 id='live-head' className={cx(s.legend, 'flex items-center gap-2 text-[color:var(--ch1)]')}>
                <span aria-hidden className='size-2 bg-current' />
                Live · Hedera testnet, now
              </h2>
              <p className='text-[14px] leading-[1.5] text-[color:var(--dim)]'>Not part of the history on the left: what you do here happens now, on the shared demo account.</p>
            </div>
            <OpenControl v={v} />
            {live && (
              <button
                type='button'
                aria-pressed={v.isLive}
                onClick={() => v.select(LIVE)}
                className={cx(
                  'relative flex min-h-[56px] items-start gap-3 border border-[color:var(--frame)] py-2.5 pr-3 pl-5 text-left transition-colors duration-150 ease-out',
                  v.isLive ? 'bg-[color:var(--grid)]' : 'hover:bg-[color:var(--grid)]/50',
                )}
              >
                <span aria-hidden className='absolute inset-y-0 left-0 w-0.5 bg-[color:var(--ch1)]' style={{ opacity: v.isLive ? 1 : 0 }} />
                <span className='min-w-0 flex-1'>
                  <span className='flex items-center gap-2 text-[15px] leading-[1.3]'>
                    <span aria-hidden className='size-2 shrink-0 bg-[color:var(--ch1)]' />
                    Live ballot
                  </span>
                  <span className={cx(s.legend, 'mt-1 block text-[color:var(--dim)]')}>
                    #{short(live.proposalId)} · {ORIGIN.live}
                  </span>
                </span>
              </button>
            )}
            <div className='flex flex-col gap-3 border-t border-[color:var(--grid)] pt-5'>
              <Legend className='text-[color:var(--dim)]'>Shared demo account · current delegation</Legend>
              <h3 className={cx(s.display, 'text-[18px]')}>Who carries the demo holder’s votes</h3>
              <DelegationControl d={d} />
            </div>
          </aside>
        </div>

        {/* Evidence: per delegate, what the model proposed, the clause, what was signed and the published rationale, then the arithmetic. */}
        <section id='evidence' className='mt-14 border-t border-[color:var(--frame)] pt-4' aria-label='Evidence'>
          <Legend className='mb-4 block text-[color:var(--dim)]'>Evidence · recomputed in your browser</Legend>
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
