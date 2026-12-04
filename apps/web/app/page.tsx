import * as Badge from '@/components/ui/badge';
import { DelegationPicker } from '@/components/delegation-picker';
import { LiveBallot } from '@/components/live-ballot';
import deployment from '../../../deployments/testnet.json';

const names: Record<string, string> = { reserve: 'Reserve', growth: 'Growth' };
const delegates = deployment.delegates.map((d) => ({ key: d.name, address: d.address, name: names[d.name] ?? d.name, minimumMonths: d.minimumMonths }));

export default function Home() {
  return (
    <main className='mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-12'>
      <header className='flex flex-col gap-3'>
        <div className='flex items-center gap-2'>
          <Badge.Root variant='lighter' color='blue' size='medium'>Hedera testnet</Badge.Root>
          <Badge.Root variant='stroke' color='gray' size='medium'>Verified in your browser</Badge.Root>
        </div>
        <h1 className='text-title-h4 text-text-strong-950'>Mandated voting delegates</h1>
        <p className='max-w-2xl text-paragraph-md text-text-sub-600'>
          Each AI delegate publishes its mandate before the ballot. After the vote, check that it kept its word
          before you give it your votes again. This page reads ENS, Hedera and the Governor itself: no server to take at its word.
        </p>
      </header>

      <LiveBallot />

      <section className='flex flex-col gap-4'>
        <h2 className='text-label-lg text-text-strong-950'>Delegation</h2>
        <DelegationPicker delegates={delegates} />
      </section>
    </main>
  );
}
