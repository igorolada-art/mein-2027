// Navigation zwischen Tabs und überall verfügbare Detail-Ansichten (Sheets).
import { createContext, useContext } from 'react';

export type Tab = 'heute' | 'ziele' | 'jahr' | 'fortschritt' | 'mehr';
export type MehrPage = 'menu' | 'rueckblick' | 'bilder' | 'claude' | 'daten' | 'einstellungen';

export type SheetState =
  | { kind: 'goal'; id: string }
  | { kind: 'goalEdit'; id?: string }
  | { kind: 'habitEdit'; id?: string; goalId?: string }
  | { kind: 'milestoneEdit'; id?: string; goalId?: string; quarter?: 1 | 2 | 3 | 4 }
  | { kind: 'weekPlan' }
  | null;

export interface Nav {
  tab: Tab;
  setTab: (t: Tab) => void;
  mehr: MehrPage;
  openMehr: (p: MehrPage) => void;
  sheet: SheetState;
  open: (s: SheetState) => void;
  close: () => void;
  exportDue: boolean;
}

export const NavCtx = createContext<Nav | null>(null);

export function useNav(): Nav {
  const n = useContext(NavCtx);
  if (!n) throw new Error('NavCtx fehlt');
  return n;
}
