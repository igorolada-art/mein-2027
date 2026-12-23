// Kleine Bausteine: Sheet, Segmente, Kopfzeile, Häkchen.
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { IconBack, IconCheck } from './Icons.tsx';

export const cssVar = (c?: string) => ({ '--c': c }) as CSSProperties;

export function Sheet({ title, onClose, children, actions }: { title: string; onClose: () => void; children: ReactNode; actions?: ReactNode }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div className="sheet-head">
          <h3>{title}</h3>
          <div className="btn-row" style={{ flex: 'none' }}>
            {actions}
            <button className="btn small" onClick={onClose}>
              Schließen
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="tablist">
      {options.map(([v, label]) => (
        <button key={v} role="tab" aria-selected={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function TopBar({ onBack, backLabel = 'Zurück', right }: { onBack?: () => void; backLabel?: string; right?: ReactNode }) {
  return (
    <div className="topbar">
      {onBack ? (
        <button className="back" onClick={onBack}>
          <IconBack /> {backLabel}
        </button>
      ) : (
        <span />
      )}
      <div className="btn-row" style={{ flex: 'none' }}>
        {right}
      </div>
    </div>
  );
}

export function Check({ on, color, square, onClick, label }: { on: boolean; color?: string; square?: boolean; onClick?: () => void; label?: string }) {
  return (
    <span
      className={`check ${on ? 'on' : ''} ${square ? 'square' : ''}`}
      style={cssVar(color)}
      onClick={onClick}
      role={onClick ? 'checkbox' : undefined}
      aria-checked={onClick ? on : undefined}
      aria-label={label}
    >
      {on && <IconCheck />}
    </span>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="serif">{title}</div>
      {children}
    </div>
  );
}

export function confirmAction(msg: string): boolean {
  return window.confirm(msg);
}
