'use client';

// The calorimeter ring drawn on a canvas: an orbiting dot field behind, the recorded split as a neon tube with light
// flowing inside it like a liquid, the split the mandates expected as a dashed inner ring, and an ink band wherever
// the two disagree. The ring stays anchored: Against starts at 12 o'clock and runs clockwise, the 50 % mark sits at 6.
// Ballot changes sweep every boundary to its new place; under "reduce motion" the ring is drawn once, still.
import * as React from 'react';

export type Fractions = { against: number; for: number; abstain: number }; // shares of a turn; all 0 when no vote

export const RING = { W: 760, H: 580, CX: 380, CY: 285, R: 212, RS: 30, GR: 168 } as const;
const { W, H, CX, CY, R, RS, GR } = RING;
const TAU = Math.PI * 2;
const GAP = 0.014 * TAU;
const SWEEP_MS = 900;
const ORDER = ['against', 'for', 'abstain'] as const;
type Side = (typeof ORDER)[number];
type RGB = [number, number, number];
type Palette = Record<Side | 'ink' | 'line', RGB> & { mono: string };
type Segment = { side: Side; start: number; end: number };

const ang = (th: number) => -Math.PI / 2 + th; // th: radians clockwise from 12 o'clock
const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const toWhite = (c: RGB, k: number): RGB => [0, 1, 2].map((i) => Math.round(c[i] + (255 - c[i]) * k)) as RGB;
const ease = (p: number) => 1 - Math.pow(1 - p, 4);
const ZERO: Fractions = { against: 0, for: 0, abstain: 0 };

function segments(fr: Fractions): Segment[] {
  const out: Segment[] = [];
  let cursor = 0;
  for (const side of ORDER) {
    const len = fr[side] * TAU;
    if (len > 1e-4) out.push({ side, start: cursor, end: cursor + len });
    cursor += len;
  }
  return out;
}

/** Stretches of the turn whose recorded side differs from the expected side. */
function mismatch(recorded: Fractions, expected: Fractions) {
  const spans: { start: number; end: number }[] = [];
  for (const r of segments(recorded)) {
    for (const e of segments(expected)) {
      if (r.side === e.side) continue;
      const start = Math.max(r.start, e.start);
      const end = Math.min(r.end, e.end);
      if (end - start > 0.003) spans.push({ start, end });
    }
  }
  return spans;
}

// Brightness along the tube: smooth travelling waves, three layers across its width (no particles).
function liquid(u: number, t: number, lane: number) {
  const w1 = Math.sin(u * 7 - t * 2.1 + lane * 0.9);
  const w2 = Math.sin(u * 3.2 - t * 1.3 + lane * 2.1);
  const w3 = Math.sin(u * 13 - t * 3.4 - lane * 1.7);
  return Math.min(1, Math.max(0, 0.5 + 0.28 * w1 + 0.16 * w2 + 0.08 * w3));
}

function arc(ctx: CanvasRenderingContext2D, r: number, a: number, b: number) {
  ctx.beginPath();
  ctx.arc(CX, CY, r, ang(a), ang(b));
}

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const probe = document.createElement('canvas').getContext('2d')!;
  const rgb = (name: string, fallback: string): RGB => {
    probe.fillStyle = fallback;
    probe.fillStyle = css.getPropertyValue(name).trim() || fallback;
    const v = String(probe.fillStyle);
    if (v.startsWith('#')) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) as RGB;
    const m = v.match(/[\d.]+/g) ?? ['0', '0', '0'];
    return [Number(m[0]), Number(m[1]), Number(m[2])];
  };
  return {
    for: rgb('--color-for', '#6fa3e0'),
    against: rgb('--color-against', '#e0a84f'),
    abstain: rgb('--color-steel', '#8fa3ba'),
    ink: rgb('--color-ink', '#e8ecf1'),
    line: rgb('--color-line', '#1c2633'),
    mono: getComputedStyle(document.body).getPropertyValue('--font-mono').trim() || 'ui-monospace, monospace',
  };
}

function draw(ctx: CanvasRenderingContext2D, t: number, recorded: Fractions, expected: Fractions, pal: Palette) {
  // Orbiting dot field, kept clear of the tube so its glow stays clean and dimmed in the centre.
  for (let k = 0, r = 110; r < 440; r += 18, k++) {
    if (Math.abs(r - R) < 46 || Math.abs(r - GR) < 12) continue;
    const n = Math.round((TAU * r) / 16);
    const speed = (0.05 + 0.02 * (k % 3)) * (k % 2 ? 1 : -1);
    const inner = GR - 10;
    const fade = r < inner ? Math.max(0, (r - inner * 0.55) / (inner * 0.45)) * 0.6 : 1;
    ctx.fillStyle = rgba(pal.abstain, (0.42 - (r - 110) / 1100) * fade);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const th = (i / n) * TAU + t * speed;
      const x = CX + r * Math.cos(ang(th));
      const y = CY + r * Math.sin(ang(th));
      if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
      ctx.moveTo(x + 1.3, y);
      ctx.arc(x, y, 1.3, 0, TAU);
    }
    ctx.fill();
  }

  const rec = segments(recorded);
  const gap = rec.length > 1 ? GAP : 0;

  if (rec.length === 0) {
    ctx.strokeStyle = rgba(pal.line, 1);
    ctx.lineWidth = RS;
    arc(ctx, R, 0, TAU);
    ctx.stroke();
  }

  // Neon tube per side: two glow passes (the fade), then the body as conic gradients lit by the liquid.
  for (const s of rec) {
    const a = s.start + gap / 2;
    const b = s.end - gap / 2;
    if (b <= a) continue;
    const c = pal[s.side];
    const pulse = 0.9 + 0.1 * Math.sin(t * 1.4 + (s.side === 'for' ? 1.7 : 0));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'butt';
    for (const [blur, alpha, lw] of [
      [46, 0.22, RS + 18],
      [18, 0.32, RS + 4],
    ]) {
      ctx.shadowColor = rgba(c, 0.95 * pulse);
      ctx.shadowBlur = blur;
      ctx.strokeStyle = rgba(c, alpha * pulse);
      ctx.lineWidth = lw;
      arc(ctx, R, a, b);
      ctx.stroke();
    }
    ctx.restore();

    const laneW = RS / 3;
    for (const lane of [-1, 0, 1]) {
      let style: string | CanvasGradient = rgba(c, 0.9);
      if (typeof ctx.createConicGradient === 'function') {
        const g = ctx.createConicGradient(ang(0), CX, CY);
        for (let i = 0; i <= 160; i++) {
          const f = liquid((i / 160) * TAU, t, lane);
          const core = lane === 0 ? 0.3 + 0.4 * f : 0.05 + 0.2 * f;
          g.addColorStop(i / 160, rgba(toWhite(c, core), 0.6 + 0.4 * f));
        }
        style = g;
      }
      ctx.strokeStyle = style;
      ctx.lineWidth = laneW + 0.6;
      arc(ctx, R + lane * laneW, a, b);
      ctx.stroke();
    }
  }

  // Inner ring: what the mandates expected, dashes flowing.
  const exp = segments(expected);
  const egap = exp.length > 1 ? GAP : 0;
  ctx.save();
  ctx.lineWidth = 6;
  ctx.setLineDash([10, 6]);
  ctx.lineDashOffset = -t * 16;
  if (exp.length === 0) {
    ctx.strokeStyle = rgba(pal.line, 1);
    arc(ctx, GR, 0, TAU);
    ctx.stroke();
  }
  ctx.shadowBlur = 8;
  for (const s of exp) {
    if (s.end - egap / 2 <= s.start + egap / 2) continue;
    ctx.shadowColor = rgba(pal[s.side], 0.6);
    ctx.strokeStyle = rgba(pal[s.side], 0.75);
    arc(ctx, GR, s.start + egap / 2, s.end - egap / 2);
    ctx.stroke();
  }
  ctx.restore();

  // Disagreement: an ink band between the rings, bracketed at both ends.
  const MR = (GR + 3 + R - RS / 2) / 2;
  ctx.save();
  ctx.strokeStyle = rgba(pal.ink, 0.95);
  ctx.shadowColor = rgba(pal.ink, 0.6);
  ctx.shadowBlur = 10;
  for (const span of mismatch(recorded, expected)) {
    ctx.lineWidth = 5;
    arc(ctx, MR, span.start, span.end);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (const at of [span.start, span.end]) {
      const x = Math.cos(ang(at));
      const y = Math.sin(ang(at));
      ctx.beginPath();
      ctx.moveTo(CX + (GR + 3) * x, CY + (GR + 3) * y);
      ctx.lineTo(CX + (R - RS / 2) * x, CY + (R - RS / 2) * y);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Seams at every boundary, and the 50 % majority mark.
  ctx.save();
  ctx.strokeStyle = rgba(pal.ink, 1);
  ctx.shadowColor = rgba(pal.ink, 0.8);
  ctx.shadowBlur = 8;
  ctx.lineWidth = 2;
  if (rec.length > 1) {
    for (const s of rec) {
      const x = Math.cos(ang(s.start));
      const y = Math.sin(ang(s.start));
      ctx.beginPath();
      ctx.moveTo(CX + (GR - 8) * x, CY + (GR - 8) * y);
      ctx.lineTo(CX + (R + RS / 2 + 18) * x, CY + (R + RS / 2 + 18) * y);
      ctx.stroke();
    }
  }
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(CX, CY + R + RS / 2 + 8);
  ctx.lineTo(CX, CY + R + RS / 2 + 28);
  ctx.stroke();
  ctx.fillStyle = rgba(pal.abstain, 1);
  ctx.font = `16px ${pal.mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('50 %', CX, CY + R + RS / 2 + 46);
  ctx.restore();
}

export function NeonRing({ recorded, expected, className }: { recorded: Fractions; expected: Fractions; className?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  // Sweep state: where each ring starts from, where it goes, and when the move began.
  const motion = React.useRef({ from: { rec: ZERO, exp: ZERO }, to: { rec: ZERO, exp: ZERO }, at: 0, shown: { rec: ZERO, exp: ZERO } });
  const redraw = React.useRef<() => void>(() => {});

  const key = `${recorded.against},${recorded.for},${recorded.abstain}|${expected.against},${expected.for},${expected.abstain}`;
  React.useEffect(() => {
    const m = motion.current;
    m.from = m.shown;
    m.to = { rec: recorded, exp: expected };
    m.at = performance.now();
    redraw.current();
    // `key` stands for the six fractions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let palette = readPalette();
    let scale = 1;
    let frame = 0;
    let visible = true;

    const lerp = (a: Fractions, b: Fractions, p: number): Fractions => ({
      against: a.against + (b.against - a.against) * p,
      for: a.for + (b.for - a.for) * p,
      abstain: a.abstain + (b.abstain - a.abstain) * p,
    });

    const paint = (now: number) => {
      const m = motion.current;
      const p = reduce.matches ? 1 : ease(Math.min(1, (now - m.at) / SWEEP_MS));
      m.shown = { rec: lerp(m.from.rec, m.to.rec, p), exp: lerp(m.from.exp, m.to.exp, p) };
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      draw(ctx, reduce.matches ? 0 : now / 1000, m.shown.rec, m.shown.exp, palette);
    };
    const loop = (now: number) => {
      paint(now);
      frame = visible && !reduce.matches ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    redraw.current = () => (reduce.matches ? paint(performance.now()) : start());

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
      scale = canvas.width / W;
      paint(performance.now());
    };
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);
    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) redraw.current();
    });
    viewObserver.observe(canvas);
    // A look change on <html> swaps the colour tokens: read them again.
    const lookObserver = new MutationObserver(() => {
      palette = readPalette();
      paint(performance.now());
    });
    lookObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-look'] });
    const onReduce = () => redraw.current();
    reduce.addEventListener('change', onReduce);
    resize();
    start();

    return () => {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      viewObserver.disconnect();
      lookObserver.disconnect();
      reduce.removeEventListener('change', onReduce);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={className} />;
}
