import React, { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { SOLUTIONS } from '../../utils/constants';
import { fmtIDR, fmtPct, fmtShort } from '../../utils/formatters';
import { calcRecommendation } from '../../utils/calculations';

export function Recommendation() {
  const state = useStore();
  const r = useMemo(() => calcRecommendation(state), [state]);
  const o = SOLUTIONS.find((x) => x.id === r.rec)!;
  const roi = r.roi;

  return (
    <div>
      <div className="mb-4 text-sm text-gray-600">
        Rekomendasi disusun dari hasil assessment, perbandingan opsi, dan kelayakan finansial.
      </div>

      <div className="border-t-4 border-gold bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <h3 className="text-xl font-bold">Recommended Solution — {o.name}</h3>
          <span className="bg-gold-100 text-gold-800 text-xs font-bold px-2 py-1 rounded">Rekomendasi</span>
        </div>

        <div className="grid grid-cols-4 gap-4 mb-6">
          <KPI label="Estimated Investment" value={fmtIDR(r.snap[r.rec as 'A' | 'B' | 'C'].oneTime)} sub="one-time" accent="gold" />
          <KPI label="Operational Cost" value={`${fmtIDR(r.snap[r.rec as 'A' | 'B' | 'C'].monthly)}/bln`} />
          <KPI label="Expected Benefit" value={fmtIDR(r.benBase * o.valueMult)} sub={`${Math.round(o.valueMult * 100)}% potensi`} accent="teal" />
          <KPI label="Client ROI / Payback" value={`${fmtPct(roi.roiPct, 0)} / ${roi.payback ? roi.payback + ' bln' : '≥' + roi.months + ' bln'}`} accent={roi.roiPct >= 0 ? 'green' : 'red'} />
        </div>

        <h4 className="font-bold mb-2">Reasoning</h4>
        <ul className="ml-4 list-disc text-sm text-gray-700 mb-4">
          {r.reasons.map((x, i) => <li key={i}>{x}</li>)}
        </ul>

        {r.financialNote && (
          <div className={`border-l-4 p-3 rounded-r-lg mb-4 ${r.financialNote === 'neg' ? 'bg-red-100 border-red' : 'bg-amber-100 border-amber'}`}>
            <b>Rekomendasi bertahap:</b>{' '}
            {r.financialNote === 'neg'
              ? 'ROI simulasi negatif — lakukan technical assessment lebih dalam atau pilot project.'
              : 'payback melebihi 18 bulan — pecah implementasi menjadi tahap-tahap.'}
          </div>
        )}

        <h4 className="font-bold mb-2">Main Risks</h4>
        <ul className="ml-4 list-disc text-sm text-gray-700 mb-4">
          <li><b>Verifikasi data:</b> baseline manfaat masih Simulation Assumption — wajib assessment sebelum dipakai dalam kontrak.</li>
          {r.connBad && <li><b>Konektivitas:</b> blindspot/coverage terbatas — pilih perangkat store & forward.</li>}
          {o.risk === 'high' && <li><b>Risiko migrasi:</b> deployment penuh berisiko downtime — jadwalkan bertahap.</li>}
          <li><b>Adopsi pengguna:</b> manfaat operasional butuh kebijakan & disiplin.</li>
        </ul>

        <h4 className="font-bold mb-2">Implementation Timeline</h4>
        <div className="overflow-x-auto mb-4">
          <table className="w-full text-sm">
            <thead className="bg-navy-800 text-white">
              <tr>
                <th className="p-2 text-left">Fase</th>
                <th className="p-2 text-left">Durasi</th>
                <th className="p-2 text-left">Aktivitas</th>
                <th className="p-2 text-left">Output</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b"><td className="p-2 font-bold">1. Assessment</td><td className="p-2">2–3 minggu</td><td className="p-2">Technical assessment, audit coverage</td><td className="p-2">Laporan assessment</td></tr>
              <tr className="border-b"><td className="p-2 font-bold">2. Pilot</td><td className="p-2">4–6 minggu</td><td className="p-2">Implementasi subset unit</td><td className="p-2">Data pilot + validasi</td></tr>
              <tr className="border-b"><td className="p-2 font-bold">3. Rollout</td><td className="p-2">{r.rec === 'C' ? '8–12' : '4–8'} minggu</td><td className="p-2">Instalasi/upgrade + konfigurasi</td><td className="p-2">Sistem penuh beroperasi</td></tr>
              <tr><td className="p-2 font-bold">4. Stabilisasi</td><td className="p-2">berkelanjutan</td><td className="p-2">Preventive maintenance, review KPI</td><td className="p-2">Success criteria tercapai</td></tr>
            </tbody>
          </table>
        </div>

        <h4 className="font-bold mb-2">Success Criteria</h4>
        <ul className="ml-4 list-disc text-sm text-gray-700">
          <li>Device uptime ≥ 95% dalam 2 bulan pertama.</li>
          <li>Data delay &lt; 60 detik pada area ber-sinyal.</li>
          <li>Rekonsiliasi ritase GPS vs tiket timbang ≥ 95%.</li>
          <li>Payback sesuai simulasi — diukur ulang di bulan ke-3 dan ke-6.</li>
        </ul>
      </div>
    </div>
  );
}