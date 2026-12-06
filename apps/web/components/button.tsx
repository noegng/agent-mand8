'use client';
import * as React from 'react';
import { RiArrowRightUpLine, RiLoader4Line } from '@remixicon/react';
import { cn } from '@/utils/cn';

const variants = {
  primary: 'bg-ink text-ground hover:bg-white',
  secondary: 'border border-hair text-ink hover:border-ink',
  paper: 'bg-paper-ink text-paper hover:bg-black',
};
const sizes = {
  sm: 'h-9 gap-2 pl-4 pr-1.5 text-meta before:absolute before:-inset-y-1 before:inset-x-0',
  md: 'h-12 gap-3 pl-5 pr-1.5 text-ui',
  lg: 'h-14 gap-4 pl-7 pr-2 text-lead',
};
const dots = { sm: 'size-6', md: 'size-9', lg: 'size-10' };

type Look = { variant?: keyof typeof variants; size?: keyof typeof sizes };

/**
 * A pill with its arrow in a disc. On hover the arrow leaves through the top right and a copy comes in from the bottom
 * left; on press the whole button gives a little. On a fine pointer the primary pill also leans toward the cursor.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  busy = false,
  magnetic = false,
  disabled,
  className,
  children,
  ...props
}: React.ComponentProps<'button'> & Look & { busy?: boolean; magnetic?: boolean }) {
  const ref = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || !magnetic) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const move = (e: PointerEvent) => {
      if (!fine.matches || reduce.matches) return;
      const r = el.getBoundingClientRect();
      el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.3}px`;
    };
    const leave = () => (el.style.translate = '');
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [magnetic]);

  return (
    <button
      ref={ref}
      type='button'
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cn(
        'group/btn relative inline-flex shrink-0 items-center rounded-full font-medium tracking-[-0.01em] whitespace-nowrap',
        'transition-[background-color,border-color,scale,translate] duration-300 ease-expo active:scale-[0.97]',
        variants[variant],
        sizes[size],
        busy ? 'cursor-progress' : 'disabled:cursor-not-allowed disabled:border-line disabled:bg-transparent disabled:text-steel',
        className,
      )}
      {...props}
    >
      <span className='inline-flex items-center'>{children}</span>
      <span
        aria-hidden
        className={cn(
          'relative grid shrink-0 place-items-center overflow-hidden rounded-full',
          dots[size],
          variant === 'primary' ? 'bg-ground text-ink' : variant === 'paper' ? 'bg-paper text-paper-ink' : 'bg-ink text-ground',
          'group-disabled/btn:bg-line group-disabled/btn:text-steel',
        )}
      >
        {busy ? (
          <RiLoader4Line className='size-4 animate-spin' />
        ) : (
          <>
            <RiArrowRightUpLine className='size-4 transition-[translate] duration-500 ease-expo group-hover/btn:translate-x-[150%] group-hover/btn:-translate-y-[150%]' />
            <RiArrowRightUpLine className='absolute size-4 -translate-x-[150%] translate-y-[150%] transition-[translate] duration-500 ease-expo group-hover/btn:translate-0' />
          </>
        )}
      </span>
    </button>
  );
}
