/**
 * Domain data and reference content for the TOHO GPS ROI simulator.
 * Ported 1:1 from the approved prototype (docs/z.ai.roi.html) so the
 * prototype remains a readable specification of this data.
 */

/* ---------- Enums & literal unions ---------- */
export type ProblemCategoryId = 'hardware' | 'connectivity' | 'software' | 'operations';
export type Priority = 'high' | 'medium' | 'low';
export type AssessmentStatus = 'not' | 'investigating' | 'verified' | 'resolved';
export type Confidence = 'high' | 'medium' | 'low';
export type CostGroup = 'hardware' | 'software' | 'service';
export type CostFrequency = 'once' | 'monthly';
export type SolutionOption = 'A' | 'B' | 'C';
export type ProductSegment = 'heavy' | 'vehicle' | 'person';
export type CostScope = ProductSegment | 'shared';

export interface ProductSegmentDef {
  id: ProductSegment;
  l: string;
  short: string;
  desc: string;
  unitLabel: string;
  /** Discovery field that supplies the default offered quantity. */
  discoveryKey: 'heavyEquipment' | 'vehicles' | 'personnel';
}

export interface Problem {
  id: string;
  cat: ProblemCategoryId;
  name: string;
  desc: string;
  sym: string[];
  causes: string[];
  verify: string;
  opImpact: string;
  finImpact: string;
  prio: Priority;
  action: string;
}

export interface ProblemCategory {
  id: ProblemCategoryId;
  l: string;
  icon: string;
}

export interface Challenge {
  id: string;
  l: string;
}

export interface CostLine {
  id: string;
  g: CostGroup;
  l: string;
  basis: string;
  freq: CostFrequency;
  def: number;
  tag: string | null;
  /** Which offered product owns this line; `shared` applies across products. */
  scope: CostScope;
  /** Per option: [enabled, override price?] */
  prof: Record<string, number[]>;
}

export interface Solution {
  id: SolutionOption;
  name: string;
  tagline: string;
  scope: string[];
  valueMult: number;
  risk: 'low' | 'medium' | 'high';
  riskL: string;
  when: string;
}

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
  conv: string;
  source: string;
  conf: Confidence;
  nonFin?: boolean;
  /** Products that can realise this benefit. Empty/undefined = cross-product. */
  segments?: ProductSegment[];
}

export interface DiscoveryField {
  k: string;
  l: string;
  t: 'text' | 'num' | 'select' | 'area';
  ph?: string;
  opts?: string[];
  min?: number;
  money?: boolean;
  cls: string;
}

export interface DiscoverySection {
  sec: string;
  fields: DiscoveryField[];
}

export interface TohoField {
  k: string;
  l: string;
  t: 'money' | 'num' | 'pct';
  d: number;
  internal?: boolean;
}

export interface TohoSection {
  sec: string;
  fields: TohoField[];
}

export interface SensitivityParam {
  id: string;
  l: string;
  min: number;
  max: number;
  d: number;
}

export interface LearningSection {
  h: string;
  p: string;
}

/** Standalone Learning Center article (as opposed to a per-module panel). */
export interface LearningTopic {
  t: string;
  s: LearningSection[];
}

export type LearningContent = LearningSection[] | LearningTopic;

export function isLearningTopic(content: LearningContent): content is LearningTopic {
  return !Array.isArray(content);
}

/* ---------- Product segmentation (vehicle / heavy equipment / wearable) ---------- */
export const PRODUCT_SEGMENTS: ProductSegmentDef[] = [
  {
    id: 'vehicle',
    l: 'GPS Kendaraan',
    short: 'Kendaraan',
    desc: 'Tracker kendaraan ringan/niaga: hardware, instalasi, subscription, SIM data, maintenance.',
    unitLabel: 'kendaraan',
    discoveryKey: 'vehicles'
  },
  {
    id: 'heavy',
    l: 'GPS Alat Berat',
    short: 'Alat Berat',
    desc: 'Tracker alat berat + sensor tambahan (level BBM / jam kerja), instalasi, subscription, maintenance.',
    unitLabel: 'unit alat berat',
    discoveryKey: 'heavyEquipment'
  },
  {
    id: 'person',
    l: 'Wearable Personel',
    short: 'Personel',
    desc: 'Perangkat wearable personel dengan subscription person tracking; dapat ditawarkan tanpa armada.',
    unitLabel: 'personel',
    discoveryKey: 'personnel'
  }
];

export const PRODUCT_SEGMENT_LABEL: Record<ProductSegment, string> = {
  heavy: 'GPS Alat Berat',
  vehicle: 'GPS Kendaraan',
  person: 'Wearable Personel'
};

/* ---------- Weights used by the data confidence score ---------- */
export const CLS_WEIGHT: Record<string, number> = { verified: 1, client: 0.75, assumption: 0.6, unverified: 0.45 };
export const CONF_W: Record<string, number> = { high: 1, medium: 0.65, low: 0.35 };

export const PALETTE = ['#16294B','#2E6BE6','#5B8DEF','#C9A227','#E2C568','#0E8F9C','#6E4FA3','#188A5E','#C4423F','#7488A8'];

export const SCENARIOS = {
  conservative: { label:'Conservative', mult:0.6,  desc:'Asumsi manfaat dipangkas 40% dari estimasi tengah' },
  realistic:    { label:'Realistic',    mult:1.0,  desc:'Estimasi tengah berdasarkan kondisi umum proyek' },
  optimistic:   { label:'Optimistic',   mult:1.3,  desc:'Kondisi terbaik: disiplin tinggi + data bagus' }
};

export const PERIODS = [6,12,24,36];

export const CLS_OPTS = [
  ['client','Client Statement'],
  ['verified','Verified Fact'],
  ['unverified','Unverified Information'],
  ['assumption','Simulation Assumption']
];

export const CLS_CHIP: Record<string, string> = { client:'chip-blue', verified:'chip-green', unverified:'chip-amber', assumption:'chip-purple' };

export const DAMAGE_RATE: Record<string, number> = { good:0.10, partial:0.30, poor:0.60, unknown:0.25 };

export const DISCOVERY_FIELDS: DiscoverySection[] = [
  { sec:'Company Profile', fields:[
    { k:'companyName', l:'Company Name', t:'text', ph:'PT …', cls:'client' },
    { k:'industry', l:'Industry Sector', t:'select', opts:['Mining','Plantation','Logistics','Construction','Transportation','Field Services','Other'], cls:'client' },
    { k:'location', l:'Operational Location', t:'text', ph:'Kabupaten / Provinsi', cls:'client' },
    { k:'vehicles', l:'Number of Vehicles', t:'num', min:0, cls:'verified' },
    { k:'heavyEquipment', l:'Number of Heavy Equipment', t:'num', min:0, cls:'verified' },
    { k:'personnel', l:'Number of Field Personnel', t:'num', min:0, cls:'verified' },
    { k:'scale', l:'Operational Scale', t:'select', opts:['Small (< 10 unit)','Medium (10–30 unit)','Large (31–100 unit)','Enterprise (> 100 unit)'], cls:'client' },
    { k:'businessModel', l:'Business Model', t:'select', opts:['Owner / Rental Fleet','Mining Contractor','Transporter / Logistics','Plantation Company','Construction Company','Government / Public Service','Other'], cls:'client' }
  ]},
  { sec:'Existing Infrastructure', fields:[
    { k:'gpsBrand', l:'GPS Tracker Brand / Model', t:'text', ph:'Merek & model tracker', cls:'client' },
    { k:'platform', l:'Existing Monitoring Platform', t:'text', ph:'Nama platform monitoring', cls:'client' },
    { k:'installedDevices', l:'Number of Installed Devices', t:'num', min:0, cls:'verified' },
    { k:'hwCondition', l:'Hardware Condition', t:'select', opts:['good – mayoritas berfungsi','partial – sebagian bermasalah','poor – banyak tidak berfungsi','unknown – belum diketahui'], cls:'unverified' },
    { k:'connCondition', l:'Connectivity Condition', t:'select', opts:['stable – jaringan stabil','partial – ada area terbatas','poor – sering gangguan','unknown – belum diketahui'], cls:'unverified' },
    { k:'maintContract', l:'Existing Maintenance Contract', t:'select', opts:['Active','Expired','None','Unknown'], cls:'client' },
    { k:'subCost', l:'Current Subscription Cost / bulan (IDR)', t:'num', min:0, money:true, cls:'verified' },
    { k:'maintCost', l:'Current Maintenance Cost / bulan (IDR)', t:'num', min:0, money:true, cls:'unverified' },
    { k:'techSupportExisting', l:'Existing Technical Support', t:'select', opts:['Vendor OEM','Teknisi lokal','Tim internal','Tidak ada'], cls:'client' },
    { k:'platformAble', l:'Platform eksisting mampu memenuhi kebutuhan saat ini?', t:'select', opts:['Ya – cukup selama ini','Sebagian – beberapa fitur kurang','Tidak – sudah tidak memadai','Belum diketahui'], cls:'unverified' }
  ]},
  { sec:'Free Notes - Hasil Diskusi dengan Calon Klien', fields:[
    { k:'notes', l:'Catatan hasil diskusi (meeting notes)', t:'area', cls:'client' }
  ]}
];

export const CHALLENGES: Challenge[] = [
  { id:'frequentFailure',  l:'Frequent Device Failure' },
  { id:'gpsDelay',         l:'GPS Data Delay' },
  { id:'blindspot',        l:'Signal Blindspots' },
  { id:'inaccurateLoc',    l:'Inaccurate Location' },
  { id:'missingHistory',   l:'Missing Operational History' },
  { id:'poorVisibility',   l:'Poor Fleet Visibility' },
  { id:'idleTime',         l:'Idle Time' },
  { id:'downtime',         l:'Downtime' },
  { id:'manualReport',     l:'Manual Reporting' },
  { id:'personnelMon',     l:'Difficulty Monitoring Personnel' },
  { id:'otherChallenge',   l:'Other (jelaskan di catatan)' }
];

export const PROBLEMS: Problem[] = [
  /* --- A. HARDWARE --- */
  { id:'trackerFailure', cat:'hardware', name:'GPS Tracker Failure',
    desc:'Perangkat GPS berhenti mengirim data atau sering offline dalam waktu lama.',
    sym:['Device tampil offline di platform','Data terakhir sudah berhari-hari','LED perangkat mati / tidak ada log'],
    causes:['PCB rusak akibat vibrasi / air','Komponen aging pada perangkat lama','Firmware crash','Kualitas perangkat di bawah standar'],
    verify:'Cek log online/offline di platform, uji tegangan input, dan bench test dengan SIM aktif.',
    opImpact:'Unit beroperasi tanpa monitoring - risiko penyalahgunaan, keselamatan, dan hilangnya visibilitas aset.',
    finImpact:'Risiko kehilangan aset, biaya perbaikan darurat, dan keputusan operasional tanpa data.',
    prio:'high', action:'Verifikasi per unit (bench test sebagai diagnosis) → unit yang rusak masuk program penggantian unit baru - kebijakan TOHO: tidak ada jasa repair unit (margin tipis, padat tenaga kerja).' },
  { id:'powerSupply', cat:'hardware', name:'Power Supply Problems',
    desc:'Tracker tidak mendapat daya stabil dari kendaraan / alat berat.',
    sym:['Offline saat engine starter','Log tegangan drop di platform','Perangkat mati total namun tracker baik saat dibench'],
    causes:['Jalur kabel ACC salah','Fuse lemah / rusak','Battery atau alternator bermasalah','Relay instalasi rusak'],
    verify:'Ukur voltase saat engine on/off; cek fuse dan jalur kabel; bandingkan dengan unit sehat.',
    opImpact:'Data bolong padahal perangkat sehat - monitoring terlihat "mati" tanpa alasan jelas.',
    finImpact:'Salah diagnosis berujung pembelian tracker baru yang sebenarnya tidak perlu.',
    prio:'medium', action:'Perbaikan kelistrikan oleh teknisi (fuse, relay, jalur kabel) SEBELUM mempertimbangkan ganti perangkat.' },
  { id:'antennaFailure', cat:'hardware', name:'Antenna Failure',
    desc:'Antena GPS/GSM rusak, lepas, atau konektornya bermasalah.',
    sym:['Sinyal GSM sangat lemah','Posisi melompat / no fix','Track putus-putus di area terbuka'],
    causes:['Antena patah / terbentur','Konektor korosi','Kabel antena terjepit / terpotong'],
    verify:'Uji perangkat dengan antena cadangan di area sinyal baik; bandingkan level sinyal.',
    opImpact:'Akurasi posisi menurun drastis meskipun perangkat utuh.',
    finImpact:'Keputusan lapangan berbasis posisi yang salah.',
    prio:'medium', action:'Ganti antena, rapikan jalur kabel, gunakan konektor tahan korosi.' },
  { id:'commModuleFailure', cat:'hardware', name:'Communication Module Failure',
    desc:'Modem GSM / modul komunikasi gagal registrasi ke jaringan operator.',
    sym:['Device online tapi data tidak naik','IMEI tidak terdaftar di platform','Gagal register operator'],
    causes:['Modem rusak','SIM lock / whitelist operator','APN salah','Firmware modul lama'],
    verify:'Uji kartu SIM di perangkat lain; cek log registrasi; validasi APN dan paket data.',
    opImpact:'Data tidak real-time - alert dan monitoring jadi telat.',
    finImpact:'Biaya langganan data tetap jalan tanpa manfaat penuh.',
    prio:'high', action:'Diagnostik modem & firmware untuk konfirmasi; unit yang gagal diganti unit baru via program penggantian - kebijakan: tidak ada repair per komponen.' },
  { id:'wiringDamage', cat:'hardware', name:'Damaged Wiring',
    desc:'Instalasi kelistrikan rusak akibat vibrasi, air, atau instalasi awal yang buruk.',
    sym:['Offline intermiten (kadang hidup)','Kabel dipilin tanpa konektor','Ground lemah / korosi'],
    causes:['Instalasi awal tidak standar','Konektor tidak tahan air','Vibrasi alat berat / hama'],
    verify:'Inspeksi fisik instalasi di unit; uji kontinuitas kabel.',
    opImpact:'Downtime monitoring berulang pada unit yang sama.',
    finImpact:'Biaya servis berulang yang sebenarnya bisa diselesaikan sekali rework.',
    prio:'medium', action:'Rework instalasi standar: fuse, konektor tahan air, cable gland, jalur rapi.' },
  { id:'componentAvailability', cat:'hardware', name:'Component Availability',
    desc:'Perangkat tua/EOL: komponen sulit didapat sehingga jalur perbaikan bukan opsi realistis - penggantian unit baru adalah satu-satunya jalur yang sehat.',
    sym:['Unit rusak menumpuk tanpa solusi','Vendor menolak perbaikan','Perangkat status EOL (end of life)'],
    causes:['Produk discontinued','Vendor tunggal','Tidak ada stok komponen di lokal'],
    verify:'Cek ketersediaan komponen ke vendor & pasar; tanyakan status support produk.',
    opImpact:'Unit rusak menunggu lama - de facto tanpa monitoring.',
    finImpact:'Semakin lama ditunda, downtime makin besar; unit rusak perlu segera masuk program penggantian.',
    prio:'medium', action:'Petakan unit EOL/rusak, susun program penggantian bertahap ke unit baru yang didukung penuh + pool unit cadangan.' },
  { id:'sparePartReq', cat:'hardware', name:'Spare Unit Pool Requirements',
    desc:'Tidak ada buffer unit cadangan di site sehingga penggantian unit rusak menunggu kirim dan MTTR panjang.',
    sym:['Unit menunggu pengiriman dari luar kota','Downtime 1–2 minggu per kasus'],
    causes:['Tidak ada perencanaan stok','Belum ada perjanjian supply unit'],
    verify:'Hitung frekuensi kerusakan 12 bulan terakhir dan MTTR saat ini.',
    opImpact:'Setiap kegagalan menjadi downtime panjang, bukan swap cepat.',
    finImpact:'Downtime alat berat dapat bernilai puluhan juta rupiah per hari.',
    prio:'medium', action:'Rekomendasi pool unit cadangan (umumnya 5–10% dari jumlah unit) + mekanisme swap cepat saat penggantian.' },
  /* --- B. CONNECTIVITY --- */
  { id:'unstableCellular', cat:'connectivity', name:'Unstable Cellular Network',
    desc:'Sinyal seluler di area operasi tidak stabil / berganti-ganti operator.',
    sym:['Data masuk terputus-putus','Ping tinggi / kirim ulang berulang','Kualitas beda antar operator'],
    causes:['Coverage operator terbatas','Lokasi remote','Konfigurasi SIM / APN kurang tepat'],
    verify:'Drive test rute operasi; bandingkan antar operator; cek peta coverage resmi.',
    opImpact:'Monitoring tidak kontinu - alert bisa terlambat.',
    finImpact:'Butuh perangkat dual-SIM atau kontrak multi-operator (biaya tambahan yang harus dihitung).',
    prio:'high', action:'Audit coverage → pilih operator terbaik / SIM multi-operator / perangkat dual-SIM.' },
  { id:'blindspot', cat:'connectivity', name:'Operational Blindspots',
    desc:'Area pit / kebun tertentu sama sekali tanpa sinyal.',
    sym:['Unit "hilang" di area pit','Data baru muncul saat unit keluar area','Gap track yang konsisten di lokasi sama'],
    causes:['Topografi (pit dalam, perbukitan)','Jarak BTS jauh','Belum ada solusi offline buffering'],
    verify:'Petakan blindspot vs rute operasi; catat durasi unit berada di area tanpa sinyal.',
    opImpact:'Riwayat perjalanan bolong - tidak tahu apa yang terjadi di area blindspot.',
    finImpact:'Verifikasi ritase lemah, sengketa klaim sulit dibela.',
    prio:'high', action:'Gunakan perangkat dengan penyimpanan offline (store & forward) yang sync saat kembali online.' },
  { id:'txDelay', cat:'connectivity', name:'Data Transmission Delay',
    desc:'Data tertib masuk namun tertunda menit hingga jam.',
    sym:['Posisi update lambat','Alert geofence terlambat','Timestamp device vs server jauh'],
    causes:['Jaringan lambat','Antrian server / gateway','Interval kirim perangkat terlalu longgar'],
    verify:'Bandingkan timestamp perangkat vs waktu diterima server untuk sampel unit.',
    opImpact:'Respons terhadap insiden tidak real-time.',
    finImpact:'Alert tidak efektif - pelanggaran kebijakan baru ketahuan setelah kejadian.',
    prio:'medium', action:'Set interval kirim sesuai kebutuhan (mis. 30–60 detik untuk alat berat), cek performa server.' },
  { id:'dataLoss', cat:'connectivity', name:'Data Loss',
    desc:'Data operasional hilang permanen dan tidak bisa dipulihkan.',
    sym:['Riwayat kosong padahal unit beroperasi','Laporan bulanan ada bagian hilang'],
    causes:['Kegagalan storage / server','Buffer perangkat kecil','Konfigurasi retensi salah'],
    verify:'Audit storage server dan sampling riwayat 30 hari per unit.',
    opImpact:'Tidak ada bukti operasional saat dibutuhkan.',
    finImpact:'Sengketa tagihan / klaim tidak terbela - langsung bernilai uang.',
    prio:'high', action:'Kebijakan backup & retensi data, perangkat dengan buffer memadai, monitoring server.' },
  { id:'offlineSync', cat:'connectivity', name:'Offline Data Synchronization',
    desc:'Data yang direkam saat offline tidak tersinkron otomatis dan lengkap saat online kembali.',
    sym:['Gap track hilang sebagian setelah unit kembali online','Kilometer/ritase tidak match'],
    causes:['Perangkat tanpa store & forward','Firmware lama','Proses sync gagal diam-diam'],
    verify:'Uji lintasan melewati blindspot → cek kelengkapan track setelah sync.',
    opImpact:'Data jarak & ritase tidak lengkap walau perangkat merekam.',
    finImpact:'Underbilling (pendapatan bocor) atau overclaim yang diklaim balik principal.',
    prio:'high', action:'Perangkat dengan buffer memadai + verifikasi mekanisme sync; uji berkala.' },
  /* --- C. SOFTWARE & DATA --- */
  { id:'inaccurateGPS', cat:'software', name:'Inaccurate GPS Data',
    desc:'Posisi tidak akurat, melompat, atau kecepatan tidak masuk akal.',
    sym:['Track zigzag','Posisi di luar jalan / di laut','Speed 200 km/j pada alat berat'],
    causes:['Antena bermasalah','Multipath di area pit','HDOP tinggi','Konfigurasi datum / filter server salah'],
    verify:'Uji banding dengan HP / handheld di rute yang sama; cek parameter HDOP di log.',
    opImpact:'Analisis rute & produktivitas tidak bisa dipercaya.',
    finImpact:'Keputusan berbasis data salah; sengketa operasional.',
    prio:'high', action:'Perbaiki antena & instalasi, cek konfigurasi server (datum, filter), kalibrasi ulang.' },
  { id:'incompleteHistory', cat:'software', name:'Incomplete Historical Records',
    desc:'Riwayat operasional tidak lengkap atau terhapus sebelum bisa dimanfaatkan.',
    sym:['Laporan bulanan bolong','Tidak bisa analisis tren'],
    causes:['Retensi data pendek','Data loss di sisi device/server','Offline sync gagal'],
    verify:'Sampling riwayat 30 hari pada beberapa unit; cek kebijakan retensi platform.',
    opImpact:'Analisis kinerja & perencanaan lemah.',
    finImpact:'Tidak bisa membuktikan klaim/billing historis.',
    prio:'medium', action:'Perpanjang retensi, export rutin, backup terjadwal.' },
  { id:'incorrectGeofence', cat:'software', name:'Incorrect Geofence',
    desc:'Polygon area (pit, dumping, estate) tidak sesuai kondisi lapangan.',
    sym:['Alert palsu masuk/keluar area','Unit "di luar" area padahal sedang bekerja'],
    causes:['Basemap tidak akurat','Polygon dibuat lama tanpa update','Koordinat salah input'],
    verify:'Validasi polygon dengan survey lapangan / plot posisi aktual vs boundary.',
    opImpact:'Alarm fatigue - alert diabaikan karena sering salah.',
    finImpact:'Pelanggaran area (mis. dumping salah) tidak terdeteksi.',
    prio:'medium', action:'Re-drawing geofence berbasis survey + review berkala (mis. tiap 6 bulan).' },
  { id:'tripValidation', cat:'software', name:'Poor Trip / Ritase Validation',
    desc:'Ritase & perjalanan sulit divalidasi - selisih dengan tiket timbang / manifest.',
    sym:['Selisih tiket vs data GPS','Ritase manual dicatat driver','Sengketa dengan owner/principal'],
    causes:['Data bolong (blindspot)','Geofence loading/dumping salah','Definisi trip di platform tidak tepat'],
    verify:'Rekonsiliasi 1 minggu data tiket timbang vs data platform per unit.',
    opImpact:'Kepercayaan data rendah - validasi manual terus berlanjut.',
    finImpact:'Revenue leakage atau overbill yang diklaim balik - langsung bernilai % pendapatan.',
    prio:'high', action:'Rule engine ritase (geofence + odometer + waktu), rekonsiliasi rutin, audit rule berkala.' },
  { id:'lackReports', cat:'software', name:'Lack of Operational Reports',
    desc:'Laporan operasional disusun manual dan tidak otomatis.',
    sym:['Admin mengcompile Excel tiap minggu','Manajemen menerima laporan telat'],
    causes:['Platform tidak punya template report sesuai kebutuhan','Tidak ada distribusi otomatis'],
    verify:'Daftar kebutuhan report vs fitur platform; hitung jam admin untuk reporting.',
    opImpact:'Waktu admin terbuang, data sampai ke pengambil keputusan terlambat.',
    finImpact:'Biaya admin berulang + keterlambatan keputusan.',
    prio:'medium', action:'Konfigurasi report otomatis (harian/mingguan), distribusi email/WhatsApp, template sesuai KPI.' },
  { id:'integrationProblems', cat:'software', name:'Data Integration Problems',
    desc:'Data GPS tidak terhubung dengan sistem lain (ERP, HR, payroll, dispatch).',
    sym:['Input ganda di beberapa sistem','Angka antar sistem tidak nyambung'],
    causes:['API vendor tidak tersedia / berbayar','Format data berbeda','Vendor menutup akses API'],
    verify:'Cek dokumentasi & hak akses API vendor saat ini; uji endpoint yang tersedia.',
    opImpact:'Silo data - setiap sistem hidup sendiri.',
    finImpact:'Biaya input ganda dan analisis lintas sistem manual.',
    prio:'low', action:'Evaluasi opsi API/middleware; bila vendor menutup akses, jadikan pertimbangan dalam pilihan platform.' },
  /* --- D. OPERATIONAL MANAGEMENT --- */
  { id:'excessiveIdle', cat:'operations', name:'Excessive Idle Time',
    desc:'Mesin menyala tanpa aktivitas produktif dalam durasi lama.',
    sym:['Idle hours tinggi per unit','BBM "hilang" tanpa produktivitas'],
    causes:['Kebiasaan driver/operator','Antrian loading tidak terkelola','Tidak ada kebijakan idle'],
    verify:'Laporan idle hours per unit vs benchmark; validasi spot-check lapangan.',
    opImpact:'Efisiensi armada turun, jam mesin bertambah tanpa produktivitas.',
    finImpact:'BBM terbuang + biaya maintenance naik (jam mesin).',
    prio:'high', action:'Kebijakan idle & auto shutdown, monitoring harian, coaching operator.' },
  { id:'heDowntime', cat:'operations', name:'Heavy Equipment Downtime',
    desc:'Alat berat berhenti operasi secara tidak terjadwal (breakdown / standby tanpa info).',
    sym:['Breakdown berulang','Menunggu part lama','Unit standby tanpa keterangan'],
    causes:['Maintenance reactive','Tidak ada monitoring kondisi & jam mesin','Data downtime tidak tercatat'],
    verify:'Hitung availability & MTTR dari log operasional 3–6 bulan.',
    opImpact:'Produksi tertunda - target hauling / panen tidak tercapai.',
    finImpact:'Jam produksi hilang bernilai jutaan rupiah per jam untuk alat besar.',
    prio:'high', action:'Monitoring availability per unit, preventive maintenance berbasis data, alert standby.' },
  { id:'fuelInefficiency', cat:'operations', name:'Fuel Inefficiency',
    desc:'Konsumsi BBM di atas standar atau ada indikasi kebocoran/siphoning.',
    sym:['Liter/km atau liter/jam naik','Selisih pengisian vs pemakaian','Konsumsi tidak konsisten antar unit sejenis'],
    causes:['Idle berlebih','Rute tidak efisien','Kecurangan / penyalahgunaan','Sensor BBM tidak ada / rusak'],
    verify:'Rekonsiliasi BBM vs odometer/jam mesin per unit per bulan.',
    opImpact:'Cost per ton / per km naik.',
    finImpact:'Kebocoran BBM bisa mencapai porsi signifikan dari opex armada.',
    prio:'high', action:'Fuel monitoring (sensor level/flow), analisis konsumsi per unit, penutupan proses pengisian.' },
  { id:'manualSupervision', cat:'operations', name:'Manual Supervision',
    desc:'Supervisor melakukan pengecekan lapangan secara manual untuk memastikan unit/personel.',
    sym:['Waktu supervisor banyak habis untuk "ngecek"','Telepon berulang ke driver/operator'],
    causes:['Tidak ada visibility real-time','Laporan tidak otomatis'],
    verify:'Hitung jam supervisor untuk patroli/pengecekan dalam seminggu.',
    opImpact:'Supervisor tidak fokus pada improvement & penanganan masalah.',
    finImpact:'Biaya supervisi tinggi tanpa peningkatan kualitas keputusan.',
    prio:'medium', action:'Dashboard & alert otomatis; geser peran supervisor dari "mengecek" ke "menganalisis".' },
  { id:'poorUtilization', cat:'operations', name:'Poor Asset Utilization',
    desc:'Unit menganggur atau dipakai tidak optimal sementara kapasitas tambahan disewa.',
    sym:['Utilization rendah di banyak unit','Sewa unit tambahan padahal ada unit idle'],
    causes:['Penjadwalan manual','Data utilization tidak akurat','Alokasi unit tidak berbasis data'],
    verify:'Hitung utilization per unit per bulan (jam kerja / jam tersedia).',
    opImpact:'Kapasitas armada tidak optimal.',
    finImpact:'Biaya sewa unit tambahan yang sebenarnya bisa dihindari - besar per bulan.',
    prio:'medium', action:'Analisis utilization, re-balancing armada, basis data untuk keputusan sewa vs pindah unit.' },
  { id:'personnelVisibility', cat:'operations', name:'Limited Personnel Visibility',
    desc:'Kesulitan memantau lokasi & keamanan personel lapangan.',
    sym:['Kehadiran lapangan dicatat manual','Respons darurat lambat','Overtime sulit divalidasi'],
    causes:['Tidak ada personel tracking','Area kerja tersebar & remote'],
    verify:'Wawancara HSE & operasional; hitung insiden laporan yang terlambat.',
    opImpact:'Respons darurat lambat; kehadiran & distribusi personel sulit direncanakan.',
    finImpact:'Risiko HSE (besaran dampak sulit dihitung tapi tinggi) + overtime yang tidak valid.',
    prio:'medium', action:'Personel tracking (tracker portable / ID badge), panic button, integrasi laporan kehadiran.' }
];

export const PROB_CATS: ProblemCategory[] = [
  { id:'hardware',    l:'A. Hardware',              icon:'ic-calc' },
  { id:'connectivity',l:'B. Connectivity',          icon:'ic-layers' },
  { id:'software',    l:'C. Software & Data',       icon:'ic-screen' },
  { id:'operations',  l:'D. Operational Management',icon:'ic-case' }
];

export const STATUS_OPTS = [
  ['not','Not Assessed'],['investigating','Under Investigation'],['verified','Verified'],['resolved','Resolved']
];

export const COST_LINES: CostLine[] = [
  /* Hardware — per segmen produk */
  { id:'trackerRepHeavy', g:'hardware', l:'GPS Tracker Alat Berat — penggantian unit rusak (per unit diganti)', basis:'replacedHeavy', freq:'once', def:1750000, tag:'repl', scope:'heavy', prof:{A:[1],B:[1],C:[0]} },
  { id:'trackerRepVeh',   g:'hardware', l:'GPS Tracker Kendaraan — penggantian unit rusak (per unit diganti)', basis:'replacedVeh', freq:'once', def:1750000, tag:'repl', scope:'vehicle', prof:{A:[1],B:[1],C:[0]} },
  { id:'trackerRepPerson',g:'hardware', l:'GPS Tracker Personel (wearable) — penggantian unit rusak (per unit diganti)', basis:'replacedPerson', freq:'once', def:900000, tag:'repl', scope:'person', prof:{A:[1],B:[1],C:[0]} },
  { id:'trackerHeavy',    g:'hardware', l:'GPS Tracker Alat Berat — full deployment (semua unit alat berat)', basis:'heavy', freq:'once', def:1750000, tag:'hw', scope:'heavy', prof:{A:[0],B:[0],C:[1]} },
  { id:'trackerVeh',      g:'hardware', l:'GPS Tracker Kendaraan — full deployment (semua unit kendaraan)', basis:'vehicle', freq:'once', def:1750000, tag:'hw', scope:'vehicle', prof:{A:[0],B:[0],C:[1]} },
  { id:'trackerPerson',   g:'hardware', l:'GPS Tracker Personel (wearable) — supply semua personel terdaftar', basis:'person', freq:'once', def:900000, tag:'hw', scope:'person', prof:{A:[0],B:[0],C:[1]} },
  { id:'installReplaceHeavy', g:'hardware', l:'Instalasi unit pengganti — alat berat (per unit diganti)', basis:'replacedHeavy', freq:'once', def:400000, tag:'repl', scope:'heavy', prof:{A:[1],B:[1],C:[0]} },
  { id:'installReplaceVeh',   g:'hardware', l:'Instalasi unit pengganti — kendaraan (per unit diganti)', basis:'replacedVeh', freq:'once', def:400000, tag:'repl', scope:'vehicle', prof:{A:[1],B:[1],C:[0]} },
  { id:'installFullHeavy',    g:'hardware', l:'Instalasi tracker full deployment — alat berat (per unit)', basis:'heavy', freq:'once', def:400000, tag:'hw', scope:'heavy', prof:{A:[0],B:[0],C:[1]} },
  { id:'installFullVeh',      g:'hardware', l:'Instalasi tracker full deployment — kendaraan (per unit)', basis:'vehicle', freq:'once', def:400000, tag:'hw', scope:'vehicle', prof:{A:[0],B:[0],C:[1]} },
  { id:'installFixHeavy',     g:'hardware', l:'Perbaikan kelistrikan & antena — instalasi alat berat (per unit)', basis:'installFixHeavy', freq:'once', def:250000, tag:'hw', scope:'heavy', prof:{A:[1],B:[1],C:[0]} },
  { id:'installFixVeh',       g:'hardware', l:'Perbaikan kelistrikan & antena — instalasi kendaraan (per unit)', basis:'installFixVeh', freq:'once', def:250000, tag:'hw', scope:'vehicle', prof:{A:[1],B:[1],C:[0]} },
  { id:'sensorCost',          g:'hardware', l:'Sensor tambahan — alat berat (level BBM / jam kerja)', basis:'heavy', freq:'once', def:900000, tag:'hw', scope:'heavy', prof:{A:[0],B:[1],C:[1]} },
  { id:'commModuleHeavy',     g:'hardware', l:'Modul komunikasi area blindspot — alat berat (per unit)', basis:'blindspotHeavy', freq:'once', def:450000, tag:'hw', scope:'heavy', prof:{A:[1],B:[1],C:[1]} },
  { id:'commModuleVeh',       g:'hardware', l:'Modul komunikasi area blindspot — kendaraan (per unit)', basis:'blindspotVeh', freq:'once', def:450000, tag:'hw', scope:'vehicle', prof:{A:[1],B:[1],C:[1]} },
  /* Hardware — lintas produk */
  { id:'sparePart',           g:'hardware', l:'Pool unit cadangan awal (per unit armada yang ditawarkan)', basis:'unit', freq:'once', def:300000, tag:'spare', scope:'shared', prof:{A:[1],B:[1],C:[1]} },
  /* Software & Infrastructure — per segmen */
  /* Subscription & SIM follow hardware units actually purchased, same basis as maintenance. */
  { id:'subHeavy',      g:'software', l:'Subscription monitoring alat berat — unit yang dibeli / bulan', basis:'purchasedHeavy', freq:'monthly', def:85000, tag:'sub', scope:'heavy', prof:{A:[0],B:[1],C:[1]} },
  { id:'subVeh',        g:'software', l:'Subscription monitoring kendaraan — unit yang dibeli / bulan', basis:'purchasedVeh', freq:'monthly', def:85000, tag:'sub', scope:'vehicle', prof:{A:[0],B:[1],C:[1]} },
  { id:'subPerson',     g:'software', l:'Subscription person tracking — unit yang dibeli / orang / bulan', basis:'purchasedPerson', freq:'monthly', def:45000, tag:'sub', scope:'person', prof:{A:[0],B:[1],C:[1]} },
  { id:'dataCommHeavy', g:'software', l:'Data communication (SIM data) alat berat — unit yang dibeli / bulan', basis:'purchasedHeavy', freq:'monthly', def:25000, tag:'sub', scope:'heavy', prof:{A:[0],B:[1],C:[1]} },
  { id:'dataCommVeh',   g:'software', l:'Data communication (SIM data) kendaraan — unit yang dibeli / bulan', basis:'purchasedVeh', freq:'monthly', def:25000, tag:'sub', scope:'vehicle', prof:{A:[0],B:[1],C:[1]} },
  { id:'dataCommPerson',g:'software', l:'Data communication (SIM data) personel — unit yang dibeli / bulan', basis:'purchasedPerson', freq:'monthly', def:0, tag:'sub', scope:'person', prof:{A:[0],B:[1],C:[1]} },
  /* Software & Infrastructure — lintas produk */
  { id:'platformSetup',  g:'software', l:'Platform setup / reconfiguration', basis:'flat', freq:'once', def:15000000, tag:null, scope:'shared', prof:{A:[1,5000000],B:[1],C:[1]} },
  { id:'apiIntegration', g:'software', l:'API / protocol integration', basis:'flat', freq:'once', def:7500000, tag:null, scope:'shared', prof:{A:[0],B:[1],C:[1]} },
  /* Firmware adaptation: vendor GPS push data ke domain/platform sendiri — agar unit baru TOHO bisa
     push ke platform eksisting klien, protokol & format data harus disesuaikan (update firmware, berbayar).
     Hanya relevan di Option A; di B/C unit baru native ke platform TOHO sehingga tidak perlu. */
  { id:'firmwareAdapt',  g:'software', l:'Firmware adaptation — sesuaikan protokol data ke platform eksisting (per unit diganti)', basis:'replaced', freq:'once', def:400000, tag:null, scope:'shared', prof:{A:[1],B:[0],C:[0]} },
  { id:'serverInfra',    g:'software', l:'Server infrastructure (opsi on-premise) / bulan', basis:'flat', freq:'monthly', def:0, tag:null, scope:'shared', prof:{A:[0],B:[0],C:[0]} },
  /* Service — per segmen */
  /* Maintenance covers hardware units actually purchased (replacement units in A/B, full deployment units in C). */
  { id:'maintenanceHeavy',  g:'service', l:'Maintenance contract alat berat — unit yang dibeli / bulan', basis:'purchasedHeavy', freq:'monthly', def:45000, tag:'maint', scope:'heavy', prof:{A:[1],B:[1],C:[1]} },
  { id:'maintenanceVeh',    g:'service', l:'Maintenance contract kendaraan — unit yang dibeli / bulan', basis:'purchasedVeh', freq:'monthly', def:45000, tag:'maint', scope:'vehicle', prof:{A:[1],B:[1],C:[1]} },
  { id:'maintenancePerson', g:'service', l:'Maintenance / penggantian wearable personel — unit yang dibeli / bulan (opsional)', basis:'purchasedPerson', freq:'monthly', def:0, tag:'maint', scope:'person', prof:{A:[1],B:[1],C:[1]} },
  /* Service — lintas produk */
  { id:'techAssessment', g:'service',  l:'Technical assessment (sekaligus di awal)', basis:'flat', freq:'once', def:12500000, tag:null, scope:'shared', prof:{A:[1],B:[1],C:[1]} },
  { id:'preventiveMaintenance', g:'service', l:'Preventive maintenance visit / bulan', basis:'flat', freq:'monthly', def:3000000, tag:'maint', scope:'shared', prof:{A:[1],B:[1],C:[1]} },
  { id:'techSupport',    g:'service',  l:'Technical support (helpdesk & remote) / bulan', basis:'flat', freq:'monthly', def:2500000, tag:null, scope:'shared', prof:{A:[1],B:[1],C:[1]} },
  { id:'emergencyRepair',g:'service',  l:'Emergency swap provision — unit cadangan darurat / bulan', basis:'flat', freq:'monthly', def:1500000, tag:null, scope:'shared', prof:{A:[1],B:[1],C:[0]} },
  { id:'spareDevice',    g:'service',  l:'Spare device availability (unit cadangan) / bulan', basis:'flat', freq:'monthly', def:2000000, tag:'spare', scope:'shared', prof:{A:[1],B:[1],C:[1]} }
];
export const COST_GROUP_LABEL: Record<string, string> = { hardware:'Hardware', software:'Software & Infrastructure', service:'Service' };

export const SOLUTIONS: Solution[] = [
  { id:'A', name:'OPTION A - Optimization & Replacement',
    tagline:'Optimalkan unit sehat & ganti unit rusak dengan unit baru TOHO - tanpa pindah platform.',
    scope:['Technical assessment','Troubleshooting & recommissioning','Replacement of unserviceable units (unit baru TOHO)','Firmware adaptation - protokol data disesuaikan platform eksisting (per unit, berbayar)','Konfigurasi sisi platform eksisting (device profile)','Pool unit cadangan','Electrical & installation fix','Reconfiguration & system optimization','Technical support'],
    valueMult:0.65, risk:'low', riskL:'Low',
    when:'Perangkat mayoritas masih sehat, kerusakan terbatas, kebutuhan fitur terpenuhi platform yang ada. Kebijakan: unit rusak TIDAK diperbaiki - diganti unit baru. Unit baru TOHO tidak bisa langsung push ke platform vendor lama - perlu firmware adaptation berbayar (per unit diganti) dan konfigurasi sisi platform. Tanpa langganan bulanan TOHO dan minimal pembelian 100 unit. Jika klien tidak mau biaya adaptasi firmware atau butuh lebih sedikit unit, solusi naik ke Option B.' },
  { id:'B', name:'OPTION B - Selective Upgrade & Integration',
    tagline:'Ganti yang rusak, lalu pindahkan monitoring ke platform TOHO - integrasi & upgrade selektif.',
    scope:['Retain functional devices','Replace unserviceable devices (unit baru TOHO)','Pool unit cadangan','Selective hardware upgrade (sensor alat berat)','Protocol integration (fleet campuran)','Platform integration - pindah ke platform TOHO','Person tracking - subscription personel (wearable opsional)','TOHO GPS implementation','Technical support'],
    valueMult:0.85, risk:'medium', riskL:'Medium',
    when:'Sebagian perangkat bermasalah, ada kebutuhan integrasi/fitur tambahan (termasuk person tracking), platform masih bisa dimanfaatkan. Beda dengan A: unit baru TOHO berjalan native di platform TOHO - tanpa biaya firmware adaptation; muncul subscription + SIM data bulanan untuk unit dan subscription person tracking untuk personel terdaftar; perangkat wearable personel opsional (aktifkan di Cost Estimation).' },
  { id:'C', name:'OPTION C - Integrated Solution Deployment',
    tagline:'Solusi monitoring terintegrasi end-to-end - seluruh armada di platform & layanan bulanan TOHO.',
    scope:['GPS tracker supply','Hardware installation','Fleet monitoring','Heavy equipment monitoring','Person tracking','Operational analytics','Centralized monitoring platform','Maintenance contract','Technical support'],
    valueMult:1.0, risk:'high', riskL:'High',
    when:'Infrastruktur tidak lagi memenuhi kebutuhan, kerusakan luas, atau target monitoring jauh lebih luas (alat berat + personel + analytics). Seluruh unit diganti baru dan seluruh layanan menjadi biaya bulanan TOHO.' }
];

export const BENEFIT_DEFS: BenefitDef[] = [
  { id:'downtime', l:'Reduced Equipment Downtime', segments:['vehicle','heavy'],
    formula:'jam downtime/bulan × biaya per jam × %penurunan',
    fields:[ {k:'hours',l:'Downtime terkait monitoring (jam/bulan)',t:'num',d:80},
             {k:'cost',l:'Biaya per jam downtime (IDR)',t:'money',d:400000},
             {k:'red',l:'Estimasi penurunan (%)',t:'pct',d:20} ],
    conv:'hours*cost*red', source:'Log availability unit + wawancara operator (asumsi awal)', conf:'medium' },
  { id:'fuel', l:'Fuel Efficiency', segments:['vehicle','heavy'],
    formula:'biaya BBM/bulan × %penghematan',
    fields:[ {k:'spend',l:'Biaya BBM armada / bulan (IDR)',t:'money',d:600000000},
             {k:'red',l:'Estimasi penghematan (%)',t:'pct',d:3} ],
    conv:'spend*red', source:'Rekonsiliasi BBM vs odometer/jam mesin', conf:'medium' },
  { id:'idle', l:'Idle Time Reduction', segments:['vehicle','heavy'],
    formula:'jam idle produktif/bulan × biaya per jam × %penurunan (BBM saat idle TIDAK dihitung ulang di sini)',
    fields:[ {k:'hours',l:'Jam idle tanpa BBM produktif (jam/bulan)',t:'num',d:600},
             {k:'cost',l:'Biaya opportunity per jam (IDR)',t:'money',d:100000},
             {k:'red',l:'Estimasi penurunan (%)',t:'pct',d:10} ],
    conv:'hours*cost*red', source:'Laporan idle hours per unit', conf:'medium' },
  { id:'utilization', l:'Improved Fleet Utilization', segments:['vehicle','heavy'],
    formula:'nilai sewa unit tambahan yang dapat dihindari × %realisasi',
    fields:[ {k:'rental',l:'Nilai sewa unit tambahan yang dapat dihindari / bulan (IDR)',t:'money',d:25000000},
             {k:'real',l:'Realisasi (%)',t:'pct',d:40} ],
    conv:'rental*real', source:'Analisis utilization vs keputusan sewa unit', conf:'low' },
  { id:'reporting', l:'Reduced Manual Reporting',
    formula:'jam admin/bulan × tarif per jam × %penurunan',
    fields:[ {k:'hours',l:'Jam kerja admin untuk laporan (jam/bulan)',t:'num',d:200},
             {k:'rate',l:'Tarif per jam (IDR)',t:'money',d:75000},
             {k:'red',l:'Estimasi penurunan (%)',t:'pct',d:40} ],
    conv:'hours*rate*red', source:'Wawancara admin & hitung langsung', conf:'high' },
  { id:'ritase', l:'Better Ritase Validation', segments:['vehicle','heavy'],
    formula:'pendapatan hauling/bulan × %kebocoran × %recovery',
    fields:[ {k:'rev',l:'Pendapatan hauling/ritase terkait / bulan (IDR)',t:'money',d:800000000},
             {k:'leak',l:'Estimasi kebocoran (%)',t:'pct',d:2},
             {k:'rec',l:'Recovery (%)',t:'pct',d:60} ],
    conv:'rev*leak*rec', source:'Rekonsiliasi tiket timbang vs GPS (perlu diverifikasi)', conf:'low' },
  { id:'supervision', l:'Reduced Supervision Cost',
    formula:'biaya supervisi/bulan × %penurunan',
    fields:[ {k:'cost',l:'Biaya supervisi terkait monitoring / bulan (IDR)',t:'money',d:120000000},
             {k:'red',l:'Estimasi penurunan (%)',t:'pct',d:5} ],
    conv:'cost*red', source:'Struktur biaya supervisi klien', conf:'medium' },
  { id:'personSop', l:'Personnel SOP Compliance', segments:['person'],
    formula:'tugas wajib/bulan × %tugas tidak tercatat × nilai per tugas × %recovery',
    fields:[ {k:'tasks',l:'Total tugas/perjalanan wajib personel / bulan (mis. 10 tugas/orang)',t:'num',d:300},
             {k:'missed',l:'Estimasi tugas yang tidak tercatat / melanggar SOP (%) — mis. 10 wajib, hanya 3 tercatat = 70%',t:'pct',d:35},
             {k:'value',l:'Nilai kebocoran per tugas tidak tercatat (IDR) — reimbursement, klaim, atau opportunity loss',t:'money',d:150000},
             {k:'rec',l:'Recovery (%) setelah terpantau GPS',t:'pct',d:60} ],
    conv:'tasks*missed*value*rec', source:'Rekonsiliasi tugas wajib vs data GPS personel (perlu diverifikasi)', conf:'medium' },
  { id:'visibility', l:'Improved Asset Visibility', nonFin:true,
    formula:'Manfaat non-finansial - tidak dimonetisasi secara default (klasifikasi: Non-Financial Benefit). Monetisasi HANYA bila ada dasar konversi terverifikasi.',
    fields:[ {k:'note',l:'Catatan manfaat (mis. keselamatan, kepatuhan, citra perusahaan)',t:'area',d:'Visibilitas aset meningkat: risiko penyalahgunaan turun, kepatuhan kebijakan operasi lebih mudah diaudit.'},
             {k:'baseline',l:'Nilai operasional terukur / bulan (IDR) - isi hanya bila monetisasi diaktifkan & ada dasar verifikasi',t:'money',d:0},
             {k:'imp',l:'Realisasi (%)',t:'pct',d:0} ],
    conv:'baseline*imp (hanya saat monetize aktif)', source:'Kualitatif', conf:'medium' }
];

export const COVERAGE_DEF: Record<string, number[]> = {
  A:[70,50,60,50,40,20,50,60,40],
  B:[90,85,85,85,90,70,85,80,85],
  C:[100,100,100,100,100,100,100,100,100]
};

export const TOHO_FIELDS: TohoSection[] = [
  { sec:'Skala Bisnis', fields:[
    { k:'customers', l:'Number of Customers (aktif)', t:'num', d:3 },
    { k:'vehiclePerCustomer', l:'GPS Kendaraan per Customer (unit)', t:'num', d:30 },
    { k:'heavyPerCustomer', l:'GPS Alat Berat per Customer (unit)', t:'num', d:10 },
    { k:'personsPerCustomer', l:'Wearable Personel per Customer (orang)', t:'num', d:15 },
    { k:'newMixIntegration', l:'Nilai integration project / pelanggan baru (IDR)', t:'money', d:7500000 }
  ]},
  { sec:'Revenue Streams — GPS Kendaraan (per unit)', fields:[
    { k:'hwPriceVeh', l:'Hardware selling price / unit', t:'money', d:1750000 },
    { k:'hwCostVeh', l:'Hardware procurement cost / unit', t:'money', d:1150000, internal:true },
    { k:'installRevVeh', l:'Installation revenue / unit', t:'money', d:400000 },
    { k:'subVeh', l:'Subscription revenue / unit / bulan', t:'money', d:85000 },
    { k:'maintVeh', l:'Maintenance revenue / unit / bulan', t:'money', d:45000 },
    { k:'connCostVeh', l:'Connectivity cost / unit / bulan', t:'money', d:12000, internal:true }
  ]},
  { sec:'Revenue Streams — GPS Alat Berat (per unit)', fields:[
    { k:'hwPriceHeavy', l:'Hardware selling price / unit', t:'money', d:1750000 },
    { k:'hwCostHeavy', l:'Hardware procurement cost / unit', t:'money', d:1150000, internal:true },
    { k:'installRevHeavy', l:'Installation revenue / unit', t:'money', d:400000 },
    { k:'subHeavy', l:'Subscription revenue / unit / bulan', t:'money', d:85000 },
    { k:'maintHeavy', l:'Maintenance revenue / unit / bulan', t:'money', d:45000 },
    { k:'connCostHeavy', l:'Connectivity cost / unit / bulan', t:'money', d:12000, internal:true }
  ]},
  { sec:'Revenue Streams — Wearable Personel (per orang)', fields:[
    { k:'hwPricePerson', l:'Wearable selling price / unit', t:'money', d:900000 },
    { k:'hwCostPerson', l:'Wearable procurement cost / unit', t:'money', d:600000, internal:true },
    { k:'installRevPerson', l:'Installation / provisioning revenue / orang', t:'money', d:0 },
    { k:'subPerson', l:'Person tracking subscription / orang / bulan', t:'money', d:45000 },
    { k:'maintPerson', l:'Maintenance / replacement revenue / orang / bulan', t:'money', d:0 },
    { k:'connCostPerson', l:'Connectivity cost / orang / bulan', t:'money', d:0, internal:true }
  ]},
  { sec:'Revenue Streams — Lain-lain', fields:[
    { k:'spareRev', l:'Pool Unit Cadangan & Aksesoris Revenue / pelanggan / bulan', t:'money', d:4000000 },
    { k:'repairRev', l:'Replacement Program Revenue (penggantian/rental unit) / pelanggan / bulan', t:'money', d:6000000 },
    { k:'supportRev', l:'Technical Support Revenue / pelanggan / bulan', t:'money', d:2500000 },
    { k:'customRev', l:'Custom Development (rata-rata / bulan, total perusahaan)', t:'money', d:3000000 }
  ]},
  { sec:'Cost Structure (fixed)', fields:[
    { k:'serverCost', l:'Server & platform infrastructure / bulan', t:'money', d:3500000 },
    { k:'supportCost', l:'Technical support team / bulan', t:'money', d:2500000 },
    { k:'opex', l:'Operational Expenses / bulan', t:'money', d:15000000 },
    { k:'salesMkt', l:'Sales & Marketing Expenses / bulan', t:'money', d:12000000 },
    { k:'employees', l:'Employee Expenses / bulan', t:'money', d:45000000 }
  ]},
  { sec:'Growth & Investasi', fields:[
    { k:'growth', l:'Customer Growth per bulan (%)', t:'pct', d:8 },
    { k:'churn', l:'Customer Churn Rate per bulan (%)', t:'pct', d:1 },
    { k:'investmentReq', l:'Investment Requirement (IDR)', t:'money', d:750000000 }
  ]}
];

export const SENS_PARAMS: SensitivityParam[] = [
  { id:'hw',      l:'Hardware Cost (tracker)',        min:50, max:150, d:100 },
  { id:'repl',    l:'Biaya Penggantian Unit Rusak',    min:50, max:150, d:100 },
  { id:'spare',   l:'Biaya Unit Cadangan & Pool',      min:50, max:150, d:100 },
  { id:'sub',     l:'Subscription Price',             min:50, max:150, d:100 },
  { id:'maint',   l:'Maintenance Cost',               min:50, max:150, d:100 },
  { id:'dtRed',   l:'Downtime Reduction',             min:50, max:150, d:100 },
  { id:'fuelSave',l:'Fuel Saving',                    min:50, max:150, d:100 },
  { id:'idleRed', l:'Idle Time Reduction',            min:50, max:150, d:100 },
  { id:'growth',  l:'Customer Growth (TOHO)',         min:50, max:150, d:100 },
  { id:'churn',   l:'Customer Churn (TOHO)',          min:50, max:150, d:100 },
  { id:'opCost',  l:'Operational Cost (TOHO)',        min:50, max:150, d:100 },
  { id:'success', l:'Implementation Success Rate',    min:50, max:100, d:100 }
];

export const SENS_CASES: Record<string, { l: string; v: Record<string, number> }> = {
  base:{ l:'Base Case', v:{hw:100,repl:100,spare:100,sub:100,maint:100,dtRed:100,fuelSave:100,idleRed:100,growth:100,churn:100,opCost:100,success:100} },
  best:{ l:'Best Case', v:{hw:90,repl:90,spare:95,sub:100,maint:95,dtRed:125,fuelSave:125,idleRed:125,growth:130,churn:80,opCost:95,success:100} },
  worst:{l:'Worst Case',v:{hw:120,repl:130,spare:130,sub:90,maint:115,dtRed:60,fuelSave:60,idleRed:60,growth:60,churn:150,opCost:125,success:70} }
};

export const LEARNING: Record<string, LearningContent> = {
  dashboard: [
    { h:'Why This Matters', p:'Dashboard ini adalah "cockpit" sebelum meeting: dari sini Anda tahu apakah data sudah cukup, mana yang masih asumsi, dan bagaimana gambaran besar investasi vs manfaat. Konsultan yang datang tanpa ringkasan berisiko salah arah sejak pertanyaan pertama.' },
    { h:'Business Insight', p:'Perhatikan dua angka kunci secara berdampingan: <b>ROI klien</b> (kenapa klien mau beli) dan <b>MRR TOHO</b> (kenapa TOHO mau berinvestasi). Bisnis sehat hanya terjadi jika keduanya positif - jika salah satu negatif, deal tidak akan berlanjut jangka panjang.' },
    { h:'How to Use', p:'Alur kerja yang disarankan: (1) isi Client Discovery saat/ setelah meeting, (2) tandai masalah di Problem Assessment, (3) lihat rekomendasi di Solution Mapping, (4) cek biaya & ROI, (5) uji asumsi di Sensitivity, (6) rangkum di Business Recommendation, (7) buat materials di Presentation Center.' },
    { h:'Common Mistakes', p:'Memperlakukan semua angka di dashboard sebagai fakta. Angka dengan chip <b>Simulation Assumption</b> adalah titik awal yang harus divalidasi dengan klien sebelum dipakai dalam proposal formal.' }
  ],
  discovery: [
    { h:'Why This Matters', p:'Discovery menentukan 80% kualitas solusi. Banyak vendor langsung menawarkan produk tanpa memahami kondisi eksisting - hasilnya penawaran tidak relevan dan klien merasa "dijual barang", bukan dibantu. Informasi di modul ini menjadi dasar semua perhitungan di modul berikutnya.' },
    { h:'Business Insight', p:'Jawaban klien menyimpan sinyal bisnis: <b>jumlah unit rusak</b> mengindikasikan kebutuhan program penggantian unit + pool unit cadangan; <b>biaya langganan saat ini</b> adalah patokan harga (jangan tawarkan jauh di atasnya tanpa value tambahan yang jelas); <b>kontrak maintenance yang expired</b> adalah pintu masuk natural untuk penawaran service.' },
    { h:'How to Ask', p:'Gunakan pertanyaan terbuka dan tidak menghakimi vendor eksisting: <i>"Bapak/Ibu bisa ceritakan, dari 50 unit tracker ini, kira-kira berapa yang datanya normal masuk ke platform setiap hari?"</i> - <i>"Kalau ada unit yang bermasalah, biasanya proses perbaikannya bagaimana dan berapa lama?"</i> - <i>"Untuk monitoring alat berat dan personel, saat ini dipantau dari mana dan seberapa akurat?"</i>' },
    { h:'Common Mistakes', p:'(1) Mencatat semua ucapkan klien sebagai fakta - padahal <i>"tracker kami sering rusak"</i> adalah Client Statement yang belum diverifikasi. (2) Bertanya seolah menyalahkan vendor lama; ini membuat klien defensif. (3) Tidak menanyakan biaya yang sudah dikeluarkan klien saat ini - padahal itu acuan value terpenting.' },
    { h:'Real-World Example', p:'Kontraktor tambang dengan 50 unit: platform eksisting masih jalan, tapi 15 unit offline > 1 minggu dan tidak ada unit cadangan di site. Vendor besar menawarkan ganti semua (Rp 90 juta+). Setelah assessment TOHO: hanya 8 unit rusak total (diganti unit baru, ± Rp 17,6 juta termasuk instalasi), 7 unit lain cukup perbaikan kelistrikan & antena (± Rp 1,75 juta). Klien menghemat ± Rp 70 juta vs ganti semua - dan TOHO tetap mendapat kontrak maintenance + subscription yang berulang.' }
  ],
  'assess-hardware': [
    { h:'Why This Matters', p:'Kesalahan paling mahal ada dua arah: menyimpulkan "GPS rusak = ganti semua" (boros), atau mencoba memperbaiki unit rusak satu per satu (padat tenaga kerja, margin tipis, garansi rumit). Pendekatan yang sehat: assessment dulu untuk memisahkan unit yang benar-benar rusak dari yang bermasalah kelistrikan/antena - lalu unit rusak diganti baru, instalasi diperbaiki, unit sehat dioptimalkan.' },
    { h:'Technical Explanation', p:'Alur diagnosis hardware: (1) cek log device online/offline di platform, (2) ukur tegangan input saat engine on/off, (3) cek fuse, relay, dan jalur kabel, (4) bench test perangkat dengan SIM aktif, (5) bandingkan sinyal dengan antena cadangan. Hanya setelah 5 langkah ini bisa disimpulkan perangkat benar-benar rusak dan masuk daftar penggantian.' },
    { h:'Calculation Logic', p:'Contoh: 50 unit, 15 offline. Assessment: 8 unit mati total/EOL, 7 unit bermasalah kelistrikan/antena. Opsi ganti semua (kompetitor): 15 × Rp 1,75 jt + instalasi = ± Rp 32 jt. Pendekatan TOHO: ganti 8 unit baru (8 × Rp 1,75 jt + instalasi = ± Rp 16,4 jt) + perbaikan instalasi 7 unit (7 × Rp 0,25 jt = ± Rp 1,75 jt) → total ± Rp 18 jt. Hemat ± Rp 14 jt - data per unit tetap kontinu karena platform tidak berubah.' },
    { h:'Policy - Why No Repair', p:'Kebijakan TOHO: <b>tidak menerima jasa repair unit GPS rusak</b>. Alasannya bisnis, bukan teknis: repair komponen padat tenaga kerja (bench test, cari part, uji ulang), tingkat kegagalan ulang tinggi, garansi sulit ditebak, dan margin jauh lebih tipis dibanding menjual unit baru + subscription. Konsisten: unit rusak → program penggantian/rental unit baru; instalasi & kelistrikan → tetap kami perbaiki karena di situlah sering akar masalahnya.' },
    { h:'How to Explain to Client', p:'<i>"Kebijakan kami jujur di awal: kami tidak menyediakan jasa repair unit rusak - itu lambat, sering kambuh, dan tidak ekonomis untuk dua pihak. Unit yang terbukti rusak kami ganti unit baru (bisa lewat skema rental). Yang kami perbaiki adalah instalasi dan kelistrikan, karena di pengalaman kami sebagian besar masalah offline berasal dari situ - jauh lebih murah daripada ganti semua unit."</i>' },
    { h:'Questions to Ask', p:'Berapa persen unit yang offline saat ini? Berapa lama rata-rata pemulihan (MTTR)? Apakah ada unit cadangan di site? Siapa yang menangani perbaikan selama ini?' }
  ],
  'assess-connectivity': [
    { h:'Why This Matters', p:'Masalah konektivitas sering disalahkan pada hardware. Jika blindspot disebabkan topografi, mengganti tracker tidak akan menyelesaikan apa pun - yang dibutuhkan adalah perangkat dengan penyimpanan offline (store & forward) atau solusi konektivitas berbeda.' },
    { h:'Technical Explanation', p:'Tiga lapisan yang harus dibedakan: (1) <b>coverage operator</b> - cek dengan drive test dan peta coverage; (2) <b>buffer perangkat</b> - apakah data tersimpan saat offline dan terkirim utuh saat online; (3) <b>server/gateway</b> - antrian kirim bisa menunda data walau jaringan baik. Verifikasi dengan membandingkan timestamp perangkat vs waktu diterima server.' },
    { h:'Business Insight', p:'Blindspot yang tidak ditangani langsung memengaruhi uang: ritase di area pit tidak tervalidasi → revenue leakage atau sengketa klaim. Ini alasan masalah konektivitas sering ber-priority High meski biaya teknisnya kecil.' },
    { h:'Real-World Example', p:'Pit tambang dengan kedalaman 40 m tidak punya sinyal ± 2 jam per siklus hauling. Sebelumnya 15–20% ritase tidak terdata. Dengan unit store & forward, track lengkap tersync saat unit naik ke surface - rekonsiliasi tiket timbang vs GPS naik dari 82% ke 97% dalam satu bulan uji coba.' }
  ],
  'assess-software': [
    { h:'Why This Matters', p:'Data yang salah lebih berbahaya daripada tidak ada data: keputusan dan tagihan dibangun di atasnya. Sebelum menawarkan fitur baru, pastikan fondasi data (posisi akurat, geofence benar, ritase tervalidasi) sudah sehat.' },
    { h:'Technical Explanation', p:'Posisi meleset bisa berasal dari: antena, multipath di pit dalam, HDOP tinggi, atau konfigurasi datum/filter di server - empat sumber yang beda solusinya. Geofence salah biasanya masalah basemap/polygon, bukan perangkat. Ritase meleset biasanya kombinasi: geofence loading/dumping + definisi trip + gap data.' },
    { h:'Calculation Logic', p:'Contoh rekonsiliasi ritase 1 minggu: tiket timbang 1.240 trip, GPS terdata 1.068 (86%). Selisih 172 trip × tarif Rp 185.000 = ± Rp 31,8 juta/minggu berpotensi sengketa. Nilai inilah yang membenarkan investasi perbaikan geofence + rule ritase yang biayanya jauh lebih kecil.' },
    { h:'How to Explain to Client', p:'<i>"Sebelum menambah fitur, kami ingin memastikan data yang sudah ada bisa dipercaya 100%. Kami akan lakukan rekonsiliasi data vs tiket timbang selama satu minggu - hasilnya jadi baseline objektif untuk mengukur perbaikan."</i>' }
  ],
  'assess-operations': [
    { h:'Why This Matters', p:'Di sini manfaat finansial terbesar biasanya berada: downtime alat berat, idle time, dan BBM. Namun ini juga area yang paling mudah di-overclaim vendor - karena itu setiap manfaat harus punya baseline yang bisa diverifikasi sebelum dimonetisasi.' },
    { h:'Calculation Logic', p:'Contoh downtime: alat berat 20–30 ton, biaya standby Rp 400.000/jam (depreciation + operator + opportunity cost). Jika 80 jam/bulan terbuang karena dispatch & monitoring tidak efektif, dan monitoring yang baik memangkas 20% = 16 jam × Rp 400.000 = Rp 6,4 juta/bulan. Angka kecil terlihat, tapi 12 bulan = Rp 77 juta.' },
    { h:'Business Insight', p:'Idle time dan fuel saving berpotensi dihitung dua kali (idle membakar BBM). Pilih salah satu: hitung BBM saat idle di kategori Fuel Efficiency, dan hitung hanya opportunity cost non-BBM di kategori Idle. Ini penting agar ROI tidak "double counting".' },
    { h:'Common Mistakes', p:'Memonetisasi "asset visibility" dengan angka besar tanpa dasar. Visibilitas adalah enabler - nilainya materialisasi lewat downtime turun, ritase tervalidasi, atau sewa unit tambahan yang dihindari. Biarkan tetap non-finansial kecuali ada dasar hitung yang jelas.' }
  ],
  solutions: [
    { h:'Why This Matters', p:'Rekomendasi yang jujur adalah aset komersial terbesar TOHO. Opsi dengan nilai kontrak tertinggi (full deployment) belum tentu paling tepat - dan klien profesional bisa membedakan. Rekomendasi yang benar membangun kontrak jangka panjang; rekomendasi yang memaksa membangun rintangan.' },
    { h:'Business Insight', p:'Perhatikan pola pendapatan tiap opsi: Option A kontraknya kecil tapi margin service tinggi dan siklus penjualan cepat; Option C kontraknya besar tapi butuh investasi & risiko implementasi tinggi. Portofolio bisnis sehat biasanya campuran: A sebagai pintu masuk, B sebagai mayoritas, C untuk klien dengan kebutuhan integrasi penuh.' },
    { h:'Technical Explanation', p:'Engine membandingkan: damage rate (persen unit rusak), ketersediaan part, kompatibilitas platform, kebutuhan fitur (person tracking, analytics), dan biaya. Rule of thumb: damage < 15% → A; 15–50% atau ada kebutuhan integrasi → B; > 50% atau infrastruktur tidak memadai → C.' },
    { h:'How to Explain to Client', p:'<i>"Kami memetakan tiga opsi - optimasi, upgrade selektif, atau deployment penuh. Yang kami rekomendasikan bergantung pada hasil assessment, bukan pada paket yang paling mahal. Untuk kondisi Anda saat ini, opsi B memberikan hasil terbaik dengan risiko implementasi paling terkendali."</i>' },
    { h:'Common Mistakes', p:'(1) Otomatis menjual opsi C karena komisinya terbesar. (2) Tidak menghitung biaya risiko implementasi (downtime saat migrasi). (3) Membandingkan opsi hanya dari harga awal, bukan TCO dan nilai bisnis.' },
    { h:'Real-World Example', p:'Plantasi dengan 80 unit: 60 unit sehat, 20 offline, platform jalan. Penawaran kompetitor: ganti semua Rp 140 jt. TOHO rekomendasikan B: assessment → 6 unit mati total diganti unit baru, 14 unit diperbaiki instalasi & kelistrikannya, tambah person tracking untuk manajer estate - investasi Rp 38 jt, kontrak maintenance berulang. Klien menandatangani karena rasional, bukan karena ditekan.' }
  ],
  costs: [
    { h:'Why This Matters', p:'Biaya yang tidak transparan adalah penyebab utama sengketa kontrak. Semua angka di modul ini bisa diedit dan dilacak - saat klien bertanya "angka ini dari mana?", Anda punya jawaban.' },
    { h:'Calculation Logic', p:'Empat angka kunci: <b>One-Time Cost</b> = Σ (harga × kuantitas) untuk item sekali bayar. <b>Monthly Recurring</b> = Σ item bulanan. <b>Annual</b> = monthly × 12. <b>Total Contract Value</b> = one-time + monthly × durasi kontrak. Contoh: 15 tracker × Rp 1,75 jt = Rp 26,25 jt one-time; subscription 50 × Rp 85.000 = Rp 4,25 jt/bulan; TCV 12 bulan = 26,25 + (15,25 × 12) ≈ Rp 209 jt.' },
    { h:'Business Insight', p:'Model bisnis mengubah struktur, bukan total: <b>CAPEX</b> menaruh beban di awal (berat untuk cashflow klien); <b>OPEX</b> mengamortisasi ke bulanan (ringan di awal, total sedikit lebih tinggi karena risiko di pihak TOHO); <b>Hybrid</b> menggabungkan. Klien tambang umumnya nyaman hybrid: hardware di CAPEX, service di OPEX.' },
    { h:'Common Mistakes', p:'(1) Lupa menyertakan biaya data (SIM) dan instalasi di penawaran. (2) Mengasumsikan semua unit butuh tracker baru padahal hanya sebagian. (3) Tidak memisahkan one-time vs recurring saat presentasi - membuat klien kaget di bulan-bulan berikutnya.' }
  ],
  roi: [
    {
      h: 'Why This Matters',
      p: 'ROI (Return on Investment) adalah cara untuk menjawab pertanyaan paling penting dari calon klien: <b>"Kalau saya mengeluarkan uang untuk solusi ini, berapa lama uang saya bisa kembali, dan apakah investasi ini benar-benar menguntungkan?"</b><br><br>Contohnya, perusahaan membeli sistem GPS dan monitoring untuk mengawasi excavator, dump truck, atau kendaraan operasional. Klien tentu tidak hanya ingin tahu harga sistemnya, tetapi juga ingin tahu apakah sistem tersebut bisa mengurangi pemborosan BBM, mengurangi downtime, meningkatkan produktivitas, dan menghemat biaya operasional.<br><br>Inilah alasan ROI penting dalam sales. Kita tidak sekadar menjual perangkat GPS atau software, tetapi menunjukkan bagaimana solusi tersebut bisa membantu perusahaan mendapatkan keuntungan atau mengurangi kerugian.'
    },

    {
      h: 'Calculation Logic',
      p: 'Ada tiga istilah yang perlu dipahami:<br><br><b>1. ROI (Return on Investment)</b><br>Mengukur seberapa besar keuntungan dibandingkan seluruh biaya yang dikeluarkan.<br><br><b>ROI = (Total Benefit − Total Cost) / Total Cost × 100%</b><br><br>Contoh sederhana: perusahaan mengeluarkan total biaya Rp 100 juta dan mendapatkan manfaat Rp 150 juta. Keuntungan bersihnya Rp 50 juta, sehingga ROI = 50%.<br><br><b>2. Payback Period</b><br>Mengukur berapa lama waktu yang dibutuhkan agar uang investasi kembali. Contohnya, investasi Rp 100 juta dan menghasilkan keuntungan bersih Rp 25 juta per bulan. Maka modal diperkirakan kembali dalam 4 bulan.<br><br><b>3. NPV (Net Present Value)</b><br>Mengukur apakah keuntungan di masa depan masih lebih besar dibandingkan nilai uang yang dikeluarkan sekarang. NPV memperhitungkan bahwa uang Rp 100 juta hari ini memiliki nilai berbeda dengan Rp 100 juta beberapa tahun mendatang.<br><br>Dalam aplikasi, NPV dihitung dengan mendiskontokan net cash flow bulanan: <b>NPV = −Investasi Awal + Σ (CF bulan ke-m / (1 + r/12)<sup>m</sup>)</b>, dengan r sebagai discount rate tahunan.<br><br>Secara sederhana: ROI menjawab "berapa untungnya?", Payback menjawab "berapa lama modal kembali?", sedangkan NPV menjawab "apakah investasi ini masih menguntungkan jika memperhitungkan waktu?".'
    },

    {
      h: 'Business Insight',
      p: 'Dalam menawarkan solusi kepada klien, jangan hanya melihat angka ROI yang paling tinggi. Kita harus memahami dari mana keuntungan tersebut berasal.<br><br>Misalnya, hasil simulasi menunjukkan manfaat Rp 60 juta per bulan, tetapi Rp 40 juta di antaranya berasal dari penghematan BBM. Artinya, sekitar 67% manfaat bergantung pada keberhasilan penghematan BBM.<br><br>Ini perlu diperhatikan karena jika asumsi penghematan BBM ternyata terlalu optimistis, hasil ROI juga akan turun cukup besar.<br><br>Gunakan fitur <b>Sensitivity Analysis</b> untuk menguji apa yang terjadi jika penghematan BBM hanya mencapai 10%, bukan 20%.<br><br>Tujuannya bukan membuat ROI terlihat besar, tetapi memastikan bahwa solusi tetap masuk akal meskipun kondisi aktual tidak sebaik perkiraan.'
    },

    {
      h: 'Technical Explanation',
      p: 'Aplikasi menggunakan beberapa kategori manfaat untuk menghitung potensi penghematan dan peningkatan produktivitas.<br><br><b>1. Benefit Categories</b><br>Setiap kategori harus memiliki dasar perhitungan sendiri. Contohnya:<br>• Downtime: penghematan akibat berkurangnya waktu alat tidak beroperasi.<br>• Fuel: penghematan biaya BBM.<br>• Idle: penghematan akibat berkurangnya mesin menyala tanpa menghasilkan pekerjaan.<br>• Utilization: peningkatan pemanfaatan jam kerja alat.<br>• Reporting: pengurangan waktu dan biaya administrasi.<br>• Hauling / Ritase: peningkatan jumlah perjalanan atau volume angkut.<br>• Supervision: pengurangan kebutuhan waktu pengawasan manual.<br><br><b>2. Ramp-up</b><br>Manfaat tidak selalu langsung mencapai 100% sejak hari pertama. Operator perlu beradaptasi, supervisor perlu memahami dashboard, dan perusahaan perlu menyesuaikan proses kerja.<br><br>Karena itu, aplikasi menyediakan ramp-up:<br>• Bulan 1: manfaat 50%.<br>• Bulan 2: manfaat 75%.<br>• Bulan 3 dan seterusnya: manfaat 100%.<br><br><b>3. Scenario Analysis</b><br>• Conservative: perkiraan perbaikan yang rendah dan lebih berhati-hati.<br>• Realistic: perkiraan perbaikan yang masuk akal berdasarkan kondisi operasional.<br>• Optimistic: perkiraan perbaikan yang tinggi jika implementasi berjalan sangat baik.<br><br>Ketiga skenario mengubah persentase improvement, bukan biaya investasi atau biaya operasional. Dengan demikian, kita bisa melihat seberapa besar perubahan hasil jika target penghematan tidak tercapai sepenuhnya.'
    },

    {
      h: 'Common Mistakes',
      p: 'Ada beberapa kesalahan yang harus dihindari ketika membuat simulasi ROI dan mempresentasikannya kepada klien:<br><br><b>1. Menghitung manfaat yang sama dua kali.</b><br>Contohnya, pengurangan idle time sudah dihitung sebagai penghematan BBM, tetapi kemudian dihitung lagi sebagai penghematan produktivitas tanpa memisahkan dampaknya.<br><br><b>2. Menggunakan target yang terlalu optimistis.</b><br>Jangan langsung mengasumsikan bahwa GPS akan mengembalikan 100% potensi ritase yang hilang. Harus ada data pendukung dan validasi operasional.<br><br><b>3. Menganggap simulasi sebagai jaminan keuntungan.</b><br>Angka ROI adalah estimasi berdasarkan asumsi, bukan janji bahwa perusahaan pasti mendapatkan keuntungan sebesar itu.<br><br><b>4. Melupakan biaya berulang.</b><br>Investasi tidak hanya terdiri dari pembelian perangkat dan instalasi. Ada biaya bulanan seperti server, konektivitas, subscription, maintenance, dan support.<br><br><b>5. Tidak membandingkan skenario.</b><br>Jangan hanya menunjukkan hasil Optimistic. Selalu periksa Conservative agar kita mengetahui apakah solusi masih layak ketika hasil implementasi lebih rendah dari harapan.'
    },

    {
      h: 'Real-World Example',
      p: 'Misalnya, perusahaan logistik batu bara ingin memasang TOHO GPS pada armada operasionalnya.<br><br><b>Investasi awal (Opsi B): Rp 105 juta.</b><br><br>Estimasi potensi manfaat setelah implementasi berjalan optimal:<br>• Pengurangan downtime: Rp 6,4 juta/bulan.<br>• Penghematan BBM: Rp 18 juta/bulan.<br>• Pengurangan idle: Rp 6 juta/bulan.<br>• Peningkatan utilization: Rp 10 juta/bulan.<br>• Efisiensi reporting: Rp 6 juta/bulan.<br>• Peningkatan ritase: Rp 9,6 juta/bulan.<br>• Efisiensi supervision: Rp 6 juta/bulan.<br><br><b>Total potensi manfaat: Rp 62 juta/bulan.</b><br>Biaya operasional sistem: Rp 15 juta/bulan.<br>Potensi keuntungan bersih saat implementasi optimal: Rp 47 juta/bulan.<br><br><b>Bagaimana jika menggunakan ramp-up?</b><br>• Bulan 1: manfaat Rp 31 juta, dikurangi biaya Rp 15 juta = Rp 16 juta.<br>• Bulan 2: manfaat Rp 46,5 juta, dikurangi biaya Rp 15 juta = Rp 31,5 juta.<br>• Bulan 3 dan seterusnya: manfaat Rp 62 juta, dikurangi biaya Rp 15 juta = Rp 47 juta.<br><br><b>Hasil simulasi 12 bulan:</b><br>• Total manfaat: Rp 697,5 juta.<br>• Investasi awal: Rp 105 juta.<br>• Biaya operasional 12 bulan: Rp 180 juta.<br>• Total biaya: Rp 285 juta.<br>• Keuntungan bersih: Rp 412,5 juta.<br>• ROI: sekitar 145%.<br>• Payback Period: sekitar bulan ke-4.<br><br><b>Apa artinya bagi calon klien?</b><br>Perusahaan mengeluarkan Rp 105 juta untuk memulai implementasi dan membayar Rp 15 juta setiap bulan. Berdasarkan asumsi simulasi, investasi awal diperkirakan kembali pada bulan ke-4. Setelah itu, sistem berpotensi memberikan penghematan bersih sekitar Rp 47 juta per bulan.<br><br>Namun, angka tersebut masih berupa simulasi. Sebelum dipresentasikan sebagai business case, kita harus memvalidasi konsumsi BBM, jam idle, downtime, ritase, dan biaya operasional aktual bersama calon klien.<br><br>Uji juga skenario Conservative. Jika hasilnya masih memberikan pengembalian investasi yang masuk akal, kita memiliki dasar yang lebih kuat untuk menawarkan TOHO GPS sebagai solusi bisnis.'
    }
  ],
  toho: [
    { h:'Why This Matters', p:'TOHO bukan hanya menjual barang: nilai perusahaan terletak pada recurring revenue (subscription, maintenance) yang stabil. Investor menilai bisnis dari kualitas recurring, bukan dari total penjualan hardware sekali jalan.' },
    { h:'Calculation Logic', p:'<b>MRR</b> = Σ pendapatan bulanan berulang (subscription + maintenance + rata-rata pool/penggantian + support). <b>ARR</b> = MRR × 12. <b>Gross Margin</b> = (Revenue − COGS) / Revenue. <b>CAC</b> = biaya sales & marketing bulanan ÷ pelanggan baru/bulan. <b>LTV</b> = gross profit per pelanggan per bulan ÷ churn rate bulanan. <b>Break-even pelanggan</b> = fixed cost bulanan ÷ gross profit per pelanggan per bulan. Contoh: gross profit Rp 15,4 jt/pelanggan/bulan, fixed Rp 78 jt → break-even ± 6 pelanggan (recurring saja).' },
    { h:'Business Insight', p:'LTV/CAC > 3 umumnya dianggap sehat untuk bisnis B2B berlangganan. Namun untuk kontrak enterprise, CAC bisa puluhan juta dan siklus penjualan 3–6 bulan - pastikan cash flow sanggup menutup periode sebelum deal closing.' },
    { h:'How to Explain to Investor', p:'<i>"Model kami kombinasi one-time hardware dan recurring service. Hari ini hardware menyumbang cash flow awal, tapi target kami adalah meningkatkan porsi recurring - karena recurring yang menentukan valuasi dan kestabilan bisnis jangka panjang."</i> Selalu sebut proyeksi sebagai proyeksi, bukan capaian.' },
    { h:'Client ROI vs TOHO Profit vs Investor Return', p:'Tiga hal berbeda yang TIDAK boleh dicampur: (1) <b>Client ROI</b> - manfaat yang diterima klien dari solusi (modul Client ROI); (2) <b>TOHO Profitability</b> - seberapa untung bisnis TOHO menjalankan model ini (modul ini); (3) <b>Investor Return</b> - pengembalian bagi pemberi modal, dihitung dari profit TOHO vs investment requirement. Deal bisa bagus untuk klien tapi merugikan TOHO jika harga salah struktur - dan sebaliknya.' },
    { h:'Common Mistakes', p:'(1) Menghitung seluruh penjualan hardware sebagai recurring revenue. (2) Lupa biaya connectivity (SIM) per unit di COGS. (3) Mengabaikan churn - 1% per bulan terdengar kecil tapi setara 11% per tahun. (4) Menjanjikan return spesifik ke investor sebelum ada data historis.' }
  ],
  sensitivity: [
    { h:'Why This Matters', p:'ROI titik tunggal bisa menyesatkan. Sensitivity menjawab: "seberapa jauh asumsi boleh meleset sebelum proyek tidak layak?" Ini menunjukkan kematangan analisis - dan melindungi Anda dari janji yang tidak bisa dipenuhi.' },
    { h:'How to Read', p:'Tornado chart mengurutkan variabel berdasarkan dampaknya terhadap hasil saat naik/turun 20%. Bar terpanjang = variabel paling kritis. Jika "Fuel Saving" paling panjang, maka validasi data BBM adalah prioritas sebelum kontrak ditandatangani - bukan negosiasi harga hardware.' },
    { h:'Calculation Logic', p:'Contoh: ROI realistic 145%. Jika fuel saving turun 20% (dari 3% ke 2,4%), manfaat bulanan turun Rp 3,6 jt → ROI turun ke ± 120%. Jika downtime reduction meleset 20%, dampaknya lebih kecil. Best/Worst Case menampilkan rentang hasil - rentang yang lebar berarti butuh lebih banyak validasi data sebelum komitmen.' },
    { h:'Common Mistakes', p:'(1) Menyajikan hanya best case ke klien. (2) Menggeser semua asumsi ke arah buruk sekaligus tanpa alasan (kombinasi worst case jarang terjadi bersamaan). (3) Tidak menindaklanjuti hasil worst case dengan rencana mitigasi.' }
  ],
  recommendation: [
    { h:'Why This Matters', p:'Modul ini mengubah semua angka menjadi keputusan: apa yang direkomendasikan, kenapa, berapa risikonya, dan bagaimana ukur keberhasilan. Tanpa success criteria yang terukur, "sukses" akan didefinisikan belakangan - biasanya saat ada masalah.' },
    { h:'How to Explain to Client', p:'<i>"Rekomendasi kami: upgrade selektif. Alasannya: 70% perangkat Anda sehat dan layak dipertahankan, kerusakan terkonsentrasi di 15 unit, dan kebutuhan person tracking belum terpenuhi platform eksisting. Kriteria sukses kami: uptime perangkat ≥ 95%, rekonsiliasi ritase ≥ 95%, dan payback maksimal 8 bulan."</i>' },
    { h:'Business Insight', p:'Jika ROI negatif atau payback terlalu panjang, rekomendasi terbaik bukan "paksa jual" melainkan: pilot project kecil, technical assessment lebih dalam, atau implementasi bertahap. Ini menjaga kepercayaan dan membuka pintu untuk deal berikutnya.' },
    { h:'Common Mistakes', p:'(1) Timeline tanpa fase yang jelas (assessment → implementasi → verifikasi). (2) Tidak menyebut risiko sama sekali - presentasi yang tidak punya bagian risiko terkesan tidak jujur. (3) Success criteria yang tidak bisa diukur ("sistem lebih baik").' }
  ],
  presentation: [
    { h:'Why This Matters', p:'Data yang sama, cerita yang berbeda: klien ingin tahu masalahnya terpecahkan; investor ingin tahu bisnisnya tumbuh. Presentation Center menyusun ulang angka yang sama untuk dua audiens dengan narasi yang tepat.' },
    { h:'Business Insight', p:'Dalam client presentation, hindari istilah margin, procurement cost, CAC - itu internal. Dalam investor presentation, pisahkan dengan jelas: <b>data historis</b> (yang sudah terjadi), <b>asumsi</b> (yang sedang diasumsikan), <b>target</b> (yang ingin dicapai). Investor lebih mempercayai founder yang jujur memisahkan ketiganya.' },
    { h:'Common Mistakes', p:'(1) Slide penuh angka tanpa narasi. (2) Menjanjikan return spesifik ke investor. (3) Menampilkan asumsi internal yang belum divalidasi seolah fakta. Gunakan fitur "Sembunyikan Data Internal" dan selalu baca ulang slide sebelum dikirim.' }
  ],
  /* --- Learning Center topics (modul library) --- */
  lcFlow: { t:'Alur Konsultasi TOHO GPS', s:[
    { h:'The Flow', p:'Discovery → Assessment → Solution Mapping → Costing → ROI → Sensitivity → Recommendation → Presentation. Setiap langkah mempersempit ketidakpastian: dari "klien punya keluhan" menjadi "solusi terukur yang layak secara teknis dan finansial".' },
    { h:'Why Order Matters', p:'Melompat ke penawaran harga sebelum assessment = menebak. Data discovery yang salah membuat seluruh ROI salah. Biarkan angka yang menentukan solusi, bukan target penjualan.' },
    { h:'Example', p:'Klien: "GPS kami sering bermasalah, tolong penawaran 50 unit baru." Alur benar: tanyakan dulu kondisi detail (discovery) → assessment menemukan 11 dari 15 unit bermasalah kelistrikan → rekomendasi berubah dari "ganti 50" menjadi "repair 11, replace 4, plus maintenance contract". Deal lebih kecil, tapi jujur dan berkelanjutan.' }
  ]},
  lcDiscovery: { t:'Teknik Discovery', s:[
    { h:'Question Bank', p:'Unit: berapa unit & jenisnya? Kondisi: berapa yang datanya normal masuk? Biaya: berapa langganan & maintenance saat ini? Proses: bagaimana alur penanganan unit rusak? Kebutuhan: apa yang belum bisa dipantau hari ini?' },
    { h:'Classification Discipline', p:'Catat setiap jawaban dengan klasifikasinya: Client Statement (ucapan klien), Verified Fact (sudah dicek langsung/log), Unverified (informasi pihak ketiga), Simulation Assumption (asumsi kita). Ini yang membedakan konsultan profesional dari penjual.' },
    { h:'How to Ask', p:'Buka dengan pertanyaan proses, bukan pertanyaan harga: "Bagaimana proses hari ini kalau unit offline?" Jawabannya mengungkap MTTR, biaya, dan penderitaan nyata klien.' }
  ]},
  lcAssess: { t:'Assessment Teknis', s:[
    { h:'Method', p:'Untuk setiap keluhan: definisikan gejala yang teramati → hipotesis akar masalah (perangkat? antena? kelistrikan? jaringan? server? konfigurasi?) → metode verifikasi → dampak operasional & finansial → prioritas.' },
    { h:'Priority Rule', p:'Prioritas = dampak finansial × frekuensi × mudah diverifikasi. Masalah yang menggerus uang setiap hari (ritase, BBM, downtime) didahulukan meski teknisnya tidak spektakuler.' },
    { h:'Example', p:'"GPS tidak akurat" → verifikasi: uji banding handheld di rute sama + cek HDOP → temuan: antena 8 unit rusak, konfigurasi datum server salah → dampak: ritase sengketa ± Rp 30 jt/bulan → prioritas High.' }
  ]},
  lcSolution: { t:'Solution Design', s:[
    { h:'Three Doors', p:'A: optimasi & maintenance (pertahankan yang layak). B: upgrade selektif (ganti yang rusak, integrasi yang kurang). C: deployment terintegrasi (fondasi baru). Pintu yang dipilih ditentukan kondisi, bukan target sales.' },
    { h:'Decision Inputs', p:'Damage rate, kondisi perangkat (sehat vs rusak total), kebutuhan fitur, biaya penggantian unit vs ganti semua, risiko downtime implementasi, dan TCO 3 tahun. Ingat kebijakan: unit rusak diganti baru - pertanyaannya bukan "repair atau replace", melainkan "replace berapa banyak dan dengan skema apa (beli/rental)".' },
    { h:'Example', p:'Damage rate 30% + kebutuhan person tracking → B. Damage rate 65% + platform EOL → C. Damage rate 10% + semuanya berjalan → A (dan jangan malu menawarkan kontrak kecil - itu investasi kepercayaan).' }
  ]},
  lcCost: { t:'Costing & TCO', s:[
    { h:'Formulas', p:'One-Time = Σ harga × qty (item sekali). Monthly = Σ item bulanan. TCO(n) = One-Time + Monthly × n. TCV = harga kontrak yang ditawarkan.' },
    { h:'Don\u2019t Forget', p:'SIM data per unit, instalasi, spare part pool, preventive maintenance visit, dan biaya internal klien (waktu tim untuk koordinasi). Penawaran yang tidak memasukkan ini akan "bocor" margin atau sengketa belakangan.' },
    { h:'Example', p:'50 unit opsi B: one-time ± Rp 105 jt; monthly ± Rp 15,25 jt; TCO 12 bulan ± Rp 288 jt. Bandingkan dengan biaya status quo klien (langganan lama + maintenance + kerugian operasional) - bukan hanya dengan penawaran kompetitor.' }
  ]},
  lcROI: { t:'ROI Klien', s:[
    { h:'Formula', p:'ROI = (Total Benefit − TCO) / TCO × 100%. Payback = bulan pertama cumulative net cash flow ≥ 0. NPV = Σ CF<sub>m</sub>/(1+r/12)<sup>m</sup> − investasi awal.' },
    { h:'Benefit Discipline', p:'Setiap manfaat butuh: baseline (kondisi sekarang), improvement %, konversi finansial, sumber data, dan confidence level. Tanpa baseline yang masuk akal, manfaat TIDAK dimonetisasi.' },
    { h:'Example', p:'BBM Rp 600 jt/bulan, penghematan 3% → Rp 18 jt/bulan. Dengan ramp-up (50/75/100%) dan skenario conservative (×0,6) → Rp 10,8 jt/bulan efektif. Ini cara menyajikan yang bertanggung jawab.' }
  ]},
  lcToho: { t:'Model Bisnis & Investor', s:[
    { h:'Key Metrics', p:'MRR, ARR, Gross Margin, Operating Profit, CAC, LTV, Churn, Break-even. Porsi recurring adalah indikator kesehatan utama bisnis monitoring.' },
    { h:'Unit Economics', p:'Per pelanggan 40 unit: recurring revenue ± Rp 15,9 jt/bulan, gross profit ± Rp 15,4 jt/bulan. Fixed cost Rp 78 jt → break-even ± 6 pelanggan. Setiap pelanggan baru menyumbang one-time gross profit ± Rp 47 jt (hardware & instalasi).' },
    { h:'Investor Framing', p:'Sajikan: masalah klien (nyata & bernilai), model pendapatan (one-time + recurring), unit economics, proyeksi 12/24/36 bulan dengan label ASUMSI, dan kebutuhan investasi. Jangan pernah menjanjikan return.' }
  ]},
  lcSens: { t:'Membaca Sensitivity', s:[
    { h:'How To', p:'Geser slider → lihat 5 output berubah real-time. Tornado chart menunjukkan variabel paling berpengaruh. Best/Base/Worst untuk rentang hasil.' },
    { h:'Action Rule', p:'Variabel paling sensitif = item pertama yang harus divalidasi dengan data lapangan sebelum kontrak. Jika ROI negatif pada worst case, siapkan rencana mitigasi (scope down, bertahap, atau pilot).' },
    { h:'Example', p:'Jika fuel saving (3%) digeser −20%, ROI turun ± 12 poin; jika implementation success rate 70%, ROI bisa turun > 30 poin. Kesimpulan: eksekusi implementasi lebih kritis daripada negosiasi harga device.' }
  ]},
  lcPresent: { t:'Presentasi & Negosiasi', s:[
    { h:'Client Narrative', p:'Buka dengan kondisi eksisting mereka (bukan produk Anda) → temuan assessment → opsi dengan trade-off → rekomendasi + alasan → investasi & ROI → timeline. Kalimat kunci: "penggantian hanya jika memang lebih tepat secara teknis dan ekonomis".' },
    { h:'Investor Narrative', p:'Masalah → solusi → market → revenue model → recurring opportunity → unit economics → proyeksi (label asumsi) → kebutuhan investasi → risiko. Jujur memisahkan historis/asumsi/target justru meningkatkan kredibilitas.' },
    { h:'Objection Handling', p:'"Harga kompetitor lebih murah" → bandingkan TCO & scope, bukan harga awal. "Vendor lama kami sudah ada" → kita justru bisa memaintain & mensupply part untuk sistem itu. "ROI-nya kok secepat itu?" → tunjukkan asumsi per kategori dan scenario conservative.' }
  ]},
  lcMistakes: { t:'Common Mistakes (Antipattern)', s:[
    { h:'Selling Mistakes', p:'Menjual sebelum diagnosis; menjatuhkan vendor eksisting; menawarkan opsi termahal sebagai default; mengabaikan orang non-teknis di ruangan (finance & HSE punya kriteria berbeda).' },
    { h:'Assessment Mistakes', p:'Menyimpulkan hardware rusak tanpa bench test; mengabaikan faktor jaringan & konfigurasi; tidak memverifikasi klaim klien; mencatat asumsi sebagai fakta.' },
    { h:'ROI Mistakes', p:'Double counting (idle vs BBM); melebih-lebihkan recovery ritase; lupa biaya berulang; menjanjikan hasil simulasi sebagai jaminan; tidak menyertakan ramp-up.' }
  ]}
};

export const GLOSSARY: Array<[string, string]> = [
  ['MRR','Monthly Recurring Revenue - pendapatan berulang per bulan (langganan, support, maintenance).'],
  ['ARR','Annual Recurring Revenue - MRR × 12; run-rate pendapatan berulang tahunan.'],
  ['TCO','Total Cost of Ownership - total biaya klien: one-time + biaya berulang selama periode simulasi.'],
  ['CAPEX','Belanja modal di muka (klien membeli perangkat); ROI dihitung dari investasi awal + opex.'],
  ['OPEX','Belanja operasional bulanan (sewa/langganan); hardware diamortisasi ke biaya bulanan.'],
  ['ROI','(Total Benefit − TCO) / TCO × 100% - Return on Investment klien selama periode.'],
  ['NPV','Net Present Value - nilai kini arus kas bersih setelah didiskonto dengan discount rate.'],
  ['Payback','Bulan pertama di mana cumulative cash flow bersih mencapai nol / positif.'],
  ['Ramp-up','Fase awal implementasi ketika manfaat belum penuh (50% → 75% → 100% dalam 3 bulan).'],
  ['CAC','Customer Acquisition Cost - biaya sales & marketing per pelanggan baru (internal TOHO).'],
  ['LTV','Life Time Value - GP recurring × estimasi masa langganan pelanggan (internal TOHO).'],
  ['Churn','Persentase pelanggan yang berhenti berlangganan per bulan (internal TOHO).'],
  ['Ritase','Satu siklus angkut (loading → hauling → dumping); basis penagihan kontrak tambang.'],
  ['Geofence','Batas area virtual pada peta untuk validasi kunjungan, rute, dan area kerja.'],
  ['Blindspot','Area operasi tanpa sinyal seluler - data unit tidak terkirim real-time.'],
  ['Store-and-forward','Buffer data saat offline di dalam device; otomatis terkirim saat sinyal kembali.'],
  ['Engine-hour','Jam operasi mesin dari sensor; basis maintenance & utilisasi alat berat.'],
  ['Damage Rate','Persentase unit yang bermasalah dari total armada - dasar pemilihan opsi solusi.'],
  ['KPI', 'Key Performance Indicator - metrik kunci untuk menilai keberhasilan implementasi (uptime, ritase tervalidasi, dsb).'],
  ['MTTR', 'Mean Time To Repair - rata-rata waktu perbaikan unit bermasalah (operasional & finansial).'],
  ['Baseline', 'Kondisi saat ini yang menjadi acuan untuk mengukur improvement.'],
  ['Improvement', 'Persentase peningkatan dari baseline setelah implementasi solusi.'],
  ['Confidence Level', 'Tingkat keyakinan terhadap data atau asumsi (high, medium, low).'],
  ['Sensitivity Analysis', 'Analisis seberapa sensitif hasil ROI terhadap perubahan asumsi kritis.'],
  ['Procurement', 'Proses pengadaan barang/jasa, termasuk tender, negosiasi, dan kontrak.'],
  ['Opportunity Cost', 'Biaya peluang - potensi kerugian dari memilih satu opsi dibandingkan opsi lain.'],
  ['Downtime', 'Waktu alat berat tidak beroperasi karena kerusakan, perbaikan, atau menunggu instruksi.'],
  ['Idle Time', 'Waktu alat berat menyala tapi tidak produktif (misal menunggu muatan atau instruksi).'],
  ['Gross Margin', 'Persentase keuntungan kotor: (Revenue − COGS) / Revenue × 100%.'],
  ['COGS', 'Cost of Goods Sold - biaya langsung produksi barang/jasa yang dijual.'],
  ['Break-even Point', 'Titik di mana total pendapatan sama dengan total biaya; tidak ada untung atau rugi.'],
  ['HW', 'Hardware - perangkat fisik (GPS tracker, antena, kabel, dsb) yang dipasang di unit.'],
  ['SW', 'Software - aplikasi, platform, dan sistem yang mengelola data dari perangkat keras.'],
  ['Integration', 'Proses menggabungkan sistem atau perangkat berbeda agar bekerja bersama secara efektif.'],
  ['Deployment', 'Proses pemasangan dan pengoperasian sistem atau perangkat di lapangan.'],
  ['Maintenance', 'Perawatan rutin untuk memastikan perangkat dan sistem berfungsi optimal.'],
  ['Subscription', 'Layanan berlangganan bulanan untuk akses ke platform, data, dan dukungan teknis.'],
  ['Recurring Revenue', 'Pendapatan yang diterima secara berulang (bulanan/tahunan) dari layanan atau kontrak.'],
  ['One-Time Cost', 'Biaya yang dibayarkan sekali untuk pembelian perangkat, instalasi, atau layanan tertentu.'],
  ['Monthly Recurring Cost', 'Biaya berulang yang dibayarkan setiap bulan untuk layanan, langganan, atau maintenance.'],
  ['TCV', 'Total Contract Value - Total nilai kontrak: One-Time Cost + (Monthly Recurring Cost × durasi kontrak).'],
  ['Technical Assessment', 'Evaluasi teknis untuk menentukan kondisi perangkat, jaringan, dan sistem sebelum rekomendasi solusi.'],
  ['SLA', 'Service Level Agreement - kesepakatan formal tentang tingkat layanan yang dijanjikan, termasuk uptime, response time, dan support.'],
  ['Pilot Project', 'Proyek percobaan skala kecil untuk menguji solusi sebelum implementasi penuh.'],
  ['Stakeholder', 'Pihak yang memiliki kepentingan dalam proyek atau keputusan, termasuk klien, manajemen, dan tim teknis.'],
  ['SOP', 'Standard Operating Procedure - prosedur baku yang harus diikuti untuk memastikan konsistensi dan kualitas operasional.'],
  ['Technical Feasibility', 'Kemungkinan teknis suatu solusi dapat diterapkan dengan sumber daya dan teknologi yang tersedia.'],
  ['Financial Viability', 'Kemampuan suatu solusi untuk memberikan manfaat finansial yang cukup dibandingkan biaya yang dikeluarkan.'],
  ['Risk Assessment', 'Proses mengidentifikasi, menganalisis, dan mengevaluasi risiko yang terkait dengan suatu proyek atau keputusan.'],
  ['Mitigation Strategy', 'Rencana tindakan untuk mengurangi atau mengelola risiko yang telah diidentifikasi.'],
  ['Benchmarking', 'Proses membandingkan kinerja, proses, atau praktik terbaik dengan standar industri atau pesaing.'],
  ['Data Integrity', 'Kualitas data yang memastikan data akurat, konsisten, dan dapat dipercaya sepanjang siklus hidupnya.'],
  ['Change Management', 'Pendekatan sistematis untuk menangani perubahan dalam organisasi, termasuk proses, teknologi, dan budaya.'],
  ['Diskonto', 'Discount - Proses mengurangi nilai masa depan dari arus kas atau manfaat untuk mencerminkan nilai saat ini, biasanya menggunakan tingkat bunga atau tingkat pengembalian yang diharapkan.'],
  ['CF', 'Cash Flow - Arus kas masuk dan keluar dari suatu proyek atau bisnis, digunakan untuk menilai kesehatan finansial dan kemampuan membayar kewajiban.'],
  ['Ramp-up Period', 'Periode awal implementasi di mana manfaat belum sepenuhnya terealisasi, biasanya digunakan untuk mencerminkan waktu adaptasi dan pelatihan.'],
  ['Worst Case Scenario', 'Skenario terburuk yang mungkin terjadi, digunakan untuk menguji ketahanan rencana atau keputusan terhadap risiko dan ketidakpastian.'],
  ['Best Case Scenario', 'Skenario terbaik yang mungkin terjadi, digunakan untuk mengidentifikasi potensi keuntungan maksimal dari suatu keputusan atau proyek.'],
  ['Base Case Scenario', 'Skenario dasar yang digunakan sebagai acuan untuk membandingkan hasil dari skenario terbaik dan terburuk.'],
  ['Cov', 'Coverage - Cakupan manfaat. Persentase seberapa besar potensi manfaat teoretis dari suatu kategori benar-benar terwujud oleh solusi pada opsi yang dipilih (A / B / C)']
];

export const LEARNING_LENSES: string[] = ['Why This Matters','Business Insight','Technical Explanation','Calculation Logic','Real-World Example','How to Explain to Client','Questions to Ask','Common Mistakes'];
