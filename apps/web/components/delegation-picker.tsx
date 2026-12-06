'use client';

import * as React from 'react';
import { cn } from '@/utils/cn';
import { Button } from '@/components/button';
import { BACKEND_URL, currentDelegate, delegateTo, HASHSCAN_TX } from '@/lib/backend';

export type DelegateOption = { key: string; address: string; name: string; minimumMonths: number };

type Sending = { status: 'idle' } | { status: 'sending' } | { status: 'done'; tx: string; name: string } | { status: 'refused'; message: string };

// Step 6 of docs/demo-flow.md: the demo holder moves her votes. The transaction is signed by the Railway
// backend (the browser holds no key); the current delegate is read back on chain (token.delegates).
export function DelegationPicker({ delegates }: { delegates: DelegateOption[] }) {
  // undefined: still reading the chain; null: the read failed.
  const [current, setCurrent] = React.useState<string | null | undefined>(undefined);
  const [reads, setReads] = React.useState(0);
  const [choice, setChoice] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState<Sending>({ status: 'idle' });

  React.useEffect(() => {
    currentDelegate().then(setCurrent);
  }, [reads]);
  const reread = () => {
    setCurrent(undefined);
    setReads((n) => n + 1);
  };

  const currentOption = delegates.find((d) => d.address.toLowerCase() === current);
  const selected = choice ?? currentOption?.key ?? '';
  const changed = selected !== '' && selected !== currentOption?.key;

  async function submit() {
    const target = delegates.find((d) => d.key === selected);
    if (!target) return;
    setSending({ status: 'sending' });
    const reply = await delegateTo(target.key);
    if (reply.ok) {
      setCurrent(target.address.toLowerCase());
      setChoice(null);
      setSending({ status: 'done', tx: reply.data.tx, name: target.name });
    } else if (reply.retryAfterSeconds !== undefined) {
      setSending({ status: 'refused', message: `Another transaction is in progress: retry in ${reply.retryAfterSeconds} s.` });
    } else {
      setSending({ status: 'refused', message: `Delegation failed: ${reply.error}.` });
    }
  }

  return (
    <div className='flex flex-col gap-5'>
      <fieldset className='grid gap-4 sm:grid-cols-2' disabled={!BACKEND_URL || sending.status === 'sending'}>
        <legend className='sr-only'>Delegate carrying the demo holder’s votes</legend>
        {delegates.map((d) => {
          const isCurrent = d.key === currentOption?.key;
          const isSelected = d.key === selected;
          return (
            <label
              key={d.key}
              className={cn(
                'group/card flex min-h-[22rem] flex-col justify-between gap-8 rounded-[28px] p-7 transition-[background-color,color,scale] duration-500 ease-expo has-[:enabled]:cursor-pointer has-[:enabled]:active:scale-[0.98] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink',
                isSelected ? 'bg-ink text-ground' : 'border border-line text-ink hover:bg-panel',
              )}
            >
              <input type='radio' name='delegate' value={d.key} checked={isSelected} onChange={() => setChoice(d.key)} className='sr-only' />
              <span className='flex items-center justify-between gap-3'>
                <span className='flex items-center gap-3'>
                  <span aria-hidden className={cn('grid size-5 place-items-center rounded-full border', isSelected ? 'border-ground' : 'border-hair')}>
                    <span className={cn('size-2.5 rounded-full bg-ground transition-[scale] duration-300 ease-expo', isSelected ? 'scale-100' : 'scale-0')} />
                  </span>
                  <span className='display text-title'>{d.name}</span>
                </span>
                {isCurrent && <span className={cn('rounded-full border px-2.5 py-1 label', isSelected ? 'border-ground/30' : 'border-line text-steel')}>Current</span>}
              </span>
              <span className='flex flex-col gap-1'>
                <span className='flex items-baseline gap-3'>
                  <span className='figure text-[clamp(7rem,12vw,11rem)] leading-[0.8] transition-[translate] duration-700 ease-expo group-hover/card:-translate-y-1'>{d.minimumMonths}</span>
                  <span className='serif text-[2rem]'>months</span>
                </span>
                <span className={cn('max-w-[30ch] text-meta', isSelected ? 'text-ground/70' : 'text-steel')}>of reserve kept after any commitment, or it votes Against</span>
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className='flex flex-wrap items-center gap-4'>
        {BACKEND_URL && (
          <Button disabled={!changed} busy={sending.status === 'sending'} onClick={submit} size='lg'>
            {changed ? `Delegate to ${delegates.find((d) => d.key === selected)?.name}` : 'Change delegate'}
          </Button>
        )}
        <p className='max-w-xl text-ui text-steel' role='status'>
          {sending.status === 'done' ? (
            <>
              Votes delegated to {sending.name} (
              <a className='underline' href={HASHSCAN_TX(sending.tx)} target='_blank' rel='noreferrer'>
                confirmed transaction
              </a>
              ), applies from the next ballot
            </>
          ) : sending.status === 'refused' ? (
            sending.message
          ) : sending.status === 'sending' ? (
            'Sending the delegation on Hedera testnet…'
          ) : current === undefined ? (
            'Reading the current delegate on chain…'
          ) : current === null ? (
            <>
              The current delegate could not be read from Hedera.{' '}
              <button type='button' onClick={reread} className='relative font-medium text-ink underline decoration-hair before:absolute before:-inset-3 hover:decoration-steel'>
                Retry
              </button>
            </>
          ) : !changed && currentOption ? (
            `${currentOption.name} carries the votes now`
          ) : (
            'Applies from the next ballot'
          )}
        </p>
      </div>
    </div>
  );
}
