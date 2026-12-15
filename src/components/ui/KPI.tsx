import type { ReactNode } from 'react';

type Accent = 'blue' | 'gold' | 'green' | 'red' | 'teal' | 'purple';

interface KPIProps {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: Accent;
}

const ACCENT_CLASS: Record<Accent, string> = {
  blue: '',
  gold: 'kpi-gold',
  green: 'kpi-green',
  red: 'kpi-red',
  teal: 'kpi-teal',
  purple: 'kpi-purple'
};

export function KPI({ label, value, sub, accent = 'blue' }: KPIProps) {
  return (
    <div className={`kpi ${ACCENT_CLASS[accent]}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {sub != null && sub !== '' && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}
