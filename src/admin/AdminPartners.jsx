
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './AdminDashboard.css'
import './AdminPartners.css'

const STORAGE_KEY = 'calmmindAdminPartners'

const initialPartners = [
  {
    id: 1,
    name: 'Dr. Maya Putri',
    email: 'maya@example.com',
    specialization: 'Psikologi Klinis',
    phone: '081234567801',
    status: 'Aktif',
  },
  {
    id: 2,
    name: 'Andi Pratama, M.Psi.',
    email: 'andi@example.com',
    specialization: 'Konseling Remaja',
    phone: '081234567802',
    status: 'Aktif',
  },
  {
    id: 3,
    name: 'Sinta Maharani, M.Psi.',
    email: 'sinta@example.com',
    specialization: 'Kesehatan Mental',
    phone: '081234567803',
    status: 'Nonaktif',
  },
]

const emptyForm = {
  name: '',
  email: '',
  specialization: '',
  phone: '',
  status: 'Aktif',
}

function AdminPartners() {
  const navigate = useNavigate()

  const [partners, setPartners] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : initialPartners
    } catch {
      return initialPartners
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(partners))
  }, [partners])

  const filteredPartners = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return partners.filter((partner) => {
      const matchesSearch = [
        partner.name,
        partner.email,
        partner.specialization,
      ].some((value) => value.toLowerCase().includes(keyword))

      const matchesStatus =
        statusFilter === 'Semua' || partner.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [partners, search, statusFilter])

  function openAddForm() {
    setEditingId(null)
    setForm(emptyForm)
    setFormError('')
    setShowForm(true)
  }

  function openEditForm(partner) {
    setEditingId(partner.id)
    setForm({
      name: partner.name,
      email: partner.email,
      specialization: partner.specialization,
      phone: partner.phone,
      status: partner.status,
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

    const email = form.email.trim().toLowerCase()

    const duplicate = partners.some(
      (partner) =>
        partner.email.toLowerCase() === email &&
        partner.id !== editingId
    )

    if (duplicate) {
      setFormError('Email tersebut sudah digunakan konselor lain.')
      return
    }

    const partnerData = {
      name: form.name.trim(),
      email,
      specialization: form.specialization.trim(),
      phone: form.phone.trim(),
      status: form.status,
    }

    if (editingId !== null) {
      setPartners((current) =>
        current.map((partner) =>
          partner.id === editingId
            ? { ...partner, ...partnerData }
            : partner
        )
      )
    } else {
      setPartners((current) => [
        ...current,
        { id: Date.now(), ...partnerData },
      ])
    }

    closeForm()
  }

  function handleDelete(partner) {
    const confirmed = window.confirm(
      `Hapus data konselor ${partner.name}?`
    )

    if (!confirmed) return

    setPartners((current) =>
      current.filter((item) => item.id !== partner.id)
    )
  }

  function handleLogout() {
    localStorage.removeItem('calmmindAdminLoggedIn')
    navigate('/login', { replace: true })
  }

  const activeCount = partners.filter(
    (partner) => partner.status === 'Aktif'
  ).length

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
          <Link to="/admin/users" className="admin-nav-link">
            <span>♙</span> Manajemen Pengguna
          </Link>
          <Link to="/admin/partners" className="admin-nav-link active">
            <span>✚</span> Manajemen Konselor
          </Link>
          <Link to="/admin/content" className="admin-nav-link">
            <span>▤</span> Manajemen Konten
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
              CalmMind / Manajemen Konselor
            </div>
            <h1>Manajemen Konselor</h1>
            <p>Kelola profil konselor dan mitra layanan CalmMind.</p>
          </div>
          <div className="admin-topbar-badge">
            <span className="admin-online-dot" />
            Administrator
          </div>
        </header>

        <section className="partners-summary-grid">
          <article className="partners-summary-card">
            <span>Total Konselor</span>
            <strong>{partners.length}</strong>
          </article>
          <article className="partners-summary-card">
            <span>Konselor Aktif</span>
            <strong>{activeCount}</strong>
          </article>
          <article className="partners-summary-card">
            <span>Konselor Nonaktif</span>
            <strong>{partners.length - activeCount}</strong>
          </article>
        </section>

        <section className="admin-panel partners-panel">
          <div className="partners-toolbar">
            <div>
              <h2>Daftar Konselor</h2>
              <p>Data konselor contoh untuk pengembangan frontend.</p>
            </div>
            <button
              type="button"
              className="partners-add-button"
              onClick={openAddForm}
            >
              + Tambah Konselor
            </button>
          </div>

          <div className="partners-filters">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama, email, atau spesialisasi..."
              aria-label="Cari konselor"
            />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter status konselor"
            >
              <option value="Semua">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </div>

          <div className="partners-table-wrapper">
            <table className="partners-table">
              <thead>
                <tr>
                  <th>Konselor</th>
                  <th>Spesialisasi</th>
                  <th>Nomor HP</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredPartners.map((partner) => (
                  <tr key={partner.id}>
                    <td>
                      <div className="partners-identity">
                        <div className="partners-avatar">
                          {partner.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong>{partner.name}</strong>
                          <span>{partner.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>{partner.specialization}</td>
                    <td>{partner.phone || '-'}</td>
                    <td>
                      <span
                        className={`partners-status ${
                          partner.status === 'Aktif'
                            ? 'is-active'
                            : 'is-inactive'
                        }`}
                      >
                        {partner.status}
                      </span>
                    </td>
                    <td>
                      <div className="partners-actions">
                        <button
                          type="button"
                          className="partners-edit-button"
                          onClick={() => openEditForm(partner)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="partners-delete-button"
                          onClick={() => handleDelete(partner)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredPartners.length === 0 && (
                  <tr>
                    <td colSpan="5" className="partners-empty">
                      Data konselor tidak ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="partners-table-footer">
            Menampilkan {filteredPartners.length} dari {partners.length} konselor
          </div>
        </section>

        <footer className="admin-footer">
          © {new Date().getFullYear()} CalmMind Admin Panel
          <span>Data contoh disimpan secara lokal di browser.</span>
        </footer>
      </main>

      {showForm && (
        <div
          className="partners-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm()
          }}
        >
          <section
            className="partners-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="partners-modal-title"
          >
            <div className="partners-modal-heading">
              <div>
                <h2 id="partners-modal-title">
                  {editingId !== null ? 'Edit Konselor' : 'Tambah Konselor'}
                </h2>
                <p>Masukkan informasi profil konselor.</p>
              </div>
              <button
                type="button"
                className="partners-modal-close"
                onClick={closeForm}
                aria-label="Tutup formulir"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label htmlFor="partner-name">Nama lengkap</label>
              <input
                id="partner-name"
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="Nama konselor"
                required
              />

              <label htmlFor="partner-email">Alamat email</label>
              <input
                id="partner-email"
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                placeholder="konselor@email.com"
                required
              />

              <label htmlFor="partner-specialization">Spesialisasi</label>
              <input
                id="partner-specialization"
                value={form.specialization}
                onChange={(event) =>
                  setForm({ ...form, specialization: event.target.value })
                }
                placeholder="Contoh: Konseling Remaja"
                required
              />

              <label htmlFor="partner-phone">Nomor HP</label>
              <input
                id="partner-phone"
                type="tel"
                value={form.phone}
                onChange={(event) =>
                  setForm({ ...form, phone: event.target.value })
                }
                placeholder="08xxxxxxxxxx"
              />

              <label htmlFor="partner-status">Status konselor</label>
              <select
                id="partner-status"
                value={form.status}
                onChange={(event) =>
                  setForm({ ...form, status: event.target.value })
                }
              >
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>

              {formError && (
                <p className="partners-form-error" role="alert">
                  {formError}
                </p>
              )}

              <div className="partners-modal-actions">
                <button
                  type="button"
                  className="partners-cancel-button"
                  onClick={closeForm}
                >
                  Batal
                </button>
                <button type="submit" className="partners-save-button">
                  {editingId !== null ? 'Simpan Perubahan' : 'Simpan Konselor'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default AdminPartners