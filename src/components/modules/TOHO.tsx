import React, { useMemo, useState } from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Input } from '../ui/Input';
import { fmtIDR, fmtShort, fmtPct, fmtN } from '../../utils/formatters';
import { calcTOHO } from '../../utils/calculations';
import { Bar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend, Filler,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend, Filler);

const TOHO_SECTIONS = [
  {
    sec: 'Skala Bisnis',
    fields: [
      { k: 'customers', l: 'Number of Customers (aktif)', t: 'num' },
      { k: 'fleetPerCustomer', l: 'Average Fleet Size per Customer', t: 'num' },
      { k: 'personsPerCustomer', l: 'Personel ter-monitoring per Customer', t: 'num' },
      { k: 'newMixIntegration', l: 'Nilai integration project / pelanggan baru (IDR)', t: 'money' },
    ],
  },
  {
    sec: 'Revenue Streams',
    fields: [
      { k: 'hwPrice', l: 'GPS Hardware Selling Price / unit', t: 'money' },
      { k: 'hwCost', l: 'Hardware Procurement Cost / unit', t: 'money', internal: true },
      { k: 'installRev', l: 'Installation Revenue / unit', t: 'money' },
      { k: 'subVehicle', l: 'Subscription Revenue / unit / bulan', t: 'money' },
      { k: 'subPerson', l: 'Person Tracking / orang / bulan', t: 'money' },
      { k: 'maintRev', l: 'Monthly Maintenance / unit / bulan', t: 'money' },
      { k: 'spareRev', l: 'Pool Unit Cadangan / pelanggan / bulan', t: 'money' },
      { k: 'repairRev', l: 'Replacement Program / pelanggan / bulan', t: 'money' },
      { k: 'supportRev', l: 'Technical Support / pelanggan / bulan', t: 'money' },
      { k: 'customRev', l: 'Custom Development / bulan (total)', t: 'money' },
    ],
  },
  {
    sec: 'Cost Structure',
    fields: [
      { k: 'serverCost', l: 'Server & platform / bulan', t: 'money' },
      { k: 'connCost', l: 'Connectivity cost / unit / bulan', t: 'money', internal: true },
      { k: 'supportCost', l: 'Technical support team / bulan', t: 'money' },
      { k: 'opex', l: 'Operational Expenses / bulan', t: 'money' },
      { k: 'salesMkt', l: 'Sales & Marketing / bulan', t: 'money' },
      { k: 'employees', l: 'Employee Expenses / bulan', t: 'money' },
    ],
  },
  {
    sec: 'Growth & Investasi',
    fields: [
      { k: 'growth', l: 'Customer Growth / bulan (%)', t: 'pct' },
      { k: 'churn', l: 'Customer Churn / bulan (%)', t: 'pct' },
      { k: 'investmentReq', l: 'Investment Requirement (IDR)', t: 'money' },
    ],
  },
];

export function TOHO() {
  const state = useStore();
  const { updateTOHO } = useStore();
  const [horizon, setHorizon] = useState(12);
  const t = useMemo(() => calcTOHO(state), [state]);

  if (!t.proj) return null;

  const labels = t.proj.slice(0, horizon).map((p) => `B${p.m}`);

  const revData = {
    labels,
    datasets: [
      { label: 'Recurring', data: t.proj.slice(0, horizon).map((p) => p.mrr), backgroundColor: '#2E6BE6' },
      { label: 'One-time', data: t.proj.slice(0, horizon).map((p) => p.oneTime), backgroundColor: '#C9A227' },
    ],
  };

  const custData = {
    labels,
    datasets: [{
      label: 'Customers',
      data: t.proj.slice(0, horizon).map((p) => p.customers),
      borderColor: '#16294B',
      backgroundColor: 'rgba(22,41,75,.12)',
      fill: true,
      tension: 0.3,
    }],
  };

  const profitData: any = {
    labels,
    datasets: [
      {
        label: 'Operating profit',
        data: t.proj.slice(0, horizon).map((p) => p.op),
        backgroundColor: t.proj.slice(0, horizon).map((p) => (p.op >= 0 ? 'rgba(24,138,94,.6)' : 'rgba(196,66,63,.6)')),
      },
      {
        label: 'Cumulative',
        data: t.proj.slice(0, horizon).map((p) => p.cumProfit),
        type: 'line',
        borderColor: '#16294B',
        tension: 0.3,
        pointRadius: 2,
        borderWidth: 2,
      },
    ],
  };

  return (
    <div>
      <div className="mb-4 text-sm text-gray-600">
        <span className="bg-red-100 text-red-800 text-xs font-bold px-2 py-0.5 rounded">Internal</span>
        <span className="ml-2">Modul ini memodelkan bisnis TOHO GPS — terpisah dari ROI klien.</span>
      </div>

      {TOHO_SECTIONS.map((sec) => (
        <Card key={sec.sec} title={sec.sec}>
          <div className="grid grid-cols-2 gap-4">
            {sec.fields.map((f) => (
              <div key={f.k} className={f.internal ? 'opacity-70' : ''}>
                <Input
                  label={`${f.l}${f.internal ? ' 🔒 internal' : ''}`}
                  type="number"
                  value={state.toho[f.k as keyof typeof state.toho] as number}
                  onChange={(e) => updateTOHO(f.k, Number(e.target.value))}
                  format={f.t === 'money' ? fmtIDR(state.toho[f.k as keyof typeof state.toho] as number) : f.t === 'pct' ? fmtPct(state.toho[f.k as keyof typeof state.toho] as number, 1) : undefined}
                />
              </div>
            ))}
          </div>
        </Card>
      ))}

      <div className="grid grid-cols-4 gap-4 mb-6">
        <KPI label="MRR" value={fmtIDR(t.mrr)} sub="Monthly Recurring" />
        <KPI label="ARR" value={fmtIDR(t.arr)} sub="MRR × 12" />
        <KPI label="Gross Profit/bln" value={fmtIDR(t.grossProfitMonth)} sub={`GM ${fmtPct(t.gmTotal, 0)}`} />
        <KPI label="Op. Profit/bln" value={fmtIDR(t.opProfit)} accent={t.opProfit >= 0 ? 'green' : 'red'} />
        <KPI label="CAC" value={fmtIDR(t.cac)} sub="per pelanggan baru" />
        <KPI label="LTV" value={fmtIDR(t.ltv)} sub="gross profit basis" />
        <KPI label="Break-even" value={`${fmtN(t.beCustomers, 1)} cust`} accent="gold" />
        <KPI label="Investor Payback" value={t.investorPayback ? `${t.investorPayback} bln` : '> 36 bln'} accent="teal" />
      </div>

      <Card title="Proyeksi Bisnis">
        <div className="flex gap-2 mb-4">
          {[12, 24, 36].map((h) => (
            <button
              key={h}
              className={`px-3 py-1.5 text-sm rounded-lg border ${horizon === h ? 'bg-white border-blue shadow' : 'bg-gray-100 border-gray-200'}`}
              onClick={() => setHorizon(h)}
            >
              {h} bln
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="h-64">
            <Bar data={revData} options={{ responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true }, y: { stacked: true } } }} />
          </div>
          <div className="h-64">
            <Line data={custData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
          <div className="col-span-2 h-64">
            <Bar data={profitData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>
      </Card>

      <div className="bg-gold-100 border-l-4 border-gold p-4 rounded-r-lg">
        <b>Pemisahan metrik:</b> Client ROI ≠ TOHO Profit ≠ Investor Return. Angka di modul ini <b>tidak boleh</b> muncul di client presentation.
      </div>
    </div>
  );
}