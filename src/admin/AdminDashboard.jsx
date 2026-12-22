import { Link } from 'react-router-dom'
import AdminLayout from './AdminLayout'
import { useList, useRefresh } from '../api/useList'

const formatDay = (value) =>
  new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

function AdminDashboard() {
  const users = useList('users')
  const partners = useList('partners')
  const consultations = useList('consultations')
  const articles = useList('articles')
  const subscriptions = useList('subscriptions')
  const reports = useList('communityReports')
  useRefresh('users,partners,consultations,articles,subscriptions,communityReports')

  const activePartners = partners.filter((item) => item.status === 'Aktif').length
  const waiting = consultations.filter((item) => item.status === 'Menunggu Konfirmasi').length
  const published = articles.filter((item) => item.status === 'Terbit').length

  const stats = [
    {
      title: 'Total Pengguna',
      value: users.length,
      detail: `${users.filter((item) => item.status === 'Aktif').length} akun aktif`,
      icon: 'users',
      color: 'purple',
    },
    {
      title: 'Konselor Aktif',
      value: activePartners,
      detail: `Dari ${partners.length} konselor`,
      icon: 'stethoscope',
      color: 'green',
    },
    {
      title: 'Total Konsultasi',
      value: consultations.length,
      detail: `${waiting} menunggu konfirmasi`,
      icon: 'messages',
      color: 'blue',
    },
    {
      title: 'Artikel Edukasi',
      value: articles.length,
      detail: `${published} sudah terbit`,
      icon: 'book',
      color: 'pink',
    },
  ]

  // Aktivitas terbaru digabung dari data yang punya waktu pembuatan.
  const activities = [
    ...users.map((item) => ({ id: `u-${item.id}`, at: item.createdAt, title: 'Pengguna baru terdaftar', description: item.name, status: 'Pengguna' })),
    ...consultations.map((item) => ({ id: `k-${item.id}`, at: item.createdAt, title: 'Pengajuan konsultasi', description: `${item.userName} dengan ${item.counselorName}`, status: 'Konsultasi' })),
    ...subscriptions.map((item) => ({ id: `s-${item.id}`, at: item.createdAt, title: 'Langganan baru', description: `${item.userName}, ${item.planName}`, status: 'Langganan' })),
    ...reports.map((item) => ({ id: `r-${item.id}`, at: item.createdAt, title: 'Laporan komunitas', description: item.reason, status: 'Komunitas' })),
  ]
    .filter((item) => item.at)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 4)
    .map((item) => ({ ...item, time: formatDay(item.at) }))

  return (
    <AdminLayout
      title="Dashboard Admin"
      breadcrumb="Dashboard"
      subtitle="Selamat datang kembali, Administrator!"
    >
        <section className="admin-welcome">
          <div>
            <span className="admin-welcome-eyebrow">CALMMIND MANAGEMENT</span>
            <h2>Kelola CalmMind dengan lebih mudah.</h2>
            <p>
              Pantau ringkasan platform dan akses menu pengelolaan
              dari satu tempat.
            </p>
          </div>
          <div className="admin-welcome-decoration">♡</div>
        </section>

        <section className="admin-stats-grid">
          {stats.map((stat) => (
            <article className="admin-stat-card" key={stat.title}>
              <div className={`admin-stat-icon ${stat.color}`}>
                {stat.icon === 'users' && '♙'}
                {stat.icon === 'stethoscope' && '✚'}
                {stat.icon === 'messages' && '▤'}
                {stat.icon === 'book' && '▧'}
              </div>
              <p>{stat.title}</p>
              <h3>{stat.value}</h3>
              <span>{stat.detail}</span>
            </article>
          ))}
        </section>

        <section className="admin-content-grid">
          <article className="admin-panel admin-activity-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Aktivitas Terbaru</h2>
                <p>Ringkasan aktivitas platform</p>
              </div>
              
            </div>

            <div className="admin-activity-list">
              {activities.map((activity, index) => (
                <div className="admin-activity-item" key={activity.id}>
                  <div className={`admin-activity-marker marker-${index + 1}`}>
                    {index + 1}
                  </div>
                  <div className="admin-activity-description">
                    <strong>{activity.title}</strong>
                    <p>{activity.description}</p>
                  </div>
                  <div className="admin-activity-meta">
                    <span>{activity.time}</span>
                    <small>{activity.status}</small>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="admin-panel admin-quick-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Akses Cepat</h2>
                <p>Pilih menu pengelolaan</p>
              </div>
            </div>

            <Link to="/admin/users" className="admin-quick-link">
              <span className="quick-icon quick-purple">♙</span>
              <span>
                <strong>Data Pengguna</strong>
                <small>Kelola akun pengguna</small>
              </span>
              <span className="quick-arrow">→</span>
            </Link>

            <Link to="/admin/partners" className="admin-quick-link">
              <span className="quick-icon quick-green">✚</span>
              <span>
                <strong>Data Konselor</strong>
                <small>Kelola mitra konselor</small>
              </span>
              <span className="quick-arrow">→</span>
            </Link>

            <Link to="/admin/langganan" className="admin-quick-link">
              <span className="quick-icon quick-purple">✦</span>
              <span>
                <strong>Langganan & Layanan</strong>
                <small>Kelola paket dan Konsultasi Khusus</small>
              </span>
              <span className="quick-arrow">→</span>
            </Link>

            <Link to="/admin/konsultasi" className="admin-quick-link">
              <span className="quick-icon quick-green">☏</span>
              <span>
                <strong>Data Konsultasi</strong>
                <small>Kelola jadwal dan status sesi</small>
              </span>
              <span className="quick-arrow">→</span>
            </Link>

            <Link to="/admin/community" className="admin-quick-link">
              <span className="quick-icon quick-pink">♧</span>
              <span>
                <strong>Moderasi Komunitas</strong>
                <small>Tinjau laporan dan postingan</small>
              </span>
              <span className="quick-arrow">→</span>
            </Link>

            <Link to="/admin/content" className="admin-quick-link">
              <span className="quick-icon quick-pink">▤</span>
              <span>
                <strong>Konten Edukasi</strong>
                <small>Kelola artikel CalmMind</small>
              </span>
              <span className="quick-arrow">→</span>
            </Link>
          </article>
        </section>
    </AdminLayout>
  )
}

export default AdminDashboard
