import React, { useState } from 'react';
import { Card } from '../ui/Card';

const TOPICS = [
  {
    t: 'Alur Konsultasi TOHO GPS',
    s: [
      { h: 'The Flow', p: 'Discovery → Assessment → Solution Mapping → Costing → ROI → Sensitivity → Recommendation → Presentation. Setiap langkah mempersempit ketidakpastian.' },
      { h: 'Why Order Matters', p: 'Melompat ke penawaran harga sebelum assessment = menebak. Data discovery yang salah membuat seluruh ROI salah.' },
    ],
  },
  {
    t: 'Teknik Discovery',
    s: [
      { h: 'Question Bank', p: 'Unit: berapa unit & jenisnya? Kondisi: berapa yang datanya normal masuk? Biaya: berapa langganan saat ini? Proses: bagaimana alur penanganan unit rusak?' },
      { h: 'Classification Discipline', p: 'Catat setiap jawaban dengan klasifikasinya: Client Statement, Verified Fact, Unverified, Simulation Assumption.' },
    ],
  },
  {
    t: 'Assessment Teknis',
    s: [
      { h: 'Method', p: 'Untuk setiap keluhan: gejala → hipotesis akar masalah → metode verifikasi → dampak → prioritas.' },
      { h: 'Priority Rule', p: 'Prioritas = dampak finansial × frekuensi × mudah diverifikasi.' },
    ],
  },
  {
    t: 'Solution Design',
    s: [
      { h: 'Three Doors', p: 'A: optimasi & maintenance. B: upgrade selektif. C: deployment terintegrasi. Pintu dipilih berdasarkan kondisi, bukan target sales.' },
    ],
  },
  {
    t: 'Costing & TCO',
    s: [
      { h: 'Formulas', p: 'One-Time = Σ harga × qty. Monthly = Σ item bulanan. TCO(n) = One-Time + Monthly × n.' },
      { h: "Don't Forget", p: 'SIM data, instalasi, spare part pool, preventive maintenance, dan biaya internal klien.' },
    ],
  },
  {
    t: 'ROI Klien',
    s: [
      { h: 'Formula', p: 'ROI = (Total Benefit − TCO) / TCO × 100%. Payback = bulan pertama cumulative net cash flow ≥ 0.' },
      { h: 'Benefit Discipline', p: 'Setiap manfaat butuh: baseline, improvement %, konversi finansial, sumber data, dan confidence level.' },
    ],
  },
  {
    t: 'Model Bisnis & Investor',
    s: [
      { h: 'Key Metrics', p: 'MRR, ARR, Gross Margin, Operating Profit, CAC, LTV, Churn, Break-even.' },
      { h: 'Investor Framing', p: 'Sajikan: masalah klien, model pendapatan, unit economics, proyeksi dengan label ASUMSI, dan kebutuhan investasi.' },
    ],
  },
  {
    t: 'Membaca Sensitivity',
    s: [
      { h: 'How To', p: 'Geser slider → lihat output berubah real-time. Tornado chart menunjukkan variabel paling berpengaruh.' },
      { h: 'Action Rule', p: 'Variabel paling sensitif = item pertama yang harus divalidasi dengan data lapangan sebelum kontrak.' },
    ],
  },
  {
    t: 'Presentasi & Negosiasi',
    s: [
      { h: 'Client Narrative', p: 'Buka dengan kondisi eksisting mereka → temuan assessment → opsi dengan trade-off → rekomendasi + alasan → investasi & ROI.' },
      { h: 'Investor Narrative', p: 'Masalah → solusi → market → revenue model → unit economics → proyeksi (label asumsi) → kebutuhan investasi → risiko.' },
    ],
  },
  {
    t: 'Common Mistakes',
    s: [
      { h: 'Selling', p: 'Menjual sebelum diagnosis; menjatuhkan vendor eksisting; menawarkan opsi termahal sebagai default.' },
      { h: 'Assessment', p: 'Menyimpulkan hardware rusak tanpa bench test; mengabaikan faktor jaringan & konfigurasi.' },
      { h: 'ROI', p: 'Double counting (idle vs BBM); melebih-lebihkan recovery ritase; lupa biaya berulang.' },
    ],
  },
];

const GLOSSARY = [
  ['MRR', 'Monthly Recurring Revenue — pendapatan berulang per bulan.'],
  ['ARR', 'Annual Recurring Revenue — MRR × 12.'],
  ['TCO', 'Total Cost of Ownership — total biaya klien.'],
  ['CAPEX', 'Belanja modal di muka.'],
  ['OPEX', 'Belanja operasional bulanan.'],
  ['ROI', '(Total Benefit − TCO) / TCO × 100%.'],
  ['NPV', 'Net Present Value — nilai kini arus kas bersih.'],
  ['Payback', 'Bulan pertama cumulative cash flow positif.'],
  ['Ramp-up', 'Fase awal implementasi ketika manfaat belum penuh.'],
  ['CAC', 'Customer Acquisition Cost — biaya sales & marketing per pelanggan baru.'],
  ['LTV', 'Life Time Value — GP recurring × estimasi masa langganan.'],
  ['Churn', 'Persentase pelanggan yang berhenti per bulan.'],
  ['Ritase', 'Satu siklus angkut (loading → hauling → dumping).'],
  ['Geofence', 'Batas area virtual pada peta.'],
  ['Blindspot', 'Area operasi tanpa sinyal seluler.'],
  ['Store-and-forward', 'Buffer data saat offline di dalam device.'],
];

const LENSES = ['Why This Matters', 'Business Insight', 'Technical Explanation', 'Calculation Logic', 'Real-World Example', 'How to Explain to Client', 'Questions to Ask', 'Common Mistakes'];

export function Learning() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div>
      <div className="mb-4 text-sm text-gray-600">
        Pustaka materi: alur berpikir bisnis & teknis di balik setiap modul.
      </div>

      {TOPICS.map((topic, idx) => (
        <details
          key={idx}
          className="border border-gold-100 border-l-4 border-l-gold rounded-lg bg-gradient-to-b from-amber-50 to-gold-100/30 mb-4"
          open={openIdx === idx}
          onClick={(e) => {
            e.preventDefault();
            setOpenIdx(openIdx === idx ? null : idx);
          }}
        >
          <summary className="cursor-pointer p-4 font-bold text-sm text-gold-800 flex items-center gap-2">
            <span className="text-gold-600">{openIdx === idx ? '−' : '+'}</span>
            {topic.t}
          </summary>
          <div className="px-4 pb-4 text-sm text-gray-800">
            {topic.s.map((sec, i) => (
              <div key={i} className="mt-3">
                <div className="text-xs font-bold text-gold-700 uppercase tracking-wider mb-1">{sec.h}</div>
                <p className="text-sm">{sec.p}</p>
              </div>
            ))}
          </div>
        </details>
      ))}

      <Card title="Lensa Pembelajaran">
        <div className="flex flex-wrap gap-2 mb-3">
          {LENSES.map((l) => (
            <span key={l} className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded">{l}</span>
          ))}
        </div>
        <p className="text-xs text-gray-500">Setiap panel belajar menjawab: mengapa penting → insight bisnis → penjelasan teknis → logika hitung → contoh nyata → cara menjelaskan ke klien → pertanyaan yang harus diajukan → kesalahan umum.</p>
      </Card>

      <Card title="Glosarium">
        <dl className="space-y-2">
          {GLOSSARY.map(([term, def]) => (
            <div key={term}>
              <dt className="font-bold text-sm text-navy-900">{term}</dt>
              <dd className="text-xs text-gray-600 ml-4">{def}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}