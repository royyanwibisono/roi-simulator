import type { ReactNode } from 'react';
import { CLS_CHIP, CLS_OPTS } from '../../utils/constants';

type Tone = 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'teal' | 'gold' | 'gray' | 'navy';

interface ChipProps {
  tone?: Tone;
  title?: string;
  className?: string;
  children: ReactNode;
}

const TONE_LABEL: Record<Tone, string> = {
  blue: 'chip-blue',
  green: 'chip-green',
  amber: 'chip-amber',
  red: 'chip-red',
  purple: 'chip-purple',
  teal: 'chip-teal',
  gold: 'chip-gold',
  gray: 'chip-gray',
  navy: 'chip-navy'
};

export function Chip({ tone = 'gray', title, className = '', children }: ChipProps) {
  return (
    <span className={`chip ${TONE_LABEL[tone]} ${className}`} title={title}>
      {children}
    </span>
  );
}

/** Renders the data-classification chip for a discovery/ROI field. */
export function ClassChip({ value }: { value?: string }) {
  const key = value || 'client';
  const option = CLS_OPTS.find((o) => o[0] === key);
  return (
    <span className={`chip ${CLS_CHIP[key] ?? 'chip-gray'}`} title="Klasifikasi data (Data Integrity)">
      {option ? option[1] : '—'}
    </span>
  );
}

const PRIORITY_TONE: Record<string, Tone> = { high: 'red', medium: 'amber', low: 'green' };
const CONFIDENCE_TONE: Record<string, Tone> = { high: 'green', medium: 'amber', low: 'red' };
const STATUS_TONE: Record<string, Tone> = { not: 'gray', investigating: 'amber', verified: 'green', resolved: 'blue' };

export function PriorityBadge({ prio }: { prio: string }) {
  return <Chip tone={PRIORITY_TONE[prio] ?? 'gray'}>{prio.toUpperCase()}</Chip>;
}

export function ConfidenceChip({ conf }: { conf: string }) {
  return (
    <Chip tone={CONFIDENCE_TONE[conf] ?? 'gray'} title="Tingkat keyakinan terhadap asumsi">
      {conf.toUpperCase()}
    </Chip>
  );
}

export function StatusChip({ status, label }: { status: string; label: string }) {
  return <Chip tone={STATUS_TONE[status] ?? 'gray'}>{label}</Chip>;
}
