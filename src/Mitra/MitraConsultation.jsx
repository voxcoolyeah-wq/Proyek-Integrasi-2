
import { useEffect, useMemo, useState } from 'react'
import MitraLayout from './MitraLayout'
import './MitraConsultation.css'
import '../styles/Premium.css'
import ConsultationChat from '../components/ConsultationChat'
import {
  getConsultationsForMitra,
  updateConsultationStatus,
} from '../utils/calmmindData'

const initialConsultations = [
  {
    id: 'KNS001',
    initials: 'AN',
    name: 'Alya Nuraini',
    email: 'alya@email.com',
    topic: 'Konsultasi Kecemasan',
    date: '12 November 2026',
    time: '10.00 WIB',
    method: 'Online',
    status: 'Menunggu',
    note: 'Saya sering merasa cemas ketika menghadapi tugas kuliah.',
  },
  {
    id: 'KNS002',
    initials: 'RF',
    name: 'Rizky Firmansyah',
    email: 'rizky@email.com',
    topic: 'Pengembangan Diri',
    date: '12 November 2026',
    time: '13.00 WIB',
    method: 'Online',
    status: 'Dikonfirmasi',
    note: 'Ingin berdiskusi mengenai kepercayaan diri.',
  },
  {
    id: 'KNS003',
    initials: 'DS',
    name: 'Dinda Safitri',
    email: 'dinda@email.com',
    topic: 'Stres Akademik',
    date: '13 November 2026',
    time: '09.00 WIB',
    method: 'Online',
    status: 'Menunggu',
    note: 'Mengalami tekanan karena tugas dan kegiatan organisasi.',
  },
  {
    id: 'KNS004',
    initials: 'MP',
    name: 'Maya Putri',
    email: 'maya@email.com',
    topic: 'Manajemen Emosi',
    date: '10 November 2026',
    time: '15.00 WIB',
    method: 'Online',
    status: 'Selesai',
    note: 'Ingin belajar mengelola emosi sehari-hari.',
  },
  {
    id: 'KNS005',
    initials: 'BA',
    name: 'Bima Aditya',
    email: 'bima@email.com',
    topic: 'Konsultasi Kecemasan',
    date: '11 November 2026',
    time: '11.00 WIB',
    method: 'Online',
    status: 'Ditolak',
    note: 'Meminta jadwal konsultasi di luar waktu layanan.',
  },
]

const statusOptions = [
  'Semua',
  'Menunggu',
  'Dikonfirmasi',
  'Selesai',
  'Ditolak',
]

function MitraConsultation() {
  const mitraEmail = localStorage.getItem('calmmindUserEmail') || ''

  // Pengajuan nyata dari halaman Konsultasi User untuk mitra ini.
  const [userBookings, setUserBookings] = useState(() =>
    getConsultationsForMitra(mitraEmail)
  )

  // Data contoh milik halaman Mitra.
  const [demoConsultations, setDemoConsultations] = useState(() => {
    try {
      const saved = localStorage.getItem('calmmindMitraConsultations')
      return saved ? JSON.parse(saved) : initialConsultations
    } catch {
      return initialConsultations
    }
  })

  const [activeFilter, setActiveFilter] = useState('Semua')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [chatConsultation, setChatConsultation] = useState(null)

  useEffect(() => {
    localStorage.setItem(
      'calmmindMitraConsultations',
      JSON.stringify(demoConsultations)
    )
  }, [demoConsultations])

  useEffect(() => {
    const syncBookings = () =>
      setUserBookings(getConsultationsForMitra(mitraEmail))

    window.addEventListener('storage', syncBookings)
    return () => window.removeEventListener('storage', syncBookings)
  }, [mitraEmail])

  const consultations = useMemo(
    () => [...userBookings, ...demoConsultations],
    [userBookings, demoConsultations]
  )

  const filteredConsultations = useMemo(() => {
    return consultations.filter((item) => {
      const matchesStatus =
        activeFilter === 'Semua' || item.status === activeFilter

      const keyword = search.toLowerCase().trim()
      const matchesSearch =
        item.name.toLowerCase().includes(keyword) ||
        item.id.toLowerCase().includes(keyword) ||
        item.topic.toLowerCase().includes(keyword)

      return matchesStatus && matchesSearch
    })
  }, [consultations, activeFilter, search])

  const counts = {
    total: consultations.length,
    waiting: consultations.filter((item) => item.status === 'Menunggu').length,
    confirmed: consultations.filter(
      (item) => item.status === 'Dikonfirmasi'
    ).length,
    completed: consultations.filter((item) => item.status === 'Selesai').length,
  }

  const updateStatus = (id, status) => {
    if (userBookings.some((item) => item.id === id)) {
      // Simpan ke data bersama agar status terlihat di riwayat User.
      updateConsultationStatus(id, status)
      setUserBookings(getConsultationsForMitra(mitraEmail))
    } else {
      setDemoConsultations((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, status } : item
        )
      )
    }

    setSelected((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    )
  }

  const handleAction = (id, status) => {
    const actionText =
      status === 'Dikonfirmasi' ? 'menerima' : 'menolak'

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin ${actionText} permintaan konsultasi ini?`
    )

    if (!confirmed) return

    updateStatus(id, status)
  }

  return (
    <MitraLayout>
      <div className="mc-page">
        <header className="mc-header">
          <div>
            <div className="mc-breadcrumb">Mitra / Konsultasi</div>
            <h1>Manajemen Konsultasi</h1>
            <p>
              Kelola permintaan dan pantau proses konsultasi bersama
              pengguna CalmMind.
            </p>
          </div>

          <div className="mc-header-label">
            <span>♡</span> Layanan Konsultasi
          </div>
        </header>

        <section className="mc-stat-grid">
          <article className="mc-stat-card">
            <span className="mc-stat-icon purple">▦</span>
            <div>
              <p>Total Konsultasi</p>
              <strong>{counts.total}</strong>
            </div>
          </article>

          <article className="mc-stat-card">
            <span className="mc-stat-icon orange">◷</span>
            <div>
              <p>Menunggu</p>
              <strong>{counts.waiting}</strong>
            </div>
          </article>

          <article className="mc-stat-card">
            <span className="mc-stat-icon blue">✓</span>
            <div>
              <p>Dikonfirmasi</p>
              <strong>{counts.confirmed}</strong>
            </div>
          </article>

          <article className="mc-stat-card">
            <span className="mc-stat-icon green">♡</span>
            <div>
              <p>Selesai</p>
              <strong>{counts.completed}</strong>
            </div>
          </article>
        </section>

        <section className="mc-panel">
          <div className="mc-panel-heading">
            <div>
              <h2>Daftar Permintaan Konsultasi</h2>
              <p>Periksa detail dan perbarui status konsultasi.</p>
            </div>
          </div>

          <div className="mc-toolbar">
            <div className="mc-search">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Cari nama, ID, atau topik konsultasi..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="mc-filter-list">
              {statusOptions.map((status) => (
                <button
                  type="button"
                  key={status}
                  className={`mc-filter-button ${
                    activeFilter === status ? 'active' : ''
                  }`}
                  onClick={() => setActiveFilter(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="mc-table-wrapper">
            <table className="mc-table">
              <thead>
                <tr>
                  <th>Pengguna</th>
                  <th>Topik Konsultasi</th>
                  <th>Jadwal</th>
                  <th>Metode</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {filteredConsultations.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="mc-user-cell">
                        <div className="mc-user-avatar">
                          {item.initials}
                        </div>
                        <div>
                          <strong>{item.name}</strong>
                          <span>{item.id}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="mc-topic">{item.topic}</span>
                      {item.category === 'Khusus' && (
                        <span className="pm-badge khusus" style={{ marginLeft: 6 }}>
                          Khusus
                        </span>
                      )}
                    </td>

                    <td>
                      <div className="mc-date-cell">
                        <strong>{item.date}</strong>
                        <span>{item.time}</span>
                      </div>
                    </td>

                    <td>{item.method}</td>

                    <td>
                      <span
                        className={`mc-status ${item.status
                          .toLowerCase()
                          .replace(' ', '-')}`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="mc-detail-button"
                        onClick={() => setSelected(item)}
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredConsultations.length === 0 && (
                  <tr>
                    <td colSpan="6" className="mc-empty">
                      Tidak ada konsultasi yang sesuai dengan pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mc-table-footer">
            Menampilkan {filteredConsultations.length} dari {consultations.length} konsultasi
          </div>
        </section>

        {selected && (
          <div
            className="mc-modal-overlay"
            onClick={() => setSelected(null)}
          >
            <div
              className="mc-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mc-modal-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mc-modal-header">
                <div>
                  <span>DETAIL KONSULTASI</span>
                  <h2 id="mc-modal-title">{selected.name}</h2>
                </div>

                <button
                  type="button"
                  className="mc-modal-close"
                  onClick={() => setSelected(null)}
                  aria-label="Tutup detail"
                >
                  ×
                </button>
              </div>

              <div className="mc-detail-list">
                <div>
                  <span>ID Konsultasi</span>
                  <strong>{selected.id}</strong>
                </div>
                <div>
                  <span>Email Pengguna</span>
                  <strong>{selected.email}</strong>
                </div>
                <div>
                  <span>Topik</span>
                  <strong>{selected.topic}</strong>
                </div>
                <div>
                  <span>Jadwal</span>
                  <strong>{selected.date} · {selected.time}</strong>
                </div>
                <div>
                  <span>Metode</span>
                  <strong>{selected.method}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>{selected.status}</strong>
                </div>
              </div>

              {selected.category === 'Khusus' && (
                <div className="mc-detail-list">
                  <div>
                    <span>Layanan Khusus</span>
                    <strong>{selected.serviceName}</strong>
                  </div>
                  <div>
                    <span>Pembayaran</span>
                    <strong>{selected.paymentStatus || '-'}</strong>
                  </div>
                  {selected.screening && (
                    <>
                      <div>
                        <span>Lama dirasakan</span>
                        <strong>{selected.screening.duration}</strong>
                      </div>
                      <div>
                        <span>Tingkat beban</span>
                        <strong>{selected.screening.intensity} dari 5</strong>
                      </div>
                    </>
                  )}
                </div>
              )}

              {selected.screening && selected.screening.selfHarm !== 'Tidak' && (
                <div className="ks-crisis">
                  <strong>Perlu perhatian.</strong> Pengguna menjawab
                  &quot;{selected.screening.selfHarm}&quot; untuk pertanyaan pikiran
                  menyakiti diri. Prioritaskan sesi ini dan lakukan penilaian risiko.
                </div>
              )}

              <div className="mc-note">
                <strong>Catatan dari Pengguna</strong>
                <p>{selected.note}</p>
              </div>

              {selected.source === 'user' &&
                selected.method === 'Chat' &&
                selected.status === 'Dikonfirmasi' && (
                  <button
                    type="button"
                    className="mc-accept-button"
                    style={{ width: '100%', marginBottom: 10 }}
                    onClick={() => setChatConsultation(selected)}
                  >
                    Buka Ruang Chat
                  </button>
                )}

              {selected.status === 'Menunggu' && (
                <div className="mc-modal-actions">
                  <button
                    type="button"
                    className="mc-reject-button"
                    onClick={() => handleAction(selected.id, 'Ditolak')}
                  >
                    Tolak Permintaan
                  </button>

                  <button
                    type="button"
                    className="mc-accept-button"
                    onClick={() => handleAction(selected.id, 'Dikonfirmasi')}
                  >
                    Terima Konsultasi
                  </button>
                </div>
              )}

              {selected.status === 'Dikonfirmasi' && (
                <button
                  type="button"
                  className="mc-complete-button"
                  onClick={() => handleAction(selected.id, 'Selesai')}
                >
                  Tandai Konsultasi Selesai
                </button>
              )}
            </div>
          </div>
        )}

        {chatConsultation && (
          <ConsultationChat
            consultation={chatConsultation}
            role="mitra"
            senderName={localStorage.getItem('calmmindUserName') || 'Psikolog'}
            partnerName={chatConsultation.name}
            onClose={() => setChatConsultation(null)}
          />
        )}
      </div>
    </MitraLayout>
  )
}

export default MitraConsultation
