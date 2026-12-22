import { Link } from 'react-router-dom'
import '../Auth.css'
import CalmMindLogo from './CalmMindLogo'
import SosButton from './SosButton'

/**
 * Kerangka halaman Masuk, Daftar, dan Lupa Password: panel ungu dan panel formulir.
 * welcome: isi panel ungu { eyebrow, title: [baris1, baris2], text, points, quote, footer }.
 */
function AuthLayout({ welcome, eyebrow, title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-shape auth-shape-one" />
      <div className="auth-shape auth-shape-two" />

      <div className="auth-container">
        <aside className="auth-left">
          <Link to="/" className="auth-brand" aria-label="CalmMind beranda">
            <CalmMindLogo size={42} tone="light" />
          </Link>

          <div className="auth-left-content">
            <span className="auth-eyebrow">{welcome.eyebrow}</span>
            <p className="auth-welcome">
              {welcome.title[0]}
              <br />
              <span>{welcome.title[1]}</span>
            </p>
            <p>{welcome.text}</p>

            {welcome.points && (
              <ul className="auth-benefits">
                {welcome.points.map(([mark, text]) => (
                  <li key={text}><span aria-hidden="true">{mark}</span>{text}</li>
                ))}
              </ul>
            )}

            {welcome.quote && (
              <div className="auth-quote">
                <span className="auth-quote-icon" aria-hidden="true">“</span>
                <p>{welcome.quote}</p>
                <small>A gentle reminder from CalmMind</small>
              </div>
            )}
          </div>

          <div className="auth-left-footer">
            {welcome.footer || 'Your safe space to grow and heal.'}
          </div>
        </aside>

        <main className="auth-right">
          <SosButton />
          <div className="auth-form-wrapper">
            <Link to="/" className="auth-brand auth-mobile-brand" aria-label="CalmMind beranda">
              <CalmMindLogo size={40} />
            </Link>

            <div className="auth-heading">
              <span className="auth-eyebrow">{eyebrow}</span>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>

            {children}

            <Link to="/" className="auth-back-home">← Kembali ke Beranda</Link>
          </div>
        </main>
      </div>
    </div>
  )
}

export default AuthLayout
