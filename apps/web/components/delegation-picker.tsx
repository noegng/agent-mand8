'use client';

import * as React from 'react';
import * as Select from '@/components/ui/select';
import * as Button from '@/components/ui/button';
import * as Label from '@/components/ui/label';

export type DelegateOption = { address: string; name: string; minimumMonths: number };

// Changement de délégation (étape 6 de docs/spec.md). En mode local, rien n'est signé :
// l'appel delegate() sur le token ERC20Votes sera branché quand le client Hedera sera prêt.
export function DelegationPicker({ delegates, current }: { delegates: DelegateOption[]; current: string }) {
  const [choice, setChoice] = React.useState(current);
  const [requested, setRequested] = React.useState<string | null>(null);
  const changed = choice !== current;

  return (
    <div className='flex flex-col gap-3'>
      <Label.Root htmlFor='delegate'>Délégué qui porte vos voix</Label.Root>
      <div className='flex flex-wrap items-center gap-3'>
        <div className='w-80'>
          <Select.Root value={choice} onValueChange={setChoice}>
            <Select.Trigger id='delegate'>
              <Select.Value placeholder='Choisir un délégué' />
            </Select.Trigger>
            <Select.Content>
              {delegates.map((d) => (
                <Select.Item key={d.address} value={d.address}>
                  {d.name} : réserve minimale {d.minimumMonths} mois
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        </div>
        <Button.Root variant='primary' mode='filled' size='small' disabled={!changed} onClick={() => setRequested(choice)}>
          Changer de délégué
        </Button.Root>
      </div>
      <p className='text-paragraph-sm text-text-sub-600'>
        {requested
          ? `Délégation vers ${delegates.find((d) => d.address === requested)?.name} préparée (mode local, non signée). Elle prend effet au prochain snapshot ; le scrutin en cours garde les poids actuels.`
          : 'Le scrutin en cours conserve les poids du snapshot. Un changement prend effet au prochain scrutin.'}
      </p>
    </div>
  );
}
