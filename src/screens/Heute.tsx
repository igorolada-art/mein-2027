// Heute: Datum, Erinnerungen, Gewohnheiten, Aufgaben, Notiz, Foto – Check-in in unter 60 Sekunden.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Habit } from '../types.ts';
import { uid, useStore } from '../store.tsx';
import { useNav } from '../nav.tsx';
import { addDays, daysBetween, formatLong, isoWeekday, today } from '../lib/dates.ts';
import { areaColor, habitAreaId, isDone, metricState, monthCount, plannedDays, showOnDay, streak, weekCount } from '../lib/stats.ts';
import { Check, Sheet, cssVar } from '../components/UI.tsx';
import { Ring } from '../components/Charts.tsx';
import { IconBack, IconFlame, IconNext, IconPlus, IconTrash } from '../components/Icons.tsx';
import { PhotoForm, PhotoImg } from '../components/Photos.tsx';

export function Heute() {
  const { data, actions } = useStore();
  const nav = useNav();
  const [date, setDate] = useState(today());
  const [metricFor, setMetricFor] = useState<string | null>(null);
  const [metricVal, setMetricVal] = useState('');
  const [newTask, setNewTask] = useState('');
  const [photoOpen, setPhotoOpen] = useState(false);
  const isToday = date === today();

  const visible = useMemo(() => data.habits.filter((h) => showOnDay(data, h, date)), [data, date]);
  // Monatliche Gewohnheiten haben den ganzen Monat Zeit → eigener Abschnitt, zählen nicht in den Tagesring
  const habits = visible.filter((h) => h.schedule.type !== 'monthly');
  const monthly = visible.filter((h) => h.schedule.type === 'monthly');
  const doneCount = habits.filter((h) => isDone(data.habitLogs, h, date)).length;
  const tasks = data.tasks.filter((t) => t.date === date);
  const openSteps = isToday ? data.goals.filter((g) => !g.archived && g.firstStep && !g.firstStepDone) : [];
  const total = habits.length + tasks.length;
  const done = doneCount + tasks.filter((t) => t.done).length;
  const diary = data.photos.find((p) => p.kind === 'diary' && p.date === date);

  const starts = data.habits.filter((h) => !h.archived).map((h) => h.start).sort();
  const planStart = starts[0];
  const beforeStart = planStart && date < planStart;

  function tapHabit(h: Habit) {
    if (h.action === 'weekplan' && !isDone(data.habitLogs, h, date)) {
      nav.open({ kind: 'weekPlan' });
      return;
    }
    const ref = h.metricRef;
    const goal = ref && data.goals.find((g) => g.id === ref.goalId);
    const metric = goal?.metrics.find((m) => m.id === ref?.metricId);
    if (metric && metric.kind === 'value' && !isDone(data.habitLogs, h, date)) {
      setMetricFor(h.id);
      const cur = goal && metricState(goal, metric, data.metricLogs).current;
      setMetricVal(cur != null ? String(cur) : '');
      return;
    }
    actions.toggleHabit(h, date);
  }

  function saveMetric(h: Habit) {
    const v = Number(metricVal.replace(',', '.'));
    if (!metricVal.trim() || Number.isNaN(v)) {
      actions.toast('Bitte eine Zahl eingeben.');
      return;
    }
    actions.toggleHabit(h, date, v);
    setMetricFor(null);
  }

  function habitSub(h: Habit): string {
    const parts: string[] = [];
    const s = h.schedule;
    if (s.type === 'weekly') {
      const plan = plannedDays(data.habitPlans, h, date);
      parts.push(`${weekCount(data.habitLogs, h, date)}/${s.times} diese Woche${plan?.length ? '' : ' · nicht geplant'}`);
    }
    if (s.type === 'monthly') parts.push(monthCount(data.habitLogs, h, date) ? 'diesen Monat erledigt' : 'diesen Monat');
    if (h.metricRef) {
      const g = data.goals.find((x) => x.id === h.metricRef!.goalId);
      const m = g?.metrics.find((x) => x.id === h.metricRef!.metricId);
      if (g && m) {
        const st = metricState(g, m, data.metricLogs);
        if (m.kind === 'count') parts.push(`${st.current ?? 0}/${st.target ?? '?'} ${m.label}`);
        else if (st.current != null) parts.push(`zuletzt ${st.current.toLocaleString('de-DE')} ${m.unit}`);
      }
    }
    const ig = data.goals.find((x) => x.id === (h.metricRef?.goalId ?? h.goalId));
    if (s.type === 'monthly' && ig?.ideas?.length) parts.push(`Idee: ${ig.ideas[(Number(date.slice(5, 7)) - 1) % ig.ideas.length]}`);
    if (h.action === 'weekplan') parts.push('Antippen zum Planen');
    return parts.join(' · ');
  }

  function addTask() {
    const t = newTask.trim();
    if (!t) return;
    actions.upsert('tasks', { id: uid('t'), date, title: t, done: false });
    setNewTask('');
  }

  const renderHabit = (h: Habit) => {

            const on = isDone(data.habitLogs, h, date);
            const color = areaColor(data, habitAreaId(h, data.goals));
            const st = streak(data, h, date);
            return (
              <div key={h.id}>
                <button className={`item ${on ? 'done' : ''}`} onClick={() => tapHabit(h)}>
                  <Check on={on} color={color} />
                  <div className="grow">
                    <div className="title">{h.title}</div>
                    {habitSub(h) && <div className="sub">{habitSub(h)}</div>}
                  </div>
                  {st.current > 1 && (
                    <span className="pill-count" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }} title={`${st.current} ${st.unit} in Folge`}>
                      <IconFlame /> {st.current}
                    </span>
                  )}
                </button>
                {metricFor === h.id && (
                  <div className="metric-input">
                    <input
                      className="input inline"
                      inputMode="decimal"
                      autoFocus
                      value={metricVal}
                      onChange={(e) => setMetricVal(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveMetric(h)}
                      aria-label="Messwert"
                    />
                    <span className="muted small">{data.goals.find((g) => g.id === h.metricRef?.goalId)?.metrics.find((m) => m.id === h.metricRef?.metricId)?.unit}</span>
                    <button className="btn primary small" onClick={() => saveMetric(h)}>
                      OK
                    </button>
                    <button className="btn small" onClick={() => setMetricFor(null)}>
                      Abbrechen
                    </button>
                  </div>
                )}
              </div>
            );
  };

  return (
    <div className="screen">
      <div className="topbar">
        <div className="day-nav">
          <button className="icon-btn" aria-label="Vorheriger Tag" onClick={() => setDate(addDays(date, -1))}>
            <IconBack />
          </button>
          <button className="icon-btn" aria-label="Nächster Tag" onClick={() => setDate(addDays(date, 1))}>
            <IconNext />
          </button>
          {!isToday && (
            <button className="btn small" onClick={() => setDate(today())}>
              Heute
            </button>
          )}
        </div>
        {total > 0 && <Ring value={done / total} label={`${done} von ${total} erledigt`} />}
      </div>

      <div className="eyebrow">{isToday ? 'Heute' : daysBetween(today(), date) === -1 ? 'Gestern' : daysBetween(today(), date) === 1 ? 'Morgen' : 'Tag'}</div>
      <h1 style={{ fontSize: 40 }}>{formatLong(date)}</h1>

      {beforeStart && (
        <div className="card notice" style={{ marginTop: 16 }}>
          <div className="eyebrow">Vorbereitung</div>
          <p style={{ margin: '6px 0 0' }}>
            Dein Plan startet in {daysBetween(date, planStart!)} {daysBetween(date, planStart!) === 1 ? 'Tag' : 'Tagen'}. Bis dahin: die ersten Schritte – jeder dauert höchstens 15 Minuten.
          </p>
        </div>
      )}

      {isToday && nav.exportDue && (
        <div className="card notice" style={{ marginTop: 16 }}>
          <div className="eyebrow">Datensicherung</div>
          <p style={{ margin: '6px 0 10px' }}>Seit über einem Monat keine Sicherung. Deine Daten liegen nur auf diesem iPhone.</p>
          <div className="btn-row">
            <button className="btn primary small" onClick={() => nav.openMehr('daten')}>
              Jetzt sichern
            </button>
            <button className="btn small" onClick={() => actions.updateSettings({ exportSnoozeUntil: addDays(today(), 7) })}>
              In 7 Tagen
            </button>
          </div>
        </div>
      )}

      {openSteps.length > 0 && (
        <>
          <div className="section-title">
            <h3>Erste Schritte</h3>
            <span className="pill-count">je ≤ 15 min</span>
          </div>
          <div className="list">
            {openSteps.map((g) => (
              <button key={g.id} className="item" onClick={() => actions.upsert('goals', { ...g, firstStepDone: true })}>
                <Check on={false} color={areaColor(data, g.areaId)} />
                <div className="grow">
                  <div className="title">{g.firstStep}</div>
                  <div className="sub">{g.title}</div>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="section-title">
        <h3>Gewohnheiten</h3>
        <span className="pill-count">
          {doneCount}/{habits.length}
        </span>
      </div>
      {habits.length === 0 ? (
        <div className="card muted small">{beforeStart ? 'Ab dem Planstart erscheinen hier deine täglichen Gewohnheiten.' : 'Für diesen Tag ist nichts geplant.'}</div>
      ) : (
        <div className="list">
          {habits.map(renderHabit)}
        </div>
      )}

      {monthly.length > 0 && (
        <>
          <div className="section-title">
            <h3>Diesen Monat</h3>
            <span className="pill-count">
              {monthly.filter((h) => isDone(data.habitLogs, h, date)).length}/{monthly.length}
            </span>
          </div>
          <div className="list">{monthly.map(renderHabit)}</div>
        </>
      )}

      <div className="section-title">
        <h3>Aufgaben</h3>
        <span className="pill-count">
          {tasks.filter((t) => t.done).length}/{tasks.length}
        </span>
      </div>
      <div className="list">
        {tasks.map((t) => (
          <div key={t.id} className={`item ${t.done ? 'done' : ''}`}>
            <Check square on={t.done} onClick={() => actions.upsert('tasks', { ...t, done: !t.done })} label={t.title} />
            <div className="grow title" onClick={() => actions.upsert('tasks', { ...t, done: !t.done })}>
              {t.title}
            </div>
            <button className="icon-btn" style={{ width: 36, height: 36, border: 0, background: 'none' }} aria-label="Aufgabe löschen" onClick={() => actions.remove('tasks', t.id)}>
              <IconTrash size={16} />
            </button>
          </div>
        ))}
        <div className="add-row" style={tasks.length ? undefined : { borderTop: 0 }}>
          <input className="input" placeholder="Neue Aufgabe …" value={newTask} onChange={(e) => setNewTask(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTask()} enterKeyHint="done" />
          <button className="icon-btn" aria-label="Aufgabe hinzufügen" onClick={addTask}>
            <IconPlus />
          </button>
        </div>
      </div>

      <div className="section-title">
        <h3>Notiz des Tages</h3>
      </div>
      <NoteBox key={date} date={date} />

      <div className="section-title">
        <h3>Foto des Tages</h3>
      </div>
      {diary ? (
        <button className="ph" onClick={() => setPhotoOpen(true)}>
          <PhotoImg photo={diary} />
          {diary.caption && <div className="cap">{diary.caption}</div>}
        </button>
      ) : (
        <button className="btn block" onClick={() => setPhotoOpen(true)}>
          Foto + 1 Satz hinzufügen
        </button>
      )}

      {photoOpen && (
        <Sheet title="Foto des Tages" onClose={() => setPhotoOpen(false)}>
          <PhotoForm kind="diary" date={date} existing={diary} onDone={() => setPhotoOpen(false)} />
        </Sheet>
      )}
      <div className="spacer" />
      {isoWeekday(date) === 4 && <WeekPlanHint />}
    </div>
  );
}

function NoteBox({ date }: { date: string }) {
  const { data, actions } = useStore();
  const [text, setText] = useState(data.notes[date] ?? '');
  const timer = useRef<number>(0);
  const latest = useRef(text);
  latest.current = text;
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      if ((data.notes[date] ?? '') !== latest.current) actions.setNote(date, latest.current);
    },
    [date],
  );
  return (
    <textarea
      className="textarea"
      placeholder="Was war heute wichtig?"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        window.clearTimeout(timer.current);
        const v = e.target.value;
        timer.current = window.setTimeout(() => actions.setNote(date, v), 600);
      }}
      onBlur={() => actions.setNote(date, text)}
    />
  );
}

function WeekPlanHint() {
  const nav = useNav();
  const { data } = useStore();
  const hasWeekly = data.habits.some((h) => !h.archived && h.schedule.type === 'weekly');
  if (!hasWeekly) return null;
  return (
    <div className="card" style={cssVar()}>
      <div className="row-between">
        <div>
          <div className="eyebrow">Donnerstag</div>
          <div className="small muted">Schichtplan da? Termine für nächste Woche festlegen.</div>
        </div>
        <button className="btn small primary" onClick={() => nav.open({ kind: 'weekPlan' })}>
          Woche planen
        </button>
      </div>
    </div>
  );
}
