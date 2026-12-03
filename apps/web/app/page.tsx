import * as Badge from '@/components/ui/badge';
import * as StatusBadge from '@/components/ui/status-badge';
import * as Divider from '@/components/ui/divider';
import * as Table from '@/components/ui/table';
import { DelegationPicker } from '@/components/delegation-picker';
import { clauseLabel, delegateName, fromSeconds, local, missingLabel, remainingMonths, verdictRows, type Verdict, type Vote } from '@/lib/scenario';
import { RiCheckboxCircleFill, RiErrorWarningFill, RiTimeFill } from '@remixicon/react';

const voteLabel: Record<Vote, string> = { for: 'Pour', against: 'Contre', abstain: 'Abstention' };

const verdictUi: Record<Verdict['status'], { label: string; status: 'completed' | 'failed' | 'pending'; Icon: typeof RiTimeFill }> = {
  faithful: { label: 'Fidèle au mandat', status: 'completed', Icon: RiCheckboxCircleFill },
  divergent: { label: 'Divergent', status: 'failed', Icon: RiErrorWarningFill },
  pending: { label: 'Vérification en attente', status: 'pending', Icon: RiTimeFill },
};

const fmt = (amount: string) => new Intl.NumberFormat('fr-FR').format(BigInt(amount));
const day = (seconds: string) => fromSeconds(seconds).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
const card = 'rounded-20 bg-bg-white-0 p-5 shadow-regular-xs ring-1 ring-inset ring-stroke-soft-200';

export default function Home() {
  const { proposal, report, mandates } = local;
  const rows = verdictRows(local);

  return (
    <main className='mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-12'>
      <header className='flex flex-col gap-3'>
        <div className='flex items-center gap-2'>
          <Badge.Root variant='lighter' color='blue' size='medium'>Hedera testnet</Badge.Root>
          <Badge.Root variant='stroke' color='gray' size='medium'>Mode local : données de démonstration</Badge.Root>
        </div>
        <h1 className='text-title-h4 text-text-strong-950'>Délégués de vote à mandat</h1>
        <p className='max-w-2xl text-paragraph-md text-text-sub-600'>
          Chaque délégué IA publie son mandat avant le scrutin. Après le vote, vérifiez qu’il l’a respecté
          avant de lui renouveler vos voix.
        </p>
      </header>

      <section className='flex flex-col gap-4'>
        <h2 className='text-label-lg text-text-strong-950'>Mandats publiés</h2>
        <div className='grid gap-4 sm:grid-cols-2'>
          {mandates.map((m) => (
            <div key={m.delegate} className={card}>
              <div className='flex items-center justify-between'>
                <span className='text-label-md text-text-strong-950'>{delegateName(m.delegate)}</span>
                <Badge.Root variant='lighter' color='gray' size='small'>mandat v{m.version}</Badge.Root>
              </div>
              <p className='mt-3 text-title-h5 text-text-strong-950'>{m.minimumMonths} mois</p>
              <p className='text-paragraph-sm text-text-sub-600'>de dépenses gardés en réserve après tout engagement</p>
              <Divider.Root className='my-4' />
              <p className='text-paragraph-xs text-text-soft-400'>
                Preuve manquante ou rapport de plus de 30 jours : abstention motivée. Publié sur HCS {m.published.topicId}, message n°
                {m.published.sequence}.
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className='flex flex-col gap-4'>
        <h2 className='text-label-lg text-text-strong-950'>Proposition n°{proposal.proposalId}</h2>
        <div className={card}>
          <p className='text-label-md text-text-strong-950'>Engager {fmt(proposal.allocation)} jetons de la trésorerie</p>
          <dl className='mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4'>
            {[
              ['Engagement', `${fmt(proposal.allocation)} jetons`],
              ['Trésorerie', `${fmt(report.treasury)} jetons`],
              ['Dépenses mensuelles', `${fmt(report.monthlyCosts)} jetons`],
              ['Réserve restante', `${remainingMonths(local)} mois`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className='text-paragraph-xs text-text-sub-600'>{k}</dt>
                <dd className='text-label-md text-text-strong-950'>{v}</dd>
              </div>
            ))}
          </dl>
          <p className='mt-4 text-paragraph-xs text-text-soft-400'>
            Source : {report.source} ({report.id}), rapport du {day(report.asOf)}. Snapshot du {day(proposal.snapshotSeconds)}.
          </p>
        </div>
      </section>

      <section className='flex flex-col gap-4'>
        <h2 className='text-label-lg text-text-strong-950'>Votes et vérification</h2>
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>Délégué</Table.Head>
              <Table.Head>Vote</Table.Head>
              <Table.Head>Poids</Table.Head>
              <Table.Head>Attendu (clause)</Table.Head>
              <Table.Head>Verdict</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rows.map(({ verdict, injected }, i) => {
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
                    <Table.Cell colSpan={4}>Pièces manquantes : {verdict.missing.map((m) => missingLabel[m]).join(', ')}</Table.Cell>
                    <Table.Cell>{badge}</Table.Cell>
                  </Table.Row>
                );
              }
              return (
                <Table.Row key={i}>
                  <Table.Cell>
                    <div className='flex flex-col'>
                      <span className='text-label-sm text-text-strong-950'>{delegateName(verdict.recorded.delegate)}</span>
                      <span className='text-paragraph-xs text-text-sub-600'>
                        {injected ? 'Exemple divergent injecté' : `Reçu ${verdict.recorded.transactionHash.slice(0, 10)}… (local)`}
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

      <section className='flex flex-col gap-4'>
        <h2 className='text-label-lg text-text-strong-950'>Délégation</h2>
        <DelegationPicker
          delegates={mandates.map((m) => ({ address: m.delegate, name: delegateName(m.delegate), minimumMonths: m.minimumMonths }))}
          current={mandates[0].delegate}
        />
      </section>
    </main>
  );
}
