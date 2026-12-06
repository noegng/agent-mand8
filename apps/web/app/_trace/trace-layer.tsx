'use client';
// The beam. One SVG trace runs the length of the page. Time runs down, the signal deflects across. Each screen
// ([data-wave]) bends it into a waveform that means something. The trace is written up to a fixed line of the viewport,
// so scrolling feeds the page under the beam, the way a chart recorder feeds paper under its pen. CH2 (Growth) appears
// only where it has something to say.
//
// Everything is measured from the DOM, so waveforms land on their graticules at any width. Each path is sampled once
// per layout into (length, x, y) tables. A frame is then a binary search and four attribute writes, with no
// getPointAtLength and no allocation.
import * as React from 'react';

type Pt = [u: number, t: number];
type Wave = { ch1: Pt[]; ch2?: Pt[]; red?: Pt[] };

const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

/** Each screen's waveform, in screen units: u across (0..1), t down (0..1). */
const WAVES: Record<string, () => Wave> = {
  // The scope's own reference: a calibration square wave, edges with a touch of overshoot.
  cal: () => {
    const lo = 0.22;
    const hi = 0.58;
    const h = 0.84 / 8;
    const pts: Pt[] = [
      [lo, 0],
      [lo, 0.08],
    ];
    let cur = lo;
    for (let k = 0; k < 8; k++) {
      const te = 0.08 + k * h;
      const next = cur === lo ? hi : lo;
      const ov = (next - cur) * 0.035;
      pts.push([cur, te], [next + ov, te + 0.004], [next - ov * 0.35, te + 0.012], [next, te + 0.022], [next, te + h]);
      cur = next;
    }
    pts.push([lo, 1]);
    return { ch1: pts };
  },
  // The snapshot edge: the mandate is published (low), then locked (high), with the ringing of a real step.
  step: () => {
    const pts: Pt[] = [
      [0.2, 0],
      [0.2, 0.45],
    ];
    for (let tau = 0; tau <= 0.2; tau += 0.0025) {
      pts.push([0.7 - 0.5 * Math.exp(-tau / 0.016) * Math.cos((2 * Math.PI * tau) / 0.05), 0.45 + tau]);
    }
    pts.push([0.7, 1]);
    return { ch1: pts };
  },
  // Two vote pulses, height = weight (100 votes = 0.6 across). Each channel has its own ground.
  pulses: () => ({
    ch1: [
      [0.12, 0],
      [0.12, 0.22],
      [0.5, 0.226],
      [0.47, 0.234],
      [0.48, 0.244],
      [0.48, 0.36],
      [0.1, 0.366],
      [0.125, 0.374],
      [0.12, 0.384],
      [0.12, 1],
    ],
    ch2: [
      [0.55, 0],
      [0.55, 0.56],
      [0.805, 0.566],
      [0.785, 0.574],
      [0.79, 0.584],
      [0.79, 0.7],
      [0.535, 0.706],
      [0.552, 0.714],
      [0.55, 0.724],
      [0.55, 1],
    ],
  }),
  // The runway: 100,000, minus the 30,000 committed, then 10,000 a month. Seven steps to zero.
  runway: () => {
    const u = (v: number) => 0.1 + (v / 100_000) * 0.8;
    const pts: Pt[] = [
      [u(100_000), 0],
      [u(100_000), 0.12],
      [u(70_000), 0.126],
    ];
    let v = 70_000;
    for (let k = 0; k < 7; k++) {
      const t = 0.2 + k * 0.1;
      pts.push([u(v), t]);
      v -= 10_000;
      pts.push([u(v), t + 0.006]);
    }
    pts.push([u(0), 1]);
    return { ch1: pts };
  },
  // The breach, as votes carried (0..100 across, corner to corner). Both channels leave the top-left corner and climb
  // to their share, Reserve 60 and Growth 40. Then Reserve breaks its mandate: its trace turns red, shakes, and falls
  // back to 0, while Growth takes the whole 100 into the bottom-right corner.
  breach: () => {
    const u = (v: number) => 0.02 + (v / 100) * 0.96;
    const rise = (t: number, from: number, to: number, t0: number, t1: number) => from + (to - from) * ease((t - t0) / (t1 - t0));
    const BREAK = 0.47;
    const FALL = 0.58;
    const ZERO = 0.8;
    const ch1: Pt[] = [];
    const ch2: Pt[] = [];
    // Shared rise: the two shares grow together, in proportion.
    for (let t = 0; t <= BREAK + 1e-9; t += 0.005) {
      ch1.push([u(rise(t, 0, 60, 0.08, 0.34)), t]);
      ch2.push([u(rise(t, 0, 40, 0.08, 0.34)), t]);
    }
    // The fault: a deterministic zigzag around 60, irregular in amplitude like a noisy probe, that keeps shaking into
    // the first part of the fall and dies out before it reaches 0.
    const red: Pt[] = [ch1[ch1.length - 1]];
    for (let k = 1, t = BREAK + 0.009; t <= ZERO + 1e-9; k++, t += t < FALL + 0.08 ? 0.009 : 0.005) {
      const shake = (k % 2 ? 1 : -1) * (0.35 + 0.65 * Math.abs(Math.sin(k * 2.3))) * 0.03;
      const damp = t < FALL ? 1 : Math.max(0, 1 - (t - FALL) / 0.08);
      red.push([Math.max(u(0), u(rise(t, 60, 0, FALL, ZERO)) + shake * damp), t]);
    }
    red.push([u(0), 1]);
    ch1.push(...red.slice(1));
    // Growth holds its 40 through the fault, then carries all 100 to the corner.
    for (let t = BREAK + 0.005; t <= 1 + 1e-9; t += 0.005) ch2.push([u(rise(t, 40, 100, FALL, 1)), Math.min(1, t)]);
    return { ch1, ch2, red };
  },
  // The hand-off: CH1 (Reserve) falls 60 → 0 while CH2 (Growth) rises 40 → 100, at the next snapshot.
  handoff: () => {
    const u = (v: number) => 0.08 + (v / 100) * 0.84;
    const ch1: Pt[] = [];
    const ch2: Pt[] = [];
    for (let t = 0; t <= 1.0001; t += 0.01) {
      const k = ease((t - 0.4) / 0.2);
      ch1.push([u(60 - 60 * k), t]);
      ch2.push([u(40 + 60 * k), t]);
    }
    return { ch1, ch2 };
  },
};

/** A path's sampled table: cumulative length, x and y at each sample (y is non-decreasing: time only runs down). */
type Table = { n: number; len: Float64Array; x: Float64Array; y: Float64Array; total: number };

function sample(path: SVGPathElement): Table {
  const total = path.getTotalLength();
  const n = Math.max(2, Math.ceil(total / 3));
  const len = new Float64Array(n);
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const l = (i / (n - 1)) * total;
    const p = path.getPointAtLength(l);
    len[i] = l;
    x[i] = p.x;
    y[i] = i > 0 ? Math.max(p.y, y[i - 1]) : p.y;
  }
  return { n, len, x, y, total };
}

/** The length at which the path reaches depth `target`, and the point there. Writes into `out`. */
function at(t: Table, target: number, out: { l: number; x: number; y: number }) {
  if (target <= t.y[0]) return void Object.assign(out, { l: 0, x: t.x[0], y: t.y[0] });
  if (target >= t.y[t.n - 1]) return void Object.assign(out, { l: t.total, x: t.x[t.n - 1], y: t.y[t.n - 1] });
  let lo = 0;
  let hi = t.n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t.y[mid] < target) lo = mid;
    else hi = mid;
  }
  const span = t.y[hi] - t.y[lo];
  const f = span > 0 ? (target - t.y[lo]) / span : 1;
  out.l = t.len[lo] + f * (t.len[hi] - t.len[lo]);
  out.x = t.x[lo] + f * (t.x[hi] - t.x[lo]);
  out.y = target;
}

const BEAM = 140; // px of freshly written trace drawn brighter, like phosphor that has not decayed yet
const WRITE_LINE = 0.62; // the beam writes at 62% of the viewport height

type Channel = {
  glow: SVGPathElement | null;
  core: SVGPathElement | null;
  beam: SVGPathElement | null;
  head: SVGGElement | null;
  table: Table | null;
};

export function TraceLayer({ rootId }: { rootId: string }) {
  const svg = React.useRef<SVGSVGElement>(null);

  React.useEffect(() => {
    const root = document.getElementById(rootId);
    const el = svg.current;
    if (!root || !el) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const channel = (id: string): Channel => {
      const g = el.querySelector(`[data-ch='${id}']`);
      const q = <T extends Element>(k: string) => g?.querySelector<T>(`[data-p='${k}']`) ?? null;
      return { glow: q('glow'), core: q('core'), beam: q('beam'), head: q('head'), table: null };
    };
    const ch1 = channel('1');
    const ch2s = [channel('2a'), channel('2b'), channel('2c')];
    const fault = channel('r');
    const channels = [ch1, ...ch2s, fault];
    let marks: { el: HTMLElement; y: number; on: boolean }[] = [];
    let sections: { name: string; y: number }[] = [];
    let current = '';
    let head = -1;
    let raf = 0;
    let built = false;
    let lastY = -1;
    const pt = { l: 0, x: 0, y: 0 };

    const setPath = (c: Channel, d: string) => {
      for (const p of [c.glow, c.core, c.beam]) p?.setAttribute('d', d);
      c.table = d && c.core ? sample(c.core) : null;
      if (c.table) {
        const T = c.table.total;
        c.glow?.setAttribute('stroke-dasharray', `${T} ${T}`);
        c.core?.setAttribute('stroke-dasharray', `${T} ${T}`);
        c.beam?.setAttribute('stroke-dasharray', `${BEAM} ${T + BEAM}`);
      }
    };

    const build = () => {
      const base = root.getBoundingClientRect();
      const top = base.top;
      const w = root.clientWidth;
      const h = root.scrollHeight;
      el.setAttribute('viewBox', `0 0 ${w} ${h}`);
      el.setAttribute('width', String(w));
      el.setAttribute('height', String(h));
      const wide = w >= 1024;
      const lane = 12;

      const toXY = (r: DOMRect, [u, t]: Pt): [number, number] => [r.left - base.left + u * r.width, r.top - top + t * r.height];
      const f = (n: number) => n.toFixed(1);
      let d = '';
      let prev: [number, number] | null = null;
      const ch2Paths: string[] = [];
      let redPath = '';
      const join = (to: [number, number]) => {
        if (!prev) return void (d = `M${f(to[0])} ${f(to[1])}`);
        const [x0, y0] = prev;
        const [x1, y1] = to;
        if (wide) {
          const m = (y1 - y0) / 2;
          d += ` C${f(x0)} ${f(y0 + m)} ${f(x1)} ${f(y1 - m)} ${f(x1)} ${f(y1)}`;
        } else {
          const k = Math.min(48, (y1 - y0) / 3);
          d += ` C${f(x0)} ${f(y0 + k)} ${lane} ${f(y0 + k)} ${lane} ${f(y0 + 2 * k)} L${lane} ${f(y1 - 2 * k)} C${lane} ${f(y1 - k)} ${f(x1)} ${f(y1 - k)} ${f(x1)} ${f(y1)}`;
        }
      };

      for (const screen of root.querySelectorAll<HTMLElement>('[data-wave]')) {
        const wave = WAVES[screen.dataset.wave ?? '']?.();
        if (!wave) continue;
        const r = screen.getBoundingClientRect();
        const pts = wave.ch1.map((p) => toXY(r, p));
        join(pts[0]);
        for (let i = 1; i < pts.length; i++) d += ` L${f(pts[i][0])} ${f(pts[i][1])}`;
        prev = pts[pts.length - 1];
        const line = (ps: Pt[]) => ps.map((p, i) => `${i ? 'L' : 'M'}${f(toXY(r, p)[0])} ${f(toXY(r, p)[1])}`).join(' ');
        if (wave.ch2) ch2Paths.push(line(wave.ch2));
        if (wave.red) redPath = line(wave.red);
      }
      const end = root.querySelector<HTMLElement>('[data-trace-end]');
      if (end) {
        const r = end.getBoundingClientRect();
        join([r.left - base.left + r.width / 2, r.top - top + r.height / 2]);
      }
      setPath(ch1, d);
      ch2s.forEach((c, i) => setPath(c, ch2Paths[i] ?? ''));
      setPath(fault, redPath);

      marks = [...root.querySelectorAll<HTMLElement>('[data-at]')].map((m) => {
        const r = m.offsetParent?.getBoundingClientRect();
        const y = r ? r.top - top + Number(m.dataset.at) * r.height : 0;
        return { el: m, y, on: m.hasAttribute('data-on') };
      });
      sections = [...root.querySelectorAll<HTMLElement>('[data-section-name]')].map((s) => ({
        name: s.dataset.sectionName ?? '',
        y: s.getBoundingClientRect().top - top,
      }));
      if (head < 0) head = ch1.table ? ch1.table.y[0] - 1 : 0;
      built = true;
      head = Math.min(head, h);
      draw(true);
    };

    const target = () => {
      const vh = window.innerHeight;
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      const p = Math.min(1, window.scrollY / max);
      return window.scrollY - (root.getBoundingClientRect().top + window.scrollY) + vh * (WRITE_LINE + (1 - WRITE_LINE) * p ** 6);
    };

    const draw = (force = false) => {
      if (!built) return;
      const all = reduce.matches;
      const goal = target();
      const prevHead = head;
      head = all ? Infinity : head + (goal - head) * 0.16;
      if (!all && Math.abs(goal - head) < 0.25) head = goal;
      if (!force && head === prevHead && (!all || window.scrollY === lastY)) return;
      lastY = window.scrollY;

      for (const c of channels) {
        const t = c.table;
        if (!t) continue;
        at(t, head, pt);
        const off = String(t.total - pt.l);
        c.glow?.setAttribute('stroke-dashoffset', off);
        c.core?.setAttribute('stroke-dashoffset', off);
        c.beam?.setAttribute('stroke-dashoffset', String(BEAM - pt.l));
        const live = !all && pt.l > 0 && pt.l < t.total;
        if (c.head) {
          c.head.style.opacity = live ? '1' : '0';
          c.head.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
        }
        if (c.beam) c.beam.style.opacity = live ? '1' : '0';
      }
      // While the red fault trace is being written it sits exactly over CH1: show one head, the red one.
      if (fault.head?.style.opacity === '1' && ch1.head) ch1.head.style.opacity = '0';
      for (const m of marks) {
        const on = head >= m.y;
        if (on !== m.on) {
          m.on = on;
          m.el.toggleAttribute('data-on', on);
        }
      }
      let name = sections[0]?.name ?? '';
      for (const s of sections) if (s.y <= head) name = s.name;
      if (all) {
        // Without the beam, the readout follows the middle of the viewport instead.
        const mid = window.scrollY + window.innerHeight / 2 - (root.getBoundingClientRect().top + window.scrollY);
        for (const s of sections) if (s.y <= mid) name = s.name;
      }
      if (name !== current) {
        current = name;
        root.dataset.section = name;
      }
      const pos = root.querySelector<HTMLElement>('[data-pos]');
      if (pos) pos.textContent = `${(Math.min(head, root.scrollHeight) / 100).toFixed(1).padStart(5, '0')} div`;
    };

    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };

    let pending = 0;
    const schedule = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(build);
    };
    const ro = new ResizeObserver(schedule);
    ro.observe(root);
    document.fonts?.ready.then(schedule);
    schedule();
    raf = requestAnimationFrame(loop);
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(loop);
    };
    document.addEventListener('visibilitychange', onVis);
    reduce.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(pending);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      reduce.removeEventListener('change', schedule);
    };
  }, [rootId]);

  const bind = (id: string, color: string, core: number, beam = '#fffbe0') => (
    <g data-ch={id}>
      <path data-p='glow' fill='none' stroke={color} strokeWidth={7} strokeOpacity={0.1} strokeLinejoin='round' strokeLinecap='round' />
      <path data-p='core' fill='none' stroke={color} strokeWidth={core} strokeLinejoin='round' strokeLinecap='round' />
      <path data-p='beam' fill='none' stroke={beam} strokeWidth={core + 0.8} strokeLinecap='round' style={{ opacity: 0 }} />
      <g data-p='head' style={{ opacity: 0 }}>
        <circle r={16} fill={color} fillOpacity={0.12} />
        <circle r={6} fill={color} fillOpacity={0.45} />
        <circle r={2.5} fill='#fffef2' />
      </g>
    </g>
  );

  return (
    <svg ref={svg} aria-hidden style={{ position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none', overflow: 'visible' }}>
      {bind('2a', '#3ad6f5', 1.6)}
      {bind('2b', '#3ad6f5', 1.6)}
      {bind('2c', '#3ad6f5', 1.6)}
      {bind('1', '#f5d90a', 1.6)}
      {bind('r', '#ff3b30', 2, '#ffd9d6')}
    </svg>
  );
}
