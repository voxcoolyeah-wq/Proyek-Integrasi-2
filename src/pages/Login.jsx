import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { isValidEmail } from '../utils/validation'
import { afterLogin, authLink, getNext } from '../api/guest'
import { login } from '../api/store'
import AuthField, { PasswordToggle } from '../components/AuthField'
import AuthLayout from '../components/AuthLayout'
import GoogleLogin from '../components/GoogleLogin'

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
    <AuthLayout
      welcome={{
        eyebrow: 'WELCOME BACK',
        title: ['Selamat Datang', 'kembali.'],
        text: 'Setiap langkah kecil untuk memahami dirimu adalah langkah menuju kehidupan yang lebih baik. Mari lanjutkan perjalanan kesehatan mentalmu bersama CalmMind.',
        quote: 'Tidak apa-apa untuk beristirahat. Kamu tidak harus menyelesaikan semuanya hari ini.',
      }}
      eyebrow="YOUR JOURNEY CONTINUES"
      title="Masuk ke CalmMind"
      subtitle="Masukkan email dan password untuk mengakses akunmu."
    >
      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        {error && <div className="auth-error" role="alert"><span>!</span>{error}</div>}

        <AuthField
          id="login-email"
          label="Alamat Email"
          icon="mail"
          type="email"
          placeholder="nama@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />

        <AuthField
          id="login-password"
          label="Password"
          icon="lock"
          type={showPassword ? 'text' : 'password'}
          placeholder="Masukkan password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          action={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />}
          hint={<Link to="/forgot-password" className="auth-forgot">Lupa password?</Link>}
        />

        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? 'Memproses...' : 'Masuk ke Akun'}
          <span aria-hidden="true">→</span>
        </button>
      </form>

      <div className="auth-divider"><span>atau</span></div>
      <GoogleLogin />

      <p className="auth-switch">
        Belum memiliki akun?{' '}
        <Link to={authLink('/register', next, params.get('role'))}>Daftar sekarang</Link>
      </p>

      <div className="auth-security">
        <span aria-hidden="true">♡</span>
        Privasi dan kenyamananmu adalah prioritas kami.
      </div>
    </AuthLayout>
  )
}

export default Login
