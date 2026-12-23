// Rückblick: kurze Wochen- und Monatsreflexion, Lebensrad neu bewerten und vergleichen.
import { useEffect, useState } from 'react';
import type { Review, WheelRating } from '../types.ts';
import { useStore } from '../store.tsx';
import { Field, Seg, cssVar } from '../components/UI.tsx';
import { Radar } from '../components/Charts.tsx';
import { IconBack, IconNext } from '../components/Icons.tsx';
import { addDays, formatDate, formatMonth, formatShort, monthKey, today, weekKey, weekNumber, weekStart } from '../lib/dates.ts';
import { pct, weekRate } from '../lib/stats.ts';

type View = 'week' | 'month' | 'wheel';

export function Rueckblick() {
  const [view, setView] = useState<View>('week');
  return (
    <>
      <h1>Rückblick</h1>
      <Seg<View>
        value={view}
        onChange={setView}
        options={[
          ['week', 'Woche'],
          ['month', 'Monat'],
          ['wheel', 'Lebensrad'],
        ]}
      />
      {view === 'wheel' ? <Wheel /> : <Reflection type={view} />}
    </>
  );
}

function Reflection({ type }: { type: 'week' | 'month' }) {
  const { data, actions } = useStore();
  const [anchor, setAnchor] = useState(today());
  const period = type === 'week' ? weekKey(anchor) : monthKey(anchor);
  const id = `${type}:${period}`;
  const existing = data.reviews.find((r) => r.id === id);
  const [good, setGood] = useState('');
  const [hard, setHard] = useState('');
  const [next, setNext] = useState('');
  useEffect(() => {
    setGood(existing?.good ?? '');
    setHard(existing?.hard ?? '');
    setNext(existing?.next ?? '');
    // nur beim Periodenwechsel neu laden
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const move = (dir: number) => {
    if (type === 'week') setAnchor(addDays(weekStart(anchor), 7 * dir));
    else {
      const [y, m] = anchor.split('-').map(Number);
      const d = new Date(y, m - 1 + dir, 1, 12);
      setAnchor(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`);
    }
  };

  // Zahlen zur Periode
  let label = '';
  let stats: [string, string][] = [];
  if (type === 'week') {
    const ws = weekStart(anchor);
    const wr = weekRate(data, ws);
    label = `KW ${weekNumber(ws)} · ${formatShort(ws)} – ${formatShort(addDays(ws, 6))}`;
    const tasks = data.tasks.filter((t) => t.date >= ws && t.date <= addDays(ws, 6));
    stats = [
      ['Wochenquote', pct(wr.rate)],
      ['Gewohnheiten', `${wr.done}/${wr.expected}`],
      ['Aufgaben', `${tasks.filter((t) => t.done).length}/${tasks.length}`],
    ];
  } else {
    const mk = monthKey(anchor);
    label = formatMonth(mk);
    const logs = Object.keys(data.habitLogs).filter((k) => k.split('|')[1]?.startsWith(mk)).length;
    const msDone = data.milestones.filter((m) => m.doneAt?.startsWith(mk)).length;
    const photos = data.photos.filter((p) => p.kind === 'diary' && p.date.startsWith(mk)).length;
    stats = [
      ['Häkchen', String(logs)],
      ['Meilensteine', String(msDone)],
      ['Tagebuch-Fotos', String(photos)],
    ];
  }

  function save() {
    const r: Review = { id, type, period, good: good.trim(), hard: hard.trim(), next: next.trim(), updatedAt: new Date().toISOString() };
    actions.upsert('reviews', r);
    actions.toast('Reflexion gespeichert');
  }

  const past = data.reviews.filter((r) => r.type === type && r.id !== id).sort((a, b) => b.period.localeCompare(a.period));

  return (
    <>
      <div className="row-between" style={{ marginBottom: 12 }}>
        <button className="icon-btn" aria-label="Zurück" onClick={() => move(-1)}>
          <IconBack />
        </button>
        <div className="serif center" style={{ fontSize: 22 }}>
          {label}
        </div>
        <button className="icon-btn" aria-label="Weiter" onClick={() => move(1)}>
          <IconNext />
        </button>
      </div>
      <div className="grid3" style={{ marginBottom: 16 }}>
        {stats.map(([k, v]) => (
          <div className="kpi" key={k} style={{ padding: 10 }}>
            <div className="num" style={{ fontSize: 26 }}>
              {v}
            </div>
            <div className="lbl">{k}</div>
          </div>
        ))}
      </div>
      <Field label="Was lief gut?">
        <textarea className="textarea" value={good} onChange={(e) => setGood(e.target.value)} />
      </Field>
      <Field label="Was war schwer – und warum?">
        <textarea className="textarea" value={hard} onChange={(e) => setHard(e.target.value)} />
      </Field>
      <Field label={type === 'week' ? 'Was mache ich nächste Woche anders?' : 'Was ändere ich nächsten Monat?'}>
        <textarea className="textarea" value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <button className="btn primary block" onClick={save}>
        {existing ? 'Aktualisieren' : 'Speichern'}
      </button>

      {past.length > 0 && (
        <>
          <h2>Frühere Einträge</h2>
          <div className="stack">
            {past.slice(0, 20).map((r) => (
              <details key={r.id} className="card">
                <summary className="title">{type === 'week' ? `KW ${Number(r.period.split('-W')[1])} / ${r.period.slice(0, 4)}` : formatMonth(r.period)}</summary>
                <div className="small" style={{ marginTop: 8 }}>
                  <p>
                    <b>Gut:</b> {r.good || '–'}
                  </p>
                  <p>
                    <b>Schwer:</b> {r.hard || '–'}
                  </p>
                  <p style={{ marginBottom: 0 }}>
                    <b>Anders:</b> {r.next || '–'}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function Wheel() {
  const { data, actions } = useStore();
  const areas = data.areas.filter((a) => !a.archived);
  const sorted = [...data.wheel].sort((a, b) => a.date.localeCompare(b.date));
  const last = sorted[sorted.length - 1];
  const [ratings, setRatings] = useState<Record<string, number>>(() => Object.fromEntries(areas.map((a) => [a.id, last?.ratings[a.id] ?? 5])));
  const [cmpId, setCmpId] = useState<string>(sorted.length > 1 ? sorted[sorted.length - 2].id : sorted[0]?.id ?? '');
  const cmp = sorted.find((w) => w.id === cmpId);

  function save() {
    const t = today();
    const w: WheelRating = { id: `wheel-${t}`, date: t, ratings };
    actions.upsert('wheel', w);
    actions.toast('Lebensrad gespeichert');
  }

  return (
    <>
      <p className="muted small" style={{ marginTop: -4 }}>
        Wie zufrieden bist du heute mit jedem Bereich? 1 = gar nicht, 10 = vollkommen. Am besten einmal im Monat.
      </p>
      <div className="card">
        {areas.map((a) => (
          <div key={a.id} style={{ marginBottom: 6 }}>
            <div className="row-between small">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <span className="dot" style={cssVar(a.color)} /> {a.name}
              </span>
              <b style={{ fontVariantNumeric: 'tabular-nums' }}>{ratings[a.id]}</b>
            </div>
            <input type="range" min={1} max={10} step={1} value={ratings[a.id]} style={{ ...cssVar(a.color), ['--p' as string]: `${((ratings[a.id] - 1) / 9) * 100}%` }} onChange={(e) => setRatings((r) => ({ ...r, [a.id]: Number(e.target.value) }))} aria-label={a.name} />
          </div>
        ))}
        <button className="btn primary block" onClick={save}>
          Bewertung für heute speichern
        </button>
      </div>

      {sorted.length > 0 && (
        <>
          <h2>Vergleich</h2>
          <Field label="Vergleichen mit">
            <select className="select" value={cmpId} onChange={(e) => setCmpId(e.target.value)}>
              {sorted.map((w) => (
                <option key={w.id} value={w.id}>
                  {formatDate(w.date)}
                </option>
              ))}
            </select>
          </Field>
          <div className="card">
            <Radar areas={areas} series={[{ ratings, label: 'Jetzt' }, ...(cmp ? [{ ratings: cmp.ratings, label: 'Früher', dashed: true }] : [])]} />
            <table className="cmp">
              <thead>
                <tr>
                  <th>Bereich</th>
                  <th className="num">{cmp ? formatShort(cmp.date) : '–'}</th>
                  <th className="num">Jetzt</th>
                  <th className="num">±</th>
                </tr>
              </thead>
              <tbody>
                {areas.map((a) => {
                  const before = cmp?.ratings[a.id];
                  const d = before != null ? ratings[a.id] - before : null;
                  return (
                    <tr key={a.id}>
                      <td>
                        <span className="dot" style={cssVar(a.color)} /> {a.name}
                      </td>
                      <td className="num">{before ?? '–'}</td>
                      <td className="num">{ratings[a.id]}</td>
                      <td className={`num ${d && d > 0 ? 'up' : d && d < 0 ? 'down' : ''}`}>{d == null ? '–' : d > 0 ? `+${d}` : d}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
