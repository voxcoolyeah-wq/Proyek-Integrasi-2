import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { isValidEmail } from '../utils/validation'
import { afterLogin, authLink, getNext } from '../api/guest'
import { login } from '../api/store'
import AuthField, { PasswordToggle, RoleTabs } from '../components/AuthField'
import AuthLayout from '../components/AuthLayout'
import GoogleLogin from '../components/GoogleLogin'

function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const role = params.get('role') === 'mitra' ? 'mitra' : 'user'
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
      // Cek email dan password ke server (tabel users di MySQL).
      // Halaman tujuan mengikuti peran akun, bukan tab yang dipilih.
      const account = await login(email.toLowerCase().trim(), password)
      navigate(afterLogin(account.role, next))
    } catch (loginError) {
      setError(loginError.message)
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Selamat datang kembali">
      <RoleTabs
        role={role}
        onChange={(value) => navigate(authLink('/login', next, value), { replace: true })}
      />

      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        {error && <div className="auth-error" role="alert"><span>!</span>{error}</div>}

        <AuthField
          id="login-email"
          label="E-mail"
          icon="mail"
          type="email"
          placeholder="nama@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />

        <AuthField
          id="login-password"
          label="Kata Sandi ( Password )"
          icon="lock"
          type={showPassword ? 'text' : 'password'}
          placeholder="Masukkan password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          action={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />}
        />

        <Link to="/forgot-password" className="auth-forgot">Lupa Password?</Link>

        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? 'Memproses...' : 'Masuk Sekarang'}
        </button>
      </form>

      <p className="auth-or">Atau masuk melalui</p>
      <GoogleLogin />

      <p className="auth-switch">
        Belum punya akun?{' '}
        <Link to={authLink('/register', next, role)}>Daftar gratis di sini</Link>
      </p>
    </AuthLayout>
  )
}

export default Login
