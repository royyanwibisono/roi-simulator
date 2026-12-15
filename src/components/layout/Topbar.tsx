import React, { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { DISCOVERY_FIELDS, BENEFIT_DEFS } from '../../utils/constants';

export function Topbar() {
  const { currentModule, meta, discovery, classifications, roi } = useStore();

  const confidence = useMemo(() => {
    const CLS_WEIGHT: Record<string, number> = { verified: 1, client: 0.75, assumption: 0.6, unverified: 0.45 };
    const CONF_W: Record<string, number> = { high: 1, medium: 0.65, low: 0.35 };
    
    let filled = 0, wsum = 0, total = 0;
    DISCOVERY_FIELDS.forEach(sec => sec.fields.forEach(f => {
      total++;
      const v = (discovery as any)[f.k];
      const ok = (f.t === 'text' || f.t === 'select') ? String(v || '').length > 0 : Number(v) > 0;
      if (ok) {
        filled++;
        wsum += (CLS_WEIGHT[classifications[f.k]] ?? 0.6);
      }
    }));
    
    const completeness = total ? filled / total : 0;
    const clsAvg = filled ? wsum / filled : 0;
    
    const en = BENEFIT_DEFS.map(d => roi.b[d.id]).filter(x => x && x.en);
    const benAvg = en.length ? en.reduce((a, x) => a + (CONF_W[x.conf] ?? 0.65), 0) / en.length : 0;
    
    const score = Math.round(100 * (0.45 * completeness + 0.35 * clsAvg + 0.20 * benAvg));
    
    return {
      score,
      completeness,
      label: score >= 75 ? 'Tinggi' : score >= 50 ? 'Sedang' : 'Rendah',
      cls: score >= 75 ? 'bg-green-100 text-green-800' : score >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
    };
  }, [discovery, classifications, roi]);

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
        <div className="flex items-center gap-2 text-xs">
          <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue rounded-full transition-all"
              style={{ width: `${Math.round(confidence.completeness * 100)}%` }}
            />
          </div>
          <span className="font-mono font-bold">{Math.round(confidence.completeness * 100)}%</span>
        </div>
        <span className={`px-3 py-1 text-xs font-bold rounded-full ${confidence.cls}`}>
          Data: {confidence.label} · {confidence.score}%
        </span>
        <span className={`px-3 py-1 text-xs font-bold rounded-full ${
          meta.mode === 'presentation' ? 'bg-blue-100 text-blue-800' : 'bg-gold-100 text-gold-800'
        }`}>
          {meta.mode === 'presentation' ? 'Presentation Mode' : 'Learning Mode'}
        </span>
      </div>
    </header>
  );
}