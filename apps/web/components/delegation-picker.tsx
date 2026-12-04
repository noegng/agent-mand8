'use client';

import * as React from 'react';
import * as Select from '@/components/ui/select';
import * as Button from '@/components/ui/button';
import * as Label from '@/components/ui/label';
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
    <div className='flex flex-col gap-3'>
      <Label.Root htmlFor='delegate'>Delegate carrying the demo holder’s votes</Label.Root>
      <div className='flex flex-wrap items-center gap-3'>
        <div className='w-80'>
          <Select.Root value={selected} onValueChange={setChoice}>
            <Select.Trigger id='delegate'>
              <Select.Value placeholder={current === null ? 'Reading the chain…' : 'Choose a delegate'} />
            </Select.Trigger>
            <Select.Content>
              {delegates.map((d) => (
                <Select.Item key={d.key} value={d.key}>
                  {d.name}: minimum reserve of {d.minimumMonths} months
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        </div>
        {BACKEND_URL && (
          <Button.Root variant='primary' mode='filled' size='small' disabled={!changed || sending.status === 'sending'} onClick={submit}>
            {sending.status === 'sending' && <Button.Icon as={RiLoader4Line} className='animate-spin' />}
            {sending.status === 'sending' ? 'Transaction in progress…' : 'Change delegate'}
          </Button.Root>
        )}
      </div>
      <p className='text-paragraph-sm text-text-sub-600' role='status'>
        {sending.status === 'done' ? (
          <>
            Votes delegated to {sending.name} (
            <a className='underline underline-offset-2' href={HASHSCAN_TX(sending.tx)} target='_blank' rel='noreferrer'>
              confirmed transaction
            </a>
            ). Takes effect at the next snapshot: the current ballot keeps its weights, the next one follows this choice.
          </>
        ) : sending.status === 'refused' ? (
          sending.message
        ) : currentOption ? (
          `Currently: ${currentOption.name}. A change takes effect at the next ballot; the current ballot keeps the snapshot weights.`
        ) : (
          'The current ballot keeps the snapshot weights. A change takes effect at the next ballot.'
        )}
      </p>
    </div>
  );
}
