
import { useMemo, useState } from 'react'
import MitraLayout from './MitraLayout'
import { Stat } from './MitraDashboard'
import '../styles/Premium.css'
import '../components/Consultation.css'
import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import ConsultationChat from '../components/ConsultationChat'
import CallLink from '../call/CallLink'
import {
  toMitraConsultation,
  updateConsultationStatus,
} from '../utils/calmmindData'
import { updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'

const statusOptions = [
  'Semua',
  'Menunggu',
  'Dikonfirmasi',
  'Selesai',
  'Ditolak',
  'Dibatalkan',
]

const confirmTexts = {
  Dikonfirmasi: 'menerima permintaan konsultasi ini',
  Ditolak: 'menolak permintaan konsultasi ini',
  Selesai: 'menandai konsultasi ini selesai',
  Dibatalkan: 'membatalkan sesi yang sudah dikonfirmasi ini',
}

function MitraConsultation() {
  // Pengajuan nyata dari halaman Konsultasi User untuk mitra ini.
  const bookings = useList('consultations')
  const consultations = useMemo(() => bookings.map(toMitraConsultation), [bookings])
  useRefresh('consultations')

  const [activeFilter, setActiveFilter] = useState('Semua')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [note, setNote] = useState('')
  const [noteMessage, setNoteMessage] = useState('')
  const [chatConsultation, setChatConsultation] = useState(null)

  const selected = consultations.find((item) => item.id === selectedId) || null

  const openDetail = (item) => {
    setSelectedId(item.id)
    setNote(item.counselorNote)
    setNoteMessage('')
  }

  const closeDetail = () => setSelectedId(null)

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

  const handleAction = (id, status) => {
    if (!window.confirm(`Apakah kamu yakin ingin ${confirmTexts[status]}?`)) return
    // Disimpan ke database agar status terlihat di riwayat User.
    updateConsultationStatus(id, status)
  }

  const saveNote = async (text) => {
    setNoteMessage('')
    if (await updateItem('consultations', selected.id, { counselorNote: text.trim() })) {
      setNote(text.trim())
      setNoteMessage(text.trim() ? 'Catatan tersimpan dan terlihat oleh pengguna.' : 'Catatan dihapus.')
    }
  }

  const deleteNote = () => {
    if (window.confirm('Hapus catatan sesi ini?')) saveNote('')
  }

  return (
    <MitraLayout>
      <header className="ui-head">
        <h1>Konsultasi</h1>
        <p>Kelola permintaan dan pantau sesi bersama klien Anda.</p>
      </header>

      <div className="ui-stack">
        <section className="ui-card m-stats">
          <Stat icon="people" label="Total Konsultasi" value={counts.total} />
          <Stat icon="clock" label="Menunggu" value={counts.waiting} />
          <Stat icon="check" label="Dikonfirmasi" value={counts.confirmed} />
          <Stat icon="calendar" label="Selesai" value={counts.completed} />
        </section>

        <section className="ui-card ui-stack">
          <div className="ui-row">
            <h2 className="ui-title">Daftar Permintaan Konsultasi</h2>
            <label className="ui-search m-search">
              <Icon name="search" size={20} />
              <input type="search" placeholder="Cari nama, ID, atau topik..." aria-label="Cari konsultasi" value={search} onChange={(event) => setSearch(event.target.value)} />
            </label>
          </div>
          <div className="ui-pills">
            {statusOptions.map((status) => (
              <button type="button" key={status} className={`ui-pill ${activeFilter === status ? 'active' : ''}`} onClick={() => setActiveFilter(status)}>
                {status}
              </button>
            ))}
          </div>

          <div className="pm-table-wrap">
            <table className="pm-table">
              <thead>
                <tr><th>Pengguna</th><th>Topik Konsultasi</th><th>Jadwal</th><th>Metode</th><th>Status</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                {filteredConsultations.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="m-person">
                        <Avatar name={item.name} size={42} />
                        <div><strong>{item.name}</strong><small>{item.id}</small></div>
                      </div>
                    </td>
                    <td>
                      {item.topic}
                      {item.category === 'Khusus' && <small>Konsultasi Khusus</small>}
                      {item.category === 'Instansi' && <small>Program Instansi</small>}
                    </td>
                    <td>{item.date}<small>{item.time}</small></td>
                    <td>{item.method}</td>
                    <td><span className={`status-tag ${item.status.toLowerCase()}`}>{item.status}</span></td>
                    <td>
                      <div className="pm-row-actions">
                        <CallLink consultation={item} partnerLabel="Klien" className="pm-btn pm-btn-primary pm-btn-sm" />
                        <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => openDetail(item)}>Detail</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredConsultations.length === 0 && (
                  <tr><td colSpan="6">Tidak ada konsultasi yang sesuai dengan pencarian.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="ui-note">Menampilkan {filteredConsultations.length} dari {consultations.length} konsultasi</p>
        </section>

        {selected && (
          <Modal eyebrow="Detail konsultasi" title={selected.name} onClose={closeDetail}>
            <div className="m-detail">
              <div className="m-detail-list">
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

              {selected.category !== 'Khusus' && selected.paymentStatus && (
                <div className="m-detail-list">
                  {selected.category === 'Instansi' && (
                    <div>
                      <span>Dibayar oleh</span>
                      <strong>{selected.serviceName}</strong>
                    </div>
                  )}
                  <div>
                    <span>Pembayaran</span>
                    <strong>{selected.paymentStatus}</strong>
                  </div>
                </div>
              )}

              {selected.category === 'Khusus' && (
                <div className="m-detail-list">
                  <div>
                    <span>Layanan Khusus</span>
                    <strong>{[selected.serviceName, selected.sessionLabel].filter(Boolean).join(' · ')}</strong>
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

              <div className="pm-session-note">
                <strong>Catatan dari Pengguna</strong>
                {selected.note}
              </div>

              {['Dikonfirmasi', 'Selesai'].includes(selected.status) && (
                <form
                  className="ks-form"
                  onSubmit={(event) => {
                    event.preventDefault()
                    saveNote(note)
                  }}
                >
                  <label htmlFor="session-note">Catatan & saran untuk pengguna</label>
                  <textarea
                    id="session-note"
                    rows="4"
                    maxLength={2000}
                    placeholder="Ringkasan sesi, saran, atau latihan sampai sesi berikutnya..."
                    value={note}
                    onChange={(event) => {
                      setNote(event.target.value)
                      setNoteMessage('')
                    }}
                  />
                  {noteMessage && <p className="pm-success-text" role="status">{noteMessage}</p>}
                  <div className="pm-row-actions">
                    <button
                      type="submit"
                      className="pm-btn pm-btn-ghost pm-btn-sm"
                      disabled={!note.trim() || note.trim() === selected.counselorNote}
                    >
                      {selected.counselorNote ? 'Simpan Perubahan Catatan' : 'Simpan Catatan'}
                    </button>
                    {selected.counselorNote && (
                      <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" onClick={deleteNote}>
                        Hapus Catatan
                      </button>
                    )}
                  </div>
                </form>
              )}

              <CallLink
                consultation={selected}
                partnerLabel="Klien"
                className="ui-button block"
              />

              {selected.source === 'user' &&
                selected.method === 'Chat' &&
                selected.status === 'Dikonfirmasi' && (
                  <button
                    type="button"
                    className="ui-button block"
                    onClick={() => setChatConsultation(selected)}
                  >
                    Buka Ruang Chat
                  </button>
                )}

              {selected.status === 'Menunggu' && (
                <div className="m-two-buttons">
                  <button
                    type="button"
                    className="ui-button outline danger"
                    onClick={() => handleAction(selected.id, 'Ditolak')}
                  >
                    Tolak Permintaan
                  </button>

                  <button
                    type="button"
                    className="ui-button"
                    onClick={() => handleAction(selected.id, 'Dikonfirmasi')}
                  >
                    Terima Konsultasi
                  </button>
                </div>
              )}

              {selected.status === 'Dikonfirmasi' && (
                <>
                  <button
                    type="button"
                    className="ui-button block"
                    onClick={() => handleAction(selected.id, 'Selesai')}
                  >
                    Tandai Konsultasi Selesai
                  </button>
                  <button
                    type="button"
                    className="ui-button outline danger block"
                    onClick={() => handleAction(selected.id, 'Dibatalkan')}
                  >
                    Batalkan Sesi
                  </button>
                </>
              )}
            </div>
          </Modal>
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
