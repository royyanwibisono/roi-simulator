import React from 'react';
import { useStore } from '../../store/useStore';

export function Topbar() {
  const { currentModule, meta } = useStore();

  const moduleInfo: Record<string, { title: string; sub: string }> = {
    dashboard: { title: 'Overview Dashboard', sub: 'Ringkasan eksekutif proyek' },
    discovery: { title: 'Client Discovery', sub: 'Pahami kondisi aktual calon klien' },
    assessment: { title: 'Problem Assessment', sub: 'Ubah keluhan menjadi masalah teknis' },
    solutions: { title: 'Solution Mapping', sub: 'Tiga pendekatan solusi' },
    costs: { title: 'Cost Estimation', sub: 'Kalkulator biaya' },
    roi: { title: 'Client ROI Simulator', sub: 'Manfaat finansial bagi klien' },
    toho: { title: 'TOHO Business Model', sub: 'Analisis investasi TOHO' },
    sensitivity: { title: 'Sensitivity Analysis', sub: 'Uji ketahanan hasil' },
    recommendation: { title: 'Business Recommendation', sub: 'Rekomendasi solusi' },
    learning: { title: 'Learning Center', sub: 'Alur berpikir bisnis & teknis' },
    presentation: { title: 'Presentation Center', sub: 'Materials presentasi' }
  };

  const info = moduleInfo[currentModule] || { title: 'Dashboard', sub: '' };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-gray-200 flex items-center gap-4 px-6 py-3">
      <div>
        <h1 className="text-lg font-bold text-navy-900">{info.title}</h1>
        <div className="text-xs text-gray-500">{info.sub}</div>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <span className={`px-3 py-1 text-xs font-bold rounded-full ${
          meta.mode === 'presentation' ? 'bg-blue-100 text-blue-800' : 'bg-gold-100 text-gold-800'
        }`}>
          {meta.mode === 'presentation' ? 'Presentation Mode' : 'Learning Mode'}
        </span>
      </div>
    </header>
  );
}