// Zentraler Datenspeicher: hält alles im Speicher und schreibt sofort nach IndexedDB.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppData, Goal, Habit, MetricLog, PlanFile, Settings } from './types.ts';
import * as DB from './lib/db.ts';
import { applyPlan } from './lib/plan.ts';
import { logKey, metricState, planKey } from './lib/stats.ts';
import { today } from './lib/dates.ts';

export const uid = (prefix = '') => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

type ListKey = DB.ListStore;
type Item<K extends ListKey> = AppData[K][number];

export interface Actions {
  upsert<K extends ListKey>(store: K, item: Item<K>): void;
  remove(store: ListKey, id: string): void;
  deleteGoal(goal: Goal): void;
  deleteHabit(habit: Habit): void;
  toggleHabit(habit: Habit, date: string, value?: number): void;
  setHabitPlan(habitId: string, week: string, days: number[]): void;
  setNote(date: string, text: string): void;
  updateSettings(patch: Partial<Settings>): void;
  logMetric(goalId: string, metricId: string, value: number, date?: string, source?: string): void;
  replaceData(data: AppData): Promise<void>;
  applyPlanFile(plan: PlanFile): Promise<void>;
  wipe(): Promise<void>;
  toast(msg: string): void;
}

interface Ctx {
  data: AppData;
  actions: Actions;
  toastMsg: string | null;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toastMsg, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number>(0);
  const dataRef = useRef<AppData | null>(null);
  dataRef.current = data;

  useEffect(() => {
    DB.loadAll()
      .then(setData)
      .catch((e) => setError(String(e?.message ?? e)));
    DB.requestPersistence();
  }, []);

  const toast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const fail = useCallback(
    (e: unknown) => {
      console.error(e);
      toast('Speichern fehlgeschlagen – bitte erneut versuchen.');
    },
    [toast],
  );

  const actions = useMemo<Actions>(() => {
    const set = (fn: (d: AppData) => AppData) => setData((d) => (d ? fn(d) : d));

    const upsert: Actions['upsert'] = (store, item) => {
      set((d) => {
        const list = d[store] as { id: string }[];
        const i = list.findIndex((x) => x.id === (item as { id: string }).id);
        const next = i >= 0 ? list.map((x, j) => (j === i ? item : x)) : [...list, item];
        return { ...d, [store]: next };
      });
      DB.putItem(store, item).catch(fail);
    };

    const remove: Actions['remove'] = (store, id) => {
      set((d) => ({ ...d, [store]: (d[store] as { id: string }[]).filter((x) => x.id !== id) }));
      DB.deleteItem(store, id).catch(fail);
    };

    const logMetric: Actions['logMetric'] = (goalId, metricId, value, date = today(), source) => {
      const log: MetricLog = { id: uid('m'), goalId, metricId, date, value, ...(source ? { source } : {}) };
      upsert('metricLogs', log);
    };

    return {
      upsert,
      remove,
      logMetric,
      toast,

      deleteGoal(goal) {
        const d = dataRef.current!;
        const ms = d.milestones.filter((m) => m.goalId === goal.id).map((m) => m.id);
        const logs = d.metricLogs.filter((l) => l.goalId === goal.id).map((l) => l.id);
        const habits = d.habits
          .filter((h) => h.goalId === goal.id || h.metricRef?.goalId === goal.id)
          .map((h) => {
            const { metricRef: _m, ...rest } = h;
            return { ...rest, goalId: undefined, areaId: h.areaId ?? goal.areaId };
          });
        set((x) => ({
          ...x,
          goals: x.goals.filter((g) => g.id !== goal.id),
          milestones: x.milestones.filter((m) => !ms.includes(m.id)),
          metricLogs: x.metricLogs.filter((l) => !logs.includes(l.id)),
          habits: x.habits.map((h) => habits.find((n) => n.id === h.id) ?? h),
        }));
        Promise.all([
          DB.deleteItem('goals', goal.id),
          DB.deleteItems('milestones', ms),
          DB.deleteItems('metricLogs', logs),
          DB.putItems('habits', habits),
        ]).catch(fail);
      },

      deleteHabit(habit) {
        const d = dataRef.current!;
        const logKeys = Object.keys(d.habitLogs).filter((k) => k.startsWith(habit.id + '|'));
        const planKeys = Object.keys(d.habitPlans).filter((k) => k.startsWith(habit.id + '|'));
        set((x) => {
          const habitLogs = { ...x.habitLogs };
          const habitPlans = { ...x.habitPlans };
          logKeys.forEach((k) => delete habitLogs[k]);
          planKeys.forEach((k) => delete habitPlans[k]);
          return { ...x, habits: x.habits.filter((h) => h.id !== habit.id), habitLogs, habitPlans };
        });
        Promise.all([
          DB.deleteItem('habits', habit.id),
          ...logKeys.map((k) => DB.deleteMap('habitLogs', k)),
          ...planKeys.map((k) => DB.deleteMap('habitPlans', k)),
        ]).catch(fail);
      },

      toggleHabit(habit, date, value) {
        const d = dataRef.current!;
        const key = logKey(habit.id, date);
        const wasDone = !!d.habitLogs[key];
        set((x) => {
          const habitLogs = { ...x.habitLogs };
          if (wasDone) delete habitLogs[key];
          else habitLogs[key] = true;
          return { ...x, habitLogs };
        });
        (wasDone ? DB.deleteMap('habitLogs', key) : DB.putMap('habitLogs', key, true)).catch(fail);

        // Gewohnheit mit Kennzahl: Messwert bzw. +1 mitschreiben / beim Abhaken-Zurücknehmen entfernen
        const ref = habit.metricRef;
        if (!ref) return;
        if (wasDone) {
          const ids = d.metricLogs.filter((l) => l.source === key).map((l) => l.id);
          set((x) => ({ ...x, metricLogs: x.metricLogs.filter((l) => !ids.includes(l.id)) }));
          DB.deleteItems('metricLogs', ids).catch(fail);
          return;
        }
        const goal = d.goals.find((g) => g.id === ref.goalId);
        const metric = goal?.metrics.find((m) => m.id === ref.metricId);
        if (!goal || !metric) return;
        if (metric.kind === 'count') {
          const cur = metricState(goal, metric, d.metricLogs).current ?? 0;
          logMetric(goal.id, metric.id, cur + 1, date, key);
        } else if (value != null && !Number.isNaN(value)) {
          logMetric(goal.id, metric.id, value, date, key);
        }
      },

      setHabitPlan(habitId, week, days) {
        const key = planKey(habitId, week);
        set((x) => {
          const habitPlans = { ...x.habitPlans };
          if (days.length) habitPlans[key] = days;
          else delete habitPlans[key];
          return { ...x, habitPlans };
        });
        (days.length ? DB.putMap('habitPlans', key, days) : DB.deleteMap('habitPlans', key)).catch(fail);
      },

      setNote(date, text) {
        set((x) => {
          const notes = { ...x.notes };
          if (text.trim()) notes[date] = text;
          else delete notes[date];
          return { ...x, notes };
        });
        (text.trim() ? DB.putMap('notes', date, text) : DB.deleteMap('notes', date)).catch(fail);
      },

      updateSettings(patch) {
        const next = { ...dataRef.current!.settings, ...patch };
        set((x) => ({ ...x, settings: next }));
        DB.saveSettings(next).catch(fail);
      },

      async replaceData(nd) {
        await DB.replaceAll(nd);
        setData(nd);
      },

      async applyPlanFile(plan) {
        const nd = applyPlan(dataRef.current!, plan);
        await Promise.all([
          DB.putItems('areas', nd.areas),
          DB.putItems('goals', nd.goals),
          DB.putItems('habits', nd.habits),
          DB.putItems('milestones', nd.milestones),
          DB.putItems('wheel', nd.wheel),
          DB.saveSettings(nd.settings),
        ]);
        setData(nd);
      },

      async wipe() {
        await DB.wipeAll();
        setData(DB.emptyData());
      },
    };
  }, [fail, toast]);

  if (error) {
    return (
      <div className="fatal">
        <h1>Daten konnten nicht geladen werden</h1>
        <p>{error}</p>
        <p>Tipp: Privates Surfen deaktivieren oder die App vom Homescreen starten.</p>
      </div>
    );
  }
  if (!data) return <div className="boot" />;
  return <StoreCtx.Provider value={{ data, actions, toastMsg }}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('StoreProvider fehlt');
  return c;
}
