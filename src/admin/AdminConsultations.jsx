import { useState } from 'react'
import AdminLayout from './AdminLayout'
import Modal from '../components/Modal'
import { addItem, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { formatRupiah } from '../utils/subscriptionData'
import { getSessionLabel } from '../utils/calmmindData'

const STATUSES = ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Selesai', 'Ditolak', 'Dibatalkan']
const METHODS = ['Video Call', 'Voice Call', 'Chat']
const ACTIVE = STATUSES.slice(0, 2)

const statusClass = (status) => status.toLowerCase().replaceAll(' ', '-')

const formatDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

const emptyForm = {
  userEmail: '',
  counselorEmail: '',
  date: '',
  time: '09:00',
  method: 'Video Call',
  topic: '',
  description: '',
  price: '',
  status: 'Menunggu Konfirmasi',
}

function AdminConsultations() {
  const consultations = useList('consultations')
  const users = useList('users')
  const partners = useList('partners')
  useRefresh('consultations,users,partners')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('Semua')
  const [categoryFilter, setCategoryFilter] = useState('Semua')
  const [detail, setDetail] = useState(null)
  const [editing, setEditing] = useState(null) // null | 'new' | data konsultasi
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')

  const keyword = search.trim().toLowerCase()
  const filtered = consultations.filter(
    (item) =>
      (statusFilter === 'Semua' || item.status === statusFilter) &&
      (categoryFilter === 'Semua' || item.category === categoryFilter) &&
      [item.userName, item.counselorName, item.topic, String(item.id)].some((value) =>
        value.toLowerCase().includes(keyword)
      )
  )

  const activePartners = partners.filter((item) => item.status === 'Aktif')
  // Saat mengubah, konselor lama tetap tampil walau sudah nonaktif.
  const partnerOptions =
    editing && editing !== 'new' && !activePartners.some((item) => item.email === editing.counselorEmail)
      ? [{ id: 'current', email: editing.counselorEmail, name: editing.counselorName }, ...activePartners]
      : activePartners

  const openNew = () => {
    setForm(emptyForm)
    setError('')
    setEditing('new')
  }

  const openEdit = (item) => {
    setForm({
      userEmail: item.userEmail,
      counselorEmail: item.counselorEmail,
      date: item.date,
      time: item.time,
      method: item.method,
      topic: item.topic,
      description: item.description || '',
      price: String(item.price),
      status: item.status,
    })
    setError('')
    setEditing(item)
  }

  const set = (key) => (event) => {
    setForm({ ...form, [key]: event.target.value })
    setError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    if (!form.userEmail || !form.counselorEmail || !form.date || !form.time || !form.topic.trim()) {
      setError('Lengkapi pengguna, konselor, tanggal, jam, dan topik.')
      return
    }

    const id = editing === 'new' ? null : editing.id
    const conflict =
      ACTIVE.includes(form.status) &&
      consultations.some(
        (item) =>
          item.id !== id &&
          ACTIVE.includes(item.status) &&
          item.counselorEmail === form.counselorEmail &&
          item.date === form.date &&
          item.time === form.time
      )
    if (conflict) {
      setError('Konselor sudah punya konsultasi lain di jam tersebut.')
      return
    }

    const partner = partners.find((item) => item.email === form.counselorEmail)
    const data = {
      counselorEmail: form.counselorEmail,
      counselorName: partner?.name || editing.counselorName,
      date: form.date,
      time: form.time,
      method: form.method,
      topic: form.topic.trim(),
      description: form.description.trim(),
      price: form.price === '' ? partner?.price || 0 : Number(form.price),
      status: form.status,
    }

    if (id) {
      updateItem('consultations', id, data)
    } else {
      const user = users.find((item) => item.email === form.userEmail)
      addItem('consultations', {
        id: `KNS-${Date.now()}`,
        ...data,
        userEmail: user.email,
        userName: user.name,
        category: 'Reguler',
      })
    }
    setEditing(null)
  }

  const handleDelete = (item) => {
    if (
      window.confirm(
        `Hapus konsultasi ${item.userName} dengan ${item.counselorName}? Riwayat chat dan jadwalnya ikut terhapus permanen.`
      )
    ) {
      removeItem('consultations', item.id)
    }
  }

  return (
    <>
      <AdminLayout
        title="Manajemen Konsultasi"
        subtitle="Pantau dan atur semua sesi konsultasi pengguna dengan konselor."
      >
        <section className="admin-stats-grid">
          {[
            ['purple', '▤', 'Total Konsultasi', consultations.length],
            ['pink', '◷', 'Menunggu', consultations.filter((item) => item.status === 'Menunggu Konfirmasi').length],
            ['blue', '✓', 'Dikonfirmasi', consultations.filter((item) => item.status === 'Dikonfirmasi').length],
            ['green', '♡', 'Selesai', consultations.filter((item) => item.status === 'Selesai').length],
          ].map(([color, icon, label, value]) => (
            <article className="admin-stat-card" key={label}>
              <div className={`admin-stat-icon ${color}`}>{icon}</div>
              <p>{label}</p>
              <h3>{value}</h3>
            </article>
          ))}
        </section>

        <section className="admin-panel" style={{ marginTop: 24 }}>
          <div className="admin-panel-heading">
            <div>
              <h2>Daftar Konsultasi</h2>
              <p>Perubahan jadwal dan status langsung terlihat oleh pengguna dan konselor.</p>
            </div>
            <button type="button" className="pm-btn pm-btn-primary" onClick={openNew}>
              + Tambah Konsultasi
            </button>
          </div>

          <div className="pm-filters">
            <input
              type="search"
              placeholder="Cari pengguna, konselor, topik, atau ID..."
              aria-label="Cari konsultasi"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select aria-label="Filter status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="Semua">Semua Status</option>
              {STATUSES.map((status) => <option key={status}>{status}</option>)}
            </select>
            <select aria-label="Filter jenis" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option value="Semua">Semua Jenis</option>
              <option>Reguler</option>
              <option>Khusus</option>
              <option>Instansi</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="pm-empty">Tidak ada konsultasi yang cocok.</div>
          ) : (
            <div className="pm-table-wrap">
              <table className="pm-table">
                <thead>
                  <tr>
                    <th>Pengguna</th>
                    <th>Konselor</th>
                    <th>Jadwal</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.userName}</strong>
                        <small>{item.topic}</small>
                      </td>
                      <td>
                        {item.counselorName}
                        <small>{item.serviceName || item.method}</small>
                      </td>
                      <td>
                        {formatDate(item.date)}
                        <small>{item.time} WIB</small>
                      </td>
                      <td>
                        <span className={`pm-badge ${statusClass(item.status)}`}>{item.status}</span>
                      </td>
                      <td>
                        <div className="pm-row-actions">
                          <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => setDetail(item)}>
                            Detail
                          </button>
                          <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => openEdit(item)}>
                            Ubah
                          </button>
                          <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" onClick={() => handleDelete(item)}>
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </AdminLayout>

      {detail && (
        <Modal eyebrow={`Konsultasi ${detail.category}`} title={detail.topic} onClose={() => setDetail(null)}>
          <div className="pm-summary">
            <div><span>ID</span><strong>{detail.id}</strong></div>
            <div><span>Pengguna</span><strong>{detail.userName}</strong></div>
            <div><span>Email</span><strong>{detail.userEmail}</strong></div>
            <div><span>Konselor</span><strong>{detail.counselorName}</strong></div>
            <div><span>Jadwal</span><strong>{formatDate(detail.date)}, {detail.time} WIB</strong></div>
            <div><span>Metode</span><strong>{[detail.serviceName || detail.method, getSessionLabel(detail)].filter(Boolean).join(' · ')}</strong></div>
            <div><span>Biaya</span><strong>{formatRupiah(detail.price)}</strong></div>
            <div><span>Pembayaran</span><strong>{[detail.paymentStatus, detail.paymentMethod].filter(Boolean).join(' · ') || '-'}</strong></div>
            <div><span>Status</span><strong>{detail.status}</strong></div>
          </div>
          {detail.description && (
            <div className="pm-session-note">
              <strong>Cerita pengguna</strong>
              {detail.description}
            </div>
          )}
          {detail.counselorNote && (
            <div className="pm-session-note">
              <strong>Catatan konselor</strong>
              {detail.counselorNote}
            </div>
          )}
        </Modal>
      )}

      {editing && (
        <Modal
          eyebrow="Konsultasi"
          title={editing === 'new' ? 'Tambah konsultasi' : 'Ubah konsultasi'}
          onClose={() => setEditing(null)}
        >
          <form className="ks-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="ac-user">Pengguna</label>
            {editing === 'new' ? (
              <select id="ac-user" value={form.userEmail} onChange={set('userEmail')}>
                <option value="">Pilih pengguna</option>
                {users.map((user) => (
                  <option key={user.id} value={user.email}>{user.name} ({user.email})</option>
                ))}
              </select>
            ) : (
              <input id="ac-user" value={`${editing.userName} (${editing.userEmail})`} disabled />
            )}

            <label htmlFor="ac-counselor">Konselor</label>
            <select id="ac-counselor" value={form.counselorEmail} onChange={set('counselorEmail')}>
              <option value="">Pilih konselor</option>
              {partnerOptions.map((partner) => (
                <option key={partner.id} value={partner.email}>{partner.name}</option>
              ))}
            </select>

            <label htmlFor="ac-date">Tanggal</label>
            <input id="ac-date" type="date" value={form.date} onChange={set('date')} />

            <label htmlFor="ac-time">Jam (WIB)</label>
            <input id="ac-time" type="time" value={form.time} onChange={set('time')} />

            <label htmlFor="ac-method">Metode</label>
            <select id="ac-method" value={form.method} onChange={set('method')}>
              {METHODS.map((method) => <option key={method}>{method}</option>)}
            </select>

            <label htmlFor="ac-topic">Topik</label>
            <input id="ac-topic" value={form.topic} onChange={set('topic')} maxLength={100} />

            <label htmlFor="ac-desc">Keterangan (opsional)</label>
            <textarea id="ac-desc" rows="3" value={form.description} onChange={set('description')} maxLength={500} />

            <label htmlFor="ac-price">Biaya (Rp, kosongkan untuk harga konselor)</label>
            <input
              id="ac-price"
              inputMode="numeric"
              value={form.price}
              onChange={(event) => setForm({ ...form, price: event.target.value.replace(/\D/g, '').slice(0, 8) })}
            />

            <label htmlFor="ac-status">Status</label>
            <select id="ac-status" value={form.status} onChange={set('status')}>
              {STATUSES.map((status) => <option key={status}>{status}</option>)}
            </select>

            {error && <p className="pm-error" role="alert">{error}</p>}
            <button type="submit" className="pm-btn pm-btn-primary pm-btn-block">Simpan</button>
          </form>
        </Modal>
      )}
    </>
  )
}

export default AdminConsultations
