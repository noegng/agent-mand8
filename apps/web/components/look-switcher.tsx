'use client';

// Temporary review tool: switches between the five colour looks defined in globals.css (html[data-look]).
// Remove it, and the losing looks, once one is chosen.
import * as React from 'react';
import { cn } from '@/utils/cn';

const LOOKS = [
  { id: '1', name: 'Steel, blue-shifted' },
  { id: '2', name: 'Blue hour' },
  { id: '3', name: 'Ink and signal' },
  { id: '4', name: 'Deep ocean' },
  { id: '5', name: 'Neon edge' },
];

export function LookSwitcher() {
  const [look, setLook] = React.useState('1');

  React.useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('look');
    const initial = LOOKS.some((l) => l.id === fromUrl) ? fromUrl! : (localStorage.getItem('look') ?? '1');
    setLook(initial);
  }, []);

  React.useEffect(() => {
    document.documentElement.dataset.look = look;
    localStorage.setItem('look', look);
  }, [look]);

  return (
    <div className='fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-panel/90 p-1 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur'>
      <span className='px-3 text-[12px] font-medium text-steel'>Look</span>
      {LOOKS.map((l) => (
        <button
          key={l.id}
          type='button'
          title={l.name}
          aria-pressed={look === l.id}
          onClick={() => setLook(l.id)}
          className={cn(
            'h-8 rounded-full px-3 text-[13px] font-medium whitespace-nowrap transition-colors',
            look === l.id ? 'bg-accent text-ground' : 'text-steel hover:text-ink',
          )}
        >
          {l.id}
          <span className='hidden md:inline'> · {l.name}</span>
        </button>
      ))}
    </div>
  );
}
