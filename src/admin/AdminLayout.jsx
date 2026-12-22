import { useEffect } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import './AdminDashboard.css'
import '../styles/Premium.css'
import CalmMindLogo from '../components/CalmMindLogo'
import { getCurrentUser, logout } from '../api/store'

const menuItems = [
  { path: '/admin/dashboard', icon: '▦', label: 'Dashboard' },
  { path: '/admin/users', icon: '♙', label: 'Manajemen Pengguna' },
  { path: '/admin/partners', icon: '✚', label: 'Manajemen Konselor' },
  { path: '/admin/konsultasi', icon: '☏', label: 'Manajemen Konsultasi' },
  { path: '/admin/instansi', icon: '▣', label: 'Program Instansi' },
  { path: '/admin/content', icon: '▤', label: 'Manajemen Konten' },
  { path: '/admin/community', icon: '♧', label: 'Moderasi Komunitas' },
  { path: '/admin/langganan', icon: '✦', label: 'Langganan & Layanan' },
  { path: '/admin/keuangan', icon: '▣', label: 'Manajemen Keuangan' },
  { path: '/admin/laporan', icon: '▥', label: 'Laporan & Statistik' },
  { path: '/admin/akun', icon: '⚙', label: 'Akun Admin' },
]

// Kerangka semua halaman Admin: sidebar, judul halaman, dan footer.
function AdminLayout({ title, breadcrumb = title, subtitle, footer = 'CalmMind', className = '', children }) {
  const navigate = useNavigate()
  const adminName = getCurrentUser()?.name || 'Administrator'

  useEffect(() => {
    if (localStorage.getItem('calmmindAdminLoggedIn') !== 'true') {
      navigate('/login', { replace: true })
    }
  }, [navigate])

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin/dashboard" className="admin-brand" aria-label="CalmMind Admin Panel">
          <CalmMindLogo size={40} subtitle="Admin Panel" />
        </Link>

        <div className="admin-menu-label">MENU UTAMA</div>

        <nav className="admin-nav">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            >
              <span>{item.icon}</span> {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">{adminName.charAt(0).toUpperCase()}</div>
            <div>
              <strong>{adminName}</strong>
              <small>Admin CalmMind</small>
            </div>
          </div>

          <button type="button" className="admin-logout" onClick={handleLogout}>
            <span>↪</span> Keluar
          </button>
        </div>
      </aside>

      <main className={`admin-main ${className}`}>
        <header className="admin-topbar">
          <div>
            <div className="admin-breadcrumb">CalmMind / {breadcrumb}</div>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>

          <div className="admin-topbar-badge">
            <span className="admin-online-dot" />
            Administrator
          </div>
        </header>

        {children}

        <footer className="admin-footer">
          © 2026 CalmMind Admin Panel
          <span>{footer}</span>
        </footer>
      </main>
    </div>
  )
}

export default AdminLayout
