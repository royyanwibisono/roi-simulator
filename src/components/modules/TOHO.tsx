import { useMemo, useState } from 'react';
import { Bar, Chart, Line } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { useStore } from '../../store/useStore';
import { useResolvedTheme } from '../../store/useTheme';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Input } from '../ui/Input';
import { LearnPanel } from '../ui/LearnPanel';
import { OfferedProducts } from '../ui/OfferedProducts';
import { TOHO_FIELDS } from '../../utils/constants';
import { calcTOHO } from '../../utils/calculations';
import { fmtIDR, fmtN, fmtPct, fmtShort } from '../../utils/formatters';
import { chartPalette, compactLegend, moneyAxis } from '../../utils/charts';
import type { BarLineData } from '../../utils/charts';

const HORIZONS = [12, 24, 36];
const MASK = '•••• internal';

export function TOHO() {
  const store = useStore();
  const palette = chartPalette(useResolvedTheme());
  const { toho, updateTOHO, meta, presOpts } = store;
  const [horizon, setHorizon] = useState(12);
  const t = useMemo(() => calcTOHO(store), [store]);

  /* Internal figures are masked for external audiences (Presentation Mode). */
  const maskInternal = meta.mode === 'presentation' && presOpts.hideInternal;
  const readonly = meta.mode === 'presentation';

  const rows = t.proj.slice(0, horizon);
  const labels = rows.map((p) => `B${p.m}`);

  const revenueData = {
    labels,
    datasets: [
      { label: 'Recurring', data: rows.map((p) => Math.round(p.mrr)), backgroundColor: palette.blue },
      { label: 'One-time', data: rows.map((p) => Math.round(p.oneTime)), backgroundColor: palette.gold }
    ]
  };

  const customersData = {
    labels,
    datasets: [
      {
        label: 'Customers',
        data: rows.map((p) => Number(p.customers.toFixed(2))),
        borderColor: palette.navy,
        backgroundColor: palette.navyFill,
        fill: true,
        tension: 0.3,
        pointRadius: 2
      }
    ]
  };

  const profitData: BarLineData = {
    labels,
    datasets: [
      {
        label: 'Operating profit',
        data: rows.map((p) => Math.round(p.op)),
        backgroundColor: rows.map((p) => (p.op >= 0 ? palette.pos : palette.neg)),
        borderRadius: 2
      },
      {
        label: 'Cumulative',
        data: rows.map((p) => Math.round(p.cumProfit)),
        type: 'line' as const,
        borderColor: palette.navy,
        tension: 0.3,
        pointRadius: 2,
        borderWidth: 2,
        backgroundColor: 'transparent'
      }
    ]
  };

  const stackedOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: compactLegend,
    scales: { x: { stacked: true }, y: { stacked: true, ...moneyAxis } }
  };

  const lineOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { ticks: { precision: 0 } } }
  };

  const profitOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: compactLegend,
    scales: { y: moneyAxis }
  };

  const money = (v: number) => (maskInternal ? MASK : fmtIDR(v));
  const short = (v: number) => (maskInternal ? MASK : fmtShort(v));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[13px] text-ink-soft">
        <span className="chip chip-red">Internal</span>
        <span>
          Modul ini memodelkan bisnis TOHO GPS — terpisah dari ROI klien. Angka di sini <b>tidak boleh</b> muncul di
          client presentation.
        </span>
      </div>

      <OfferedProducts label="Komposisi produk ditawarkan (referensi)" className="mb-4" />

      {TOHO_FIELDS.map((section) => (
        <Card key={section.sec} title={section.sec}>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {section.fields.map((f) => {
              const value = Number(toho[f.k as keyof typeof toho]) || 0;
              const hidden = maskInternal && !!f.internal;
              return (
                <Input
                  key={f.k}
                  label={`${f.l}${f.internal ? ' — internal' : ''}`}
                  type="number"
                  value={hidden ? '' : value}
                  disabled={readonly}
                  flagged={!!f.internal}
                  format={hidden ? MASK : f.t === 'pct' ? fmtPct(value, 1) : fmtIDR(value)}
                  onChange={(e) => updateTOHO(f.k, Number(e.target.value))}
                />
              );
            })}
          </div>
        </Card>
      ))}

      <div className="mb-4 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <KPI label="MRR" value={short(t.mrr)} sub="Monthly Recurring Revenue" />
        <KPI label="ARR" value={short(t.arr)} sub="MRR × 12" />
        <KPI label="Gross Profit / bln" value={short(t.grossProfitMonth)} sub={`GM ${fmtPct(t.gmTotal, 0)}`} />
        <KPI
          label="Operating Profit / bln"
          value={short(t.opProfit)}
          sub={`fixed cost ${short(t.fixed)}`}
          accent={t.opProfit >= 0 ? 'green' : 'red'}
        />
        <KPI label="CAC" value={money(t.cac)} sub="per pelanggan baru" />
        <KPI label="LTV" value={money(t.ltv)} sub="basis gross profit" />
        <KPI label="Break-even" value={`${fmtN(t.beCustomers, 1)} cust`} sub="recurring saja" accent="gold" />
        <KPI
          label="Investor Payback"
          value={t.investorPayback ? `${t.investorPayback} bln` : '> 36 bln'}
          sub={`investasi ${short(t.investmentReq)}`}
          accent="teal"
        />
      </div>

      <Card
        title="Proyeksi Bisnis"
        hint="proyeksi berbasis asumsi — bukan pendapatan aktual"
        actions={
          <div className="seg">
            {HORIZONS.map((h) => (
              <button
                key={h}
                type="button"
                className={`seg-btn ${horizon === h ? 'seg-btn-on' : ''}`}
                aria-pressed={horizon === h}
                onClick={() => setHorizon(h)}
              >
                {h} bln
              </button>
            ))}
          </div>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="h-[240px]">
              <Bar data={revenueData} options={stackedOptions} />
            </div>
            <p className="mt-2 text-2xs text-ink-muted">Komposisi pendapatan: recurring vs one-time.</p>
          </div>
          <div>
            <div className="h-[240px]">
              <Line data={customersData} options={lineOptions} />
            </div>
            <p className="mt-2 text-2xs text-ink-muted">
              Pertumbuhan pelanggan: growth{' '}
              {fmtPct(Number(toho.growth), 0)}/bulan, churn {fmtPct(Number(toho.churn), 1)}/bulan.
            </p>
          </div>
          <div className="md:col-span-2">
            <div className="h-[260px]">
              <Chart<'bar' | 'line'> type="bar" data={profitData} options={profitOptions} />
            </div>
            <p className="mt-2 text-2xs text-ink-muted">
              Operating profit bulanan dan akumulasinya; titik pertemuan dengan kebutuhan investasi menunjukkan cash
              payback investor.
            </p>
          </div>
        </div>
      </Card>

      <Card title="Unit Economics per Jenis Produk GPS" hint="per pelanggan rata-rata, per bulan" bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="tbl min-w-[720px]">
            <thead>
              <tr>
                <th>Jenis Produk</th>
                <th className="r">Unit / cust</th>
                <th className="r">Recurring / cust</th>
                <th className="r">Var cost / cust</th>
                <th className="r">GP / cust</th>
                <th className="r">One-time / cust</th>
                <th className="r">HW COGS / new cust</th>
              </tr>
            </thead>
            <tbody>
              {t.segments.map((seg) => (
                <tr key={seg.id}>
                  <th className="!text-left font-bold text-heading">{seg.l}</th>
                  <td className="r">{fmtN(seg.units, 0)}</td>
                  <td className="r">{money(seg.recurring)}</td>
                  <td className="r">{money(seg.varCost)}</td>
                  <td className="r font-bold text-heading">{money(seg.gp)}</td>
                  <td className="r">{money(seg.oneTime)}</td>
                  <td className="r">{money(seg.hwCogs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-line-soft px-4 py-2.5 text-2xs text-ink-muted">
          One-time / cust termasuk integration project; recurring / cust di total unit economics juga mencakup pool,
          replacement program &amp; technical support.
        </div>
      </Card>

      <Card title="Unit Economics" hint="per pelanggan rata-rata" bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="tbl min-w-[520px]">
            <tbody>
              <tr>
                <th className="!text-left font-bold text-heading">Recurring revenue / pelanggan / bulan</th>
                <td className="r">{money(t.revPerCust)}</td>
              </tr>
              <tr>
                <th className="!text-left font-bold text-heading">Variable cost (SIM &amp; konektivitas)</th>
                <td className="r">{money(t.varCostPerCust)}</td>
              </tr>
              <tr>
                <th className="!text-left font-bold text-heading">Gross profit / pelanggan / bulan</th>
                <td className="r font-bold">{money(t.gpPerCust)}</td>
              </tr>
              <tr>
                <th className="!text-left font-bold text-heading">
                  One-time revenue / pelanggan baru (hardware + instalasi)
                </th>
                <td className="r">{money(t.oneTimePerCust)}</td>
              </tr>
              <tr>
                <th className="!text-left font-bold text-heading">Fixed cost / bulan</th>
                <td className="r">{short(t.fixed)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <div className="banner banner-gold">
        <span>
          <b>Pemisahan metrik:</b> Client ROI ≠ TOHO Profit ≠ Investor Return. Setiap angka di modul ini adalah
          proyeksi berbasis asumsi yang dapat diedit — nyatakan sebagai asumsi saat dipresentasikan.
        </span>
      </div>

      {!readonly && <LearnPanel contentKey="toho" title="Model Bisnis & Investor" />}
    </div>
  );
}
