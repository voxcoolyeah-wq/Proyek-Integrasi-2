import { useState } from 'react'
import { Link } from 'react-router-dom'
import './Public.css'
import { getCurrentUser, homePath } from '../api/store'
import CalmMindLogo from './CalmMindLogo'
import Icon from './Icon'
import Modal from './Modal'

// Bilah ungu di halaman umum. links: [{ to, label }].
// sos: tombol SOS menggantikan tombol Masuk/Daftar (halaman Masuk dan Daftar).
function PublicNav({ links, sos = false }) {
  const [open, setOpen] = useState(false)
  const [showSos, setShowSos] = useState(false)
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

      {!sos && (
        <Link to={user ? homePath(user.role) : '/login'} className="pub-nav-login">
          {user ? 'Dashboard' : 'Masuk/Daftar'}
        </Link>
      )}

      {sos && (
        <button type="button" className="pub-nav-sos" onClick={() => setShowSos(true)} aria-label="Bantuan darurat">
          <Icon name="sos" size={24} />
          <span>SOS</span>
        </button>
      )}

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

      {showSos && (
        <Modal eyebrow="Bantuan darurat" title="Butuh bantuan sekarang?" onClose={() => setShowSos(false)}>
          <p>
            Bila kamu berpikir untuk menyakiti diri sendiri atau sedang tidak aman, hubungi
            layanan krisis Kementerian Kesehatan. Kamu tidak harus menghadapinya sendiri.
          </p>
          <div className="pub-sos-actions">
            <a className="pm-btn pm-btn-primary" href="tel:119,8">Telepon 119, lalu tekan 8</a>
            <a className="pm-btn pm-btn-ghost" href="https://www.healing119.id" target="_blank" rel="noreferrer">
              Buka healing119.id
            </a>
          </div>
        </Modal>
      )}
    </header>
  )
}

export default PublicNav
