// Ziel-Details: Kennzahlen eintragen, Verlauf, Meilensteine, Gewohnheiten, Ideen.
import { useState } from 'react';
import type { Goal, Metric } from '../types.ts';
import { useStore } from '../store.tsx';
import { useNav } from '../nav.tsx';
import { Check, Sheet, confirmAction, cssVar } from '../components/UI.tsx';
import { GoalVisual } from '../components/GoalCard.tsx';
import { Sparkline } from '../components/Charts.tsx';
import { IconEdit, IconPlus, IconTrash } from '../components/Icons.tsx';
import { areaColor, fmtNum, goalProgress, metricState, pct, streak } from '../lib/stats.ts';
import { formatDate, formatShort, today } from '../lib/dates.ts';
import { scheduleText } from './HabitEditor.tsx';

export function GoalDetail({ id }: { id: string }) {
  const { data, actions } = useStore();
  const nav = useNav();
  const goal = data.goals.find((g) => g.id === id);
  const [idea, setIdea] = useState('');
  if (!goal) return null;
  const color = areaColor(data, goal.areaId);
  const area = data.areas.find((a) => a.id === goal.areaId);
  const ms = data.milestones.filter((m) => m.goalId === goal.id && !m.archived).sort((a, b) => a.due.localeCompare(b.due));
  const habits = data.habits.filter((h) => !h.archived && (h.goalId === goal.id || h.metricRef?.goalId === goal.id));

  function del() {
    if (!goal) return;
    if (!confirmAction(`Ziel „${goal.title}“ wirklich löschen? Meilensteine und Messwerte dieses Ziels werden mitgelöscht. Gewohnheiten bleiben erhalten.`)) return;
    actions.deleteGoal(goal);
    nav.close();
    actions.toast('Ziel gelöscht');
  }

  function addIdea() {
    if (!goal || !idea.trim()) return;
    actions.upsert('goals', { ...goal, ideas: [...(goal.ideas ?? []), idea.trim()] });
    setIdea('');
  }

  return (
    <Sheet
      title="Ziel"
      onClose={nav.close}
      actions={
        <button className="btn small" onClick={() => nav.open({ kind: 'goalEdit', id: goal.id })} aria-label="Ziel bearbeiten">
          <IconEdit size={16} /> Bearbeiten
        </button>
      }
    >
      <div className="eyebrow" style={{ color }}>
        {area?.name} {goal.bigThree ? '· Big Three' : ''}
      </div>
      <h2 style={{ margin: '4px 0 8px' }}>{goal.title}</h2>
      {goal.description && <p className="muted" style={{ marginTop: 0 }}>{goal.description}</p>}

      <div className="card">
        <GoalVisual data={data} goal={goal} large />
        <div className="row-between small muted" style={{ marginTop: 10 }}>
          <span>Fortschritt {pct(goalProgress(data, goal))}</span>
          <span>bis {formatDate(goal.deadline)}</span>
        </div>
      </div>

      {goal.metrics.map((m) => (
        <MetricBlock key={m.id} goal={goal} metric={m} color={color} />
      ))}

      {goal.firstStep && (
        <>
          <h3 style={{ margin: '22px 0 8px' }}>Erster Schritt</h3>
          <div className="list">
            <button className={`item ${goal.firstStepDone ? 'done' : ''}`} onClick={() => actions.upsert('goals', { ...goal, firstStepDone: !goal.firstStepDone })}>
              <Check on={!!goal.firstStepDone} color={color} />
              <div className="grow title">{goal.firstStep}</div>
            </button>
          </div>
        </>
      )}

      <div className="row-between" style={{ margin: '22px 0 8px' }}>
        <h3>Meilensteine</h3>
        <button className="btn small" onClick={() => nav.open({ kind: 'milestoneEdit', goalId: goal.id })}>
          <IconPlus size={16} /> Neu
        </button>
      </div>
      {ms.length ? (
        <div className="list">
          {ms.map((m) => (
            <div key={m.id} className={`item ${m.done ? 'done' : ''}`}>
              <Check on={!!m.done} color={color} onClick={() => actions.upsert('milestones', { ...m, done: !m.done, doneAt: !m.done ? today() : undefined })} label={m.title} />
              <div className="grow" onClick={() => nav.open({ kind: 'milestoneEdit', id: m.id })}>
                <div className="title">{m.title}</div>
                <div className="sub">
                  Q{m.quarter} · bis {formatShort(m.due)}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted small">Noch keine Meilensteine.</p>
      )}

      <div className="row-between" style={{ margin: '22px 0 8px' }}>
        <h3>Gewohnheiten</h3>
        <button className="btn small" onClick={() => nav.open({ kind: 'habitEdit', goalId: goal.id })}>
          <IconPlus size={16} /> Neu
        </button>
      </div>
      {habits.length ? (
        <div className="list">
          {habits.map((h) => {
            const st = streak(data, h);
            return (
              <button key={h.id} className="item" onClick={() => nav.open({ kind: 'habitEdit', id: h.id })}>
                <span className="dot" style={cssVar(color)} />
                <div className="grow">
                  <div className="title">{h.title}</div>
                  <div className="sub">
                    {scheduleText(h.schedule)} · Streak {st.current} {st.unit}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="muted small">Noch keine Gewohnheit verknüpft.</p>
      )}

      {goal.obstacle && (
        <>
          <h3 style={{ margin: '22px 0 8px' }}>Größtes Hindernis</h3>
          <p style={{ marginTop: 0 }}>{goal.obstacle}</p>
        </>
      )}

      {(goal.ideas !== undefined || goal.display === 'dots') && (
        <>
          <h3 style={{ margin: '22px 0 8px' }}>Ideen</h3>
          <div className="list">
            {(goal.ideas ?? []).map((x, i) => (
              <div key={i} className="item">
                <div className="grow title">{x}</div>
                <button className="icon-btn" style={{ border: 0, background: 'none' }} aria-label="Idee löschen" onClick={() => actions.upsert('goals', { ...goal, ideas: goal.ideas!.filter((_, j) => j !== i) })}>
                  <IconTrash size={16} />
                </button>
              </div>
            ))}
            <div className="add-row" style={goal.ideas?.length ? undefined : { borderTop: 0 }}>
              <input className="input" placeholder="Neue Idee …" value={idea} onChange={(e) => setIdea(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addIdea()} />
              <button className="icon-btn" aria-label="Idee hinzufügen" onClick={addIdea}>
                <IconPlus />
              </button>
            </div>
          </div>
        </>
      )}

      <div className="spacer" />
      <button className="btn danger block" onClick={del}>
        <IconTrash size={16} /> Ziel löschen
      </button>
    </Sheet>
  );
}

function MetricBlock({ goal, metric, color }: { goal: Goal; metric: Metric; color: string }) {
  const { data, actions } = useStore();
  const st = metricState(goal, metric, data.metricLogs);
  const [val, setVal] = useState('');
  const [date, setDate] = useState(today());

  function save() {
    const v = Number(val.replace(',', '.'));
    if (!val.trim() || Number.isNaN(v)) return actions.toast('Bitte eine Zahl eingeben.');
    actions.logMetric(goal.id, metric.id, v, date);
    setVal('');
    actions.toast('Eingetragen');
  }

  return (
    <div className="card">
      <div className="row-between">
        <div>
          <div className="eyebrow">{metric.label}</div>
          <div className="serif" style={{ fontSize: 30, lineHeight: 1.1 }}>
            {fmtNum(st.current, metric.unit)}
          </div>
        </div>
        <div className="small muted" style={{ textAlign: 'right' }}>
          Start {fmtNum(st.start, metric.unit)}
          <br />
          Ziel {fmtNum(st.target, metric.unit)}
        </div>
      </div>
      {st.logs.length > 1 && (
        <div style={{ marginTop: 8 }}>
          <Sparkline values={(st.start != null && metric.start != null ? [st.start] : []).concat(st.logs.map((l) => l.value))} color={color} target={st.target} />
        </div>
      )}
      {metric.kind === 'count' ? (
        <div className="btn-row" style={{ marginTop: 12 }}>
          <button
            className="btn"
            disabled={!st.logs.length}
            onClick={() => {
              const last = st.logs[st.logs.length - 1];
              if (last) actions.remove('metricLogs', last.id);
            }}
          >
            −1 (letzten entfernen)
          </button>
          <button className="btn primary" onClick={() => actions.logMetric(goal.id, metric.id, (st.current ?? 0) + 1)}>
            +1
          </button>
        </div>
      ) : (
        <div className="grid2" style={{ marginTop: 12, gridTemplateColumns: 'minmax(0,1fr) 132px auto', gap: 8 }}>
          <input className="input" inputMode="decimal" placeholder={`Wert${metric.unit ? ` (${metric.unit})` : ''}`} value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} aria-label={`${metric.label} eintragen`} />
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value || today())} aria-label="Datum" />
          <button className="btn primary" onClick={save}>
            OK
          </button>
        </div>
      )}
      {st.logs.length > 0 && (
        <details style={{ marginTop: 10 }}>
          <summary className="small muted">Verlauf ({st.logs.length})</summary>
          <div className="list" style={{ marginTop: 8 }}>
            {[...st.logs]
              .reverse()
              .slice(0, 30)
              .map((l) => (
                <div key={l.id} className="item" style={{ minHeight: 44 }}>
                  <div className="grow small">
                    {formatDate(l.date)} · <b>{fmtNum(l.value, metric.unit)}</b>
                  </div>
                  <button className="icon-btn" style={{ width: 36, height: 36, border: 0, background: 'none' }} aria-label="Eintrag löschen" onClick={() => actions.remove('metricLogs', l.id)}>
                    <IconTrash size={15} />
                  </button>
                </div>
              ))}
          </div>
        </details>
      )}
    </div>
  );
}
