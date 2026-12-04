import * as Badge from '@/components/ui/badge';
import { DelegationPicker } from '@/components/delegation-picker';
import { LiveBallot } from '@/components/live-ballot';
import deployment from '../../../deployments/testnet.json';

const names: Record<string, string> = { reserve: 'Réserve', growth: 'Croissance' };
const delegates = deployment.delegates.map((d) => ({ address: d.address, name: names[d.name] ?? d.name, minimumMonths: d.minimumMonths }));

export default function Home() {
  return (
    <main className='mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-12'>
      <header className='flex flex-col gap-3'>
        <div className='flex items-center gap-2'>
          <Badge.Root variant='lighter' color='blue' size='medium'>Hedera testnet</Badge.Root>
          <Badge.Root variant='stroke' color='gray' size='medium'>Vérifié dans votre navigateur</Badge.Root>
        </div>
        <h1 className='text-title-h4 text-text-strong-950'>Délégués de vote à mandat</h1>
        <p className='max-w-2xl text-paragraph-md text-text-sub-600'>
          Chaque délégué IA publie son mandat avant le scrutin. Après le vote, vérifiez qu’il l’a respecté
          avant de lui renouveler vos voix. Cette page relit elle-même ENS, Hedera et le Governor : aucun serveur à croire sur parole.
        </p>
      </header>

      <LiveBallot />

      <section className='flex flex-col gap-4'>
        <h2 className='text-label-lg text-text-strong-950'>Délégation</h2>
        <DelegationPicker delegates={delegates} current={delegates[0].address} />
      </section>
    </main>
  );
}
