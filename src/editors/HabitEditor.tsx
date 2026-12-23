// Gewohnheit anlegen / bearbeiten / löschen.
import { useState } from 'react';
import type { Habit, Schedule } from '../types.ts';
import { uid, useStore } from '../store.tsx';
import { useNav } from '../nav.tsx';
import { Field, Seg, Sheet, confirmAction, cssVar } from '../components/UI.tsx';
import { IconTrash } from '../components/Icons.tsx';
import { today, weekdayShort } from '../lib/dates.ts';
import { areaColor } from '../lib/stats.ts';
import { slug } from './GoalEditor.tsx';
import { nextOrder } from '../lib/db.ts';

export function scheduleText(s: Schedule): string {
  switch (s.type) {
    case 'daily':
      return 'täglich';
    case 'days':
      return s.days.length === 5 && s.days.every((d) => d <= 5) ? 'Mo–Fr' : s.days.map(weekdayShort).join(', ');
    case 'weekly':
      return `${s.times}× pro Woche`;
    case 'monthly':
      return `monatlich ab dem ${s.day}.`;
  }
}

type SType = Schedule['type'];

export function HabitEditor({ id, goalId }: { id?: string; goalId?: string }) {
  const { data, actions } = useStore();
  const nav = useNav();
  const existing = data.habits.find((h) => h.id === id);
  const goals = data.goals.filter((g) => !g.archived);
  const areas = data.areas.filter((a) => !a.archived);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [gId, setGId] = useState(existing?.goalId ?? goalId ?? '');
  const [aId, setAId] = useState(existing?.areaId ?? areas[0]?.id ?? '');
  const s0 = existing?.schedule ?? { type: 'daily' };
  const [type, setType] = useState<SType>(s0.type);
  const [days, setDays] = useState<number[]>(s0.type === 'days' ? s0.days : [1, 2, 3, 4, 5]);
  const [times, setTimes] = useState(s0.type === 'weekly' ? s0.times : 3);
  const [mday, setMday] = useState(s0.type === 'monthly' ? s0.day : 1);
  const [start, setStart] = useState(existing?.start ?? today());
  const [note, setNote] = useState(existing?.note ?? '');
  const [metricId, setMetricId] = useState(existing?.metricRef?.metricId ?? '');
  const [weekplan, setWeekplan] = useState(existing?.action === 'weekplan');

  const goal = goals.find((g) => g.id === gId);
  const color = areaColor(data, goal?.areaId ?? aId);

  function save() {
    if (!title.trim()) return actions.toast('Bitte einen Namen eingeben.');
    if (type === 'days' && !days.length) return actions.toast('Bitte mindestens einen Wochentag wählen.');
    const schedule: Schedule = type === 'daily' ? { type } : type === 'days' ? { type, days: [...days].sort() } : type === 'weekly' ? { type, times } : { type, day: mday };
    const h: Habit = {
      id: existing?.id ?? `${slug(title)}-${uid().slice(-4)}`,
      title: title.trim(),
      ...(gId ? { goalId: gId } : { areaId: aId }),
      schedule,
      start,
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(gId && metricId && goal?.metrics.some((m) => m.id === metricId) ? { metricRef: { goalId: gId, metricId } } : {}),
      ...(weekplan ? { action: 'weekplan' as const } : {}),
      order: existing?.order ?? nextOrder(data.habits),
    };
    actions.upsert('habits', h);
    actions.toast(existing ? 'Gewohnheit gespeichert' : 'Gewohnheit angelegt');
    nav.close();
  }

  function del() {
    if (!existing) return;
    if (!confirmAction(`Gewohnheit „${existing.title}“ und alle ihre Häkchen löschen? Das lässt sich nicht rückgängig machen.`)) return;
    actions.deleteHabit(existing);
    actions.toast('Gewohnheit gelöscht');
    nav.close();
  }

  return (
    <Sheet title={existing ? 'Gewohnheit bearbeiten' : 'Neue Gewohnheit'} onClose={nav.close}>
      <Field label="Name">
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. 30 min lesen" />
      </Field>
      <Field label="Gehört zu Ziel">
        <select className="select" value={gId} onChange={(e) => setGId(e.target.value)}>
          <option value="">– kein Ziel –</option>
          {goals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </Field>
      {!gId && (
        <Field label="Lebensbereich">
          <select className="select" value={aId} onChange={(e) => setAId(e.target.value)}>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      <div className="field">
        <span className="small muted">Wie oft?</span>
        <Seg<SType>
          value={type}
          onChange={setType}
          options={[
            ['daily', 'Täglich'],
            ['days', 'Tage'],
            ['weekly', 'x/Woche'],
            ['monthly', 'Monatl.'],
          ]}
        />
        {type === 'days' && (
          <div className="daypick" style={cssVar(color)}>
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <button key={d} className={days.includes(d) ? 'on' : ''} onClick={() => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]))}>
                {weekdayShort(d)}
              </button>
            ))}
          </div>
        )}
        {type === 'weekly' && (
          <div className="daypick" style={cssVar(color)}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button key={n} className={times === n ? 'on' : ''} onClick={() => setTimes(n)}>
                {n}×
              </button>
            ))}
          </div>
        )}
        {type === 'monthly' && (
          <label className="field">
            <span>Ab welchem Tag im Monat?</span>
            <input className="input" type="number" min={1} max={28} value={mday} onChange={(e) => setMday(Math.max(1, Math.min(28, Number(e.target.value) || 1)))} />
          </label>
        )}
        {type === 'weekly' && <p className="tiny muted">Die Tage legst du jeden Donnerstag in der Wochenplanung fest.</p>}
      </div>
      {goal && goal.metrics.length > 0 && (
        <Field label="Beim Abhaken Kennzahl eintragen">
          <select className="select" value={metricId} onChange={(e) => setMetricId(e.target.value)}>
            <option value="">– nein –</option>
            {goal.metrics.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} {m.kind === 'count' ? '(+1)' : '(Wert eingeben)'}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Startet am">
        <input className="input" type="date" value={start} onChange={(e) => setStart(e.target.value || today())} />
      </Field>
      <Field label="Notiz">
        <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <label className="item" style={{ padding: '0 0 14px', border: 0 }}>
        <input type="checkbox" checked={weekplan} onChange={(e) => setWeekplan(e.target.checked)} style={{ width: 22, height: 22 }} />
        <div className="grow">
          <div className="title">Öffnet die Wochenplanung</div>
          <div className="sub">Für die Donnerstags-Planung</div>
        </div>
      </label>
      <button className="btn primary block" onClick={save}>
        Speichern
      </button>
      {existing && (
        <>
          <div className="spacer" />
          <button className="btn danger block" onClick={del}>
            <IconTrash size={16} /> Gewohnheit löschen
          </button>
        </>
      )}
    </Sheet>
  );
}
