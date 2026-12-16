import { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Icon } from '../ui/Icon';
import { LearnPanel } from '../ui/LearnPanel';
import { PriorityBadge, StatusChip } from '../ui/Chip';
import { PROBLEMS, PROB_CATS, STATUS_OPTS } from '../../utils/constants';
import type { AssessmentStatus, Priority, Problem } from '../../utils/constants';

const STATUS_LABEL = new Map(STATUS_OPTS.map(([value, label]) => [value, label]));
const PRIORITY_OPTIONS: Priority[] = ['high', 'medium', 'low'];

interface ProblemRowProps {
  problem: Problem;
  applies: boolean;
  status: AssessmentStatus;
  prio: Priority;
  readOnly: boolean;
  onPatch: (patch: { applies?: boolean; status?: AssessmentStatus; prio?: Priority }) => void;
}

function ProblemRow({ problem, applies, status, prio, readOnly, onPatch }: ProblemRowProps) {
  return (
    <details className={`mb-2.5 rounded-card border bg-surface ${applies ? 'border-blue/60' : 'border-line-soft'}`}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2.5 px-3.5 py-2.5">
        <span className="min-w-[200px] flex-1 text-[13.5px] font-bold text-heading">{problem.name}</span>
        <PriorityBadge prio={prio} />
        <StatusChip status={status} label={STATUS_LABEL.get(status) ?? status} />
        {!readOnly && (
          <span className="flex flex-wrap items-center gap-2" data-print="hide">
            <label className="chip chip-gray cursor-pointer">
              <input
                type="checkbox"
                checked={applies}
                onChange={(e) => onPatch({ applies: e.target.checked })}
              />
              berlaku
            </label>
            <select
              className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-2xs"
              value={status}
              aria-label={`Status ${problem.name}`}
              onChange={(e) => onPatch({ status: e.target.value as AssessmentStatus })}
            >
              {STATUS_OPTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <select
              className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-2xs"
              value={prio}
              aria-label={`Prioritas ${problem.name}`}
              onChange={(e) => onPatch({ prio: e.target.value as Priority })}
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
          </span>
        )}
      </summary>
      <div className="border-t border-line-soft px-4 pb-3.5 pt-1 text-[13px] text-ink-soft">
        <p className="my-1.5">
          <b>Deskripsi:</b> {problem.desc}
        </p>
        <p className="my-1.5">
          <b>Gejala yang teramati:</b> {problem.sym.join('; ')}
        </p>
        <p className="my-1.5">
          <b>Kemungkinan akar masalah:</b> {problem.causes.join('; ')}
        </p>
        <p className="my-1.5">
          <b>Metode verifikasi:</b> {problem.verify}
        </p>
        <p className="my-1.5">
          <b>Dampak operasional:</b> {problem.opImpact}
        </p>
        <p className="my-1.5">
          <b>Dampak finansial:</b> {problem.finImpact}
        </p>
        <p className="my-1.5">
          <b>Rekomendasi tindakan:</b> {problem.action}
        </p>
      </div>
    </details>
  );
}

export function Assessment() {
  const { assessment, updateAssessment, meta } = useStore();
  const readOnly = meta.mode === 'presentation';

  const summary = useMemo(() => {
    const counts: Record<AssessmentStatus | 'applies', number> = {
      not: 0,
      investigating: 0,
      verified: 0,
      resolved: 0,
      applies: 0
    };
    PROBLEMS.forEach((p) => {
      const item = assessment[p.id];
      if (!item) return;
      counts[item.status] += 1;
      if (item.applies) counts.applies += 1;
    });
    return counts;
  }, [assessment]);

  return (
    <div>
      <p className="mb-4 max-w-[900px] text-[13px] text-ink-soft">
        Ubah keluhan klien menjadi masalah teknis-bisnis yang dapat diverifikasi. Untuk setiap masalah: gejala →
        kemungkinan akar masalah → cara verifikasi → dampak.{' '}
        <b className="text-heading">Jangan menyimpulkan masalah GPS selalu dari hardware</b> — bedakan perangkat,
        antena, kelistrikan, jaringan, server, dan konfigurasi.
      </p>

      <div className="banner banner-gold">
        <span>
          <b>Kebijakan TOHO:</b> kami tidak menerima jasa <i>repair</i> unit GPS yang rusak — padat tenaga kerja,
          margin tipis. Unit yang terbukti rusak diarahkan ke <b>program penggantian unit baru</b>; yang kami perbaiki
          adalah instalasi &amp; kelistrikan, karena sering di situ akar masalahnya.
        </span>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        <KPI label="Masalah Teridentifikasi" value={summary.applies} sub={`dari ${PROBLEMS.length} katalog`} />
        <KPI label="Not Assessed" value={summary.not} accent="red" />
        <KPI label="Under Investigation" value={summary.investigating} accent="gold" />
        <KPI label="Verified" value={summary.verified} accent="green" />
        <KPI label="Resolved" value={summary.resolved} accent="teal" />
      </div>

      {PROB_CATS.map((cat) => {
        const list = PROBLEMS.filter((p) => p.cat === cat.id);
        return (
          <div key={cat.id}>
            <Card
              title={cat.l}
              actions={
                <span className="flex items-center gap-2 text-2xs text-ink-muted">
                  <Icon name={iconForCategory(cat.id)} className="h-4 w-4 text-blue" />
                  {list.length} item — tandai yang berlaku, update status &amp; prioritas
                </span>
              }
            >
              {list.map((p) => {
                const item = assessment[p.id] ?? { applies: false, status: 'not' as const, prio: p.prio };
                return (
                  <ProblemRow
                    key={p.id}
                    problem={p}
                    applies={item.applies}
                    status={item.status}
                    prio={item.prio}
                    readOnly={readOnly}
                    onPatch={(patch) => updateAssessment(p.id, patch)}
                  />
                );
              })}
            </Card>
            <LearnPanel contentKey={`assess-${cat.id}`} title={cat.l} />
          </div>
        );
      })}

      <div className="banner banner-info">
        <span>
          <b>Alur status:</b> Not Assessed → Under Investigation → Verified → Resolved. Status <i>Verified</i> berarti
          temuan didukung bukti (log, pengukuran, bench test) — bukan sekadar kesepakatan lisan.
        </span>
      </div>
    </div>
  );
}

function iconForCategory(id: string) {
  if (id === 'connectivity') return 'layers' as const;
  if (id === 'software') return 'screen' as const;
  if (id === 'operations') return 'case' as const;
  return 'calc' as const;
}
