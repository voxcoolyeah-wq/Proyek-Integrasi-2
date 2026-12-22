import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import './Admin.css'
import '../styles/Premium.css'
import AppShell from '../components/AppShell'

const menuItems = [
  { path: '/admin/dashboard', icon: 'home', label: 'Dashboard' },
  { path: '/admin/users', icon: 'person', label: 'Manajemen User' },
  { path: '/admin/partners', icon: 'doctor', label: 'Manajemen Konselor' },
  { path: '/admin/konsultasi', icon: 'chart', label: 'Manajemen Konsultasi' },
  { path: '/admin/instansi', icon: 'briefcase', label: 'Program Instansi' },
  { path: '/admin/langganan', icon: 'crown', label: 'Langganan & Layanan' },
  { path: '/admin/content', icon: 'article', label: 'Manajemen Konten' },
  { path: '/admin/community', icon: 'people', label: 'Moderasi Komunitas' },
  { path: '/admin/keuangan', icon: 'wallet', label: 'Manajemen Keuangan' },
  { path: '/admin/laporan', icon: 'report', label: 'Laporan & Statistik' },
  { path: '/admin/akun', icon: 'settings', label: 'Akun Admin' },
]

// Kerangka semua halaman Admin: sidebar, judul halaman, dan footer.
function AdminLayout({ title, subtitle, className = '', children }) {
  const navigate = useNavigate()

  useEffect(() => {
    if (localStorage.getItem('calmmindAdminLoggedIn') !== 'true') {
      navigate('/login', { replace: true })
    }
  }, [navigate])

  return (
    <AppShell role="admin" menu={menuItems} badge="Admin" accountPath="/admin/akun" className={`admin-main ${className}`}>
      <header className="admin-topbar">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </header>

      {children}

      <footer className="admin-footer">
        <strong>CALM MIND</strong>
        <span>© {new Date().getFullYear()} Calm Mind Platform. All rights reserved.</span>
      </footer>
    </AppShell>
  )
}

export default AdminLayout
