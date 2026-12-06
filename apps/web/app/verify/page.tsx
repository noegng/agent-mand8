import { DelegationPicker } from '@/components/delegation-picker';
import { LiveBallot } from '@/components/live-ballot';
import { Mark, REPO_URL } from '@/components/site-nav';
import { Reveal } from '@/components/reveal';
import { SectionHead } from '@/components/section-head';
import { short } from '@/components/ballot-sections';
import { RiArrowRightUpLine } from '@remixicon/react';
import deployment from '../../../../deployments/testnet.json';

const names: Record<string, string> = { reserve: 'Reserve', growth: 'Growth' };
const delegates = deployment.delegates.map((d) => ({ key: d.name, address: d.address, name: names[d.name] ?? d.name, minimumMonths: d.minimumMonths }));
const HASHSCAN = 'https://hashscan.io/testnet';

// The three steps of the mechanism, on one time axis: the order is the point (mandate before the snapshot, verdict
// after the vote), so the snapshot is drawn as a mark between the first two.
const steps = [
  {
    when: 'Before the snapshot',
    title: 'The mandate is published',
    body: 'Each delegate publishes its mandate on Hedera, under its ENS name. Once the snapshot is taken it can no longer change what the vote is judged against.',
    proof: ['Mandate topics on HashScan', `${HASHSCAN}/topic/${deployment.delegates[0].topic}`],
  },
  {
    when: 'During the vote',
    title: 'The agent votes with a rationale',
    body: 'Each agent reads the proposal and the treasury report, publishes its rationale on HCS, then signs a vote on the Governor that cites it. No human in the loop.',
    proof: ['Governor contract', `${HASHSCAN}/contract/${deployment.governor}`],
  },
  {
    when: 'After the vote',
    title: 'Your browser gives the verdict',
    body: 'This page reads the chain, recomputes the vote each mandate requires and compares it with the vote recorded. The code is public.',
    proof: ['Verifier source on GitHub', REPO_URL],
  },
] as const;

/**
 * How it works, on paper: the one light surface of the page, because it is the record. On wide screens the section is
 * pinned and the three steps run sideways as the reader scrolls down (globals.css, .h-scroll); elsewhere they stack.
 */
function HowItWorks() {
  return (
    <section id='how' className='on-paper h-scroll relative bg-paper text-paper-ink'>
      <div className='h-pin'>
        <div className='mx-auto w-full max-w-[1600px] px-5 pt-24 sm:px-8 lg:px-10 lg:pt-20'>
          <SectionHead
            tone='paper'
            index='04'
            label='How it works'
            title='The *order* is the proof.'
            lead='A mandate published after the votes would prove nothing. Here it is on chain before the snapshot, and the verdict is computed after the vote, from public records only.'
          />
        </div>
        <div className='mt-14 lg:mt-12'>
          <ol className='h-track flex flex-col gap-16 px-5 pb-24 sm:px-8 lg:gap-0 lg:px-10 lg:pb-0'>
            {steps.map((step, i) => (
              <li key={step.title} className='h-panel relative flex flex-col gap-6 border-t border-paper-ink pt-6 lg:pr-[6vw]'>
                {i === 1 && (
                  <span aria-hidden className='absolute -top-10 left-0 hidden h-[calc(100%+2.5rem)] border-l border-dashed border-diverge lg:block'>
                    <span className='absolute top-0 left-2 label whitespace-nowrap text-diverge'>snapshot</span>
                  </span>
                )}
                <span className='flex items-baseline justify-between gap-4 label text-paper-steel'>
                  <span>
                    <span className='text-paper-ink'>T+{i}</span> · {step.when}
                  </span>
                </span>
                <span aria-hidden className='serif text-[clamp(6rem,10vw,10rem)] leading-[0.8] text-paper-ink'>
                  0{i + 1}
                </span>
                <h3 className='display max-w-[16ch] text-[clamp(2rem,3.2vw,3.25rem)] leading-[0.98] text-paper-ink'>{step.title}</h3>
                <p className='max-w-[46ch] text-lead text-paper-steel'>{step.body}</p>
                <a
                  href={step.proof[1]}
                  target='_blank'
                  rel='noreferrer'
                  className='group/p inline-flex min-h-11 w-fit items-center gap-1.5 text-ui font-medium text-paper-ink underline decoration-paper-line underline-offset-4 hover:decoration-paper-ink'
                >
                  {step.proof[0]}
                  <RiArrowRightUpLine className='size-4 transition-[translate] duration-300 ease-expo group-hover/p:translate-x-0.5 group-hover/p:-translate-y-0.5' aria-hidden />
                </a>
              </li>
            ))}
            <li className='h-panel flex flex-col justify-end gap-6 border-t border-paper-ink pt-6 pb-2'>
              <span className='label text-paper-steel'>Before signing</span>
              <p className='display max-w-[22ch] text-[clamp(1.75rem,2.6vw,2.75rem)] leading-[1.02] text-paper-ink'>
                Claude Haiku proposes the vote and writes the rationale. The delegate then replays the mandate’s rule <span className='serif'>itself</span>.
              </p>
              <p className='max-w-[52ch] text-ui text-paper-steel'>
                If the model proposes a vote the rule forbids, the rule’s vote is signed instead and the rationale says so. An abstention is a signed
                vote too: a transfer to an address outside the published beneficiaries gets Abstain on chain.
              </p>
            </li>
          </ol>
          <div aria-hidden className='mx-5 hidden h-px bg-paper-line sm:mx-8 lg:mx-10 lg:mt-14 lg:block'>
            <div className='h-bar h-px bg-paper-ink' />
          </div>
        </div>
      </div>
    </section>
  );
}

function Delegation() {
  return (
    <section id='delegation' className='mx-auto grid w-full max-w-[1600px] gap-16 px-5 py-28 sm:px-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:px-10 lg:py-40'>
      <div className='flex flex-col gap-8'>
        <SectionHead
          index='05'
          label='Delegates'
          title='Choose who *carries* the votes.'
          lead='The demo holder’s votes follow one delegate. Move them to the other; the change applies from the next snapshot.'
        />
        <p className='max-w-[52ch] text-meta text-steel'>
          This is a shared testnet demo: every visitor moves the same demo holder, and the button sends a real testnet transaction. The move
          shown with the incident (Reserve 60 → 0, Growth 40 → 100) is a recorded historical action, not this button.
        </p>
      </div>
      <Reveal delay={120}>
        <DelegationPicker delegates={delegates} />
      </Reveal>
    </section>
  );
}

const WORDMARK = 'Mand8';

/** The footer: what this machine is and where it runs, then its name, set as large as the page allows. */
function Footer() {
  const plate: [label: string, value: React.ReactNode][] = [
    ['Network', 'Hedera testnet · chain 296'],
    ['Names', 'ENS on Sepolia'],
    [
      'Governor',
      <a key='g' href={`${HASHSCAN}/contract/${deployment.governor}`} target='_blank' rel='noreferrer' className='underline decoration-hair underline-offset-4 hover:decoration-ink'>
        {short(deployment.governor)}
      </a>,
    ],
    ['Funds', 'Test only · no real value'],
    [
      'Source',
      <a key='s' href={REPO_URL} target='_blank' rel='noreferrer' className='underline decoration-hair underline-offset-4 hover:decoration-ink'>
        GitHub
      </a>,
    ],
  ];
  return (
    <footer className='overflow-clip border-t border-line'>
      <div className='mx-auto flex w-full max-w-[1600px] flex-col gap-16 px-5 pt-20 sm:px-8 lg:px-10'>
        <div className='flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between'>
          <p className='display max-w-[18ch] text-[clamp(2rem,3.4vw,3.25rem)] leading-[1] text-ink'>
            Built for ETHGlobal Agentic Markets, <span className='serif'>checkable</span> by anyone.
          </p>
          <dl className='grid grid-cols-2 gap-x-10 gap-y-6 sm:grid-cols-3 lg:grid-cols-5'>
            {plate.map(([label, value]) => (
              <div key={label} className='flex flex-col gap-2'>
                <dt className='label text-steel'>{label}</dt>
                <dd className='text-ui text-ink'>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className='flex items-center gap-4 label text-steel'>
          <Mark className='size-5' />
          <span className='text-ink'>Agent Mand8</span>
          <span aria-hidden className='h-px flex-1 bg-line' />
          <span>AM-8</span>
        </div>
      </div>
      {/* The name, each letter rising out of the bottom edge as the footer comes up (scroll-linked). */}
      <p aria-hidden className='letters display mt-8 flex justify-center pb-[2vw] text-[28vw] leading-[0.8] tracking-[-0.075em] text-ink select-none'>
        {WORDMARK.split('').map((c, i) => (
          <span key={i} className={c === '8' ? 'serif tracking-[-0.02em] text-accent' : undefined} style={{ '--i': i } as React.CSSProperties}>
            {c}
          </span>
        ))}
      </p>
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
