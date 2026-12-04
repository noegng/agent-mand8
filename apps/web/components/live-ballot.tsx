'use client';
// Choix du scrutin et chargement en direct dans le navigateur (vérificateur A1, sans serveur ni clé).
// - Scrutins enregistrés (deployments/ballots.json) : « Rejeu », preuves déjà sur la chaîne.
// - Scrutin ouvert depuis le site (back Railway) : « En direct ». Tant que les agents n'ont pas voté, la page
//   se relit toutes les 8 s ; un scrutin pas encore indexé par le mirror reste « en attente », sans repli local.
// - Sources indisponibles sur un scrutin enregistré : scénario local étiqueté, avec un bouton pour réessayer.
import * as React from 'react';
import * as Alert from '@/components/ui/alert';
import * as Badge from '@/components/ui/badge';
import * as Button from '@/components/ui/button';
import * as SegmentedControl from '@/components/ui/segmented-control';
import { BallotSections } from '@/components/ballot-sections';
import { ballots as recorded, ballotTitle, loadBallot, localView, type Ballot, type BallotView } from '@/lib/ballot';
import { BACKEND_URL, getStatus, HASHSCAN_TX, openBallot, type Status } from '@/lib/backend';
import { RiErrorWarningFill, RiInformationFill, RiLoader4Line } from '@remixicon/react';

const LIVE = 'live';
const REFRESH_MS = 8_000;
const now = () => Math.floor(Date.now() / 1000);

type Result = { key: string; label: string } & ({ status: 'ready'; view: BallotView } | { status: 'failed'; message: string });
type Opening = { status: 'idle' } | { status: 'sending' } | { status: 'done'; tx: string } | { status: 'refused'; message: string };

const liveBallot = (b: { proposalId: string; voteEnd: string }): Ballot & { voteEnd: string } => ({
  label: LIVE,
  proposalId: b.proposalId,
  voteEnd: b.voteEnd,
  note: 'Scrutin ouvert depuis ce site : les deux agents le lisent, votent et publient leur justification, sans intervention.',
});

export function LiveBallot() {
  const [live, setLive] = React.useState<(Ballot & { voteEnd: string }) | null>(null);
  const [selected, setSelected] = React.useState(recorded[0].label);
  const [attempt, setAttempt] = React.useState(0);
  const [result, setResult] = React.useState<Result | null>(null);
  const [agents, setAgents] = React.useState<Status | null>(null);
  const [opening, setOpening] = React.useState<Opening>({ status: 'idle' });

  const list = live ? [live, ...recorded] : recorded;
  const ballot = list.find((b) => b.label === selected) ?? recorded[0];
  const isLive = ballot.label === LIVE;
  const key = `${ballot.label}:${ballot.proposalId}:${attempt}`;
  // On garde l'affichage du même scrutin pendant qu'on le relit : pas de retour à « chargement » toutes les 8 s.
  const shown = result && result.label === `${ballot.label}:${ballot.proposalId}` ? result : null;

  // État du back (agents, dernier scrutin ouvert) au chargement.
  React.useEffect(() => {
    getStatus().then((reply) => {
      if (!reply.ok) return;
      setAgents(reply.data);
      const last = reply.data.lastBallot;
      if (last && BigInt(last.voteEnd) > BigInt(now())) setLive(liveBallot(last));
    });
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const label = `${ballot.label}:${ballot.proposalId}`;
    loadBallot(ballot).then(
      (view) => !cancelled && setResult({ key, label, status: 'ready', view }),
      (e: unknown) => !cancelled && setResult({ key, label, status: 'failed', message: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      cancelled = true;
    };
  }, [ballot, key]);

  // Scrutin en direct : relire tant qu'un vote manque (ou que le mirror ne l'a pas encore indexé) et que la fenêtre est ouverte.
  const waiting =
    isLive &&
    live !== null &&
    BigInt(live.voteEnd) > BigInt(now()) &&
    (!shown || shown.status === 'failed' || shown.view.rows.some((r) => r.verdict.status === 'pending'));
  React.useEffect(() => {
    if (!waiting || shown?.key !== key) return;
    const timer = setTimeout(() => setAttempt((n) => n + 1), REFRESH_MS);
    return () => clearTimeout(timer);
  }, [waiting, shown, key]);

  async function open() {
    setOpening({ status: 'sending' });
    const reply = await openBallot();
    if (reply.ok) {
      setLive(liveBallot(reply.data));
      setSelected(LIVE);
      setOpening({ status: 'done', tx: reply.data.tx });
    } else if (reply.retryAfterSeconds !== undefined) {
      const minutes = Math.ceil(reply.retryAfterSeconds / 60);
      setOpening({ status: 'refused', message: `Un scrutin a été ouvert il y a moins de 10 minutes : réessayez dans ${minutes} min.` });
    } else {
      setOpening({ status: 'refused', message: `Ouverture impossible : ${reply.error}.` });
    }
  }

  return (
    <div className='flex flex-col gap-10'>
      {BACKEND_URL && (
        <section className='flex flex-col gap-3 rounded-20 bg-bg-weak-50 p-5 ring-1 ring-inset ring-stroke-soft-200'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='flex flex-col gap-1'>
              <h2 className='text-label-lg text-text-strong-950'>Essayer en direct</h2>
              <p className='text-paragraph-sm text-text-sub-600'>
                Ouvrez un scrutin « engager 30 000 jetons sur 100 000 » : les deux délégués votent seuls dans la minute.
              </p>
            </div>
            <Button.Root variant='primary' mode='filled' size='small' disabled={opening.status === 'sending'} onClick={open}>
              {opening.status === 'sending' && <Button.Icon as={RiLoader4Line} className='animate-spin' />}
              {opening.status === 'sending' ? 'Transaction en cours…' : 'Ouvrir un scrutin'}
            </Button.Root>
          </div>
          <p className='text-paragraph-xs text-text-soft-400'>
            {agents
              ? `Agents ${agents.agents === 'running' ? 'en marche' : 'arrêtés'}${agents.hbar !== null ? ` · compte de démo : ${agents.hbar.toFixed(1)} HBAR testnet` : ''}`
              : 'Connexion au back…'}
          </p>
          {opening.status === 'done' && (
            <p className='text-paragraph-sm text-text-sub-600' role='status'>
              Scrutin ouvert (
              <a className='underline underline-offset-2' href={HASHSCAN_TX(opening.tx)} target='_blank' rel='noreferrer'>
                transaction
              </a>
              ). Les votes apparaissent ci-dessous dès qu’ils sont confirmés.
            </p>
          )}
          {opening.status === 'refused' && (
            <p className='text-paragraph-sm text-text-sub-600' role='status'>
              {opening.message}
            </p>
          )}
        </section>
      )}

      <div className='flex flex-col gap-2'>
        <SegmentedControl.Root value={ballot.label} onValueChange={setSelected}>
          <SegmentedControl.List>
            {list.map((b) => (
              <SegmentedControl.Trigger key={b.label} value={b.label}>
                {b.label === LIVE ? 'Scrutin en direct' : (ballotTitle[b.label] ?? b.label)}
              </SegmentedControl.Trigger>
            ))}
          </SegmentedControl.List>
        </SegmentedControl.Root>
        <div className='flex flex-wrap items-center gap-2'>
          <Badge.Root variant='lighter' color={isLive ? 'green' : 'gray'} size='small'>
            {isLive ? 'En direct' : 'Rejeu'}
          </Badge.Root>
          <p className='text-paragraph-xs text-text-sub-600'>
            {isLive ? ballot.note : `${ballot.note} · scrutin enregistré, preuves déjà sur la chaîne.`}
          </p>
        </div>
      </div>

      {(!shown || (isLive && shown.status === 'failed')) && (
        <p className='flex items-center gap-2 text-paragraph-sm text-text-sub-600' role='status'>
          <RiLoader4Line className='size-4 animate-spin' aria-hidden />
          {isLive
            ? 'Transaction en attente : indexation du scrutin par le mirror Hedera…'
            : 'Lecture d’ENS, du mirror Hedera et du Governor, puis recalcul des verdicts dans votre navigateur…'}
        </p>
      )}

      {shown?.status === 'ready' && waiting && (
        <Alert.Root variant='lighter' status='information' size='small'>
          <Alert.Icon as={RiInformationFill} />
          Transaction en attente : les agents n’ont pas encore tous voté. Actualisation automatique toutes les 8 s.
        </Alert.Root>
      )}

      {shown?.status === 'failed' && !isLive && (
        <Alert.Root variant='lighter' status='warning' size='small'>
          <Alert.Icon as={RiErrorWarningFill} />
          <span className='flex-1'>Sources testnet indisponibles ({shown.message}). Affichage des données de démonstration locales.</span>
          <Button.Root size='xxsmall' variant='neutral' mode='stroke' onClick={() => setAttempt((n) => n + 1)}>
            Réessayer
          </Button.Root>
        </Alert.Root>
      )}

      {shown?.status === 'ready' && <BallotSections view={shown.view} />}
      {shown?.status === 'failed' && !isLive && <BallotSections view={localView()} />}
    </div>
  );
}
