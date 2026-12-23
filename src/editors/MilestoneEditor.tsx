// Meilenstein anlegen / bearbeiten / löschen.
import { useState } from 'react';
import type { Milestone } from '../types.ts';
import { uid, useStore } from '../store.tsx';
import { useNav } from '../nav.tsx';
import { Field, Seg, Sheet, confirmAction } from '../components/UI.tsx';
import { IconTrash } from '../components/Icons.tsx';
import { quarterOf, today } from '../lib/dates.ts';
import { nextOrder } from '../lib/db.ts';

const Q_END = ['2027-03-31', '2027-06-30', '2027-09-30', '2027-12-31'];

export function MilestoneEditor({ id, goalId, quarter }: { id?: string; goalId?: string; quarter?: 1 | 2 | 3 | 4 }) {
  const { data, actions } = useStore();
  const nav = useNav();
  const existing = data.milestones.find((m) => m.id === id);
  const goals = data.goals.filter((g) => !g.archived);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [gId, setGId] = useState(existing?.goalId ?? goalId ?? '');
  const [areaId, setAreaId] = useState(existing?.areaId ?? data.areas[0]?.id ?? '');
  const q0 = existing?.quarter ?? quarter ?? (today() >= '2027-01-01' ? quarterOf(today()) : 1);
  const [q, setQ] = useState<1 | 2 | 3 | 4>(q0);
  const [due, setDue] = useState(existing?.due ?? Q_END[q0 - 1]);
  const [done, setDone] = useState(!!existing?.done);

  const back = () => (goalId || existing?.goalId ? nav.open({ kind: 'goal', id: (goalId ?? existing?.goalId)! }) : nav.close());

  function save() {
    if (!title.trim()) return actions.toast('Bitte einen Titel eingeben.');
    const m: Milestone = {
      id: existing?.id ?? uid('ms'),
      ...(gId ? { goalId: gId } : { areaId }),
      quarter: q,
      title: title.trim(),
      due,
      done,
      doneAt: done ? existing?.doneAt ?? today() : undefined,
      order: existing?.order ?? nextOrder(data.milestones),
    };
    actions.upsert('milestones', m);
    actions.toast('Meilenstein gespeichert');
    back();
  }

  function del() {
    if (!existing || !confirmAction(`Meilenstein „${existing.title}“ löschen?`)) return;
    actions.remove('milestones', existing.id);
    actions.toast('Meilenstein gelöscht');
    back();
  }

  return (
    <Sheet title={existing ? 'Meilenstein' : 'Neuer Meilenstein'} onClose={back}>
      <Field label="Was ist erreicht?">
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. 3 Demo-Seiten fertig" />
      </Field>
      <Field label="Ziel">
        <select className="select" value={gId} onChange={(e) => setGId(e.target.value)}>
          <option value="">– ohne Ziel –</option>
          {goals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </Field>
      {!gId && (
        <Field label="Lebensbereich">
          <select className="select" value={areaId} onChange={(e) => setAreaId(e.target.value)}>
            {data.areas
              .filter((a) => !a.archived)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
          </select>
        </Field>
      )}
      <div className="field">
        <span className="small muted">Quartal</span>
        <Seg<string>
          value={String(q)}
          onChange={(v) => {
            const nq = Number(v) as 1 | 2 | 3 | 4;
            setQ(nq);
            if (due === Q_END[q - 1]) setDue(Q_END[nq - 1]);
          }}
          options={[
            ['1', 'Q1'],
            ['2', 'Q2'],
            ['3', 'Q3'],
            ['4', 'Q4'],
          ]}
        />
      </div>
      <Field label="Fällig am">
        <input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value || Q_END[q - 1])} />
      </Field>
      <label className="item" style={{ padding: '0 0 14px', border: 0 }}>
        <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} style={{ width: 22, height: 22 }} />
        <div className="grow title">Erreicht</div>
      </label>
      <button className="btn primary block" onClick={save}>
        Speichern
      </button>
      {existing && (
        <>
          <div className="spacer" />
          <button className="btn danger block" onClick={del}>
            <IconTrash size={16} /> Löschen
          </button>
        </>
      )}
    </Sheet>
  );
}
