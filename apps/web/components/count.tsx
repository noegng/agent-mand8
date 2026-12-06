'use client';
// A figure that counts to its value: from zero the first time it comes into view, then from the old value to the new
// one whenever it changes (another ballot, a vote landing). Written straight into the DOM each frame, so counting
// never re-renders React. Screen readers and "reduce motion" get the final value at once.
import * as React from 'react';

const COUNT_MS = 1100;
const expoOut = (p: number) => (p === 1 ? 1 : 1 - Math.pow(2, -10 * p));
const fmt = new Intl.NumberFormat('en-US');

export function Count({ value, suffix = '', className }: { value: number; suffix?: string; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const shown = React.useRef<number | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const write = (n: number) => (el.textContent = `${fmt.format(Math.round(n))}${suffix}`);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shown.current = value;
      return void write(value);
    }
    let frame = 0;
    const run = () => {
      const from = shown.current ?? 0;
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / COUNT_MS);
        const n = from + (value - from) * expoOut(p);
        shown.current = n;
        write(n);
        if (p < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    if (shown.current !== null) {
      run();
      return () => cancelAnimationFrame(frame);
    }
    // First time: wait until it is on screen, so the count is seen.
    write(0);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      run();
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, suffix]);

  return (
    <span className={className}>
      <span ref={ref} aria-hidden>
        {fmt.format(value)}
        {suffix}
      </span>
      <span className='sr-only'>
        {fmt.format(value)}
        {suffix}
      </span>
    </span>
  );
}
