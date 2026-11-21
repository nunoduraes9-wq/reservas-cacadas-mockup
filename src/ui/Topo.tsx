import { useMemo } from 'react';
import { cx } from './ui';

/**
 * Decorative terrain in contour lines, like a topographic survey sheet.
 * It is generated from a seed (the zone id), NOT from the zone perimeter,
 * so it never reveals the exact location before a booking is confirmed (§3, AC-H7).
 */

function rng(seedText: string) {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) h = Math.imul(h ^ seedText.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Closed smooth path through points (Catmull-Rom converted to cubic Béziers). */
function smoothClosed(pts: [number, number][]) {
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + 'Z';
}

type Hill = { cx: number; cy: number; levels: { d: string; index: boolean }[] };

function terrain(seed: string, w: number, h: number): Hill[] {
  const r = rng(seed);
  const hills = 2 + Math.floor(r() * 2);
  const out: Hill[] = [];
  for (let k = 0; k < hills; k++) {
    const cx = w * (0.15 + r() * 0.7);
    const cy = h * (0.2 + r() * 0.6);
    const size = Math.min(w, h) * (0.55 + r() * 0.5);
    const count = 6 + Math.floor(r() * 5);
    // Shape harmonics shared by all levels of one hill, so the rings nest like real contours.
    const harm = [2, 3, 5].map((f) => ({ f, a: 0.06 + r() * 0.12, p: r() * Math.PI * 2 }));
    const stretch = 1.2 + r() * 0.8;
    const rot = r() * Math.PI;
    const levels: Hill['levels'] = [];
    for (let l = 1; l <= count; l++) {
      const base = (size * l) / count;
      const pts: [number, number][] = [];
      const N = 28;
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2;
        const wob = 1 + harm.reduce((a, hh) => a + hh.a * Math.sin(hh.f * t + hh.p + l * 0.18), 0);
        const x0 = Math.cos(t) * base * wob * stretch;
        const y0 = Math.sin(t) * base * wob;
        pts.push([cx + x0 * Math.cos(rot) - y0 * Math.sin(rot), cy + x0 * Math.sin(rot) + y0 * Math.cos(rot)]);
      }
      levels.push({ d: smoothClosed(pts), index: l % 4 === 0 });
    }
    out.push({ cx, cy, levels });
  }
  return out;
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const WEEK = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** A small terrain tile carrying the date of a jornada: the hunter app's recurring signature. */
export function DateTile({ seed, date, small }: { seed: string; date: string; small?: boolean }) {
  const [y, m, d] = date.split('-').map(Number);
  const wd = WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return (
    <div className={cx('relative flex-none rounded-xl overflow-hidden', small ? 'w-14 h-16' : 'w-[72px] h-[88px]')} aria-label={`${d}/${m}/${y}`}>
      <Topo seed={seed} />
      <div className="absolute inset-0 bg-mato-900/30 flex flex-col items-center justify-center text-stone-50">
        <span className="text-[11px] leading-none text-mato-100">{wd}</span>
        <span className={cx('font-display tabular-nums leading-none mt-1', small ? 'text-[24px]' : 'text-[30px]')}>{d}</span>
        <span className="text-[11px] leading-none text-latao-200 mt-1">{MONTHS[m - 1]}</span>
      </div>
    </div>
  );
}

export function Topo({ seed, tone = 'dark', className, marker = false }: { seed: string; tone?: 'dark' | 'light'; className?: string; marker?: boolean }) {
  const W = 400, H = 220;
  const hills = useMemo(() => terrain(seed, W, H), [seed]);
  const dark = tone === 'dark';
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={cx('block w-full h-full', dark ? 'bg-mato-800' : 'bg-stone-100', className)}>
      {/* survey grid */}
      <g stroke={dark ? 'rgba(242,234,216,0.06)' : 'rgba(31,27,22,0.05)'} strokeWidth="1">
        {Array.from({ length: 9 }, (_, i) => <line key={`v${i}`} x1={i * 50} y1="0" x2={i * 50} y2={H} />)}
        {Array.from({ length: 5 }, (_, i) => <line key={`h${i}`} x1="0" y1={i * 50} x2={W} y2={i * 50} />)}
      </g>
      <g fill="none" strokeLinejoin="round">
        {hills.map((hl, i) => hl.levels.map((lv, j) => (
          <path key={`${i}-${j}`} d={lv.d}
            stroke={lv.index ? (dark ? 'rgba(210,183,124,0.55)' : 'rgba(138,106,46,0.45)') : (dark ? 'rgba(242,234,216,0.16)' : 'rgba(47,72,56,0.18)')}
            strokeWidth={lv.index ? 1.2 : 0.8} />
        )))}
      </g>
      {marker && hills[0] && (
        <g>
          <circle cx={hills[0].cx} cy={hills[0].cy} r="9" fill="none" stroke={dark ? '#d2b77c' : '#8a6a2e'} strokeWidth="1.2" />
          <circle cx={hills[0].cx} cy={hills[0].cy} r="2.5" fill={dark ? '#d2b77c' : '#8a6a2e'} />
        </g>
      )}
    </svg>
  );
}
