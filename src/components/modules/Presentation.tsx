import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { LearnPanel } from '../ui/LearnPanel';
import { CHALLENGES, PROBLEMS, PROB_CATS, PRODUCT_SEGMENTS, SCENARIOS, SOLUTIONS } from '../../utils/constants';
import type { SolutionOption } from '../../utils/constants';
import { calcRecommendation, calcROI, calcTOHO, counts, offeredCounts } from '../../utils/calculations';
import { fmtIDR, fmtN, fmtPct, fmtShort } from '../../utils/formatters';

type Tab = 'client' | 'investor';
type View = 'preview' | 'edit';

const documentDateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

interface PresSection {
  key: string;
  t: string;
  tag?: string;
  text: string;
  table?: ReactNode;
}

function KeyValueTable({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <div className="overflow-x-auto">
      <table className="tbl min-w-[380px]">
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th className="!w-[45%] !text-left font-bold text-heading">{label}</th>
              <td>{value === '' || value == null ? '—' : value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Presentation() {
  const store = useStore();
  const { discovery, challenges, toho: tohoState, narr, updateNarrative, presOpts, setPresOpts } = store;
  const [tab, setTab] = useState<Tab>('client');
  const [view, setView] = useState<View>('preview');
  /* Document date comes from the scenario timestamp: stable, and it is the date the data was prepared. */
  const documentDate = documentDateFormat.format(new Date(store.meta.created));

  const reco = useMemo(() => calcRecommendation(store), [store]);
  const r = useMemo(() => calcROI(store), [store]);
  const toho = useMemo(() => calcTOHO(store), [store]);
  const c = counts(store);
  const oc = offeredCounts(store);
  const offeredSegments = PRODUCT_SEGMENTS.filter((seg) => store.offer[seg.id].enabled).map((seg) => ({
    ...seg,
    qty: seg.id === 'vehicle' ? oc.vehicle : seg.id === 'heavy' ? oc.heavy : oc.person
  }));
  const activeSolution = SOLUTIONS.find((s) => s.id === reco.rec) as (typeof SOLUTIONS)[number];
  const scenario = SCENARIOS[r.scenario];

  const appliedAssessments = PROBLEMS.filter((p) => store.assessment[p.id]?.applies);
  const verifiedCount = appliedAssessments.filter((p) => store.assessment[p.id]?.status === 'verified').length;
  const challengeLabels = challenges
    .map((id) => CHALLENGES.find((ch) => ch.id === id)?.l)
    .filter((label): label is string => Boolean(label));
  const recurringBenefits = r.ben.filter((b) => b.monthly > 0 && !b.nonFin);
  const currentMonthlySpend = Number(discovery.subCost) + Number(discovery.maintCost);
  const implementationWeeks = reco.rec === 'C' ? '8–12' : '4–8';

  const snap = r.cost;

  const clientSections: PresSection[] = [
    {
      key: 'c1',
      t: 'Company & Operational Overview',
      text: `Kami memahami bahwa ${discovery.companyName || 'perusahaan Anda'} beroperasi di sektor ${discovery.industry} dengan ${c.vehicle} kendaraan, ${c.heavy} alat berat, dan ${c.person} personel lapangan di ${discovery.location || 'area operasi'}.
Sebelum mengusulkan apa pun, kami ingin memastikan pemahaman kami tentang skala operasi ini akurat — karena setiap rekomendasi teknis dan finansial akan diturunkan dari kondisi nyata di lapangan.`,
      table: (
        <KeyValueTable
          rows={[
            ['Industry', discovery.industry],
            ['Lokasi operasi', discovery.location],
            ['Kendaraan', c.vehicle],
            ['Alat berat', c.heavy],
            ['Personel lapangan', c.person],
            ['Model bisnis', discovery.businessModel]
          ]}
        />
      )
    },
    {
      key: 'cOffer',
      t: 'Offered GPS Products',
      text: `Penawaran ini mencakup: ${
        offeredSegments.length
          ? offeredSegments.map((seg) => `${seg.l} (${seg.qty} ${seg.unitLabel})`).join(', ')
          : 'belum ada produk yang dipilih'
      }.
Komposisi produk dan kuantitas dapat disesuaikan bertahap mengikuti prioritas operasional Anda.`,
      table: (
        <div className="overflow-x-auto">
          <table className="tbl min-w-[360px]">
            <thead>
              <tr>
                <th>Produk GPS</th>
                <th className="r">Kuantitas</th>
                <th>Satuan</th>
              </tr>
            </thead>
            <tbody>
              {offeredSegments.length === 0 ? (
                <tr>
                  <td colSpan={3}>Belum ada produk yang dipilih.</td>
                </tr>
              ) : (
                offeredSegments.map((seg) => (
                  <tr key={seg.id}>
                    <th className="!text-left font-bold text-heading">{seg.l}</th>
                    <td className="r">{seg.qty}</td>
                    <td>{seg.unitLabel}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )
    },
    {
      key: 'c2',
      t: 'Current Infrastructure',
      text: `Perusahaan sudah memiliki infrastruktur monitoring: ${discovery.installedDevices} unit terpasang (${discovery.gpsBrand || 'merek eksisting'}) dengan platform ${discovery.platform || 'eksisting'}.
Kami ingin menegaskan: infrastruktur yang sudah dimiliki adalah aset. Kami tidak merekomendasikan penggantian selama perangkat masih layak secara teknis dan ekonomis — fokus kami adalah memastikan aset ini memberikan manfaat maksimal.`,
      table: (
        <KeyValueTable
          rows={[
            ['Brand / model tracker', discovery.gpsBrand || '—'],
            ['Platform eksisting', discovery.platform || '—'],
            ['Unit terpasang', discovery.installedDevices],
            ['Kondisi hardware', discovery.hwCondition],
            ['Kondisi konektivitas', discovery.connCondition],
            ['Kontrak maintenance', discovery.maintContract],
            ['Biaya berjalan saat ini', `${fmtIDR(currentMonthlySpend)} /bulan`]
          ]}
        />
      )
    },
    {
      key: 'c3',
      t: 'Operational Challenges',
      text: `Dari diskusi awal, tantangan yang teridentifikasi: ${challengeLabels.length ? challengeLabels.join(', ') : 'masih dalam proses pendataan'}.
Tantangan-tantangan ini menjadi masukan untuk technical assessment — bukan kesimpulan. Setiap keluhan akan kami verifikasi dengan data (log perangkat, pengukuran lapangan) sebelum menjadi dasar rekomendasi.`
    },
    {
      key: 'c4',
      t: 'Assessment Findings',
      text: `Kami telah memetakan ${appliedAssessments.length} area masalah potensial (${verifiedCount} di antaranya terverifikasi dengan bukti, sisanya dalam investigasi).
Temuan penting assessment kami: masalah monitoring jarang berasal dari satu penyebab. Kami membedakan kemungkinan perangkat, antena, kelistrikan, jaringan, server, dan konfigurasi — sehingga penanganannya tepat sasaran dan tidak boros.`,
      table: (
        <div className="overflow-x-auto">
          <table className="tbl min-w-[420px]">
            <thead>
              <tr>
                <th>Kategori</th>
                <th className="r">Teridentifikasi</th>
                <th className="r">Terverifikasi</th>
              </tr>
            </thead>
            <tbody>
              {PROB_CATS.map((cat) => {
                const inCategory = appliedAssessments.filter((p) => p.cat === cat.id);
                return (
                  <tr key={cat.id}>
                    <th className="!text-left font-bold text-heading">{cat.l}</th>
                    <td className="r">{inCategory.length}</td>
                    <td className="r">
                      {inCategory.filter((p) => store.assessment[p.id]?.status === 'verified').length}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )
    },
    {
      key: 'c5',
      t: 'Proposed Solutions',
      text: `Berdasarkan kondisi eksisting, kami memetakan tiga pendekatan: (A) optimasi & maintenance, (B) upgrade selektif & integrasi, (C) deployment terintegrasi.
Rekomendasi kami: ${activeSolution.name}. Alasannya: ${reco.reasons[0]} ${activeSolution.tagline}
Penggantian perangkat hanya kami rekomendasikan jika secara teknis dan ekonomis memang lebih tepat — dan seluruh perhitungan pembandingnya kami sampaikan terbuka.`,
      table: (
        <div className="overflow-x-auto">
          <table className="tbl min-w-[460px]">
            <thead>
              <tr>
                <th>Opsi</th>
                <th className="r">One-time</th>
                <th className="r">Monthly</th>
                <th className="r">Risk</th>
              </tr>
            </thead>
            <tbody>
              {SOLUTIONS.map((option) => (
                <tr key={option.id} className={option.id === reco.rec ? 'bg-blue-50' : ''}>
                  <th className="!text-left font-normal">
                    <b className="text-heading">{option.id}</b> — {option.tagline}
                  </th>
                  <td className="r">{fmtIDR(reco.snap[option.id as SolutionOption].oneTime)}</td>
                  <td className="r">{fmtIDR(reco.snap[option.id as SolutionOption].monthly)}</td>
                  <td className="r">{option.riskL}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    },
    {
      key: 'c6',
      t: 'Technical Implementation',
      text: `Implementasi dilakukan bertahap agar operasional tidak terganggu: assessment detail (2–3 minggu) → pilot pada unit/area kritis (4–6 minggu) → rollout (${implementationWeeks} minggu) → stabilisasi & preventive maintenance berkelanjutan.
Pada setiap fase ada checkpoint verifikasi bersama tim Anda, sehingga keputusan lanjut/tidak lanjut selalu berbasis data.`
    },
    {
      key: 'c7',
      t: 'Investment Requirements',
      text: `Investasi awal (one-time): ${fmtIDR(snap.oneTime)}. Biaya operasional bulanan: ${fmtIDR(snap.monthly)}. Total Contract Value untuk ${r.months} bulan: ${fmtIDR(snap.oneTime + snap.monthly * r.months)}.
Model pembayaran dapat disesuaikan (CAPEX / OPEX / hybrid) mengikuti preferensi anggaran perusahaan Anda. Seluruh komponen biaya dirinci transparan — tanpa biaya tersembunyi.`
    },
    {
      key: 'c8',
      t: 'Cost Comparison',
      text: `Kami juga menyajikan pembanding yang lebih relevan daripada sekadar harga awal: Total Cost of Ownership. Untuk kondisi Anda, TCO ${r.months} bulan opsi yang direkomendasikan adalah ${fmtIDR(r.tco)} — termasuk maintenance, dukungan teknis, dan program penggantian unit.
Perbandingan yang adil mencakup biaya berjalan saat ini (${fmtIDR(currentMonthlySpend)}/bulan) dan kerugian operasional yang selama ini tidak terukur.`
    },
    {
      key: 'c9',
      t: 'Expected Business Benefits',
      text: `Manfaat yang kami proyeksikan per bulan (skenario ${scenario.label}): ${
        recurringBenefits.map((b) => `${b.l} ${fmtShort(b.monthly)}`).join(', ') || 'belum ada kategori yang menghasilkan nilai'
      }. Total ± ${fmtShort(r.benMonthlyTotal)}/bulan.
Setiap angka berbasis baseline yang kami verifikasi bersama tim Anda — dan kami hanya memonetisasi manfaat yang memiliki dasar perhitungan masuk akal. Manfaat kualitatif (visibilitas aset, keselamatan, kepatuhan) kami sampaikan terpisah sebagai nilai tambah, bukan angka.`,
      table: (
        <div className="overflow-x-auto">
          <table className="tbl min-w-[460px]">
            <thead>
              <tr>
                <th>Manfaat</th>
                <th className="r">Per bulan (est.)</th>
                <th className="r">Confidence</th>
              </tr>
            </thead>
            <tbody>
              {r.ben
                .filter((b) => b.enabled)
                .map((b) => (
                  <tr key={b.id}>
                    <th className="!text-left font-normal">
                      {b.l}
                      {b.nonFin && <span className="ml-2 chip chip-teal">non-finansial</span>}
                    </th>
                    <td className="r">{b.nonFin ? '—' : fmtIDR(b.monthly)}</td>
                    <td className="r">{b.conf.toUpperCase()}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )
    },
    {
      key: 'c10',
      t: 'ROI & Payback Period',
      text: `Dengan investasi ${fmtIDR(r.tco)} (TCO ${r.months} bulan) dan manfaat ± ${fmtShort(r.benMonthlyTotal)}/bulan, simulasi menunjukkan ROI ${r.roiPct >= 0 ? '+' : ''}${fmtPct(r.roiPct, 0)} dengan payback ${r.payback ? `${r.payback} bulan` : 'di luar periode simulasi'}.
Kami menyajikan ini sebagai simulasi berbasis asumsi yang dapat divalidasi — bukan janji hasil. Kami siap menguji asumsi terbesar lewat pilot project sebelum komitmen penuh.`
    },
    {
      key: 'c11',
      t: 'Implementation Timeline',
      text: `Fase 1 Assessment (2–3 minggu): inventarisasi per unit, audit coverage, verifikasi baseline.
Fase 2 Pilot (4–6 minggu): implementasi terbatas, validasi improvement.
Fase 3 Rollout (${implementationWeeks} minggu): instalasi/upgrade + konfigurasi platform.
Fase 4 Stabilisasi: maintenance rutin, review KPI bulanan.`
    },
    {
      key: 'c12',
      t: 'Long-Term Partnership',
      text: `Kami ingin memastikan perangkat dan infrastruktur monitoring yang sudah dimiliki perusahaan tetap memberikan manfaat maksimal. Jika ditemukan perangkat rusak, kami melakukan assessment dan menggantinya dengan unit baru melalui program penggantian — sementara perbaikan instalasi & kelistrikan tetap kami tangani sepenuhnya.
Tujuan kami adalah memastikan sistem monitoring dapat mendukung operasional perusahaan secara berkelanjutan: preventive maintenance berkala, pool unit cadangan siap swap, dukungan teknis yang responsif, dan review berkala untuk mengikuti kebutuhan operasi yang berkembang.`
    }
  ];

  const projectionRow = (month: number) => {
    const row = toho.proj[month - 1];
    if (!row) return null;
    return (
      <tr key={month}>
        <th className="!text-left font-normal">Bulan {month}</th>
        <td className="r">{fmtN(row.customers, 1)}</td>
        <td className="r">{fmtShort(row.mrr)}</td>
        <td className="r">{fmtShort(row.revenue)}</td>
        <td className="r">{fmtPct(row.gm, 0)}</td>
        <td className="r">{fmtShort(row.op)}</td>
      </tr>
    );
  };

  const projectionTable = (
    <div className="overflow-x-auto">
      <table className="tbl min-w-[520px]">
        <thead>
          <tr>
            <th>Periode</th>
            <th className="r">Customers</th>
            <th className="r">MRR</th>
            <th className="r">Revenue/bln</th>
            <th className="r">GM</th>
            <th className="r">Op. Profit</th>
          </tr>
        </thead>
        <tbody>{[6, 12, 24, 36].map(projectionRow)}</tbody>
      </table>
    </div>
  );

  const firstProfitableMonth = toho.proj.find((p) => p.op > 0)?.m;

  const investorSections: PresSection[] = [
    {
      key: 'i1',
      t: 'Business Overview',
      tag: 'Overview',
      text: `TOHO GPS adalah mitra solusi teknologi monitoring untuk industri tambang, perkebunan, logistik, dan konstruksi. Model bisnis kami kombinasi penjualan & instalasi hardware, subscription platform, kontrak maintenance, dan program penggantian unit baru (bukan jasa repair — margin tipis & padat tenaga kerja).
Posisi kami: optimalkan unit sehat terlebih dahulu, ganti unit rusak dengan unit baru — bukan memaksa penggantian seluruh perangkat. Ini membangun kepercayaan jangka panjang dan kontrak service yang berulang.`
    },
    {
      key: 'i2',
      t: 'Market Opportunity',
      tag: 'Asumsi',
      text: `Armada tambang, kebun, logistik, dan konstruksi di Indonesia tumbuh dengan kebutuhan monitoring yang belum sepenuhnya terlayani: banyak perusahaan memiliki GPS eksisting yang bermasalah, tanpa unit cadangan, tanpa maintenance, dan tanpa dukungan integrasi.
Segmen yang kami sasar bukan "beli GPS baru semua" — melainkan "sehatkan monitoring yang ada": optimalkan unit sehat + ganti unit rusak dengan unit baru. Segmen ini underserved karena vendor umumnya hanya menjual unit baru.`
    },
    {
      key: 'i3',
      t: 'Customer Problems',
      tag: 'Temuan lapangan',
      text: `Tiga kelompok masalah yang paling sering kami temui: (1) perangkat rusak tanpa unit cadangan di site — MTTR 1–2 minggu; (2) data tidak lengkap/terlambat — ritase & klaim sulit divalidasi; (3) monitoring belum terintegrasi antara kendaraan, alat berat, dan personel.
Dampak finansialnya nyata: downtime alat berat, kebocoran BBM, revenue leakage ritase, dan biaya supervisi manual.`
    },
    {
      key: 'i4',
      t: 'TOHO GPS Solution',
      tag: 'Overview',
      text: `Solusi kami berlapis: assessment infrastruktur eksisting, program penggantian unit rusak dengan unit baru (opsi rental tersedia), perbaikan instalasi & kelistrikan, platform monitoring terintegrasi (kendaraan + alat berat + personel), dan kontrak maintenance berkelanjutan.
Nilai jual utama: jujur secara teknis dan konsisten dengan kebijakan — kami tidak menyediakan jasa repair unit; kami menang karena menyelesaikan masalah dengan struktur biaya yang sehat, bukan karena mendorong unit terbanyak.`
    },
    {
      key: 'i5',
      t: 'Revenue Model',
      tag: 'Asumsi',
      text: `Sepuluh aliran pendapatan: hardware sales, installation, platform subscription, person tracking subscription, maintenance contract, pool unit cadangan, program penggantian unit (replacement/rental), system integration, technical support, dan custom development.
Kami memisahkan dengan ketat antara one-time revenue (hardware, instalasi, integrasi) dan recurring revenue (subscription, maintenance, support) — recurring adalah fokus pertumbuhan.`,
      table: (
        <KeyValueTable
          rows={[
            ['Hardware kendaraan / unit', fmtIDR(tohoState.hwPriceVeh)],
            ['Hardware alat berat / unit', fmtIDR(tohoState.hwPriceHeavy)],
            ['Wearable personel / unit', fmtIDR(tohoState.hwPricePerson)],
            ['Instalasi kendaraan / alat berat / unit', fmtIDR(tohoState.installRevVeh)],
            ['Subscription kendaraan / unit / bulan', fmtIDR(tohoState.subVeh)],
            ['Subscription alat berat / unit / bulan', fmtIDR(tohoState.subHeavy)],
            ['Person tracking / orang / bulan', fmtIDR(tohoState.subPerson)],
            ['Maintenance kendaraan / alat berat / unit / bulan', fmtIDR(tohoState.maintVeh)],
            [
              'Rata-rata pool + replacement + support / pelanggan / bulan',
              fmtIDR(Number(tohoState.spareRev) + Number(tohoState.repairRev) + Number(tohoState.supportRev))
            ]
          ]}
        />
      )
    },
    {
      key: 'i6',
      t: 'Recurring Revenue Opportunity',
      tag: 'Proyeksi',
      text: `Saat ini MRR termodel ± ${fmtIDR(toho.mrr)} (ARR ± ${fmtIDR(toho.arr)}) dengan ${fmtN(toho.cust, 0)} pelanggan referensi. Setiap pelanggan 40 unit menyumbang recurring ± ${fmtIDR(toho.revPerCust)}/bulan.
Setiap kontrak maintenance & subscription yang berjalan menambah basis recurring yang stabil — inilah yang menentukan valuasi bisnis, bukan volume penjualan hardware.`,
      table: projectionTable
    },
    {
      key: 'i7',
      t: 'Competitive Positioning',
      tag: 'Overview',
      text: `Kompetitor umumnya berfokus penjualan unit baru. Posisi kami: mitra operasional yang memaintain infrastruktur eksisting — termasuk merek lain — sehingga masuk ke akun yang sulit dijangkau kompetitor.
Kami tidak merendahkan vendor eksisting di depan klien; justru kemampuan mensupport berbagai merek menjadi pembeda komersial.`
    },
    {
      key: 'i8',
      t: 'Customer Acquisition Strategy',
      tag: 'Target',
      text: `Akuisisi lewat: (1) kontrak assessment/pilot bernilai kecil sebagai pintu masuk, (2) referensi antar perusahaan dalam grup industri yang sama, (3) kemitraan dengan vendor hardware yang tidak punya layanan purna, (4) konten kasus hasil assessment.
CAC termodel saat ini ± ${fmtIDR(toho.cac)} per pelanggan dengan siklus penjualan enterprise 3–6 bulan — akuisisi awal memang berat, namun LTV jauh di atasnya.`
    },
    {
      key: 'i9',
      t: 'Financial Projection',
      tag: 'Proyeksi — bukan pendapatan aktual',
      text: `Proyeksi berbasis asumsi: growth pelanggan ${fmtPct(Number(tohoState.growth), 0)}/bulan, churn ${fmtPct(Number(tohoState.churn), 1)}/bulan, harga & biaya sesuai model saat ini.
Grafik dan tabel di bawah adalah proyeksi 12/24/36 bulan. Kami memisahkan jelas: data historis (jika ada), asumsi model, dan target.`,
      table: (
        <div>
          {projectionTable}
          <p className="mt-2 text-2xs text-ink-muted">
            Detail internal: procurement cost kendaraan {fmtIDR(tohoState.hwCostVeh)}/unit · alat berat{' '}
            {fmtIDR(tohoState.hwCostHeavy)}/unit · wearable {fmtIDR(tohoState.hwCostPerson)}/unit · connectivity{' '}
            {fmtIDR(tohoState.connCostVeh)}/unit/bln · CAC {fmtIDR(toho.cac)} · LTV {fmtIDR(toho.ltv)}
          </p>
        </div>
      )
    },
    {
      key: 'i10',
      t: 'Profitability',
      tag: 'Proyeksi',
      text: `Gross margin recurring termodel ± ${fmtPct(toho.gmRecurring, 0)}; margin total (termasuk one-time hardware) ± ${fmtPct(toho.gmTotal, 0)}. Break-even recurring tercapai pada ± ${fmtN(toho.beCustomers, 1)} pelanggan; operating profit bulanan diperkirakan positif ${
        firstProfitableMonth ? `setelah ± bulan ke-${firstProfitableMonth}` : 'setelah horizon 36 bulan'
      } pada asumsi saat ini.
Struktur biaya terbesar: gaji tim, sales & marketing, infrastruktur server.`
    },
    {
      key: 'i11',
      t: 'Scalability',
      tag: 'Overview',
      text: `Skala platform hampir tidak menambah biaya marginal (server & connectivity per unit jauh di bawah harga subscription). Penambahan pelanggan didorong oleh tim service & teknisi — kapasitas yang bisa ditambah bertahap.
Model juga tumbuh vertikal: satu pelanggan bisa berkembang dari 20 unit menjadi 100+ unit tanpa akuisisi baru.`
    },
    {
      key: 'i12',
      t: 'Investment Requirements',
      tag: 'Asumsi',
      text: `Kebutuhan investasi termodel ± ${fmtIDR(toho.investmentReq)} untuk: kapitalisasi pool unit cadangan, penambahan tim teknisi & support, infrastruktur platform, dan working capital siklus penjualan enterprise.
Dengan proyeksi operating profit, akumulasi profit termodel melampaui kebutuhan investasi pada ${
        toho.investorPayback ? `± bulan ke-${toho.investorPayback}` : 'horizon lebih dari 36 bulan'
      } — ini estimasi, bukan janji return.`
    },
    {
      key: 'i13',
      t: 'Business Risks',
      tag: 'Overview',
      text: `Risiko utama: siklus penjualan enterprise yang panjang; ketergantungan supply chain hardware; churn pelanggan jika kualitas service turun; perubahan harga SIM/konektivitas; dan konsentrasi pada beberapa pelanggan besar awal.
Mitigasi: kontrak maintenance multi-tahun, stok part kritikal, SLA yang jelas, dan diversifikasi sektor (tambang, kebun, logistik, konstruksi).`
    },
    {
      key: 'i14',
      t: 'Growth Strategy',
      tag: 'Target',
      text: `Tahap 1 (0–12 bulan): memenangkan 5–10 pelanggan referensi lewat assessment & pilot; membangun reputasi "penyelesai masalah".
Tahap 2 (12–24 bulan): meningkatkan porsi recurring (maintenance & subscription) pada basis pelanggan; memasarkan person tracking & analytics.
Tahap 3 (24–36 bulan): ekspansi sektor & wilayah, partnership OEM, dan pengembangan layanan berbasis data operasional.`
    }
  ];

  const sections = tab === 'client' ? clientSections : investorSections;
  const title =
    tab === 'client'
      ? 'TOHO GPS — Business Solution Proposal'
      : 'TOHO GPS — Business & Investment Overview';
  const coverText =
    tab === 'client'
      ? `Disusun untuk ${discovery.companyName || 'Calon Klien'} — berbasis kondisi operasional yang didiskusikan bersama. Dokumen simulasi; angka bersifat estimasi yang dapat divalidasi.`
      : 'Gambaran bisnis TOHO GPS untuk calon investor. Memisahkan data historis, asumsi model, dan target. Proyeksi bukan pendapatan aktual; tidak ada penjanjian return investasi.';

  const narrativeFor = (section: PresSection) => narr[tab]?.[section.key] || section.text;
  const isLoadingCustom = (section: PresSection) => Boolean(narr[tab]?.[section.key]?.trim());

  const loadSampleNarrative = () => {
    sections.forEach((section) => updateNarrative(tab, section.key, section.text));
  };

  return (
    <div>
      <p className="mb-4 max-w-[900px] text-[13px] text-ink-soft">
        Materials presentasi yang disusun otomatis dari data modul lain. <b className="text-heading">Client
        Presentation</b> memakai narasi konsultatif tanpa data internal TOHO; <b className="text-heading">Investor
        Presentation</b> memisahkan asumsi, proyeksi, dan target.
      </p>

      <div className="mb-4 flex gap-1 border-b-2 border-line" role="tablist" data-print="hide">
        {(
          [
            ['client', 'Client Presentation'],
            ['investor', 'Investor Presentation']
          ] as Array<[Tab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`-mb-0.5 border-b-[3px] px-4 py-2 text-[13px] font-semibold transition-colors ${
              tab === key ? 'border-blue text-heading' : 'border-transparent text-ink-muted hover:text-heading'
            }`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div data-print="hide">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="seg">
            {(
              [
                ['preview', 'Preview'],
                ['edit', 'Edit Narrative']
              ] as Array<[View, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`seg-btn ${view === key ? 'seg-btn-on' : ''}`}
                aria-pressed={view === key}
                onClick={() => setView(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-[13px] text-ink-soft">
              <input
                type="checkbox"
                className="accent-blue"
                checked={presOpts.hideInternal}
                onChange={(e) => setPresOpts({ hideInternal: e.target.checked })}
              />
              Sembunyikan data internal
            </label>
            <button type="button" className="btn btn-ghost btn-sm" onClick={loadSampleNarrative}>
              Muat Narrative Contoh
            </button>
            <button type="button" className="btn btn-gold btn-sm" onClick={() => window.print()}>
              Print / Export PDF
            </button>
          </div>
        </div>
        <p className="mt-2 text-2xs text-ink-muted">
          Print/Export PDF memakai dialog print browser — pilih “Save as PDF”. Layout print sudah menghilangkan sidebar
          &amp; tombol. Mengosongkan sebuah narasi akan mengembalikannya ke teks otomatis terbaru.
        </p>
      </Card>
      </div>

      {view === 'edit' ? (
        <Card title={`Edit Narrative — ${title}`} hint="kosongkan field untuk memakai teks otomatis (mengikuti data terbaru)">
          <div className="space-y-3.5">
            {sections.map((section) => (
              <label key={section.key} className="block">
                <span className="lbl mb-0">{section.t}</span>
                <textarea
                  className="inp min-h-[92px] leading-relaxed"
                  value={narr[tab]?.[section.key] ?? ''}
                  placeholder={section.text}
                  onChange={(e) => updateNarrative(tab, section.key, e.target.value)}
                />
              </label>
            ))}
          </div>
        </Card>
      ) : (
        <div>
          <div className="mb-4 rounded-card border-t-[3px] border-gold bg-gradient-to-br from-navy-900 to-navy-600 p-7 text-white">
            <div className="text-2xs font-extrabold tracking-[0.2em] text-gold">TOHO GPS</div>
            <h3 className="mt-1 text-2xl font-bold !text-white">{title}</h3>
            <p className="mt-2 max-w-[70ch] text-[13px] text-white/75">{coverText}</p>
            <div className="mt-4 flex justify-between text-2xs text-white/60">
              <span>Disusun {documentDate}</span>
              <span>Confidential</span>
            </div>
          </div>

          {sections.map((section, index) => (
            <article key={section.key} className="card">
              <div className="card-b">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-2xs font-bold uppercase tracking-[0.08em] text-gold-600">
                    Section {index + 1} · {tab}
                  </span>
                  {section.tag && <span className="chip chip-blue">{section.tag}</span>}
                  {isLoadingCustom(section) && <span className="chip chip-gray">narrative diedit</span>}
                </div>
                <h3 className="mt-1 text-lg font-bold">{section.t}</h3>
                <div className="mt-2 space-y-2">
                  {narrativeFor(section)
                    .split(/\n+/)
                    .map((paragraph, i) => (
                      <p key={i} className="max-w-[80ch] text-[13px] leading-relaxed text-ink-soft">
                        {paragraph}
                      </p>
                    ))}
                </div>
                {section.table && <div className="mt-3">{section.table}</div>}
                <div className="mt-4 flex justify-between border-t border-line-soft pt-2.5 text-2xs text-ink-muted">
                  <span>TOHO GPS — Business Solution &amp; ROI Simulator</span>
                  <span className="font-num">
                    {index + 1} / {sections.length}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <LearnPanel contentKey="presentation" title="Presentation Center" />
    </div>
  );
}
