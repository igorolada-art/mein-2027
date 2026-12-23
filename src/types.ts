// Datenmodell der App. Alle Bereiche lesen aus denselben Daten.

export type ISODate = string; // 'YYYY-MM-DD' (lokales Datum)

export interface Area {
  id: string;
  name: string;
  color: string;
  archived?: boolean;
  /** Sortierung (IndexedDB liefert sonst nach id sortiert) */
  order?: number;
}

export interface Metric {
  id: string;
  label: string;
  unit: string;
  start: number | null;
  target: number | null;
  /** Ziel relativ zum ersten Messwert (z. B. −5 cm), falls start/target noch fehlen */
  targetDelta?: number;
  /** count = Zähler mit +1-Button, value = Messwert */
  kind: 'value' | 'count';
}

export type GoalDisplay = 'bar' | 'half' | 'dots';

export interface Goal {
  id: string;
  title: string;
  areaId: string;
  bigThree: boolean;
  description?: string;
  metrics: Metric[];
  deadline: ISODate;
  display: GoalDisplay;
  weeklyHours?: number;
  obstacle?: string;
  firstStep?: string;
  firstStepDone?: boolean;
  ideas?: string[];
  archived?: boolean;
  createdAt?: string;
  order?: number;
}

/** days: ISO-Wochentage 1 = Mo … 7 = So */
export type Schedule =
  | { type: 'daily' }
  | { type: 'days'; days: number[] }
  | { type: 'weekly'; times: number }
  | { type: 'monthly'; day: number };

export interface Habit {
  id: string;
  title: string;
  goalId?: string;
  areaId?: string;
  schedule: Schedule;
  start: ISODate;
  note?: string;
  metricRef?: { goalId: string; metricId: string };
  action?: 'weekplan';
  archived?: boolean;
  order?: number;
}

export interface Milestone {
  id: string;
  goalId?: string;
  areaId?: string;
  quarter: 1 | 2 | 3 | 4;
  title: string;
  due: ISODate;
  done?: boolean;
  doneAt?: ISODate;
  archived?: boolean;
  order?: number;
}

export interface MetricLog {
  id: string;
  goalId: string;
  metricId: string;
  date: ISODate;
  value: number;
  /** 'habitId|date', wenn der Eintrag über eine Gewohnheit entstand */
  source?: string;
}

export interface Task {
  id: string;
  date: ISODate;
  title: string;
  done: boolean;
  goalId?: string;
}

export interface Review {
  id: string; // 'week:2027-W03' | 'month:2027-01'
  type: 'week' | 'month';
  period: string;
  good: string;
  hard: string;
  next: string;
  updatedAt: string;
}

export interface WheelRating {
  id: string;
  date: ISODate;
  ratings: Record<string, number>;
}

export type PhotoKind = 'vision' | 'diary' | 'future';

export interface Photo {
  id: string;
  kind: PhotoKind;
  date: ISODate;
  caption: string;
  blob: Blob;
  goalId?: string;
  createdAt: string;
}

export interface Settings {
  leitsatz: string;
  theme: 'auto' | 'light' | 'dark';
  lastExport?: string;
  exportSnoozeUntil?: ISODate;
  onboarded?: boolean;
  startedAt?: string;
  planImportedAt?: string;
}

export interface AppData {
  areas: Area[];
  goals: Goal[];
  habits: Habit[];
  milestones: Milestone[];
  metricLogs: MetricLog[];
  tasks: Task[];
  reviews: Review[];
  wheel: WheelRating[];
  photos: Photo[];
  /** key: 'habitId|YYYY-MM-DD' */
  habitLogs: Record<string, true>;
  /** key: 'habitId|YYYY-Www' → geplante ISO-Wochentage */
  habitPlans: Record<string, number[]>;
  /** key: Datum */
  notes: Record<string, string>;
  settings: Settings;
}

/** Austauschformat für plan.json und „Plan mit Claude aktualisieren“ */
export interface PlanFile {
  format: 'mein2027-plan';
  version: 1;
  leitsatz?: string;
  areas: Area[];
  goals: Goal[];
  habits: Habit[];
  milestones: Milestone[];
  wheel?: { date: ISODate; ratings: Record<string, number> };
}
