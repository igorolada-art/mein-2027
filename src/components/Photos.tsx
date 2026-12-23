// Foto-Bausteine: Anzeige aus Blob, Auswahl + Verkleinerung + Bildunterschrift.
import { useEffect, useState } from 'react';
import type { Photo, PhotoKind } from '../types.ts';
import { resizeImage } from '../lib/image.ts';
import { uid, useStore } from '../store.tsx';
import { today } from '../lib/dates.ts';
import { IconCamera } from './Icons.tsx';

export function useObjectUrl(blob?: Blob): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return setUrl(undefined);
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

export function PhotoImg({ photo, alt }: { photo: Photo; alt?: string }) {
  const url = useObjectUrl(photo.blob);
  return url ? <img src={url} alt={alt ?? photo.caption} loading="lazy" /> : <div style={{ aspectRatio: '4/3', background: 'var(--line)' }} />;
}

/** Formular: Foto wählen (Kamera oder Mediathek), Satz schreiben, speichern */
export function PhotoForm({
  kind,
  date = today(),
  existing,
  captionLabel = 'Ein Satz dazu',
  onDone,
}: {
  kind: PhotoKind;
  date?: string;
  existing?: Photo;
  captionLabel?: string;
  onDone: () => void;
}) {
  const { actions } = useStore();
  const [blob, setBlob] = useState<Blob | undefined>(existing?.blob);
  const [caption, setCaption] = useState(existing?.caption ?? '');
  const [busy, setBusy] = useState(false);
  const url = useObjectUrl(blob);

  async function pick(f?: File) {
    if (!f) return;
    setBusy(true);
    try {
      setBlob(await resizeImage(f));
    } catch {
      actions.toast('Dieses Bild konnte nicht gelesen werden.');
    } finally {
      setBusy(false);
    }
  }

  function save() {
    if (!blob) return;
    const p: Photo = {
      id: existing?.id ?? uid('p'),
      kind,
      date: existing?.date ?? date,
      caption: caption.trim(),
      blob,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    actions.upsert('photos', p);
    actions.toast('Foto gespeichert');
    onDone();
  }

  return (
    <div>
      {url && <img className="photo-preview" src={url} alt="Vorschau" />}
      <label className="btn block file-btn" style={{ marginBottom: 12 }}>
        <IconCamera /> {busy ? 'Wird verkleinert …' : blob ? 'Anderes Foto wählen' : 'Foto aufnehmen oder wählen'}
        <input type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      <label className="field">
        <span>{captionLabel}</span>
        <input className="input" value={caption} maxLength={kind === 'diary' ? 160 : 240} onChange={(e) => setCaption(e.target.value)} placeholder={kind === 'diary' ? 'Was war heute?' : 'Worum geht es?'} />
      </label>
      <button className="btn primary block" disabled={!blob || busy} onClick={save}>
        Speichern
      </button>
    </div>
  );
}
