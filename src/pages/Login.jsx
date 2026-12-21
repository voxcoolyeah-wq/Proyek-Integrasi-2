
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import '../Auth.css'
import { isValidEmail } from '../utils/validation'
import CalmMindLogo from '../components/CalmMindLogo'

function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = (e) => {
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

    // Akun Admin untuk keperluan pengujian frontend
    const adminAccount = {
      email: 'admin@calmmind.com',
      password: 'Admin123!',
      role: 'admin',
    }

    // Cek akun Admin
    if (
      email.toLowerCase().trim() === adminAccount.email &&
      password === adminAccount.password
    ) {
      localStorage.setItem('calmmindAdminLoggedIn', 'true')
      localStorage.setItem('calmmindUserRole', 'admin')
      localStorage.setItem('calmmindUserEmail', adminAccount.email)

      navigate('/admin/dashboard')
      return
    }

    // Ambil akun User dan Mitra yang sudah terdaftar
    const registeredAccounts = JSON.parse(
      localStorage.getItem('calmmindAccounts') || '[]'
    )

    const account = registeredAccounts.find(
      (item) =>
        item.email.toLowerCase() === email.toLowerCase().trim() &&
        item.password === password
    )

    if (!account) {
      setError('Email atau password tidak sesuai. Silakan periksa kembali.')
      setLoading(false)
      return
    }

    // Simpan status login dan role
    localStorage.setItem('calmmindUserLoggedIn', 'true')
    localStorage.setItem('calmmindUserRole', account.role)
    localStorage.setItem('calmmindUserEmail', account.email)
    localStorage.setItem('calmmindUserName', account.name)

    // Arahkan sesuai role akun
    if (account.role === 'mitra') {
      navigate('/mitra/dashboard')
    } else {
      navigate('/dashboard')
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-background-shape auth-shape-one"></div>
      <div className="auth-background-shape auth-shape-two"></div>

      <div className="auth-container">
        <div className="auth-left">
          <Link to="/" className="auth-brand" aria-label="CalmMind beranda">
            <CalmMindLogo size={42} tone="light" />
          </Link>

          <div className="auth-left-content">
            <span className="auth-eyebrow">WELCOME BACK</span>

            <h1>
              Selamat Datang
              <br />
              <span>kembali.</span>
            </h1>

            <p>
              Setiap langkah kecil untuk memahami dirimu adalah langkah
              menuju kehidupan yang lebih baik. Mari lanjutkan perjalanan
              kesehatan mentalmu bersama CalmMind.
            </p>

            <div className="auth-quote">
              <span className="auth-quote-icon">“</span>
              <p>
                Tidak apa-apa untuk beristirahat. Kamu tidak harus
                menyelesaikan semuanya hari ini.
              </p>
              <span className="auth-quote-label">A gentle reminder from CalmMind</span>
            </div>
          </div>

          <div className="auth-left-footer">
            Your safe space to grow and heal.
          </div>
        </div>

        <div className="auth-right">
          <div className="auth-form-wrapper">
            <div className="auth-mobile-brand">
              <Link to="/" className="auth-brand" aria-label="CalmMind beranda">
                <CalmMindLogo size={40} />
              </Link>
            </div>

            <div className="auth-heading">
              <span className="auth-eyebrow">YOUR JOURNEY CONTINUES</span>
              <h2>Masuk ke CalmMind</h2>
              <p>
                Masukkan email dan password untuk mengakses akunmu.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              {error && (
                <div className="auth-error">
                  <span>!</span>
                  {error}
                </div>
              )}

              <div className="auth-field">
                <label htmlFor="login-email">Alamat Email</label>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon">✉</span>
                  <input
                    id="login-email"
                    type="email"
                    placeholder="nama@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="login-password">Password</label>
                  <Link to="/forgot-password" className="auth-forgot">
                    Lupa password?
                  </Link>
                </div>

                <div className="auth-input-wrapper">
                  <span className="auth-input-icon">⌑</span>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="auth-toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? 'Sembunyikan' : 'Lihat'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? 'Memproses...' : 'Masuk ke Akun'}
                <span>→</span>
              </button>
            </form>

            <div className="auth-divider">
              <span>atau</span>
            </div>

            <p className="auth-switch">
              Belum memiliki akun?
              <Link to="/register"> Daftar sekarang</Link>
            </p>

            <div className="auth-security">
              <span>♡</span>
              Privasi dan kenyamananmu adalah prioritas kami.
            </div>

            <Link to="/" className="auth-back-home">
              ← Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login