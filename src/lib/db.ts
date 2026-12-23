// IndexedDB-Zugriff. Alle Daten bleiben lokal auf dem Gerät.
import { openDB, type IDBPDatabase } from 'idb';
import type { AppData, Settings } from '../types.ts';

const DB_NAME = 'mein2027';
// Bei Schema-Änderungen Version erhöhen und unten eine Migration ergänzen –
// bestehende Daten bleiben bei App-Updates so erhalten.
const DB_VERSION = 1;

export const LIST_STORES = ['areas', 'goals', 'habits', 'milestones', 'metricLogs', 'tasks', 'reviews', 'wheel', 'photos'] as const;
export const MAP_STORES = ['habitLogs', 'habitPlans', 'notes'] as const;
export type ListStore = (typeof LIST_STORES)[number];
export type MapStore = (typeof MAP_STORES)[number];

export const DEFAULT_SETTINGS: Settings = {
  leitsatz: '',
  theme: 'auto',
};

let dbp: Promise<IDBPDatabase> | null = null;

export function db(): Promise<IDBPDatabase> {
  if (!dbp) {
    dbp = openDB(DB_NAME, DB_VERSION, {
      upgrade(d, oldVersion) {
        if (oldVersion < 1) {
          for (const s of LIST_STORES) d.createObjectStore(s, { keyPath: 'id' });
          for (const s of MAP_STORES) d.createObjectStore(s); // key = Schlüssel-String
          d.createObjectStore('kv');
        }
        // if (oldVersion < 2) { … künftige Migrationen … }
      },
    });
  }
  return dbp;
}

export function emptyData(): AppData {
  return {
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
    settings: { ...DEFAULT_SETTINGS },
  };
}

/** Stabile Reihenfolge: nach „order“, sonst Einfügereihenfolge (createdAt/id) */
export function sortByOrder<T extends { order?: number; createdAt?: string; id?: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    const oa = a.order ?? Number.MAX_SAFE_INTEGER;
    const ob = b.order ?? Number.MAX_SAFE_INTEGER;
    if (oa !== ob) return oa - ob;
    return (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || String(a.id).localeCompare(String(b.id));
  });
}

export const nextOrder = (list: { order?: number }[]) => list.reduce((m, x) => Math.max(m, x.order ?? 0), 0) + 1;

export async function loadAll(): Promise<AppData> {
  const d = await db();
  const data = emptyData();
  for (const s of LIST_STORES) (data as any)[s] = sortByOrder(await d.getAll(s));
  for (const s of MAP_STORES) {
    const tx = d.transaction(s);
    const map: Record<string, any> = {};
    let cur = await tx.store.openCursor();
    while (cur) {
      map[String(cur.key)] = cur.value;
      cur = await cur.continue();
    }
    (data as any)[s] = map;
  }
  data.settings = { ...DEFAULT_SETTINGS, ...((await d.get('kv', 'settings')) ?? {}) };
  return data;
}

export async function putItem(store: ListStore, item: unknown) {
  await (await db()).put(store, item);
}

export async function putItems(store: ListStore, items: unknown[]) {
  const tx = (await db()).transaction(store, 'readwrite');
  await Promise.all([...items.map((i) => tx.store.put(i)), tx.done]);
}

export async function deleteItem(store: ListStore, id: string) {
  await (await db()).delete(store, id);
}

export async function deleteItems(store: ListStore, ids: string[]) {
  const tx = (await db()).transaction(store, 'readwrite');
  await Promise.all([...ids.map((i) => tx.store.delete(i)), tx.done]);
}

export async function putMap(store: MapStore, key: string, value: unknown) {
  await (await db()).put(store, value, key);
}

export async function deleteMap(store: MapStore, key: string) {
  await (await db()).delete(store, key);
}

export async function saveSettings(s: Settings) {
  await (await db()).put('kv', s, 'settings');
}

/** Ersetzt alle Daten (für Import einer Sicherung) – in einer Transaktion */
export async function replaceAll(data: AppData) {
  const d = await db();
  const stores = [...LIST_STORES, ...MAP_STORES, 'kv'];
  const tx = d.transaction(stores, 'readwrite');
  const ops: Promise<unknown>[] = [];
  for (const s of LIST_STORES) {
    const st = tx.objectStore(s);
    ops.push(st.clear());
    for (const item of (data as any)[s]) ops.push(st.put(item));
  }
  for (const s of MAP_STORES) {
    const st = tx.objectStore(s);
    ops.push(st.clear());
    for (const [k, v] of Object.entries((data as any)[s])) ops.push(st.put(v, k));
  }
  ops.push(tx.objectStore('kv').put(data.settings, 'settings'));
  await Promise.all([...ops, tx.done]);
}

export async function wipeAll() {
  const d = await db();
  const stores = [...LIST_STORES, ...MAP_STORES, 'kv'];
  const tx = d.transaction(stores, 'readwrite');
  await Promise.all([...stores.map((s) => tx.objectStore(s).clear()), tx.done]);
}

/** Bittet den Browser, die Daten nicht automatisch zu löschen */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
