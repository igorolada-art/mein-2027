// Erster Start: Plan importieren, Sicherung wiederherstellen oder leer starten.
import { useState } from 'react';
import type { Area } from '../types.ts';
import { useStore } from '../store.tsx';
import { readBackup } from '../lib/backup.ts';
import { YearArc } from '../components/Charts.tsx';
import { IconUpload } from '../components/Icons.tsx';
import { PlanInput } from './ClaudeUpdate.tsx';
import * as DB from '../lib/db.ts';

const DEFAULT_AREAS: Area[] = [
  { id: 'schule', name: 'Schule', color: '#5A7BD5' },
  { id: 'gesundheit', name: 'Gesundheit & Fitness', color: '#3E9E72' },
  { id: 'geld', name: 'Geld', color: '#CF9B2E' },
  { id: 'familie', name: 'Familie', color: '#C8684A' },
  { id: 'freunde', name: 'Freunde', color: '#9A6BC8' },
  { id: 'beziehung', name: 'Beziehung', color: '#D45C86' },
  { id: 'wachstum', name: 'Persönliches Wachstum', color: '#2F9AA6' },
  { id: 'freizeit', name: 'Freizeit & Spaß', color: '#7FA33A' },
  { id: 'alltag', name: 'Alltag & Organisation', color: '#8C7B6B' },
];

export function Onboarding() {
  const { data, actions } = useStore();
  const [err, setErr] = useState('');
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
  const ios = /iPhone|iPad/.test(navigator.userAgent);

  async function restore(f?: File) {
    if (!f) return;
    const r = await readBackup(await f.text());
    if (!r.ok || !r.data) return setErr(r.error ?? 'Unbekannter Fehler');
    await actions.replaceData({ ...r.data, settings: { ...r.data.settings, onboarded: true } });
  }

  async function startEmpty() {
    await DB.putItems('areas', DEFAULT_AREAS);
    await actions.replaceData({
      ...data,
      areas: DEFAULT_AREAS,
      settings: { ...data.settings, onboarded: true, startedAt: new Date().toISOString() },
    });
  }

  return (
    <div className="app">
      <div className="screen" style={{ paddingBottom: 'calc(var(--safe-bottom) + 40px)' }}>
        <div className="hero">
          <YearArc progress={0} />
          <div className="eyebrow" style={{ paddingTop: 10 }}>
            Willkommen
          </div>
          <h1 style={{ fontSize: 58 }}>Mein 2027</h1>
          <p className="muted" style={{ maxWidth: '75%' }}>
            Ziele, Gewohnheiten und Rückblick an einem Ort. Alles bleibt auf diesem Gerät.
          </p>
        </div>

        {ios && !standalone && (
          <div className="card notice">
            <div className="eyebrow">Tipp</div>
            <p className="small" style={{ margin: '6px 0 0' }}>
              Erst zum Home-Bildschirm hinzufügen: in Safari unten auf <b>Teilen</b> → <b>Zum Home-Bildschirm</b>. Dann die App von dort öffnen und hier weitermachen – sonst landen deine Daten im Browser statt in der App.
            </p>
          </div>
        )}

        <h2>Plan importieren</h2>
        <p className="muted small" style={{ marginTop: -4 }}>
          Füge den Inhalt deiner plan.json ein oder wähle die Datei.
        </p>
        <PlanInput source="plan.json" />

        <h2>Oder</h2>
        <div className="stack">
          <label className="btn block file-btn">
            <IconUpload /> Sicherung wiederherstellen
            <input type="file" accept=".json,application/json" onChange={(e) => restore(e.target.files?.[0])} />
          </label>
          {err && <p className="err">{err}</p>}
          <button className="btn block" onClick={startEmpty}>
            Leer starten
          </button>
        </div>
      </div>
    </div>
  );
}
