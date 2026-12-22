import { useEffect, useRef } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { getCurrentUser, logout } from '../api/store'
import Avatar from './Avatar'
import CalmMindLogo from './CalmMindLogo'
import Icon from './Icon'
import '../styles/ui.css'
import './AppShell.css'

/**
 * Kerangka halaman User, Mitra, dan Admin sesuai desain Figma:
 * sidebar ungu, bilah akun di bawah menu, dan tombol keluar di kanan atas.
 * menu: [{ path, icon, label, highlight }]. icon: nama ikon dari Icon.jsx.
 */
function AppShell({ role, photo, menu, badge, badgeGold, accountPath, actions, className = '', children }) {
  const navigate = useNavigate()
  const user = getCurrentUser()
  const name = user?.name || localStorage.getItem('calmmindUserName') || 'CalmMind'

  // Font Mitra dan Admin berbeda, termasuk di jendela form yang tampil di luar kerangka ini.
  useEffect(() => {
    document.body.classList.toggle('cm-sans', role !== 'user')
    return () => document.body.classList.remove('cm-sans')
  }, [role])

  // Di layar kecil menu digeser menyamping, jadi menu yang aktif dibawa ke tengah.
  const navRef = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => {
    const nav = navRef.current
    const active = nav.querySelector('.active')
    if (active) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2
  }, [pathname])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className={`shell shell-${role}`}>
      <aside className="shell-sidebar">
        <Link to={menu[0].path} className="shell-brand">
          <CalmMindLogo variant="stacked" size={124} />
        </Link>

        <nav ref={navRef} className="shell-nav" aria-label="Menu utama">
          {menu.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={item.highlight ? 'shell-link highlight' : 'shell-link'}
            >
              <Icon name={item.icon} size={24} />
              <span>{item.label}</span>
            </NavLink>
          ))}
          <NavLink to={accountPath} className="shell-link shell-link-account">
            <Icon name="person" size={24} />
            <span>Akun</span>
          </NavLink>
        </nav>

        <Link to={accountPath} className="shell-account" aria-label={`Akun ${name}`}>
          <Avatar name={name} photo={photo || user?.photo} size={56} />
          <span>
            <small className={badgeGold ? 'gold' : ''}>{badge}</small>
            <strong>{name}</strong>
          </span>
        </Link>
      </aside>

      <main className="shell-main">
        <div className="shell-actions">
          {actions}
          <button type="button" className="shell-logout" onClick={handleLogout} aria-label="Keluar" title="Keluar">
            <Icon name="logout" size={22} />
          </button>
        </div>
        <div className={`shell-content ${className}`}>{children}</div>
      </main>
    </div>
  )
}

export default AppShell
