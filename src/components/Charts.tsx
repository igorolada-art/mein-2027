// Eigene SVG-Diagramme: Lebensrad (Netz), Linie, Halbkreis, Ring, Sparkline.
import type { Area } from '../types.ts';

export interface RadarSeries {
  ratings: Record<string, number>;
  label: string;
  dashed?: boolean;
}

const shortName = (n: string) => n.split(/\s|&/)[0];

export function Radar({ areas, series, max = 10 }: { areas: Area[]; series: RadarSeries[]; max?: number }) {
  const W = 340;
  const H = 300;
  const cx = W / 2;
  const cy = H / 2 + 4;
  const R = 102;
  const n = areas.length;
  if (n < 3) return null;
  const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i: number, v: number) => [cx + Math.cos(ang(i)) * (R * v) / max, cy + Math.sin(ang(i)) * (R * v) / max] as const;
  const poly = (r: Record<string, number>) => areas.map((a, i) => pt(i, Math.max(0, Math.min(max, r[a.id] ?? 0))).join(',')).join(' ');
  const rings = [2, 4, 6, 8, 10].filter((x) => x <= max);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Lebensrad">
      {rings.map((r) => (
        <polygon key={r} points={areas.map((_, i) => pt(i, r).join(',')).join(' ')} fill="none" stroke="var(--line)" strokeWidth={r === max ? 1.2 : 1} />
      ))}
      {areas.map((a, i) => {
        const [x, y] = pt(i, max);
        return <line key={a.id} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" />;
      })}
      {series.map((s, si) => (
        <polygon
          key={si}
          points={poly(s.ratings)}
          fill={s.dashed ? 'none' : 'var(--text)'}
          fillOpacity={s.dashed ? 0 : 0.08}
          stroke={s.dashed ? 'var(--faint)' : 'var(--text)'}
          strokeWidth={s.dashed ? 1.3 : 1.6}
          strokeDasharray={s.dashed ? '4 4' : undefined}
          strokeLinejoin="round"
        />
      ))}
      {series
        .filter((s) => !s.dashed)
        .slice(0, 1)
        .map((s) =>
          areas.map((a, i) => {
            const [x, y] = pt(i, Math.max(0, Math.min(max, s.ratings[a.id] ?? 0)));
            return <circle key={a.id} cx={x} cy={y} r={4.2} fill={a.color} stroke="var(--surface-strong)" strokeWidth={1.5} />;
          }),
        )}
      {areas.map((a, i) => {
        const [x, y] = pt(i, max + 2.1);
        const cos = Math.cos(ang(i));
        const anchor = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
        const v = series.find((s) => !s.dashed)?.ratings[a.id];
        return (
          <text key={a.id} x={x} y={y} textAnchor={anchor} dominantBaseline="middle" fontSize="11.5">
            <tspan fill={a.color}>●</tspan> {shortName(a.name)}
            {v != null && (
              <tspan fill="var(--text)" fontWeight="600">
                {' '}
                {v}
              </tspan>
            )}
          </text>
        );
      })}
    </svg>
  );
}

export interface LinePoint {
  label: string;
  value: number | null;
}

export function LineChart({ points, color = 'var(--text)', max = 1, fmt = (v: number) => `${Math.round(v * 100)}%` }: { points: LinePoint[]; color?: string; max?: number; fmt?: (v: number) => string }) {
  const W = 340;
  const H = 170;
  const L = 8;
  const Rr = 8;
  const T = 24;
  const B = 26;
  const n = points.length;
  const x = (i: number) => L + ((W - L - Rr) * (n === 1 ? 0.5 : i / (n - 1)));
  const y = (v: number) => T + (H - T - B) * (1 - Math.min(max, Math.max(0, v)) / max);
  const segs: string[] = [];
  let cur = '';
  points.forEach((p, i) => {
    if (p.value == null) {
      if (cur) segs.push(cur);
      cur = '';
      return;
    }
    cur += `${cur ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`;
  });
  if (cur) segs.push(cur);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Verlauf">
      {[0, 0.5, 1].map((g) => (
        <line key={g} x1={L} x2={W - Rr} y1={y(g * max)} y2={y(g * max)} stroke="var(--line)" strokeDasharray={g === 0 ? undefined : '2 4'} />
      ))}
      {segs.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {points.map((p, i) =>
        p.value == null ? null : (
          <g key={i}>
            <circle cx={x(i)} cy={y(p.value)} r={i === n - 1 ? 4.5 : 3.4} fill={i === n - 1 ? color : 'var(--surface-strong)'} stroke={color} strokeWidth={1.6} />
            {(n <= 12 || i % 2 === 0) && (
              <text x={x(i)} y={y(p.value) - 9} textAnchor="middle" fontSize="10">
                {fmt(p.value)}
              </text>
            )}
          </g>
        ),
      )}
      {points.map((p, i) => (
        <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10">
          {p.label}
        </text>
      ))}
    </svg>
  );
}

export function HalfGauge({ value, color, size = 120 }: { value: number; color: string; size?: number }) {
  const r = 44;
  const c = Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <svg width={size} height={size * 0.58} viewBox="0 0 110 62" aria-hidden>
      <path d="M11 55 A44 44 0 0 1 99 55" fill="none" stroke="var(--line)" strokeWidth="7" strokeLinecap="round" />
      <path d="M11 55 A44 44 0 0 1 99 55" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${c * v} ${c}`} />
      <text x="55" y="52" textAnchor="middle" fontSize="19" fill="var(--text)" fontFamily="var(--serif)">
        {Math.round(v * 100)}%
      </text>
    </svg>
  );
}

export function Ring({ value, size = 46, color = 'var(--text)', label }: { value: number; size?: number; color?: string; label?: string }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <svg className="progress-ring" width={size} height={size} viewBox="0 0 44 44" aria-label={label}>
      <circle cx="22" cy="22" r={r} fill="none" stroke="var(--line)" strokeWidth="3.5" />
      <circle cx="22" cy="22" r={r} fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${c * v} ${c}`} transform="rotate(-90 22 22)" />
      <text x="22" y="26" textAnchor="middle" fontSize="11" fill="var(--text)" fontWeight="600">
        {Math.round(v * 100)}
      </text>
    </svg>
  );
}

export function Sparkline({ values, color, target }: { values: number[]; color: string; target?: number | null }) {
  if (values.length < 2) return null;
  const W = 300;
  const H = 70;
  const all = target != null ? [...values, target] : values;
  const mn = Math.min(...all);
  const mx = Math.max(...all);
  const span = mx - mn || 1;
  const x = (i: number) => 4 + (i * (W - 8)) / (values.length - 1);
  const y = (v: number) => 8 + (H - 16) * (1 - (v - mn) / span);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} aria-hidden>
      {target != null && <line x1={0} x2={W} y1={y(target)} y2={y(target)} stroke={color} strokeOpacity={0.4} strokeDasharray="3 4" />}
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r={3.5} fill={color} />
    </svg>
  );
}

/** Eigene Kopfgrafik: Jahresbogen – vier Quartalsbögen, der laufende Teil ist gefüllt */
export function YearArc({ progress }: { progress: number }) {
  const p = Math.max(0, Math.min(1, progress));
  const arcs = [52, 42, 32];
  return (
    <svg className="art" viewBox="0 0 128 128" aria-hidden>
      <defs>
        <linearGradient id="sunG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F2B65A" />
          <stop offset="1" stopColor="#D9706A" />
        </linearGradient>
      </defs>
      {arcs.map((r, i) => (
        <path key={r} d={`M${64 - r} 84 A${r} ${r} 0 0 1 ${64 + r} 84`} fill="none" stroke="var(--text)" strokeOpacity={0.12 + i * 0.05} strokeWidth="1.4" />
      ))}
      <path d="M42 84 A22 22 0 0 1 86 84 Z" fill="url(#sunG)" opacity="0.92" />
      <path d={`M12 84 A52 52 0 0 1 ${64 - 52 * Math.cos(Math.PI * p)} ${84 - 52 * Math.sin(Math.PI * p)}`} fill="none" stroke="var(--text)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx={64 - 52 * Math.cos(Math.PI * p)} cy={84 - 52 * Math.sin(Math.PI * p)} r="3.4" fill="var(--text)" />
      <line x1="4" y1="84" x2="124" y2="84" stroke="var(--text)" strokeWidth="1.4" />
      <line x1="30" y1="94" x2="98" y2="94" stroke="var(--text)" strokeOpacity=".3" strokeWidth="1.2" />
    </svg>
  );
}
