
import { useEffect, useState } from 'react'
import UserLayout from '../User/UserLayout'
import './Konsultasi.css'

const counselors = [
  {
    id: 'KSL001',
    name: 'Dr. Nadia Putri',
    initials: 'NP',
    specialty: 'Psikolog Klinis',
    experience: '5 tahun pengalaman',
    rating: '4.9',
    sessions: '120+ sesi',
    price: 75000,
    color: 'purple',
    description:
      'Berfokus pada pendampingan pengelolaan stres, kecemasan, pengembangan diri, dan kesejahteraan emosional.',
    availableDays: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'],
  },
  {
    id: 'KSL002',
    name: 'Psikolog Raka Pratama',
    initials: 'RP',
    specialty: 'Psikolog Klinis',
    experience: '4 tahun pengalaman',
    rating: '4.8',
    sessions: '100+ sesi',
    price: 65000,
    color: 'blue',
    description:
      'Memiliki fokus pendampingan pada manajemen emosi, masalah akademik, relasi sosial, dan adaptasi kehidupan.',
    availableDays: ['Senin', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  },
  {
    id: 'KSL003',
    name: 'Psikolog Anisa Rahma',
    initials: 'AR',
    specialty: 'Konselor Keluarga',
    experience: '6 tahun pengalaman',
    rating: '4.9',
    sessions: '150+ sesi',
    price: 80000,
    color: 'pink',
    description:
      'Berfokus pada komunikasi interpersonal, hubungan keluarga, hubungan sosial, dan pengembangan kepercayaan diri.',
    availableDays: ['Selasa', 'Rabu', 'Kamis', 'Sabtu'],
  },
  {
    id: 'KSL004',
    name: 'Psikolog Dimas Saputra',
    initials: 'DS',
    specialty: 'Konselor Remaja',
    experience: '3 tahun pengalaman',
    rating: '4.7',
    sessions: '80+ sesi',
    price: 60000,
    color: 'green',
    description:
      'Mendampingi remaja dan dewasa muda dalam menghadapi tantangan pendidikan, pertemanan, dan pengembangan diri.',
    availableDays: ['Senin', 'Selasa', 'Jumat', 'Sabtu'],
  },
]

const timeOptions = [
  '09:00',
  '10:00',
  '11:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
]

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
  const [selectedCounselor, setSelectedCounselor] = useState(null)
  const [detailCounselor, setDetailCounselor] = useState(null)
  const [consultations, setConsultations] = useState([])
  const [activeTab, setActiveTab] = useState('counselors')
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

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem('calmmindUserConsultations') || '[]'
      )
      setConsultations(Array.isArray(saved) ? saved : [])
    } catch {
      setConsultations([])
    }
  }, [])

  const today = new Date().toLocaleDateString('en-CA')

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

    const duplicate = consultations.some(
      (item) =>
        item.counselorId === selectedCounselor.id &&
        item.date === form.date &&
        item.time === form.time &&
        item.status !== 'Dibatalkan'
    )

    if (duplicate) {
      setNotice('Kamu sudah memiliki pengajuan pada jadwal tersebut.')
      return
    }

    const newConsultation = {
      id: `KNS-${Date.now()}`,
      counselorId: selectedCounselor.id,
      counselorName: selectedCounselor.name,
      specialty: selectedCounselor.specialty,
      date: form.date,
      time: form.time,
      method: form.method,
      topic: form.topic.trim(),
      description: form.description.trim(),
      price: selectedCounselor.price,
      status: 'Menunggu Konfirmasi',
      createdAt: new Date().toISOString(),
    }

    const updated = [newConsultation, ...consultations]

    localStorage.setItem(
      'calmmindUserConsultations',
      JSON.stringify(updated)
    )

    setConsultations(updated)
    setSelectedCounselor(null)
    setActiveTab('history')
    setNotice('')
  }

  const cancelConsultation = (id) => {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin membatalkan pengajuan konsultasi ini?'
    )

    if (!confirmed) return

    const updated = consultations.map((item) =>
      item.id === id && item.status === 'Menunggu Konfirmasi'
        ? { ...item, status: 'Dibatalkan' }
        : item
    )

    localStorage.setItem(
      'calmmindUserConsultations',
      JSON.stringify(updated)
    )

    setConsultations(updated)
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
                      <strong>{item.counselorName}</strong>
                      <span>{item.specialty}</span>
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
            Data konselor dan harga pada halaman ini masih berupa data
            demonstrasi. Pengajuan konsultasi belum dikirimkan kepada
            konselor. Untuk kebutuhan darurat atau ketika keselamatanmu
            terancam, segera hubungi layanan darurat setempat atau
            fasilitas kesehatan terdekat.
          </p>
        </div>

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

              <h3>Hari Layanan Contoh</h3>
              <div className="counselor-day-list">
                {detailCounselor.availableDays.map((day) => (
                  <span key={day}>{day}</span>
                ))}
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
                    setForm({ ...form, date: event.target.value })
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
                  <option value="">Pilih waktu</option>
                  {timeOptions.map((time) => (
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