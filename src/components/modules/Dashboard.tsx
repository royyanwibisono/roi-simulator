import { useMemo } from 'react';
import { Doughnut, Bar } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { useStore } from '../../store/useStore';
import { useResolvedTheme } from '../../store/useTheme';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Chip } from '../ui/Chip';
import { LearnPanel } from '../ui/LearnPanel';
import { NAV_ITEMS } from '../layout/navigation';
import { exportDiscoveryCSV, exportJSON } from '../../utils/exportImport';
import { counts, recalcAll } from '../../utils/calculations';
import { fmtIDR, fmtN, fmtPct, fmtShort } from '../../utils/formatters';
import { chartPalette, compactLegend, moneyAxis } from '../../utils/charts';
import { SCENARIOS } from '../../utils/constants';

export function Dashboard() {
  const store = useStore();
  const palette = chartPalette(useResolvedTheme());
  const { setModule, costs, discovery, solution, sens, classifications, challenges } = store;
  const calc = useMemo(() => recalcAll(store), [store]);
  const { roi, toho, reco, confidence, warnings } = calc;
  const fleetUnits = counts(store).unit;

  const scenario = SCENARIOS[roi.scenario];
  const recurringMonthly =
    roi.cost.byGroup.hardware.monthly + roi.cost.byGroup.software.monthly + roi.cost.byGroup.service.monthly;

  const costMix = {
    labels: ['HW one-time', 'SW one-time', 'Service one-time', `Recurring (×${roi.months} bln)`],
    datasets: [
      {
        data: [
          roi.cost.byGroup.hardware.once,
          roi.cost.byGroup.software.once,
          roi.cost.byGroup.service.once,
          recurringMonthly * roi.months
        ],
        backgroundColor: [palette.navy, palette.blue, palette.teal, palette.gold],
        borderWidth: 0
      }
    ]
  };

  const benefitBars = roi.ben.filter((b) => b.monthly > 0);
  const benefitData = {
    labels: benefitBars.map((b) =>
      b.l.replace('Reduced ', '').replace('Improved ', '').replace('Better ', '')
    ),
    datasets: [{ data: benefitBars.map((b) => Math.round(b.monthly)), backgroundColor: palette.blue, borderRadius: 3 }]
  };

  const mixOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '58%',
    plugins: { legend: { ...compactLegend.legend, position: 'right' } }
  };

  const benefitOptions: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { x: moneyAxis }
  };

  const verified = Object.values(classifications).filter((c) => c === 'verified').length;
  const classified = Object.keys(classifications).length;
  const trustPct = classified ? Math.round((verified / classified) * 100) : 0;
  const trustLabel = trustPct >= 50 ? 'Tinggi' : trustPct >= 25 ? 'Sedang' : 'Rendah';
  const trustTone = trustPct >= 50 ? 'green' : trustPct >= 25 ? 'amber' : 'red';

  return (
    <div>
      <p className="mb-4 max-w-[900px] text-[13px] text-ink-soft">
        Ringkasan eksekutif dari seluruh modul. Angka bertanda <b>Calculated</b> diturunkan dari input yang dapat
        ditelusuri di setiap modul.
      </p>

      <div className="mb-4 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <KPI
          label="Rekomendasi Solusi"
          value={`Option ${reco.rec}`}
          sub={`damage rate ${Math.round(reco.damageRate * 100)}% · dipilih: ${solution.selectedOption ?? '—'}`}
          accent="gold"
        />
        <KPI
          label="Estimated Investment"
          value={fmtShort(roi.initial)}
          sub={`${costs.businessModel.toUpperCase()} · TCO ${roi.months} bln: ${fmtShort(roi.tco)}`}
        />
        <KPI
          label={`Client ROI (${roi.months} bln)`}
          value={fmtPct(roi.roiPct, 0)}
          sub={`${scenario.label} · payback ${roi.payback ? `${roi.payback} bln` : `≥ ${roi.months} bln`}`}
          accent={roi.roiPct >= 0 ? 'green' : 'red'}
        />
        <KPI label="Total Benefit / bln" value={fmtShort(roi.benMonthlyTotal)} sub="manfaat klien (monetisasi)" />
        <KPI label="TOHO MRR" value={fmtShort(toho.mrr)} sub={`ARR ${fmtShort(toho.arr)}`} />
        <KPI
          label="TOHO Gross Margin"
          value={fmtPct(toho.gmTotal, 0)}
          sub={`recurring ${fmtPct(toho.gmRecurring, 0)}`}
        />
        <KPI
          label="Break-even TOHO"
          value={`${fmtN(toho.beCustomers, 1)} cust`}
          sub="recurring saja"
          accent="purple"
        />
        <KPI
          label="Skala Klien"
          value={`${fleetUnits} unit`}
          sub={discovery.companyName || '—'}
          accent="teal"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <div>
          <Card title="Struktur TCO & Manfaat">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <div className="h-[190px]">
                  <Doughnut data={costMix} options={mixOptions} />
                </div>
                <p className="mt-2 text-2xs text-ink-muted">
                  Komposisi biaya (kelompok one-time &amp; monthly × periode).
                </p>
              </div>
              <div>
                <div className="h-[190px]">
                  <Bar data={benefitData} options={benefitOptions} />
                </div>
                <p className="mt-2 text-2xs text-ink-muted">Manfaat monetisasi per bulan per kategori.</p>
              </div>
            </div>
          </Card>

          <Card title="Quick Navigation" hint="Alur konsultasi 11 langkah">
            <div className="grid gap-2 sm:grid-cols-2">
              {NAV_ITEMS.filter((n) => n.id !== 'dashboard').map((n, i) => (
                <button
                  key={n.id}
                  type="button"
                  className="group flex items-start gap-2.5 rounded-lg border border-line px-3 py-2.5 text-left transition-colors duration-150 hover:border-blue hover:bg-blue-50"
                  onClick={() => setModule(n.id)}
                >
                  <span className="mt-px font-num text-2xs font-bold text-ink-muted group-hover:text-blue">
                    {String(i + 2).padStart(2, '0')}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold text-heading">{n.label}</span>
                    <span className="mt-0.5 block text-2xs leading-snug text-ink-muted">{n.sub}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div>
          <Card title="Kesehatan Data & Validasi" hint={`Confidence ${confidence.score}%`}>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Chip tone={trustTone as 'green'} title="Porsi klaim yang sudah terverifikasi (bukan estimasi)">
                Klaim terverifikasi: {trustLabel} ({trustPct}%)
              </Chip>
              <span className="text-2xs text-ink-muted">
                {verified} dari {classified} field discovery berstatus Verified Fact; sisanya statement / asumsi yang
                masih perlu divalidasi.
              </span>
            </div>

            <ul className="warn-list">
              {warnings.length === 0 && <li className="ok">✔ Tidak ada temuan validasi kritis.</li>}
              {warnings.map((w, i) => (
                <li key={i} className={w.t}>
                  {w.t === 'err' ? '✖' : '⚠'} {w.m}
                </li>
              ))}
            </ul>

            <div className="mt-4">
              <div className="flex items-center justify-between text-2xs font-semibold text-ink-muted">
                <span>Kelengkapan Discovery</span>
                <span className="font-num">{Math.round(confidence.completeness * 100)}%</span>
              </div>
              <div className="progress mt-1.5">
                <i style={{ width: `${Math.round(confidence.completeness * 100)}%` }} />
              </div>
              <p className="mt-1.5 text-2xs text-ink-muted">
                {confidence.filled} dari {confidence.total} field terisi · {challenges.length} tantangan operasional
                ditandai.
              </p>
            </div>
          </Card>

          <Card title="Prinsip Aplikasi">
            <div className="space-y-2.5 text-[13px] text-ink-soft">
              <p>
                <b className="text-heading">TOHO GPS bukan sekadar penjual perangkat.</b> Tujuan aplikasi ini:
                menggali kebutuhan → memverifikasi masalah → memilih solusi paling tepat secara teknis &amp;
                ekonomis → menghitung investasi &amp; manfaat → menyusun business case profesional.
              </p>
              <p>
                <b className="text-heading">Empat garis pemisah yang dijaga ketat:</b> (1) Client ROI ≠ TOHO profit ≠
                investor return; (2) asumsi selalu dilabeli dan dapat diedit; (3) solusi mengikuti kondisi klien, bukan
                target penjualan; (4) hasil simulasi bukan jaminan.
              </p>
              <p>
                <b className="text-heading">Mode:</b> Learning Mode menampilkan panel pembelajaran di setiap modul.
                Presentation Mode menyembunyikan materi internal untuk audiens eksternal.
              </p>
            </div>
          </Card>

          <Card title="Export Cepat">
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => exportJSON()}>
                Full JSON
              </button>
              <button type="button" className="btn btn-gold btn-sm" onClick={() => exportDiscoveryCSV()}>
                CSV Discovery
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>
                Print / PDF
              </button>
            </div>
            <p className="mt-2.5 text-2xs text-ink-muted">
              Shortcut: <kbd className="rounded bg-paper px-1 font-num">Ctrl+S</kbd> export ·{' '}
              <kbd className="rounded bg-paper px-1 font-num">Ctrl+O</kbd> impor ·{' '}
              <kbd className="rounded bg-paper px-1 font-num">Ctrl+P</kbd> print. Nilai saat ini: TCO{' '}
              {fmtIDR(roi.tco)} · sensitivity success {sens.success}%.
            </p>
          </Card>
        </div>
      </div>

      <LearnPanel contentKey="dashboard" title="Overview Dashboard" />
    </div>
  );
}
