// Übersicht „Mein 2027“: Leitsatz, 4 Kennzahlen, Lebensrad, Big Three.
import { useState } from 'react';
import { useStore } from '../store.tsx';
import { useNav } from '../nav.tsx';
import { Radar, YearArc } from '../components/Charts.tsx';
import { GoalCard } from '../components/GoalCard.tsx';
import { Sheet } from '../components/UI.tsx';
import { daysBetween, formatDate, today } from '../lib/dates.ts';
import { goalProgress, pct, weekRate } from '../lib/stats.ts';

export function Uebersicht() {
  const { data, actions } = useStore();
  const nav = useNav();
  const [edit, setEdit] = useState(false);
  const [leitsatz, setLeitsatz] = useState(data.settings.leitsatz);

  const t = today();
  const yearProgress = Math.max(0, Math.min(1, daysBetween('2027-01-01', t) / 365));
  const goals = data.goals.filter((g) => !g.archived);
  const avg = goals.length ? goals.reduce((s, g) => s + goalProgress(data, g), 0) / goals.length : 0;
  const ms = data.milestones.filter((m) => !m.archived);
  const wr = weekRate(data, t);
  const areas = data.areas.filter((a) => !a.archived);
  const wheel = [...data.wheel].sort((a, b) => a.date.localeCompare(b.date));
  const last = wheel[wheel.length - 1];
  const first = wheel.length > 1 ? wheel[0] : undefined;

  return (
    <div className="screen">
      <div className="hero">
        <YearArc progress={yearProgress} />
        <div className="eyebrow" style={{ paddingTop: 10 }}>
          {t < '2027-01-01' ? `Noch ${daysBetween(t, '2027-01-01')} Tage bis 2027` : t <= '2027-12-31' ? `Tag ${daysBetween('2027-01-01', t) + 1} von 365` : 'Jahresrückblick'}
        </div>
        <h1 style={{ fontSize: 58 }}>Mein 2027</h1>
        <button className="leitsatz" onClick={() => setEdit(true)}>
          {data.settings.leitsatz || 'Tippe hier, um deinen Leitsatz festzulegen.'}
        </button>
      </div>

      <div className="kpis">
        <div className="kpi">
          <div className="num">{goals.length}</div>
          <div className="lbl">Ziele · {goals.filter((g) => g.bigThree).length} Big Three</div>
        </div>
        <div className="kpi">
          <div className="num">{pct(avg)}</div>
          <div className="lbl">Ø Zielfortschritt</div>
        </div>
        <div className="kpi">
          <div className="num">{pct(wr.rate)}</div>
          <div className="lbl">Wochenquote Gewohnheiten</div>
        </div>
        <div className="kpi">
          <div className="num">
            {ms.filter((m) => m.done).length}
            <span className="muted" style={{ fontSize: 20 }}>
              /{ms.length}
            </span>
          </div>
          <div className="lbl">Meilensteine erreicht</div>
        </div>
      </div>

      <h2>Mein Leben gerade</h2>
      <div className="card">
        {last && areas.length >= 3 ? (
          <>
            <Radar
              areas={areas}
              series={[{ ratings: last.ratings, label: 'Aktuell' }, ...(first && first.id !== last.id ? [{ ratings: first.ratings, label: 'Start', dashed: true }] : [])]}
            />
            <div className="legend">
              <span>
                <svg width="18" height="6">
                  <line x1="0" y1="3" x2="18" y2="3" stroke="var(--text)" strokeWidth="2" />
                </svg>
                {formatDate(last.date)}
              </span>
              {first && first.id !== last.id && (
                <span>
                  <svg width="18" height="6">
                    <line x1="0" y1="3" x2="18" y2="3" stroke="var(--faint)" strokeWidth="1.5" strokeDasharray="3 3" />
                  </svg>
                  Start {formatDate(first.date)}
                </span>
              )}
            </div>
            <button className="btn block" style={{ marginTop: 12 }} onClick={() => nav.openMehr('rueckblick')}>
              Lebensrad neu bewerten
            </button>
          </>
        ) : (
          <div className="empty">
            <div className="serif">Noch keine Bewertung</div>
            <button className="btn" style={{ marginTop: 10 }} onClick={() => nav.openMehr('rueckblick')}>
              Lebensrad bewerten
            </button>
          </div>
        )}
      </div>

      {goals.some((g) => g.bigThree) && (
        <>
          <h2>Big Three</h2>
          <div className="goal-grid">
            {goals
              .filter((g) => g.bigThree)
              .map((g) => (
                <GoalCard key={g.id} data={data} goal={g} onOpen={() => nav.open({ kind: 'goal', id: g.id })} />
              ))}
          </div>
        </>
      )}

      {edit && (
        <Sheet title="Leitsatz" onClose={() => setEdit(false)}>
          <p className="muted small" style={{ marginTop: 0 }}>
            Ein Satz in deinen eigenen Worten – kein Spruch.
          </p>
          <textarea className="textarea" value={leitsatz} maxLength={140} onChange={(e) => setLeitsatz(e.target.value)} />
          <div className="spacer" />
          <button
            className="btn primary block"
            onClick={() => {
              actions.updateSettings({ leitsatz: leitsatz.trim() });
              setEdit(false);
            }}
          >
            Speichern
          </button>
        </Sheet>
      )}
    </div>
  );
}
