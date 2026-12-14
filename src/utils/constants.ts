export const SCENARIOS = {
  conservative: { label: 'Conservative', mult: 0.6, desc: 'Asumsi manfaat dipangkas 40%' },
  realistic: { label: 'Realistic', mult: 1.0, desc: 'Estimasi tengah' },
  optimistic: { label: 'Optimistic', mult: 1.3, desc: 'Kondisi terbaik' }
} as const;

export type ScenarioKey = keyof typeof SCENARIOS;

export const PERIODS = [6, 12, 24, 36];

export const CLS_OPTS = [
  ['client', 'Client Statement'],
  ['verified', 'Verified Fact'],
  ['unverified', 'Unverified Information'],
  ['assumption', 'Simulation Assumption']
] as const;

export const CLS_CHIP: Record<string, string> = {
  client: 'bg-blue-100 text-blue-800',
  verified: 'bg-green-100 text-green-800',
  unverified: 'bg-amber-100 text-amber-800',
  assumption: 'bg-purple-100 text-purple-800'
};

export const DAMAGE_RATE: Record<string, number> = {
  good: 0.10, partial: 0.30, poor: 0.60, unknown: 0.25
};

export const CHALLENGES = [
  { id: 'frequentFailure', label: 'Frequent Device Failure' },
  { id: 'gpsDelay', label: 'GPS Data Delay' },
  { id: 'blindspot', label: 'Signal Blindspots' },
  { id: 'inaccurateLoc', label: 'Inaccurate Location' },
  { id: 'missingHistory', label: 'Missing Operational History' },
  { id: 'poorVisibility', label: 'Poor Fleet Visibility' },
  { id: 'idleTime', label: 'Idle Time' },
  { id: 'downtime', label: 'Downtime' },
  { id: 'manualReport', label: 'Manual Reporting' },
  { id: 'personnelMon', label: 'Difficulty Monitoring Personnel' },
  { id: 'otherChallenge', label: 'Other' }
];

export interface Problem {
  id: string;
  cat: 'hardware' | 'connectivity' | 'software' | 'operations';
  name: string;
  desc: string;
  sym: string[];
  causes: string[];
  verify: string;
  opImpact: string;
  finImpact: string;
  prio: 'high' | 'medium' | 'low';
  action: string;
}

export const PROBLEMS: Problem[] = [
  { id: 'trackerFailure', cat: 'hardware', name: 'GPS Tracker Failure',
    desc: 'Perangkat GPS berhenti mengirim data atau sering offline.',
    sym: ['Device offline di platform', 'Data terakhir berhari-hari', 'LED mati'],
    causes: ['PCB rusak', 'Komponen aging', 'Firmware crash'],
    verify: 'Cek log online/offline, uji tegangan input, bench test.',
    opImpact: 'Unit beroperasi tanpa monitoring.',
    finImpact: 'Risiko kehilangan aset, biaya perbaikan darurat.',
    prio: 'high',
    action: 'Verifikasi per unit → unit rusak masuk program penggantian.' },
  { id: 'powerSupply', cat: 'hardware', name: 'Power Supply Problems',
    desc: 'Tracker tidak mendapat daya stabil.',
    sym: ['Offline saat engine starter', 'Log tegangan drop'],
    causes: ['Jalur kabel ACC salah', 'Fuse lemah', 'Alternator bermasalah'],
    verify: 'Ukur voltase saat engine on/off; cek fuse.',
    opImpact: 'Data bolong padahal perangkat sehat.',
    finImpact: 'Salah diagnosis berujung pembelian tidak perlu.',
    prio: 'medium',
    action: 'Perbaikan kelistrikan SEBELUM ganti perangkat.' },
  { id: 'antennaFailure', cat: 'hardware', name: 'Antenna Failure',
    desc: 'Antena GPS/GSM rusak atau konektor bermasalah.',
    sym: ['Sinyal GSM lemah', 'Posisi melompat', 'Track putus-putus'],
    causes: ['Antena patah', 'Konektor korosi', 'Kabel terjepit'],
    verify: 'Uji dengan antena cadangan di area sinyal baik.',
    opImpact: 'Akurasi posisi menurun drastis.',
    finImpact: 'Keputusan lapangan berbasis posisi salah.',
    prio: 'medium',
    action: 'Ganti antena, rapikan jalur kabel.' },
  { id: 'unstableCellular', cat: 'connectivity', name: 'Unstable Cellular Network',
    desc: 'Sinyal seluler di area operasi tidak stabil.',
    sym: ['Data terputus-putus', 'Ping tinggi'],
    causes: ['Coverage operator terbatas', 'Lokasi remote'],
    verify: 'Drive test rute operasi; bandingkan antar operator.',
    opImpact: 'Monitoring tidak kontinu.',
    finImpact: 'Butuh perangkat dual-SIM atau multi-operator.',
    prio: 'high',
    action: 'Audit coverage → pilih operator terbaik / dual-SIM.' },
  { id: 'blindspot', cat: 'connectivity', name: 'Operational Blindspots',
    desc: 'Area pit/kebun tertentu tanpa sinyal.',
    sym: ['Unit "hilang" di pit', 'Data baru muncul saat keluar area'],
    causes: ['Topografi', 'Jarak BTS jauh', 'Belum ada offline buffering'],
    verify: 'Petakan blindspot vs rute operasi.',
    opImpact: 'Riwayat perjalanan bolong.',
    finImpact: 'Verifikasi ritase lemah, sengketa klaim.',
    prio: 'high',
    action: 'Gunakan perangkat store & forward.' },
  { id: 'inaccurateGPS', cat: 'software', name: 'Inaccurate GPS Data',
    desc: 'Posisi tidak akurat atau melompat.',
    sym: ['Track zigzag', 'Posisi di luar jalan', 'Speed tidak masuk akal'],
    causes: ['Antena bermasalah', 'Multipath di pit', 'HDOP tinggi'],
    verify: 'Uji banding dengan HP di rute sama.',
    opImpact: 'Analisis rute tidak bisa dipercaya.',
    finImpact: 'Keputusan berbasis data salah.',
    prio: 'high',
    action: 'Perbaiki antena & instalasi, cek konfigurasi server.' },
  { id: 'excessiveIdle', cat: 'operations', name: 'Excessive Idle Time',
    desc: 'Mesin menyala tanpa aktivitas produktif.',
    sym: ['Idle hours tinggi', 'BBM "hilang" tanpa produktivitas'],
    causes: ['Kebiasaan operator', 'Antrian loading tidak terkelola'],
    verify: 'Laporan idle hours per unit vs benchmark.',
    opImpact: 'Efisiensi armada turun.',
    finImpact: 'BBM terbuang + biaya maintenance naik.',
    prio: 'high',
    action: 'Kebijakan idle & auto shutdown, monitoring harian.' },
  { id: 'heDowntime', cat: 'operations', name: 'Heavy Equipment Downtime',
    desc: 'Alat berat berhenti operasi tidak terjadwal.',
    sym: ['Breakdown berulang', 'Menunggu part lama'],
    causes: ['Maintenance reactive', 'Tidak ada monitoring kondisi'],
    verify: 'Hitung availability & MTTR dari log 3-6 bulan.',
    opImpact: 'Produksi tertunda.',
    finImpact: 'Jam produksi hilang bernilai jutaan/jam.',
    prio: 'high',
    action: 'Monitoring availability, preventive maintenance berbasis data.' },
  { id: 'fuelInefficiency', cat: 'operations', name: 'Fuel Inefficiency',
    desc: 'Konsumsi BBM di atas standar atau ada kebocoran.',
    sym: ['Liter/km naik', 'Selisih pengisian vs pemakaian'],
    causes: ['Idle berlebih', 'Rute tidak efisien', 'Kecurangan'],
    verify: 'Rekonsiliasi BBM vs odometer/jam mesin per unit.',
    opImpact: 'Cost per ton naik.',
    finImpact: 'Kebocoran BBM signifikan dari opex.',
    prio: 'high',
    action: 'Fuel monitoring, analisis konsumsi per unit.' },
  { id: 'tripValidation', cat: 'software', name: 'Poor Trip / Ritase Validation',
    desc: 'Ritase sulit divalidasi vs tiket timbang.',
    sym: ['Selisih tiket vs GPS', 'Sengketa dengan owner'],
    causes: ['Data bolong', 'Geofence salah', 'Definisi trip tidak tepat'],
    verify: 'Rekonsiliasi 1 minggu data tiket vs platform.',
    opImpact: 'Kepercayaan data rendah.',
    finImpact: 'Revenue leakage langsung bernilai % pendapatan.',
    prio: 'high',
    action: 'Rule engine ritase, rekonsiliasi rutin.' },
  { id: 'personnelVisibility', cat: 'operations', name: 'Limited Personnel Visibility',
    desc: 'Kesulitan memantau lokasi & keamanan personel.',
    sym: ['Kehadiran manual', 'Respons darurat lambat'],
    causes: ['Tidak ada personel tracking', 'Area kerja tersebar'],
    verify: 'Wawancara HSE & operasional.',
    opImpact: 'Respons darurat lambat.',
    finImpact: 'Risiko HSE + overtime tidak valid.',
    prio: 'medium',
    action: 'Personel tracking, panic button.' }
];

export const PROB_CATS = [
  { id: 'hardware', label: 'A. Hardware', icon: 'calc' },
  { id: 'connectivity', label: 'B. Connectivity', icon: 'layers' },
  { id: 'software', label: 'C. Software & Data', icon: 'screen' },
  { id: 'operations', label: 'D. Operational Management', icon: 'case' }
];

export const STATUS_OPTS = [
  ['not', 'Not Assessed'],
  ['investigating', 'Under Investigation'],
  ['verified', 'Verified'],
  ['resolved', 'Resolved']
] as const;

export interface CostLine {
  id: string;
  g: 'hardware' | 'software' | 'service';
  l: string;
  basis: string;
  freq: 'once' | 'monthly';
  def: number;
  tag: string | null;
  prof: Record<string, (number | boolean)[]>;
}

export const COST_LINES: CostLine[] = [
  { id: 'trackerRepHeavy', g: 'hardware', l: 'GPS Tracker Alat Berat — penggantian unit rusak', basis: 'replacedHeavy', freq: 'once', def: 1750000, tag: 'repl', prof: { A: [1], B: [1], C: [0] } },
  { id: 'trackerRepVeh', g: 'hardware', l: 'GPS Tracker Kendaraan — penggantian unit rusak', basis: 'replacedVeh', freq: 'once', def: 1750000, tag: 'repl', prof: { A: [1], B: [1], C: [0] } },
  { id: 'trackerHeavy', g: 'hardware', l: 'GPS Tracker Alat Berat — full deployment', basis: 'heavy', freq: 'once', def: 1750000, tag: 'hw', prof: { A: [0], B: [0], C: [1] } },
  { id: 'trackerVeh', g: 'hardware', l: 'GPS Tracker Kendaraan — full deployment', basis: 'vehicle', freq: 'once', def: 1750000, tag: 'hw', prof: { A: [0], B: [0], C: [1] } },
  { id: 'trackerPerson', g: 'hardware', l: 'GPS Tracker Personel (wearable)', basis: 'person', freq: 'once', def: 900000, tag: 'hw', prof: { A: [0], B: [0], C: [1] } },
  { id: 'installReplace', g: 'hardware', l: 'Instalasi unit pengganti (per unit)', basis: 'replaced', freq: 'once', def: 400000, tag: 'repl', prof: { A: [1], B: [1], C: [0] } },
  { id: 'installFull', g: 'hardware', l: 'Instalasi tracker full deployment', basis: 'unit', freq: 'once', def: 400000, tag: 'hw', prof: { A: [0], B: [0], C: [1] } },
  { id: 'installFix', g: 'hardware', l: 'Perbaikan kelistrikan & antena', basis: 'installFix', freq: 'once', def: 250000, tag: 'hw', prof: { A: [1], B: [1], C: [0] } },
  { id: 'sparePart', g: 'hardware', l: 'Pool unit cadangan awal', basis: 'unit', freq: 'once', def: 300000, tag: 'spare', prof: { A: [1], B: [1], C: [1] } },
  { id: 'subVehicle', g: 'software', l: 'Subscription monitoring / unit / bulan', basis: 'unit', freq: 'monthly', def: 85000, tag: 'sub', prof: { A: [0], B: [1], C: [1] } },
  { id: 'subPerson', g: 'software', l: 'Subscription person tracking / orang / bulan', basis: 'person', freq: 'monthly', def: 45000, tag: 'sub', prof: { A: [0], B: [1], C: [1] } },
  { id: 'dataComm', g: 'software', l: 'Data communication (SIM) / unit / bulan', basis: 'unit', freq: 'monthly', def: 25000, tag: 'sub', prof: { A: [0], B: [1], C: [1] } },
  { id: 'techAssessment', g: 'service', l: 'Technical assessment (sekali)', basis: 'flat', freq: 'once', def: 12500000, tag: null, prof: { A: [1], B: [1], C: [1] } },
  { id: 'maintenance', g: 'service', l: 'Maintenance contract / unit / bulan', basis: 'unit', freq: 'monthly', def: 45000, tag: 'maint', prof: { A: [1], B: [1], C: [1] } },
  { id: 'techSupport', g: 'service', l: 'Technical support / bulan', basis: 'flat', freq: 'monthly', def: 2500000, tag: null, prof: { A: [1], B: [1], C: [1] } }
];

export const COST_GROUP_LABEL: Record<string, string> = {
  hardware: 'Hardware',
  software: 'Software & Infrastructure',
  service: 'Service'
};

export interface BenefitField {
  k: string;
  l: string;
  t: 'money' | 'num' | 'pct' | 'area';
  d: number | string;
}

export interface BenefitDef {
  id: string;
  l: string;
  formula: string;
  fields: BenefitField[];
  source: string;
  conf: 'high' | 'medium' | 'low';
  nonFin?: boolean;
}

export const BENEFIT_DEFS: BenefitDef[] = [
  { id: 'downtime', l: 'Reduced Equipment Downtime',
    formula: 'jam downtime/bulan × biaya per jam × %penurunan',
    fields: [
      { k: 'hours', l: 'Downtime terkait monitoring (jam/bulan)', t: 'num', d: 80 },
      { k: 'cost', l: 'Biaya per jam downtime (IDR)', t: 'money', d: 400000 },
      { k: 'red', l: 'Estimasi penurunan (%)', t: 'pct', d: 20 }
    ],
    source: 'Log availability unit', conf: 'medium' },
  { id: 'fuel', l: 'Fuel Efficiency',
    formula: 'biaya BBM/bulan × %penghematan',
    fields: [
      { k: 'spend', l: 'Biaya BBM armada / bulan (IDR)', t: 'money', d: 600000000 },
      { k: 'red', l: 'Estimasi penghematan (%)', t: 'pct', d: 3 }
    ],
    source: 'Rekonsiliasi BBM vs odometer', conf: 'medium' },
  { id: 'idle', l: 'Idle Time Reduction',
    formula: 'jam idle × biaya per jam × %penurunan',
    fields: [
      { k: 'hours', l: 'Jam idle tanpa BBM produktif (jam/bulan)', t: 'num', d: 600 },
      { k: 'cost', l: 'Biaya opportunity per jam (IDR)', t: 'money', d: 100000 },
      { k: 'red', l: 'Estimasi penurunan (%)', t: 'pct', d: 10 }
    ],
    source: 'Laporan idle hours per unit', conf: 'medium' },
  { id: 'utilization', l: 'Improved Fleet Utilization',
    formula: 'nilai sewa unit tambahan × %realisasi',
    fields: [
      { k: 'rental', l: 'Nilai sewa unit tambahan / bulan (IDR)', t: 'money', d: 25000000 },
      { k: 'real', l: 'Realisasi (%)', t: 'pct', d: 40 }
    ],
    source: 'Analisis utilization', conf: 'low' },
  { id: 'reporting', l: 'Reduced Manual Reporting',
    formula: 'jam admin × tarif × %penurunan',
    fields: [
      { k: 'hours', l: 'Jam kerja admin (jam/bulan)', t: 'num', d: 200 },
      { k: 'rate', l: 'Tarif per jam (IDR)', t: 'money', d: 75000 },
      { k: 'red', l: 'Estimasi penurunan (%)', t: 'pct', d: 40 }
    ],
    source: 'Wawancara admin', conf: 'high' },
  { id: 'ritase', l: 'Better Ritase Validation',
    formula: 'pendapatan × %kebocoran × %recovery',
    fields: [
      { k: 'rev', l: 'Pendapatan hauling / bulan (IDR)', t: 'money', d: 800000000 },
      { k: 'leak', l: 'Estimasi kebocoran (%)', t: 'pct', d: 2 },
      { k: 'rec', l: 'Recovery (%)', t: 'pct', d: 60 }
    ],
    source: 'Rekonsiliasi tiket vs GPS', conf: 'low' },
  { id: 'supervision', l: 'Reduced Supervision Cost',
    formula: 'biaya supervisi × %penurunan',
    fields: [
      { k: 'cost', l: 'Biaya supervisi / bulan (IDR)', t: 'money', d: 120000000 },
      { k: 'red', l: 'Estimasi penurunan (%)', t: 'pct', d: 5 }
    ],
    source: 'Struktur biaya supervisi', conf: 'medium' },
  { id: 'visibility', l: 'Improved Asset Visibility',
    formula: 'Non-finansial — hanya dimonetisasi bila ada dasar verifikasi',
    fields: [
      { k: 'baseline', l: 'Nilai operasional terukur / bulan (IDR)', t: 'money', d: 0 },
      { k: 'imp', l: 'Realisasi (%)', t: 'pct', d: 0 }
    ],
    source: 'Kualitatif', conf: 'medium', nonFin: true }
];

export const COVERAGE_DEF: Record<string, number[]> = {
  A: [70, 50, 60, 50, 40, 20, 50, 40],
  B: [90, 85, 85, 85, 90, 70, 85, 85],
  C: [100, 100, 100, 100, 100, 100, 100, 100]
};

export const SOLUTIONS = [
  { id: 'A', name: 'OPTION A — Optimization & Replacement',
    tagline: 'Optimalkan unit sehat & ganti unit rusak — tanpa pindah platform.',
    scope: ['Technical assessment', 'Replacement of unserviceable units', 'Firmware adaptation', 'Pool unit cadangan', 'Technical support'],
    valueMult: 0.65, risk: 'low', riskL: 'Low' },
  { id: 'B', name: 'OPTION B — Selective Upgrade & Integration',
    tagline: 'Ganti yang rusak, pindah monitoring ke platform TOHO.',
    scope: ['Replace unserviceable devices', 'Pool unit cadangan', 'Platform integration', 'Person tracking', 'Technical support'],
    valueMult: 0.85, risk: 'medium', riskL: 'Medium' },
  { id: 'C', name: 'OPTION C — Integrated Solution Deployment',
    tagline: 'Solusi monitoring terintegrasi end-to-end.',
    scope: ['GPS tracker supply', 'Hardware installation', 'Fleet monitoring', 'Person tracking', 'Maintenance contract'],
    valueMult: 1.0, risk: 'high', riskL: 'High' }
];

export const SENS_PARAMS = [
  { id: 'hw', l: 'Hardware Cost (tracker)', min: 50, max: 150, d: 100 },
  { id: 'repl', l: 'Biaya Penggantian Unit Rusak', min: 50, max: 150, d: 100 },
  { id: 'spare', l: 'Biaya Unit Cadangan & Pool', min: 50, max: 150, d: 100 },
  { id: 'sub', l: 'Subscription Price', min: 50, max: 150, d: 100 },
  { id: 'maint', l: 'Maintenance Cost', min: 50, max: 150, d: 100 },
  { id: 'dtRed', l: 'Downtime Reduction', min: 50, max: 150, d: 100 },
  { id: 'fuelSave', l: 'Fuel Saving', min: 50, max: 150, d: 100 },
  { id: 'idleRed', l: 'Idle Time Reduction', min: 50, max: 150, d: 100 },
  { id: 'growth', l: 'Customer Growth (TOHO)', min: 50, max: 150, d: 100 },
  { id: 'churn', l: 'Customer Churn (TOHO)', min: 50, max: 150, d: 100 },
  { id: 'opCost', l: 'Operational Cost (TOHO)', min: 50, max: 150, d: 100 },
  { id: 'success', l: 'Implementation Success Rate', min: 50, max: 100, d: 100 }
];

export const SENS_CASES = {
  base: { l: 'Base Case', v: { hw: 100, repl: 100, spare: 100, sub: 100, maint: 100, dtRed: 100, fuelSave: 100, idleRed: 100, growth: 100, churn: 100, opCost: 100, success: 100 } },
  best: { l: 'Best Case', v: { hw: 90, repl: 90, spare: 95, sub: 100, maint: 95, dtRed: 125, fuelSave: 125, idleRed: 125, growth: 130, churn: 80, opCost: 95, success: 100 } },
  worst: { l: 'Worst Case', v: { hw: 120, repl: 130, spare: 130, sub: 90, maint: 115, dtRed: 60, fuelSave: 60, idleRed: 60, growth: 60, churn: 150, opCost: 125, success: 70 } }
};

export const DISCOVERY_FIELDS = [
  {
    sec: 'Company Profile',
    fields: [
      { k: 'companyName', l: 'Company Name', t: 'text', ph: 'PT …', cls: 'client' },
      { k: 'industry', l: 'Industry Sector', t: 'select', opts: ['Mining', 'Plantation', 'Logistics', 'Construction', 'Transportation', 'Field Services', 'Other'], cls: 'client' },
      { k: 'location', l: 'Operational Location', t: 'text', ph: 'Kabupaten / Provinsi', cls: 'client' },
      { k: 'vehicles', l: 'Number of Vehicles', t: 'num', min: 0, cls: 'verified' },
      { k: 'heavyEquipment', l: 'Number of Heavy Equipment', t: 'num', min: 0, cls: 'verified' },
      { k: 'personnel', l: 'Number of Field Personnel', t: 'num', min: 0, cls: 'verified' },
      { k: 'scale', l: 'Operational Scale', t: 'select', opts: ['Small (< 10 unit)', 'Medium (10–30 unit)', 'Large (31–100 unit)', 'Enterprise (> 100 unit)'], cls: 'client' },
      { k: 'businessModel', l: 'Business Model', t: 'select', opts: ['Owner / Rental Fleet', 'Mining Contractor', 'Transporter / Logistics', 'Plantation Company', 'Construction Company', 'Government / Public Service', 'Other'], cls: 'client' }
    ]
  },
  {
    sec: 'Existing Infrastructure',
    fields: [
      { k: 'gpsBrand', l: 'GPS Tracker Brand / Model', t: 'text', ph: 'Merek & model tracker', cls: 'client' },
      { k: 'platform', l: 'Existing Monitoring Platform', t: 'text', ph: 'Nama platform', cls: 'client' },
      { k: 'installedDevices', l: 'Number of Installed Devices', t: 'num', min: 0, cls: 'verified' },
      { k: 'hwCondition', l: 'Hardware Condition', t: 'select', opts: ['good – mayoritas berfungsi', 'partial – sebagian bermasalah', 'poor – banyak tidak berfungsi', 'unknown – belum diketahui'], cls: 'unverified' },
      { k: 'connCondition', l: 'Connectivity Condition', t: 'select', opts: ['stable – jaringan stabil', 'partial – ada area terbatas', 'poor – sering gangguan', 'unknown – belum diketahui'], cls: 'unverified' },
      { k: 'maintContract', l: 'Existing Maintenance Contract', t: 'select', opts: ['Active', 'Expired', 'None', 'Unknown'], cls: 'client' },
      { k: 'subCost', l: 'Current Subscription Cost / bulan (IDR)', t: 'num', min: 0, money: true, cls: 'verified' },
      { k: 'maintCost', l: 'Current Maintenance Cost / bulan (IDR)', t: 'num', min: 0, money: true, cls: 'unverified' },
      { k: 'techSupportExisting', l: 'Existing Technical Support', t: 'select', opts: ['Vendor OEM', 'Teknisi lokal', 'Tim internal', 'Tidak ada'], cls: 'client' },
      { k: 'platformAble', l: 'Platform mampu kebutuhan saat ini?', t: 'select', opts: ['Ya – cukup selama ini', 'Sebagian – beberapa fitur kurang', 'Tidak – sudah tidak memadai', 'Belum diketahui'], cls: 'unverified' }
    ]
  },
  {
    sec: 'Free Notes',
    fields: [
      { k: 'notes', l: 'Catatan hasil diskusi', t: 'area', cls: 'client' }
    ]
  }
];

export const TOHO_FIELDS = [
  {
    sec: 'Skala Bisnis',
    fields: [
      { k: 'customers', l: 'Number of Customers (aktif)', t: 'num', d: 3 },
      { k: 'fleetPerCustomer', l: 'Average Fleet Size per Customer (unit)', t: 'num', d: 40 },
      { k: 'personsPerCustomer', l: 'Personel ter-monitoring per Customer', t: 'num', d: 15 },
      { k: 'newMixIntegration', l: 'Nilai integration project / pelanggan baru (IDR)', t: 'money', d: 7500000 }
    ]
  },
  {
    sec: 'Revenue Streams',
    fields: [
      { k: 'hwPrice', l: 'GPS Hardware Selling Price / unit', t: 'money', d: 1750000 },
      { k: 'hwCost', l: 'Hardware Procurement Cost / unit', t: 'money', d: 1150000, internal: true },
      { k: 'installRev', l: 'Installation Revenue / unit', t: 'money', d: 400000 },
      { k: 'subVehicle', l: 'Subscription Revenue / unit / bulan', t: 'money', d: 85000 },
      { k: 'subPerson', l: 'Person Tracking Subscription / orang / bulan', t: 'money', d: 45000 },
      { k: 'maintRev', l: 'Monthly Maintenance Revenue / unit / bulan', t: 'money', d: 45000 },
      { k: 'spareRev', l: 'Pool Unit Cadangan / pelanggan / bulan', t: 'money', d: 4000000 },
      { k: 'repairRev', l: 'Replacement Program / pelanggan / bulan', t: 'money', d: 6000000 },
      { k: 'supportRev', l: 'Technical Support Revenue / pelanggan / bulan', t: 'money', d: 2500000 },
      { k: 'customRev', l: 'Custom Development / bulan (total)', t: 'money', d: 3000000 }
    ]
  },
  {
    sec: 'Cost Structure',
    fields: [
      { k: 'serverCost', l: 'Server & platform infrastructure / bulan', t: 'money', d: 3500000 },
      { k: 'connCost', l: 'Connectivity cost / unit / bulan', t: 'money', d: 12000, internal: true },
      { k: 'supportCost', l: 'Technical support team / bulan', t: 'money', d: 2500000 },
      { k: 'opex', l: 'Operational Expenses / bulan', t: 'money', d: 15000000 },
      { k: 'salesMkt', l: 'Sales & Marketing Expenses / bulan', t: 'money', d: 12000000 },
      { k: 'employees', l: 'Employee Expenses / bulan', t: 'money', d: 45000000 }
    ]
  },
  {
    sec: 'Growth & Investasi',
    fields: [
      { k: 'growth', l: 'Customer Growth per bulan (%)', t: 'pct', d: 8 },
      { k: 'churn', l: 'Customer Churn Rate per bulan (%)', t: 'pct', d: 1 },
      { k: 'investmentReq', l: 'Investment Requirement (IDR)', t: 'money', d: 750000000 }
    ]
  }
];