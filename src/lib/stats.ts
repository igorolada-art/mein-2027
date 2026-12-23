// Auswertungen: Fälligkeit, Streaks, Wochenquote, Ziel-Fortschritt.
import type { AppData, Goal, Habit, Metric, MetricLog } from '../types.ts';
import { addDays, isoWeekday, monthKey, today, weekKey, weekStart } from './dates.ts';

export const logKey = (habitId: string, date: string) => `${habitId}|${date}`;
export const planKey = (habitId: string, wk: string) => `${habitId}|${wk}`;

type Logs = AppData['habitLogs'];
type Plans = AppData['habitPlans'];

export const isDone = (logs: Logs, h: Habit, date: string) => !!logs[logKey(h.id, date)];

export function isActive(h: Habit, date: string): boolean {
  return !h.archived && date >= h.start;
}

export function habitAreaId(h: Habit, goals: Goal[]): string | undefined {
  if (h.goalId) return goals.find((g) => g.id === h.goalId)?.areaId ?? h.areaId;
  return h.areaId;
}

/** Erledigte Einheiten in der Woche (Mo–So) des Datums */
export function weekCount(logs: Logs, h: Habit, date: string): number {
  const ws = weekStart(date);
  let n = 0;
  for (let i = 0; i < 7; i++) if (isDone(logs, h, addDays(ws, i))) n++;
  return n;
}

export function monthCount(logs: Logs, h: Habit, date: string): number {
  const mk = monthKey(date);
  let n = 0;
  for (let d = 1; d <= 31; d++) {
    const s = `${mk}-${String(d).padStart(2, '0')}`;
    if (isDone(logs, h, s)) n++;
  }
  return n;
}

export function plannedDays(plans: Plans, h: Habit, date: string): number[] | undefined {
  return plans[planKey(h.id, weekKey(date))];
}

/** Soll die Gewohnheit an diesem Tag in „Heute“ erscheinen? */
export function showOnDay(data: Pick<AppData, 'habitLogs' | 'habitPlans'>, h: Habit, date: string): boolean {
  if (!isActive(h, date)) return false;
  const done = isDone(data.habitLogs, h, date);
  const s = h.schedule;
  switch (s.type) {
    case 'daily':
      return true;
    case 'days':
      return s.days.includes(isoWeekday(date)) || done;
    case 'weekly': {
      if (done) return true;
      const plan = plannedDays(data.habitPlans, h, date);
      if (plan && plan.length) return plan.includes(isoWeekday(date));
      return weekCount(data.habitLogs, h, date) < s.times;
    }
    case 'monthly':
      return done || (Number(date.slice(8, 10)) >= s.day && monthCount(data.habitLogs, h, date) === 0);
  }
}

/** Konnte die Gewohnheit an diesem Tag fällig sein? (für das 12-Wochen-Raster) */
export function isScheduledDay(h: Habit, date: string, plans: Plans): boolean {
  if (!isActive(h, date)) return false;
  const s = h.schedule;
  if (s.type === 'daily') return true;
  if (s.type === 'days') return s.days.includes(isoWeekday(date));
  if (s.type === 'weekly') {
    const plan = plannedDays(plans, h, date);
    return plan && plan.length ? plan.includes(isoWeekday(date)) : false;
  }
  return Number(date.slice(8, 10)) === s.day;
}

export interface WeekRate {
  week: string;
  start: string;
  done: number;
  expected: number;
  rate: number | null;
}

/** Wochenquote: erledigt / erwartet (tägliche, Wochentags- und Wochen-Gewohnheiten) */
export function weekRate(data: AppData, anyDate: string, now = today()): WeekRate {
  const ws = weekStart(anyDate);
  let done = 0;
  let expected = 0;
  for (const h of data.habits) {
    if (h.archived || h.schedule.type === 'monthly') continue;
    const s = h.schedule;
    if (s.type === 'weekly') {
      let elapsed = 0;
      for (let i = 0; i < 7; i++) {
        const d = addDays(ws, i);
        if (d <= now && isActive(h, d)) elapsed++;
      }
      if (!elapsed) continue;
      const exp = Math.ceil((s.times * elapsed) / 7);
      expected += exp;
      done += Math.min(exp, weekCount(data.habitLogs, h, ws));
      continue;
    }
    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i);
      if (d > now || !isActive(h, d)) continue;
      if (s.type === 'days' && !s.days.includes(isoWeekday(d))) continue;
      expected++;
      if (isDone(data.habitLogs, h, d)) done++;
    }
  }
  return { week: weekKey(ws), start: ws, done, expected, rate: expected ? done / expected : null };
}

export function lastWeeks(data: AppData, n: number, now = today()): WeekRate[] {
  const out: WeekRate[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(weekRate(data, addDays(now, -7 * i), now));
  return out;
}

export interface Streak {
  current: number;
  unit: 'Tage' | 'Wochen' | 'Monate';
}

export function streak(data: AppData, h: Habit, now = today()): Streak {
  const logs = data.habitLogs;
  const s = h.schedule;
  if (s.type === 'weekly') {
    let n = 0;
    let d = now;
    if (weekCount(logs, h, d) < s.times) d = addDays(weekStart(d), -1); // laufende Woche zählt erst, wenn erfüllt
    while (d >= h.start && weekCount(logs, h, d) >= s.times && n < 200) {
      n++;
      d = addDays(weekStart(d), -1);
    }
    return { current: n, unit: 'Wochen' };
  }
  if (s.type === 'monthly') {
    let n = 0;
    let d = now;
    if (monthCount(logs, h, d) === 0) d = addDays(`${monthKey(d)}-01`, -1);
    while (d >= h.start.slice(0, 8) + '01' && monthCount(logs, h, d) > 0 && n < 120) {
      n++;
      d = addDays(`${monthKey(d)}-01`, -1);
    }
    return { current: n, unit: 'Monate' };
  }
  let n = 0;
  let d = now;
  for (let i = 0; i < 800 && d >= h.start; i++, d = addDays(d, -1)) {
    const due = s.type === 'daily' || s.days.includes(isoWeekday(d));
    if (!due) continue;
    if (isDone(logs, h, d)) n++;
    else if (d === now) continue; // heute noch offen → Streak nicht brechen
    else break;
  }
  return { current: n, unit: 'Tage' };
}

export interface MetricState {
  start: number | null;
  target: number | null;
  current: number | null;
  logs: MetricLog[];
  progress: number | null;
}

export function sortLogs(logs: MetricLog[]): MetricLog[] {
  return [...logs].sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date)));
}

export function metricState(goal: Goal, m: Metric, allLogs: MetricLog[]): MetricState {
  const logs = sortLogs(allLogs.filter((l) => l.goalId === goal.id && l.metricId === m.id));
  let start = m.start;
  let target = m.target;
  if (start == null && logs.length) start = logs[0].value;
  if (target == null && start != null && m.targetDelta != null) target = start + m.targetDelta;
  const current = logs.length ? logs[logs.length - 1].value : start;
  let progress: number | null = null;
  if (start != null && target != null && current != null && target !== start) {
    progress = Math.max(0, Math.min(1, (current - start) / (target - start)));
  }
  return { start, target, current, logs, progress };
}

/** Fortschritt eines Ziels: Hauptkennzahl, sonst Anteil erledigter Meilensteine */
export function goalProgress(data: AppData, goal: Goal): number {
  for (const m of goal.metrics) {
    const st = metricState(goal, m, data.metricLogs);
    if (st.progress != null) return st.progress;
  }
  const ms = data.milestones.filter((x) => x.goalId === goal.id && !x.archived);
  return ms.length ? ms.filter((x) => x.done).length / ms.length : 0;
}

export function areaColor(data: Pick<AppData, 'areas'>, areaId?: string): string {
  return data.areas.find((a) => a.id === areaId)?.color ?? '#8C7B6B';
}

export function fmtNum(n: number | null | undefined, unit = ''): string {
  if (n == null || Number.isNaN(n)) return '–';
  const s = n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
  return unit ? (unit === '€' ? `${s} €` : `${s} ${unit}`) : s;
}

export const pct = (x: number | null | undefined) => (x == null ? '–' : `${Math.round(x * 100)} %`);
