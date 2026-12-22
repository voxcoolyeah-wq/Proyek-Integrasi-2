
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import ConsultationChat from '../components/ConsultationChat'
import CallLink from '../call/CallLink'
import './Konsultasi.css'
import '../styles/Premium.css'
import {
  USER_PENDING_STATUS,
  getActiveCounselors,
  getAvailableTimes,
} from '../utils/calmmindData'
import { addItem, refreshLists, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'

const formatRupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)

const formatDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

function Konsultasi() {
  const userEmail = (localStorage.getItem('calmmindUserEmail') || '').toLowerCase()
  const userName = localStorage.getItem('calmmindUserName') || 'Pengguna CalmMind'
  const [counselors] = useState(getActiveCounselors)
  const [selectedCounselor, setSelectedCounselor] = useState(null)
  const [detailCounselor, setDetailCounselor] = useState(null)
  const [editingBooking, setEditingBooking] = useState(null)
  // Riwayat diambil dari data bersama, sehingga status dari Mitra ikut terlihat.
  const consultations = useList('consultations')
  useRefresh('consultations,bookedSlots')
  const [searchParams] = useSearchParams()
  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'history' ? 'history' : 'counselors'
  )
  const [chatConsultation, setChatConsultation] = useState(null)
  const [search, setSearch] = useState('')
  const [filterSpecialty, setFilterSpecialty] = useState('Semua')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({
    date: '',
    time: '',
    method: 'Video Call',
    topic: '',
    description: '',
  })

  const today = new Date().toLocaleDateString('en-CA')

  const availableTimes = getAvailableTimes(selectedCounselor, form.date, editingBooking)

  const specialties = [
    'Semua',
    ...new Set(counselors.map((item) => item.specialty)),
  ]

  const filteredCounselors = counselors.filter((counselor) => {
    const matchesSearch =
      counselor.name.toLowerCase().includes(search.toLowerCase()) ||
      counselor.specialty.toLowerCase().includes(search.toLowerCase())

    const matchesSpecialty =
      filterSpecialty === 'Semua' ||
      counselor.specialty === filterSpecialty

    return matchesSearch && matchesSpecialty
  })

  const openBooking = (counselor) => {
    setSelectedCounselor(counselor)
    setDetailCounselor(null)
    setForm({
      date: '',
      time: '',
      method: 'Video Call',
      topic: '',
      description: '',
    })
    setNotice('')
  }

  const openEditBooking = (booking) => {
    setSelectedCounselor(
      counselors.find((item) => item.email === booking.counselorEmail) || {
        email: booking.counselorEmail,
        name: booking.counselorName,
        price: booking.price,
        availableDays: [],
      }
    )
    setEditingBooking(booking)
    setForm({
      date: booking.date,
      time: booking.time,
      method: booking.method,
      topic: booking.topic,
      description: booking.description || '',
    })
    setNotice('')
  }

  const closeBooking = () => {
    setSelectedCounselor(null)
    setEditingBooking(null)
    setNotice('')
  }

  const handleBooking = (event) => {
    event.preventDefault()

    if (!selectedCounselor) return

    if (!form.date || !form.time || !form.topic.trim()) {
      setNotice('Lengkapi tanggal, waktu, dan topik konsultasi.')
      return
    }

    const selectedDate = new Date(`${form.date}T${form.time}:00`)
    const now = new Date()

    if (selectedDate <= now) {
      setNotice('Pilih jadwal yang masih tersedia di waktu mendatang.')
      return
    }

    if (!getAvailableTimes(selectedCounselor, form.date, editingBooking).includes(form.time)) {
      setNotice('Jadwal tersebut sudah tidak tersedia. Pilih waktu lain.')
      return
    }

    if (editingBooking) {
      const changes = {
        date: form.date,
        time: form.time,
        description: form.description.trim(),
      }
      // Metode dan topik Konsultasi Khusus mengikuti layanan yang dibayar.
      if (editingBooking.category !== 'Khusus') {
        changes.method = form.method
        changes.topic = form.topic.trim()
      }
      updateItem('consultations', editingBooking.id, changes)
      closeBooking()
      return
    }

    const newConsultation = {
      id: `KNS-${Date.now()}`,
      counselorId: selectedCounselor.id,
      counselorEmail: selectedCounselor.email,
      userEmail,
      userName,
      counselorName: selectedCounselor.name,
      specialty: selectedCounselor.specialty,
      date: form.date,
      time: form.time,
      method: form.method,
      topic: form.topic.trim(),
      description: form.description.trim(),
      price: selectedCounselor.price,
      status: USER_PENDING_STATUS,
      createdAt: new Date().toISOString(),
    }

    addItem('consultations', newConsultation)
    setSelectedCounselor(null)
    setActiveTab('history')
    setNotice('')
  }

  const cancelConsultation = async (id) => {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin membatalkan pengajuan konsultasi ini?'
    )

    if (!confirmed) return

    // Server mengembalikan kuota langganan bila sesi ini memakai kuota.
    if (await updateItem('consultations', id, { status: 'Dibatalkan' })) {
      refreshLists(['subscriptions', 'bookedSlots'])
    }
  }

  const deleteConsultation = (item) => {
    if (window.confirm(`Hapus konsultasi dengan ${item.counselorName} dari riwayatmu?`)) {
      removeItem('consultations', item.id)
    }
  }

  return (
    <UserLayout>
      <div className="consultation-page">
        <div className="consultation-heading">
          <div>
            <span className="consultation-eyebrow">
              DUKUNGAN UNTUK KESEHATAN MENTALMU
            </span>
            <h1>Konsultasi Online</h1>
            <p>
              Temukan ruang aman untuk berbagi cerita dan mendapatkan
              pendampingan yang sesuai dengan kebutuhanmu.
            </p>
          </div>
          <div className="consultation-heading-art">💜</div>
        </div>

        <div className="consultation-banner">
          <div>
            <span>RUANG AMAN, TANPA MENGHAKIMI</span>
            <h2>Kamu tidak harus menghadapi semuanya sendirian.</h2>
            <p>
              Mulai langkah kecil dengan mencari dukungan dari
              tenaga profesional yang sesuai dengan kebutuhanmu.
            </p>
          </div>
          <div className="consultation-banner-icon">♡</div>
        </div>

        <div className="pm-status-card">
          <div>
            <span className="pm-badge khusus">Baru</span>
            <h3>Konsultasi Khusus dengan psikolog</h3>
            <p>
              Pilih chat, voice call, atau video call, ceritakan keluhanmu, dan
              dapatkan psikolog yang cocok dengan topikmu.
            </p>
          </div>
          <div className="pm-status-actions">
            <Link to="/konsultasi-khusus" className="pm-btn pm-btn-primary">
              Mulai Konsultasi Khusus
            </Link>
          </div>
        </div>

        <div className="consultation-tabs">
          <button
            className={activeTab === 'counselors' ? 'active' : ''}
            onClick={() => setActiveTab('counselors')}
          >
            Cari Konselor
          </button>
          <button
            className={activeTab === 'history' ? 'active' : ''}
            onClick={() => setActiveTab('history')}
          >
            Riwayat Konsultasi ({consultations.length})
          </button>
        </div>

        {activeTab === 'counselors' && (
          <>
            <div className="consultation-section-heading">
              <div>
                <h2>Temukan Konselor</h2>
                <p>Pilih pendamping yang sesuai dengan kebutuhanmu.</p>
              </div>
            </div>

            <div className="counselor-filters">
              <input
                type="text"
                placeholder="Cari nama atau spesialisasi konselor..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              <select
                value={filterSpecialty}
                onChange={(event) => setFilterSpecialty(event.target.value)}
              >
                {specialties.map((specialty) => (
                  <option key={specialty} value={specialty}>
                    {specialty}
                  </option>
                ))}
              </select>
            </div>

            <div className="counselor-grid">
              {filteredCounselors.map((counselor) => (
                <article className="counselor-card" key={counselor.id}>
                  <div className={`counselor-avatar ${counselor.color}`}>
                    {counselor.initials}
                  </div>

                  <div className="counselor-rating">
                    ★ {counselor.rating}
                    <span>{counselor.sessions}</span>
                  </div>

                  <h3>{counselor.name}</h3>
                  <span className="counselor-specialty">
                    {counselor.specialty}
                  </span>

                  <p className="counselor-experience">
                    {counselor.experience}
                  </p>

                  <div className="counselor-price">
                    <span>Mulai dari</span>
                    <strong>{formatRupiah(counselor.price)}</strong>
                    <small>/ sesi</small>
                  </div>

                  <div className="counselor-card-actions">
                    <button
                      className="counselor-detail-button"
                      onClick={() => setDetailCounselor(counselor)}
                    >
                      Lihat Profil
                    </button>
                    <button
                      className="counselor-book-button"
                      onClick={() => openBooking(counselor)}
                    >
                      Konsultasi
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {filteredCounselors.length === 0 && (
              <div className="consultation-empty">
                <span>🔎</span>
                <h3>Konselor tidak ditemukan</h3>
                <p>Coba gunakan kata kunci atau kategori lainnya.</p>
              </div>
            )}
          </>
        )}

        {activeTab === 'history' && (
          <section className="consultation-history">
            <div className="consultation-section-heading">
              <div>
                <h2>Riwayat Konsultasi</h2>
                <p>Daftar pengajuan konsultasimu di CalmMind.</p>
              </div>
            </div>

            {consultations.length === 0 ? (
              <div className="consultation-empty">
                <span>📅</span>
                <h3>Belum ada konsultasi</h3>
                <p>
                  Pengajuan konsultasimu akan muncul di bagian ini.
                </p>
                <button
                  className="counselor-book-button"
                  onClick={() => setActiveTab('counselors')}
                >
                  Cari Konselor
                </button>
              </div>
            ) : (
              <div className="consultation-history-list">
                {consultations.map((item) => (
                  <article className="consultation-history-item" key={item.id}>
                    <div className="history-counselor-avatar">
                      {item.counselorName
                        .split(' ')
                        .slice(-2)
                        .map((word) => word[0])
                        .join('')}
                    </div>

                    <div className="history-consultation-info">
                      <strong>
                        {item.counselorName}
                        {item.category === 'Khusus' && (
                          <span className="pm-badge khusus" style={{ marginLeft: 8 }}>
                            Khusus
                          </span>
                        )}
                      </strong>
                      <span>
                        {item.serviceName ? `${item.serviceName} · ` : ''}
                        {item.specialty}
                      </span>
                      <p>
                        {formatDate(item.date)} · {item.time}
                      </p>
                      <p>
                        {item.method} · {item.topic}
                      </p>
                      <small>{item.id}</small>
                      {item.counselorNote && (
                        <div className="pm-session-note">
                          <strong>Catatan dari konselor</strong>
                          {item.counselorNote}
                        </div>
                      )}
                    </div>

                    <div className="history-consultation-side">
                      <span
                        className={`consultation-status ${item.status
                          .toLowerCase()
                          .replaceAll(' ', '-')}`}
                      >
                        {item.status}
                      </span>
                      <strong>{formatRupiah(item.price)}</strong>

                      <CallLink consultation={item} partnerLabel="Konselor" className="counselor-book-button" />

                      {item.method === 'Chat' && item.status === 'Dikonfirmasi' && (
                        <button
                          className="counselor-book-button"
                          onClick={() => setChatConsultation(item)}
                        >
                          Buka Chat
                        </button>
                      )}

                      {item.status === 'Menunggu Konfirmasi' && (
                        <button
                          type="button"
                          className="pm-btn pm-btn-ghost pm-btn-sm"
                          onClick={() => openEditBooking(item)}
                        >
                          Ubah
                        </button>
                      )}

                      {['Selesai', 'Ditolak', 'Dibatalkan'].includes(item.status) && (
                        <button
                          type="button"
                          className="pm-btn pm-btn-danger pm-btn-sm"
                          onClick={() => deleteConsultation(item)}
                        >
                          Hapus
                        </button>
                      )}

                      {item.status === 'Menunggu Konfirmasi' && (
                        <button
                          className="pm-btn pm-btn-danger pm-btn-sm"
                          onClick={() => cancelConsultation(item.id)}
                        >
                          Batalkan
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <div className="consultation-disclaimer">
          <strong>Informasi layanan</strong>
          <p>
            Daftar konselor mengikuti data Manajemen Konselor admin, dan
            pengajuanmu dikirim ke halaman Konsultasi milik konselor. Harga
            dan rating masih berupa data demonstrasi. Untuk kebutuhan darurat atau ketika keselamatanmu
            terancam, segera hubungi layanan darurat setempat atau
            fasilitas kesehatan terdekat.
          </p>
        </div>

        {chatConsultation && (
          <ConsultationChat
            consultation={chatConsultation}
            role="user"
            senderName={userName}
            partnerName={chatConsultation.counselorName}
            onClose={() => setChatConsultation(null)}
          />
        )}

        {detailCounselor && (
          <div
            className="consultation-modal-overlay"
            onClick={() => setDetailCounselor(null)}
          >
            <div
              className="consultation-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                className="consultation-modal-close"
                onClick={() => setDetailCounselor(null)}
              >
                ×
              </button>

              <div
                className={`counselor-avatar large ${detailCounselor.color}`}
              >
                {detailCounselor.initials}
              </div>

              <h2>{detailCounselor.name}</h2>
              <span className="counselor-specialty">
                {detailCounselor.specialty}
              </span>

              <div className="counselor-detail-stats">
                <span>★ {detailCounselor.rating} rating contoh</span>
                <span>{detailCounselor.experience}</span>
                <span>{detailCounselor.sessions}</span>
              </div>

              <h3>Tentang Konselor</h3>
              <p>{detailCounselor.description}</p>

              <h3>Hari Layanan</h3>
              <div className="counselor-day-list">
                {detailCounselor.availableDays.length > 0 ? (
                  detailCounselor.availableDays.map((day) => (
                    <span key={day}>{day}</span>
                  ))
                ) : (
                  <span>Mengikuti jadwal praktik konselor</span>
                )}
              </div>

              <div className="counselor-detail-price">
                {formatRupiah(detailCounselor.price)}
                <small> / sesi</small>
              </div>

              <button
                className="counselor-book-button full"
                onClick={() => openBooking(detailCounselor)}
              >
                Pilih Konselor Ini
              </button>
            </div>
          </div>
        )}

        {selectedCounselor && (
          <div className="consultation-modal-overlay">
            <div className="consultation-modal booking-modal">
              <button
                className="consultation-modal-close"
                onClick={closeBooking}
              >
                ×
              </button>

              <span className="consultation-eyebrow">
                FORM PENGAJUAN
              </span>
              <h2>{editingBooking ? 'Ubah Pengajuan' : 'Jadwalkan Konsultasi'}</h2>
              <p className="booking-counselor-name">
                Konselor: <strong>{selectedCounselor.name}</strong>
              </p>

              <form onSubmit={handleBooking}>
                <label htmlFor="consult-date">Tanggal konsultasi</label>
                <input
                  id="consult-date"
                  type="date"
                  min={today}
                  value={form.date}
                  onChange={(event) =>
                    setForm({ ...form, date: event.target.value, time: '' })
                  }
                  required
                />

                <label htmlFor="consult-time">Waktu konsultasi</label>
                <select
                  id="consult-time"
                  value={form.time}
                  onChange={(event) =>
                    setForm({ ...form, time: event.target.value })
                  }
                  required
                >
                  <option value="">
                    {!form.date
                      ? 'Pilih tanggal terlebih dahulu'
                      : availableTimes.length === 0
                        ? 'Tidak ada jadwal di tanggal ini'
                        : 'Pilih waktu'}
                  </option>
                  {availableTimes.map((time) => (
                    <option key={time} value={time}>
                      {time} WIB
                    </option>
                  ))}
                </select>

                <label htmlFor="consult-method">Metode konsultasi</label>
                <select
                  id="consult-method"
                  disabled={editingBooking?.category === 'Khusus'}
                  value={form.method}
                  onChange={(event) =>
                    setForm({ ...form, method: event.target.value })
                  }
                >
                  <option>Video Call</option>
                  {form.method === 'Voice Call' && <option>Voice Call</option>}
                  <option>Chat</option>
                </select>

                <label htmlFor="consult-topic">Topik konsultasi</label>
                <input
                  id="consult-topic"
                  disabled={editingBooking?.category === 'Khusus'}
                  type="text"
                  placeholder="Contoh: Manajemen stres"
                  value={form.topic}
                  onChange={(event) =>
                    setForm({ ...form, topic: event.target.value })
                  }
                  maxLength={100}
                  required
                />

                <label htmlFor="consult-description">
                  Ceritakan hal yang ingin dibahas (opsional)
                </label>
                <textarea
                  id="consult-description"
                  rows="3"
                  placeholder="Tuliskan gambaran singkat kebutuhan konsultasimu..."
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  maxLength={500}
                />

                <div className="booking-total">
                  <span>Biaya sesi (contoh)</span>
                  <strong>{formatRupiah(editingBooking ? editingBooking.price : selectedCounselor.price)}</strong>
                </div>

                {notice && (
                  <p className="booking-notice" role="alert">
                    {notice}
                  </p>
                )}

                <button
                  type="submit"
                  className="counselor-book-button full"
                >
                  {editingBooking ? 'Simpan Perubahan' : 'Kirim Pengajuan Konsultasi'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </UserLayout>
  )
}

export default Konsultasi