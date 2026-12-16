import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { ClassChip } from '../ui/Chip';
import { LearnPanel } from '../ui/LearnPanel';
import { OfferedProducts } from '../ui/OfferedProducts';
import { CHALLENGES, CLS_OPTS, DAMAGE_RATE, DISCOVERY_FIELDS } from '../../utils/constants';
import type { DiscoveryField } from '../../utils/constants';
import { fmtIDR, fmtPct } from '../../utils/formatters';

const CLASSIFICATION_OPTIONS = CLS_OPTS.map(([value, label]) => ({ value, label }));

interface FieldRowProps {
  field: DiscoveryField;
  value: string | number;
  classification: string;
  showClassification: boolean;
  onChange: (value: string | number) => void;
  onClassify: (value: string) => void;
}

function FieldRow({ field, value, classification, showClassification, onChange, onClassify }: FieldRowProps) {
  const full = field.t === 'area';

  const control =
    field.t === 'select' ? (
      <Select
        label={field.l}
        options={field.opts ?? []}
        value={String(value ?? '')}
        onChange={(e) => onChange(e.target.value)}
      />
    ) : field.t === 'area' ? (
      <label className="flex flex-col gap-1">
        <span className="lbl mb-0">{field.l}</span>
        <textarea
          className="inp min-h-[104px] leading-relaxed"
          value={String(value ?? '')}
          placeholder={field.ph}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    ) : (
      <Input
        label={field.l}
        type={field.t === 'num' ? 'number' : 'text'}
        min={field.min}
        placeholder={field.ph}
        value={value ?? ''}
        format={field.money ? fmtIDR(Number(value) || 0) : undefined}
        onChange={(e) => onChange(field.t === 'num' ? Number(e.target.value) : e.target.value)}
      />
    );

  return (
    <div className={full ? 'md:col-span-2' : ''}>
      {control}
      {showClassification && (
        <div className="mt-1.5 flex items-center gap-2">
          <select
            className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-2xs text-ink-soft"
            value={classification}
            aria-label={`Klasifikasi data untuk ${field.l}`}
            onChange={(e) => onClassify(e.target.value)}
          >
            {CLASSIFICATION_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ClassChip value={classification} />
        </div>
      )}
    </div>
  );
}

export function Discovery() {
  const { discovery, updateDiscovery, challenges, toggleChallenge, classifications, setClassification, meta } =
    useStore();
  const showClassification = meta.mode !== 'presentation';
  const values = discovery as unknown as Record<string, string | number>;
  const conditionKey = String(discovery.hwCondition || '').split(' ')[0];
  const damageRate = DAMAGE_RATE[conditionKey] ?? DAMAGE_RATE.unknown;

  return (
    <div>
      <p className="mb-4 max-w-[900px] text-[13px] text-ink-soft">
        Modul ini memetakan kondisi aktual calon klien: profil perusahaan, infrastruktur eksisting, tantangan
        operasional, dan catatan diskusi. <b className="text-heading">Prinsip TOHO:</b> jangan merendahkan vendor
        eksisting — kita memulai dari apa yang sudah dimiliki klien.
      </p>

      <OfferedProducts label="Produk yang ditawarkan (atur di Cost Estimation)" className="mb-4" />

      <LearnPanel contentKey="discovery" title="Client Discovery" />

      {DISCOVERY_FIELDS.map((section) => (
        <Card key={section.sec} title={section.sec}>
          <div className="grid grid-cols-1 gap-x-4 gap-y-3.5 md:grid-cols-2">
            {section.fields.map((field) => (
              <FieldRow
                key={field.k}
                field={field}
                value={values[field.k]}
                classification={classifications[field.k] ?? field.cls}
                showClassification={showClassification}
                onChange={(value) => updateDiscovery(field.k, value)}
                onClassify={(value) => setClassification(field.k, value)}
              />
            ))}
          </div>
        </Card>
      ))}

      <Card
        title="Operational Challenges"
        hint="Tandai tantangan yang disebut klien — checklist ini dibaca oleh engine rekomendasi"
      >
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {CHALLENGES.map((c) => {
            const checked = challenges.includes(c.id);
            return (
              <label
                key={c.id}
                className={`flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 text-[13px] transition-colors duration-150 ${
                  checked ? 'border-blue bg-blue-50 text-heading' : 'border-line hover:bg-paper'
                }`}
              >
                <input
                  type="checkbox"
                  className="mt-1 accent-blue"
                  checked={checked}
                  onChange={(e) => toggleChallenge(c.id, e.target.checked)}
                />
                <span>{c.l}</span>
              </label>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-ink-muted">
          <span>{challenges.length} tantangan ditandai</span>
          <span>
            Estimasi damage rate dari Hardware Condition ({conditionKey || 'belum dipilih'}):{' '}
            <b className="font-num text-heading">{fmtPct(damageRate * 100, 0)}</b>
          </span>
        </div>
      </Card>
    </div>
  );
}
