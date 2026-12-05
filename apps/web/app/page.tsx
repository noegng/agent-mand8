import { DelegationPicker } from '@/components/delegation-picker';
import { LiveBallot } from '@/components/live-ballot';
import { Mark, REPO_URL } from '@/components/site-nav';
import deployment from '../../../deployments/testnet.json';

const names: Record<string, string> = { reserve: 'Reserve', growth: 'Growth' };
const delegates = deployment.delegates.map((d) => ({ key: d.name, address: d.address, name: names[d.name] ?? d.name, minimumMonths: d.minimumMonths }));
const HASHSCAN = 'https://hashscan.io/testnet';

// The three steps of the mechanism; the order is the point (mandate before snapshot, verdict after the vote).
const steps = [
  {
    title: 'Mandate before the snapshot',
    body: 'Each delegate publishes its mandate on Hedera, under its ENS name, before the snapshot. It cannot be rewritten after the fact.',
    proof: ['HCS topics', `${HASHSCAN}/topic/${deployment.delegates[0].topic}`],
  },
  {
    title: 'Vote with a rationale',
    body: 'The agents read the proposal and the treasury report, vote on the Governor and publish their rationale. No human in the loop.',
    proof: ['Governor contract', `${HASHSCAN}/contract/${deployment.governor}`],
  },
  {
    title: 'Verdict in your browser',
    body: 'This page reads the chain, recomputes the vote each mandate requires and compares it with the recorded vote.',
    proof: ['Source on GitHub', REPO_URL],
  },
] as const;

function HowItWorks() {
  return (
    <section id='how' className='scroll-mt-20 border-y border-line bg-panel/60'>
      <div className='mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-5 py-16 sm:px-8 lg:px-12'>
        <div className='flex max-w-3xl flex-col gap-3'>
          <h2 className='text-[32px] leading-tight font-semibold tracking-[-0.03em] text-ink sm:text-[40px]'>How verification works</h2>
          <p className='text-[17px] leading-relaxed text-steel'>
            The order matters: the mandate is public before the votes are counted.
          </p>
        </div>
        <ol className='grid border-t border-hair pt-0 md:grid-cols-3 md:pt-8'>
          {steps.map((step, i) => (
            <li key={step.title} className='flex flex-col gap-3 border-b border-line py-6 md:border-b-0 md:border-l md:px-8 md:py-2 md:first:border-l-0 md:first:pl-0'>
              <span className='font-mono text-[13px] text-accent' aria-hidden>
                0{i + 1}
              </span>
              <h3 className='text-[19px] font-semibold tracking-[-0.01em] text-ink'>{step.title}</h3>
              <p className='text-[15px] leading-relaxed text-steel'>{step.body}</p>
              <a href={step.proof[1]} target='_blank' rel='noreferrer' className='mt-auto pt-1 text-[14px] text-ink underline'>
                {step.proof[0]}
              </a>
            </li>
          ))}
        </ol>
        <div className='grid gap-6 border-t border-hair pt-8 md:grid-cols-2 md:gap-10'>
          <div className='flex flex-col gap-2'>
            <h3 className='text-[17px] font-semibold text-ink'>What the agent signs</h3>
            <p className='text-[15px] leading-relaxed text-steel'>
              Each delegate reads its mandate, the proposal and the treasury report. Claude Haiku proposes a vote and writes the rationale. Before
              signing, the delegate replays the mandate’s rule; it publishes the rationale on HCS, then signs the vote citing it. The receipt and
              the rationale open from each row’s calculation.
            </p>
          </div>
          <div className='flex flex-col gap-2'>
            <h3 className='text-[17px] font-semibold text-ink'>Abstaining is not blocking</h3>
            <p className='text-[15px] leading-relaxed text-steel'>
              An abstention is a signed vote: when the mandate requires it, as for a transfer to an address outside the published beneficiaries
              (see “Unknown beneficiary”), the agent signs Abstain and it is on chain. Blocking happens before signing: if the model proposes a
              vote the rule forbids, the model’s vote is never signed; the rule’s vote is, and the rationale says the model was overruled.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Delegation() {
  return (
    <section id='delegation' className='scroll-mt-20 border-t border-line'>
      <div className='mx-auto grid w-full max-w-[1440px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)] lg:gap-12 lg:px-12'>
        <div className='flex flex-col gap-3'>
          <h2 className='text-[32px] leading-tight font-semibold tracking-[-0.03em] text-ink sm:text-[40px]'>Choose who carries the votes</h2>
          <p className='max-w-[46ch] text-[17px] leading-relaxed text-steel'>
            The demo holder’s votes follow one delegate. Move them to the other; the change applies from the next ballot.
          </p>
          <p className='max-w-[46ch] text-[14px] leading-relaxed text-steel'>
            This is a shared testnet demo: every visitor moves the same demo holder, and the button sends a real testnet transaction. The move
            shown with the incident (Reserve 60 → 0, Growth 40 → 100) is a recorded historical action, not this button.
          </p>
        </div>
        <DelegationPicker delegates={delegates} />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className='border-t border-line'>
      <div className='mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-5 py-10 text-[14px] text-steel sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12'>
        <span className='flex items-center gap-2.5'>
          <Mark className='size-5' />
          Hedera testnet and Sepolia ENS only: test funds, no real value
        </span>
        <span className='flex flex-wrap gap-x-6 gap-y-2'>
          <a href={`${HASHSCAN}/contract/${deployment.governor}`} target='_blank' rel='noreferrer' className='underline hover:text-ink'>
            Governor on HashScan
          </a>
          <a href={REPO_URL} target='_blank' rel='noreferrer' className='underline hover:text-ink'>
            GitHub
          </a>
          <span>Built for ETHGlobal Agentic Markets</span>
        </span>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <main className='flex min-h-screen flex-col'>
      <LiveBallot delegates={delegates} how={<HowItWorks />} delegation={<Delegation />} />
      <Footer />
    </main>
  );
}
