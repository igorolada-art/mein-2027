// Tests für Datums-, Auswertungs- und Plan-Logik. Aufruf: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { addDays, isoWeekday, quarterOf, weekKey, weekStart } from './dates.ts';
import { metricState, showOnDay, streak, weekRate } from './stats.ts';
import { applyPlan, checkPlan, diffPlan, extractJson } from './plan.ts';
import type { AppData, Habit } from '../types.ts';

const empty = (): AppData => ({
  areas: [],
  goals: [],
  habits: [],
  milestones: [],
  metricLogs: [],
  tasks: [],
  reviews: [],
  wheel: [],
  photos: [],
  habitLogs: {},
  habitPlans: {},
  notes: {},
  settings: { leitsatz: '', theme: 'auto' },
});

test('Datum: ISO-Wochen und Quartale', () => {
  assert.equal(weekKey('2027-01-01'), '2026-W53'); // Freitag → letzte Woche 2026
  assert.equal(weekKey('2027-01-04'), '2027-W01');
  assert.equal(weekKey('2027-01-11'), '2027-W02');
  assert.equal(weekKey('2026-10-22'), '2026-W43'); // Sommerzeit
  assert.equal(weekKey('2027-07-01'), '2027-W26');
  assert.equal(weekKey('2027-12-31'), '2027-W52');
  assert.equal(isoWeekday('2027-01-03'), 7);
  assert.equal(weekStart('2027-01-03'), '2026-12-28');
  assert.equal(addDays('2027-03-31', 1), '2027-04-01');
  assert.equal(quarterOf('2027-07-01'), 3);
});

// plan.json ist privat (.gitignore) – fehlt sie, werden die Plan-Tests übersprungen
const planUrl = new URL('../../plan.json', import.meta.url);
const hasPlan = existsSync(planUrl);
const plan = hasPlan ? JSON.parse(readFileSync(planUrl, 'utf8').replace(/^﻿/, '')) : null;

test('plan.json ist gültig', { skip: !hasPlan }, () => {
  const r = checkPlan(plan);
  assert.deepEqual(r.errors, []);
  assert.ok(r.ok);
  assert.equal(r.plan!.goals.filter((g) => g.bigThree).length, 3);
});

test('Plan übernehmen und erneut übernehmen behält Verlauf', { skip: !hasPlan }, () => {
  const r = checkPlan(plan);
  let d = applyPlan(empty(), r.plan!);
  assert.equal(d.goals.length, 7);
  d.habitLogs['lesen|2027-01-02'] = true;
  d.metricLogs.push({ id: 'x', goalId: 'koerper', metricId: 'gewicht', date: '2027-01-04', value: 79.4 });
  d.milestones = d.milestones.map((m) => (m.id === 'fuehrerschein' ? { ...m, done: true, doneAt: '2027-01-15' } : m));
  // Claude entfernt ein Ziel und ändert ein anderes
  const next = structuredClone(r.plan!);
  next.goals = next.goals.filter((g) => g.id !== 'handstand');
  next.habits = next.habits.filter((h) => h.goalId !== 'handstand');
  next.milestones = next.milestones.filter((m) => m.goalId !== 'handstand');
  next.goals[0].title = 'Abi: 13,5 Punkte';
  const diff = diffPlan(d, next);
  const goals = diff.groups.find((g) => g.label === 'Ziele')!;
  assert.deepEqual(goals.archived, ['10 Sekunden freier Handstand']);
  assert.deepEqual(goals.changed, ['Abi: 13,5 Punkte']);
  d = applyPlan(d, next);
  assert.ok(d.goals.find((g) => g.id === 'handstand')!.archived);
  assert.equal(d.habitLogs['lesen|2027-01-02'], true);
  assert.equal(d.metricLogs.length, 1);
  assert.equal(d.milestones.find((m) => m.id === 'fuehrerschein')!.done, true);
});

test('Ungültige Antwort wird abgelehnt', { skip: !hasPlan }, () => {
  const bad = structuredClone(plan);
  bad.goals[0].areaId = 'gibtsnicht';
  bad.habits[0].schedule = { type: 'weekly', times: 9 };
  const r = checkPlan(bad);
  assert.equal(r.ok, false);
  assert.equal(r.errors.length, 2);
  assert.deepEqual(extractJson('Hier:\n```json\n{"a":1}\n```\nFertig'), { a: 1 });
});

test('Gewohnheiten: Fälligkeit, Wochenplan, Streak, Quote', () => {
  const d = empty();
  const gym: Habit = { id: 'gym', title: 'Gym', schedule: { type: 'weekly', times: 3 }, start: '2027-01-04' };
  const lesen: Habit = { id: 'lesen', title: 'Lesen', schedule: { type: 'daily' }, start: '2027-01-04' };
  const monat: Habit = { id: 'm', title: 'M', schedule: { type: 'monthly', day: 1 }, start: '2027-01-01' };
  d.habits = [gym, lesen, monat];
  // ohne Plan: täglich sichtbar, bis 3× erledigt
  assert.ok(showOnDay(d, gym, '2027-01-05'));
  d.habitPlans['gym|2027-W01'] = [4, 6];
  assert.ok(!showOnDay(d, gym, '2027-01-05'));
  assert.ok(showOnDay(d, gym, '2027-01-07'));
  assert.ok(!showOnDay(d, lesen, '2027-01-03')); // vor Start
  // Streak lesen: 4.–6. erledigt, heute (7.) offen → 3
  for (const x of ['2027-01-04', '2027-01-05', '2027-01-06']) d.habitLogs[`lesen|${x}`] = true;
  assert.equal(streak(d, lesen, '2027-01-07').current, 3);
  d.habitLogs['m|2027-01-03'] = true;
  assert.ok(!showOnDay(d, monat, '2027-01-20'));
  assert.ok(showOnDay(d, monat, '2027-02-01'));
  const wr = weekRate(d, '2027-01-06', '2027-01-06');
  // lesen: 3 von 3, gym: ceil(3*3/7)=2 erwartet, 0 erledigt
  assert.equal(wr.expected, 5);
  assert.equal(wr.done, 3);
});

test('Kennzahl mit targetDelta', () => {
  const goal = { id: 'k', title: 'K', areaId: 'a', bigThree: false, deadline: '2027-12-31', display: 'bar' as const, metrics: [{ id: 'b', label: 'Bauch', unit: 'cm', start: null, target: null, targetDelta: -5, kind: 'value' as const }] };
  const st = metricState(goal, goal.metrics[0], [
    { id: '1', goalId: 'k', metricId: 'b', date: '2027-01-01', value: 92 },
    { id: '2', goalId: 'k', metricId: 'b', date: '2027-02-01', value: 90 },
  ]);
  assert.equal(st.start, 92);
  assert.equal(st.target, 87);
  assert.equal(st.progress, 0.4);
});
