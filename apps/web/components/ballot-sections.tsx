// Rendering of one ballot: the delegate ledger under the ring, and the arithmetic and sources the verdicts rest on
// ("Mandates", "Treasury proposal", "Vote" and "Verification" screens of docs/demo-flow.md).
// Does not know whether the data is live or local: see lib/ballot.ts.
import { clauseLabel, fromSeconds, missingLabel, type Verdict, type Vote } from '@/lib/scenario';
import { actionLabel, remainingMonths, reportTopic, type BallotView, type RowView } from '@/lib/ballot';
import { fmtWeight, Swatch } from '@/components/calorimeter';
import { AsciiRule } from '@/components/section-head';
import { Count } from '@/components/count';
import { cn } from '@/utils/cn';
import { RiArrowRightUpLine, RiCheckLine, RiErrorWarningLine, RiTimeLine } from '@remixicon/react';

const HASHSCAN = 'https://hashscan.io/testnet';
const MIRROR = 'https://testnet.mirrornode.hedera.com/api/v1';
/** One HCS message on the public mirror node (JSON, base64 payload): the exact message a verdict relies on. */
const hcsMessage = (topic: string, sequence: string) => `${MIRROR}/topics/${topic}/messages/${sequence}`;
const voteLabel: Record<Vote, string> = { for: 'For', against: 'Against', abstain: 'Abstain' };

const fmt = (amount: string) => new Intl.NumberFormat('en-US').format(BigInt(amount));
const day = (seconds: string) =>
  fromSeconds(seconds).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' });
export const short = (id: string) => (id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id);

export function External({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a
      className={cn('inline-flex items-center gap-0.5 underline decoration-hair underline-offset-[3px] hover:text-ink hover:decoration-steel', className)}
      href={href}
      target='_blank'
      rel='noreferrer'
    >
      {children}
      <RiArrowRightUpLine className='size-3.5 shrink-0' aria-hidden />
    </a>
  );
}

export function VerdictChip({ status }: { status: Verdict['status'] }) {
  const ui = {
    faithful: { label: 'Faithful to mandate', Icon: RiCheckLine, cls: 'border-for/45 text-ink [&>svg]:text-for' },
    divergent: { label: 'Broke its mandate', Icon: RiErrorWarningLine, cls: 'border-diverge bg-diverge text-ground' },
    pending: { label: 'Verification pending', Icon: RiTimeLine, cls: 'border-dashed border-steel/60 text-steel' },
  }[status];
  return (
    <span className={cn('inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 label whitespace-nowrap', ui.cls)}>
      <ui.Icon className='size-3.5' aria-hidden />
      {ui.label}
    </span>
  );
}

/**
 * Who wrote a rationale, read from how it starts: the agent's model, the rule alone (no model, or the scripted
 * ballots of 3-4 Dec), the model overruled by the rule before signing, or a vote injected on purpose.
 */
function authorOf(explanation: string) {
  if (/^INJECTED/.test(explanation)) return 'Injected by a script, against the mandate';
  if (/^Rule guard:/.test(explanation)) return 'Model overruled by the rule before signing';
  if (/^Rule-only|réserve restante/.test(explanation)) return 'Rule only, no model';
  return 'Written by the model (Claude Haiku), checked by the rule before signing';
}
const isFrench = (text: string) => /réserve|mois|seuil|non reconnue/.test(text);

/** The calculation behind one verdict, step by step, each step opening the public record it rests on. */
function Workings({ row, view }: { row: RowView & { verdict: Exclude<Verdict, { status: 'pending' }> }; view: BallotView }) {
  const { verdict, rationale } = row;
  const live = view.source === 'live';
  const months = view.mandates.find((m) => m.name === row.name)?.mandate?.minimumMonths;
  const report = view.report;
  const link = (href: string, label: string) => (live ? <External href={href}>{label}</External> : <span>{label} (local)</span>);
  const left = report ? BigInt(report.treasury) - BigInt(view.proposal.allocation) : null;
  const need = report && months !== undefined ? BigInt(months) * BigInt(report.monthlyCosts) : null;
  const reserveRule = verdict.clause === 'minimum-reserve' && left !== null && need !== null;

  return (
    <details className='group col-span-full text-meta text-steel'>
      <summary className='relative flex w-fit cursor-pointer list-none items-center gap-1.5 py-1 text-steel select-none before:absolute before:-inset-y-2 before:inset-x-0 hover:text-ink [&::-webkit-details-marker]:hidden'>
        <span aria-hidden className='font-mono transition-[rotate] duration-150 ease-out group-open:rotate-90'>
          ›
        </span>
        How this verdict was computed
      </summary>
      <ol className='mt-3 mb-2 flex max-w-[78ch] flex-col gap-3 border-l border-line pl-5'>
        <li>
          <b className='font-medium text-ink'>Mandate</b>, published before the snapshot:{' '}
          {months !== undefined ? <>keep at least {months} months of spending</> : 'none found'}.{' '}
          {link(hcsMessage(verdict.mandate.topicId, verdict.mandate.sequence), `HCS ${verdict.mandate.topicId} #${verdict.mandate.sequence}`)}
        </li>
        <li>
          <b className='font-medium text-ink'>Treasury report</b> in force at the snapshot:{' '}
          {report ? (
            <>
              {fmt(report.treasury)} tokens, {fmt(report.monthlyCosts)} spent a month (<span className='font-mono'>{report.id}</span>).{' '}
              {link(`${HASHSCAN}/topic/${reportTopic}`, `HCS ${reportTopic}`)}
            </>
          ) : (
            'none found'
          )}
        </li>
        <li>
          <b className='font-medium text-ink'>Rule</b>:{' '}
          {reserveRule ? (
            <>
              {fmt(left!.toString())} would remain after committing {fmt(view.proposal.allocation)}; the mandate needs {months} ×{' '}
              {fmt(report!.monthlyCosts)} = {fmt(need!.toString())}. {left! >= need! ? 'Enough' : 'Not enough'}, so the mandate requires{' '}
            </>
          ) : (
            <>{clauseLabel[verdict.clause]}, so the mandate requires </>
          )}
          <b className='font-medium text-ink'>{voteLabel[verdict.expected]}</b>.
        </li>
        <li>
          <b className='font-medium text-ink'>Rationale</b> cited by the vote ({rationale ? authorOf(rationale.explanation) : 'not found'}):
          {rationale && (
            <>
              <q className='mt-2 block bg-panel px-3 py-2 font-mono text-caption leading-relaxed text-ink/85 [quotes:none]'>{rationale.explanation}</q>
              {isFrench(rationale.explanation) && (
                <span className='mt-1 block text-caption'>Partly in French: written before 4 Dec, and an HCS message cannot be edited.</span>
              )}
              <span className='mt-1 block'>
                {link(hcsMessage(rationale.published.topicId, rationale.published.sequence), `HCS ${rationale.published.topicId} #${rationale.published.sequence}`)}
              </span>
            </>
          )}
        </li>
        <li>
          <b className='font-medium text-ink'>Vote recorded</b> on the Governor (VoteCast): {voteLabel[verdict.recorded.vote]} with{' '}
          {fmtWeight(BigInt(verdict.recorded.weight))}. {link(`${HASHSCAN}/transaction/${verdict.recorded.transactionHash}`, 'receipt')}
        </li>
      </ol>
      <p className={cn('mb-1 pl-5 font-medium', verdict.status === 'divergent' ? 'text-diverge' : 'text-ink')}>
        Expected {voteLabel[verdict.expected]}, recorded {voteLabel[verdict.recorded.vote]}:{' '}
        {verdict.status === 'divergent' ? 'the vote broke the mandate.' : 'the vote follows the mandate.'}
      </p>
    </details>
  );
}

const COLS = 'lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_11rem]';

/** One ledger line per delegate under the ring: who, what the mandate required, what was recorded, the verdict. */
export function DelegateRows({ view }: { view: BallotView }) {
  const live = view.source === 'live';
  return (
    <div role='table' aria-label='Votes and verdicts'>
      <div role='row' className={cn('hidden gap-x-6 border-b border-line pb-3 label text-steel lg:grid', COLS)}>
        <span role='columnheader'>Delegate</span>
        <span role='columnheader'>Mandate required</span>
        <span role='columnheader'>Recorded on chain</span>
        <span role='columnheader' className='text-right'>
          Verdict
        </span>
      </div>
      {view.rows.map((row, i) => {
        const { verdict, name, injected } = row;
        const mandate = view.mandates.find((m) => m.name === name);
        if (verdict.status === 'pending') {
          return (
            <div role='row' key={i} className={cn('grid min-h-[120px] items-center gap-x-6 gap-y-2 border-b border-line py-6', COLS)}>
              <span role='cell' className='display flex items-center gap-3 text-[1.75rem] text-ink'>
                <Swatch side='abstain' className='opacity-60' />
                {name}
              </span>
              <span role='cell' className='text-meta text-steel lg:col-span-2'>
                Missing evidence: {verdict.missing.map((m) => missingLabel[m]).join(', ')}
              </span>
              <span role='cell' className='lg:justify-self-end'>
                <VerdictChip status='pending' />
              </span>
            </div>
          );
        }
        const tx = verdict.recorded.transactionHash;
        const broke = verdict.status === 'divergent';
        return (
          <div
            role='row'
            key={i}
            style={{ animationDelay: `${120 + i * 90}ms` }}
            className={cn(
              'grid animate-enter grid-cols-2 items-start gap-x-6 gap-y-4 border-b border-line pt-7 pb-5',
              COLS,
              'relative',
              broke && 'bg-diverge/[0.05]',
            )}
          >
            {broke && <span aria-hidden className='hazard absolute inset-y-0 -left-5 w-1.5 sm:-left-8 lg:-left-10' />}
            <div role='cell' className='col-span-2 flex min-w-0 flex-col gap-0.5 lg:col-span-1'>
              <span className='display flex flex-wrap items-center gap-x-3 gap-y-1 text-[clamp(1.75rem,2.6vw,2.5rem)] leading-none text-ink'>
                <Swatch side={verdict.recorded.vote} className='size-3' />
                {name}
                {injected && <span className='rounded-full border border-diverge/70 px-2 py-0.5 font-sans label tracking-[0.08em] text-diverge'>Injected example</span>}
              </span>
              {mandate?.ens && <span className='mt-2 truncate font-mono text-caption text-steel'>{mandate.ens}</span>}
            </div>
            <div role='cell' className='flex flex-col gap-0.5'>
              <span className='label text-steel lg:hidden'>Mandate required</span>
              <span className={cn('text-title font-medium', broke ? 'text-diverge' : 'text-ink')}>{voteLabel[verdict.expected]}</span>
              <span className='text-caption text-steel'>by {clauseLabel[verdict.clause]}</span>
            </div>
            <div role='cell' className='flex flex-col gap-0.5'>
              <span className='label text-steel lg:hidden'>Recorded on chain</span>
              <span className='text-title text-ink'>
                <b className='font-medium'>{voteLabel[verdict.recorded.vote]}</b>
                <span className='ml-2 font-mono'>{fmtWeight(BigInt(verdict.recorded.weight))}</span>
              </span>
              <span className='font-mono text-caption text-steel'>
                {live ? <External href={`${HASHSCAN}/transaction/${tx}`}>{tx.slice(0, 10)}…</External> : `${tx.slice(0, 10)}… (local)`}
              </span>
            </div>
            <div role='cell' className='col-span-2 lg:col-span-1 lg:justify-self-end'>
              <VerdictChip status={verdict.status} />
            </div>
            <Workings row={{ ...row, verdict }} view={view} />
          </div>
        );
      })}
    </div>
  );
}

/** One term of the equation: a figure with what it counts underneath. */
function Term({ value, suffix, label, strong }: { value: number; suffix?: string; label: string; strong?: boolean }) {
  return (
    <span className='flex flex-col gap-3'>
      <Count value={value} suffix={suffix} className={cn('figure text-[clamp(2.5rem,6.4vw,7.25rem)] leading-[0.85]', strong ? 'text-ink' : 'text-steel')} />
      <span className='label text-steel'>{label}</span>
    </span>
  );
}
const Op = ({ children }: { children: React.ReactNode }) => (
  <span aria-hidden className='font-sans text-[clamp(2.25rem,5vw,5.5rem)] leading-[0.85] font-extralight text-accent'>
    {children}
  </span>
);

/** The reserve rule written out as the page computes it: what is left after the proposal, in months of spending. */
function Equation({ view }: { view: BallotView }) {
  const { report, proposal } = view;
  if (!report) return null;
  const left = (BigInt(report.treasury) - BigInt(proposal.allocation)).toString();
  const months = remainingMonths(view);
  return (
    <div className='flex flex-col gap-12' aria-label={`Treasury ${fmt(report.treasury)} minus commitment ${fmt(proposal.allocation)} leaves ${fmt(left)}, ${months} months of spending at ${fmt(report.monthlyCosts)} a month.`}>
      <div className='slide-in flex flex-wrap items-start gap-x-[2.5vw] gap-y-6'>
        <Term value={Number(report.treasury)} label='treasury' />
        <Op>−</Op>
        <Term value={Number(proposal.allocation)} label='this proposal' />
        <Op>=</Op>
        <Term value={Number(left)} label='left after it' strong />
      </div>
      <div className='slide-in flex flex-wrap items-start gap-x-[2.5vw] gap-y-6'>
        <Term value={Number(left)} label='left after it' />
        <Op>÷</Op>
        <Term value={Number(report.monthlyCosts)} label='spent a month' />
        <Op>=</Op>
        <span className='-my-3 rounded-[28px] bg-ink px-6 py-4 [&_.figure]:text-ground [&_.label]:text-ground/70'>
          <Term value={Number(months)} suffix=' mo' label='of reserve left' strong />
        </span>
      </div>
    </div>
  );
}

/** Each mandate against the result: its threshold, the comparison, the vote it requires. */
function Rulings({ view }: { view: BallotView }) {
  const months = remainingMonths(view);
  return (
    <ul className='grid gap-4 sm:grid-cols-2'>
      {view.mandates.map(({ delegate, name, mandate }) => {
        const row = view.rows.find((r) => r.name === name);
        const verdict = row && row.verdict.status !== 'pending' ? row.verdict : null;
        const reserve = verdict?.clause === 'minimum-reserve';
        const enough = months !== null && mandate ? Number(months) >= mandate.minimumMonths : null;
        return (
          <li key={delegate} className='scale-in flex flex-col gap-5 rounded-[24px] border border-line bg-panel p-6'>
            <span className='flex items-baseline justify-between gap-3'>
              <span className='display text-title text-ink'>{name}</span>
              {mandate && <span className='label text-steel'>mandate v{mandate.version}</span>}
            </span>
            {mandate ? (
              <p className='flex flex-wrap items-baseline gap-x-3 gap-y-1 text-ink'>
                {reserve && months !== null ? (
                  <>
                    <span className='figure text-[3.5rem] leading-none'>
                      {months} {enough ? '≥' : '<'} {mandate.minimumMonths}
                    </span>
                    <span className='font-sans text-meta text-steel'>months kept, at least {mandate.minimumMonths} promised</span>
                  </>
                ) : (
                  <span className='font-sans text-ui text-steel'>
                    Keeps at least {mandate.minimumMonths} months; this ballot turns on {verdict ? clauseLabel[verdict.clause] : 'missing evidence'}
                  </span>
                )}
              </p>
            ) : (
              <p className='text-meta text-steel'>No mandate published before the snapshot: abstention expected.</p>
            )}
            {verdict && (
              <p className='flex items-center gap-2 text-ui text-steel'>
                <Swatch side={verdict.expected} />
                requires <b className='font-semibold text-ink'>{voteLabel[verdict.expected]}</b>
                <span className='text-hair'>·</span>
                recorded{' '}
                <b className={cn('font-semibold', verdict.status === 'divergent' ? 'text-diverge' : 'text-ink')}>{voteLabel[verdict.recorded.vote]}</b>
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** A receipt line: label and value joined by dot leaders, or an ASCII rule. */
type Line = [label: string, value: React.ReactNode, tone?: 'ok' | 'diverge'] | 'rule' | 'double';

/**
 * Every source the verdicts read, printed like a thermal receipt: monospace, dot leaders, ASCII rules, a perforated
 * edge. The ticket form says what it is: a record of one check, made here, that anyone can redo.
 */
function Receipt({ rows, live }: { rows: Line[]; live: boolean }) {
  return (
    <div className='tilt on-paper relative self-start drop-shadow-[0_40px_60px_rgb(0_0_0/0.55)] [&_a]:decoration-paper-line [&_a:hover]:text-paper-ink [&_a:hover]:decoration-paper-ink'>
      <div aria-hidden className='h-2 bg-[radial-gradient(circle_at_5px_0,transparent_4px,var(--color-paper)_4.5px)] bg-[length:10px_8px] bg-repeat-x' />
      <div className='flex flex-col gap-1.5 bg-paper px-6 py-7 font-mono text-caption text-paper-steel sm:px-8'>
        <p className='text-center display text-[1.75rem] tracking-[-0.04em] text-paper-ink normal-case'>
          Agent Mand<span className='serif'>8</span>
        </p>
        <p className='text-center label text-paper-ink'>Verification receipt</p>
        <p className='text-center label'>{live ? 'read from Hedera, ENS and the Governor' : 'local example, not on chain'}</p>
        <AsciiRule char='=' className='my-1 min-w-full flex-none text-paper-line' />
        {rows.map((row, i) =>
          row === 'rule' || row === 'double' ? (
            <AsciiRule key={i} char={row === 'rule' ? '-' : '='} className='reveal-print my-1 min-w-full flex-none text-paper-line' style={{ '--i': i } as React.CSSProperties} />
          ) : (
            <p key={i} className='reveal-print flex items-baseline gap-2' style={{ '--i': i } as React.CSSProperties}>
              <span className={cn('shrink-0 whitespace-pre', row[2] ? 'text-paper-ink' : '')}>{row[0]}</span>
              <AsciiRule char='.' className='text-paper-line' />
              <span className={cn('min-w-0 truncate text-right', row[2] === 'diverge' ? 'font-semibold text-[oklch(0.52_0.2_25)]' : 'text-paper-ink')}>{row[1]}</span>
            </p>
          ),
        )}
        <AsciiRule char='=' className='my-1 min-w-full flex-none text-paper-line' />
        <p className='reveal-print text-center label' style={{ '--i': rows.length } as React.CSSProperties}>
          Computed in this browser · no server · redo it any time
        </p>
      </div>
      <div aria-hidden className='h-2 bg-[radial-gradient(circle_at_5px_8px,transparent_4px,var(--color-paper)_4.5px)] bg-[length:10px_8px] bg-repeat-x' />
    </div>
  );
}

/** What the verdicts were computed from: the arithmetic, each mandate's ruling, and every source it reads. */
export function BallotDetails({ view }: { view: BallotView }) {
  const live = view.source === 'live';
  const { proposal, report } = view;
  const id = (href: string, label: string) => (live ? <External href={href}>{label}</External> : <span>{label}</span>);

  const rows: Line[] = [
    ['Proposal', `#${short(proposal.proposalId)}`],
    ['Action', actionLabel(view)],
    ['Snapshot', day(proposal.snapshotSeconds)],
    'rule',
    ...view.mandates.flatMap(({ name, ens, mandate }): Line[] =>
      mandate
        ? [
            [`${name} mandate`, ens ?? name],
            ['  published', id(`${HASHSCAN}/topic/${mandate.published.topicId}`, `HCS ${mandate.published.topicId} #${mandate.published.sequence}`)],
            ['  threshold', `${mandate.minimumMonths} months · v${mandate.version}`],
          ]
        : [[`${name} mandate`, 'none before the snapshot']],
    ),
    'rule',
    ...(report
      ? ([
          ['Treasury report', report.id],
          [
            '  source',
            /^0x[0-9a-f]{40}$/i.test(report.source) && live ? <External href={`${HASHSCAN}/account/${report.source}`}>{short(report.source)}</External> : report.source,
          ],
          ['  dated', day(report.asOf)],
        ] as Line[])
      : ([['Treasury report', 'none cited yet']] as Line[])),
    'double',
    ...view.rows.map(
      (r): Line => [
        r.name,
        r.verdict.status === 'pending' ? 'PENDING' : r.verdict.status === 'divergent' ? '✕ BROKE ITS MANDATE' : '✓ FAITHFUL',
        r.verdict.status === 'divergent' ? 'diverge' : r.verdict.status === 'pending' ? undefined : 'ok',
      ],
    ),
  ];
  return (
    <div className='flex flex-col gap-24'>
      <Equation view={view} />
      <div className='grid grid-cols-1 items-start gap-x-16 gap-y-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]'>
        <Rulings view={view} />
        <Receipt rows={rows} live={live} />
      </div>
    </div>
  );
}
