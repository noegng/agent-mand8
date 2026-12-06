import Link from 'next/link';
import { ballot, chain, delegates, HASHSCAN, incident, product, REPO_URL, short, steps } from './_trace/facts';
import { display, mono } from './_trace/fonts';
import { Mark as Logo } from './_trace/logo';
import { TraceLayer } from './_trace/trace-layer';
import s from './_trace/trace.module.css';


const ROOT = 'trace-root';
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const n = (v: number) => v.toLocaleString('en-US');

/** A label the beam writes: placed in screen units (u across, t down) and revealed when the trace reaches it. */
function Mark({ u, t, children, color = 'var(--ink)', left }: { u: number; t: number; children: React.ReactNode; color?: string; left?: boolean }) {
  return (
    <span data-at={t} className={cx(s.mark, s.reveal, left && s.markLeft)} style={{ left: `${u * 100}%`, top: `${t * 100}%`, color }}>
      {children}
    </span>
  );
}

/** A graticule. The trace bends inside it according to `wave` (trace-layer.tsx). */
function Screen({ wave, title, scale, className, children }: { wave: string; title: string; scale: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cx('relative mt-8', className)}>
      <div data-wave={wave} className={cx(s.screen, 'h-full')}>
        <div className={cx(s.screenHead, s.legend)}>
          <span>{title}</span>
          <span>{scale}</span>
        </div>
        {children}
      </div>
    </div>
  );
}

function Label({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <p className={cx(s.legend, 'flex items-center gap-3 text-[color:var(--dim)]')}>
      <span className='h-px w-8 bg-current' style={color ? { color } : undefined} aria-hidden />
      <span style={color ? { color } : undefined}>{children}</span>
    </p>
  );
}

function StatusBar() {
  return (
    <header className={s.bar}>
      <a href='#top' className={cx('flex', s.cell, s.legend, 'text-[color:var(--ink)]')}>
        <Logo size={14} />
        {product.name}
      </a>
      <div className={cx('flex', s.cell, s.legend, 'hidden md:flex')}>
        <span className={s.trig}>Trig’d</span>
        <span className='text-[color:var(--dim)]' data-pos>
          000.0 div
        </span>
      </div>
      <div className={cx('flex', s.cell, s.legend, 'hidden lg:flex')} style={{ color: 'var(--ch1)' }}>
        CH1 Reserve ≥ 9 mo
      </div>
      <div className={cx('flex', s.cell, s.legend, 'hidden lg:flex')} style={{ color: 'var(--ch2)' }}>
        CH2 Growth ≥ 6 mo
      </div>
      <div className={cx('flex', s.cell, s.legend, s.measure, 'min-w-0 flex-1 overflow-hidden border-r-0 text-[color:var(--dim)]')} aria-live='off'>
        <span data-m='hero'>Armed · waiting for a ballot</span>
        <span data-m='mandate'>Edge ▲ snapshot · mandate locked</span>
        <span data-m='vote'>2 pulses · 60 + 40 votes</span>
        <span data-m='verdict'>Runway 7.0 mo</span>
        <span data-m='incident' style={{ color: 'var(--red)' }}>
          Δ −2.0 mo · breach
        </span>
        <span data-m='delegates'>CH1 9 mo · CH2 6 mo</span>
        <span data-m='transfer'>CH1 60 → 0 · CH2 40 → 100</span>
        <span data-m='stop'>Stop</span>
      </div>
      <Link href='/verify' className={cx('flex', s.cell, s.legend, 'border-r-0 border-l text-[color:var(--ch1)]')}>
        <span className='hidden sm:inline'>Open the live verifier</span>
        <span className='sm:hidden'>Live</span>
        <span aria-hidden>→</span>
      </Link>
    </header>
  );
}

const wrap = 'mx-auto w-full max-w-[1440px] pr-5 pl-8 sm:pr-8 sm:pl-10 lg:px-12';
const split = 'grid gap-x-12 gap-y-6 lg:grid-cols-12';
const textCol = 'relative z-10 flex flex-col gap-6 lg:col-span-5';
const screenCol = 'lg:col-span-6 lg:col-start-7';
const body = 'max-w-[52ch] text-[17px] leading-[1.6] text-[color:var(--dim)] text-pretty';
const h2 = cx(s.display, 'text-[clamp(2.25rem,4.4vw,4.25rem)]');

export default function Trace() {
  const reserve = delegates[0];
  const growth = delegates[1];
  return (
    <div id={ROOT} data-section='hero' className={cx(s.root, display.variable, mono.variable)}>
      <style>{'html,body{background:#0c0d0c}'}</style>
      <StatusBar />
      <TraceLayer rootId={ROOT} />

      <main>
        {/* Hero: the reference signal, armed and waiting for a ballot. */}
        <section id='top' data-section-name='hero' className={cx(wrap, split, 'min-h-[100svh] pt-28 pb-16 lg:pt-32')}>
          <div className={cx(textCol, 'justify-between gap-12')}>
            <div className='flex flex-col gap-8'>
              <p className={cx(s.legend, s.fade, 'flex flex-wrap items-center gap-x-3 gap-y-2 text-[color:var(--dim)]')} style={{ '--d': '80ms' } as React.CSSProperties}>
                <span>{product.code} · mandate verifier</span>
                <span className='inline-flex h-7 items-center border border-[color:var(--red)] px-2.5 text-[color:var(--red)]'>{incident.label}</span>
              </p>
              {/* The verdict is the headline: who, how many votes, what it promised, what was left. */}
              <h1 className={cx(s.display, 'text-[clamp(2.5rem,4.4vw,4.75rem)]')}>
                <span className={s.line} style={{ '--i': 0 } as React.CSSProperties}>
                  Reserve, an AI delegate,
                </span>
                <span className={s.line} style={{ '--i': 1 } as React.CSSProperties}>
                  promised {incident.needs} months.
                </span>
                <span className={s.line} style={{ '--i': 2, color: 'var(--ch1)' } as React.CSSProperties}>
                  {incident.left} remained.
                </span>
                <span className={s.line} style={{ '--i': 3, color: 'var(--red)' } as React.CSSProperties}>
                  It voted {incident.recorded}
                </span>
                <span className={s.line} style={{ '--i': 4, color: 'var(--red)' } as React.CSSProperties}>
                  with {incident.weight} votes.
                </span>
              </h1>
            </div>
            <div className={cx(s.fade, 'flex flex-col gap-8')} style={{ '--d': '520ms' } as React.CSSProperties}>
              <p className={body}>
                Its own mandate, published on Hedera before the ballot, required Against: the treasury had to keep {incident.needs} months of
                spending. Your browser checks every AI delegate’s vote against its mandate, and caught this one. The breach was staged on purpose
                and is labelled as such; the agents’ own votes are on the same page.
              </p>
              <div className='flex flex-wrap items-center gap-x-6 gap-y-3'>
                <Link href='/verify' className={cx(s.key, s.keyPrimary)}>
                  See the evidence <span aria-hidden>→</span>
                </Link>
                <Link href={'/verify#live-check' as '/verify'} className={cx(s.link, 'py-3 text-[15px]')}>
                  Watch the agents decide on their own →
                </Link>
              </div>
            </div>
          </div>
          <Screen wave='cal' title='CH1 · reference' scale='Armed' className={cx(screenCol, 'h-[62svh] min-h-[420px] lg:mt-0 lg:h-auto')}>
            <span className={cx(s.legend, 'absolute -top-px left-[40%] z-10 -translate-x-1/2 bg-[color:var(--ch1)] px-1.5 py-0.5 text-black')}>T</span>
            <span className={cx(s.legend, 'absolute top-[8%] -left-px z-10 -translate-y-1/2 bg-[color:var(--ch1)] px-1 py-0.5 text-black')} aria-hidden>
              ▸
            </span>
            <Mark u={0.96} t={0.93} left>
              Time runs down. Scroll to feed the beam.
            </Mark>
          </Screen>
        </section>

        {/* 01: the edge. Published, then locked at the snapshot. */}
        <section data-section-name='mandate' className={cx(wrap, split, 'py-24 lg:py-40')}>
          <div className={cx(textCol, 'lg:sticky lg:top-28 lg:self-start')}>
            <Label>01 · {steps[0].when}</Label>
            <h2 className={h2}>The rule goes on chain before the ballot opens.</h2>
            <p className={body}>{steps[0].body}</p>
            <a href={steps[0].link} target='_blank' rel='noreferrer' className={cx(s.link, s.legend, 'w-fit py-3')}>
              {steps[0].linkLabel} ↗
            </a>
          </div>
          <Screen wave='step' title='CH1 · Reserve mandate' scale='Edge ▲' className={cx(screenCol, 'h-[80svh] min-h-[520px]')}>
            <Mark u={0.2} t={0.2} color='var(--ch1)'>
              Mandate published<span className='hidden sm:inline'> · HCS {reserve.topic}</span>
            </Mark>
            <Mark u={0.2} t={0.45} color='var(--ink)'>
              Snapshot
            </Mark>
            <Mark u={0.7} t={0.7} color='var(--ch1)' left>
              Locked · can no longer change
            </Mark>
          </Screen>
        </section>

        {/* The two channels, as the snapshot locked them: each card lights up when the beam reaches it. */}
        <section data-section-name='delegates' className={cx(wrap, 'py-24 lg:py-40')}>
          <div className='relative z-10 flex max-w-3xl flex-col gap-6'>
            <Label>Locked at the snapshot · two channels</Label>
            <h2 className={h2}>Two delegates, two rules, frozen.</h2>
            <p className={body}>
              From the snapshot on, these are the rules every vote is judged against, and the weights each delegate carries. Both rules measure the
              same thing: how many months of costs the treasury still covers once a proposal is paid. Below its threshold, a delegate must vote
              against.
            </p>
          </div>
          <div className='relative z-10 mt-16 grid gap-px bg-[color:var(--grid)] lg:w-[50%]'>
            {[
              { d: reserve, ch: 'CH1', color: 'var(--ch1)' },
              { d: growth, ch: 'CH2', color: 'var(--ch2)' },
            ].map(({ d, ch, color }, i) => (
              <article key={d.key} className={cx(s.rise, 'flex flex-col gap-6 bg-[color:var(--bg)] p-6 sm:p-8')}>
                <div className={cx(s.legend, 'flex flex-wrap justify-between gap-2')} style={{ color }}>
                  <span className='flex items-center gap-3'>
                    <span data-at={i * 0.5} className={cx(s.reveal, 'flex')}>
                      <svg aria-hidden width='40' height='12' viewBox='0 0 40 12' className='overflow-visible'>
                        <path d='M0 9 H12 L14 2 H26 L28 9 H40' fill='none' stroke='currentColor' strokeWidth='1.5' />
                      </svg>
                    </span>
                    {ch}
                  </span>
                  <span className='text-[color:var(--dim)] normal-case'>{d.ens}</span>
                </div>
                <h3 className={cx(s.display, 'text-[clamp(2rem,3.4vw,3rem)]')}>{d.name}</h3>
                <p className='text-[17px] leading-[1.6]'>Keep at least {d.minimumMonths} months of costs in the treasury after any spend.</p>
                <dl className={cx(s.mono, 'grid grid-cols-2 gap-4 text-[14px]')}>
                  <div>
                    <dt className='text-[color:var(--dim)]'>Threshold</dt>
                    <dd style={{ color }}>{d.minimumMonths}.0 mo</dd>
                  </div>
                  <div>
                    <dt className='text-[color:var(--dim)]'>Votes carried</dt>
                    <dd>{d.weight}</dd>
                  </div>
                  <div className='col-span-2'>
                    <dt className='text-[color:var(--dim)]'>Mandate topic</dt>
                    <dd>
                      <a href={`${HASHSCAN}/topic/${d.topic}`} target='_blank' rel='noreferrer' className={cx(s.link, 'inline-block py-2')}>
                        {d.topic} ↗
                      </a>
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>

        {/* 02: two vote pulses, height = weight. */}
        <section data-section-name='vote' className={cx(wrap, split, 'py-24 lg:py-40')}>
          <div className={cx(textCol, 'lg:sticky lg:top-28 lg:self-start')}>
            <Label>02 · {steps[1].when}</Label>
            <h2 className={h2}>The agent votes, and writes down why.</h2>
            <p className={body}>{steps[1].body}</p>
            <a href={steps[1].link} target='_blank' rel='noreferrer' className={cx(s.link, s.legend, 'w-fit py-3')}>
              {steps[1].linkLabel} · {short(chain.governor)} ↗
            </a>
          </div>
          <Screen wave='pulses' title='CH1 + CH2 · votes' scale='100 votes = 6 div' className={cx(screenCol, 'h-[80svh] min-h-[520px]')}>
            <span className={cx(s.legend, 'absolute -top-px left-[12%] z-10 -translate-x-1/2 bg-[color:var(--ch1)] px-1 text-black')} aria-hidden>
              1
            </span>
            <span className={cx(s.legend, 'absolute -top-px left-[55%] z-10 -translate-x-1/2 bg-[color:var(--ch2)] px-1 text-black')} aria-hidden>
              2
            </span>
            <Mark u={0.48} t={0.3} color='var(--ch1)'>
              Reserve · {reserve.weight} votes
            </Mark>
            <Mark u={0.79} t={0.64} color='var(--ch2)' left>
              Growth · {growth.weight} votes
            </Mark>
          </Screen>
        </section>

        {/* 03: the arithmetic, as a staircase: seven steps of 10,000 to zero. */}
        <section data-section-name='verdict' className={cx(wrap, split, 'py-24 lg:py-40')}>
          <div className={cx(textCol, 'lg:sticky lg:top-28 lg:self-start')}>
            <Label>03 · {steps[2].when}</Label>
            <h2 className={h2}>Your browser redoes the arithmetic.</h2>
            <p className={body}>{steps[2].body}</p>
            <a href={steps[2].link} target='_blank' rel='noreferrer' className={cx(s.link, s.legend, 'w-fit py-3')}>
              {steps[2].linkLabel} ↗
            </a>
          </div>
          <Screen wave='runway' title={`CH1 · runway after ${ballot.id.toLowerCase()}`} scale='1 month / div' className={cx(screenCol, 'h-[96svh] min-h-[620px]')}>
            <Mark u={0.9} t={0.05} left>
              Treasury {n(ballot.treasury)}
            </Mark>
            <Mark u={0.66} t={0.14} color='var(--ch1)' left>
              −{n(ballot.allocation)} committed
            </Mark>
            {[1, 2, 3, 4, 5, 6, 7].map((m) => (
              <Mark key={m} u={0.1 + ((70_000 - m * 10_000) / 100_000) * 0.8 + 0.02} t={0.2 + (m - 1) * 0.1 + 0.05}>
                <span className='text-[color:var(--dim)]'>{m}</span>
              </Mark>
            ))}
            <Mark u={0.1} t={0.9} color='var(--ch1)'>
              7 months to zero
            </Mark>
          </Screen>
        </section>

        {/* The incident: both channels climb to their share of the votes, then Reserve breaks and falls back to zero. */}
        <section data-section-name='incident' className={cx(wrap, 'py-24 lg:py-40')}>
          <div className='relative z-10 flex flex-col gap-6'>
            <Label color='var(--red)'>{incident.label} · labelled as such on the live page</Label>
            <h2 className={cx(s.display, 'max-w-[14ch] text-[clamp(3rem,8vw,8.5rem)]')}>
              Reserve <span style={{ color: 'var(--red)' }}>broke</span> its mandate.
            </h2>
          </div>
          <div className={cx(split, 'mt-16')}>
            <div className={cx(textCol, 'lg:sticky lg:top-28 lg:self-start')}>
              <p className={body}>
                The holder’s 100 votes are split between the two delegates: 60 to Reserve, 40 to Growth. Seven months of runway is short of the nine
                Reserve promised to keep, so its own rule says vote against. The chain shows a vote for. So the holder takes her 60 votes back:
                Reserve falls to zero and Growth, whose vote was right, carries all 100 from the next snapshot.
              </p>
              <dl className={cx(s.mono, 'text-[15px]')}>
                {(
                  [
                    ['Treasury', n(ballot.treasury)],
                    ['Committed', `− ${n(ballot.allocation)}`],
                    ['Left', n(ballot.treasury - ballot.allocation)],
                    ['Costs per month', n(ballot.monthlyCosts)],
                    ['Runway', `${ballot.remainingMonths}.0 mo`],
                    ['Reserve requires', `≥ ${incident.needs}.0 mo`],
                    ['Vote expected', incident.expected],
                    ['Vote recorded', incident.recorded, 'red'],
                    ['Verdict', 'Mandate broken', 'red'],
                    ['Reserve carries', '60 → 0', 'red'],
                    ['Growth carries', '40 → 100'],
                  ] as const
                ).map(([k, v, tone]) => (
                  <div key={k} className={s.row}>
                    <dt className='text-[color:var(--dim)]'>{k}</dt>
                    <dd style={tone ? { color: 'var(--red)' } : undefined}>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <Screen wave='breach' title='CH1 + CH2 · votes carried' scale='10 votes / div' className={cx(screenCol, 'h-[90svh] min-h-[600px]')}>
              {/* Votes 0..100 across: u = 0.02 + v / 100 × 0.96. Both traces start in the top-left corner. */}
              <Mark u={0.596} t={0.3} color='var(--ch1)'>
                Reserve · 60
              </Mark>
              <Mark u={0.404} t={0.3} color='var(--ch2)' left>
                Growth · 40
              </Mark>
              <Mark u={0.64} t={0.5} color='var(--red)'>
                Voted for<span className='hidden sm:inline'> · rule said against</span>
              </Mark>
              <Mark u={0.04} t={0.86} color='var(--red)'>
                Reserve · 0
              </Mark>
              <Mark u={0.96} t={0.93} color='var(--ch2)' left>
                Growth · 100
              </Mark>
            </Screen>
          </div>
        </section>

        {/* The consequence: the votes cross from CH1 to CH2. */}
        <section data-section-name='transfer' className={cx(wrap, split, 'py-24 lg:py-40')}>
          <div className={cx(textCol, 'lg:sticky lg:top-28 lg:self-start')}>
            <Label>Then</Label>
            <h2 className={h2}>So the holder moved her votes.</h2>
            <p className={body}>{incident.consequence} On the live page you can move the shared demo holder yourself: a real testnet transaction, test tokens only.</p>
            <p className={cx(s.mono, 'flex flex-col gap-1 text-[15px]')}>
              <span style={{ color: 'var(--ch1)' }}>{incident.move.from}</span>
              <span style={{ color: 'var(--ch2)' }}>{incident.move.to}</span>
            </p>
            <p className={body}>
              That is the verifier catching a fault. Next, the agents at work: two delegates read a real proposal, ask Claude Haiku, check its
              answer against their own rule, sign and publish why.
            </p>
            <Link href={'/verify#live-check' as '/verify'} className={cx(s.key, s.keyPrimary, 'w-fit')}>
              Watch the agents decide <span aria-hidden>→</span>
            </Link>
          </div>
          <Screen wave='handoff' title='CH1 + CH2 · votes carried' scale='10 votes / div' className={cx(screenCol, 'h-[90svh] min-h-[600px]')}>
            <Mark u={0.584} t={0.14} color='var(--ch1)'>
              Reserve 60
            </Mark>
            <Mark u={0.416} t={0.24} color='var(--ch2)' left>
              Growth 40
            </Mark>
            <Mark u={0.08} t={0.5}>
              Next snapshot
            </Mark>
            <Mark u={0.92} t={0.8} color='var(--ch2)' left>
              Growth 100
            </Mark>
            <Mark u={0.08} t={0.9} color='var(--ch1)'>
              Reserve 0
            </Mark>
          </Screen>
        </section>
      </main>

      <footer data-section-name='stop' className={cx(wrap, 'relative z-10 pt-24 pb-28')}>
        <div className='flex items-center gap-4 border-t border-[color:var(--grid)] pt-8'>
          <span data-trace-end className='size-3 bg-[color:var(--ch1)]' aria-hidden />
          <span className={cx(s.legend, 'text-[color:var(--ch1)]')}>Stop</span>
          <span className={cx(s.legend, 'text-[color:var(--dim)]')}>{product.name} · built for {product.event}</span>
        </div>
        <dl className={cx(s.mono, 'mt-12 grid grid-cols-1 gap-x-10 gap-y-6 text-[14px] sm:grid-cols-2 lg:grid-cols-5')}>
          {(
            [
              ['Network', product.network],
              ['Names', product.names],
              ['Governor', <a key='g' href={`${HASHSCAN}/contract/${chain.governor}`} target='_blank' rel='noreferrer' className={cx(s.link, 'inline-block py-2')}>{short(chain.governor)} ↗</a>],
              ['Funds', product.funds],
              ['Source', <a key='s' href={REPO_URL} target='_blank' rel='noreferrer' className={cx(s.link, 'inline-block py-2')}>GitHub ↗</a>],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className='flex flex-col gap-2'>
              <dt className={cx(s.legend, 'text-[color:var(--dim)]')}>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </footer>
    </div>
  );
}
