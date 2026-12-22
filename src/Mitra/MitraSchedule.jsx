
import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import MitraLayout from './MitraLayout'
import WeekCalendar, { getWeek } from './WeekCalendar'
import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import '../components/Consultation.css'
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

const toMinutes = (time) => {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}

function MitraSchedule() {
  const navigate = useNavigate()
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

  const [selectedDate, setSelectedDate] = useState(today)
  const listRef = useRef(null)

  const todaySessions = mySchedules
    .filter((item) => item.date === today && item.type === 'Konsultasi' && item.status !== 'Dibatalkan')
    .sort((a, b) => a.start.localeCompare(b.start))

  // Jumlah jam sesi konsultasi pada minggu yang sedang dibuka.
  const week = getWeek(selectedDate)
  const weekHours = mySchedules
    .filter((item) => item.type === 'Konsultasi' && item.status !== 'Dibatalkan' && week.includes(item.date))
    .reduce((total, item) => total + (toMinutes(item.end) - toMinutes(item.start)) / 60, 0)

  const showList = (nextFilter) => {
    setFilter(nextFilter)
    listRef.current?.scrollIntoView({ behavior: 'smooth' })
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
      date: selectedDate > today ? selectedDate : today,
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
      <header className="ui-head">
        <h1>Jadwal Saya</h1>
        <p>Atur ketersediaan waktu dan pantau agenda konsultasi Anda.</p>
      </header>

      <div className="ui-stack">
        <section className="ui-card">
          <div className="ui-row m-block-title">
            <div>
              <h2 className="ui-title">Atur Waktu Konsultasi Anda</h2>
              <p className="ui-text">Kelola ketersediaan dan sesi mendatang dengan mudah.</p>
            </div>
            <button type="button" className="ui-button outline" onClick={openAddForm}><Icon name="calendarMonth" size={20} /> Atur Ketersediaan</button>
          </div>

          <div className="ui-side">
            <div className="ui-stack">
              <WeekCalendar
                schedules={mySchedules}
                selected={selectedDate}
                onSelect={setSelectedDate}
                onAdd={openAddForm}
                onOpen={(item) => (item.consultationId ? navigate('/mitra/konsultasi') : openEditForm(item))}
              />
              <div className="m-box indigo m-hours">
                <small>TOTAL JAM SESI MINGGU INI</small>
                <strong>{weekHours.toLocaleString('id-ID')} Jam</strong>
              </div>
            </div>

            <aside className="ui-stack">
              <div className="m-box lilac m-today">
                <div className="ui-row"><h2>Janji Temu Hari Ini</h2><span className="ui-tag">{todaySessions.length} Sesi</span></div>
                {todaySessions.length === 0 && <p className="ui-text">Tidak ada sesi hari ini.</p>}
                {todaySessions.map((item) => (
                  <div key={item.id}>
                    <Avatar name={item.title.replace(/^Konsultasi\s+/, '')} size={42} />
                    <span><strong>{item.title.replace(/^Konsultasi\s+/, '')}</strong><small><Icon name="clock" size={15} /> {item.start} - {item.end}</small></span>
                  </div>
                ))}
                <button type="button" className="ui-button outline block" onClick={() => showList('Konsultasi')}>Lihat Semua Sesi</button>
              </div>
              <div className="m-actions two">
                <button type="button" onClick={openAddForm}><Icon name="plus" size={22} />Tambah Slot</button>
                <button type="button" onClick={() => showList('Semua')}><Icon name="history" size={22} />Riwayat</button>
                <Link to="/mitra/konsultasi"><Icon name="people" size={22} />Konsultasi</Link>
                <Link to="/mitra/profile"><Icon name="settings" size={22} />Preferensi</Link>
              </div>
            </aside>
          </div>
        </section>

        <section className="ui-card ui-stack" ref={listRef}>
          <div className="ui-row">
            <h2 className="ui-title">Semua Jadwal</h2>
            <label className="ui-search m-search">
              <Icon name="search" size={20} />
              <input type="search" placeholder="Cari agenda atau catatan..." aria-label="Cari jadwal" value={search} onChange={(event) => setSearch(event.target.value)} />
            </label>
          </div>
          <div className="ui-pills">
            {['Semua', 'Konsultasi', 'Ketersediaan', 'Dibatalkan'].map((item) => (
              <button type="button" key={item} className={`ui-pill ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)}>{item}</button>
            ))}
          </div>

          <div className="pm-table-wrap">
            <table className="pm-table">
              <thead>
                <tr><th>Agenda</th><th>Tanggal</th><th>Waktu</th><th>Jenis</th><th>Status</th><th>Aksi</th></tr>
              </thead>

              <tbody>
                {filteredSchedules.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="m-cell">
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
                        className={`status-tag ${item.status
                          .toLowerCase()
                          .replace(' ', '-')}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div className="pm-row-actions">
                        {isLocked(item) ? (
                          <Link to="/mitra/konsultasi" className="pm-link-btn">
                            Kelola di Konsultasi
                          </Link>
                        ) : (
                          <>
                            {!item.consultationId && (
                              <button
                                type="button"
                                className="pm-link-btn"
                                onClick={() => openEditForm(item)}
                                title="Edit jadwal"
                              >
                                Edit
                              </button>
                            )}
                            {!item.consultationId && item.status !== 'Dibatalkan' && (
                              <button
                                type="button"
                                className="pm-link-btn"
                                onClick={() => cancelSchedule(item.id)}
                                title="Batalkan jadwal"
                              >
                                Batal
                              </button>
                            )}
                            <button
                              type="button"
                              className="pm-link-btn danger"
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
                    <td colSpan="6">
                      Tidak ada jadwal yang sesuai.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="ui-note">Menampilkan {filteredSchedules.length} dari {mySchedules.length} jadwal</p>
        </section>

        {showForm && (
          <Modal title={editingId ? 'Edit Jadwal' : 'Tambah Jadwal Baru'} onClose={closeForm}>
            <form onSubmit={handleSubmit} className="ks-form">
              {error && <p className="pm-error" role="alert">{error}</p>}

              <div className="ks-form m-field">
                <label htmlFor="ms-type">Jenis Jadwal</label>
                <select
                  id="ms-type"
                  value={form.type}
                  onChange={(e) =>
                    setForm({ ...form, type: e.target.value })
                  }
                >
                  <option value="Ketersediaan">Slot Ketersediaan</option>
                  <option value="Konsultasi">Agenda Konsultasi</option>
                </select>
              </div>

              <div className="ks-form m-field">
                <label htmlFor="ms-title">Nama Agenda</label>
                <input
                  id="ms-title"
                  type="text"
                  placeholder="Contoh: Konsultasi atau waktu tersedia"
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  required
                />
              </div>

              <div className="ks-form m-field">
                <label htmlFor="ms-date">Tanggal</label>
                <input
                  id="ms-date"
                  type="date"
                  min={editingId ? undefined : today}
                  value={form.date}
                  onChange={(e) =>
                    setForm({ ...form, date: e.target.value })
                  }
                  required
                />
              </div>

              <div className="m-two-fields">
                <div className="ks-form m-field">
                  <label htmlFor="ms-start">Jam Mulai</label>
                  <input
                    id="ms-start"
                    type="time"
                    value={form.start}
                    onChange={(e) =>
                      setForm({ ...form, start: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="ks-form m-field">
                  <label htmlFor="ms-end">Jam Selesai</label>
                  <input
                    id="ms-end"
                    type="time"
                    value={form.end}
                    onChange={(e) =>
                      setForm({ ...form, end: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="ks-form m-field">
                <label htmlFor="ms-note">Catatan</label>
                <textarea
                  id="ms-note"
                  rows="3"
                  placeholder="Tambahkan catatan jika diperlukan..."
                  value={form.note}
                  onChange={(e) =>
                    setForm({ ...form, note: e.target.value })
                  }
                />
              </div>

              <div className="ks-nav">
                <button
                  type="button"
                  className="ui-button outline"
                  onClick={closeForm}
                >
                  Kembali
                </button>
                <button type="submit" className="ui-button">
                  {editingId ? 'Simpan Perubahan' : 'Simpan Jadwal'}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </MitraLayout>
  )
}

export default MitraSchedule
