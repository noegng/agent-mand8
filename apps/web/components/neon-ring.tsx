'use client';

// The calorimeter ring drawn on a canvas: an orbiting dot field behind, the recorded split as a neon tube with light
// flowing inside it like a liquid, and under each delegate's stretch a dashed inner ring with the vote its own mandate
// required. A vote that broke its mandate shows as a red scan over that delegate's votes: a faint red film, a pulse
// that sweeps the stretch and leaves a trail in the colour the mandate required, and a thin red tick at each end that
// brightens as the pulse leaves or reaches it. The tube keeps its colour underneath, so it always shows the true split.
// The ring stays anchored: Against starts at 12 o'clock and runs clockwise, the 50 % mark sits at 6. A new ballot fills
// the ring clockwise, then the scan fades in; under "reduce motion" the ring is drawn once, still.
import * as React from 'react';

export type Side = 'against' | 'for' | 'abstain';
/** One delegate's confirmed vote: its recorded side, the side its mandate required, and its share of the turn. */
export type Part = { side: Side; expected: Side; share: number; name: string; weight: string };

export const RING = { W: 760, H: 580, CX: 380, CY: 285, R: 212, RS: 30, GR: 168 } as const;
const { W, H, CX, CY, R, RS, GR } = RING;
const TAU = Math.PI * 2;
const GAP = 0.014 * TAU;
const FILL_MS = 900;
const SCAN_S = 2.4; // one sweep of the scan over a broken stretch
const OUT = R + RS / 2; // outer edge of the tube
const ORDER: Side[] = ['against', 'for', 'abstain'];
type RGB = [number, number, number];
type Palette = Record<Side | 'ink' | 'line' | 'diverge' | 'ground', RGB> & { mono: string; sans: string };
type Stretch = { side: Side; expected: Side; start: number; end: number; name: string; weight: string };
type Segment = { side: Side; start: number; end: number };

const ang = (th: number) => -Math.PI / 2 + th; // th: radians clockwise from 12 o'clock
const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const toWhite = (c: RGB, k: number): RGB => [0, 1, 2].map((i) => Math.round(c[i] + (255 - c[i]) * k)) as RGB;
const ease = (p: number) => 1 - Math.pow(1 - p, 4);

const point = (r: number, th: number) => [CX + r * Math.cos(ang(th)), CY + r * Math.sin(ang(th))] as const;

/**
 * Lays the delegates around the turn, grouped by recorded side (Against, For, Abstain), scaled by the fill progress.
 * Inside a side the broken votes come first, so each side's broken stretch sits against its own seam.
 */
function layout(parts: Part[], fill: number): Stretch[] {
  const out: Stretch[] = [];
  let cursor = 0;
  for (const side of ORDER) {
    for (const p of [...parts].sort((x, y) => Number(y.side !== y.expected) - Number(x.side !== x.expected))) {
      if (p.side !== side || p.share <= 1e-4) continue;
      const len = p.share * TAU * fill;
      out.push({ ...p, start: cursor, end: cursor + len });
      cursor += len;
    }
  }
  return out;
}

/** Merges neighbouring stretches that share a side: one tube per side, one dashed run per expected side. */
function merge(stretches: Stretch[], key: 'side' | 'expected'): Segment[] {
  const out: Segment[] = [];
  for (const s of stretches) {
    const last = out[out.length - 1];
    if (last && last.side === s[key] && Math.abs(last.end - s.start) < 1e-6) last.end = s.end;
    else out.push({ side: s[key], start: s.start, end: s.end });
  }
  return out;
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

function radial(ctx: CanvasRenderingContext2D, th: number, r1: number, r2: number) {
  const [x1, y1] = point(r1, th);
  const [x2, y2] = point(r2, th);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** How close the scan's phase is to `to` (both in [0, 1), wrapping), as a bell: 1 on it, near 0 a tenth away. */
const bump = (p: number, to: number) => {
  const d = Math.min(Math.abs(p - to), 1 - Math.abs(p - to));
  return Math.exp(-((d / 0.07) ** 2));
};

/** The thin red tick across the tube at one end of a broken stretch: brightest in the middle, faded at both rims. */
function tick(ctx: CanvasRenderingContext2D, th: number, glow: number, red: RGB) {
  const [x1, y1] = point(R - RS / 2 - 3, th);
  const [x2, y2] = point(R + RS / 2 + 3, th);
  const g = ctx.createLinearGradient(x1, y1, x2, y2);
  g.addColorStop(0, rgba(red, 0));
  g.addColorStop(0.22, rgba(red, 0.85 * glow));
  g.addColorStop(0.5, rgba(toWhite(red, 0.4), glow));
  g.addColorStop(0.78, rgba(red, 0.85 * glow));
  g.addColorStop(1, rgba(red, 0));
  ctx.strokeStyle = g;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.shadowColor = rgba(red, 0.9);
  ctx.shadowBlur = 6 + 12 * glow;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.lineCap = 'butt';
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
  const body = getComputedStyle(document.body);
  return {
    for: rgb('--color-for', '#6fa3e0'),
    against: rgb('--color-against', '#e0a84f'),
    abstain: rgb('--color-steel', '#8fa6c6'),
    ink: rgb('--color-ink', '#e8eef6'),
    line: rgb('--color-line', '#18253a'),
    diverge: rgb('--color-diverge', '#f0505f'),
    ground: rgb('--color-ground', '#05080e'),
    mono: body.getPropertyValue('--font-mono').trim() || 'ui-monospace, monospace',
    sans: body.getPropertyValue('--font-sans').trim() || 'ui-sans-serif, system-ui, sans-serif',
  };
}

function draw(ctx: CanvasRenderingContext2D, t: number, parts: Part[], fill: number, pal: Palette) {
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
      const [x, y] = point(r, (i / n) * TAU + t * speed);
      if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
      ctx.moveTo(x + 1.3, y);
      ctx.arc(x, y, 1.3, 0, TAU);
    }
    ctx.fill();
  }

  const stretches = layout(parts, fill);
  const rec = merge(stretches, 'side');
  const gap = rec.length > 1 ? GAP : 0;

  if (rec.length === 0 || fill < 1) {
    ctx.strokeStyle = rgba(pal.line, 1);
    ctx.lineWidth = RS;
    arc(ctx, R, rec.length ? rec[rec.length - 1].end : 0, TAU);
    ctx.stroke();
  }

  // Neon tube, one per recorded side and never split inside a side: two glow passes (the fade), then the body as
  // conic gradients lit by the liquid.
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

  // Broken mandates: the scan. A red film over the delegate's votes, feathered at both ends; a pulse that sweeps the
  // stretch every SCAN_S seconds, red at its head with a trail in the colour the mandate required; a thin red tick
  // across the tube at each end, faded at the rims, that brightens as the pulse leaves or reaches it. Everything fades
  // in once the ring has filled, so the split reads first and the problem second.
  const show = Math.max(0, (fill - 0.75) / 0.25);
  const broken = stretches.filter((s) => s.side !== s.expected && s.end - s.start > 0.002);
  if (show > 0 && broken.length) {
    const conic = typeof ctx.createConicGradient === 'function';
    const at = (th: number) => Math.min(1, Math.max(0, th / TAU));
    const p = (((t % SCAN_S) + SCAN_S) % SCAN_S) / SCAN_S;
    ctx.save();
    ctx.globalAlpha = show;
    ctx.lineCap = 'butt';
    for (const s of broken) {
      const a = s.start + 0.006;
      const b = s.end - 0.006;
      if (b <= a) continue;
      let film: string | CanvasGradient = rgba(pal.diverge, 0.34);
      if (conic) {
        const fe = Math.min(0.03, (b - a) / 4);
        const g = ctx.createConicGradient(ang(0), CX, CY);
        g.addColorStop(at(a), rgba(pal.diverge, 0.1));
        g.addColorStop(at(a + fe), rgba(pal.diverge, 0.34));
        g.addColorStop(at(b - fe), rgba(pal.diverge, 0.34));
        g.addColorStop(at(b), rgba(pal.diverge, 0.1));
        film = g;
      }
      ctx.shadowBlur = 0;
      ctx.strokeStyle = film;
      ctx.lineWidth = RS - 2;
      arc(ctx, R, a, b);
      ctx.stroke();

      if (conic) {
        const head = a + (b - a) * ease(p);
        const m = pal[s.expected];
        const g = ctx.createConicGradient(ang(0), CX, CY);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(at(Math.max(a, head - 0.6)), rgba(m, 0));
        g.addColorStop(at(Math.max(a, head - 0.12)), rgba(toWhite(m, 0.15), 0.9));
        g.addColorStop(at(Math.max(a, head - 0.03)), rgba(pal.diverge, 1));
        g.addColorStop(at(head), rgba(toWhite(pal.diverge, 0.3), 1));
        g.addColorStop(at(Math.min(b, head + 0.004)), rgba(pal.diverge, 0));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = RS - 4;
        ctx.shadowColor = rgba(pal.diverge, 0.9);
        ctx.shadowBlur = 14;
        arc(ctx, R, a, b);
        ctx.stroke();
      }

      tick(ctx, a, 0.55 + 0.45 * bump(p, 0), pal.diverge);
      if (s.end - s.start < TAU - 1e-6) tick(ctx, b, 0.55 + 0.45 * bump(p, 0.97), pal.diverge);
    }
    ctx.restore();
  }

  // Inner ring: under each delegate's votes, what its mandate required. Dashes flow; their phase is tied to the
  // absolute angle so a run redrawn on top lines up with the run beneath. Unmet requirements are drawn at full strength.
  const exp = merge(stretches, 'expected');
  const egap = exp.length > 1 ? GAP : 0;
  const flags = stretches.filter((s) => s.side !== s.expected);
  const dashes = (a: number, b: number, color: RGB, alpha: number, blur: number) => {
    if (b <= a) return;
    ctx.lineDashOffset = -t * 16 + a * GR;
    ctx.shadowColor = rgba(color, Math.min(1, alpha));
    ctx.shadowBlur = blur;
    ctx.strokeStyle = rgba(color, alpha);
    arc(ctx, GR, a, b);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineWidth = 6;
  ctx.setLineDash([10, 6]);
  if (exp.length === 0) dashes(0, TAU, pal.line, 1, 0);
  for (const s of exp) dashes(s.start + egap / 2, s.end - egap / 2, pal[s.side], flags.length ? 0.6 : 0.75, 8);
  const edge = (th: number) => exp.length > 1 && exp.some((e) => Math.abs(e.start - th) < 1e-6 || Math.abs(e.end - th) < 1e-6);
  for (const s of flags) dashes(s.start + (edge(s.start) ? egap / 2 : 0), s.end - (edge(s.end) ? egap / 2 : 0), pal[s.expected], 1, 14);
  ctx.restore();

  // Seams where the recorded side changes (never inside a side), and the 50 % majority mark.
  ctx.save();
  ctx.strokeStyle = rgba(pal.ink, 1);
  ctx.shadowColor = rgba(pal.ink, 0.8);
  ctx.shadowBlur = 8;
  ctx.lineWidth = 2;
  if (rec.length > 1) for (const s of rec) radial(ctx, s.start, GR - 8, OUT + 18);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(CX, CY + OUT + 8);
  ctx.lineTo(CX, CY + OUT + 28);
  ctx.stroke();
  ctx.fillStyle = rgba(pal.abstain, 1);
  ctx.font = `16px ${pal.mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('50 %', CX, CY + OUT + 46);
  ctx.restore();
}

export function NeonRing({ parts, className }: { parts: Part[]; className?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  // Fill state: the parts on show and when they started filling the ring.
  const motion = React.useRef({ parts, at: 0 });
  const redraw = React.useRef<() => void>(() => {});

  const key = parts.map((p) => `${p.name}:${p.side}:${p.expected}:${p.share.toFixed(5)}`).join('|');
  React.useEffect(() => {
    motion.current = { parts, at: performance.now() };
    redraw.current();
    // `key` stands for the parts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const palette = readPalette();
    let scale = 1;
    let frame = 0;
    let visible = true;

    const paint = (now: number) => {
      const m = motion.current;
      const fill = reduce.matches ? 1 : ease(Math.min(1, (now - m.at) / FILL_MS));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      draw(ctx, reduce.matches ? 0 : now / 1000, m.parts, fill, palette);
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
    const onChange = () => redraw.current();
    reduce.addEventListener('change', onChange);
    resize();
    start();

    return () => {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      viewObserver.disconnect();
      reduce.removeEventListener('change', onChange);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={className} />;
}
