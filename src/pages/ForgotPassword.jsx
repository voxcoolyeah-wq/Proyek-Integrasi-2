import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import AuthField, { PasswordToggle } from '../components/AuthField'
import AuthLayout from '../components/AuthLayout'
import {
  passwordStrength,
  validateEmail,
  validatePassword,
} from '../utils/validation'

const STRENGTH_LABELS = ['Lemah', 'Cukup', 'Baik', 'Kuat']
const STEP_TITLES = ['Lupa Password?', 'Verifikasi Email', 'Buat Password Baru', 'Password diperbarui']
const STEP_TEXTS = [
  'Masukkan email akunmu untuk menerima kode verifikasi.',
  'Masukkan 6 angka kode verifikasimu.',
  'Gunakan password yang belum pernah kamu pakai di CalmMind.',
  'Silakan masuk kembali menggunakan password barumu.',
]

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
  const errorBox = error && (
    <div className="auth-error" role="alert"><span>!</span>{error}</div>
  )

  return (
    <AuthLayout
      welcome={{
        eyebrow: 'ACCOUNT RECOVERY',
        title: ['Lupa password?', 'Tidak apa-apa.'],
        text: 'Kami bantu kamu kembali masuk dalam tiga langkah singkat: masukkan email, verifikasi kode, lalu buat password baru.',
        points: [
          ['1', 'Masukkan email akun CalmMind.'],
          ['2', 'Masukkan kode verifikasi 6 angka.'],
          ['3', 'Buat password baru yang aman.'],
        ],
      }}
      eyebrow={step < 4 ? `LANGKAH ${step} DARI 3` : 'SELESAI'}
      title={STEP_TITLES[step - 1]}
      subtitle={STEP_TEXTS[step - 1]}
    >
      {step < 4 && (
        <div className="auth-steps" aria-label={`Langkah ${step} dari 3`}>
          {[1, 2, 3].map((item) => (
            <span key={item} className={item <= step ? 'done' : ''} />
          ))}
        </div>
      )}

      {step === 1 && (
        <form onSubmit={handleSendCode} className="auth-form" noValidate>
          <AuthField
            id="forgot-email"
            label="Alamat Email"
            icon="mail"
            type="email"
            placeholder="nama@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          {errorBox}
          <button type="submit" className="auth-submit" disabled={busy}>Kirim Kode Verifikasi</button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleVerify} className="auth-form" noValidate>
          <p className="auth-subtitle">
            Kode dikirim ke <strong>{normalizedEmail}</strong>.
          </p>
          <div className="auth-info">
            {demoCode ? (
              <>
                Mode demo: XAMPP belum bisa mengirim email. Kode verifikasimu
                <strong className="auth-code">{demoCode}</strong>
                berlaku 10 menit.
              </>
            ) : (
              'Kode verifikasi berlaku 10 menit.'
            )}
          </div>
          <AuthField
            id="forgot-code"
            label="Kode Verifikasi"
            icon="shield"
            className="auth-code-input"
            inputMode="numeric"
            maxLength={6}
            placeholder="6 angka"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            autoComplete="one-time-code"
          />
          {errorBox}
          <button type="submit" className="auth-submit" disabled={busy}>Verifikasi Kode</button>
          <p className="auth-switch">
            Tidak menerima kode?{' '}
            <button type="button" className="auth-link-button" onClick={resendCode}>Kirim ulang</button>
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
      )}

      {step === 3 && (
        <form onSubmit={handleReset} className="auth-form" noValidate>
          <AuthField
            id="forgot-password"
            label="Password Baru"
            icon="lock"
            type={showPassword ? 'text' : 'password'}
            placeholder="Minimal 8 karakter, huruf dan angka"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            action={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />}
            hint={password && (
              <div className={`auth-strength level-${strength}`} aria-live="polite">
                <span className="auth-strength-bar"><i /></span>
                <small>Kekuatan password: {STRENGTH_LABELS[strength]}</small>
              </div>
            )}
          />
          <AuthField
            id="forgot-confirm"
            label="Konfirmasi Password Baru"
            icon="shield"
            type={showPassword ? 'text' : 'password'}
            placeholder="Masukkan ulang password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            hint={confirmPassword && confirmPassword !== password && (
              <small className="auth-field-error">Konfirmasi password belum sama.</small>
            )}
          />
          {errorBox}
          <button type="submit" className="auth-submit" disabled={busy}>Perbarui Password</button>
        </form>
      )}

      {step === 4 && (
        <button type="button" className="auth-submit" onClick={() => navigate('/login')}>
          Masuk Sekarang
        </button>
      )}

      {step < 4 && (
        <p className="auth-switch">
          Ingat password? <Link to="/login">Kembali masuk</Link>
        </p>
      )}
    </AuthLayout>
  )
}

export default ForgotPassword
