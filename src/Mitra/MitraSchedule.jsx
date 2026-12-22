
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import MitraLayout from './MitraLayout'
import './MitraSchedule.css'
import '../styles/Premium.css'
import { addItem, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'

const emptyForm = {
  title: '',
  date: '',
  start: '09:00',
  end: '10:00',
  type: 'Ketersediaan',
  note: '',
}

const formatDate = (dateString) => {
  if (!dateString) return '-'

  return new Date(`${dateString}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function MitraSchedule() {
  const mitraEmail = (localStorage.getItem('calmmindUserEmail') || '').toLowerCase()

  // Konsultasi yang dikonfirmasi otomatis masuk ke jadwal oleh server.
  const mySchedules = useList('schedules')
  const consultations = useList('consultations')
  useRefresh('schedules,consultations')

  // Jadwal dari konsultasi aktif diatur lewat halaman Konsultasi.
  const isLocked = (item) =>
    item.consultationId &&
    consultations.some(
      (booking) =>
        String(booking.id) === String(item.consultationId) && booking.status === 'Dikonfirmasi'
    )

  const [filter, setFilter] = useState('Semua')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')

  const today = new Date().toLocaleDateString('en-CA')

  const upcomingSchedules = mySchedules.filter(
    (item) => item.date >= today && item.status !== 'Dibatalkan'
  )

  const counts = {
    total: upcomingSchedules.length,
    consultation: upcomingSchedules.filter(
      (item) => item.type === 'Konsultasi'
    ).length,
    available: upcomingSchedules.filter(
      (item) => item.type === 'Ketersediaan'
    ).length,
    cancelled: mySchedules.filter(
      (item) => item.status === 'Dibatalkan'
    ).length,
  }

  const filteredSchedules = useMemo(() => {
    return mySchedules
      .filter((item) => {
        const matchesFilter =
          filter === 'Semua' ||
          (filter === 'Konsultasi' && item.type === 'Konsultasi') ||
          (filter === 'Ketersediaan' && item.type === 'Ketersediaan') ||
          (filter === 'Dibatalkan' && item.status === 'Dibatalkan')

        const keyword = search.toLowerCase().trim()
        const matchesSearch =
          item.title.toLowerCase().includes(keyword) ||
          (item.note || '').toLowerCase().includes(keyword)

        return matchesFilter && matchesSearch
      })
      .sort((a, b) =>
        `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`)
      )
  }, [mySchedules, filter, search])

  const openAddForm = () => {
    setEditingId(null)
    setForm({
      ...emptyForm,
      date: today,
    })
    setError('')
    setShowForm(true)
  }

  const openEditForm = (item) => {
    setEditingId(item.id)
    setForm({
      title: item.title,
      date: item.date,
      start: item.start,
      end: item.end,
      type: item.type,
      note: item.note || '',
    })
    setError('')
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
    setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!form.title.trim() || !form.date || !form.start || !form.end) {
      setError('Mohon lengkapi semua informasi jadwal.')
      return
    }

    if (form.date < today && !editingId) {
      setError('Tanggal jadwal tidak boleh di masa lalu.')
      return
    }

    if (form.end <= form.start) {
      setError('Jam selesai harus lebih besar dari jam mulai.')
      return
    }

    const hasConflict = mySchedules.some((item) => {
      if (item.id === editingId || item.date !== form.date) return false
      if (item.status === 'Dibatalkan') return false

      return form.start < item.end && form.end > item.start
    })

    if (hasConflict) {
      setError('Jadwal bertabrakan dengan agenda lain pada waktu tersebut.')
      return
    }

    const data = {
      ...form,
      title: form.title.trim(),
      note: form.note.trim(),
    }

    if (editingId) {
      updateItem('schedules', editingId, data)
    } else {
      addItem('schedules', {
        ...data,
        id: Date.now(),
        mitraEmail,
        status: form.type === 'Konsultasi' ? 'Terjadwal' : 'Tersedia',
      })
    }

    closeForm()
  }

  const deleteSchedule = (id) => {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin menghapus jadwal ini?'
    )

    if (!confirmed) return

    removeItem('schedules', id)
  }

  const cancelSchedule = (id) => {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin membatalkan jadwal ini?'
    )

    if (!confirmed) return

    updateItem('schedules', id, { status: 'Dibatalkan' })
  }

  return (
    <MitraLayout>
      <div className="ms-page">
        <header className="ms-header">
          <div>
            <div className="ms-breadcrumb">Mitra / Jadwal Saya</div>
            <h1>Jadwal Konsultasi</h1>
            <p>
              Atur ketersediaan waktu dan pantau agenda konsultasimu.
            </p>
          </div>

          <button
            type="button"
            className="ms-add-button"
            onClick={openAddForm}
          >
            <span>＋</span> Tambah Jadwal
          </button>
        </header>

        <section className="ms-stats">
          <article className="ms-stat-card">
            <span className="ms-stat-icon purple">▦</span>
            <div>
              <p>Agenda Mendatang</p>
              <strong>{counts.total}</strong>
            </div>
          </article>

          <article className="ms-stat-card">
            <span className="ms-stat-icon blue">♡</span>
            <div>
              <p>Konsultasi</p>
              <strong>{counts.consultation}</strong>
            </div>
          </article>

          <article className="ms-stat-card">
            <span className="ms-stat-icon green">✓</span>
            <div>
              <p>Slot Tersedia</p>
              <strong>{counts.available}</strong>
            </div>
          </article>

          <article className="ms-stat-card">
            <span className="ms-stat-icon pink">×</span>
            <div>
              <p>Dibatalkan</p>
              <strong>{counts.cancelled}</strong>
            </div>
          </article>
        </section>

        <section className="ms-panel">
          <div className="ms-panel-heading">
            <div>
              <h2>Agenda dan Ketersediaan</h2>
              <p>Daftar seluruh jadwal yang telah kamu atur.</p>
            </div>
          </div>

          <div className="ms-toolbar">
            <div className="ms-search">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Cari agenda atau catatan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="ms-filters">
              {['Semua', 'Konsultasi', 'Ketersediaan', 'Dibatalkan'].map(
                (item) => (
                  <button
                    type="button"
                    key={item}
                    className={filter === item ? 'active' : ''}
                    onClick={() => setFilter(item)}
                  >
                    {item}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="ms-table-wrapper">
            <table className="ms-table">
              <thead>
                <tr>
                  <th>Agenda</th>
                  <th>Tanggal</th>
                  <th>Waktu</th>
                  <th>Jenis</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {filteredSchedules.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="ms-agenda">
                        <strong>{item.title}</strong>
                        <span>{item.note || 'Tidak ada catatan'}</span>
                      </div>
                    </td>
                    <td>{formatDate(item.date)}</td>
                    <td>
                      {item.start} - {item.end}
                    </td>
                    <td>{item.type}</td>
                    <td>
                      <span
                        className={`ms-status ${item.status
                          .toLowerCase()
                          .replace(' ', '-')}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div className="ms-actions">
                        {isLocked(item) ? (
                          <Link to="/mitra/konsultasi" className="pm-link-btn">
                            Kelola di Konsultasi
                          </Link>
                        ) : (
                          <>
                            {!item.consultationId && (
                              <button
                                type="button"
                                onClick={() => openEditForm(item)}
                                title="Edit jadwal"
                              >
                                Edit
                              </button>
                            )}
                            {!item.consultationId && item.status !== 'Dibatalkan' && (
                              <button
                                type="button"
                                className="cancel"
                                onClick={() => cancelSchedule(item.id)}
                                title="Batalkan jadwal"
                              >
                                Batal
                              </button>
                            )}
                            <button
                              type="button"
                              className="delete"
                              onClick={() => deleteSchedule(item.id)}
                              title="Hapus jadwal"
                            >
                              Hapus
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredSchedules.length === 0 && (
                  <tr>
                    <td colSpan="6" className="ms-empty">
                      Tidak ada jadwal yang sesuai.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="ms-table-footer">
            Menampilkan {filteredSchedules.length} dari {mySchedules.length} jadwal
          </div>
        </section>

        {showForm && (
          <div className="ms-modal-overlay" onClick={closeForm}>
            <div
              className="ms-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ms-modal-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ms-modal-heading">
                <div>
                  <span>PENGELOLAAN JADWAL</span>
                  <h2 id="ms-modal-title">
                    {editingId ? 'Edit Jadwal' : 'Tambah Jadwal Baru'}
                  </h2>
                  <p>Isi informasi jadwal yang ingin kamu atur.</p>
                </div>

                <button
                  type="button"
                  className="ms-close"
                  onClick={closeForm}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit} className="ms-form">
                {error && <div className="ms-error">{error}</div>}

                <div className="ms-field">
                  <label>Jenis Jadwal</label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({ ...form, type: e.target.value })
                    }
                  >
                    <option value="Ketersediaan">Slot Ketersediaan</option>
                    <option value="Konsultasi">Agenda Konsultasi</option>
                  </select>
                </div>

                <div className="ms-field">
                  <label>Nama Agenda</label>
                  <input
                    type="text"
                    placeholder="Contoh: Konsultasi atau waktu tersedia"
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="ms-field">
                  <label>Tanggal</label>
                  <input
                    type="date"
                    min={editingId ? undefined : today}
                    value={form.date}
                    onChange={(e) =>
                      setForm({ ...form, date: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="ms-time-grid">
                  <div className="ms-field">
                    <label>Jam Mulai</label>
                    <input
                      type="time"
                      value={form.start}
                      onChange={(e) =>
                        setForm({ ...form, start: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="ms-field">
                    <label>Jam Selesai</label>
                    <input
                      type="time"
                      value={form.end}
                      onChange={(e) =>
                        setForm({ ...form, end: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="ms-field">
                  <label>Catatan</label>
                  <textarea
                    rows="3"
                    placeholder="Tambahkan catatan jika diperlukan..."
                    value={form.note}
                    onChange={(e) =>
                      setForm({ ...form, note: e.target.value })
                    }
                  />
                </div>

                <div className="ms-form-actions">
                  <button
                    type="button"
                    className="ms-cancel-button"
                    onClick={closeForm}
                  >
                    Kembali
                  </button>
                  <button type="submit" className="ms-save-button">
                    {editingId ? 'Simpan Perubahan' : 'Simpan Jadwal'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </MitraLayout>
  )
}

export default MitraSchedule