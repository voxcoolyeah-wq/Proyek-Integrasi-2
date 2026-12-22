import { useState } from 'react'
import AdminLayout from './AdminLayout'
import AccountSettings from '../components/AccountSettings'
import { getCurrentUser, updateProfile } from '../api/store'
import { validateEmail, validateName, validatePhone } from '../utils/validation'

function AdminAccount() {
  const [form, setForm] = useState(() => {
    const user = getCurrentUser() || {}
    return {
      name: user.name || '',
      email: user.email || '',
      phone: user.phone === '-' ? '' : user.phone || '',
    }
  })
  const [message, setMessage] = useState({ type: '', text: '' })

  const set = (key) => (event) => {
    setForm({ ...form, [key]: event.target.value })
    setMessage({ type: '', text: '' })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const problem = validateName(form.name) || validateEmail(form.email) || validatePhone(form.phone)
    if (problem) {
      setMessage({ type: 'error', text: problem })
      return
    }
    try {
      await updateProfile({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() })
      setMessage({ type: 'success', text: 'Data akun berhasil disimpan.' })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    }
  }

  return (
    <AdminLayout title="Akun Admin" subtitle="Ubah data akun dan password Admin.">
      <section className="pm-panel" style={{ marginTop: 0 }}>
        <h2>Data Akun</h2>
        <p>Email ini dipakai untuk masuk ke panel Admin.</p>
        <form className="ks-form" onSubmit={handleSubmit} noValidate>
          <label htmlFor="aa-name">Nama</label>
          <input id="aa-name" value={form.name} onChange={set('name')} maxLength={60} />

          <label htmlFor="aa-email">Email</label>
          <input id="aa-email" type="email" value={form.email} onChange={set('email')} />

          <label htmlFor="aa-phone">Nomor HP (opsional)</label>
          <input id="aa-phone" type="tel" value={form.phone} onChange={set('phone')} />

          {message.text && (
            <p className={message.type === 'error' ? 'pm-error' : 'pm-success-text'} role="status">{message.text}</p>
          )}
          <div className="pm-row-actions">
            <button type="submit" className="pm-btn pm-btn-primary">Simpan Perubahan</button>
          </div>
        </form>
      </section>

      <AccountSettings canDelete={false} />
    </AdminLayout>
  )
}

export default AdminAccount
