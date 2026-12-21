
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import '../Auth.css'
import {
  addAdminUserFromAccount,
  addPartnerFromAccount,
} from '../utils/calmmindData'
import CalmMindLogo from '../components/CalmMindLogo'
import {
  passwordStrength,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validation'

const STRENGTH_LABELS = ['Lemah', 'Cukup', 'Baik', 'Kuat']

function Register() {
  const navigate = useNavigate()

  const [role, setRole] = useState('user')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Semua kolom wajib diisi.')
      return
    }

    const fieldError =
      validateName(name) || validateEmail(email) || validatePassword(password)

    if (fieldError) {
      setError(fieldError)
      return
    }

    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak sesuai.')
      return
    }

    const registeredAccounts = JSON.parse(
      localStorage.getItem('calmmindAccounts') || '[]'
    )

    const emailExists = registeredAccounts.some(
      (account) => account.email.toLowerCase() === email.toLowerCase().trim()
    )

    if (
      email.toLowerCase().trim() === 'admin@calmmind.com' ||
      emailExists
    ) {
      setError('Email sudah terdaftar. Silakan gunakan email lain.')
      return
    }

    const newAccount = {
      id: `CM-${Date.now()}`,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role,
      createdAt: new Date().toISOString(),
    }

    registeredAccounts.push(newAccount)

    localStorage.setItem(
      'calmmindAccounts',
      JSON.stringify(registeredAccounts)
    )

    // Sambungkan akun baru ke data Admin.
    if (role === 'mitra') {
      addPartnerFromAccount(newAccount)
    } else {
      addAdminUserFromAccount(newAccount)
    }

    alert(
      `Registrasi berhasil sebagai ${
        role === 'mitra' ? 'Mitra' : 'User'
      }! Silakan masuk menggunakan akunmu.`
    )

    navigate('/login')
  }

  return (
    <div className="auth-page">
      <div className="auth-background-shape auth-shape-one"></div>
      <div className="auth-background-shape auth-shape-two"></div>

      <div className="auth-container">
        <div className="auth-left register-left">
          <Link to="/" className="auth-brand" aria-label="CalmMind beranda">
            <CalmMindLogo size={42} tone="light" />
          </Link>

          <div className="auth-left-content">
            <span className="auth-eyebrow">START YOUR JOURNEY</span>

            <h1>
              Mulai perjalanan
              <br />
              <span>lebih baik.</span>
            </h1>

            <p>
              Bergabunglah bersama CalmMind. Temukan ruang aman untuk
              mengenali diri, berbagi cerita, dan mendapatkan dukungan
              yang kamu butuhkan.
            </p>

            <div className="auth-benefit-list">
              <div>
                <span>♡</span>
                <p>Ruang aman dan nyaman untuk dirimu.</p>
              </div>
              <div>
                <span>✧</span>
                <p>Dukungan sesuai kebutuhanmu.</p>
              </div>
              <div>
                <span>◎</span>
                <p>Temani perjalanan kesehatan mentalmu.</p>
              </div>
            </div>
          </div>

          <div className="auth-left-footer">
            A little step can make a big difference.
          </div>
        </div>

        <div className="auth-right register-right">
          <div className="auth-form-wrapper">
            <div className="auth-mobile-brand">
              <Link to="/" className="auth-brand" aria-label="CalmMind beranda">
                <CalmMindLogo size={40} />
              </Link>
            </div>

            <div className="auth-heading">
              <span className="auth-eyebrow">CREATE YOUR ACCOUNT</span>
              <h2>Buat Akun CalmMind</h2>
              <p>
                Lengkapi informasi berikut untuk memulai.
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
                <label>Daftar Sebagai</label>

                <div className="auth-role-options">
                  <button
                    type="button"
                    className={`auth-role-card ${
                      role === 'user' ? 'active' : ''
                    }`}
                    onClick={() => setRole('user')}
                  >
                    <span className="auth-role-icon">♡</span>
                    <span className="auth-role-name">User</span>
                    <span className="auth-role-description">
                      Mencari dukungan
                    </span>
                    {role === 'user' && (
                      <span className="auth-role-check">✓</span>
                    )}
                  </button>

                  <button
                    type="button"
                    className={`auth-role-card ${
                      role === 'mitra' ? 'active' : ''
                    }`}
                    onClick={() => setRole('mitra')}
                  >
                    <span className="auth-role-icon">✧</span>
                    <span className="auth-role-name">Mitra</span>
                    <span className="auth-role-description">
                      Memberikan layanan
                    </span>
                    {role === 'mitra' && (
                      <span className="auth-role-check">✓</span>
                    )}
                  </button>
                </div>

                {role === 'mitra' && (
                  <p className="auth-role-note">
                    Pendaftaran Mitra merupakan tahap awal. Verifikasi
                    identitas dan kualifikasi dapat dilakukan melalui
                    Admin CalmMind.
                  </p>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="register-name">Nama Lengkap</label>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon">♙</span>
                  <input
                    id="register-name"
                    type="text"
                    placeholder="Masukkan nama lengkap"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="register-email">Alamat Email</label>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon">✉</span>
                  <input
                    id="register-email"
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
                <label htmlFor="register-password">Password</label>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon">⌑</span>
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimal 8 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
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
                {password && (
                  <div
                    className={`auth-strength level-${passwordStrength(password)}`}
                    aria-live="polite"
                  >
                    <span className="auth-strength-bar"><i /></span>
                    <small>
                      Kekuatan password: {STRENGTH_LABELS[passwordStrength(password)]}.
                      Gunakan huruf besar, angka, dan simbol.
                    </small>
                  </div>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="register-confirm-password">
                  Konfirmasi Password
                </label>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon">⌑</span>
                  <input
                    id="register-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Masukkan ulang password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <small className="auth-field-error">
                    Konfirmasi password belum sama.
                  </small>
                )}
              </div>

              <button type="submit" className="auth-submit">
                Buat Akun
                <span>→</span>
              </button>
            </form>

            <p className="auth-switch">
              Sudah memiliki akun?
              <Link to="/login"> Masuk sekarang</Link>
            </p>

            <div className="auth-security">
              <span>♡</span>
              Mari ciptakan ruang yang aman dan saling mendukung.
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

export default Register