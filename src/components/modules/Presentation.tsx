import React, { useState, useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { SOLUTIONS, SCENARIOS, CHALLENGES, PROBLEMS, PROB_CATS } from '../../utils/constants';
import { fmtIDR, fmtShort, fmtPct, fmtN } from '../../utils/formatters';
import { calcRecommendation, calcTOHO, calcROI, counts } from '../../utils/calculations';

type Tab = 'client' | 'investor';

export function Presentation() {
  const state = useStore();
  const [tab, setTab] = useState<Tab>('client');
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [hideInternal, setHideInternal] = useState(true);
  const [narr, setNarr] = useState<Record<string, Record<string, string>>>({});

  const reco = useMemo(() => calcRecommendation(state), [state]);
  const toho = useMemo(() => calcTOHO(state), [state]);
  const roi = useMemo(() => calcROI(state), [state]);
  const o = SOLUTIONS.find((x) => x.id === reco.rec)!;

  const clientSections = useMemo(() => [
    { key: 'c1', t: 'Company & Operational Overview', text: `Kami memahami bahwa ${state.discovery.companyName || 'perusahaan Anda'} beroperasi di sektor ${state.discovery.industry} dengan ${state.discovery.vehicles} kendaraan, ${state.discovery.heavyEquipment} alat berat, dan ${state.discovery.personnel} personel lapangan di ${state.discovery.location || 'area operasi'}.` },
    { key: 'c2', t: 'Current Infrastructure', text: `Perusahaan sudah memiliki infrastruktur monitoring: ${state.discovery.installedDevices} unit terpasang (${state.discovery.gpsBrand || 'merek eksisting'}) dengan platform ${state.discovery.platform || 'eksisting'}.` },
    { key: 'c3', t: 'Operational Challenges', text: `Tantangan yang teridentifikasi: ${state.challenges.map((id) => CHALLENGES.find((c) => c.id === id)?.label).filter(Boolean).join(', ') || 'masih dalam proses pendataan'}.` },
    { key: 'c4', t: 'Assessment Findings', text: `Kami telah memetakan area masalah potensial. Temuan penting: masalah monitoring jarang berasal dari satu penyebab.` },
    { key: 'c5', t: 'Proposed Solutions', text: `Rekomendasi kami: ${o.name}. ${o.tagline}` },
    { key: 'c6', t: 'Investment Requirements', text: `Investasi awal: ${fmtIDR(roi.initial)}. Biaya operasional bulanan: ${fmtIDR(roi.monthly)}. TCO ${roi.months} bulan: ${fmtIDR(roi.tco)}.` },
    { key: 'c7', t: 'Expected Business Benefits', text: `Manfaat per bulan (skenario ${SCENARIOS[roi.scenario as keyof typeof SCENARIOS].label}): ± ${fmtShort(roi.benMonthlyTotal)}/bulan.` },
    { key: 'c8', t: 'ROI & Payback Period', text: `ROI ${fmtPct(roi.roiPct, 0)} dengan payback ${roi.payback ? roi.payback + ' bulan' : 'di luar periode simulasi'}.` },
  ], [state, reco, roi, o]);

  const investorSections = useMemo(() => [
    { key: 'i1', t: 'Business Overview', text: 'TOHO GPS adalah mitra solusi teknologi monitoring untuk industri tambang, perkebunan, logistik, dan konstruksi.' },
    { key: 'i2', t: 'Market Opportunity', text: 'Armada tambang, kebun, logistik, dan konstruksi di Indonesia tumbuh dengan kebutuhan monitoring yang belum sepenuhnya terlayani.' },
    { key: 'i3', t: 'Revenue Model', text: `Hardware sales, subscription platform, kontrak maintenance, program penggantian unit. MRR termodel ± ${fmtIDR(toho.mrr)}.` },
    { key: 'i4', t: 'Financial Projection', text: `Proyeksi berbasis asumsi: growth ${fmtPct(state.toho.growth, 0)}/bulan, churn ${fmtPct(state.toho.churn, 1)}/bulan. Break-even pada ± ${fmtN(toho.beCustomers, 1)} pelanggan.` },
    { key: 'i5', t: 'Investment Requirements', text: `Kebutuhan investasi termodel ± ${fmtIDR(toho.investmentReq)}. Investor payback: ${toho.investorPayback ? `± bulan ke-${toho.investorPayback}` : '> 36 bulan'}.` },
  ], [toho, state]);

  const sections = tab === 'client' ? clientSections : investorSections;
  const title = tab === 'client' ? 'TOHO GPS — Business Solution Proposal' : 'TOHO GPS — Business & Investment Overview';

  const getNarr = (key: string) => narr[tab]?.[key] || sections.find((s) => s.key === key)?.text || '';
  const setNarrFor = (key: string, val: string) => setNarr((n) => ({ ...n, [tab]: { ...(n[tab] || {}), [key]: val } }));

  return (
    <div>
      <div className="mb-4 text-sm text-gray-600">
        Materials presentasi yang disusun otomatis dari data modul lain.
      </div>

      <div className="flex gap-2 border-b-2 border-gray-200 mb-4">
        <button
          className={`px-4 py-2 text-sm font-semibold border-b-3 -mb-0.5 ${tab === 'client' ? 'text-blue border-blue' : 'text-gray-500 border-transparent'}`}
          onClick={() => setTab('client')}
        >
          Client Presentation
        </button>
        <button
          className={`px-4 py-2 text-sm font-semibold border-b-3 -mb-0.5 ${tab === 'investor' ? 'text-blue border-blue' : 'text-gray-500 border-transparent'}`}
          onClick={() => setTab('investor')}
        >
          Investor Presentation
        </button>
      </div>

      <Card>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex gap-2">
            <button
              className={`px-3 py-1.5 text-sm rounded-lg border ${mode === 'preview' ? 'bg-white border-blue shadow' : 'bg-gray-100 border-gray-200'}`}
              onClick={() => setMode('preview')}
            >
              Preview
            </button>
            <button
              className={`px-3 py-1.5 text-sm rounded-lg border ${mode === 'edit' ? 'bg-white border-blue shadow' : 'bg-gray-100 border-gray-200'}`}
              onClick={() => setMode('edit')}
            >
              Edit Narrative
            </button>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={hideInternal} onChange={(e) => setHideInternal(e.target.checked)} />
              Sembunyikan data internal
            </label>
            <Button variant="gold" size="sm" onClick={() => window.print()}>
              Print / Export PDF
            </Button>
          </div>
        </div>
      </Card>

      {mode === 'preview' ? (
        <div>
          <div className="bg-gradient-to-br from-navy-900 to-navy-600 text-white rounded-xl p-8 mb-4">
            <div className="text-xs font-bold tracking-widest text-gold uppercase">TOHO GPS</div>
            <h3 className="text-2xl font-bold mt-1">{title}</h3>
            <p className="text-gray-300 mt-2">
              {tab === 'client'
                ? `Disusun untuk ${state.discovery.companyName || 'Calon Klien'} — dokumen simulasi.`
                : 'Gambaran bisnis TOHO GPS untuk calon investor. Proyeksi bukan pendapatan aktual.'}
            </p>
            <div className="mt-4 text-xs text-gray-400 flex justify-between">
              <span>{new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              <span>Confidential</span>
            </div>
          </div>

          {sections.map((sec, i) => {
            const body = getNarr(sec.key);
            return (
              <div key={sec.key} className="bg-white border border-gray-200 rounded-xl p-6 mb-4 shadow-sm">
                <div className="text-xs font-bold tracking-widest text-gold-600 uppercase">Section {i + 1}</div>
                <h3 className="text-lg font-bold text-navy-900 mt-1">{sec.t}</h3>
                {body.split('\n').map((p, j) => (
                  <p key={j} className="text-sm text-gray-700 mt-2">{p}</p>
                ))}
                <div className="mt-4 pt-3 border-t border-gray-100 text-xs text-gray-400 flex justify-between">
                  <span>TOHO GPS — Business Solution & ROI Simulator</span>
                  <span>{i + 1} / {sections.length}</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card title={`Edit Narrative — ${title}`}>
          <div className="space-y-4">
            {sections.map((sec) => (
              <div key={sec.key}>
                <label className="text-xs font-semibold text-gray-600">{sec.t}</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mt-1"
                  rows={4}
                  value={getNarr(sec.key)}
                  onChange={(e) => setNarrFor(sec.key, e.target.value)}
                />
                <div className="text-xs text-gray-400 mt-1">Kosongkan untuk pakai teks otomatis.</div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}