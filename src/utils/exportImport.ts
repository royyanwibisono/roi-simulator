import { useStore } from '../store/useStore';
import type { AppState } from '../types';
import { calcROI, calcTOHO, calcConfidence } from './calculations';

export interface ExportPayload {
  app: string;
  version: string;
  exportedAt: string;
  disclaimer: string;
  summary: {
    client: string | null;
    appliedOption: string;
    costs: { oneTime: number; monthly: number; tco: number };
    clientROI: {
      period: number;
      scenario: string;
      benefitMonthly: number;
      totalBenefit: number;
      net: number;
      roiPct: number;
      paybackMonth: number | null;
      npv: number;
    };
    toho: {
      mrr: number;
      arr: number;
      breakEvenCustomers: number;
      investorPaybackMonth: number | null;
    };
    confidence: { score: number; label: string; completeness: string };
  };
  state: AppState;
}

export function exportJSON(): void {
  const state = useStore.getState();
  
  // Calculate summary values
  const roi = calcROI(state);
  const toho = calcTOHO(state);
  const conf = calcConfidence(state);
  
  const payload: ExportPayload = {
    app: 'TOHO GPS — Business Solution & ROI Simulator',
    version: '1.1',
    exportedAt: new Date().toISOString(),
    disclaimer: 'Seluruh angka adalah simulasi berbasis asumsi — bukan data aktual / proyeksi terjamin.',
    summary: {
      client: state.discovery.companyName || null,
      appliedOption: state.solution.selectedOption || 'B',
      costs: { oneTime: roi.initial, monthly: roi.monthly, tco: roi.tco },
      clientROI: {
        period: roi.months,
        scenario: roi.scenario,
        benefitMonthly: roi.benMonthlyTotal,
        totalBenefit: roi.totalBenefit,
        net: roi.netBenefit,
        roiPct: Math.round(roi.roiPct),
        paybackMonth: roi.payback,
        npv: Math.round(roi.npv)
      },
      toho: {
        mrr: toho.mrr,
        arr: toho.arr,
        breakEvenCustomers: toho.beCustomers,
        investorPaybackMonth: toho.investorPayback
      },
      confidence: {
        score: conf.score,
        label: conf.label,
        completeness: Math.round(conf.completeness * 100) + '%'
      }
    },
    state: state as AppState
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const clientName = (state.discovery.companyName || 'skenario')
    .replace(/[^a-z0-9]/gi, '_')
    .slice(0, 30);
  a.href = url;
  a.download = `toho-gps-${clientName}-${timestamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  
  showToast('Skenario berhasil diekspor');
}

export interface ImportValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
  preview: {
    client: string;
    option: string;
    roi: string;
    period: string;
    exportedAt: string;
  } | null;
}

export function validateImport(data: any): ImportValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  if (!data) {
    errors.push('File kosong atau tidak valid');
    return { valid: false, errors, warnings, preview: null };
  }
  
  if (data.app !== 'TOHO GPS — Business Solution & ROI Simulator') {
    errors.push('File bukan skenario TOHO GPS yang valid');
    return { valid: false, errors, warnings, preview: null };
  }
  
  if (!data.state) {
    errors.push('File tidak memiliki data state');
    return { valid: false, errors, warnings, preview: null };
  }
  
  // Check required state sections
  const required = ['discovery', 'costs', 'roi', 'toho', 'sens', 'assessment'];
  required.forEach(key => {
    if (!data.state[key]) {
      errors.push(`Data ${key} tidak ditemukan`);
    }
  });
  
  // Version compatibility
  if (data.version && data.version !== '1.1') {
    warnings.push(`File versi ${data.version} — mungkin ada perbedaan format`);
  }
  
  // File age
  if (data.exportedAt) {
    const age = Date.now() - new Date(data.exportedAt).getTime();
    const days = Math.floor(age / (1000 * 60 * 60 * 24));
    if (days > 30) {
      warnings.push(`File berusia ${days} hari — data mungkin sudah kedaluwarsa`);
    }
  }
  
  const preview = data.state ? {
    client: data.state.discovery?.companyName || '(tanpa nama)',
    option: data.state.solution?.selectedOption || 'belum dipilih',
    roi: data.state.roi ? `${Math.round(data.state.roi.period || 0)} bulan` : '-',
    period: data.state.roi?.scenario || '-',
    exportedAt: data.exportedAt ? new Date(data.exportedAt).toLocaleString('id-ID') : '-'
  } : null;
  
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    preview
  };
}

export async function importJSONFromFile(file: File): Promise<void> {
  // File size check (max 5MB)
  if (file.size > 5 * 1024 * 1024) {
    showToast('File terlalu besar (maks 5MB)', 'error');
    return;
  }
  
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        const validation = validateImport(data);
        
        if (!validation.valid) {
          alert('Impor gagal:\n\n' + validation.errors.join('\n'));
          reject(new Error('Validation failed'));
          return;
        }
        
        if (validation.warnings.length > 0) {
          const proceed = confirm(
            'Peringatan:\n\n' + 
            validation.warnings.join('\n') + 
            '\n\nLanjutkan impor?'
          );
          if (!proceed) {
            reject(new Error('User cancelled'));
            return;
          }
        }
        
        // Show preview
        const preview = validation.preview!;
        const confirmed = confirm(
          `Preview Skenario:\n\n` +
          `Klien: ${preview.client}\n` +
          `Opsi: ${preview.option}\n` +
          `Periode: ${preview.roi}\n` +
          `Skenario: ${preview.period}\n` +
          `Diekspor: ${preview.exportedAt}\n\n` +
          `Data saat ini akan DITIMPA. Lanjutkan?`
        );
        
        if (!confirmed) {
          reject(new Error('User cancelled'));
          return;
        }
        
        // Apply import
        useStore.getState().importJSON(data);
        showToast('Skenario berhasil diimpor: ' + preview.client);
        resolve();
        
      } catch (err) {
        alert('File bukan JSON yang valid');
        reject(err);
      }
    };
    
    reader.onerror = () => {
      alert('Gagal membaca file');
      reject(new Error('File read error'));
    };
    
    reader.readAsText(file);
  });
}

export function triggerImportDialog(): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) {
      importJSONFromFile(file).catch(() => {});
    }
  };
  input.click();
}

const TOAST_DURATION_MS = 3000;
const TOAST_FADE_MS = 300;

/** Transient confirmation toast, styled with the app's design tokens. */
function showToast(message: string, type: 'success' | 'error' = 'success'): void {
  const toast = document.createElement('div');
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.className = [
    'fixed bottom-6 right-6 z-[9999] max-w-[min(380px,90vw)] rounded-card px-5 py-3',
    'text-[13px] text-white shadow-pop transition-opacity duration-300',
    'border-l-[3px]',
    type === 'error' ? 'bg-neg border-white/30' : 'bg-navy-800 border-gold'
  ].join(' ');
  toast.textContent = message;
  document.body.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = '0';
    window.setTimeout(() => toast.remove(), TOAST_FADE_MS);
  }, TOAST_DURATION_MS);
}

// Export to CSV (discovery data only)
export function exportDiscoveryCSV(): void {
  const state = useStore.getState();
  const rows = [
    ['Field', 'Value', 'Classification'],
    ['Company Name', state.discovery.companyName, state.classifications.companyName || 'client'],
    ['Industry', state.discovery.industry, state.classifications.industry || 'client'],
    ['Location', state.discovery.location, state.classifications.location || 'client'],
    ['Vehicles', String(state.discovery.vehicles), state.classifications.vehicles || 'verified'],
    ['Heavy Equipment', String(state.discovery.heavyEquipment), state.classifications.heavyEquipment || 'verified'],
    ['Personnel', String(state.discovery.personnel), state.classifications.personnel || 'verified'],
    ['GPS Brand', state.discovery.gpsBrand, state.classifications.gpsBrand || 'client'],
    ['Platform', state.discovery.platform, state.classifications.platform || 'client'],
    ['Installed Devices', String(state.discovery.installedDevices), state.classifications.installedDevices || 'verified'],
    ['Hardware Condition', state.discovery.hwCondition, state.classifications.hwCondition || 'unverified'],
    ['Connectivity Condition', state.discovery.connCondition, state.classifications.connCondition || 'unverified'],
    ['Subscription Cost', String(state.discovery.subCost), state.classifications.subCost || 'verified'],
  ];
  
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `toho-discovery-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Discovery data diekspor sebagai CSV');
}
