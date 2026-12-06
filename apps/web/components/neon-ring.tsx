'use client';

// The calorimeter ring drawn on a canvas: a graduated bezel around it, the recorded split as a neon tube with light
// flowing inside it like a liquid and its glow set as a band of ASCII glyphs, and under each delegate's stretch a dashed inner ring with the vote its own mandate
// required. A vote that broke its mandate shows as a red scan over that delegate's votes: a red bracket outside the tube, a pulse
// that sweeps the stretch and leaves a trail in the colour the mandate required, and a thin red tick at each end that
// brightens as the pulse leaves or reaches it. The tube keeps its colour underneath, so it always shows the true split.
// The ring stays anchored: Against starts at 12 o'clock and runs clockwise, the 50 % mark sits at 6. A new ballot fills
// the ring clockwise (once per session), then the scan fades in; moving to another ballot turns the old split into the
// new one instead of refilling. Under "reduce motion" the ring is drawn once, still.
import * as React from 'react';

export type Side = 'against' | 'for' | 'abstain';
/** One delegate's confirmed vote: its recorded side, the side its mandate required, and its share of the turn. */
export type Part = { side: Side; expected: Side; share: number; name: string; weight: string };

export const RING = { W: 640, H: 600, CX: 320, CY: 292, R: 212, RS: 30, GR: 168 } as const;
const { W, CX, CY, R, RS, GR } = RING;
const TAU = Math.PI * 2;
const GAP = 0.014 * TAU;
const FILL_MS = 900;
const MORPH_MS = 450;
const INTRO_KEY = 'agent-mand8:ring-filled';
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
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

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
  // Painted then read back as a pixel: the tokens are oklch() (or color-mix), which fillStyle does not hand back as RGB.
  const probe = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!;
  const rgb = (name: string, fallback: string): RGB => {
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = fallback;
    probe.fillStyle = css.getPropertyValue(name).trim() || fallback;
    probe.fillRect(0, 0, 1, 1);
    const [red, green, blue] = probe.getImageData(0, 0, 1, 1).data;
    return [red, green, blue];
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
    mono: css.getPropertyValue('--font-geist-mono').trim() || body.getPropertyValue('--font-mono').trim() || 'ui-monospace, monospace',
    sans: body.getPropertyValue('--font-sans').trim() || 'ui-sans-serif, system-ui, sans-serif',
  };
}

// The tube's glow, set in type: a band of glyphs hugging its outer edge, densest against the tube, in the colour of
// the side it lights, rippling with the liquid inside. Cells are laid out once; each frame only picks a glyph.
const CELL = 9;
const RAMP = ' .·:-=+*#';
const HALO: { x: number; y: number; th: number; d: number }[] = [];
for (let y = CELL / 2; y < RING.H; y += CELL) {
  for (let x = CELL / 2; x < W; x += CELL) {
    const d = Math.hypot(x - CX, y - CY) - OUT;
    if (d < 2 || d > 26) continue;
    const th = (Math.atan2(y - CY, x - CX) + Math.PI / 2 + TAU) % TAU;
    HALO.push({ x, y, th, d });
  }
}

function halo(ctx: CanvasRenderingContext2D, t: number, rec: Segment[], gap: number, pal: Palette) {
  ctx.save();
  ctx.font = `500 ${CELL + 2}px ${pal.mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const c of HALO) {
    const seg = rec.find((s) => c.th >= s.start + gap / 2 && c.th <= s.end - gap / 2);
    if (!seg) continue;
    const k = Math.exp(-(((c.d - 2) / 12) ** 2)) * (0.3 + 0.7 * liquid(c.th, t, 0));
    const i = Math.min(RAMP.length - 1, Math.floor(k * RAMP.length));
    if (i <= 0) continue;
    ctx.fillStyle = rgba(pal[seg.side], 0.2 + 0.65 * k);
    ctx.fillText(RAMP[i], c.x, c.y);
  }
  ctx.restore();
}

const SWEEP_MS = 1400; // one radar turn when a verdict lands
const SCAN_LOOP_MS = 1700; // one turn while the verdicts are still being recomputed
const BEAM = 1.2; // radians of afterglow behind the beam

/** The radar: a beam turning clockwise over the instrument with a fading wake. `sweep` is the beam's angle. */
function radar(ctx: CanvasRenderingContext2D, sweep: number, pal: Palette) {
  ctx.save();
  if (typeof ctx.createConicGradient === 'function') {
    const g = ctx.createConicGradient(ang(sweep - BEAM), CX, CY);
    g.addColorStop(0, rgba(pal.for, 0));
    g.addColorStop(BEAM / TAU, rgba(pal.for, 0.14));
    g.addColorStop(BEAM / TAU + 0.002, rgba(pal.for, 0));
    g.addColorStop(1, rgba(pal.for, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(CX, CY, OUT + 44, 0, TAU);
    ctx.arc(CX, CY, GR - 26, TAU, 0, true);
    ctx.fill();
  }
  ctx.strokeStyle = rgba(toWhite(pal.for, 0.5), 0.75);
  ctx.shadowColor = rgba(pal.for, 0.9);
  ctx.shadowBlur = 10;
  ctx.lineWidth = 1.5;
  radial(ctx, sweep, GR - 26, OUT + 44);
  ctx.restore();
}

function draw(ctx: CanvasRenderingContext2D, t: number, parts: Part[], fill: number, pal: Palette, sweep: number | null) {
  // A graduated bezel outside the tube: 100 fine ticks, a longer one every tenth, one per percentage point of the
  // vote. Static and faint, so the space around the ring stays quiet and the reading stays in the tube.
  ctx.save();
  for (let i = 0; i < 100; i++) {
    const major = i % 10 === 0;
    // Ticks the radar beam has just passed glow, then fade back.
    const behind = sweep === null ? Infinity : (sweep - (i / 100) * TAU + TAU * 2) % TAU;
    const lit = behind < 0.9 ? 1 - behind / 0.9 : 0;
    ctx.strokeStyle = lit > 0 ? rgba(toWhite(pal.for, 0.3 * lit), (major ? 0.42 : 0.16) + 0.6 * lit) : rgba(pal.abstain, major ? 0.42 : 0.16);
    ctx.lineWidth = major ? 1.5 : 1;
    radial(ctx, (i / 100) * TAU, OUT + 30, OUT + (major ? 40 : 35));
  }
  // The inner guide circle, where the mandates' dashed ring runs.
  ctx.strokeStyle = rgba(pal.line, 1);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(CX, CY, GR - 18, 0, TAU);
  ctx.stroke();
  ctx.restore();

  if (sweep !== null) radar(ctx, sweep, pal);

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
    for (const [blur, alpha, lw] of [[16, 0.22, RS + 4]]) {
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

  halo(ctx, t, rec, gap, pal);

  // Broken mandates: the scan. A faint red film and a red bracket outside the tube along the delegate's votes; a pulse that sweeps the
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
      // A faint film keeps the tube's own colour readable; the red lives in a bracket just outside the tube, so the
      // broken stretch is marked without washing the split pink.
      ctx.shadowBlur = 0;
      ctx.strokeStyle = rgba(pal.diverge, 0.12);
      ctx.lineWidth = RS - 2;
      arc(ctx, R, a, b);
      ctx.stroke();
      ctx.strokeStyle = rgba(pal.diverge, 0.95);
      ctx.shadowColor = rgba(pal.diverge, 0.8);
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2;
      arc(ctx, OUT + 28, a, b);
      ctx.stroke();
      ctx.shadowBlur = 0;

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
  ctx.moveTo(CX, CY + OUT + 28);
  ctx.lineTo(CX, CY + OUT + 46);
  ctx.stroke();
  ctx.fillStyle = rgba(pal.abstain, 1);
  ctx.font = `12px ${pal.mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('50%', CX, CY + OUT + 60);
  ctx.restore();
}

export function NeonRing({ parts, className }: { parts: Part[]; className?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  // The parts on show, the parts they replace (a morph) or none (a fill from empty), and when the change started.
  const motion = React.useRef<{ parts: Part[]; from: Part[] | null; at: number; sweepAt: number }>({ parts, from: null, at: 0, sweepAt: 0 });
  const redraw = React.useRef<() => void>(() => {});

  const key = parts.map((p) => `${p.name}:${p.side}:${p.expected}:${p.share.toFixed(5)}`).join('|');
  React.useEffect(() => {
    const before = motion.current.parts;
    let at = performance.now();
    if (!before.length && parts.length) {
      // The first fill of a session is the intro; after that the ring arrives full.
      if (sessionStorage.getItem(INTRO_KEY)) at -= FILL_MS;
      else sessionStorage.setItem(INTRO_KEY, '1');
    }
    // The radar's turn starts now, even when the fill is skipped (later visits): the verdict always lands with a sweep.
    motion.current = { parts, from: before.length && parts.length ? before : null, at, sweepAt: performance.now() };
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
      const p = reduce.matches ? 1 : Math.min(1, (now - m.at) / (m.from ? MORPH_MS : FILL_MS));
      // A morph lays the outgoing parts, shrinking, beside the incoming ones, growing: each side's tube eases from its
      // old share to its new one and the turn stays full.
      const k = easeInOut(p);
      const parts = m.from && p < 1 ? [...m.from.map((x) => ({ ...x, share: x.share * (1 - k) })), ...m.parts.map((x) => ({ ...x, share: x.share * k }))] : m.parts;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      // The radar turns while nothing has landed, then once more as each verdict arrives (a fill or a morph).
      const since = now - m.sweepAt;
      const sweep = reduce.matches
        ? null
        : !m.parts.length
          ? ((now / SCAN_LOOP_MS) % 1) * TAU
          : since < SWEEP_MS
            ? easeInOut(Math.max(0, since) / SWEEP_MS) * TAU
            : null;
      draw(ctx, reduce.matches ? 0 : now / 1000, parts, m.from ? 1 : ease(p), palette, sweep);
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
