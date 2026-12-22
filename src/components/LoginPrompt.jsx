import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LOGIN_EVENT, authLink } from '../api/guest'
import Modal from './Modal'

// Ajakan masuk saat pengunjung tanpa akun mencoba memakai fitur.
function LoginPrompt() {
  const { pathname, search } = useLocation()
  const [reason, setReason] = useState('')
  const close = useCallback(() => setReason(''), [])

  useEffect(() => {
    const open = (event) => setReason(event.detail)
    window.addEventListener(LOGIN_EVENT, open)
    return () => window.removeEventListener(LOGIN_EVENT, open)
  }, [])

  if (!reason) return null
  const next = pathname + search

  return (
    <Modal title="Masuk dulu, yuk" onClose={close}>
      <p className="ui-text">
        Masuk atau daftar dulu untuk {reason}. Setelah masuk, kamu kembali ke halaman ini.
      </p>
      <div className="login-prompt-actions">
        <Link to={authLink('/login', next)} className="ui-button">Masuk</Link>
        <Link to={authLink('/register', next)} className="ui-button outline">Daftar Gratis</Link>
      </div>
    </Modal>
  )
}

export default LoginPrompt
