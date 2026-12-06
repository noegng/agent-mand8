// The Agent Mand8 mark: a Lissajous figure. In XY mode, two sines at a 1:2 ratio draw a figure eight, the 8 of Mand8,
// so the mark is literally what an oscilloscope draws. Generated, not hand-drawn: x = sin(2t), y = sin(t).
export const LISSAJOUS_D = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= 160; i++) {
    const t = (i / 160) * Math.PI * 2;
    pts.push(`${i ? 'L' : 'M'}${(32 + 18 * Math.sin(2 * t)).toFixed(2)} ${(32 - 22 * Math.sin(t)).toFixed(2)}`);
  }
  return `${pts.join(' ')}Z`;
})();

/** The mark at UI sizes: one heavy stroke, no glow or head (they turn to noise below 32 px). */
export function Mark({ size = 16, color = '#f5d90a', className }: { size?: number; color?: string; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox='0 0 64 64' className={className} style={{ flex: 'none', overflow: 'visible' }}>
      <path d={LISSAJOUS_D} fill='none' stroke={color} strokeWidth={6} strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  );
}
