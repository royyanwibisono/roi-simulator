import React from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { Select } from '../ui/Select';
import { PROBLEMS, PROB_CATS, STATUS_OPTS } from '../../utils/constants';

export function Assessment() {
  const { assessment, updateAssessment } = useStore();

  return (
    <div>
      <div className="mb-4 text-sm text-gray-600">
        Ubah keluhan klien menjadi masalah teknis yang dapat diverifikasi.
      </div>
      {PROB_CATS.map(cat => {
        const list = PROBLEMS.filter(p => p.cat === cat.id);
        return (
          <Card key={cat.id} title={cat.label}>
            <div className="space-y-2">
              {list.map(p => {
                const a = assessment[p.id] || { applies: false, status: 'not', prio: p.prio };
                return (
                  <details key={p.id} className="border border-gray-200 rounded-lg">
                    <summary className="cursor-pointer p-3 flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm flex-1">{p.name}</span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                        a.prio === 'high' ? 'bg-red-100 text-red-800' :
                        a.prio === 'medium' ? 'bg-amber-100 text-amber-800' :
                        'bg-green-100 text-green-800'
                      }`}>{a.prio.toUpperCase()}</span>
                      <label className="flex items-center gap-1 text-xs">
                        <input
                          type="checkbox"
                          checked={a.applies}
                          onChange={(e) => updateAssessment(p.id, { applies: e.target.checked })}
                        />
                        berlaku
                      </label>
                      <Select
                        options={STATUS_OPTS.map(o => ({ value: o[0], label: o[1] }))}
                        value={a.status}
                        onChange={(e) => updateAssessment(p.id, { status: e.target.value as any })}
                        className="text-xs"
                      />
                    </summary>
                    <div className="p-4 text-sm text-gray-600 space-y-2 border-t border-gray-100">
                      <p><b>Deskripsi:</b> {p.desc}</p>
                      <p><b>Gejala:</b> {p.sym.join('; ')}</p>
                      <p><b>Akar masalah:</b> {p.causes.join('; ')}</p>
                      <p><b>Verifikasi:</b> {p.verify}</p>
                      <p><b>Dampak operasional:</b> {p.opImpact}</p>
                      <p><b>Dampak finansial:</b> {p.finImpact}</p>
                      <p><b>Rekomendasi:</b> {p.action}</p>
                    </div>
                  </details>
                );
              })}
            </div>
          </Card>
        );
      })}
    </div>
  );
}