'use client';
// Choix du scrutin et chargement en direct dans le navigateur (vérificateur A1, sans serveur ni clé).
// Si une source est indisponible (mirror, RPC, ENS), on affiche le scénario local, étiqueté, avec un bouton pour réessayer.
import * as React from 'react';
import * as Alert from '@/components/ui/alert';
import * as Button from '@/components/ui/button';
import * as SegmentedControl from '@/components/ui/segmented-control';
import { BallotSections } from '@/components/ballot-sections';
import { ballots, ballotTitle, loadBallot, localView, type BallotView } from '@/lib/ballot';
import { RiErrorWarningFill, RiLoader4Line } from '@remixicon/react';

type Result = { key: string } & ({ status: 'ready'; view: BallotView } | { status: 'failed'; message: string });
type State = { status: 'loading' } | Result;

export function LiveBallot() {
  const [selected, setSelected] = React.useState(ballots[0].label);
  const [attempt, setAttempt] = React.useState(0);
  const [result, setResult] = React.useState<Result | null>(null);
  const ballot = ballots.find((b) => b.label === selected) ?? ballots[0];
  // Un résultat vaut pour la requête qui l'a produit : tant qu'il ne correspond pas au choix courant, on charge.
  const key = `${ballot.label}:${attempt}`;
  const state: State = result?.key === key ? result : { status: 'loading' };

  React.useEffect(() => {
    let cancelled = false;
    loadBallot(ballot).then(
      (view) => !cancelled && setResult({ key, status: 'ready', view }),
      (e: unknown) => !cancelled && setResult({ key, status: 'failed', message: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      cancelled = true;
    };
  }, [ballot, key]);

  return (
    <div className='flex flex-col gap-10'>
      <div className='flex flex-col gap-2'>
        <SegmentedControl.Root value={selected} onValueChange={setSelected}>
          <SegmentedControl.List>
            {ballots.map((b) => (
              <SegmentedControl.Trigger key={b.label} value={b.label}>
                {ballotTitle[b.label] ?? b.label}
              </SegmentedControl.Trigger>
            ))}
          </SegmentedControl.List>
        </SegmentedControl.Root>
        <p className='text-paragraph-xs text-text-sub-600'>{ballot.note}</p>
      </div>

      {state.status === 'loading' && (
        <p className='flex items-center gap-2 text-paragraph-sm text-text-sub-600' role='status'>
          <RiLoader4Line className='size-4 animate-spin' aria-hidden />
          Lecture d’ENS, du mirror Hedera et du Governor, puis recalcul des verdicts dans votre navigateur…
        </p>
      )}

      {state.status === 'failed' && (
        <Alert.Root variant='lighter' status='warning' size='small'>
          <Alert.Icon as={RiErrorWarningFill} />
          <span className='flex-1'>
            Sources testnet indisponibles ({state.message}). Affichage des données de démonstration locales.
          </span>
          <Button.Root size='xxsmall' variant='neutral' mode='stroke' onClick={() => setAttempt((n) => n + 1)}>
            Réessayer
          </Button.Root>
        </Alert.Root>
      )}

      {state.status === 'ready' && <BallotSections view={state.view} />}
      {state.status === 'failed' && <BallotSections view={localView()} />}
    </div>
  );
}
