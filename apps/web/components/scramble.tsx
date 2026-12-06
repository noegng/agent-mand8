'use client';
// A label that scrambles and resolves when its control is hovered or focused: a quick flicker of block glyphs,
// resolving left to right in about a quarter of a second. Only on real hover devices; never under "reduce motion".
import * as React from 'react';

const GLYPHS = '░▒▓█<>/\\=+#_01';
const SCRAMBLE_MS = 320;

export function Scramble({ text }: { text: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    const host = el?.closest('button, a');
    if (!el || !host) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    let frame = 0;
    const play = (e: Event) => {
      if (reduce.matches || (e.type === 'pointerenter' && !fine.matches)) return;
      cancelAnimationFrame(frame);
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / SCRAMBLE_MS);
        const done = Math.floor(p * text.length);
        el.textContent =
          text.slice(0, done) + Array.from(text.slice(done), (c) => (c === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join('');
        if (p < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    host.addEventListener('pointerenter', play);
    host.addEventListener('focus', play);
    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener('pointerenter', play);
      host.removeEventListener('focus', play);
      el.textContent = text;
    };
  }, [text]);

  return (
    <span className='relative inline-grid'>
      {/* The real label holds the width; the scrambled copy sits on top of it, so the button never resizes. */}
      <span className='invisible col-start-1 row-start-1'>{text}</span>
      <span ref={ref} aria-hidden className='col-start-1 row-start-1'>
        {text}
      </span>
      <span className='sr-only'>{text}</span>
    </span>
  );
}
