'use client';
// Content below the fold rises into place once, as it first enters the view: 16px and a fade, expo-out.
// Anything already on screen at load is never hidden (no flash, nothing waits on JavaScript to be readable), and
// "reduce motion" shows everything as is (see globals.css).
import * as React from 'react';
import { cn } from '@/utils/cn';

export function Reveal({ children, className, delay = 0, as: Tag = 'div' }: { children: React.ReactNode; className?: string; delay?: number; as?: 'div' | 'li' }) {
  const ref = React.useRef<HTMLElement>(null);
  const [state, setState] = React.useState<'idle' | 'armed' | 'shown'>('idle');

  React.useEffect(() => {
    const el = ref.current;
    if (!el || el.getBoundingClientRect().top < window.innerHeight) return;
    setState('armed');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setState('shown');
        observer.disconnect();
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as React.Ref<never>}
      data-reveal={state}
      className={cn(className)}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
