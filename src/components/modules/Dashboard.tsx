import React from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { fmtShort, fmtPct } from '../../utils/formatters';

export function Dashboard() {
  const { discovery, costs, solution } = useStore();

  return (
    <div>
      <div className="mb-4 text-sm text-gray-600">
        Ringkasan eksekutif dari seluruh modul.
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <KPI
          label="Rekomendasi Solusi"
          value={solution.selectedOption ? `Option ${solution.selectedOption}` : 'Belum dipilih'}
          sub="berdasarkan assessment"
          accent="gold"
        />
        <KPI
          label="Skala Klien"
          value={`${discovery.vehicles + discovery.heavyEquipment} unit`}
          sub={discovery.companyName || '—'}
        />
        <KPI
          label="Unit Rusak"
          value={costs.damagedUnits}
          sub={`dari ${discovery.vehicles + discovery.heavyEquipment} unit`}
          accent="red"
        />
        <KPI
          label="Model Bisnis"
          value={costs.businessModel.toUpperCase()}
          sub="struktur pembayaran"
        />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <Card title="Quick Navigation">
          <div className="grid grid-cols-2 gap-3">
            {['discovery', 'assessment', 'solutions', 'costs', 'roi', 'toho', 'sensitivity', 'recommendation'].map(mod => (
              <div key={mod} className="border border-gray-200 rounded-lg p-3 cursor-pointer hover:border-blue transition-colors">
                <div className="font-bold text-sm text-navy-900 capitalize">{mod}</div>
                <div className="text-xs text-gray-500 mt-1">Klik untuk navigasi</div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Prinsip Aplikasi">
          <div className="text-sm text-gray-600 space-y-2">
            <p><strong>TOHO GPS</strong> bukan sekadar penjual perangkat. Tujuan aplikasi ini: menggali kebutuhan → memverifikasi masalah → memilih solusi paling tepat.</p>
            <p><strong>Empat garis pemisah:</strong> (1) Client ROI ≠ TOHO profit ≠ investor return; (2) asumsi selalu dilabeli; (3) solusi mengikuti kondisi klien; (4) hasil simulasi bukan jaminan.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}