'use client';

import * as React from 'react';
import * as Select from '@/components/ui/select';
import * as Button from '@/components/ui/button';
import * as Label from '@/components/ui/label';
import { RiLoader4Line } from '@remixicon/react';
import { BACKEND_URL, currentDelegate, delegateTo, HASHSCAN_TX } from '@/lib/backend';

export type DelegateOption = { key: string; address: string; name: string; minimumMonths: number };

type Sending = { status: 'idle' } | { status: 'sending' } | { status: 'done'; tx: string; name: string } | { status: 'refused'; message: string };

// Étape 6 de docs/demo-flow.md : la détentrice de démo déplace ses voix. La transaction est signée par le back
// Railway (le navigateur n'a aucune clé) ; le délégué actuel est relu sur la chaîne (token.delegates).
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
      setSending({ status: 'refused', message: `Une autre transaction est en cours : réessayez dans ${reply.retryAfterSeconds} s.` });
    } else {
      setSending({ status: 'refused', message: `Délégation impossible : ${reply.error}.` });
    }
  }

  return (
    <div className='flex flex-col gap-3'>
      <Label.Root htmlFor='delegate'>Délégué qui porte les voix de la détentrice de démo</Label.Root>
      <div className='flex flex-wrap items-center gap-3'>
        <div className='w-80'>
          <Select.Root value={selected} onValueChange={setChoice}>
            <Select.Trigger id='delegate'>
              <Select.Value placeholder={current === null ? 'Lecture sur la chaîne…' : 'Choisir un délégué'} />
            </Select.Trigger>
            <Select.Content>
              {delegates.map((d) => (
                <Select.Item key={d.key} value={d.key}>
                  {d.name} : réserve minimale {d.minimumMonths} mois
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        </div>
        {BACKEND_URL && (
          <Button.Root variant='primary' mode='filled' size='small' disabled={!changed || sending.status === 'sending'} onClick={submit}>
            {sending.status === 'sending' && <Button.Icon as={RiLoader4Line} className='animate-spin' />}
            {sending.status === 'sending' ? 'Transaction en cours…' : 'Changer de délégué'}
          </Button.Root>
        )}
      </div>
      <p className='text-paragraph-sm text-text-sub-600' role='status'>
        {sending.status === 'done' ? (
          <>
            Voix déléguées à {sending.name} (
            <a className='underline underline-offset-2' href={HASHSCAN_TX(sending.tx)} target='_blank' rel='noreferrer'>
              transaction confirmée
            </a>
            ). Effet au prochain snapshot : le scrutin en cours garde ses poids, le prochain suivra ce choix.
          </>
        ) : sending.status === 'refused' ? (
          sending.message
        ) : currentOption ? (
          `Actuellement : ${currentOption.name}. Un changement prend effet au prochain scrutin ; le scrutin en cours conserve les poids du snapshot.`
        ) : (
          'Le scrutin en cours conserve les poids du snapshot. Un changement prend effet au prochain scrutin.'
        )}
      </p>
    </div>
  );
}
