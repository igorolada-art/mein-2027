// Ziel-Karte mit Balken, Halbkreis oder Punkten.
import type { AppData, Goal } from '../types.ts';
import { areaColor, fmtNum, goalProgress, metricState } from '../lib/stats.ts';
import { daysBetween, formatDate, today } from '../lib/dates.ts';
import { HalfGauge } from './Charts.tsx';
import { cssVar } from './UI.tsx';

export function GoalVisual({ data, goal, large }: { data: AppData; goal: Goal; large?: boolean }) {
  const color = areaColor(data, goal.areaId);
  const p = goalProgress(data, goal);
  const m = goal.metrics[0];
  const st = m ? metricState(goal, m, data.metricLogs) : null;
  if (goal.display === 'half') {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
        <HalfGauge value={p} color={color} size={large ? 150 : 124} />
      </div>
    );
  }
  if (goal.display === 'dots' && st && st.target != null && st.start != null && Math.abs(st.target - st.start) <= 30) {
    const total = Math.round(Math.abs(st.target - st.start));
    const done = Math.round(Math.abs((st.current ?? st.start) - st.start));
    return (
      <div className="dots" style={cssVar(color)} aria-label={`${done} von ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <i key={i} className={i < done ? 'on' : ''} />
        ))}
      </div>
    );
  }
  return (
    <div className="bar" style={cssVar(color)} aria-label={`${Math.round(p * 100)} Prozent`}>
      <i style={{ width: `${Math.max(2, p * 100)}%` }} />
    </div>
  );
}

export function GoalCard({ data, goal, onOpen, large }: { data: AppData; goal: Goal; onOpen: () => void; large?: boolean }) {
  const color = areaColor(data, goal.areaId);
  const area = data.areas.find((a) => a.id === goal.areaId);
  const m = goal.metrics[0];
  const st = m ? metricState(goal, m, data.metricLogs) : null;
  const left = daysBetween(today(), goal.deadline);
  const ms = data.milestones.filter((x) => x.goalId === goal.id && !x.archived);
  return (
    <button className="card tap goal-card" onClick={onOpen}>
      <div className="row-between">
        <span className="eyebrow" style={{ color }}>
          {area?.name ?? 'Ohne Bereich'}
        </span>
        {goal.bigThree && <span className="chip">Big Three</span>}
      </div>
      <div className="card-title" style={large ? { fontSize: 26 } : undefined}>
        {goal.title}
      </div>
      <GoalVisual data={data} goal={goal} large={large} />
      <div className="meta">
        <span>
          {m && st ? (
            <>
              <span className="val">{fmtNum(st.current, m.unit)}</span> / {fmtNum(st.target, m.unit)} {m.unit ? '' : m.label}
            </>
          ) : (
            `${ms.filter((x) => x.done).length}/${ms.length} Meilensteine`
          )}
        </span>
        <span>{left >= 0 ? `bis ${formatDate(goal.deadline)}` : 'Frist vorbei'}</span>
      </div>
    </button>
  );
}
