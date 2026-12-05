// Product navigation: wordmark, section links, live agents status, and the primary action.
import type { AgentsState } from '@/components/live-ballot';
import { RiGithubLine, RiLoader4Line } from '@remixicon/react';
import { cn } from '@/utils/cn';

export const REPO_URL = 'https://github.com/noegng/agentic-markets';

const links = [
  ['How it works', '#how'],
  ['Verify', '#verify'],
  ['Delegates', '#delegation'],
] as const;

/** The mark: a ring split into a solid and a hatched arc, the page's instrument in miniature. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 24 24' className={cn('size-6', className)} aria-hidden>
      <path d='M12 2.5a9.5 9.5 0 0 1 5.6 17.2' fill='none' stroke='var(--color-against)' strokeWidth='4' />
      <path d='M15.2 20.9A9.5 9.5 0 0 1 10.4 2.6' fill='none' stroke='var(--color-for)' strokeWidth='4' />
      <line x1='12' y1='6' x2='12' y2='0.5' stroke='var(--color-ink)' strokeWidth='1.5' />
    </svg>
  );
}

export function SiteNav({ agents, onRetry, onOpen, sending }: { agents: AgentsState; onRetry: () => void; onOpen?: () => void; sending: boolean }) {
  const status = agents.state === 'ok' ? agents.status : null;
  const running = status?.agents === 'running' && !status.paused;
  return (
    <header className='sticky top-0 z-20 border-b border-line bg-ground/85 backdrop-blur-md'>
      <nav className='mx-auto flex h-16 w-full max-w-[1440px] items-center gap-6 px-5 sm:px-8 lg:px-12' aria-label='Main'>
        <a href='#ballot' className='flex items-center gap-2.5 font-semibold text-ink no-underline'>
          <Mark />
          <span className='text-[16px] tracking-[-0.01em]'>Agent Mand8</span>
        </a>
        <ul className='hidden items-center gap-7 text-[14px] text-steel lg:flex'>
          {links.map(([label, href]) => (
            <li key={href}>
              <a href={href} className='no-underline transition-colors hover:text-ink'>
                {label}
              </a>
            </li>
          ))}
          <li>
            <a href={REPO_URL} target='_blank' rel='noreferrer' className='inline-flex items-center gap-1.5 no-underline transition-colors hover:text-ink'>
              <RiGithubLine className='size-4' aria-hidden />
              GitHub
            </a>
          </li>
        </ul>
        <div className='ml-auto flex items-center gap-4'>
          <span className='hidden h-8 items-center gap-2 rounded-full border border-line px-3 text-[13px] text-steel md:inline-flex' role='status' title={status?.paused ?? undefined}>
            <span aria-hidden className={cn('size-2 rounded-full', running ? 'bg-live' : status ? 'bg-hair' : 'bg-line')} />
            {agents.state === 'failed' ? (
              <>
                Agents unreachable
                <button type='button' onClick={onRetry} className='font-medium text-ink underline'>
                  Retry
                </button>
              </>
            ) : status ? (
              `Agents ${status.paused ? 'paused' : running ? 'running' : 'stopped'}${status.hbar !== null ? ` · ${status.hbar.toFixed(1)} testnet HBAR` : ''}`
            ) : (
              'Connecting to the agents…'
            )}
          </span>
          {onOpen && (
            <button
              type='button'
              onClick={onOpen}
              disabled={sending}
              className='inline-flex h-10 items-center gap-2 rounded-md bg-cta px-4 text-[14px] font-semibold text-cta-ink transition-opacity hover:opacity-90 disabled:cursor-progress disabled:opacity-70'
            >
              {sending && <RiLoader4Line className='size-4 animate-spin' aria-hidden />}
              Open a ballot
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
