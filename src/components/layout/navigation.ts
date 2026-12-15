import type { IconName } from '../ui/Icon';

export interface NavItem {
  id: string;
  label: string;
  sub: string;
  icon: IconName;
}

/**
 * The module order is the consultation flow itself, so the numbered markers
 * on the rail carry real meaning: each step narrows the uncertainty left by
 * the previous one.
 */
export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Overview Dashboard', sub: 'Ringkasan eksekutif proyek, kesehatan data, dan hasil simulasi', icon: 'dashboard' },
  { id: 'discovery', label: 'Client Discovery', sub: 'Pahami kondisi aktual calon klien sebelum menawarkan solusi', icon: 'search' },
  { id: 'assessment', label: 'Problem Assessment', sub: 'Ubah keluhan klien menjadi masalah teknis yang dapat diverifikasi', icon: 'alert' },
  { id: 'solutions', label: 'Solution Mapping', sub: 'Tiga pendekatan solusi berbasis kondisi aktual, bukan target penjualan', icon: 'layers' },
  { id: 'costs', label: 'Cost Estimation', sub: 'Kalkulator biaya dengan seluruh asumsi dapat diedit', icon: 'calc' },
  { id: 'roi', label: 'Client ROI Simulator', sub: 'Manfaat finansial bagi KLIEN — terpisah dari profit TOHO', icon: 'trend' },
  { id: 'toho', label: 'TOHO Business Model', sub: 'Peluang bisnis & analisis investasi TOHO (internal)', icon: 'case' },
  { id: 'sensitivity', label: 'Sensitivity Analysis', sub: 'Uji ketahanan hasil terhadap perubahan asumsi', icon: 'sliders' },
  { id: 'recommendation', label: 'Business Recommendation', sub: 'Rekomendasi solusi, risiko, dan langkah implementasi', icon: 'check' },
  { id: 'learning', label: 'Learning Center', sub: 'Alur berpikir bisnis & teknis di balik setiap modul', icon: 'book' },
  { id: 'presentation', label: 'Presentation Center', sub: 'Materials presentasi untuk klien & investor', icon: 'screen' }
];

export function navItem(id: string): NavItem {
  return NAV_ITEMS.find((i) => i.id === id) ?? NAV_ITEMS[0];
}
