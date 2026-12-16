import { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { Card } from '../ui/Card';
import { KPI } from '../ui/KPI';
import { Chip } from '../ui/Chip';
import { LearnPanel } from '../ui/LearnPanel';
import { OfferedProducts } from '../ui/OfferedProducts';
import { SOLUTIONS } from '../../utils/constants';
import { calcRecommendation } from '../../utils/calculations';
import { fmtIDR, fmtPct } from '../../utils/formatters';

const TIMELINE = [
  {
    phase: '1. Assessment',
    duration: '2–3 minggu',
    activity: 'Technical assessment per unit, audit coverage, verifikasi baseline manfaat',
    output: 'Laporan assessment + baseline terverifikasi'
  },
  {
    phase: '2. Pilot',
    duration: '4–6 minggu',
    activity: 'Implementasi pada subset unit/area kritis',
    output: 'Data pilot + validasi improvement'
  },
  {
    phase: '3. Rollout',
    duration: '',
    activity: 'Instalasi/upgrade selektif, konfigurasi platform, geofence, report otomatis',
    output: 'Sistem penuh beroperasi'
  },
  {
    phase: '4. Stabilisasi',
    duration: 'berkelanjutan',
    activity: 'Preventive maintenance, review KPI bulanan, coaching pengguna',
    output: 'Success criteria tercapai'
  }
];

export function Recommendation() {
  const store = useStore();
  const r = useMemo(() => calcRecommendation(store), [store]);
  const solution = SOLUTIONS.find((x) => x.id === r.rec);
  const roi = r.roi;

  if (!solution) return null;
  const snap = r.snap[r.rec];

  return (
    <div>
      <p className="mb-4 max-w-[900px] text-[13px] text-ink-soft">
        Rekomendasi disusun dari hasil assessment, perbandingan opsi, dan kelayakan finansial. Jika investasi belum
        layak, rekomendasi yang jujur adalah <b className="text-heading">pilot project / assessment lanjutan / solusi
        bertahap</b> — bukan memaksa penjualan.
      </p>

      <OfferedProducts className="mb-4" />

      <article className="card border-t-4 border-t-gold">
        <header className="card-h">
          <h3>Recommended Solution — {solution.name}</h3>
          <Chip tone="gold">Rekomendasi</Chip>
          <span className="ml-auto text-2xs text-ink-muted">
            damage rate {Math.round(r.damageRate * 100)}% · kondisi {r.cond || 'belum diketahui'}
          </span>
        </header>

        <div className="card-b">
          <div className="mb-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <KPI
              label="Estimated Investment"
              value={fmtIDR(snap.oneTime)}
              sub={`one-time (profil Option ${r.rec})`}
              accent="gold"
            />
            <KPI label="Operational Cost" value={`${fmtIDR(snap.monthly)}/bln`} sub="recurring" />
            <KPI
              label="Expected Benefit"
              value={`${fmtIDR(r.benBase * solution.valueMult)}/bln`}
              sub={`${Math.round(solution.valueMult * 100)}% dari potensi penuh`}
              accent="teal"
            />
            <KPI
              label="Client ROI / Payback"
              value={
                <span className="text-[17px]">
                  {fmtPct(roi.roiPct, 0)} / {roi.payback ? `${roi.payback} bln` : `≥${roi.months} bln`}
                </span>
              }
              sub={`TCO ${fmtIDR(roi.tco)} · ${roi.months} bln`}
              accent={roi.roiPct >= 0 ? 'green' : 'red'}
            />
          </div>

          <h4 className="sec-title !mt-0 !text-[13.5px]">Reasoning</h4>
          <ul className="mb-3 ml-4 list-disc space-y-1 text-[13.5px] text-ink-soft">
            {r.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>

          {r.financialNote && (
            <div className={`banner ${r.financialNote === 'neg' ? 'banner-err' : 'banner-warn'}`}>
              <span>
                <b>Rekomendasi bertahap:</b>{' '}
                {r.financialNote === 'neg'
                  ? 'ROI simulasi negatif — lakukan technical assessment lebih dalam atau pilot project pada 10–15 unit sebelum komitmen penuh.'
                  : 'payback melebihi 18 bulan — pecah implementasi menjadi tahap-tahap untuk menurunkan investasi awal dan memvalidasi manfaat lebih awal.'}
              </span>
            </div>
          )}

          <h4 className="sec-title !text-[13.5px]">Main Risks</h4>
          <ul className="mb-3 ml-4 list-disc space-y-1 text-[13.5px] text-ink-soft">
            <li>
              <b className="text-heading">Verifikasi data:</b> baseline manfaat (downtime, BBM, ritase) masih
              Simulation Assumption — wajib assessment sebelum angka dipakai dalam kontrak.
            </li>
            {r.connBad && (
              <li>
                <b className="text-heading">Konektivitas:</b> blindspot/coverage terbatas — pilih perangkat store &amp;
                forward dan uji sebelum rollout penuh.
              </li>
            )}
            {solution.risk === 'high' && (
              <li>
                <b className="text-heading">Risiko migrasi:</b> deployment penuh berisiko downtime monitoring selama
                instalasi — jadwalkan bertahap per area/shift.
              </li>
            )}
            <li>
              <b className="text-heading">Adopsi pengguna:</b> manfaat operasional (idle, BBM, supervisi) butuh
              kebijakan &amp; disiplin — tanpa itu, improvement tidak terealisasi.
            </li>
          </ul>

          <h4 className="sec-title !text-[13.5px]">Implementation Timeline (indikatif)</h4>
          <div className="mb-4 overflow-x-auto">
            <table className="tbl min-w-[520px]">
              <thead>
                <tr>
                  <th>Fase</th>
                  <th>Durasi</th>
                  <th>Aktivitas</th>
                  <th>Output</th>
                </tr>
              </thead>
              <tbody>
                {TIMELINE.map((row) => (
                  <tr key={row.phase}>
                    <th className="!text-left font-bold text-heading">{row.phase}</th>
                    <td>
                      {row.duration ||
                        (r.rec === 'C' ? '8–12 minggu' : '4–8 minggu')}
                    </td>
                    <td>{row.activity}</td>
                    <td>{row.output}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h4 className="sec-title !text-[13.5px]">Required Resources</h4>
          <ul className="mb-3 ml-4 list-disc space-y-1 text-[13.5px] text-ink-soft">
            <li>Tim teknisi TOHO (instalasi &amp; penggantian unit) — estimasi 2–3 orang selama rollout.</li>
            <li>
              Tim proyek dari klien: fleet/ops manager sebagai PIC, akses ke data logistik &amp; BBM untuk baseline.
            </li>
            <li>Akses site untuk survey coverage &amp; uji coba perangkat.</li>
          </ul>

          <h4 className="sec-title !text-[13.5px]">Success Criteria (terukur)</h4>
          <ul className="ml-4 list-disc space-y-1 text-[13.5px] text-ink-soft">
            <li>Device uptime ≥ 95% (unit online &gt; 29 jam/hari) dalam 2 bulan pertama.</li>
            <li>
              Data delay &lt; 60 detik pada area ber-sinyal; kelengkapan track lintasan blindspot ≥ 95% (store &amp;
              forward).
            </li>
            <li>Rekonsiliasi ritase GPS vs tiket timbang ≥ 95%.</li>
            <li>Payback sesuai simulasi (baseline terverifikasi) — diukur ulang di bulan ke-3 dan ke-6.</li>
          </ul>
        </div>
      </article>

      <Card
        title="Bagaimana keputusan ini diambil"
        hint="transparansi rule engine — dapat dibantah dengan data lapangan"
      >
        <div className="grid gap-3 text-[13px] text-ink-soft sm:grid-cols-3">
          <div className="rounded-card border border-line p-3">
            <Chip tone="blue">Damage rate</Chip>
            <p className="mt-1.5">
              {Math.round(r.damageRate * 100)}% dari armada. Rule: &lt;15% → A, 15–50% → B, &gt;50% → C.
            </p>
          </div>
          <div className="rounded-card border border-line p-3">
            <Chip tone="blue">Kebutuhan fitur</Chip>
            <p className="mt-1.5">
              Person tracking {r.needPerson ? 'dibutuhkan' : 'tidak dibutuhkan'}, platform eksisting{' '}
              {r.platformPoor ? 'tidak memadai' : r.platformPart ? 'hanya sebagian memadai' : 'memadai'}.
            </p>
          </div>
          <div className="rounded-card border border-line p-3">
            <Chip tone="blue">Konektivitas</Chip>
            <p className="mt-1.5">
              {r.connBad
                ? 'Ada area terbatas — perlu store & forward / modul komunikasi.'
                : 'Coverage memadai untuk monitoring real-time.'}
            </p>
          </div>
        </div>
      </Card>

      <LearnPanel contentKey="recommendation" title="Business Recommendation" />
    </div>
  );
}
