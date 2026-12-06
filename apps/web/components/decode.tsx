'use client';
// A status that decodes into place: block glyphs resolve left to right into the text, in about half a second.
// It plays when the text changes (a verification lands, a ballot switches state), so the motion answers an event.
// Screen readers get the plain text; reduced motion shows it at once.
import * as React from 'react';

const GLYPHS = '░▒▓█<>/\\=+#_';
const DECODE_MS = 480;

export function Decode({ text, className }: { text: string; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / DECODE_MS);
      const done = Math.floor(p * text.length);
      el.textContent =
        text.slice(0, done) +
        Array.from(text.slice(done), (c) => (c === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join('');
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = text;
    };
  }, [text]);

  return (
    <span className={className}>
      {/* Keyed by the text: each new status gets a fresh node, so React never writes into the one being animated. */}
      <span key={text} ref={ref} aria-hidden>
        {text}
      </span>
      <span className='sr-only'>{text}</span>
    </span>
  );
}
