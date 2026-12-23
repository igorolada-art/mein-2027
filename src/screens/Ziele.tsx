// Ziele: nach Lebensbereich, nach Big Three, und Planung (Quartale + Meilensteine).
import { useState } from 'react';
import type { Milestone } from '../types.ts';
import { useStore } from '../store.tsx';
import { useNav } from '../nav.tsx';
import { GoalCard } from '../components/GoalCard.tsx';
import { Check, Empty, Seg, cssVar } from '../components/UI.tsx';
import { IconPlus } from '../components/Icons.tsx';
import { areaColor } from '../lib/stats.ts';
import { formatShort, quarterOf, today } from '../lib/dates.ts';

type View = 'bereiche' | 'big3' | 'planung';

export function Ziele() {
  const { data } = useStore();
  const nav = useNav();
  const [view, setView] = useState<View>('big3');
  const goals = data.goals.filter((g) => !g.archived);
  const open = (id: string) => nav.open({ kind: 'goal', id });

  return (
    <div className="screen">
      <div className="topbar">
        <span className="eyebrow">{goals.length} Ziele</span>
        <button className="btn primary small" onClick={() => (view === 'planung' ? nav.open({ kind: 'milestoneEdit' }) : nav.open({ kind: 'goalEdit' }))}>
          <IconPlus size={16} /> {view === 'planung' ? 'Meilenstein' : 'Ziel'}
        </button>
      </div>
      <h1>{view === 'planung' ? 'Planung' : 'Meine Ziele'}</h1>
      <Seg<View>
        value={view}
        onChange={setView}
        options={[
          ['big3', 'Big Three'],
          ['bereiche', 'Bereiche'],
          ['planung', 'Planung'],
        ]}
      />

      {view !== 'planung' && goals.length === 0 && (
        <Empty title="Noch keine Ziele">
          <p>Lege ein Ziel an oder importiere deinen Plan unter „Mehr“.</p>
        </Empty>
      )}

      {view === 'big3' && goals.length > 0 && (
        <>
          <div className="goal-grid">
            {goals
              .filter((g) => g.bigThree)
              .map((g) => (
                <GoalCard key={g.id} data={data} goal={g} large onOpen={() => open(g.id)} />
              ))}
          </div>
          {goals.some((g) => !g.bigThree) && (
            <>
              <h2>Weitere Ziele</h2>
              <div className="goal-grid">
                {goals
                  .filter((g) => !g.bigThree)
                  .map((g) => (
                    <GoalCard key={g.id} data={data} goal={g} onOpen={() => open(g.id)} />
                  ))}
              </div>
            </>
          )}
        </>
      )}

      {view === 'bereiche' &&
        data.areas
          .filter((a) => !a.archived)
          .map((a) => {
            const list = goals.filter((g) => g.areaId === a.id);
            return (
              <section key={a.id}>
                <div className="area-head">
                  <span className="dot" style={cssVar(a.color)} />
                  <h3>{a.name}</h3>
                  <span className="pill-count">{list.length}</span>
                </div>
                {list.length ? (
                  <div className="goal-grid">
                    {list.map((g) => (
                      <GoalCard key={g.id} data={data} goal={g} onOpen={() => open(g.id)} />
                    ))}
                  </div>
                ) : (
                  <div className="muted small" style={{ paddingLeft: 17 }}>
                    2027 bewusst ohne Ziel.
                  </div>
                )}
              </section>
            );
          })}

      {view === 'planung' && <Planung />}
    </div>
  );
}

const Q_LABEL = ['Jan – Mär', 'Apr – Jun', 'Jul – Sep', 'Okt – Dez'];

export function Planung() {
  const { data, actions } = useStore();
  const nav = useNav();
  const ms = data.milestones.filter((m) => !m.archived);
  const nowQ = today().startsWith('2027') ? quarterOf(today()) : today() < '2027' ? 1 : 4;

  const toggle = (m: Milestone) => actions.upsert('milestones', { ...m, done: !m.done, doneAt: !m.done ? today() : undefined });

  if (!ms.length)
    return (
      <Empty title="Noch keine Meilensteine">
        <p>Tippe oben auf „Meilenstein“.</p>
      </Empty>
    );

  return (
    <>
      <p className="muted small" style={{ marginTop: -4 }}>
        {ms.filter((m) => m.done).length} von {ms.length} Meilensteinen erreicht. Antippen zum Abhaken, Text antippen zum Bearbeiten.
      </p>
      {([1, 2, 3, 4] as const).map((q) => {
        const list = ms.filter((m) => m.quarter === q).sort((a, b) => a.due.localeCompare(b.due));
        const done = list.filter((m) => m.done).length;
        return (
          <section key={q} className={`quarter ${q === nowQ ? 'current' : ''}`}>
            <div className="q-head">
              <h3>Q{q}</h3>
              <span className="q-label">
                {Q_LABEL[q - 1]}
                {q === nowQ ? ' · jetzt' : ''}
              </span>
              <span style={{ flex: 1 }} />
              <span className="pill-count">
                {done}/{list.length}
              </span>
            </div>
            <div className="bar" style={{ marginBottom: 10 }}>
              <i style={{ width: `${list.length ? (done / list.length) * 100 : 0}%` }} />
            </div>
            <div className="list">
              {list.map((m) => {
                const goal = data.goals.find((g) => g.id === m.goalId);
                const color = areaColor(data, goal?.areaId ?? m.areaId);
                const late = !m.done && m.due < today();
                return (
                  <div key={m.id} className={`item ${m.done ? 'done' : ''}`}>
                    <Check on={!!m.done} color={color} onClick={() => toggle(m)} label={m.title} />
                    <div className="grow" onClick={() => nav.open({ kind: 'milestoneEdit', id: m.id })}>
                      <div className="title">{m.title}</div>
                      <div className="sub">
                        {goal?.title ?? data.areas.find((a) => a.id === m.areaId)?.name ?? 'Allgemein'} · bis {formatShort(m.due)}
                        {late ? ' · überfällig' : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
              <button className="item muted" onClick={() => nav.open({ kind: 'milestoneEdit', quarter: q })}>
                <IconPlus /> <span className="small">Meilenstein in Q{q}</span>
              </button>
            </div>
          </section>
        );
      })}
    </>
  );
}
