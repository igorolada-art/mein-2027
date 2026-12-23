// Ziel anlegen / bearbeiten.
import { useState } from 'react';
import type { Goal, GoalDisplay, Metric } from '../types.ts';
import { uid, useStore } from '../store.tsx';
import { useNav } from '../nav.tsx';
import { Field, Seg, Sheet } from '../components/UI.tsx';
import { IconPlus, IconTrash } from '../components/Icons.tsx';
import { nextOrder } from '../lib/db.ts';

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24) || 'x';

const num = (s: string): number | null => {
  if (!s.trim()) return null;
  const n = Number(s.replace(',', '.'));
  return Number.isNaN(n) ? null : n;
};

interface MetricDraft {
  id: string;
  label: string;
  unit: string;
  start: string;
  target: string;
  kind: 'value' | 'count';
  targetDelta?: number;
}

export function GoalEditor({ id }: { id?: string }) {
  const { data, actions } = useStore();
  const nav = useNav();
  const existing = data.goals.find((g) => g.id === id);
  const areas = data.areas.filter((a) => !a.archived);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [areaId, setAreaId] = useState(existing?.areaId ?? areas[0]?.id ?? '');
  const [bigThree, setBigThree] = useState(existing?.bigThree ?? false);
  const [description, setDescription] = useState(existing?.description ?? '');
  const [deadline, setDeadline] = useState(existing?.deadline ?? '2027-12-31');
  const [display, setDisplay] = useState<GoalDisplay>(existing?.display ?? 'bar');
  const [weeklyHours, setWeeklyHours] = useState(existing?.weeklyHours != null ? String(existing.weeklyHours) : '');
  const [obstacle, setObstacle] = useState(existing?.obstacle ?? '');
  const [firstStep, setFirstStep] = useState(existing?.firstStep ?? '');
  const [metrics, setMetrics] = useState<MetricDraft[]>(
    (existing?.metrics ?? [{ id: 'wert', label: '', unit: '', start: null, target: null, kind: 'value' } as Metric]).map((m) => ({
      id: m.id,
      label: m.label,
      unit: m.unit,
      start: m.start != null ? String(m.start) : '',
      target: m.target != null ? String(m.target) : '',
      kind: m.kind,
      targetDelta: m.targetDelta,
    })),
  );
  const bigCount = data.goals.filter((g) => g.bigThree && !g.archived && g.id !== id).length;

  const setM = (i: number, patch: Partial<MetricDraft>) => setMetrics((ms) => ms.map((m, j) => (j === i ? { ...m, ...patch } : m)));

  function save() {
    if (!title.trim()) return actions.toast('Bitte einen Titel eingeben.');
    if (!areaId) return actions.toast('Bitte zuerst einen Lebensbereich anlegen (Mehr → Bereiche).');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return actions.toast('Bitte eine Frist wählen.');
    const usedIds = new Set<string>();
    const ms: Metric[] = metrics
      .filter((m) => m.label.trim())
      .map((m) => {
        let mid = m.id || slug(m.label);
        while (usedIds.has(mid)) mid += '2';
        usedIds.add(mid);
        return {
          id: mid,
          label: m.label.trim(),
          unit: m.unit.trim(),
          start: num(m.start),
          target: num(m.target),
          kind: m.kind,
          ...(m.targetDelta != null && !m.target.trim() ? { targetDelta: m.targetDelta } : {}),
        };
      });
    const goal: Goal = {
      ...(existing ?? {}),
      id: existing?.id ?? `${slug(title)}-${uid().slice(-4)}`,
      title: title.trim(),
      areaId,
      bigThree,
      description: description.trim() || undefined,
      metrics: ms,
      deadline,
      display,
      weeklyHours: num(weeklyHours) ?? undefined,
      obstacle: obstacle.trim() || undefined,
      firstStep: firstStep.trim() || undefined,
      firstStepDone: existing?.firstStep === firstStep.trim() ? existing?.firstStepDone : false,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      order: existing?.order ?? nextOrder(data.goals),
    };
    actions.upsert('goals', goal);
    actions.toast(existing ? 'Ziel gespeichert' : 'Ziel angelegt');
    nav.open({ kind: 'goal', id: goal.id });
  }

  return (
    <Sheet title={existing ? 'Ziel bearbeiten' : 'Neues Ziel'} onClose={() => (existing ? nav.open({ kind: 'goal', id: existing.id }) : nav.close())}>
      <Field label="Titel (messbar formulieren)">
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. 12 Treffen mit Freunden" />
      </Field>
      <Field label="Lebensbereich">
        <select className="select" value={areaId} onChange={(e) => setAreaId(e.target.value)}>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </Field>
      <label className="item" style={{ padding: '4px 0 14px', border: 0 }}>
        <input type="checkbox" checked={bigThree} onChange={(e) => setBigThree(e.target.checked)} style={{ width: 22, height: 22 }} />
        <div className="grow">
          <div className="title">Big Three</div>
          <div className="sub">{bigCount >= 3 && !bigThree ? 'Du hast schon 3 Big-Three-Ziele.' : 'Eines deiner 3 wichtigsten Ziele 2027'}</div>
        </div>
      </label>
      <Field label="Beschreibung">
        <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <div className="grid2">
        <Field label="Frist">
          <input className="input" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </Field>
        <Field label="Stunden pro Woche">
          <input className="input" inputMode="decimal" value={weeklyHours} onChange={(e) => setWeeklyHours(e.target.value)} placeholder="z. B. 2" />
        </Field>
      </div>
      <div className="field">
        <span className="small muted">Darstellung</span>
        <Seg<GoalDisplay>
          value={display}
          onChange={setDisplay}
          options={[
            ['bar', 'Balken'],
            ['half', 'Halbkreis'],
            ['dots', 'Punkte'],
          ]}
        />
      </div>

      <h3 style={{ margin: '8px 0 10px' }}>Kennzahlen</h3>
      {metrics.map((m, i) => (
        <div className="card" key={i} style={{ marginBottom: 10 }}>
          <div className="grid2">
            <Field label="Name">
              <input className="input" value={m.label} onChange={(e) => setM(i, { label: e.target.value })} placeholder="z. B. Gewicht" />
            </Field>
            <Field label="Einheit">
              <input className="input" value={m.unit} onChange={(e) => setM(i, { unit: e.target.value })} placeholder="kg, €, P …" />
            </Field>
            <Field label="Startwert">
              <input className="input" inputMode="decimal" value={m.start} onChange={(e) => setM(i, { start: e.target.value })} />
            </Field>
            <Field label="Zielwert">
              <input className="input" inputMode="decimal" value={m.target} onChange={(e) => setM(i, { target: e.target.value })} placeholder={m.targetDelta != null ? `Start ${m.targetDelta > 0 ? '+' : ''}${m.targetDelta}` : ''} />
            </Field>
          </div>
          <div className="row-between">
            <Seg<'value' | 'count'>
              value={m.kind}
              onChange={(k) => setM(i, { kind: k })}
              options={[
                ['value', 'Messwert'],
                ['count', 'Zähler +1'],
              ]}
            />
            <button className="icon-btn" aria-label="Kennzahl entfernen" onClick={() => setMetrics((ms) => ms.filter((_, j) => j !== i))}>
              <IconTrash size={16} />
            </button>
          </div>
        </div>
      ))}
      <button className="btn block" onClick={() => setMetrics((ms) => [...ms, { id: '', label: '', unit: '', start: '', target: '', kind: 'value' }])}>
        <IconPlus size={16} /> Kennzahl hinzufügen
      </button>
      <div className="spacer" />
      <Field label="Größtes Hindernis">
        <textarea className="textarea" value={obstacle} onChange={(e) => setObstacle(e.target.value)} />
      </Field>
      <Field label="Erster Schritt (höchstens 15 Minuten)">
        <input className="input" value={firstStep} onChange={(e) => setFirstStep(e.target.value)} />
      </Field>
      <button className="btn primary block" onClick={save}>
        Speichern
      </button>
    </Sheet>
  );
}
