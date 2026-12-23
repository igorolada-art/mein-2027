// Bilder: Vision Board, Fototagebuch (1 Foto + 1 Satz pro Tag), Zukunfts-Galerie.
import { useState } from 'react';
import type { Photo, PhotoKind } from '../types.ts';
import { useStore } from '../store.tsx';
import { Empty, Seg, Sheet, confirmAction } from '../components/UI.tsx';
import { PhotoForm, PhotoImg } from '../components/Photos.tsx';
import { IconPlus, IconTrash } from '../components/Icons.tsx';
import { formatLong, today } from '../lib/dates.ts';

const INFO: Record<PhotoKind, { title: string; text: string; caption: string }> = {
  vision: { title: 'Vision Board', text: 'Bilder davon, wie sich 2027 anfühlen soll.', caption: 'Wofür steht das Bild?' },
  diary: { title: 'Fototagebuch', text: 'Ein Foto und ein Satz pro Tag.', caption: 'Ein Satz zum Tag' },
  future: { title: 'Zukunft', text: 'Wo du hinwillst – Orte, Ziele, Träume (z. B. die Reise).', caption: 'Was ist das für dich?' },
};

export function Bilder() {
  const { data, actions } = useStore();
  const [kind, setKind] = useState<PhotoKind>('vision');
  const [form, setForm] = useState<{ existing?: Photo } | null>(null);
  const list = data.photos.filter((p) => p.kind === kind).sort((a, b) => (kind === 'diary' ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)));
  const todayDiary = data.photos.find((p) => p.kind === 'diary' && p.date === today());

  function del(p: Photo) {
    if (!confirmAction('Foto löschen?')) return;
    actions.remove('photos', p.id);
    setForm(null);
  }

  return (
    <>
      <div className="row-between">
        <h1>Bilder</h1>
        <button className="btn primary small" onClick={() => setForm(kind === 'diary' && todayDiary ? { existing: todayDiary } : {})}>
          <IconPlus size={16} /> {kind === 'diary' ? 'Heute' : 'Bild'}
        </button>
      </div>
      <Seg<PhotoKind>
        value={kind}
        onChange={setKind}
        options={[
          ['vision', 'Vision Board'],
          ['diary', 'Tagebuch'],
          ['future', 'Zukunft'],
        ]}
      />
      <p className="muted small" style={{ marginTop: -6 }}>
        {INFO[kind].text} Fotos werden verkleinert und nur auf diesem Gerät gespeichert.
      </p>

      {list.length === 0 && (
        <Empty title="Noch leer">
          <button className="btn" style={{ marginTop: 10 }} onClick={() => setForm({})}>
            Erstes Bild hinzufügen
          </button>
        </Empty>
      )}

      {kind === 'diary' ? (
        <div className="diary">
          {list.map((p) => (
            <button key={p.id} className="ph" onClick={() => setForm({ existing: p })}>
              <PhotoImg photo={p} />
              <div className="cap">
                <div className="eyebrow" style={{ marginBottom: 2 }}>
                  {formatLong(p.date)}
                </div>
                {p.caption}
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="masonry">
          {list.map((p) => (
            <button key={p.id} className="ph" onClick={() => setForm({ existing: p })}>
              <PhotoImg photo={p} />
              {p.caption && <div className="cap">{p.caption}</div>}
            </button>
          ))}
        </div>
      )}

      {form && (
        <Sheet
          title={form.existing ? INFO[kind].title : `Neu: ${INFO[kind].title}`}
          onClose={() => setForm(null)}
          actions={
            form.existing && (
              <button className="btn small danger" onClick={() => del(form.existing!)} aria-label="Foto löschen">
                <IconTrash size={16} />
              </button>
            )
          }
        >
          <PhotoForm kind={kind} existing={form.existing} captionLabel={INFO[kind].caption} onDone={() => setForm(null)} />
        </Sheet>
      )}
    </>
  );
}
