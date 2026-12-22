import { Link } from 'react-router-dom'
import MitraEarnings from '../finance/MitraEarnings'
import MitraLayout from './MitraLayout'
import Avatar from '../components/Avatar'
import '../components/Consultation.css'
import Icon from '../components/Icon'
import { toMitraConsultation } from '../utils/calmmindData'
import { useList, useRefresh } from '../api/useList'

const formatDay = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })

const hourAfter = (time) => {
  const [hour, minute] = time.split(':').map(Number)
  return `${String((hour + 1) % 24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

const STATUS_NOTE = {
  Menunggu: { icon: 'calendar', text: 'mengajukan konsultasi' },
  Dikonfirmasi: { icon: 'check', text: 'sudah dikonfirmasi' },
  Selesai: { icon: 'star', text: 'menyelesaikan sesi' },
  Dibatalkan: { icon: 'close', text: 'sesinya dibatalkan' },
  Ditolak: { icon: 'close', text: 'pengajuannya ditolak' },
}

const ACTIONS = [
  { to: '/mitra/jadwal', icon: 'calendarMonth', label: 'Buat Jadwal' },
  { to: '/mitra/pesan', icon: 'message', label: 'Balas Pesan' },
  { to: '/mitra/artikel', icon: 'article', label: 'Buat Artikel' },
  { to: '/mitra/konsultasi', icon: 'people', label: 'Lihat Klien' },
  { to: '/mitra/konsultasi', icon: 'history', label: 'Riwayat Sesi' },
  { to: '/mitra/profile', icon: 'settings', label: 'Pengaturan' },
]

function MitraDashboard() {
  const name = localStorage.getItem('calmmindUserName') || 'Mitra'
  const email = (localStorage.getItem('calmmindUserEmail') || '').toLowerCase()

  // Ringkasan diambil dari data konsultasi di database.
  const consultations = useList('consultations').map(toMitraConsultation)
  useRefresh('consultations,schedules,partners')
  const partner = useList('partners').find((item) => item.email === email)
  const today = new Date().toLocaleDateString('en-CA')

  const count = (status) => consultations.filter((item) => item.status === status).length
  const upcoming = consultations
    .filter((item) => ['Menunggu', 'Dikonfirmasi'].includes(item.status) && item.rawDate >= today)
    .sort((a, b) => `${a.rawDate}${a.rawTime}`.localeCompare(`${b.rawDate}${b.rawTime}`))
    .slice(0, 4)

  return (
    <MitraLayout>
      <header className="ui-head">
        <h1>Selamat datang, {name}</h1>
        <p>Kelola sesi, pesan, dan artikelmu untuk klien CalmMind.</p>
      </header>

      <div className="ui-stack">
        <section className="ui-card m-stats">
          <Stat icon="people" label="Total Klien" value={new Set(consultations.map((item) => item.email)).size} />
          <Stat icon="calendar" label="Sesi Selesai" value={count('Selesai')} />
          <Stat icon="star" label="Rating Rata-rata" value={partner?.rating || 'Baru'} />
          <Stat icon="clock" label="Menunggu Konfirmasi" value={count('Menunggu')} />
        </section>

        <section className="ui-card ui-side">
          <div>
            <div className="ui-row">
              <h2 className="ui-title">Janji Konsultasi Mendatang</h2>
              <Link to="/mitra/konsultasi" className="ui-tag m-tag-link">Lihat Semua</Link>
            </div>
            <div className="m-list">
              {upcoming.length === 0 && <div className="ui-empty"><Icon name="calendar" size={32} />Belum ada janji konsultasi mendatang.</div>}
              {upcoming.map((item) => (
                <Link to="/mitra/konsultasi" className="m-appointment" key={item.id}>
                  <Avatar name={item.name} size={46} />
                  <div><strong>{item.name}</strong><small>{item.topic}</small></div>
                  <ul>
                    <li><Icon name="calendar" size={16} />{formatDay(item.rawDate)}</li>
                    <li><Icon name="clock" size={16} />{item.rawTime} - {hourAfter(item.rawTime)}</li>
                  </ul>
                  <span className={`status-tag ${item.status.toLowerCase()}`}>{item.status === 'Dikonfirmasi' ? 'Dijadwalkan' : item.status}</span>
                </Link>
              ))}
            </div>
            <MitraEarnings />
          </div>

          <aside className="ui-stack">
            <div className="m-box">
              <h2>Aktivitas Terbaru</h2>
              {consultations.length === 0 && <p className="ui-text">Belum ada aktivitas.</p>}
              {consultations.slice(0, 4).map((item) => (
                <div className="m-activity" key={item.id}>
                  <span><Icon name={STATUS_NOTE[item.status]?.icon || 'info'} size={18} /></span>
                  <p><strong>{item.name}</strong> {STATUS_NOTE[item.status]?.text}</p>
                </div>
              ))}
            </div>
            <div className="m-box">
              <h2>Quick Action</h2>
              <div className="m-actions">
                {ACTIONS.map((item) => (
                  <Link key={item.label} to={item.to}><Icon name={item.icon} size={22} />{item.label}</Link>
                ))}
              </div>
            </div>
          </aside>
        </section>
      </div>
    </MitraLayout>
  )
}

export function Stat({ icon, label, value }) {
  return (
    <div className="m-stat">
      <span><Icon name={icon} size={24} /></span>
      <div><small>{label}</small><strong>{value}</strong></div>
    </div>
  )
}

export default MitraDashboard
