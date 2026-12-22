import { useNavigate } from 'react-router-dom'
import '../Auth.css'
import Icon from './Icon'
import PublicNav from './PublicNav'

const LINKS = [
  { to: '/tentang', label: 'About Us' },
  { to: '/#edukasi', label: 'Edukasi' },
  { to: '/#komunitas', label: 'Komunitas' },
]

// Kerangka halaman Masuk, Daftar, dan Lupa Password: bilah ungu dan satu kartu putih.
function AuthLayout({ title, subtitle, icon, backTo = '/', children }) {
  const navigate = useNavigate()

  return (
    <div className="auth-page">
      <PublicNav links={LINKS} sos />
      <main className="auth-card">
        <button type="button" className="auth-back" onClick={() => navigate(backTo)} aria-label="Kembali">
          <Icon name="arrowLeft" size={26} />
        </button>
        {icon && <div className="auth-card-icon"><Icon name={icon} size={40} /></div>}
        <h1>{title}</h1>
        {subtitle && <p className="auth-subtitle">{subtitle}</p>}
        {children}
      </main>
    </div>
  )
}

export default AuthLayout
