import { useState } from 'react'
import AdminLayout from './AdminLayout'
import { useList, useRefresh } from '../api/useList'
import { formatRupiah } from '../utils/subscriptionData'
import { useFinance } from '../finance/useFinance'
import { BarList, Donut, TrendChart } from '../finance/FinanceCharts'
import { FinanceStatus, PeriodSelect } from '../finance/FinanceParts'
import { chartMonths, currentMonth, incomeStreams, periodLabel, summarize, toDay } from '../finance/financeSummary'
import '../finance/Finance.css'

function countBy(list, key) {
  const totals = {}
  list.forEach((item) => {
    const label = item[key] || 'Lainnya'
    totals[label] = (totals[label] || 0) + 1
  })
  return Object.entries(totals)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
}

function AdminReports() {
  const { data, error, reload } = useFinance()
  const users = useList('users')
  const partners = useList('partners')
  const consultations = useList('consultations')
  const articles = useList('articles')
  useRefresh('users,partners,consultations,articles')

  const [period, setPeriod] = useState(currentMonth)
  const [ranking, setRanking] = useState('Konselor')

  const layout = (children) => (
    <AdminLayout title="Laporan & Statistik" subtitle="Ringkasan pertumbuhan, layanan, dan pendapatan CalmMind.">
      {children}
    </AdminLayout>
  )

  if (!data) return layout(<FinanceStatus error={error} onRetry={reload} />)

  const summary = summarize(data, period)
  const createdIn = (list, prefix) => list.filter((item) => item.createdAt && toDay(item.createdAt).startsWith(prefix))
  const sessions = consultations.filter((item) => item.date.startsWith(period))
  const done = sessions.filter((item) => item.status === 'Selesai')
  const activeUsers = users.filter((item) => item.status === 'Aktif').length
  const newUsers = createdIn(users, period).length
  const activePartners = partners.filter((item) => item.status === 'Aktif')

  const ratings = activePartners.map((item) => Number.parseFloat(item.rating)).filter((value) => value > 0)
  const rating = ratings.length
    ? (ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    : '-'

  const growth = chartMonths(period).map((month) => ({
    label: periodLabel(month, 'short').split(' ')[0],
    title: periodLabel(month),
    values: [createdIn(users, month).length, createdIn(consultations, month).length],
  }))

  const topCounselors = countBy(done, 'counselorEmail').slice(0, 5).map(({ label, value }) => {
    const partner = partners.find((item) => item.email === label)
    return {
      id: label,
      name: partner?.name || done.find((item) => item.counselorEmail === label).counselorName,
      note: partner ? [partner.specialization, partner.rating && `★ ${partner.rating}`].filter(Boolean).join(' · ') : '',
      value: `${value} sesi`,
    }
  })
  const topArticles = data.articleSaves.slice(0, 5).flatMap(({ id, count }) => {
    const article = articles.find((item) => String(item.id) === String(id))
    return article ? [{ id, name: article.title, note: article.category, value: `${count} simpan` }] : []
  })
  const ranked = ranking === 'Konselor' ? topCounselors : topArticles

  return layout(
    <>
      <div className="fin-toolbar">
        <PeriodSelect value={period} onChange={setPeriod} />
      </div>

      <section className="fin-tiles">
        <article className="fin-tile">
          <p>Pengguna Aktif</p>
          <strong>{activeUsers}</strong>
          <small>{newUsers} pengguna baru di periode ini</small>
        </article>
        <article className="fin-tile">
          <p>Mitra Aktif</p>
          <strong>{activePartners.length}</strong>
          <small>Dari {partners.length} mitra terdaftar</small>
        </article>
        <article className="fin-tile">
          <p>Pendapatan</p>
          <strong>{formatRupiah(summary.actual.income)}</strong>
          <small>Laba bersih {formatRupiah(summary.actual.profit)}</small>
        </article>
        <article className="fin-tile">
          <p>Tingkat Kepuasan</p>
          <strong>{rating} ★</strong>
          <small>Rata-rata rating {ratings.length} konselor aktif</small>
        </article>
      </section>

      <div className="fin-grid-2">
        <section className="fin-panel">
          <header>
            <div>
              <h2>Grafik Pertumbuhan</h2>
              <p>Pengguna baru dan pengajuan konsultasi per bulan</p>
            </div>
          </header>
          <TrendChart
            label="Pengguna baru dan konsultasi per bulan"
            whole
            format={String}
            points={growth}
            series={[
              { name: 'Pengguna baru', color: '#704593' },
              { name: 'Konsultasi', color: '#d9822b' },
            ]}
          />
        </section>
        <section className="fin-panel">
          <header>
            <div>
              <h2>Aliran Pendapatan</h2>
              <p>{periodLabel(period)}</p>
            </div>
          </header>
          <Donut label="Pembagian pendapatan per sumber" items={incomeStreams(summary)} empty="Belum ada pendapatan di periode ini." />
        </section>
      </div>

      <div className="fin-grid-2 even">
        <section className="fin-panel">
          <header>
            <div>
              <h2>Beban Konsultasi</h2>
              <p>{sessions.length} sesi dijadwalkan, {done.length} selesai</p>
            </div>
          </header>
          <BarList
            items={countBy(sessions.filter((item) => !['Ditolak', 'Dibatalkan'].includes(item.status)), 'specialty').slice(0, 6)}
            format={(value) => `${value} sesi`}
            empty="Belum ada sesi di periode ini."
          />
        </section>
        <section className="fin-panel">
          <header>
            <div>
              <h2>{ranking} Teratas</h2>
              <p>{ranking === 'Konselor' ? `Sesi selesai, ${periodLabel(period)}` : 'Paling banyak disimpan pengguna, sepanjang waktu'}</p>
            </div>
            <div className="fin-tabs">
              {['Konselor', 'Artikel'].map((name) => (
                <button key={name} type="button" aria-pressed={ranking === name} onClick={() => setRanking(name)}>{name}</button>
              ))}
            </div>
          </header>
          {ranked.length === 0 ? (
            <div className="pm-empty">{ranking === 'Konselor' ? 'Belum ada sesi selesai di periode ini.' : 'Belum ada artikel yang disimpan pengguna.'}</div>
          ) : (
            <ul className="fin-ranking">
              {ranked.map((item) => (
                <li key={item.id}>
                  <span>{item.name}<small>{item.note}</small></span>
                  <strong>{item.value}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

export default AdminReports
