import type { AgentsState } from '@/components/live-ballot';
import { Button } from '@/components/button';
import { cn } from '@/utils/cn';
import { BACKEND_URL } from '@/lib/backend';

export const REPO_URL = 'https://github.com/noegng/agentic-markets';

const links = [
  ['Instrument', '#ballot'],
  ['Evidence', '#verify'],
  ['How it works', '#how'],
  ['Delegates', '#delegation'],
] as const;

/** The mark: a ring split into its two delegates' colours, the page's instrument in miniature. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 24 24' className={cn('size-6', className)} aria-hidden>
      <path d='M12 2.5a9.5 9.5 0 0 1 5.6 17.2' fill='none' stroke='var(--color-against)' strokeWidth='4' />
      <path d='M15.2 20.9A9.5 9.5 0 0 1 10.4 2.6' fill='none' stroke='var(--color-for)' strokeWidth='4' />
      <line x1='12' y1='6' x2='12' y2='0.5' stroke='var(--color-ink)' strokeWidth='1.5' />
    </svg>
  );
}

function AgentsChip({ agents, onRetry }: { agents: AgentsState; onRetry: () => void }) {
  const status = agents.state === 'ok' ? agents.status : null;
  const running = status?.agents === 'running' && !status.paused;
  return (
    <span className='hidden items-center gap-2 label text-steel xl:inline-flex' role='status'>
      <span aria-hidden className={cn('relative size-1.5 rounded-full', running ? 'bg-live' : 'bg-hair')}>
        {running && <span className='absolute inset-0 animate-ping rounded-full bg-live opacity-60 motion-reduce:hidden' />}
      </span>
      {agents.state === 'failed' ? (
        <>
          Agents unreachable
          <button type='button' onClick={onRetry} className='relative text-ink underline decoration-hair before:absolute before:-inset-3'>
            Retry
          </button>
        </>
      ) : status ? (
        `Agents ${status.paused ? 'paused' : running ? 'running' : 'stopped'}${status.hbar !== null ? ` · ${status.hbar.toFixed(1)} HBAR` : ''}`
      ) : (
        'Connecting…'
      )}
    </span>
  );
}

type Props = { agents: AgentsState; onRetry: () => void; onOpen?: () => void; sending: boolean; ctaShown: boolean };

export function SiteNav({ agents, onRetry, onOpen, sending, ctaShown }: Props) {
  return (
    <header className='fixed inset-x-0 top-0 z-40'>
      <nav className='mx-auto flex h-18 w-full items-center gap-3 px-5 sm:px-8 lg:px-10' aria-label='Main'>
        <a href='#top' className='flex h-10 items-center gap-2.5 rounded-full border border-line bg-ground/70 pr-4 pl-2.5 text-ink no-underline backdrop-blur-md'>
          <Mark />
          <span className='display text-[1.0625rem] tracking-[-0.04em]'>Agent Mand8</span>
        </a>
        <ul className='hidden h-10 items-center gap-1 rounded-full border border-line bg-ground/70 p-1 backdrop-blur-md lg:flex'>
          {links.map(([label, href]) => (
            <li key={href}>
              <a href={href} className='inline-flex h-8 items-center rounded-full px-3.5 text-meta text-steel no-underline transition-[color,background-color] duration-200 hover:bg-panel hover:text-ink'>
                {label}
              </a>
            </li>
          ))}
          <li>
            <a href={REPO_URL} target='_blank' rel='noreferrer' className='inline-flex h-8 items-center rounded-full px-3.5 text-meta text-steel no-underline transition-[color,background-color] duration-200 hover:bg-panel hover:text-ink'>
              GitHub ↗
            </a>
          </li>
        </ul>
        <div className='ml-auto flex items-center gap-3'>
          {BACKEND_URL && (
            <span className='hidden h-10 items-center rounded-full border border-line bg-ground/70 px-4 backdrop-blur-md xl:inline-flex'>
              <AgentsChip agents={agents} onRetry={onRetry} />
            </span>
          )}
          {/* Shown once the hero's button has scrolled away: one primary action in view, never none. */}
          {onOpen && (
            <Button
              size='sm'
              onClick={onOpen}
              busy={sending}
              className={cn('transition-[opacity,translate,background-color,scale] duration-500', !ctaShown && 'invisible -translate-y-3 opacity-0')}
            >
              Open a ballot
            </Button>
          )}
        </div>
      </nav>
    </header>
  );
}
