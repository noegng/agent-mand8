'use client';

import * as React from 'react';
import { cn } from '@/utils/cn';
import { RiLoader4Line } from '@remixicon/react';
import { BACKEND_URL, currentDelegate, delegateTo, HASHSCAN_TX } from '@/lib/backend';

export type DelegateOption = { key: string; address: string; name: string; minimumMonths: number };

type Sending = { status: 'idle' } | { status: 'sending' } | { status: 'done'; tx: string; name: string } | { status: 'refused'; message: string };

// Step 6 of docs/demo-flow.md: the demo holder moves her votes. The transaction is signed by the Railway
// backend (the browser holds no key); the current delegate is read back on chain (token.delegates).
export function DelegationPicker({ delegates }: { delegates: DelegateOption[] }) {
  const [current, setCurrent] = React.useState<string | null>(null);
  const [choice, setChoice] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState<Sending>({ status: 'idle' });

  React.useEffect(() => {
    currentDelegate().then(setCurrent);
  }, []);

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
      <fieldset className='grid gap-3 sm:grid-cols-2' disabled={sending.status === 'sending'}>
        <legend className='sr-only'>Delegate carrying the demo holder’s votes</legend>
        {delegates.map((d) => {
          const isCurrent = d.key === currentOption?.key;
          const isSelected = d.key === selected;
          return (
            <label
              key={d.key}
              className={cn(
                'flex cursor-pointer flex-col gap-3 rounded-xl border bg-panel p-5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ink',
                isSelected ? 'border-ink' : 'border-line hover:border-hair',
              )}
            >
              <input type='radio' name='delegate' value={d.key} checked={isSelected} onChange={() => setChoice(d.key)} className='sr-only' />
              <span className='flex items-center justify-between gap-3'>
                <span className='flex items-center gap-3'>
                  <span aria-hidden className={cn('grid size-5 place-items-center rounded-full border', isSelected ? 'border-ink' : 'border-hair')}>
                    {isSelected && <span className='size-2.5 rounded-full bg-accent' />}
                  </span>
                  <span className='font-semibold text-ink'>{d.name}</span>
                </span>
                {isCurrent && <span className='rounded-full border border-steel/50 px-2.5 py-0.5 text-[12px] text-steel'>Current delegate</span>}
              </span>
              <span className='text-[14px] text-steel'>
                Keeps at least <b className='font-mono font-medium text-ink'>{d.minimumMonths}</b> months of reserve after any commitment
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className='flex flex-wrap items-center gap-4'>
        {BACKEND_URL && (
          <button
            type='button'
            disabled={!changed || sending.status === 'sending'}
            onClick={submit}
            className='inline-flex h-11 items-center gap-2 rounded-md border border-cta bg-cta px-5 font-semibold text-cta-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:border-hair disabled:bg-transparent disabled:text-steel disabled:hover:opacity-100'
          >
            {sending.status === 'sending' && <RiLoader4Line className='size-4 animate-spin' aria-hidden />}
            {sending.status === 'sending' ? 'Transaction in progress…' : changed ? `Delegate to ${delegates.find((d) => d.key === selected)?.name}` : 'Change delegate'}
          </button>
        )}
        <p className='max-w-xl text-[14px] text-steel' role='status'>
          {sending.status === 'done' ? (
            <>
              Votes delegated to {sending.name} (
              <a className='underline' href={HASHSCAN_TX(sending.tx)} target='_blank' rel='noreferrer'>
                confirmed transaction
              </a>
              ). Takes effect at the next snapshot: the current ballot keeps its weights, the next one follows this choice.
            </>
          ) : sending.status === 'refused' ? (
            sending.message
          ) : current === null ? (
            'Reading the current delegate on chain…'
          ) : !changed && currentOption ? (
            `${currentOption.name} already carries the votes: pick the other delegate to move them. A change takes effect at the next snapshot.`
          ) : (
            'A change takes effect at the next snapshot; the current ballot keeps its weights.'
          )}
        </p>
      </div>
    </div>
  );
}
