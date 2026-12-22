import { useState } from 'react'
import { Link } from 'react-router-dom'
import './Public.css'
import { getCurrentUser, homePath } from '../api/store'
import CalmMindLogo from './CalmMindLogo'
import Icon from './Icon'

// Bilah ungu di halaman umum. links: [{ to, label }].
function PublicNav({ links }) {
  const [open, setOpen] = useState(false)
  const user = getCurrentUser()

  return (
    <header className="pub-nav">
      <Link to="/" className="pub-nav-logo" aria-label="CalmMind beranda">
        <CalmMindLogo variant="stacked" size={58} />
      </Link>

      <nav id="pub-menu" className={open ? 'pub-nav-links open' : 'pub-nav-links'} aria-label="Menu utama">
        {links.map((link) => (
          <Link
            key={link.label}
            to={link.to}
            onClick={() => setOpen(false)}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <Link to={user ? homePath(user.role) : '/login'} className="pub-nav-login">
        {user ? 'Dashboard' : 'Masuk/Daftar'}
      </Link>

      <button
        type="button"
        className="pub-nav-toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="pub-menu"
        aria-label={open ? 'Tutup menu' : 'Buka menu'}
      >
        <Icon name={open ? 'close' : 'menu'} size={26} />
      </button>
    </header>
  )
}

export default PublicNav
