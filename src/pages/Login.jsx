import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import '../Auth.css'
import './Login.css'
import { isValidEmail } from '../utils/validation'
import { afterLogin, authLink, getNext } from '../api/guest'
import { login } from '../api/store'
import CalmMindLogo from '../components/CalmMindLogo'
import GoogleLogin from '../components/GoogleLogin'
import Icon from '../components/Icon'

// Satu halaman masuk untuk User, Mitra, dan Admin.
// Peran dibaca dari akun di database, jadi tidak perlu dipilih di sini.
function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = getNext(params)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Email dan password wajib diisi.')
      return
    }

    if (!isValidEmail(email)) {
      setError('Format email belum benar, contoh: nama@email.com.')
      return
    }

    setLoading(true)

    try {
      // Cek email dan password ke server (tabel users di MySQL),
      // lalu buka halaman sesuai peran akun.
      const account = await login(email.toLowerCase().trim(), password)
      navigate(afterLogin(account.role, next))
    } catch (loginError) {
      setError(loginError.message)
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-shape login-shape-one" />
      <div className="login-shape login-shape-two" />

      <div className="login-container">
        <aside className="login-left">
          <Link to="/" className="login-brand" aria-label="CalmMind beranda">
            <CalmMindLogo size={42} tone="light" />
          </Link>

          <div className="login-left-content">
            <span className="login-eyebrow">WELCOME BACK</span>
            <p className="login-welcome">
              Selamat Datang
              <br />
              <span>kembali.</span>
            </p>
            <p>
              Setiap langkah kecil untuk memahami dirimu adalah langkah menuju
              kehidupan yang lebih baik. Mari lanjutkan perjalanan kesehatan
              mentalmu bersama CalmMind.
            </p>

            <div className="login-quote">
              <span className="login-quote-icon" aria-hidden="true">“</span>
              <p>
                Tidak apa-apa untuk beristirahat. Kamu tidak harus menyelesaikan
                semuanya hari ini.
              </p>
              <small>A gentle reminder from CalmMind</small>
            </div>
          </div>

          <div className="login-left-footer">Your safe space to grow and heal.</div>
        </aside>

        <main className="login-right">
          <div className="login-form-wrapper">
            <Link to="/" className="login-brand login-mobile-brand" aria-label="CalmMind beranda">
              <CalmMindLogo size={40} />
            </Link>

            <div className="login-heading">
              <span className="login-eyebrow">YOUR JOURNEY CONTINUES</span>
              <h1>Masuk ke CalmMind</h1>
              <p>Masukkan email dan password untuk mengakses akunmu.</p>
            </div>

            <form onSubmit={handleSubmit} className="login-form" noValidate>
              {error && <div className="auth-error" role="alert"><span>!</span>{error}</div>}

              <div className="login-field">
                <label htmlFor="login-email">Alamat Email</label>
                <div className="login-input">
                  <Icon name="mail" size={18} />
                  <input
                    id="login-email"
                    type="email"
                    placeholder="nama@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="login-field">
                <label htmlFor="login-password">Password</label>
                <div className="login-input">
                  <Icon name="lock" size={18} />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="login-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showPassword ? 'Sembunyikan' : 'Lihat'}
                  </button>
                </div>
                <Link to="/forgot-password" className="login-forgot">Lupa password?</Link>
              </div>

              <button type="submit" className="login-submit" disabled={loading}>
                {loading ? 'Memproses...' : 'Masuk ke Akun'}
                <span aria-hidden="true">→</span>
              </button>
            </form>

            <div className="login-divider"><span>atau</span></div>
            <GoogleLogin />

            <p className="login-switch">
              Belum memiliki akun?{' '}
              <Link to={authLink('/register', next, params.get('role'))}>Daftar sekarang</Link>
            </p>

            <div className="login-security">
              <span aria-hidden="true">♡</span>
              Privasi dan kenyamananmu adalah prioritas kami.
            </div>

            <Link to="/" className="login-back-home">← Kembali ke Beranda</Link>
          </div>
        </main>
      </div>
    </div>
  )
}

export default Login
