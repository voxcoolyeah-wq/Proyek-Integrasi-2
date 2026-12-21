
import { NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import './UserLayout.css'

function UserLayout({ children }) {
  const navigate = useNavigate()
  const [userName, setUserName] = useState('Pengguna CalmMind')
  const [userEmail, setUserEmail] = useState('')

  useEffect(() => {
    const isLoggedIn = localStorage.getItem('calmmindUserLoggedIn')
    const role = localStorage.getItem('calmmindUserRole')

    if (isLoggedIn !== 'true' || role !== 'user') {
      navigate('/login')
      return
    }

    setUserName(
      localStorage.getItem('calmmindUserName') || 'Pengguna CalmMind'
    )
    setUserEmail(localStorage.getItem('calmmindUserEmail') || '')
  }, [navigate])

  const handleLogout = () => {
    localStorage.removeItem('calmmindUserLoggedIn')
    localStorage.removeItem('calmmindUserRole')
    localStorage.removeItem('calmmindUserEmail')
    localStorage.removeItem('calmmindUserName')
    navigate('/login')
  }

  const menuItems = [
    { path: '/dashboard', icon: '⌂', label: 'Dashboard' },
    { path: '/mood-tracker', icon: '♡', label: 'Mood Tracker' },
    { path: '/self-assessment', icon: '☑', label: 'Self Assessment' },
    { path: '/konsultasi', icon: '☏', label: 'Konsultasi' },
    { path: '/konsultasi-khusus', icon: '✚', label: 'Konsultasi Khusus' },
    { path: '/artikel', icon: '▤', label: 'Artikel & Edukasi' },
    { path: '/community', icon: '♧', label: 'Community Support' },
    { path: '/berlangganan', icon: '✦', label: 'Berlangganan' },
    { path: '/profile', icon: '♙', label: 'Profil Saya' },
  ]

  return (
    <div className="user-layout">
      <aside className="user-sidebar">
        <div className="user-brand">
          <div className="user-brand-icon">C</div>
          <div>
            <h2>CalmMind</h2>
            <span>Mindful Living</span>
          </div>
        </div>

        <div className="user-menu-label">MENU UTAMA</div>

        <nav className="user-navigation">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                isActive ? 'user-nav-link active' : 'user-nav-link'
              }
            >
              <span className="user-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="user-sidebar-bottom">
          <div className="user-help-card">
            <div className="user-help-icon">♡</div>
            <strong>Butuh bantuan?</strong>
            <p>Jangan ragu untuk mencari dukungan.</p>
            <button onClick={() => navigate('/konsultasi')}>
              Hubungi Konselor
            </button>
          </div>

          <button className="user-logout-button" onClick={handleLogout}>
            <span>↪</span> Keluar
          </button>
        </div>
      </aside>

      <main className="user-main">
        <header className="user-topbar">
          <div>
            <span className="user-topbar-caption">CALMMIND USER SPACE</span>
            <p>Ruang aman untuk memahami dirimu.</p>
          </div>

          <div className="user-account">
            <div className="user-avatar">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="user-account-info">
              <strong>{userName}</strong>
              <span>{userEmail}</span>
            </div>
          </div>
        </header>

        <section className="user-page-content">
          {children}
        </section>
      </main>
    </div>
  )
}

export default UserLayout
