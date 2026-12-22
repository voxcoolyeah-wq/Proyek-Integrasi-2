
import { useMemo, useState } from 'react'
import AdminLayout from './AdminLayout'
import './AdminPartners.css'
import { validateEmail, validateName, validatePhone } from '../utils/validation'
import { addItem, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { DAY_NAMES } from '../utils/calmmindData'


const emptyForm = {
  name: '',
  email: '',
  specialization: '',
  phone: '',
  status: 'Aktif',
  price: '50000',
  experience: '',
  description: '',
  availableDays: [],
}

function AdminPartners() {
  const partners = useList('partners')
  useRefresh('partners')


  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('Semua')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState('')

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
      price: String(partner.price ?? ''),
      experience: partner.experience || '',
      description: partner.description || '',
      availableDays: partner.availableDays || [],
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

    if (!/^\d+$/.test(form.price) || Number(form.price) > 10000000) {
      setFormError('Harga per sesi harus angka, maksimal 10.000.000.')
      return
    }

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
      price: Number(form.price),
      experience: form.experience.trim(),
      description: form.description.trim(),
      availableDays: DAY_NAMES.filter((day) => form.availableDays.includes(day)),
    }

    if (editingId !== null) {
      updateItem('partners', editingId, partnerData)
    } else {
      addItem('partners', { id: `KS-${Date.now()}`, ...partnerData })
    }

    closeForm()
  }

  function handleDelete(partner) {
    const confirmed = window.confirm(
      `Hapus konselor ${partner.name}? Akun Mitra dan jadwalnya ikut terhapus, dan konsultasi yang masih berjalan dibatalkan.`
    )

    if (!confirmed) return

    removeItem('partners', partner.id)
  }

  const activeCount = partners.filter(
    (partner) => partner.status === 'Aktif'
  ).length

  return (
    <>
      <AdminLayout
        title="Manajemen Konselor"
        subtitle="Kelola profil konselor dan mitra layanan CalmMind."
      >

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
              <p>Konselor berstatus Aktif tampil di halaman Konsultasi pengguna.</p>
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
      </AdminLayout>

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

              <label htmlFor="partner-price">Harga per sesi (Rp)</label>
              <input
                id="partner-price"
                inputMode="numeric"
                value={form.price}
                onChange={(event) =>
                  setForm({ ...form, price: event.target.value.replace(/\D/g, '') })
                }
              />

              <label htmlFor="partner-experience">Pengalaman</label>
              <input
                id="partner-experience"
                value={form.experience}
                onChange={(event) =>
                  setForm({ ...form, experience: event.target.value })
                }
                placeholder="Contoh: 5 tahun pengalaman"
                maxLength={80}
              />

              <label htmlFor="partner-description">Deskripsi singkat</label>
              <input
                id="partner-description"
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                placeholder="Fokus pendampingan konselor"
                maxLength={300}
              />

              <label>Hari layanan</label>
              <div className="pm-day-list">
                {DAY_NAMES.map((day) => (
                  <label key={day}>
                    <input
                      type="checkbox"
                      checked={form.availableDays.includes(day)}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          availableDays: event.target.checked
                            ? [...form.availableDays, day]
                            : form.availableDays.filter((item) => item !== day),
                        })
                      }
                    />
                    {day}
                  </label>
                ))}
              </div>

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
    </>
  )
}

export default AdminPartners