
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './AdminDashboard.css'

const stats = [
  {
    title: 'Total Pengguna',
    value: '248',
    detail: 'Data pengguna demo',
    icon: 'users',
    color: 'purple',
  },
  {
    title: 'Konselor Aktif',
    value: '12',
    detail: 'Data konselor demo',
    icon: 'stethoscope',
    color: 'green',
  },
  {
    title: 'Total Konsultasi',
    value: '86',
    detail: 'Data konsultasi demo',
    icon: 'messages',
    color: 'blue',
  },
  {
    title: 'Artikel Edukasi',
    value: '24',
    detail: 'Data artikel demo',
    icon: 'book',
    color: 'pink',
  },
]

const activities = [
  {
    title: 'Pengguna baru terdaftar',
    description: 'Pendaftaran akun pengguna',
    time: 'Hari ini',
    status: 'Pengguna',
  },
  {
    title: 'Data konselor diperbarui',
    description: 'Informasi profil konselor',
    time: 'Hari ini',
    status: 'Konselor',
  },
  {
    title: 'Artikel edukasi ditambahkan',
    description: 'Konten kesehatan mental',
    time: 'Kemarin',
    status: 'Konten',
  },
  {
    title: 'Konsultasi baru tercatat',
    description: 'Ringkasan aktivitas konsultasi',
    time: 'Kemarin',
    status: 'Konsultasi',
  },
]

function AdminDashboard() {
  const navigate = useNavigate()

  useEffect(() => {
    if (localStorage.getItem('calmmindAdminLoggedIn') !== 'true') {
      navigate('/login', { replace: true })
    }
  }, [navigate])

  function handleLogout() {
    localStorage.removeItem('calmmindAdminLoggedIn')
    navigate('/login', { replace: true })
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin/dashboard" className="admin-brand">
          <span className="admin-brand-icon">C</span>
          <span>
            <strong>CalmMind</strong>
            <small>Admin Panel</small>
          </span>
        </Link>

        <div className="admin-menu-label">MENU UTAMA</div>

        <nav className="admin-nav">
          <Link to="/admin/dashboard" className="admin-nav-link active">
            <span>▦</span> Dashboard
          </Link>

          <Link to="/admin/users" className="admin-nav-link">
            <span>♙</span> Manajemen Pengguna
          </Link>

          <Link to="/admin/partners" className="admin-nav-link">
            <span>✚</span> Manajemen Konselor
          </Link>

          <Link to="/admin/content" className="admin-nav-link">
            <span>▤</span> Manajemen Konten
          </Link>

          <Link to="/admin/langganan" className="admin-nav-link">

            <span>✦</span> Langganan & Layanan

          </Link>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <small>Admin CalmMind</small>
            </div>
          </div>

          <button
            type="button"
            className="admin-logout"
            onClick={handleLogout}
          >
            <span>↪</span> Keluar
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-breadcrumb">CalmMind / Dashboard</div>
            <h1>Dashboard Admin</h1>
            <p>Selamat datang kembali, Administrator!</p>
          </div>

          <div className="admin-topbar-badge">
            <span className="admin-online-dot" />
            Administrator
          </div>
        </header>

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
              <span className="admin-demo-label">Data demo</span>
            </div>

            <div className="admin-activity-list">
              {activities.map((activity, index) => (
                <div className="admin-activity-item" key={activity.title}>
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

        <footer className="admin-footer">
          © {new Date().getFullYear()} CalmMind Admin Panel
          <span>Calmmind</span>
        </footer>
      </main>
    </div>
  )
}

export default AdminDashboard