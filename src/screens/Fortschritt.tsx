// Fortschritt: Gewohnheiten (12-Wochen-Raster mit Streaks) und Kennzahlen/Wochenquote.
import { useState, type ReactElement } from 'react';
import type { Habit } from '../types.ts';
import { useStore } from '../store.tsx';
import { useNav } from '../nav.tsx';
import { Empty, Seg, cssVar } from '../components/UI.tsx';
import { LineChart, Sparkline } from '../components/Charts.tsx';
import { IconFlame, IconPlus } from '../components/Icons.tsx';
import { addDays, today, weekNumber, weekStart, weekdayShort } from '../lib/dates.ts';
import { areaColor, fmtNum, goalProgress, habitAreaId, isDone, isScheduledDay, lastWeeks, metricState, pct, streak } from '../lib/stats.ts';
import { scheduleText } from '../editors/HabitEditor.tsx';

type View = 'gewohnheiten' | 'fortschritt';

export function Fortschritt() {
  const [view, setView] = useState<View>('gewohnheiten');
  const nav = useNav();
  return (
    <div className="screen">
      <div className="topbar">
        <span className="eyebrow">Letzte 12 Wochen</span>
        {view === 'gewohnheiten' && (
          <button className="btn primary small" onClick={() => nav.open({ kind: 'habitEdit' })}>
            <IconPlus size={16} /> Gewohnheit
          </button>
        )}
      </div>
      <h1>{view === 'gewohnheiten' ? 'Gewohnheiten' : 'Fortschritt'}</h1>
      <Seg<View>
        value={view}
        onChange={setView}
        options={[
          ['gewohnheiten', 'Gewohnheiten'],
          ['fortschritt', 'Kennzahlen'],
        ]}
      />
      {view === 'gewohnheiten' ? <Habits /> : <Progress />}
    </div>
  );
}

function Habits() {
  const { data } = useStore();
  const nav = useNav();
  const habits = data.habits.filter((h) => !h.archived);
  if (!habits.length)
    return (
      <Empty title="Noch keine Gewohnheiten">
        <p>Tippe oben auf „Gewohnheit“.</p>
      </Empty>
    );
  return (
    <div className="stack">
      {habits.map((h) => (
        <button key={h.id} className="card tap" onClick={() => nav.open({ kind: 'habitEdit', id: h.id })}>
          <HabitGrid habit={h} />
        </button>
      ))}
    </div>
  );
}

export function HabitGrid({ habit }: { habit: Habit }) {
  const { data } = useStore();
  const t = today();
  const color = areaColor(data, habitAreaId(habit, data.goals));
  const st = streak(data, habit, t);
  const first = addDays(weekStart(t), -7 * 11);
  let doneN = 0;
  const cells: ReactElement[] = [];
  for (let wd = 1; wd <= 7; wd++) {
    cells.push(
      <div key={`l${wd}`} className="wd">
        {wd % 2 === 1 ? weekdayShort(wd) : ''}
      </div>,
    );
    for (let w = 0; w < 12; w++) {
      const d = addDays(first, w * 7 + wd - 1);
      const done = isDone(data.habitLogs, habit, d);
      if (done) doneN++;
      const cls = d > t ? 'future' : done ? 'done' : isScheduledDay(habit, d, data.habitPlans) ? 'sched' : '';
      cells.push(<div key={d} className={`cell ${cls} ${d === t ? 'today' : ''}`} title={d} />);
    }
  }
  return (
    <>
      <div className="row-between">
        <div style={{ minWidth: 0 }}>
          <div className="title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="dot" style={cssVar(color)} /> {habit.title}
          </div>
          <div className="tiny muted" style={{ marginTop: 2 }}>
            {scheduleText(habit.schedule)} · {doneN}× in 12 Wochen
          </div>
        </div>
        <div style={{ textAlign: 'right', flex: 'none' }}>
          <div className="serif" style={{ fontSize: 26, lineHeight: 1, display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
            <IconFlame size={16} /> {st.current}
          </div>
          <div className="tiny muted">{st.unit} in Folge</div>
        </div>
      </div>
      <div className="grid12" style={cssVar(color)}>
        {cells}
      </div>
    </>
  );
}

function Progress() {
  const { data } = useStore();
  const nav = useNav();
  const t = today();
  const weeks = lastWeeks(data, 12, t);
  const cur = weeks[weeks.length - 1];
  const withRate = weeks.filter((w) => w.rate != null);
  const avg = withRate.length ? withRate.reduce((s, w) => s + (w.rate ?? 0), 0) / withRate.length : null;
  const habits = data.habits.filter((h) => !h.archived);
  const best = habits.map((h) => ({ h, s: streak(data, h, t) })).sort((a, b) => b.s.current - a.s.current)[0];
  const goals = data.goals.filter((g) => !g.archived);
  const ms = data.milestones.filter((m) => !m.archived);

  return (
    <>
      <div className="kpis">
        <div className="kpi">
          <div className="num">{pct(cur?.rate)}</div>
          <div className="lbl">Quote diese Woche</div>
        </div>
        <div className="kpi">
          <div className="num">{pct(avg)}</div>
          <div className="lbl">Ø 12 Wochen</div>
        </div>
        <div className="kpi">
          <div className="num">{best ? best.s.current : 0}</div>
          <div className="lbl">Bester Streak{best && best.s.current > 0 ? ` · ${best.h.title}` : ''}</div>
        </div>
        <div className="kpi">
          <div className="num">
            {ms.filter((m) => m.done).length}
            <span className="muted" style={{ fontSize: 20 }}>
              /{ms.length}
            </span>
          </div>
          <div className="lbl">Meilensteine</div>
        </div>
      </div>

      <h2>Wochenquote</h2>
      <div className="card">
        <LineChart points={weeks.map((w) => ({ label: String(weekNumber(w.start)), value: w.rate }))} />
        <p className="tiny muted" style={{ margin: '6px 0 0' }}>
          Anteil erledigter Gewohnheiten pro Kalenderwoche. Wochen ohne fällige Gewohnheiten bleiben leer.
        </p>
      </div>

      <h2>Kennzahlen</h2>
      {goals.length === 0 && <p className="muted">Noch keine Ziele.</p>}
      <div className="stack">
        {goals.map((g) => {
          const color = areaColor(data, g.areaId);
          return (
            <button key={g.id} className="card tap" onClick={() => nav.open({ kind: 'goal', id: g.id })}>
              <div className="row-between">
                <span className="eyebrow" style={{ color }}>
                  {data.areas.find((a) => a.id === g.areaId)?.name}
                </span>
                <span className="pill-count">{pct(goalProgress(data, g))}</span>
              </div>
              <div className="card-title" style={{ fontSize: 20 }}>
                {g.title}
              </div>
              {g.metrics.map((m) => {
                const st = metricState(g, m, data.metricLogs);
                const vals = st.logs.map((l) => l.value);
                return (
                  <div key={m.id} style={{ marginTop: 6 }}>
                    <div className="row-between small">
                      <span className="muted">{m.label}</span>
                      <span>
                        {fmtNum(st.current, m.unit)} <span className="muted">→ {fmtNum(st.target, m.unit)}</span>
                      </span>
                    </div>
                    {vals.length > 1 && <Sparkline values={vals} color={color} target={st.target} />}
                  </div>
                );
              })}
            </button>
          );
        })}
      </div>
    </>
  );
}
