import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Modal from './Modal'
import { loadGoogle, setCredentialHandler } from '../api/google'
import { afterLogin, getNext } from '../api/guest'
import { loginWithGoogle } from '../api/store'

// Tombol Google di halaman Masuk dan Daftar. role diisi di halaman Daftar;
// di halaman Masuk, peran ditanyakan bila akunnya belum ada.
function GoogleLogin({ role }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const buttonRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')
  // Langkah tambahan: { needs: 'role' | 'password', name, email, credential }
  const [step, setStep] = useState(null)

  const submit = async (credential, extra) => {
    setError('')
    setBusy(true)
    try {
      const result = await loginWithGoogle(credential, extra)
      if (result.needs) {
        setPassword('')
        setStep({ ...result, credential })
      } else {
        navigate(afterLogin(result.role, getNext(params)))
      }
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setBusy(false)
    }
  }

  // Google menyimpan satu handler saja, jadi selalu arahkan ke versi terbaru.
  useEffect(() => {
    setCredentialHandler((credential) => submit(credential, { role }))
    return () => setCredentialHandler(() => {})
  })

  const showButton = useCallback(async () => {
    try {
      const google = await loadGoogle()
      const container = buttonRef.current
      if (!container) return
      container.replaceChildren()
      google.renderButton(container, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        logo_alignment: 'center',
        width: Math.min(400, container.parentElement.clientWidth),
      })
      setError('')
      setReady(true)
    } catch (loadError) {
      return loadError.message
    }
    return ''
  }, [])

  useEffect(() => {
    showButton()
  }, [showButton])

  const closeStep = useCallback(() => {
    setStep(null)
    setError('')
  }, [])

  const message = error && (
    <div className="auth-error" role="alert">
      <span>!</span>
      {error}
    </div>
  )

  return (
    <div className="auth-google" aria-busy={busy}>
      {!step && message}

      <div ref={buttonRef} />
      {!ready && (
        <button
          type="button"
          className="auth-google-fallback"
          onClick={async () => setError(await showButton())}
        >
          Lanjutkan dengan Google
        </button>
      )}

      {step?.needs === 'role' && (
        <Modal eyebrow="Akun baru" title={`Halo, ${step.name}!`} onClose={closeStep}>
          <p>Akun CalmMind untuk {step.email} belum ada. Kamu ingin mendaftar sebagai apa?</p>
          {message}
          <div className="auth-role-options auth-google-roles">
            <button type="button" className="auth-role-card" disabled={busy} onClick={() => submit(step.credential, { role: 'user' })}>
              <span className="auth-role-icon">♡</span>
              <span className="auth-role-name">User</span>
              <span className="auth-role-description">Mencari dukungan</span>
            </button>
            <button type="button" className="auth-role-card" disabled={busy} onClick={() => submit(step.credential, { role: 'mitra' })}>
              <span className="auth-role-icon">✧</span>
              <span className="auth-role-name">Mitra</span>
              <span className="auth-role-description">Memberikan layanan</span>
            </button>
          </div>
        </Modal>
      )}

      {step?.needs === 'password' && (
        <Modal eyebrow="Email sudah terdaftar" title="Hubungkan akun Google" onClose={closeStep}>
          <p>
            {step.email} sudah punya akun CalmMind. Masukkan password CalmMind sekali saja.
            Setelah itu kamu bisa masuk langsung dengan Google.
          </p>
          <form
            className="ks-form"
            onSubmit={(event) => {
              event.preventDefault()
              if (password) submit(step.credential, { password })
              else setError('Isi password akun CalmMind.')
            }}
            noValidate
          >
            <label htmlFor="google-password">Password CalmMind</label>
            <input
              id="google-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoFocus
            />
            {message}
            <div className="ks-nav">
              <button type="button" className="pm-btn pm-btn-ghost" onClick={closeStep}>Batal</button>
              <button type="submit" className="pm-btn pm-btn-primary" disabled={busy}>
                {busy ? 'Memproses...' : 'Hubungkan'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default GoogleLogin
