import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import '../Auth.css'
import { api } from '../api/client'
import CalmMindLogo from '../components/CalmMindLogo'
import {
  passwordStrength,
  validateEmail,
  validatePassword,
} from '../utils/validation'

const STRENGTH_LABELS = ['Lemah', 'Cukup', 'Baik', 'Kuat']

// XAMPP tidak bisa mengirim email, jadi server mengirim balik kode verifikasi
// dan kode ditampilkan di layar sebagai simulasi email masuk.
async function requestResetCode(email) {
  const result = await api('auth/forgot-password', {
    method: 'POST',
    body: { email },
  })
  return result.demoCode || ''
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
  const [busy, setBusy] = useState(false)
  const [resetToken, setResetToken] = useState('')

  const normalizedEmail = email.trim().toLowerCase()

  const handleSendCode = async (event) => {
    event.preventDefault()
    setError('')

    const emailError = validateEmail(email)
    if (emailError) {
      setError(emailError)
      return
    }

    setBusy(true)
    try {
      setDemoCode(await requestResetCode(normalizedEmail))
      setCode('')
      setStep(2)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const handleVerify = async (event) => {
    event.preventDefault()
    setError('')

    if (!/^\d{6}$/.test(code.trim())) {
      setError('Kode verifikasi terdiri dari 6 angka.')
      return
    }

    setBusy(true)
    try {
      const result = await api('auth/verify-code', {
        method: 'POST',
        body: { email: normalizedEmail, code: code.trim() },
      })
      setResetToken(result.resetToken)
      setStep(3)
    } catch (verifyError) {
      setError(verifyError.message)
    } finally {
      setBusy(false)
    }
  }

  const handleReset = async (event) => {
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

    setBusy(true)
    try {
      await api('auth/reset-password', {
        method: 'POST',
        body: { email: normalizedEmail, resetToken, password },
      })
      setStep(4)
    } catch (resetError) {
      setError(resetError.message)
    } finally {
      setBusy(false)
    }
  }

  const resendCode = async () => {
    setError('')
    try {
      setDemoCode(await requestResetCode(normalizedEmail))
      setCode('')
    } catch (requestError) {
      setError(requestError.message)
    }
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

                  <button type="submit" className="auth-submit" disabled={busy}>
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
                  {demoCode ? (
                    <div className="auth-info">
                      Mode demo: XAMPP belum bisa mengirim email.
                      Kode verifikasimu
                      <strong className="auth-code">{demoCode}</strong>
                      berlaku 10 menit.
                    </div>
                  ) : (
                    <div className="auth-info">
                      Kode verifikasi berlaku 10 menit.
                    </div>
                  )}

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

                  <button type="submit" className="auth-submit" disabled={busy}>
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

                  <button type="submit" className="auth-submit" disabled={busy}>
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
