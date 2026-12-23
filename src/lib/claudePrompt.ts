// Prompt für „Plan mit Claude aktualisieren“: aktueller Stand + JSON-Format.
import type { AppData } from '../types.ts';
import { currentPlan } from './plan.ts';
import { addDays, formatDate, today } from './dates.ts';
import { fmtNum, goalProgress, lastWeeks, metricState, pct, streak, weekCount } from './stats.ts';

export function buildClaudePrompt(data: AppData, now = today()): string {
  const lines: string[] = [];
  const area = (id?: string) => data.areas.find((a) => a.id === id)?.name ?? '–';

  lines.push(`Du hilfst mir, meinen persönlichen Jahresplan für 2027 zu aktualisieren. Heute ist der ${formatDate(now)}.`);
  lines.push('');
  lines.push('## Mein aktueller Stand');
  lines.push('');
  lines.push('### Ziele');
  for (const g of data.goals.filter((x) => !x.archived)) {
    lines.push(`- ${g.title} (${area(g.areaId)}${g.bigThree ? ', Big Three' : ''}) – Fortschritt ${pct(goalProgress(data, g))}, Frist ${formatDate(g.deadline)}`);
    for (const m of g.metrics) {
      const st = metricState(g, m, data.metricLogs);
      lines.push(`  - ${m.label}: Start ${fmtNum(st.start, m.unit)}, aktuell ${fmtNum(st.current, m.unit)}, Ziel ${fmtNum(st.target, m.unit)}`);
    }
    if (g.firstStep) lines.push(`  - Erster Schritt: ${g.firstStepDone ? 'erledigt' : 'offen'}`);
  }
  lines.push('');
  lines.push('### Gewohnheiten (letzte 4 Wochen)');
  for (const h of data.habits.filter((x) => !x.archived)) {
    const st = streak(data, h, now);
    let done = 0;
    for (let i = 0; i < 28; i++) if (data.habitLogs[`${h.id}|${addDays(now, -i)}`]) done++;
    const extra = h.schedule.type === 'weekly' ? `, diese Woche ${weekCount(data.habitLogs, h, now)}/${h.schedule.times}` : '';
    lines.push(`- ${h.title}: ${done}× erledigt in 28 Tagen, Streak ${st.current} ${st.unit}${extra}`);
  }
  lines.push('');
  const weeks = lastWeeks(data, 4, now);
  lines.push(`### Wochenquote: ${weeks.map((w) => `${w.week.slice(5)} ${pct(w.rate)}`).join(' · ')}`);
  lines.push('');
  lines.push('### Meilensteine');
  for (const m of data.milestones.filter((x) => !x.archived).sort((a, b) => a.due.localeCompare(b.due))) {
    lines.push(`- [${m.done ? 'x' : ' '}] Q${m.quarter} ${m.title} (bis ${formatDate(m.due)})`);
  }
  const wheel = [...data.wheel].sort((a, b) => a.date.localeCompare(b.date));
  if (wheel.length) {
    const last = wheel[wheel.length - 1];
    const prev = wheel.length > 1 ? wheel[wheel.length - 2] : undefined;
    lines.push('');
    lines.push(`### Lebensrad (${formatDate(last.date)}${prev ? `, davor ${formatDate(prev.date)}` : ''})`);
    lines.push(
      data.areas
        .filter((a) => !a.archived)
        .map((a) => `${a.name} ${last.ratings[a.id] ?? '–'}${prev && prev.ratings[a.id] != null ? ` (vorher ${prev.ratings[a.id]})` : ''}`)
        .join(' · '),
    );
  }
  const reviews = [...data.reviews].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3);
  if (reviews.length) {
    lines.push('');
    lines.push('### Letzte Reflexionen');
    for (const r of reviews) {
      lines.push(`- ${r.type === 'week' ? 'Woche' : 'Monat'} ${r.period}: Gut: ${r.good || '–'} | Schwer: ${r.hard || '–'} | Nächstes Mal: ${r.next || '–'}`);
    }
  }
  lines.push('');
  lines.push('## Deine Aufgabe');
  lines.push('1. Schau dir meinen Stand an und frag mich zuerst, was ich ändern möchte – höchstens 3 Fragen auf einmal. Sprich unrealistische Pläne direkt an. Keine Motivationssprüche.');
  lines.push('2. Wenn wir uns einig sind, antworte mit dem KOMPLETTEN neuen Plan als JSON in genau diesem Format – nur das JSON, ohne Text davor oder danach.');
  lines.push('');
  lines.push('Regeln für das JSON:');
  lines.push('- Bestehende Einträge behalten ihre "id". Neue Einträge bekommen eine neue, kurze id (Kleinbuchstaben, Zahlen, Bindestriche).');
  lines.push('- Was im JSON fehlt, wird in der App archiviert (der Verlauf bleibt erhalten).');
  lines.push('- schedule.type: "daily" | "days" (days: 1=Mo … 7=So) | "weekly" (times: 1–7 pro Woche) | "monthly" (day: 1–28).');
  lines.push('- metrics[].kind: "value" (Messwert) oder "count" (Zähler). start/target sind Zahlen oder null; "targetDelta" = Ziel relativ zum ersten Messwert.');
  lines.push('- display: "bar" | "half" | "dots". Höchstens 3 Ziele mit "bigThree": true.');
  lines.push('- Daten im Format "YYYY-MM-DD". Meilensteine: "quarter" 1–4, "done": true/false.');
  lines.push('- Keine Messwerte, Häkchen oder Notizen ins JSON – die bleiben in der App.');
  lines.push('');
  lines.push('Mein aktueller Plan als JSON (bearbeite diesen):');
  lines.push('```json');
  lines.push(JSON.stringify(currentPlan(data), null, 2));
  lines.push('```');
  return lines.join('\n');
}
