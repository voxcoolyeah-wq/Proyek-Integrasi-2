
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import './MitraLayout.css'

function MitraLayout({ children }) {
  const navigate = useNavigate()

  useEffect(() => {
    const isLoggedIn =
      localStorage.getItem('calmmindUserLoggedIn') === 'true'
    const role = localStorage.getItem('calmmindUserRole')

    if (!isLoggedIn || role !== 'mitra') {
      navigate('/login', { replace: true })
    }
  }, [navigate])

  const name = localStorage.getItem('calmmindUserName') || 'Mitra CalmMind'
  const email = localStorage.getItem('calmmindUserEmail') || ''

  const handleLogout = () => {
    localStorage.removeItem('calmmindUserLoggedIn')
    localStorage.removeItem('calmmindUserRole')
    localStorage.removeItem('calmmindUserEmail')
    localStorage.removeItem('calmmindUserName')

    navigate('/login', { replace: true })
  }

  return (
    <div className="mitra-shell">
      <aside className="mitra-sidebar">
        <Link to="/" className="mitra-brand">
          <span className="mitra-brand-icon">C</span>
          <span className="mitra-brand-text">
            <strong>CalmMind</strong>
            <small>Portal Mitra</small>
          </span>
        </Link>

        <div className="mitra-sidebar-label">MENU MITRA</div>

        <nav className="mitra-nav">
          <NavLink
            to="/mitra/dashboard"
            end
            className={({ isActive }) =>
              `mitra-nav-link ${isActive ? 'active' : ''}`
            }
          >
            <span>▦</span>
            Dashboard
          </NavLink>

          <NavLink
            to="/mitra/konsultasi"
            className={({ isActive }) =>
              `mitra-nav-link ${isActive ? 'active' : ''}`
            }
          >
            <span>♡</span>
            Konsultasi
          </NavLink>

          <NavLink
            to="/mitra/jadwal"
            className={({ isActive }) =>
              `mitra-nav-link ${isActive ? 'active' : ''}`
            }
          >
            <span>▣</span>
            Jadwal Saya
          </NavLink>

          <NavLink
            to="/mitra/profile"
            className={({ isActive }) =>
              `mitra-nav-link ${isActive ? 'active' : ''}`
            }
          >
            <span>♙</span>
            Profil Mitra
          </NavLink>
        </nav>

        <div className="mitra-sidebar-bottom">
          <div className="mitra-profile-mini">
            <div className="mitra-avatar">
              {name.charAt(0).toUpperCase()}
            </div>

            <div className="mitra-profile-info">
              <strong>{name}</strong>
              <span>{email || 'Akun Mitra'}</span>
            </div>
          </div>

          <button
            type="button"
            className="mitra-logout"
            onClick={handleLogout}
          >
            <span>↪</span>
            Keluar
          </button>
        </div>
      </aside>

      <main className="mitra-main">
        {children || <Outlet />}
      </main>
    </div>
  )
}

export default MitraLayout