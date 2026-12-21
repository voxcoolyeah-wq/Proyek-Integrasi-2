import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import '../Auth.css'
import { readJSON, writeJSON, STORAGE_KEYS } from '../utils/calmmindData'
import CalmMindLogo from '../components/CalmMindLogo'
import {
  passwordStrength,
  validateEmail,
  validatePassword,
} from '../utils/validation'

const RESET_KEY = 'calmmindPasswordReset'
const CODE_LIFETIME_MS = 10 * 60 * 1000
const STRENGTH_LABELS = ['Lemah', 'Cukup', 'Baik', 'Kuat']

// Belum ada server pengirim email, jadi kode verifikasi dibuat di browser
// dan ditampilkan di layar sebagai simulasi email masuk.
function createResetCode(email) {
  const code = String(Math.floor(100000 + Math.random() * 900000))
  sessionStorage.setItem(
    RESET_KEY,
    JSON.stringify({ email, code, expiresAt: Date.now() + CODE_LIFETIME_MS })
  )
  return code
}

function ForgotPassword() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [demoCode, setDemoCode] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const normalizedEmail = email.trim().toLowerCase()

  const handleSendCode = (event) => {
    event.preventDefault()
    setError('')

    const emailError = validateEmail(email)
    if (emailError) {
      setError(emailError)
      return
    }

    if (normalizedEmail === 'admin@calmmind.com') {
      setError('Password akun Admin tidak dapat diatur ulang dari halaman ini.')
      return
    }

    const accounts = readJSON(STORAGE_KEYS.accounts, [])
    const exists =
      Array.isArray(accounts) &&
      accounts.some((account) => account.email.toLowerCase() === normalizedEmail)

    if (!exists) {
      setError('Email belum terdaftar di CalmMind. Periksa kembali atau daftar akun baru.')
      return
    }

    setDemoCode(createResetCode(normalizedEmail))
    setCode('')
    setStep(2)
  }

  const handleVerify = (event) => {
    event.preventDefault()
    setError('')

    const saved = JSON.parse(sessionStorage.getItem(RESET_KEY) || 'null')

    if (!saved || saved.email !== normalizedEmail) {
      setError('Sesi atur ulang tidak ditemukan. Kirim ulang kode verifikasi.')
      return
    }

    if (Date.now() > saved.expiresAt) {
      setError('Kode verifikasi sudah kedaluwarsa. Kirim ulang kode baru.')
      return
    }

    if (!/^\d{6}$/.test(code.trim())) {
      setError('Kode verifikasi terdiri dari 6 angka.')
      return
    }

    if (code.trim() !== saved.code) {
      setError('Kode verifikasi tidak sesuai.')
      return
    }

    setStep(3)
  }

  const handleReset = (event) => {
    event.preventDefault()
    setError('')

    const passwordError = validatePassword(password)
    if (passwordError) {
      setError(passwordError)
      return
    }

    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak sesuai.')
      return
    }

    const accounts = readJSON(STORAGE_KEYS.accounts, [])
    const current = accounts.find(
      (account) => account.email.toLowerCase() === normalizedEmail
    )

    if (current?.password === password) {
      setError('Password baru tidak boleh sama dengan password lama.')
      return
    }

    writeJSON(
      STORAGE_KEYS.accounts,
      accounts.map((account) =>
        account.email.toLowerCase() === normalizedEmail
          ? { ...account, password, passwordUpdatedAt: new Date().toISOString() }
          : account
      )
    )
    sessionStorage.removeItem(RESET_KEY)
    setStep(4)
  }

  const resendCode = () => {
    setDemoCode(createResetCode(normalizedEmail))
    setCode('')
    setError('')
  }

  const strength = passwordStrength(password)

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
            <span className="auth-eyebrow">ACCOUNT RECOVERY</span>

            <h1>
              Lupa password?
              <br />
              <span>Tidak apa-apa.</span>
            </h1>

            <p>
              Kami bantu kamu kembali masuk dalam tiga langkah singkat:
              masukkan email, verifikasi kode, lalu buat password baru.
            </p>

            <div className="auth-benefit-list">
              <div>
                <span>1</span>
                <p>Masukkan email akun CalmMind.</p>
              </div>
              <div>
                <span>2</span>
                <p>Masukkan kode verifikasi 6 angka.</p>
              </div>
              <div>
                <span>3</span>
                <p>Buat password baru yang aman.</p>
              </div>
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

            {step < 4 && (
              <div className="auth-steps" aria-label={`Langkah ${step} dari 3`}>
                {[1, 2, 3].map((item) => (
                  <span key={item} className={item <= step ? 'done' : ''} />
                ))}
              </div>
            )}

            {step === 1 && (
              <>
                <div className="auth-heading">
                  <span className="auth-eyebrow">LANGKAH 1 DARI 3</span>
                  <h2>Atur Ulang Password</h2>
                  <p>Masukkan email yang kamu gunakan saat mendaftar.</p>
                </div>

                <form onSubmit={handleSendCode} className="auth-form" noValidate>
                  {error && (
                    <div className="auth-error" role="alert">
                      <span>!</span>
                      {error}
                    </div>
                  )}

                  <div className="auth-field">
                    <label htmlFor="forgot-email">Alamat Email</label>
                    <div className="auth-input-wrapper">
                      <span className="auth-input-icon">✉</span>
                      <input
                        id="forgot-email"
                        type="email"
                        placeholder="nama@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  <button type="submit" className="auth-submit">
                    Kirim Kode Verifikasi
                    <span>→</span>
                  </button>
                </form>
              </>
            )}

            {step === 2 && (
              <>
                <div className="auth-heading">
                  <span className="auth-eyebrow">LANGKAH 2 DARI 3</span>
                  <h2>Verifikasi Email</h2>
                  <p>
                    Masukkan kode yang dikirim ke <strong>{normalizedEmail}</strong>.
                  </p>
                </div>

                <form onSubmit={handleVerify} className="auth-form" noValidate>
                  <div className="auth-info">
                    Mode demo: pengiriman email belum tersambung ke server.
                    Kode verifikasimu
                    <strong className="auth-code">{demoCode}</strong>
                    berlaku 10 menit.
                  </div>

                  {error && (
                    <div className="auth-error" role="alert">
                      <span>!</span>
                      {error}
                    </div>
                  )}

                  <div className="auth-field">
                    <label htmlFor="forgot-code">Kode Verifikasi</label>
                    <div className="auth-input-wrapper">
                      <span className="auth-input-icon">#</span>
                      <input
                        id="forgot-code"
                        className="auth-code-input"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="••••••"
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                        autoComplete="one-time-code"
                      />
                    </div>
                  </div>

                  <button type="submit" className="auth-submit">
                    Verifikasi Kode
                    <span>→</span>
                  </button>

                  <p className="auth-switch">
                    Tidak menerima kode?{' '}
                    <button type="button" className="auth-link-button" onClick={resendCode}>
                      Kirim ulang
                    </button>
                    {' · '}
                    <button
                      type="button"
                      className="auth-link-button"
                      onClick={() => {
                        setStep(1)
                        setError('')
                      }}
                    >
                      Ganti email
                    </button>
                  </p>
                </form>
              </>
            )}

            {step === 3 && (
              <>
                <div className="auth-heading">
                  <span className="auth-eyebrow">LANGKAH 3 DARI 3</span>
                  <h2>Buat Password Baru</h2>
                  <p>Gunakan minimal 8 karakter berisi huruf dan angka.</p>
                </div>

                <form onSubmit={handleReset} className="auth-form" noValidate>
                  {error && (
                    <div className="auth-error" role="alert">
                      <span>!</span>
                      {error}
                    </div>
                  )}

                  <div className="auth-field">
                    <label htmlFor="forgot-password">Password Baru</label>
                    <div className="auth-input-wrapper">
                      <span className="auth-input-icon">⌑</span>
                      <input
                        id="forgot-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Minimal 8 karakter"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="new-password"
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
                      <div className={`auth-strength level-${strength}`} aria-live="polite">
                        <span className="auth-strength-bar"><i /></span>
                        <small>Kekuatan password: {STRENGTH_LABELS[strength]}</small>
                      </div>
                    )}
                  </div>

                  <div className="auth-field">
                    <label htmlFor="forgot-confirm">Konfirmasi Password Baru</label>
                    <div className="auth-input-wrapper">
                      <span className="auth-input-icon">⌑</span>
                      <input
                        id="forgot-confirm"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Masukkan ulang password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                      />
                    </div>
                    {confirmPassword && confirmPassword !== password && (
                      <small className="auth-field-error">
                        Konfirmasi password belum sama.
                      </small>
                    )}
                  </div>

                  <button type="submit" className="auth-submit">
                    Simpan Password Baru
                    <span>→</span>
                  </button>
                </form>
              </>
            )}

            {step === 4 && (
              <div className="auth-success-card">
                <div className="auth-success-icon">✓</div>
                <div className="auth-heading">
                  <span className="auth-eyebrow">BERHASIL</span>
                  <h2>Password diperbarui</h2>
                  <p>Silakan masuk kembali menggunakan password barumu.</p>
                </div>
                <button
                  type="button"
                  className="auth-submit"
                  onClick={() => navigate('/login')}
                >
                  Masuk Sekarang
                  <span>→</span>
                </button>
              </div>
            )}

            {step < 4 && (
              <p className="auth-switch">
                Ingat password?
                <Link to="/login"> Kembali masuk</Link>
              </p>
            )}

            <Link to="/" className="auth-back-home">
              ← Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword
