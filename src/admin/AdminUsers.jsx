
import { useMemo, useState } from 'react'
import AdminLayout from './AdminLayout'
import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import '../components/Consultation.css'
import { validateEmail, validateName, validatePassword, validatePhone } from '../utils/validation'
import { addItem, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'


const emptyForm = {
  name: '',
  email: '',
  phone: '',
  status: 'Aktif',
  password: '',
}

function AdminUsers() {
  const users = useList('users')
  useRefresh('users')


  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('Semua')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState('')

  const filteredUsers = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(keyword) ||
        user.email.toLowerCase().includes(keyword) ||
        user.phone.includes(keyword)

      const matchesStatus =
        statusFilter === 'Semua' || user.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [users, search, statusFilter])

  function openAddForm() {
    setEditingId(null)
    setForm(emptyForm)
    setFormError('')
    setShowForm(true)
  }

  function openEditForm(user) {
    setEditingId(user.id)
    setForm({
      name: user.name,
      email: user.email,
      phone: user.phone,
      status: user.status,
      password: '',
    })
    setFormError('')
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
    setFormError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const fieldError =
      validateName(form.name) || validateEmail(form.email) || validatePhone(form.phone) ||
      (form.password && validatePassword(form.password))

    if (fieldError) {
      setFormError(fieldError)
      return
    }

    const normalizedEmail = form.email.trim().toLowerCase()

    const duplicateEmail = users.some(
      (user) =>
        user.email.toLowerCase() === normalizedEmail &&
        user.id !== editingId
    )

    if (duplicateEmail) {
      setFormError('Email tersebut sudah digunakan oleh pengguna lain.')
      return
    }

    const userData = {
      name: form.name.trim(),
      email: normalizedEmail,
      phone: form.phone.trim(),
      status: form.status,
      ...(form.password ? { password: form.password } : {}),
    }

    if (editingId !== null) {
      updateItem('users', editingId, userData)
    } else {
      addItem('users', { id: `CM-${Date.now()}`, ...userData })
    }

    closeForm()
  }

  function handleDelete(user) {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus akun ${user.name}? Data pribadinya ikut terhapus.`
    )

    if (!confirmed) return

    removeItem('users', user.id)
  }

  return (
    <>
      <AdminLayout
        title="Manajemen User"
        subtitle="Kelola informasi dan status akun pengguna CalmMind."
      >

        <section className="admin-stats-grid">
          <article className="admin-stat-card">
            <Icon name="people" />
            <p>Total Pengguna</p>
            <h3>{users.length}</h3>
          </article>
          <article className="admin-stat-card">
            <Icon name="checkCircle" />
            <p>Pengguna Aktif</p>
            <h3>{users.filter((user) => user.status === 'Aktif').length}</h3>
          </article>
          <article className="admin-stat-card">
            <Icon name="lock" />
            <p>Pengguna Nonaktif</p>
            <h3>{users.filter((user) => user.status === 'Nonaktif').length}</h3>
          </article>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Daftar Pengguna</h2>
              <p>Tambah, ubah, nonaktifkan, atau hapus akun pengguna.</p>
            </div>

            <button
              type="button"
              className="pm-btn pm-btn-primary"
              onClick={openAddForm}
            >
              + Tambah Pengguna
            </button>
          </div>

          <div className="pm-filters">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama, email, atau nomor HP..."
              aria-label="Cari pengguna"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter status pengguna"
            >
              <option value="Semua">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </div>

          <div className="pm-table-wrap">
            <table className="pm-table">
              <thead>
                <tr>
                  <th>Pengguna</th>
                  <th>Nomor HP</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="admin-person">
                        <Avatar name={user.name} photo={user.photo} size={42} />
                        <div>
                          <strong>{user.name}</strong>
                          <small>{user.email}</small>
                        </div>
                      </div>
                    </td>

                    <td>{user.phone || '-'}</td>

                    <td>
                      <span className={`status-tag ${user.status.toLowerCase()}`}>
                        {user.status}
                      </span>
                    </td>

                    <td>
                      <div className="pm-row-actions">
                        <button
                          type="button"
                          className="pm-btn pm-btn-ghost pm-btn-sm"
                          onClick={() => openEditForm(user)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="pm-btn pm-btn-danger pm-btn-sm"
                          onClick={() => handleDelete(user)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan="4">
                      Tidak ada pengguna yang cocok dengan pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="ui-note">
            Menampilkan {filteredUsers.length} dari {users.length} pengguna
          </p>
        </section>
      </AdminLayout>

      {showForm && (
        <Modal title={editingId !== null ? 'Edit Pengguna' : 'Tambah Pengguna'} onClose={closeForm}>
          <form className="ks-form" onSubmit={handleSubmit}>
            <label htmlFor="user-name">Nama lengkap</label>
            <input
              id="user-name"
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              placeholder="Masukkan nama lengkap"
              required
            />

            <label htmlFor="user-email">Alamat email</label>
            <input
              id="user-email"
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm({ ...form, email: event.target.value })
              }
              placeholder="nama@email.com"
              required
            />

            <label htmlFor="user-phone">Nomor HP</label>
            <input
              id="user-phone"
              type="tel"
              value={form.phone}
              onChange={(event) =>
                setForm({ ...form, phone: event.target.value })
              }
              placeholder="08xxxxxxxxxx"
            />

            <label htmlFor="user-status">Status akun</label>
            <select
              id="user-status"
              value={form.status}
              onChange={(event) =>
                setForm({ ...form, status: event.target.value })
              }
            >
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>

            <label htmlFor="user-password">
              {editingId !== null ? 'Password baru (opsional)' : 'Password awal (opsional)'}
            </label>
            <input
              id="user-password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
              placeholder={editingId !== null ? 'Kosongkan bila tidak diganti' : 'Kosong = User123!'}
            />

            {formError && (
              <p className="pm-error" role="alert">
                {formError}
              </p>
            )}

            <div className="admin-form-actions">
              <button
                type="button"
                className="ui-button outline"
                onClick={closeForm}
              >
                Batal
              </button>
              <button type="submit" className="ui-button">
                {editingId !== null ? 'Simpan Perubahan' : 'Simpan Pengguna'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}

export default AdminUsers