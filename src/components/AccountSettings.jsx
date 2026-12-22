import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Modal from './Modal'
import '../styles/Premium.css'
import { validatePassword } from '../utils/validation'
import { changePassword, deleteAccount, getCurrentUser } from '../api/store'

const emptyPasswords = { current: '', next: '', confirm: '' }

// Ganti password untuk semua peran. Hapus akun hanya tersedia untuk Mitra.
function AccountSettings({ canDelete = true }) {
  const navigate = useNavigate()
  // Akun yang dibuat lewat Google belum punya password.
  const [hasPassword, setHasPassword] = useState(getCurrentUser()?.hasPassword !== false)
  const [passwords, setPasswords] = useState(emptyPasswords)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [busy, setBusy] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const change = (key) => (event) => {
    setPasswords({ ...passwords, [key]: event.target.value })
    setMessage({ type: '', text: '' })
  }

  const handleChangePassword = async (event) => {
    event.preventDefault()

    const problem =
      (hasPassword && !passwords.current && 'Isi password saat ini.') ||
      validatePassword(passwords.next) ||
      (passwords.next !== passwords.confirm && 'Konfirmasi password belum sama.')
    if (problem) {
      setMessage({ type: 'error', text: problem })
      return
    }

    setBusy(true)
    try {
      await changePassword(passwords.current, passwords.next)
      setPasswords(emptyPasswords)
      setHasPassword(true)
      setMessage({ type: 'success', text: 'Password berhasil disimpan.' })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setBusy(false)
    }
  }

  const closeDelete = () => {
    setShowDelete(false)
    setDeletePassword('')
    setDeleteError('')
  }

  const handleDelete = async (event) => {
    event.preventDefault()
    if (hasPassword && !deletePassword) {
      setDeleteError('Isi password untuk mengonfirmasi.')
      return
    }

    setBusy(true)
    try {
      await deleteAccount(deletePassword)
      navigate('/login', { replace: true })
    } catch (error) {
      setDeleteError(error.message)
      setBusy(false)
    }
  }

  return (
    <>
      <section className="pm-panel">
        <h2>{hasPassword ? 'Ganti Password' : 'Buat Password'}</h2>
        <p>
          {!hasPassword && 'Akun ini masuk lewat Google. Buat password bila ingin bisa masuk dengan email juga. '}
          Perangkat lain yang sedang masuk ke akun ini akan dikeluarkan.
        </p>

        <form className="ks-form" onSubmit={handleChangePassword} noValidate>
          {hasPassword && (
            <>
              <label htmlFor="acc-current">Password saat ini</label>
              <input id="acc-current" type="password" autoComplete="current-password" value={passwords.current} onChange={change('current')} />
            </>
          )}

          <label htmlFor="acc-next">Password baru</label>
          <input id="acc-next" type="password" autoComplete="new-password" value={passwords.next} onChange={change('next')} />

          <label htmlFor="acc-confirm">Ulangi password baru</label>
          <input id="acc-confirm" type="password" autoComplete="new-password" value={passwords.confirm} onChange={change('confirm')} />

          {message.text && (
            <p className={message.type === 'error' ? 'pm-error' : 'pm-success-text'} role="status">
              {message.text}
            </p>
          )}

          <div className="pm-row-actions">
            <button type="submit" className="pm-btn pm-btn-primary" disabled={busy}>
              Simpan Password
            </button>
          </div>
        </form>
      </section>

      {canDelete && (
        <section className="pm-panel">
          <h2>Hapus Akun</h2>
          <p>Akun dan data pribadimu dihapus permanen. Konsultasi yang masih berjalan otomatis dibatalkan.</p>
          <div className="pm-row-actions">
            <button type="button" className="pm-btn pm-btn-danger" onClick={() => setShowDelete(true)}>
              Hapus Akun Saya
            </button>
          </div>
        </section>
      )}

      {showDelete && (
        <Modal eyebrow="Tidak bisa dibatalkan" title="Hapus akun ini?" onClose={closeDelete}>
          <form className="ks-form" onSubmit={handleDelete} noValidate>
            {hasPassword && (
              <>
                <label htmlFor="acc-delete">Masukkan password untuk melanjutkan</label>
                <input
                  id="acc-delete"
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(event) => {
                    setDeletePassword(event.target.value)
                    setDeleteError('')
                  }}
                />
              </>
            )}
            {deleteError && <p className="pm-error" role="alert">{deleteError}</p>}
            <div className="ks-nav">
              <button type="button" className="pm-btn pm-btn-ghost" onClick={closeDelete}>Batal</button>
              <button type="submit" className="pm-btn pm-btn-danger" disabled={busy}>Hapus Permanen</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}

export default AccountSettings
