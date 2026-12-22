import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { authLink, getNext } from '../api/guest'
import AuthField, { PasswordToggle, RoleOptions } from '../components/AuthField'
import AuthLayout from '../components/AuthLayout'
import GoogleLogin from '../components/GoogleLogin'
import {
  passwordStrength,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
} from '../utils/validation'

const STRENGTH_LABELS = ['Lemah', 'Cukup', 'Baik', 'Kuat']

function Register() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const role = params.get('role') === 'mitra' ? 'mitra' : 'user'
  const next = getNext(params)

  const [form, setForm] = useState({
    name: '', email: '', phone: '', birthDate: '', gender: '', password: '', confirm: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const field = (key) => ({
    id: `register-${key}`,
    value: form[key],
    onChange: (event) => setForm({ ...form, [key]: event.target.value }),
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const fieldError =
      validateName(form.name) ||
      validateEmail(form.email) ||
      validatePhone(form.phone) ||
      validatePassword(form.password) ||
      (form.password !== form.confirm && 'Konfirmasi password tidak sesuai.')

    if (fieldError) {
      setError(fieldError)
      return
    }

    setSubmitting(true)

    try {
      // Simpan akun baru ke database. Akun Mitra otomatis masuk daftar konselor Admin.
      await api('auth/register', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          email: form.email.toLowerCase().trim(),
          phone: form.phone.trim(),
          birthDate: form.birthDate,
          gender: form.gender,
          password: form.password,
          role,
        },
      })
    } catch (registerError) {
      setError(registerError.message)
      setSubmitting(false)
      return
    }

    alert(
      `Registrasi berhasil sebagai ${
        role === 'mitra' ? 'Mitra' : 'User'
      }! Silakan masuk menggunakan akunmu.`
    )

    navigate(authLink('/login', next, role))
  }

  const strength = passwordStrength(form.password)

  return (
    <AuthLayout
      welcome={{
        eyebrow: 'START YOUR JOURNEY',
        title: ['Mulai perjalanan', 'lebih baik.'],
        text: 'Bergabunglah bersama CalmMind. Temukan ruang aman untuk mengenali diri, berbagi cerita, dan mendapatkan dukungan yang kamu butuhkan.',
        points: [
          ['♡', 'Ruang aman dan nyaman untuk dirimu.'],
          ['✧', 'Dukungan sesuai kebutuhanmu.'],
          ['◎', 'Temani perjalanan kesehatan mentalmu.'],
        ],
        footer: 'A little step can make a big difference.',
      }}
      eyebrow="CREATE YOUR ACCOUNT"
      title="Buat Akun CalmMind"
      subtitle="Lengkapi informasi berikut untuk memulai."
    >
      <RoleOptions
        role={role}
        onChange={(value) => navigate(authLink('/register', next, value), { replace: true })}
      />
      {role === 'mitra' && (
        <p className="auth-role-note">
          Pendaftaran Mitra merupakan tahap awal. Verifikasi identitas dan kualifikasi
          dilakukan oleh Admin CalmMind.
        </p>
      )}

      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        <AuthField {...field('name')} label="Nama Lengkap" icon="person" type="text" placeholder="Masukkan nama lengkap" autoComplete="name" />
        <AuthField {...field('email')} label="Alamat Email" icon="mail" type="email" placeholder="nama@email.com" autoComplete="email" />

        <div className="auth-row">
          <AuthField {...field('phone')} label="Nomor Telepon (opsional)" icon="phone" type="tel" placeholder="081234567890" autoComplete="tel" />
          <AuthField {...field('birthDate')} label="Tanggal Lahir (opsional)" icon="calendar" type="date" max={new Date().toLocaleDateString('en-CA')} autoComplete="bday" />
        </div>

        <AuthField id="register-gender" label="Jenis Kelamin (opsional)" icon="gender">
          <select {...field('gender')}>
            <option value="">Pilih jenis kelamin</option>
            <option>Laki-laki</option>
            <option>Perempuan</option>
            <option>Tidak ingin menyebutkan</option>
          </select>
        </AuthField>

        <AuthField
          {...field('password')}
          label="Password"
          icon="lock"
          type={showPassword ? 'text' : 'password'}
          placeholder="Minimal 8 karakter, huruf dan angka"
          autoComplete="new-password"
          action={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />}
          hint={form.password && (
            <div className={`auth-strength level-${strength}`} aria-live="polite">
              <span className="auth-strength-bar"><i /></span>
              <small>Kekuatan password: {STRENGTH_LABELS[strength]}</small>
            </div>
          )}
        />

        <AuthField
          {...field('confirm')}
          label="Konfirmasi Password"
          icon="shield"
          type={showPassword ? 'text' : 'password'}
          placeholder="Masukkan ulang password"
          autoComplete="new-password"
          hint={form.confirm && form.confirm !== form.password && (
            <small className="auth-field-error">Konfirmasi password belum sama.</small>
          )}
        />

        {error && <div className="auth-error" role="alert"><span>!</span>{error}</div>}

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? 'Memproses...' : 'Buat Akun'}
          <span aria-hidden="true">→</span>
        </button>
      </form>

      <div className="auth-divider"><span>atau</span></div>
      <GoogleLogin role={role} />

      <p className="auth-switch">
        Sudah punya akun? <Link to={authLink('/login', next, role)}>Masuk di sini</Link>
      </p>
    </AuthLayout>
  )
}

export default Register
