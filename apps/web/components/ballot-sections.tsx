// Rendering of one ballot: the delegate rows under the ring, and the mandates and proposal it was judged on
// ("Mandates", "Treasury proposal", "Vote" and "Verification" screens of docs/demo-flow.md).
// Does not know whether the data is live or local: see lib/ballot.ts.
import { clauseLabel, fromSeconds, missingLabel, type Verdict, type Vote } from '@/lib/scenario';
import { actionLabel, remainingMonths, reportTopic, type BallotView, type RowView } from '@/lib/ballot';
import { fmtWeight, Swatch } from '@/components/calorimeter';
import { cn } from '@/utils/cn';
import { RiCheckLine, RiErrorWarningLine, RiExternalLinkLine, RiTimeLine } from '@remixicon/react';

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
    <a className={cn('inline-flex items-center gap-1 underline decoration-hair hover:text-ink hover:decoration-steel', className)} href={href} target='_blank' rel='noreferrer'>
      {children}
      <RiExternalLinkLine className='size-3.5 shrink-0' aria-hidden />
    </a>
  );
}

export function VerdictChip({ status }: { status: Verdict['status'] }) {
  const ui = {
    faithful: { label: 'Faithful to mandate', Icon: RiCheckLine, cls: 'border-accent/50 text-ink [&>svg]:text-accent' },
    divergent: { label: 'Broke its mandate', Icon: RiErrorWarningLine, cls: 'border-diverge bg-diverge text-ground' },
    pending: { label: 'Verification pending', Icon: RiTimeLine, cls: 'border-dashed border-steel/60 text-steel' },
  }[status];
  return (
    <span className={cn('inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-medium whitespace-nowrap', ui.cls)}>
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
    <details className='group col-span-full border-t border-line pt-2 text-[13px] text-steel'>
      <summary className='w-fit cursor-pointer rounded text-ink underline decoration-hair hover:decoration-steel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'>
        How this verdict was computed
      </summary>
      <ol className='mt-3 flex list-decimal flex-col gap-2.5 pl-5 marker:font-mono marker:text-steel'>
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
              <q className='mt-1 block border-l-2 border-hair pl-3 text-ink/85 [quotes:none]'>{rationale.explanation}</q>
              {isFrench(rationale.explanation) && (
                <span className='mt-1 block text-[12px]'>Partly in French: written before 4 Dec, and an HCS message cannot be edited.</span>
              )}
              <span className='mt-1 block'>
                {link(hcsMessage(rationale.published.topicId, rationale.published.sequence), `HCS ${rationale.published.topicId} #${rationale.published.sequence}`)}
              </span>
            </>
          )}
        </li>
        <li>
          <b className='font-medium text-ink'>Vote recorded</b> on the Governor (VoteCast): {voteLabel[verdict.recorded.vote]} with{' '}
          {fmtWeight(BigInt(verdict.recorded.weight))}.{' '}
          {link(`${HASHSCAN}/transaction/${verdict.recorded.transactionHash}`, 'receipt')}
        </li>
      </ol>
      <p className={cn('mt-3 font-medium', verdict.status === 'divergent' ? 'text-diverge' : 'text-ink')}>
        Expected {voteLabel[verdict.expected]}, recorded {voteLabel[verdict.recorded.vote]}:{' '}
        {verdict.status === 'divergent' ? 'the vote broke the mandate.' : 'the vote follows the mandate.'}
      </p>
    </details>
  );
}

/** One row per delegate under the ring: mandate, expected vote, recorded vote, verdict, receipt. */
export function DelegateRows({ view }: { view: BallotView }) {
  const live = view.source === 'live';
  const months = remainingMonths(view);
  return (
    <ul className='flex flex-col gap-2'>
      {view.rows.map((row, i) => {
        const { verdict, name, injected } = row;
        const mandate = view.mandates.find((m) => m.name === name);
        if (verdict.status === 'pending') {
          return (
            <li key={i} className='flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-dashed border-line bg-panel-2/60 px-4 py-3'>
              <Swatch side='abstain' className='opacity-50' />
              <span className='min-w-28 font-medium text-ink'>{name}</span>
              <span className='flex-1 text-[13px] text-steel'>
                Missing evidence: {verdict.missing.map((m) => missingLabel[m]).join(', ')}
              </span>
              <VerdictChip status='pending' />
            </li>
          );
        }
        const tx = verdict.recorded.transactionHash;
        const reserve = mandate?.mandate ? `min ${mandate.mandate.minimumMonths} months${months ? `, ${months} left` : ''}` : 'no mandate';
        return (
          <li
            key={i}
            className={cn(
              'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-lg border bg-panel-2 px-4 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto]',
              verdict.status === 'divergent' ? 'border-diverge/70 bg-[linear-gradient(90deg,color-mix(in_srgb,var(--color-diverge)_9%,transparent),transparent_55%)]' : 'border-line',
            )}
          >
            <Swatch side={verdict.recorded.vote} className='size-4 rounded-full' />
            <div className='flex min-w-0 flex-col'>
              <span className='flex flex-wrap items-center gap-x-2 font-semibold text-ink'>
                {name}
                {injected && <span className='rounded border border-steel/50 px-1.5 text-[11px] font-medium tracking-wide text-steel'>Injected example</span>}
              </span>
              {mandate?.ens && <span className='truncate font-mono text-[12px] text-steel'>{mandate.ens}</span>}
            </div>
            <div className='flex flex-col items-end text-right'>
              <span className='whitespace-nowrap'>
                <span className='text-[13px] text-steel'>voted </span>
                <b className='font-semibold text-ink'>{voteLabel[verdict.recorded.vote]}</b>
                <span className='ml-2 font-mono text-ink'>{fmtWeight(BigInt(verdict.recorded.weight))}</span>
              </span>
              <span className='text-[12px] text-steel' title={`Mandate: ${reserve}`}>
                expected <b className={cn('font-semibold', verdict.status === 'divergent' ? 'text-diverge' : 'text-ink')}>{voteLabel[verdict.expected]}</b> ·{' '}
                {clauseLabel[verdict.clause]}
              </span>
            </div>
            <div className='col-span-3 flex items-center justify-between gap-3 sm:col-span-1 sm:flex-col sm:items-end sm:gap-1'>
              <VerdictChip status={verdict.status} />
              <span className='font-mono text-[11px] text-steel'>
                {live ? <External href={`${HASHSCAN}/transaction/${tx}`}>receipt {tx.slice(0, 10)}…</External> : `receipt ${tx.slice(0, 10)}… (local)`}
              </span>
            </div>
            <Workings row={{ ...row, verdict }} view={view} />
          </li>
        );
      })}
    </ul>
  );
}

/** What the verdicts were computed from: the mandates in force at the snapshot, and the proposal with its report. */
export function BallotDetails({ view }: { view: BallotView }) {
  const live = view.source === 'live';
  const { proposal, report } = view;
  const months = remainingMonths(view);
  const facts: [string, string][] = [
    ['Commitment', `${fmt(proposal.allocation)} tokens`],
    ['Treasury', report ? `${fmt(report.treasury)} tokens` : '—'],
    ['Monthly spending', report ? `${fmt(report.monthlyCosts)} tokens` : '—'],
    ['Reserve left after it', months ? `${months} months` : '—'],
  ];

  return (
    <div className='grid gap-6 lg:grid-cols-[1fr_1.15fr]'>
      <div className='flex flex-col gap-4'>
        <h3 className='text-[15px] font-semibold text-ink'>Mandates in force at the snapshot</h3>
        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2'>
          {view.mandates.map(({ delegate, name, ens, mandate }) => (
            <div key={delegate} className='flex flex-col gap-3 rounded-xl border border-line bg-panel p-5'>
              <div className='flex items-start justify-between gap-3'>
                <div className='flex min-w-0 flex-col'>
                  <span className='font-semibold text-ink'>{name}</span>
                  {ens && <span className='truncate font-mono text-[12px] text-steel'>{ens}</span>}
                </div>
                {mandate && <span className='rounded-full border border-line px-2.5 py-0.5 font-mono text-[12px] text-steel'>v{mandate.version}</span>}
              </div>
              {mandate ? (
                <>
                  <p className='flex items-baseline gap-2'>
                    <span className='font-mono text-[34px] leading-none text-ink'>{mandate.minimumMonths}</span>
                    <span className='text-ink'>months of reserve</span>
                  </p>
                  <p className='text-[13px] leading-relaxed text-steel'>kept after any commitment, or it abstains</p>
                  <p className='border-t border-line pt-3 font-mono text-[12px] text-steel'>
                    HCS{' '}
                    {live ? (
                      <External href={`${HASHSCAN}/topic/${mandate.published.topicId}`}>{mandate.published.topicId}</External>
                    ) : (
                      mandate.published.topicId
                    )}{' '}
                    · message #{mandate.published.sequence}
                  </p>
                </>
              ) : (
                <p className='text-[13px] text-steel'>No mandate published before the snapshot: abstention expected.</p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className='flex flex-col gap-4'>
        <h3 className='text-[15px] font-semibold text-ink'>Proposal #{short(proposal.proposalId)}</h3>
        <div className='flex flex-col gap-5 rounded-xl border border-line bg-panel p-5'>
          <p className='text-[17px] text-ink'>{actionLabel(view)}</p>
          <dl className='grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4'>
            {facts.map(([k, v], i) => (
              <div key={k} className={cn('flex flex-col gap-1.5', i === facts.length - 1 && 'sm:border-l sm:border-hair sm:pl-6')}>
                <dt className='text-[12px] text-steel'>{k}</dt>
                <dd className='flex items-baseline gap-1.5 font-mono text-ink'>
                  <span className='text-[26px] leading-none'>{v.split(' ')[0]}</span>
                  <span className='text-[12px] text-steel'>{v.split(' ').slice(1).join(' ')}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className='text-[13px] leading-relaxed text-steel'>
            {report ? (
              <>
                Source:{' '}
                {/^0x[0-9a-f]{40}$/i.test(report.source) && live ? (
                  <External href={`${HASHSCAN}/account/${report.source}`}>treasury {short(report.source)}</External>
                ) : (
                  report.source
                )}{' '}
                (<span className='font-mono'>{report.id}</span>), report of {day(report.asOf)}.{' '}
              </>
            ) : (
              'No report cited yet. '
            )}
            Snapshot on {day(proposal.snapshotSeconds)}.
          </p>
        </div>
      </div>
    </div>
  );
}
