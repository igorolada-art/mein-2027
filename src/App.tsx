import { useEffect, useMemo, useState } from 'react';
import { useStore } from './store.tsx';
import { NavCtx, type MehrPage, type Nav, type SheetState, type Tab } from './nav.tsx';
import { IconGoals, IconMore, IconProgress, IconToday, IconYear } from './components/Icons.tsx';
import { Heute } from './screens/Heute.tsx';
import { Ziele } from './screens/Ziele.tsx';
import { Uebersicht } from './screens/Uebersicht.tsx';
import { Fortschritt } from './screens/Fortschritt.tsx';
import { Mehr } from './screens/Mehr.tsx';
import { Onboarding } from './screens/Onboarding.tsx';
import { GoalDetail } from './editors/GoalDetail.tsx';
import { GoalEditor } from './editors/GoalEditor.tsx';
import { HabitEditor } from './editors/HabitEditor.tsx';
import { MilestoneEditor } from './editors/MilestoneEditor.tsx';
import { WeekPlan } from './editors/WeekPlan.tsx';
import { daysBetween, today } from './lib/dates.ts';

const TABS: { id: Tab; label: string; Icon: typeof IconToday }[] = [
  { id: 'heute', label: 'Heute', Icon: IconToday },
  { id: 'ziele', label: 'Ziele', Icon: IconGoals },
  { id: 'jahr', label: '2027', Icon: IconYear },
  { id: 'fortschritt', label: 'Fortschritt', Icon: IconProgress },
  { id: 'mehr', label: 'Mehr', Icon: IconMore },
];

export function App() {
  const { data, toastMsg } = useStore();
  const [tab, setTabState] = useState<Tab>('heute');
  const [mehr, setMehr] = useState<MehrPage>('menu');
  const [sheet, setSheet] = useState<SheetState>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [data.settings.onboarded]);

  // Design: Auto / Hell / Dunkel
  useEffect(() => {
    const t = data.settings.theme;
    if (t === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
  }, [data.settings.theme]);

  // Monatliche Erinnerung an die Datensicherung
  const exportDue = useMemo(() => {
    const s = data.settings;
    if (!s.onboarded) return false;
    const ref = s.lastExport ?? s.startedAt ?? s.planImportedAt;
    if (!ref) return false;
    if (s.exportSnoozeUntil && s.exportSnoozeUntil > today()) return false;
    return daysBetween(ref.slice(0, 10), today()) >= 30;
  }, [data.settings]);

  const nav: Nav = useMemo(
    () => ({
      tab,
      setTab: (t) => {
        if (t === 'mehr' && tab === 'mehr') setMehr('menu');
        setTabState(t);
        window.scrollTo(0, 0);
      },
      mehr,
      openMehr: (p) => {
        setMehr(p);
        setTabState('mehr');
        window.scrollTo(0, 0);
      },
      sheet,
      open: setSheet,
      close: () => setSheet(null),
      exportDue,
    }),
    [tab, mehr, sheet, exportDue],
  );

  if (!data.settings.onboarded) return <Onboarding />;

  return (
    <NavCtx.Provider value={nav}>
      <div className="app">
        {tab === 'heute' && <Heute />}
        {tab === 'ziele' && <Ziele />}
        {tab === 'jahr' && <Uebersicht />}
        {tab === 'fortschritt' && <Fortschritt />}
        {tab === 'mehr' && <Mehr />}
      </div>

      {sheet?.kind === 'goal' && <GoalDetail id={sheet.id} />}
      {sheet?.kind === 'goalEdit' && <GoalEditor id={sheet.id} />}
      {sheet?.kind === 'habitEdit' && <HabitEditor id={sheet.id} goalId={sheet.goalId} />}
      {sheet?.kind === 'milestoneEdit' && <MilestoneEditor id={sheet.id} goalId={sheet.goalId} quarter={sheet.quarter} />}
      {sheet?.kind === 'weekPlan' && <WeekPlan />}

      {toastMsg && (
        <div className="toast" role="status">
          {toastMsg}
        </div>
      )}

      <div className="tabbar">
        <nav>
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => nav.setTab(id)} aria-current={tab === id ? 'page' : undefined}>
              <Icon size={24} />
              {label}
              {id === 'mehr' && exportDue && <span className="badge" aria-label="Sicherung fällig" />}
            </button>
          ))}
        </nav>
      </div>
    </NavCtx.Provider>
  );
}
