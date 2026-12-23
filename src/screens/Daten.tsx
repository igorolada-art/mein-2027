// Daten sichern: Export/Import aller Daten inkl. Fotos, plan.json importieren.
import { useEffect, useState } from 'react';
import { useStore } from '../store.tsx';
import { makeBackup, readBackup, saveFile, type BackupCheck } from '../lib/backup.ts';
import { formatDate, today } from '../lib/dates.ts';
import { confirmAction } from '../components/UI.tsx';
import { IconSave, IconUpload } from '../components/Icons.tsx';
import { PlanInput } from './ClaudeUpdate.tsx';

export function Daten() {
  const { data, actions } = useStore();
  const [busy, setBusy] = useState(false);
  const [imp, setImp] = useState<BackupCheck | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [usage, setUsage] = useState<string>('');

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
    navigator.storage
      ?.estimate?.()
      .then((e) => e.usage != null && setUsage(`${(e.usage / 1024 / 1024).toLocaleString('de-DE', { maximumFractionDigits: 1 })} MB belegt`))
      .catch(() => {});
  }, []);

  const [ready, setReady] = useState<Blob | null>(null);

  async function doExport() {
    setBusy(true);
    try {
      const blob = ready ?? (await makeBackup(data));
      const r = await saveFile(blob, `mein2027-sicherung-${today()}.json`);
      setReady(r === 'needs-tap' ? blob : null);
      if (r === 'needs-tap') actions.toast('Sicherung ist bereit – tippe auf „Jetzt sichern“.');
      else if (r !== 'cancelled') {
        actions.updateSettings({ lastExport: new Date().toISOString(), exportSnoozeUntil: undefined });
        actions.toast(r === 'shared' ? 'Sicherung erstellt' : 'Sicherung heruntergeladen');
      }
    } catch (e) {
      console.error(e);
      actions.toast('Export fehlgeschlagen.');
    } finally {
      setBusy(false);
    }
  }

  async function pick(f?: File) {
    if (!f) return;
    setImp(await readBackup(await f.text()));
  }

  async function doImport() {
    if (!imp?.data) return;
    if (!confirmAction('Alle aktuellen Daten auf diesem Gerät werden durch die Sicherung ersetzt. Fortfahren?')) return;
    setBusy(true);
    try {
      await actions.replaceData({ ...imp.data, settings: { ...imp.data.settings, onboarded: true } });
      actions.toast('Sicherung wiederhergestellt');
      setImp(null);
    } catch (e) {
      console.error(e);
      actions.toast('Import fehlgeschlagen – deine Daten sind unverändert.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Daten sichern</h1>
      <p className="muted">
        Alles liegt nur auf diesem iPhone. Wenn du die App löschst, das iPhone wechselst oder Safari-Daten löschst, sind die Daten weg – außer du hast eine Sicherung. Die App erinnert dich einmal im Monat.
      </p>

      <div className="card">
        <div className="title">Sicherung erstellen</div>
        <div className="tiny muted" style={{ marginBottom: 12 }}>
          {data.settings.lastExport ? `Letzte Sicherung: ${formatDate(data.settings.lastExport.slice(0, 10))}` : 'Noch keine Sicherung'} · {data.photos.length} {data.photos.length === 1 ? 'Foto' : 'Fotos'}
          {usage ? ` · ${usage}` : ''}
        </div>
        <button className="btn primary block" disabled={busy} onClick={doExport}>
          <IconSave /> {busy ? 'Einen Moment …' : ready ? 'Jetzt sichern' : 'Alle Daten exportieren'}
        </button>
        <p className="tiny muted" style={{ marginBottom: 0 }}>
          Auf dem iPhone: im Teilen-Menü „In Dateien sichern“ wählen (z. B. iCloud Drive) oder an dich selbst schicken.
        </p>
      </div>

      <div className="card">
        <div className="title">Sicherung wiederherstellen</div>
        <div className="tiny muted" style={{ marginBottom: 12 }}>
          Ersetzt alle Daten auf diesem Gerät durch die Sicherung.
        </div>
        <label className="btn block file-btn">
          <IconUpload /> Sicherungsdatei wählen
          <input type="file" accept=".json,application/json" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {imp && !imp.ok && <p className="err">{imp.error}</p>}
        {imp?.ok && (
          <div style={{ marginTop: 12 }}>
            <div className="small">Sicherung vom {imp.exportedAt ? formatDate(imp.exportedAt.slice(0, 10)) : '?'}:</div>
            <ul className="small" style={{ margin: '6px 0 12px', paddingLeft: 18 }}>
              {Object.entries(imp.counts ?? {}).map(([k, v]) => (
                <li key={k}>
                  {k}: {v}
                </li>
              ))}
            </ul>
            <div className="btn-row">
              <button className="btn" onClick={() => setImp(null)}>
                Abbrechen
              </button>
              <button className="btn primary" disabled={busy} onClick={doImport}>
                Wiederherstellen
              </button>
            </div>
          </div>
        )}
      </div>

      <h2>Plan importieren</h2>
      <p className="muted small" style={{ marginTop: -4 }}>
        Für eine plan.json (z. B. aus dem Interview). Bestehender Verlauf bleibt erhalten.
      </p>
      <PlanInput source="plan.json" />

      <p className="tiny muted" style={{ marginTop: 20 }}>
        Speicher {persisted ? 'ist dauerhaft geschützt' : persisted === false ? 'nicht als dauerhaft markiert – App vom Homescreen starten' : 'Status unbekannt'}.
      </p>
    </>
  );
}
