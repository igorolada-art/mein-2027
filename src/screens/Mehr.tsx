// Mehr: Rückblick, Bilder, Plan mit Claude, Datensicherung, Einstellungen.
import type { ReactNode } from 'react';
import { useNav, type MehrPage } from '../nav.tsx';
import { useStore } from '../store.tsx';
import { IconImage, IconNext, IconReview, IconSave, IconSettings, IconSpark } from '../components/Icons.tsx';
import { TopBar, cssVar } from '../components/UI.tsx';
import { Rueckblick } from './Rueckblick.tsx';
import { Bilder } from './Bilder.tsx';
import { ClaudeUpdate } from './ClaudeUpdate.tsx';
import { Daten } from './Daten.tsx';
import { Einstellungen } from './Einstellungen.tsx';
import { formatDate } from '../lib/dates.ts';

const PAGES: Record<Exclude<MehrPage, 'menu'>, { title: string; el: () => ReactNode }> = {
  rueckblick: { title: 'Rückblick', el: () => <Rueckblick /> },
  bilder: { title: 'Bilder', el: () => <Bilder /> },
  claude: { title: 'Plan mit Claude', el: () => <ClaudeUpdate /> },
  daten: { title: 'Daten sichern', el: () => <Daten /> },
  einstellungen: { title: 'Einstellungen', el: () => <Einstellungen /> },
};

export function Mehr() {
  const nav = useNav();
  const { data } = useStore();
  if (nav.mehr !== 'menu') {
    const p = PAGES[nav.mehr];
    return (
      <div className="screen">
        <TopBar onBack={() => nav.openMehr('menu')} backLabel="Mehr" />
        {p.el()}
      </div>
    );
  }
  const rows: { id: MehrPage; title: string; sub: string; icon: ReactNode; color: string; alert?: boolean }[] = [
    { id: 'rueckblick', title: 'Rückblick', sub: 'Woche, Monat, Lebensrad neu bewerten', icon: <IconReview />, color: '#5A7BD5' },
    { id: 'bilder', title: 'Bilder', sub: 'Vision Board, Fototagebuch, Zukunft', icon: <IconImage />, color: '#D45C86' },
    { id: 'claude', title: 'Plan mit Claude aktualisieren', sub: 'Prompt kopieren, Antwort einfügen, prüfen', icon: <IconSpark />, color: '#CF9B2E' },
    {
      id: 'daten',
      title: 'Daten sichern',
      sub: data.settings.lastExport ? `Letzte Sicherung: ${formatDate(data.settings.lastExport.slice(0, 10))}` : 'Noch keine Sicherung',
      icon: <IconSave />,
      color: '#3E9E72',
      alert: nav.exportDue,
    },
    { id: 'einstellungen', title: 'Einstellungen', sub: 'Leitsatz, Design, Bereiche & Farben', icon: <IconSettings />, color: '#8C7B6B' },
  ];
  return (
    <div className="screen">
      <div className="topbar" />
      <h1>Mehr</h1>
      <div className="spacer" />
      <div className="list menu">
        {rows.map((r) => (
          <button key={r.id} className="item" onClick={() => nav.openMehr(r.id)}>
            <span className="ico" style={cssVar(r.color)}>
              {r.icon}
            </span>
            <div className="grow">
              <div className="title">{r.title}</div>
              <div className="sub" style={r.alert ? { color: 'var(--danger)' } : undefined}>
                {r.alert ? 'Sicherung fällig · ' : ''}
                {r.sub}
              </div>
            </div>
            <IconNext className="chev" />
          </button>
        ))}
      </div>
      <p className="tiny muted center" style={{ marginTop: 24 }}>
        Alle Daten und Fotos bleiben nur auf diesem Gerät.
        <br />
        Version {__APP_VERSION__}
      </p>
    </div>
  );
}
