// „Plan mit Claude aktualisieren“ und plan.json importieren – mit Prüfung und Vorschau.
import { useState } from 'react';
import { useStore } from '../store.tsx';
import { buildClaudePrompt } from '../lib/claudePrompt.ts';
import { checkPlan, diffPlan, extractJson, type CheckResult } from '../lib/plan.ts';
import { IconCopy, IconUpload } from '../components/Icons.tsx';

export function ClaudeUpdate() {
  return (
    <>
      <h1>Plan mit Claude</h1>
      <p className="muted">
        1. Prompt kopieren und in einem neuen Chat mit Claude einfügen. 2. Mit Claude besprechen, was sich ändern soll. 3. Claudes JSON-Antwort hier einfügen – die App prüft sie und zeigt dir vorher, was sich ändert. Häkchen, Messwerte, Notizen und Fotos bleiben immer erhalten.
      </p>
      <CopyPrompt />
      <h2>Antwort einfügen</h2>
      <PlanInput source="Claude-Antwort" />
    </>
  );
}

function CopyPrompt() {
  const { data, actions } = useStore();
  const [shown, setShown] = useState(false);
  const prompt = buildClaudePrompt(data);
  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      actions.toast('Prompt kopiert – jetzt in Claude einfügen');
    } catch {
      setShown(true);
      actions.toast('Kopieren nicht möglich – Text unten markieren und kopieren.');
    }
  }
  return (
    <div className="card">
      <div className="row-between">
        <div>
          <div className="title">Prompt mit deinem Stand</div>
          <div className="tiny muted">{prompt.length.toLocaleString('de-DE')} Zeichen · Ziele, Gewohnheiten, Meilensteine, Lebensrad, JSON-Format</div>
        </div>
      </div>
      <div className="btn-row" style={{ marginTop: 12 }}>
        <button className="btn primary" onClick={copy}>
          <IconCopy /> Kopieren
        </button>
        <button className="btn" onClick={() => setShown((s) => !s)}>
          {shown ? 'Ausblenden' : 'Ansehen'}
        </button>
      </div>
      {shown && <textarea className="textarea code" readOnly value={prompt} style={{ marginTop: 12, minHeight: 240 }} onFocus={(e) => e.currentTarget.select()} />}
    </div>
  );
}

/** Eingabe für Plan-JSON (Einfügen oder Datei) → Prüfen → Vorschau → Übernehmen */
export function PlanInput({ source, onApplied }: { source: string; onApplied?: () => void }) {
  const { data, actions } = useStore();
  const [text, setText] = useState('');
  const [res, setRes] = useState<CheckResult | null>(null);
  const [busy, setBusy] = useState(false);

  function check(t = text) {
    try {
      setRes(checkPlan(extractJson(t)));
    } catch (e: any) {
      setRes({ ok: false, errors: [`Kein gültiges JSON: ${e?.message ?? e}`], warnings: [] });
    }
  }

  async function readFile(f?: File) {
    if (!f) return;
    const t = await f.text();
    setText(t);
    check(t);
  }

  async function apply() {
    if (!res?.plan) return;
    setBusy(true);
    try {
      await actions.applyPlanFile(res.plan);
      actions.toast('Plan übernommen');
      setText('');
      setRes(null);
      onApplied?.();
    } catch (e) {
      console.error(e);
      actions.toast('Übernehmen fehlgeschlagen.');
    } finally {
      setBusy(false);
    }
  }

  const diff = res?.ok && res.plan ? diffPlan(data, res.plan) : null;
  const nothing = diff && !diff.leitsatz && !diff.wheel && diff.groups.every((g) => !g.added.length && !g.changed.length && !g.archived.length);

  return (
    <div>
      <textarea
        className="textarea code"
        style={{ minHeight: 150 }}
        placeholder={`${source} hier einfügen …`}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setRes(null);
        }}
      />
      <div className="btn-row" style={{ marginTop: 10 }}>
        <button
          className="btn"
          onClick={async () => {
            try {
              const t = await navigator.clipboard.readText();
              setText(t);
              check(t);
            } catch {
              actions.toast('Bitte lange ins Feld tippen → „Einsetzen“.');
            }
          }}
        >
          Einfügen
        </button>
        <label className="btn file-btn">
          <IconUpload /> Datei
          <input type="file" accept=".json,application/json,text/plain" onChange={(e) => readFile(e.target.files?.[0])} />
        </label>
        <button className="btn primary" disabled={!text.trim()} onClick={() => check()}>
          Prüfen
        </button>
      </div>

      {res && !res.ok && (
        <div className="card err" style={{ marginTop: 14 }}>
          <b>Nicht übernommen – bitte Claude um Korrektur:</b>
          <ul>
            {res.errors.slice(0, 12).map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
          {res.errors.length > 12 && <div>… und {res.errors.length - 12} weitere</div>}
        </div>
      )}

      {diff && (
        <div className="card diff" style={{ marginTop: 14 }}>
          <div className="eyebrow">Vorschau</div>
          {res!.warnings.map((w, i) => (
            <p key={i} className="small" style={{ color: '#c38a1f' }}>
              ⚠ {w}
            </p>
          ))}
          {nothing && <p>Keine Änderungen gegenüber deinem aktuellen Plan.</p>}
          {diff.leitsatz !== undefined && (
            <>
              <h4>Leitsatz</h4>
              <p className="small chg">„{diff.leitsatz}“</p>
            </>
          )}
          {diff.groups.map((g) =>
            g.added.length || g.changed.length || g.archived.length ? (
              <div key={g.label}>
                <h4>{g.label}</h4>
                <ul>
                  {g.added.map((x) => (
                    <li key={'a' + x} className="add">
                      + neu: {x}
                    </li>
                  ))}
                  {g.changed.map((x) => (
                    <li key={'c' + x} className="chg">
                      ~ geändert: {x}
                    </li>
                  ))}
                  {g.archived.map((x) => (
                    <li key={'r' + x} className="arc">
                      − archiviert: {x}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
          {diff.wheel && <p className="small add">+ Lebensrad-Bewertung vom {res!.plan!.wheel!.date}</p>}
          <p className="tiny muted">Archivierte Einträge verschwinden aus den Listen, ihr Verlauf bleibt gespeichert.</p>
          <div className="btn-row">
            <button className="btn" onClick={() => setRes(null)}>
              Abbrechen
            </button>
            <button className="btn primary" disabled={busy || !!nothing} onClick={apply}>
              Übernehmen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
