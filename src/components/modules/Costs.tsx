import { useMemo } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Input } from '../ui/Input';
import { LearnPanel } from '../ui/LearnPanel';
import { COST_GROUP_LABEL, DAMAGE_RATE, PERIODS, SCENARIOS } from '../../utils/constants';
import type { CostGroup, SolutionOption } from '../../utils/constants';
import { calcCosts, counts, optionSnapshot } from '../../utils/calculations';
import { fmtIDR, fmtPct, fmtShort } from '../../utils/formatters';
import { compactLegend, moneyAxis } from '../../utils/charts';

const GROUPS: CostGroup[] = ['hardware', 'software', 'service'];
const OPTIONS: SolutionOption[] = ['A', 'B', 'C'];
const GROUP_COLOR: Record<CostGroup, string> = {
  hardware: '#16294B',
  software: '#2E6BE6',
  service: '#0E8F9C'
};

const MODEL_NOTE: Record<string, string> = {
  capex: 'Seluruh one-time dibayar di awal oleh klien (investasi awal penuh; recurring tetap bulanan).',
  opex: 'One-time diamortisasi ke biaya bulanan — klien membayar tanpa investasi awal, TOHO menanggung risiko.',
  hybrid: 'Hardware di awal (CAPEX); setup, integrasi, dan layanan lain diamortisasi (Hybrid).'
};

const DONUT_OPTIONS: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '55%',
  plugins: { legend: { ...compactLegend.legend, position: 'bottom' } }
};

export function Costs() {
  const store = useStore();
  const { costs, discovery, updateDiscovery, updateCosts, roi } = store;
  const c = counts(store);
  const cost = useMemo(() => calcCosts(store), [store]);
  const months = PERIODS.includes(roi.period) ? roi.period : 12;
  const selectedOption = store.solution.selectedOption;

  const snapshots = useMemo(
    () => Object.fromEntries(OPTIONS.map((o) => [o, optionSnapshot(store, o)])) as Record<SolutionOption, ReturnType<typeof optionSnapshot>>,
    [store]
  );

  const mixData = {
    labels: GROUPS.map((g) => COST_GROUP_LABEL[g]),
    datasets: [
      {
        data: GROUPS.map((g) => Math.round(cost.byGroup[g].once + cost.byGroup[g].monthly)),
        backgroundColor: GROUPS.map((g) => GROUP_COLOR[g]),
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
        backgroundColor: '#2E6BE6',
        borderRadius: 3
      },
      {
        label: `Monthly × ${months}`,
        data: OPTIONS.map((o) => Math.round(snapshots[o].monthly * months)),
        backgroundColor: '#C9A227',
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

  const damageEstimate = DAMAGE_RATE[String(discovery.hwCondition || '').split(' ')[0]] ?? DAMAGE_RATE.unknown;

  return (
    <div>
      <p className="mb-4 max-w-[900px] text-[13px] text-ink-soft">
        Seluruh asumsi biaya dapat diedit. Kuantitas mengikuti jumlah unit/personel — diubah di sini maupun di Client
        Discovery. Pilih <b className="text-navy-900">model bisnis</b> untuk mengubah struktur pembayaran: CAPEX, OPEX,
        atau Hybrid.
      </p>

      <Card title="Jumlah Unit & Personel" hint="sinkron dengan Client Discovery">
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <Input
            label="Number of Vehicles"
            type="number"
            min={0}
            value={discovery.vehicles}
            onChange={(e) => updateDiscovery('vehicles', Number(e.target.value))}
          />
          <Input
            label="Number of Heavy Equipment"
            type="number"
            min={0}
            value={discovery.heavyEquipment}
            onChange={(e) => updateDiscovery('heavyEquipment', Number(e.target.value))}
          />
          <Input
            label="Number of Field Personnel"
            type="number"
            min={0}
            value={discovery.personnel}
            onChange={(e) => updateDiscovery('personnel', Number(e.target.value))}
          />
          <Input
            label="Estimasi unit rusak (damaged)"
            type="number"
            min={0}
            value={costs.damagedUnits}
            help={`Damage rate ${fmtPct(damageEstimate * 100, 0)} × ${c.unit} unit apabila memakai Hardware Condition`}
            onChange={(e) => updateCosts('damagedUnits', Number(e.target.value))}
          />
          <Input
            label="Unit diganti unit baru (replacement)"
            type="number"
            min={0}
            value={costs.replacedUnits}
            help={`Sisa ${c.installFix} unit ditangani perbaikan instalasi & kelistrikan`}
            onChange={(e) => updateCosts('replacedUnits', Number(e.target.value))}
          />
          <Input
            label="Unit di area blindspot"
            type="number"
            min={0}
            value={costs.blindspotUnits}
            help="Kuantitas untuk modul komunikasi (store & forward)"
            onChange={(e) => updateCosts('blindspotUnits', Number(e.target.value))}
          />
        </div>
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

      {GROUPS.map((group) => (
        <Card key={group} title={COST_GROUP_LABEL[group]} bodyClassName="p-0">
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
                {cost.lines
                  .filter((l) => l.g === group)
                  .map((line) => (
                    <tr key={line.id} className={line.enabled ? '' : 'opacity-60'}>
                      <td className="text-center">
                        <input
                          type="checkbox"
                          className="accent-blue"
                          checked={line.enabled}
                          aria-label={`Aktifkan ${line.l}`}
                          onChange={(e) => updateCosts('en_' + line.id, e.target.checked)}
                        />
                      </td>
                      <td className="!text-navy-900">{line.l}</td>
                      <td>
                        <input
                          type="number"
                          className="inp inp-num w-full py-1.5"
                          min={0}
                          value={Number(costs[line.id]) || 0}
                          aria-label={`Harga ${line.l}`}
                          onChange={(e) => updateCosts(line.id, Number(e.target.value))}
                        />
                      </td>
                      <td className="r">{line.qty}</td>
                      <td className="r">
                        <span className={`chip ${line.freq === 'once' ? 'chip-blue' : 'chip-teal'}`}>
                          {line.freq === 'once' ? 'One-time' : 'Monthly'}
                        </span>
                      </td>
                      <td className="r font-bold text-navy-900">{line.enabled ? fmtIDR(line.total) : '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Card>
      ))}

      <div className="mb-4 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <KPI label="One-Time Cost" value={fmtIDR(cost.oneTime)} sub="CAPEX / setup" />
        <KPI label="Monthly Recurring" value={fmtIDR(cost.monthly)} sub="subscription & service" />
        <KPI label="Annual Recurring" value={fmtIDR(cost.monthly * 12)} sub="monthly × 12" />
        <KPI
          label={`Total Contract Value (${months} bln)`}
          value={fmtIDR(cost.oneTime + cost.monthly * months)}
          accent="gold"
          sub={selectedOption ? `Opsi aktif: ${selectedOption}` : 'belum ada opsi aktif'}
        />
      </div>

      <Card title="Struktur Biaya & Perbandingan Opsi">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="h-[240px]">
              <Doughnut data={mixData} options={DONUT_OPTIONS} />
            </div>
            <p className="mt-2 text-2xs text-ink-muted">
              Komposisi biaya opsi aktif per kelompok (one-time + monthly digabung).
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
                    <th className="!text-left font-bold text-navy-900">
                      Option {o}
                      {selectedOption === o && <span className="ml-2 chip chip-blue">aktif</span>}
                    </th>
                    <td className="r">{fmtIDR(snap.oneTime)}</td>
                    <td className="r">{fmtIDR(snap.monthly)}</td>
                    <td className="r">{fmtShort(snap.annual)}</td>
                    <td className="r font-bold text-navy-900">{fmtIDR(snap.oneTime + snap.monthly * months)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <LearnPanel contentKey="costs" title="Costing & TCO" />

      <p className="text-2xs text-ink-muted">
        Kuantitas dasar yang dipakai engine: {c.unit} unit armada ({c.vehicle} kendaraan + {c.heavy} alat berat),{' '}
        {c.person} personel, {c.damaged} unit rusak, {c.replaced} unit diganti ({c.replacedVeh} kendaraan /{' '}
        {c.replacedHeavy} alat berat), {c.installFix} unit perbaikan instalasi, {c.blindspot} unit area blindspot.
      </p>
    </div>
  );
}
