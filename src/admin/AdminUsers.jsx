
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './AdminDashboard.css'
import './AdminUsers.css'
import { validateEmail, validateName, validatePhone } from '../utils/validation'

const STORAGE_KEY = 'calmmindAdminUsers'

const initialUsers = [
  {
    id: 1,
    name: 'Alya Putri',
    email: 'alya@example.com',
    phone: '081234567801',
    status: 'Aktif',
  },
  {
    id: 2,
    name: 'Rizky Pratama',
    email: 'rizky@example.com',
    phone: '081234567802',
    status: 'Aktif',
  },
  {
    id: 3,
    name: 'Nadia Safitri',
    email: 'nadia@example.com',
    phone: '081234567803',
    status: 'Nonaktif',
  },
  {
    id: 4,
    name: 'Dimas Saputra',
    email: 'dimas@example.com',
    phone: '081234567804',
    status: 'Aktif',
  },
]

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  status: 'Aktif',
}

function AdminUsers() {
  const navigate = useNavigate()

  const [users, setUsers] = useState(() => {
    try {
      const savedUsers = localStorage.getItem(STORAGE_KEY)
      return savedUsers ? JSON.parse(savedUsers) : initialUsers
    } catch {
      return initialUsers
    }
  })

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('Semua')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (localStorage.getItem('calmmindAdminLoggedIn') !== 'true') {
      navigate('/login', { replace: true })
    }
  }, [navigate])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users))
  }, [users])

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
      validateName(form.name) || validateEmail(form.email) || validatePhone(form.phone)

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
    }

    if (editingId !== null) {
      setUsers((currentUsers) =>
        currentUsers.map((user) =>
          user.id === editingId ? { ...user, ...userData } : user
        )
      )
    } else {
      const newUser = {
        id: Date.now(),
        ...userData,
      }

      setUsers((currentUsers) => [...currentUsers, newUser])
    }

    closeForm()
  }

  function handleDelete(user) {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus data ${user.name}?`
    )

    if (!confirmed) return

    setUsers((currentUsers) =>
      currentUsers.filter((item) => item.id !== user.id)
    )
  }

  function handleLogout() {
    localStorage.removeItem('calmmindAdminLoggedIn')
    navigate('/login', { replace: true })
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin/dashboard" className="admin-brand">
          <span className="admin-brand-icon">C</span>
          <span>
            <strong>CalmMind</strong>
            <small>Admin Panel</small>
          </span>
        </Link>

        <div className="admin-menu-label">MENU UTAMA</div>

        <nav className="admin-nav">
          <Link to="/admin/dashboard" className="admin-nav-link">
            <span>▦</span> Dashboard
          </Link>

          <Link to="/admin/users" className="admin-nav-link active">
            <span>♙</span> Manajemen Pengguna
          </Link>

          <Link to="/admin/partners" className="admin-nav-link">
            <span>✚</span> Manajemen Konselor
          </Link>

          <Link to="/admin/content" className="admin-nav-link">
            <span>▤</span> Manajemen Konten
          </Link>

          <Link to="/admin/langganan" className="admin-nav-link">

            <span>✦</span> Langganan & Layanan

          </Link>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <small>Admin CalmMind</small>
            </div>
          </div>

          <button
            type="button"
            className="admin-logout"
            onClick={handleLogout}
          >
            <span>↪</span> Keluar
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-breadcrumb">
              CalmMind / Manajemen Pengguna
            </div>
            <h1>Manajemen Pengguna</h1>
            <p>Kelola informasi dan status akun pengguna CalmMind.</p>
          </div>

          <div className="admin-topbar-badge">
            <span className="admin-online-dot" />
            Administrator
          </div>
        </header>

        <section className="users-summary-grid">
          <article className="users-summary-card">
            <span>Total Pengguna</span>
            <strong>{users.length}</strong>
          </article>

          <article className="users-summary-card">
            <span>Pengguna Aktif</span>
            <strong>
              {users.filter((user) => user.status === 'Aktif').length}
            </strong>
          </article>

          <article className="users-summary-card">
            <span>Pengguna Nonaktif</span>
            <strong>
              {users.filter((user) => user.status === 'Nonaktif').length}
            </strong>
          </article>
        </section>

        <section className="admin-panel users-table-panel">
          <div className="users-toolbar">
            <div>
              <h2>Daftar Pengguna</h2>
              <p>Data contoh untuk pengembangan frontend.</p>
            </div>

            <button
              type="button"
              className="users-add-button"
              onClick={openAddForm}
            >
              + Tambah Pengguna
            </button>
          </div>

          <div className="users-filters">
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

          <div className="users-table-wrapper">
            <table className="users-table">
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
                      <div className="users-identity">
                        <div className="users-avatar">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong>{user.name}</strong>
                          <span>{user.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>{user.phone || '-'}</td>

                    <td>
                      <span
                        className={`users-status ${
                          user.status === 'Aktif' ? 'is-active' : 'is-inactive'
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>

                    <td>
                      <div className="users-actions">
                        <button
                          type="button"
                          className="users-edit-button"
                          onClick={() => openEditForm(user)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="users-delete-button"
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
                    <td colSpan="4" className="users-empty">
                      Tidak ada pengguna yang cocok dengan pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="users-table-footer">
            Menampilkan {filteredUsers.length} dari {users.length} pengguna
          </div>
        </section>

        <footer className="admin-footer">
          © {new Date().getFullYear()} CalmMind Admin Panel
          <span>Data disimpan secara lokal di browser.</span>
        </footer>
      </main>

      {showForm && (
        <div
          className="users-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm()
          }}
        >
          <section
            className="users-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="users-modal-title"
          >
            <div className="users-modal-heading">
              <div>
                <h2 id="users-modal-title">
                  {editingId !== null ? 'Edit Pengguna' : 'Tambah Pengguna'}
                </h2>
                <p>Lengkapi informasi pengguna di bawah ini.</p>
              </div>

              <button
                type="button"
                className="users-modal-close"
                onClick={closeForm}
                aria-label="Tutup formulir"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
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

              {formError && (
                <p className="users-form-error" role="alert">
                  {formError}
                </p>
              )}

              <div className="users-modal-actions">
                <button
                  type="button"
                  className="users-cancel-button"
                  onClick={closeForm}
                >
                  Batal
                </button>
                <button type="submit" className="users-save-button">
                  {editingId !== null ? 'Simpan Perubahan' : 'Simpan Pengguna'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default AdminUsers