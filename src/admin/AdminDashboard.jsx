import { Link } from 'react-router-dom'
import AdminLayout from './AdminLayout'
import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import { updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { BarList, TrendChart } from '../finance/FinanceCharts'
import { chartMonths, currentMonth, periodLabel, toDay } from '../finance/financeSummary'
import '../finance/Finance.css'

const formatDay = (value) =>
  new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

const STATUSES = ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Selesai', 'Dibatalkan', 'Ditolak']

const LINKS = [
  { to: '/admin/users', icon: 'person', label: 'Data Pengguna' },
  { to: '/admin/konsultasi', icon: 'chart', label: 'Konsultasi' },
  { to: '/admin/langganan', icon: 'crown', label: 'Langganan' },
  { to: '/admin/content', icon: 'article', label: 'Konten Edukasi' },
  { to: '/admin/community', icon: 'people', label: 'Moderasi' },
  { to: '/admin/laporan', icon: 'report', label: 'Laporan' },
]

function AdminDashboard() {
  const users = useList('users')
  const partners = useList('partners')
  const consultations = useList('consultations')
  const articles = useList('articles')
  const subscriptions = useList('subscriptions')
  const reports = useList('communityReports')
  useRefresh('users,partners,consultations,articles,subscriptions,communityReports')

  const inactivePartners = partners.filter((item) => item.status !== 'Aktif')
  const waiting = consultations.filter((item) => item.status === 'Menunggu Konfirmasi').length
  const published = articles.filter((item) => item.status === 'Terbit').length

  const stats = [
    ['people', 'Total Pengguna', users.length, `${users.filter((item) => item.status === 'Aktif').length} akun aktif`],
    ['doctor', 'Konselor Aktif', partners.length - inactivePartners.length, `Dari ${partners.length} konselor`],
    ['calendar', 'Total Konsultasi', consultations.length, `${waiting} menunggu konfirmasi`],
    ['article', 'Artikel Edukasi', articles.length, `${published} sudah terbit`],
  ]

  const createdIn = (list, month) =>
    list.filter((item) => item.createdAt && toDay(item.createdAt).startsWith(month)).length
  const months = chartMonths(currentMonth()).map((month) => ({
    month,
    label: periodLabel(month, 'short').split(' ')[0],
    title: periodLabel(month),
    users: createdIn(users, month),
    consultations: createdIn(consultations, month),
  }))
  const mostUsers = Math.max(...months.map((item) => item.users), 1)

  // Aktivitas terbaru digabung dari data yang punya waktu pembuatan.
  const activities = [
    ...users.map((item) => ({ id: `u-${item.id}`, at: item.createdAt, icon: 'person', title: 'Pengguna baru terdaftar', description: item.name })),
    ...consultations.map((item) => ({ id: `k-${item.id}`, at: item.createdAt, icon: 'calendar', title: 'Pengajuan konsultasi', description: `${item.userName} dengan ${item.counselorName}` })),
    ...subscriptions.map((item) => ({ id: `s-${item.id}`, at: item.createdAt, icon: 'crown', title: 'Langganan baru', description: `${item.userName}, ${item.planName}` })),
    ...reports.map((item) => ({ id: `r-${item.id}`, at: item.createdAt, icon: 'flag', title: 'Laporan komunitas', description: item.reason })),
  ]
    .filter((item) => item.at)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 4)

  return (
    <AdminLayout title="Dashboard Overview" subtitle="Selamat datang kembali. Berikut ringkasan platform CalmMind.">
      <section className="admin-stats-grid">
        {stats.map(([icon, title, value, detail]) => (
          <article className="admin-stat-card" key={title}>
            <Icon name={icon} />
            <p>{title}</p>
            <h3>{value}</h3>
            <span>{detail}</span>
          </article>
        ))}
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Pertumbuhan Pengguna</h2>
            <p>Pengguna baru per bulan, 6 bulan terakhir</p>
          </div>
        </div>
        <ul className="admin-bars">
          {months.map((item) => (
            <li key={item.month} aria-label={`${item.title}: ${item.users} pengguna baru`}>
              <strong>{item.users}</strong>
              <i style={{ height: `${(item.users / mostUsers) * 100}%` }} />
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="admin-columns">
        <section className="admin-panel">
          <div className="admin-panel-heading"><h2>Aktivitas Terbaru</h2></div>
          {activities.length === 0 && <div className="pm-empty">Belum ada aktivitas.</div>}
          <ul className="admin-list">
            {activities.map((item) => (
              <li key={item.id}>
                <span className="admin-list-icon"><Icon name={item.icon} size={20} /></span>
                <div><strong>{item.title}</strong><small>{item.description}</small></div>
                <time>{formatDay(item.at)}</time>
              </li>
            ))}
          </ul>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-heading">
            <h2>Verifikasi Konselor</h2>
            <Link to="/admin/partners" className="ui-link">Lihat Semua</Link>
          </div>
          {inactivePartners.length === 0 && <div className="pm-empty">Tidak ada konselor yang menunggu verifikasi.</div>}
          <ul className="admin-list">
            {inactivePartners.slice(0, 4).map((item) => (
              <li key={item.id}>
                <Avatar name={item.name} photo={item.photo} size={40} />
                <div><strong>{item.name}</strong><small>{item.specialization || item.email}</small></div>
                <button type="button" className="pm-btn pm-btn-primary pm-btn-sm" onClick={() => updateItem('partners', item.id, { status: 'Aktif' })}>Aktifkan</button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="admin-columns">
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div><h2>Analitik Konsultasi</h2><p>Pengajuan per bulan</p></div>
          </div>
          <TrendChart
            label="Pengajuan konsultasi per bulan"
            whole
            format={String}
            points={months.map((item) => ({ label: item.label, title: item.title, values: [item.consultations] }))}
            series={[{ name: 'Konsultasi', color: '#5f5585' }]}
          />
        </section>
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div><h2>Status Sesi</h2><p>Semua konsultasi yang tercatat</p></div>
          </div>
          <BarList
            items={STATUSES.map((status) => ({ label: status, value: consultations.filter((item) => item.status === status).length }))}
            format={(value) => `${value} sesi`}
            empty="Belum ada konsultasi."
          />
        </section>
      </div>

      <section className="admin-panel">
        <div className="admin-panel-heading"><h2>Akses Cepat</h2></div>
        <div className="admin-links">
          {LINKS.map((item) => (
            <Link key={item.to} to={item.to}><Icon name={item.icon} size={24} />{item.label}</Link>
          ))}
        </div>
      </section>
    </AdminLayout>
  )
}

export default AdminDashboard
