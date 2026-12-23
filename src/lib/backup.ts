// Komplette Datensicherung inkl. Fotos (als Base64 im JSON).
import type { AppData, Photo } from '../types.ts';
import { DEFAULT_SETTINGS, emptyData } from './db.ts';

export const BACKUP_FORMAT = 'mein2027-backup';

function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });
}

async function dataUrlToBlob(u: string): Promise<Blob> {
  const [head, b64] = u.split(',');
  const mime = head.match(/data:(.*?);base64/)?.[1] ?? 'image/jpeg';
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

export async function makeBackup(data: AppData): Promise<Blob> {
  const photos = await Promise.all(
    data.photos.map(async (p) => {
      const { blob, ...rest } = p;
      return { ...rest, image: await blobToDataUrl(blob) };
    }),
  );
  const out = {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    data: { ...data, photos },
  };
  return new Blob([JSON.stringify(out)], { type: 'application/json' });
}

export interface BackupCheck {
  ok: boolean;
  error?: string;
  data?: AppData;
  exportedAt?: string;
  counts?: Record<string, number>;
}

export async function readBackup(text: string): Promise<BackupCheck> {
  let j: any;
  try {
    j = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Die Datei ist kein gültiges JSON.' };
  }
  if (j?.format !== BACKUP_FORMAT || !j.data) {
    if (j?.format === 'mein2027-plan') return { ok: false, error: 'Das ist eine Plan-Datei (plan.json). Importiere sie unter „Plan importieren“.' };
    return { ok: false, error: 'Das ist keine Sicherung dieser App.' };
  }
  const base = emptyData();
  const d = j.data;
  const data: AppData = { ...base };
  for (const k of ['areas', 'goals', 'habits', 'milestones', 'metricLogs', 'tasks', 'reviews', 'wheel'] as const) {
    if (d[k] !== undefined && !Array.isArray(d[k])) return { ok: false, error: `Fehlerhafte Sicherung: „${k}“.` };
    (data as any)[k] = d[k] ?? [];
  }
  for (const k of ['habitLogs', 'habitPlans', 'notes'] as const) (data as any)[k] = d[k] && typeof d[k] === 'object' ? d[k] : {};
  data.settings = { ...DEFAULT_SETTINGS, ...(d.settings ?? {}) };
  try {
    data.photos = await Promise.all(
      (Array.isArray(d.photos) ? d.photos : []).map(async (p: any): Promise<Photo> => {
        const { image, ...rest } = p;
        return { ...rest, blob: await dataUrlToBlob(image) };
      }),
    );
  } catch {
    return { ok: false, error: 'Fotos in der Sicherung sind beschädigt.' };
  }
  return {
    ok: true,
    data,
    exportedAt: j.exportedAt,
    counts: {
      Ziele: data.goals.filter((g) => !g.archived).length,
      Gewohnheiten: data.habits.filter((h) => !h.archived).length,
      'Abgehakte Gewohnheiten': Object.keys(data.habitLogs).length,
      Meilensteine: data.milestones.length,
      Notizen: Object.keys(data.notes).length,
      Fotos: data.photos.length,
    },
  };
}

/** Datei teilen (iPhone: „In Dateien sichern“) oder herunterladen */
export async function saveFile(blob: Blob, filename: string): Promise<'shared' | 'downloaded' | 'cancelled' | 'needs-tap'> {
  const file = new File([blob], filename, { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  const mobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (mobile && nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return 'shared';
    } catch (e: any) {
      if (e?.name === 'AbortError') return 'cancelled';
      // Safari: Teilen nur direkt nach einem Tippen – das Vorbereiten hat zu lange gedauert
      if (e?.name === 'NotAllowedError') return 'needs-tap';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}
