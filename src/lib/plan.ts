// plan.json / Claude-Antwort: prüfen, Vorschau berechnen, übernehmen (ohne Verlauf zu löschen).
import type { AppData, Area, Goal, Habit, Metric, Milestone, PlanFile, Schedule } from '../types.ts';
import { isValidISO, today } from './dates.ts';

export interface CheckResult {
  ok: boolean;
  plan?: PlanFile;
  errors: string[];
  warnings: string[];
}

/** Holt das JSON aus einer Antwort – auch wenn Text oder ```json drumherum steht */
export function extractJson(text: string): unknown {
  const t = text.trim();
  try {
    return JSON.parse(t);
  } catch {
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fence) {
      try {
        return JSON.parse(fence[1]);
      } catch {
        /* weiter */
      }
    }
    const a = t.indexOf('{');
    const b = t.lastIndexOf('}');
    if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
    throw new Error('Kein JSON gefunden.');
  }
}

const isStr = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;
const isNumOrNull = (x: unknown) => x === null || x === undefined || (typeof x === 'number' && Number.isFinite(x));
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

export function checkPlan(input: unknown): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const err = (m: string) => errors.push(m);

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['Die Antwort ist kein JSON-Objekt.'], warnings };
  }
  const p = input as Record<string, any>;
  if (p.format !== 'mein2027-plan') err('„format“ muss "mein2027-plan" sein.');
  if (p.version !== 1) err('„version“ muss 1 sein.');
  for (const k of ['areas', 'goals', 'habits', 'milestones']) {
    if (!Array.isArray(p[k])) err(`„${k}“ fehlt oder ist keine Liste.`);
  }
  if (errors.length) return { ok: false, errors, warnings };

  const uniq = (list: any[], name: string) => {
    const seen = new Set<string>();
    list.forEach((x, i) => {
      if (!isStr(x?.id) || !ID_RE.test(x.id)) err(`${name} #${i + 1}: „id“ fehlt oder enthält ungültige Zeichen.`);
      else if (seen.has(x.id)) err(`${name}: id „${x.id}“ kommt doppelt vor.`);
      else seen.add(x.id);
    });
    return seen;
  };

  const areaIds = uniq(p.areas, 'Bereich');
  const goalIds = uniq(p.goals, 'Ziel');
  uniq(p.habits, 'Gewohnheit');
  uniq(p.milestones, 'Meilenstein');

  const areas: Area[] = p.areas.map((a: any) => {
    if (!isStr(a.name)) err(`Bereich „${a.id}“: „name“ fehlt.`);
    if (typeof a.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(a.color)) err(`Bereich „${a.id}“: „color“ muss eine Farbe wie "#5A7BD5" sein.`);
    return { id: a.id, name: a.name, color: a.color };
  });

  const goals: Goal[] = p.goals.map((g: any) => {
    const w = `Ziel „${g.id}“`;
    if (!isStr(g.title)) err(`${w}: „title“ fehlt.`);
    if (!areaIds.has(g.areaId)) err(`${w}: Bereich „${g.areaId}“ existiert nicht.`);
    if (!isValidISO(g.deadline)) err(`${w}: „deadline“ muss ein Datum wie "2027-12-31" sein.`);
    if (g.display !== undefined && !['bar', 'half', 'dots'].includes(g.display)) err(`${w}: „display“ muss bar, half oder dots sein.`);
    if (!Array.isArray(g.metrics)) err(`${w}: „metrics“ muss eine Liste sein (darf leer sein).`);
    const mIds = new Set<string>();
    const metrics: Metric[] = (Array.isArray(g.metrics) ? g.metrics : []).map((m: any, i: number) => {
      const mw = `${w}, Kennzahl ${i + 1}`;
      if (!isStr(m?.id)) err(`${mw}: „id“ fehlt.`);
      else if (mIds.has(m.id)) err(`${mw}: id „${m.id}“ doppelt.`);
      else mIds.add(m.id);
      if (!isStr(m?.label)) err(`${mw}: „label“ fehlt.`);
      if (!isNumOrNull(m?.start) || !isNumOrNull(m?.target)) err(`${mw}: „start“/„target“ müssen Zahlen oder null sein.`);
      if (m?.targetDelta !== undefined && typeof m.targetDelta !== 'number') err(`${mw}: „targetDelta“ muss eine Zahl sein.`);
      if (m?.kind !== undefined && !['value', 'count'].includes(m.kind)) err(`${mw}: „kind“ muss value oder count sein.`);
      return {
        id: m?.id,
        label: m?.label,
        unit: typeof m?.unit === 'string' ? m.unit : '',
        start: m?.start ?? null,
        target: m?.target ?? null,
        ...(typeof m?.targetDelta === 'number' ? { targetDelta: m.targetDelta } : {}),
        kind: m?.kind === 'count' ? 'count' : 'value',
      };
    });
    if (g.ideas !== undefined && (!Array.isArray(g.ideas) || g.ideas.some((x: unknown) => typeof x !== 'string'))) err(`${w}: „ideas“ muss eine Liste von Texten sein.`);
    const goal: Goal = {
      id: g.id,
      title: g.title,
      areaId: g.areaId,
      bigThree: g.bigThree === true,
      description: typeof g.description === 'string' ? g.description : undefined,
      metrics,
      deadline: g.deadline,
      display: g.display ?? 'bar',
      weeklyHours: typeof g.weeklyHours === 'number' ? g.weeklyHours : undefined,
      obstacle: typeof g.obstacle === 'string' ? g.obstacle : undefined,
      firstStep: typeof g.firstStep === 'string' ? g.firstStep : undefined,
      ...(typeof g.firstStepDone === 'boolean' ? { firstStepDone: g.firstStepDone } : {}),
      ideas: Array.isArray(g.ideas) ? g.ideas : undefined,
    };
    return goal;
  });

  const metricExists = (goalId: string, metricId: string) => goals.find((g) => g.id === goalId)?.metrics.some((m) => m.id === metricId);

  const habits: Habit[] = p.habits.map((h: any) => {
    const w = `Gewohnheit „${h.id}“`;
    if (!isStr(h.title)) err(`${w}: „title“ fehlt.`);
    if (h.goalId !== undefined && !goalIds.has(h.goalId)) err(`${w}: Ziel „${h.goalId}“ existiert nicht.`);
    if (h.areaId !== undefined && !areaIds.has(h.areaId)) err(`${w}: Bereich „${h.areaId}“ existiert nicht.`);
    if (h.goalId === undefined && h.areaId === undefined) err(`${w}: braucht „goalId“ oder „areaId“.`);
    const s = h.schedule;
    let schedule: Schedule = { type: 'daily' };
    if (!s || typeof s !== 'object') err(`${w}: „schedule“ fehlt.`);
    else if (s.type === 'daily') schedule = { type: 'daily' };
    else if (s.type === 'days') {
      if (!Array.isArray(s.days) || !s.days.length || s.days.some((d: unknown) => !Number.isInteger(d) || (d as number) < 1 || (d as number) > 7))
        err(`${w}: „days“ muss Wochentage 1 (Mo) bis 7 (So) enthalten.`);
      else schedule = { type: 'days', days: [...new Set<number>(s.days)].sort() };
    } else if (s.type === 'weekly') {
      if (!Number.isInteger(s.times) || s.times < 1 || s.times > 7) err(`${w}: „times“ muss 1–7 sein.`);
      else schedule = { type: 'weekly', times: s.times };
    } else if (s.type === 'monthly') {
      if (!Number.isInteger(s.day) || s.day < 1 || s.day > 28) err(`${w}: „day“ muss 1–28 sein.`);
      else schedule = { type: 'monthly', day: s.day };
    } else err(`${w}: „schedule.type“ muss daily, days, weekly oder monthly sein.`);
    if (h.start !== undefined && !isValidISO(h.start)) err(`${w}: „start“ muss ein Datum sein.`);
    if (h.metricRef !== undefined && !metricExists(h.metricRef?.goalId, h.metricRef?.metricId)) err(`${w}: „metricRef“ zeigt auf keine vorhandene Kennzahl.`);
    if (h.action !== undefined && h.action !== 'weekplan') err(`${w}: „action“ darf nur "weekplan" sein.`);
    return {
      id: h.id,
      title: h.title,
      ...(h.goalId !== undefined ? { goalId: h.goalId } : {}),
      ...(h.areaId !== undefined ? { areaId: h.areaId } : {}),
      schedule,
      start: h.start ?? today(),
      ...(typeof h.note === 'string' ? { note: h.note } : {}),
      ...(h.metricRef ? { metricRef: { goalId: h.metricRef.goalId, metricId: h.metricRef.metricId } } : {}),
      ...(h.action ? { action: h.action } : {}),
    };
  });

  const milestones: Milestone[] = p.milestones.map((m: any) => {
    const w = `Meilenstein „${m.id}“`;
    if (!isStr(m.title)) err(`${w}: „title“ fehlt.`);
    if (![1, 2, 3, 4].includes(m.quarter)) err(`${w}: „quarter“ muss 1–4 sein.`);
    if (!isValidISO(m.due)) err(`${w}: „due“ muss ein Datum sein.`);
    if (m.goalId !== undefined && !goalIds.has(m.goalId)) err(`${w}: Ziel „${m.goalId}“ existiert nicht.`);
    if (m.areaId !== undefined && !areaIds.has(m.areaId)) err(`${w}: Bereich „${m.areaId}“ existiert nicht.`);
    if (m.done !== undefined && typeof m.done !== 'boolean') err(`${w}: „done“ muss true/false sein.`);
    return {
      id: m.id,
      ...(m.goalId !== undefined ? { goalId: m.goalId } : {}),
      ...(m.areaId !== undefined ? { areaId: m.areaId } : {}),
      quarter: m.quarter,
      title: m.title,
      due: m.due,
      ...(typeof m.done === 'boolean' ? { done: m.done } : {}),
    };
  });

  let wheel: PlanFile['wheel'];
  if (p.wheel !== undefined) {
    if (!isValidISO(p.wheel?.date) || typeof p.wheel?.ratings !== 'object') err('„wheel“ braucht „date“ und „ratings“.');
    else {
      for (const [k, v] of Object.entries(p.wheel.ratings)) {
        if (!areaIds.has(k)) err(`Lebensrad: Bereich „${k}“ existiert nicht.`);
        if (typeof v !== 'number' || v < 1 || v > 10) err(`Lebensrad „${k}“: Wert muss 1–10 sein.`);
      }
      wheel = { date: p.wheel.date, ratings: p.wheel.ratings };
    }
  }

  const big = goals.filter((g) => g.bigThree).length;
  if (big > 3) warnings.push(`${big} Ziele sind als Big Three markiert – gedacht sind höchstens 3.`);
  if (!goals.length) warnings.push('Der Plan enthält keine Ziele.');

  if (errors.length) return { ok: false, errors, warnings };
  return {
    ok: true,
    errors,
    warnings,
    plan: {
      format: 'mein2027-plan',
      version: 1,
      leitsatz: typeof p.leitsatz === 'string' ? p.leitsatz : undefined,
      areas,
      goals,
      habits,
      milestones,
      wheel,
    },
  };
}

// ---------- Vorschau ----------

export interface DiffGroup {
  label: string;
  added: string[];
  changed: string[];
  archived: string[];
}

const RUNTIME = new Set(['archived', 'firstStepDone', 'createdAt', 'done', 'doneAt', 'order']);
function comparable(x: any) {
  const o: Record<string, unknown> = {};
  for (const k of Object.keys(x).sort()) if (!RUNTIME.has(k) && x[k] !== undefined) o[k] = x[k];
  return JSON.stringify(o);
}

function diffList<T extends { id: string; archived?: boolean }>(label: string, cur: T[], next: T[], name: (x: T) => string): DiffGroup {
  const g: DiffGroup = { label, added: [], changed: [], archived: [] };
  const curMap = new Map(cur.map((x) => [x.id, x]));
  const nextIds = new Set(next.map((x) => x.id));
  for (const n of next) {
    const c = curMap.get(n.id);
    if (!c || c.archived) g.added.push(name(n));
    else if (comparable(c) !== comparable(n) || ((n as any).done !== undefined && (n as any).done !== (c as any).done)) g.changed.push(name(n));
  }
  for (const c of cur) if (!c.archived && !nextIds.has(c.id)) g.archived.push(name(c));
  return g;
}

export function diffPlan(data: AppData, plan: PlanFile): { groups: DiffGroup[]; leitsatz?: string; wheel: boolean } {
  return {
    groups: [
      diffList('Bereiche', data.areas, plan.areas, (a) => a.name),
      diffList('Ziele', data.goals, plan.goals, (g) => g.title),
      diffList('Gewohnheiten', data.habits, plan.habits, (h) => h.title),
      diffList('Meilensteine', data.milestones, plan.milestones, (m) => m.title),
    ],
    leitsatz: plan.leitsatz !== undefined && plan.leitsatz !== data.settings.leitsatz ? plan.leitsatz : undefined,
    wheel: !!plan.wheel && !data.wheel.some((w) => w.date === plan.wheel!.date),
  };
}

// ---------- Übernehmen ----------

function merge<T extends { id: string; archived?: boolean }>(cur: T[], next: T[], keep: (c: T | undefined, n: T) => T): T[] {
  const curMap = new Map(cur.map((x) => [x.id, x]));
  const nextIds = new Set(next.map((x) => x.id));
  const out: T[] = next.map((n, i) => ({ ...keep(curMap.get(n.id), n), archived: false, order: i + 1 }));
  // Nicht mehr enthaltene Einträge werden archiviert, nicht gelöscht → Verlauf bleibt
  for (const c of cur) if (!nextIds.has(c.id)) out.push({ ...c, archived: true });
  return out;
}

export function applyPlan(data: AppData, plan: PlanFile, now = new Date().toISOString()): AppData {
  const areas = merge(data.areas, plan.areas, (_c, n) => n);
  const goals = merge(data.goals, plan.goals, (c, n) => ({
    ...n,
    firstStepDone: n.firstStepDone ?? (c?.firstStep === n.firstStep ? c?.firstStepDone : false),
    createdAt: c?.createdAt ?? now,
  }));
  const habits = merge(data.habits, plan.habits, (_c, n) => n);
  const milestones = merge(data.milestones, plan.milestones, (c, n) => {
    const done = n.done ?? c?.done ?? false;
    return { ...n, done, doneAt: done ? c?.doneAt ?? now.slice(0, 10) : undefined };
  });
  const wheel = [...data.wheel];
  if (plan.wheel && !wheel.some((w) => w.date === plan.wheel!.date)) {
    wheel.push({ id: `wheel-${plan.wheel.date}`, date: plan.wheel.date, ratings: plan.wheel.ratings });
  }
  return {
    ...data,
    areas,
    goals,
    habits,
    milestones,
    wheel,
    settings: {
      ...data.settings,
      leitsatz: plan.leitsatz ?? data.settings.leitsatz,
      planImportedAt: now,
      startedAt: data.settings.startedAt ?? now,
      onboarded: true,
    },
  };
}

/** Aktueller Plan im Austauschformat (für Claude) */
export function currentPlan(data: AppData): PlanFile {
  const strip = <T extends object>(x: T) => {
    const o: any = { ...x };
    delete o.archived;
    delete o.createdAt;
    delete o.order;
    delete o.doneAt;
    return o;
  };
  return {
    format: 'mein2027-plan',
    version: 1,
    leitsatz: data.settings.leitsatz,
    areas: data.areas.filter((a) => !a.archived).map(strip),
    goals: data.goals.filter((g) => !g.archived).map(strip),
    habits: data.habits.filter((h) => !h.archived).map(strip),
    milestones: data.milestones.filter((m) => !m.archived).map(strip),
  };
}
