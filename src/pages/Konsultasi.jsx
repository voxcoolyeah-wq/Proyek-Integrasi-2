
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import ConsultationChat from '../components/ConsultationChat'
import './Konsultasi.css'
import '../styles/Premium.css'
import {
  USER_PENDING_STATUS,
  getActiveCounselors,
  getAllConsultations,
  getAvailableTimes,
  saveAllConsultations,
} from '../utils/calmmindData'
import { getSubscriptions, updateSubscription } from '../utils/subscriptionData'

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
  const [consultations, setConsultations] = useState([])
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

  // Riwayat diambil dari data bersama, sehingga status dari Mitra ikut terlihat.
  useEffect(() => {
    const syncConsultations = () => {
      setConsultations(
        getAllConsultations().filter(
          (item) => !item.userEmail || item.userEmail === userEmail
        )
      )
    }

    syncConsultations()
    window.addEventListener('storage', syncConsultations)
    return () => window.removeEventListener('storage', syncConsultations)
  }, [userEmail])

  const today = new Date().toLocaleDateString('en-CA')

  const availableTimes = getAvailableTimes(selectedCounselor, form.date)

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

  const closeBooking = () => {
    setSelectedCounselor(null)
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

    if (!getAvailableTimes(selectedCounselor, form.date).includes(form.time)) {
      setNotice('Jadwal tersebut sudah tidak tersedia. Pilih waktu lain.')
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

    saveAllConsultations([newConsultation, ...getAllConsultations()])
    setConsultations([newConsultation, ...consultations])
    setSelectedCounselor(null)
    setActiveTab('history')
    setNotice('')
  }

  const cancelConsultation = (id) => {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin membatalkan pengajuan konsultasi ini?'
    )

    if (!confirmed) return

    const cancel = (item) =>
      item.id === id && item.status === USER_PENDING_STATUS
        ? { ...item, status: 'Dibatalkan' }
        : item

    saveAllConsultations(getAllConsultations().map(cancel))
    setConsultations(consultations.map(cancel))

    // Kembalikan kuota langganan bila sesi Konsultasi Khusus dibayar dengan kuota.
    const booking = consultations.find((item) => item.id === id)
    if (booking?.usesQuota && booking.subscriptionId) {
      const subscription = getSubscriptions().find(
        (item) => item.id === booking.subscriptionId
      )
      if (subscription) {
        updateSubscription(subscription.id, {
          quotaUsed: Math.max(0, (subscription.quotaUsed || 0) - 1),
        })
      }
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
                          className="cancel-consultation-button"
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
              <h2>Jadwalkan Konsultasi</h2>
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
                  value={form.method}
                  onChange={(event) =>
                    setForm({ ...form, method: event.target.value })
                  }
                >
                  <option>Video Call</option>
                  <option>Chat</option>
                </select>

                <label htmlFor="consult-topic">Topik konsultasi</label>
                <input
                  id="consult-topic"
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
                  <strong>{formatRupiah(selectedCounselor.price)}</strong>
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
                  Kirim Pengajuan Konsultasi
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