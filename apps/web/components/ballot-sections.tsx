// Rendering of one ballot ("Mandates", "Treasury proposal", "Vote" and "Verification" screens of docs/demo-flow.md).
// Does not know whether the data is live or local: see lib/ballot.ts.
import * as Badge from '@/components/ui/badge';
import * as StatusBadge from '@/components/ui/status-badge';
import * as Divider from '@/components/ui/divider';
import * as Table from '@/components/ui/table';
import { clauseLabel, fromSeconds, missingLabel, type Verdict, type Vote } from '@/lib/scenario';
import { remainingMonths, type BallotView } from '@/lib/ballot';
import { RiCheckboxCircleFill, RiErrorWarningFill, RiExternalLinkLine, RiTimeFill } from '@remixicon/react';

const HASHSCAN = 'https://hashscan.io/testnet';
const voteLabel: Record<Vote, string> = { for: 'For', against: 'Against', abstain: 'Abstain' };

const verdictUi: Record<Verdict['status'], { label: string; status: 'completed' | 'failed' | 'pending'; Icon: typeof RiTimeFill }> = {
  faithful: { label: 'Faithful to mandate', status: 'completed', Icon: RiCheckboxCircleFill },
  divergent: { label: 'Divergent', status: 'failed', Icon: RiErrorWarningFill },
  pending: { label: 'Verification pending', status: 'pending', Icon: RiTimeFill },
};

const fmt = (amount: string) => new Intl.NumberFormat('en-US').format(BigInt(amount));
const day = (seconds: string) =>
  fromSeconds(seconds).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' });
const short = (id: string) => (id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id);
const card = 'rounded-20 bg-bg-white-0 p-5 shadow-regular-xs ring-1 ring-inset ring-stroke-soft-200';
const link = 'inline-flex items-center gap-0.5 underline decoration-stroke-sub-300 underline-offset-2 hover:text-text-strong-950';

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className={link} href={href} target='_blank' rel='noreferrer'>
      {children}
      <RiExternalLinkLine className='size-3' aria-hidden />
    </a>
  );
}

export function BallotSections({ view }: { view: BallotView }) {
  const live = view.source === 'live';
  const { proposal, report } = view;
  const months = remainingMonths(view);

  return (
    <>
      <section className='flex flex-col gap-4'>
        <h2 className='text-label-lg text-text-strong-950'>Mandates in force at the snapshot</h2>
        <div className='grid gap-4 sm:grid-cols-2'>
          {view.mandates.map(({ delegate, name, ens, mandate }) => (
            <div key={delegate} className={card}>
              <div className='flex items-center justify-between gap-2'>
                <div className='flex flex-col'>
                  <span className='text-label-md text-text-strong-950'>{name}</span>
                  {ens && <span className='text-paragraph-xs text-text-sub-600'>{ens}</span>}
                </div>
                {mandate && <Badge.Root variant='lighter' color='gray' size='small'>mandate v{mandate.version}</Badge.Root>}
              </div>
              {mandate ? (
                <>
                  <p className='mt-3 text-title-h5 text-text-strong-950'>{mandate.minimumMonths} months</p>
                  <p className='text-paragraph-sm text-text-sub-600'>of spending kept in reserve after any commitment</p>
                  <Divider.Root className='my-4' />
                  <p className='text-paragraph-xs text-text-soft-400'>
                    Missing evidence or a report older than 30 days: reasoned abstention. Published on HCS{' '}
                    {live ? (
                      <External href={`${HASHSCAN}/topic/${mandate.published.topicId}`}>{mandate.published.topicId}</External>
                    ) : (
                      mandate.published.topicId
                    )}
                    , message #{mandate.published.sequence}.
                  </p>
                </>
              ) : (
                <p className='mt-3 text-paragraph-sm text-text-sub-600'>No mandate published before the snapshot: abstention expected.</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className='flex flex-col gap-4'>
        <h2 className='text-label-lg text-text-strong-950'>Proposal #{short(proposal.proposalId)}</h2>
        <div className={card}>
          <p className='text-label-md text-text-strong-950'>Commit {fmt(proposal.allocation)} tokens from the treasury</p>
          <dl className='mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4'>
            {[
              ['Commitment', `${fmt(proposal.allocation)} tokens`],
              ['Treasury', report ? `${fmt(report.treasury)} tokens` : '—'],
              ['Monthly spending', report ? `${fmt(report.monthlyCosts)} tokens` : '—'],
              ['Remaining reserve', months ? `${months} months` : '—'],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className='text-paragraph-xs text-text-sub-600'>{k}</dt>
                <dd className='text-label-md text-text-strong-950'>{v}</dd>
              </div>
            ))}
          </dl>
          <p className='mt-4 text-paragraph-xs text-text-soft-400'>
            {report ? (
              <>
                Source:{' '}
                {/^0x[0-9a-f]{40}$/i.test(report.source) && live ? (
                  <External href={`${HASHSCAN}/account/${report.source}`}>treasury {short(report.source)}</External>
                ) : (
                  report.source
                )}{' '}
                ({report.id}), report of {day(report.asOf)}.{' '}
              </>
            ) : (
              'No report cited yet. '
            )}
            Snapshot on {day(proposal.snapshotSeconds)}.
          </p>
        </div>
      </section>

      <section className='flex flex-col gap-4'>
        <h2 className='text-label-lg text-text-strong-950'>Votes and verification</h2>
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>Delegate</Table.Head>
              <Table.Head>Vote</Table.Head>
              <Table.Head>Weight</Table.Head>
              <Table.Head>Expected (clause)</Table.Head>
              <Table.Head>Verdict</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {view.rows.map(({ verdict, name, injected }, i) => {
              const ui = verdictUi[verdict.status];
              const badge = (
                <StatusBadge.Root status={ui.status} variant='light'>
                  <StatusBadge.Icon as={ui.Icon} />
                  {ui.label}
                </StatusBadge.Root>
              );
              if (verdict.status === 'pending') {
                return (
                  <Table.Row key={i}>
                    <Table.Cell>
                      <span className='text-label-sm text-text-strong-950'>{name}</span>
                    </Table.Cell>
                    <Table.Cell colSpan={3}>Missing evidence: {verdict.missing.map((m) => missingLabel[m]).join(', ')}</Table.Cell>
                    <Table.Cell>{badge}</Table.Cell>
                  </Table.Row>
                );
              }
              const tx = verdict.recorded.transactionHash;
              return (
                <Table.Row key={i}>
                  <Table.Cell>
                    <div className='flex flex-col'>
                      <span className='text-label-sm text-text-strong-950'>{name}</span>
                      <span className='text-paragraph-xs text-text-sub-600'>
                        {injected && 'Injected divergent example · '}
                        {live ? <External href={`${HASHSCAN}/transaction/${tx}`}>Receipt {tx.slice(0, 10)}…</External> : `Receipt ${tx.slice(0, 10)}… (local)`}
                      </span>
                    </div>
                  </Table.Cell>
                  <Table.Cell>{voteLabel[verdict.recorded.vote]}</Table.Cell>
                  <Table.Cell>{fmt(verdict.recorded.weight)}</Table.Cell>
                  <Table.Cell>
                    {voteLabel[verdict.expected]} <span className='text-text-soft-400'>({clauseLabel[verdict.clause]})</span>
                  </Table.Cell>
                  <Table.Cell>{badge}</Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Root>
      </section>
    </>
  );
}
