// Datums-Helfer – immer lokales Datum als 'YYYY-MM-DD'.

export const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // Mittag → keine Sommerzeit-Probleme
}

export function today(): string {
  return toISO(new Date());
}

export function addDays(s: string, n: number): string {
  const d = fromISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** ISO-Wochentag: 1 = Mo … 7 = So */
export function isoWeekday(s: string): number {
  const wd = fromISO(s).getDay();
  return wd === 0 ? 7 : wd;
}

/** Montag der Woche */
export function weekStart(s: string): string {
  return addDays(s, 1 - isoWeekday(s));
}

/** ISO-Wochenschlüssel 'YYYY-Www' */
export function weekKey(s: string): string {
  const d = fromISO(s);
  const day = isoWeekday(s);
  d.setDate(d.getDate() + 4 - day); // Donnerstag derselben Woche
  const year = d.getFullYear();
  const jan1 = new Date(year, 0, 1, 12);
  // runden statt abschneiden: Sommerzeit verschiebt die Differenz um eine Stunde
  const days = Math.round((d.getTime() - jan1.getTime()) / 86400000);
  const week = Math.floor(days / 7) + 1;
  return `${year}-W${pad(week)}`;
}

export function weekNumber(s: string): number {
  return Number(weekKey(s).split('-W')[1]);
}

export function monthKey(s: string): string {
  return s.slice(0, 7);
}

export function quarterOf(s: string): 1 | 2 | 3 | 4 {
  return (Math.floor((Number(s.slice(5, 7)) - 1) / 3) + 1) as 1 | 2 | 3 | 4;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86400000);
}

export function daysInMonth(s: string): number {
  const d = fromISO(s);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

const WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const WD_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export const weekdayShort = (iso: number) => WD_SHORT[iso - 1];
export const monthName = (m: number) => MONTHS[m];

export function formatLong(s: string): string {
  const d = fromISO(s);
  return `${WD[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}`;
}

export function formatShort(s: string): string {
  const d = fromISO(s);
  return `${d.getDate()}.${d.getMonth() + 1}.`;
}

export function formatDate(s: string): string {
  const d = fromISO(s);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function formatMonth(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function isValidISO(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return toISO(fromISO(s)) === s;
}
