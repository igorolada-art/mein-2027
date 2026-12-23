// Einstellungen: Leitsatz, Design, Lebensbereiche & Farben, Daten löschen.
import { useState } from 'react';
import type { Area } from '../types.ts';
import { uid, useStore } from '../store.tsx';
import { Field, Seg, Sheet, confirmAction, cssVar } from '../components/UI.tsx';
import { IconEdit, IconPlus } from '../components/Icons.tsx';
import { nextOrder } from '../lib/db.ts';

const PALETTE = ['#5A7BD5', '#3E9E72', '#CF9B2E', '#C8684A', '#9A6BC8', '#D45C86', '#2F9AA6', '#7FA33A', '#8C7B6B', '#4A4A9E', '#B5533C', '#5E8C8C'];

export function Einstellungen() {
  const { data, actions } = useStore();
  const [leitsatz, setLeitsatz] = useState(data.settings.leitsatz);
  const [edit, setEdit] = useState<Area | null>(null);

  return (
    <>
      <h1>Einstellungen</h1>

      <h2>Leitsatz</h2>
      <textarea className="textarea" value={leitsatz} maxLength={140} onChange={(e) => setLeitsatz(e.target.value)} onBlur={() => actions.updateSettings({ leitsatz: leitsatz.trim() })} />

      <h2>Design</h2>
      <Seg<'auto' | 'light' | 'dark'>
        value={data.settings.theme}
        onChange={(t) => actions.updateSettings({ theme: t })}
        options={[
          ['auto', 'Automatisch'],
          ['light', 'Hell'],
          ['dark', 'Dunkel'],
        ]}
      />

      <div className="row-between">
        <h2>Lebensbereiche</h2>
        <button className="btn small" onClick={() => setEdit({ id: '', name: '', color: PALETTE[data.areas.length % PALETTE.length] })}>
          <IconPlus size={16} /> Neu
        </button>
      </div>
      <p className="muted small" style={{ marginTop: -4 }}>
        Jeder Bereich hat eine feste Farbe, die überall wiederkehrt – auch im Lebensrad.
      </p>
      <div className="list">
        {data.areas
          .filter((a) => !a.archived)
          .map((a) => (
            <button key={a.id} className="item" onClick={() => setEdit(a)}>
              <span className="dot" style={{ ...cssVar(a.color), width: 14, height: 14 }} />
              <div className="grow title">{a.name}</div>
              <IconEdit className="chev" />
            </button>
          ))}
      </div>

      <h2>Alles zurücksetzen</h2>
      <p className="muted small" style={{ marginTop: -4 }}>
        Löscht alle Ziele, Häkchen, Notizen und Fotos auf diesem Gerät. Mach vorher eine Sicherung.
      </p>
      <button
        className="btn danger block"
        onClick={async () => {
          if (!confirmAction('Wirklich ALLE Daten auf diesem Gerät löschen? Das lässt sich nicht rückgängig machen.')) return;
          if (!confirmAction('Letzte Rückfrage: Hast du eine Sicherung? Jetzt alles löschen?')) return;
          await actions.wipe();
        }}
      >
        Alle Daten löschen
      </button>

      {edit && <AreaEditor area={edit} onClose={() => setEdit(null)} />}
    </>
  );
}

function AreaEditor({ area, onClose }: { area: Area; onClose: () => void }) {
  const { data, actions } = useStore();
  const [name, setName] = useState(area.name);
  const [color, setColor] = useState(area.color);
  const used = data.goals.some((g) => g.areaId === area.id && !g.archived) || data.habits.some((h) => h.areaId === area.id && !h.archived);

  function save() {
    if (!name.trim()) return actions.toast('Bitte einen Namen eingeben.');
    actions.upsert('areas', { ...area, id: area.id || uid('a'), name: name.trim(), color, order: area.order ?? nextOrder(data.areas) });
    onClose();
  }

  return (
    <Sheet title={area.id ? 'Bereich bearbeiten' : 'Neuer Bereich'} onClose={onClose}>
      <Field label="Name">
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <div className="field">
        <span className="small muted">Farbe</span>
        <div className="colorpick" style={{ marginTop: 6 }}>
          {PALETTE.map((c) => (
            <button key={c} className={c.toLowerCase() === color.toLowerCase() ? 'on' : ''} style={cssVar(c)} onClick={() => setColor(c)} aria-label={`Farbe ${c}`} />
          ))}
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Eigene Farbe" style={{ width: 36, height: 36, border: 0, padding: 0, background: 'none' }} />
        </div>
      </div>
      <button className="btn primary block" onClick={save}>
        Speichern
      </button>
      {area.id && (
        <>
          <div className="spacer" />
          <button
            className="btn danger block"
            disabled={used}
            onClick={() => {
              if (!confirmAction(`Bereich „${area.name}“ ausblenden? Er verschwindet aus dem Lebensrad, frühere Bewertungen bleiben gespeichert.`)) return;
              actions.upsert('areas', { ...area, archived: true });
              onClose();
            }}
          >
            {used ? 'Wird noch von Zielen genutzt' : 'Bereich ausblenden'}
          </button>
        </>
      )}
    </Sheet>
  );
}
