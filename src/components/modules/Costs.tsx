import { useMemo } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { useStore } from '../../store/useStore';
import { useResolvedTheme } from '../../store/useTheme';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Input } from '../ui/Input';
import { LearnPanel } from '../ui/LearnPanel';
import { COST_GROUP_LABEL, PERIODS, PRODUCT_SEGMENTS, SCENARIOS } from '../../utils/constants';
import type { CostGroup, ProductSegment, SolutionOption } from '../../utils/constants';
import { calcCosts, offeredCounts, optionSnapshot, splitPayments } from '../../utils/calculations';
import type { CostResult } from '../../utils/calculations';
import { fmtIDR, fmtShort } from '../../utils/formatters';
import { chartPalette, compactLegend, moneyAxis } from '../../utils/charts';

const GROUPS: CostGroup[] = ['hardware', 'software', 'service'];
const OPTIONS: SolutionOption[] = ['A', 'B', 'C'];

const MODEL_NOTE: Record<string, string> = {
  capex: 'Seluruh one-time dibayar di awal oleh klien (investasi awal penuh; recurring tetap bulanan).',
  opex: 'One-time diamortisasi ke biaya bulanan — klien membayar tanpa investasi awal, TOHO menanggung risiko.',
  hybrid: 'Hardware di awal (CAPEX); setup, integrasi, dan layanan lain diamortisasi (Hybrid).'
};

interface SegmentQuantityKeys {
  damaged: string;
  replaced: string;
  blindspot: string | null;
}

const SEGMENT_QUANTITY_KEYS: Record<ProductSegment, SegmentQuantityKeys> = {
  vehicle: { damaged: 'damagedVehicle', replaced: 'replacedVehicle', blindspot: 'blindspotVehicle' },
  heavy: { damaged: 'damagedHeavy', replaced: 'replacedHeavy', blindspot: 'blindspotHeavy' },
  person: { damaged: 'damagedPerson', replaced: 'replacedPerson', blindspot: null }
};

const DONUT_OPTIONS: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '55%',
  plugins: { legend: { ...compactLegend.legend, position: 'bottom' } }
};

interface CostLineTableProps {
  lines: CostResult['lines'];
  lineEnabled: (id: string) => boolean;
  onChangePrice: (id: string, value: number) => void;
  onChangeEnabled: (id: string, value: boolean) => void;
}

function CostLineTable({ lines, lineEnabled, onChangePrice, onChangeEnabled }: CostLineTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="tbl min-w-[660px]">
        <thead>
          <tr>
            <th className="w-12">Aktif</th>
            <th>Item Biaya</th>
            <th className="r w-[190px]">Harga (IDR)</th>
            <th className="r">Qty</th>
            <th className="r">Freq</th>
            <th className="r">Total</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.id} className={line.enabled ? '' : 'opacity-60'}>
              <td className="text-center">
                <input
                  type="checkbox"
                  className="accent-blue"
                  checked={lineEnabled(line.id)}
                  aria-label={`Aktifkan ${line.l}`}
                  onChange={(e) => onChangeEnabled(line.id, e.target.checked)}
                />
              </td>
              <td className="!text-heading">{line.l}</td>
              <td>
                <input
                  type="number"
                  className="inp inp-num w-full py-1.5"
                  min={0}
                  value={line.val}
                  aria-label={`Harga ${line.l}`}
                  onChange={(e) => onChangePrice(line.id, Number(e.target.value))}
                />
              </td>
              <td className="r">{line.qty}</td>
              <td className="r">
                <span className={`chip ${line.freq === 'once' ? 'chip-blue' : 'chip-teal'}`}>
                  {line.freq === 'once' ? 'One-time' : 'Monthly'}
                </span>
              </td>
              <td className="r font-bold text-heading">{line.enabled ? fmtIDR(line.total) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface ProductCostBlockProps {
  lines: CostResult['lines'];
  lineEnabled: (id: string) => boolean;
  onChangePrice: (id: string, value: number) => void;
  onChangeEnabled: (id: string, value: boolean) => void;
}

function CostLineGroups({ lines, lineEnabled, onChangePrice, onChangeEnabled }: ProductCostBlockProps) {
  return (
    <>
      {GROUPS.map((group) => {
        const groupLines = lines.filter((l) => l.g === group);
        if (groupLines.length === 0) return null;
        return (
          <div key={group} className="mb-4 last:mb-0">
            <div className="mb-1.5 text-2xs font-bold uppercase tracking-[0.06em] text-ink-muted">
              {COST_GROUP_LABEL[group]}
            </div>
            <CostLineTable
              lines={groupLines}
              lineEnabled={lineEnabled}
              onChangePrice={onChangePrice}
              onChangeEnabled={onChangeEnabled}
            />
          </div>
        );
      })}
    </>
  );
}

/**
 * Shows only cost lines that are currently active (and therefore have a Qty
 * that counts). Lines from another option profile or manually disabled lines
 * stay available in a collapsed section so they do not duplicate quantities.
 */
function ProductCostBlock(props: ProductCostBlockProps) {
  const activeLines = props.lines.filter((l) => props.lineEnabled(l.id));
  const inactiveLines = props.lines.filter((l) => !props.lineEnabled(l.id));

  return (
    <>
      {activeLines.length > 0 ? (
        <CostLineGroups {...props} lines={activeLines} />
      ) : (
        <p className="text-2xs text-ink-muted">Tidak ada line biaya yang aktif untuk produk ini.</p>
      )}
      {inactiveLines.length > 0 && (
        <details className="mt-3 border-t border-line-soft pt-2.5">
          <summary className="cursor-pointer text-2xs font-semibold text-ink-muted hover:text-heading">
            Line non-aktif / opsi lain ({inactiveLines.length}) — tidak dihitung
          </summary>
          <div className="mt-2.5">
            <CostLineGroups {...props} lines={inactiveLines} />
          </div>
        </details>
      )}
    </>
  );
}

export function Costs() {
  const store = useStore();
  const palette = chartPalette(useResolvedTheme());
  const { costs, discovery, offer, updateOffer, updateCosts, roi } = store;
  const oc = offeredCounts(store);
  const cost = useMemo(() => calcCosts(store), [store]);
  const months = PERIODS.includes(roi.period) ? roi.period : 12;
  const payment = splitPayments(cost, costs.businessModel, months);
  const selectedOption = store.solution.selectedOption;

  const snapshots = useMemo(
    () => Object.fromEntries(OPTIONS.map((o) => [o, optionSnapshot(store, o)])) as Record<SolutionOption, ReturnType<typeof optionSnapshot>>,
    [store]
  );

  const lineEnabled = (id: string) => !!costs['en_' + id];
  const onChangePrice = (id: string, value: number) => updateCosts(id, value);
  const onChangeEnabled = (id: string, value: boolean) => updateCosts('en_' + id, value);

  const productSummary = (segment: ProductSegment) => {
    const lines = cost.lines.filter((l) => l.scope === segment && l.enabled);
    const once = lines.filter((l) => l.freq === 'once').reduce((sum, l) => sum + l.total, 0);
    const monthly = lines.filter((l) => l.freq === 'monthly').reduce((sum, l) => sum + l.total, 0);
    return { once, monthly };
  };

  const mixData = {
    labels: GROUPS.map((g) => COST_GROUP_LABEL[g]),
    datasets: [
      {
        data: GROUPS.map((g) => Math.round(cost.byGroup[g].once + cost.byGroup[g].monthly)),
        backgroundColor: [palette.navy, palette.blue, palette.teal],
        borderWidth: 0
      }
    ]
  };

  const comparisonData = {
    labels: OPTIONS.map((o) => `Option ${o}`),
    datasets: [
      {
        label: 'One-time',
        data: OPTIONS.map((o) => Math.round(snapshots[o].oneTime)),
        backgroundColor: palette.blue,
        borderRadius: 3
      },
      {
        label: `Monthly × ${months}`,
        data: OPTIONS.map((o) => Math.round(snapshots[o].monthly * months)),
        backgroundColor: palette.gold,
        borderRadius: 3
      }
    ]
  };

  const comparisonOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: compactLegend,
    scales: { x: { stacked: true }, y: { stacked: true, ...moneyAxis } }
  };

  const sharedLines = cost.lines.filter((l) => l.scope === 'shared');

  return (
    <div>
      <p className="mb-4 max-w-[900px] text-[13px] text-ink-soft">
        Pilih <b className="text-heading">jenis produk GPS yang ditawarkan</b> (kendaraan, alat berat, wearable
        personel), lalu atur kuantitas dan harga per produk. Kuantitas default mengikuti Client Discovery tetapi dapat
        diubah terpisah — misalnya klien hanya butuh GPS personel, atau consultant menawarkan tambahan GPS kendaraan.
      </p>

      <Card title="Jenis Produk GPS yang Ditawarkan" hint="pilihan berlaku global untuk semua opsi A/B/C">
        <div className="grid gap-3.5 md:grid-cols-3">
          {PRODUCT_SEGMENTS.map((seg) => {
            const item = offer[seg.id];
            const discovered = Number(discovery[seg.discoveryKey]) || 0;
            const qty = item.qty ?? discovered;
            const summary = productSummary(seg.id);
            return (
              <div
                key={seg.id}
                className={`flex flex-col rounded-card border p-4 ${
                  item.enabled ? 'border-line bg-surface' : 'border-line-soft bg-paper opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[13.5px] font-bold text-heading">{seg.l}</div>
                    <div className="mt-0.5 text-2xs text-ink-muted">{seg.desc}</div>
                  </div>
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-2xs font-semibold text-ink-soft">
                    <input
                      type="checkbox"
                      className="accent-blue"
                      checked={item.enabled}
                      aria-label={`Tawarkan ${seg.l}`}
                      onChange={(e) => updateOffer(seg.id, { enabled: e.target.checked })}
                    />
                    {item.enabled ? 'Ditawarkan' : 'Nonaktif'}
                  </label>
                </div>

                {item.enabled ? (
                  <>
                    <div className="mt-3 flex items-end gap-2">
                      <label className="min-w-0 flex-1">
                        <span className="lbl">Kuantitas ditawarkan ({seg.unitLabel})</span>
                        <input
                          type="number"
                          min={0}
                          className="inp inp-num"
                          value={qty}
                          aria-label={`Kuantitas ditawarkan — ${seg.l}`}
                          onChange={(e) => updateOffer(seg.id, { qty: Math.max(Number(e.target.value), 0) })}
                        />
                      </label>
                      {item.qty !== null && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm mb-0.5"
                          onClick={() => updateOffer(seg.id, { qty: null })}
                        >
                          Reset
                        </button>
                      )}
                    </div>
                    <div className="mt-1 text-2xs text-ink-muted">
                      {item.qty === null
                        ? `Mengikuti Client Discovery (${discovered} ${seg.unitLabel}).`
                        : `Manual · Discovery ${discovered} ${seg.unitLabel}.`}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line-soft pt-2 text-2xs">
                      <div>
                        <div className="text-ink-muted">One-time</div>
                        <div className="font-num font-bold text-heading">{fmtIDR(summary.once)}</div>
                      </div>
                      <div>
                        <div className="text-ink-muted">Monthly</div>
                        <div className="font-num font-bold text-heading">{fmtIDR(summary.monthly)}</div>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="mt-3 text-2xs text-ink-muted">
                    Produk ini tidak masuk penawaran. Seluruh line biaya dan kuantitasnya tidak dihitung.
                  </p>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-2xs text-ink-muted">
          Total yang ditawarkan: <b className="text-heading">{oc.unit}</b> unit armada ({oc.vehicle} kendaraan +{' '}
          {oc.heavy} alat berat) dan <b className="text-heading">{oc.person}</b> personel.
        </p>
      </Card>

      <Card
        title="Asumsi Kerusakan & Penggantian per Produk"
        hint="Qty line per unit diganti, instalasi pengganti, perbaikan instalasi, subscription, SIM data, dan maintenance (unit dibeli) mengikuti angka di sini"
      >
        {PRODUCT_SEGMENTS.filter((seg) => offer[seg.id].enabled).length === 0 ? (
          <p className="text-2xs text-ink-muted">
            Belum ada produk yang ditawarkan — aktifkan minimal satu jenis produk untuk mengisi asumsi kerusakan.
          </p>
        ) : (
          <div className="grid gap-3.5 md:grid-cols-3">
            {PRODUCT_SEGMENTS.filter((seg) => offer[seg.id].enabled).map((seg) => {
              const keys = SEGMENT_QUANTITY_KEYS[seg.id];
              const damaged = Number(costs[keys.damaged]) || 0;
              const replaced = Number(costs[keys.replaced]) || 0;
              const installFix = Math.max(damaged - replaced, 0);
              const offered = offer[seg.id].qty ?? (Number(discovery[seg.discoveryKey]) || 0);
              return (
                <div key={seg.id} className="rounded-card border border-line p-3.5">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-heading">{seg.l}</span>
                    <span className="chip chip-gray">
                      {offered} {seg.unitLabel}
                    </span>
                  </div>
                  <div className="grid gap-2.5">
                    <Input
                      label="Unit rusak (damaged)"
                      type="number"
                      min={0}
                      value={damaged}
                      onChange={(e) => updateCosts(keys.damaged, Number(e.target.value))}
                    />
                    <Input
                      label="Unit diganti unit baru"
                      type="number"
                      min={0}
                      value={replaced}
                      help={`Sisa ${installFix} unit ditangani perbaikan instalasi & kelistrikan`}
                      onChange={(e) => updateCosts(keys.replaced, Number(e.target.value))}
                    />
                    {keys.blindspot && (
                      <Input
                        label="Unit di area blindspot"
                        type="number"
                        min={0}
                        value={Number(costs[keys.blindspot]) || 0}
                        help="Kuantitas untuk modul komunikasi (store & forward)"
                        onChange={(e) => updateCosts(keys.blindspot as string, Number(e.target.value))}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-3 text-2xs text-ink-muted">
          Setiap jenis produk punya jumlah unit diganti sendiri, sehingga Qty line &ldquo;per unit diganti&rdquo; di tabel
          biaya tidak lagi dibagi proporsional. Produk yang nonaktif tidak dihitung.
        </p>
      </Card>

      <Card title="Model Bisnis" hint="mengubah struktur pembayaran, bukan lingkup pekerjaan">
        <div className="seg">
          {(['capex', 'opex', 'hybrid'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`seg-btn ${costs.businessModel === m ? 'seg-btn-on' : ''}`}
              aria-pressed={costs.businessModel === m}
              onClick={() => updateCosts('businessModel', m)}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-2xs text-ink-soft">
          {MODEL_NOTE[costs.businessModel]} Skenario manfaat aktif:{' '}
          <b>{SCENARIOS[roi.scenario].label}</b> — {SCENARIOS[roi.scenario].desc}.
        </p>
      </Card>

      {PRODUCT_SEGMENTS.filter((seg) => offer[seg.id].enabled).map((seg) => {
        const lines = cost.lines.filter((l) => l.scope === seg.id);
        const discovered = Number(discovery[seg.discoveryKey]) || 0;
        const qty = offer[seg.id].qty ?? discovered;
        return (
          <Card
            key={seg.id}
            title={`Biaya ${seg.l}`}
            hint={`${qty} ${seg.unitLabel} ditawarkan${offer[seg.id].qty !== null ? ' · manual' : ' · dari Discovery'}`}
          >
            <ProductCostBlock
              lines={lines}
              lineEnabled={lineEnabled}
              onChangePrice={onChangePrice}
              onChangeEnabled={onChangeEnabled}
            />
          </Card>
        );
      })}

      <Card title="Biaya Lintas Produk (Shared)" hint="platform, assessment, support & layanan bersama">
        <ProductCostBlock
          lines={sharedLines}
          lineEnabled={lineEnabled}
          onChangePrice={onChangePrice}
          onChangeEnabled={onChangeEnabled}
        />
      </Card>

      <div className="mb-2 grid grid-cols-2 gap-3.5 lg:grid-cols-3">
        <KPI label="One-Time Cost (total)" value={fmtIDR(cost.oneTime)} sub="CAPEX / setup / hardware" />
        <KPI label="Monthly Recurring" value={fmtIDR(cost.monthly)} sub="subscription & service" />
        <KPI
          label={`Total Contract Value (${months} bln)`}
          value={fmtIDR(cost.oneTime + cost.monthly * months)}
          accent="gold"
          sub={selectedOption ? `Opsi aktif: ${selectedOption}` : 'belum ada opsi aktif'}
        />
      </div>

      <div className="mb-2 grid grid-cols-2 gap-3.5 lg:grid-cols-3">
        <KPI
          label={`Initial Investment (${costs.businessModel.toUpperCase()})`}
          value={fmtIDR(payment.initial)}
          sub="dibayar klien di awal — dipakai di ROI"
        />
        <KPI
          label="Monthly Cost (dipakai ROI)"
          value={fmtIDR(payment.monthly)}
          sub={
            payment.amortised > 0
              ? `termasuk amortisasi ${fmtIDR(payment.amortised)} ÷ ${months} bln`
              : 'tanpa amortisasi one-time'
          }
          accent="teal"
        />
        <KPI
          label={`TCO ${months} bulan`}
          value={fmtIDR(payment.initial + payment.monthly * months)}
          sub="Initial Investment + Monthly Cost × periode"
          accent="purple"
        />
      </div>

      <p className="mb-4 text-2xs text-ink-muted">
        Jembatan angka: One-Time Cost {fmtIDR(cost.oneTime)} + Monthly Recurring {fmtIDR(cost.monthly)} × {months} bln ={' '}
        <b className="text-heading">{fmtIDR(cost.oneTime + cost.monthly * months)}</b>. Pada model{' '}
        {costs.businessModel.toUpperCase()}, {fmtIDR(payment.initial)} dibayar di awal dan {fmtIDR(payment.amortised)}{' '}
        diamortisasi ke Monthly Cost — total TCO-nya sama.
      </p>

      <Card title="Struktur Biaya & Perbandingan Opsi">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="h-[240px]">
              <Doughnut data={mixData} options={DONUT_OPTIONS} />
            </div>
            <p className="mt-2 text-2xs text-ink-muted">
              Komposisi biaya opsi aktif per kelompok (one-time + monthly digabung) untuk produk yang ditawarkan.
            </p>
          </div>
          <div>
            <div className="h-[240px]">
              <Bar data={comparisonData} options={comparisonOptions} />
            </div>
            <p className="mt-2 text-2xs text-ink-muted">
              Perbandingan profil A/B/C: one-time vs biaya berjalan {months} bulan. Nilai terkecil belum tentu
              termurah — lihat TCO.
            </p>
          </div>
        </div>
      </Card>

      <Card title="Ringkasan TCO per Opsi" bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="tbl min-w-[560px]">
            <thead>
              <tr>
                <th>Opsi</th>
                <th className="r">One-time</th>
                <th className="r">Monthly</th>
                <th className="r">Annual</th>
                <th className="r">TCO {months} bln</th>
              </tr>
            </thead>
            <tbody>
              {OPTIONS.map((o) => {
                const snap = snapshots[o];
                return (
                  <tr key={o} className={selectedOption === o ? 'bg-blue-50' : ''}>
                    <th className="!text-left font-bold text-heading">
                      Option {o}
                      {selectedOption === o && <span className="ml-2 chip chip-blue">aktif</span>}
                    </th>
                    <td className="r">{fmtIDR(snap.oneTime)}</td>
                    <td className="r">{fmtIDR(snap.monthly)}</td>
                    <td className="r">{fmtShort(snap.annual)}</td>
                    <td className="r font-bold text-heading">{fmtIDR(snap.oneTime + snap.monthly * months)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <LearnPanel contentKey="costs" title="Costing & TCO" />

      <p className="text-2xs text-ink-muted">
        Kuantitas penawaran yang dipakai engine: {oc.unit} unit armada ({oc.vehicle} kendaraan + {oc.heavy} alat berat),{' '}
        {oc.person} personel, {oc.damaged} unit rusak, {oc.replaced} unit diganti ({oc.replacedVeh} kendaraan /{' '}
        {oc.replacedHeavy} alat berat / {oc.replacedPerson} personel), {oc.installFix} unit perbaikan instalasi,{' '}
        {oc.blindspot} unit area blindspot.
      </p>
    </div>
  );
}
