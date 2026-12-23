// Wochenplanung (donnerstags, wenn der Schichtplan da ist): Tage für Wochen-Gewohnheiten festlegen.
import { useState } from 'react';
import { useStore } from '../store.tsx';
import { useNav } from '../nav.tsx';
import { Seg, Sheet, cssVar } from '../components/UI.tsx';
import { addDays, formatShort, isoWeekday, today, weekKey, weekStart, weekdayShort } from '../lib/dates.ts';
import { areaColor, habitAreaId, isDone } from '../lib/stats.ts';

export function WeekPlan() {
  const { data, actions } = useStore();
  const nav = useNav();
  const t = today();
  const [which, setWhich] = useState<'this' | 'next'>(isoWeekday(t) >= 4 ? 'next' : 'this');
  const ws = which === 'this' ? weekStart(t) : addDays(weekStart(t), 7);
  const wk = weekKey(ws);
  const habits = data.habits.filter((h) => !h.archived && h.schedule.type === 'weekly');
  const [plans, setPlans] = useState<Record<string, number[]>>({});

  const get = (hid: string, week: string) => plans[`${hid}|${week}`] ?? data.habitPlans[`${hid}|${week}`] ?? [];
  const toggle = (hid: string, d: number) => {
    const cur = get(hid, wk);
    setPlans((p) => ({ ...p, [`${hid}|${wk}`]: cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort() }));
  };

  function save() {
    for (const [k, days] of Object.entries(plans)) {
      const [hid, week] = k.split('|');
      actions.setHabitPlan(hid, week, days);
    }
    const planner = data.habits.find((h) => !h.archived && h.action === 'weekplan');
    if (planner && !isDone(data.habitLogs, planner, t) && planner.start <= t) actions.toggleHabit(planner, t);
    actions.toast('Woche geplant');
    nav.close();
  }

  return (
    <Sheet title="Woche planen" onClose={nav.close}>
      <Seg<'this' | 'next'>
        value={which}
        onChange={setWhich}
        options={[
          ['this', 'Diese Woche'],
          ['next', 'Nächste Woche'],
        ]}
      />
      <p className="muted small" style={{ marginTop: -6 }}>
        {formatShort(ws)} – {formatShort(addDays(ws, 6))} · Schau in deinen Schichtplan und tippe die Tage an. Die Einheiten erscheinen dann genau an diesen Tagen in „Heute“.
      </p>
      {habits.length === 0 && <p className="muted">Keine Gewohnheiten mit „x pro Woche“.</p>}
      {habits.map((h) => {
        const sel = get(h.id, wk);
        const need = h.schedule.type === 'weekly' ? h.schedule.times : 0;
        const color = areaColor(data, habitAreaId(h, data.goals));
        return (
          <div className="card" key={h.id} style={{ marginBottom: 10 }}>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <div>
                <div className="title">{h.title}</div>
                {h.note && <div className="tiny muted">{h.note}</div>}
              </div>
              <span className="pill-count" style={{ color: sel.length >= need ? 'var(--ok)' : undefined }}>
                {sel.length}/{need}
              </span>
            </div>
            <div className="daypick" style={cssVar(color)}>
              {[1, 2, 3, 4, 5, 6, 7].map((d) => {
                const date = addDays(ws, d - 1);
                const past = date < t;
                return (
                  <button key={d} className={`${sel.includes(d) ? 'on' : ''} ${past ? 'past' : ''}`} disabled={past} onClick={() => toggle(h.id, d)} aria-pressed={sel.includes(d)}>
                    {weekdayShort(d)}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      <button className="btn primary block" onClick={save}>
        Plan speichern
      </button>
    </Sheet>
  );
}
