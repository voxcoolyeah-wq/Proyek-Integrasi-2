
import { Link } from 'react-router-dom'
import MitraEarnings from '../finance/MitraEarnings'
import MitraLayout from './MitraLayout'
import './MitraDashboard.css'
import { toMitraConsultation } from '../utils/calmmindData'
import { useList, useRefresh } from '../api/useList'

const STATUS_CLASS = { Menunggu: 'waiting', Ditolak: 'closed', Dibatalkan: 'closed' }

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES']

const pad = (value) => String(value).padStart(2, '0')

function MitraDashboard() {
  const name = localStorage.getItem('calmmindUserName') || 'Mitra'
  const email = (localStorage.getItem('calmmindUserEmail') || '').toLowerCase()

  // Ringkasan diambil dari data konsultasi dan jadwal di database.
  const consultations = useList('consultations').map(toMitraConsultation)
  const schedules = useList('schedules')
  useRefresh('consultations,schedules,partners')
  const partner = useList('partners').find((item) => item.email === email)
  const todayISO = new Date().toLocaleDateString('en-CA')
  const todayLabel = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const latest = consultations.slice(0, 3)
  const waitingCount = consultations.filter((item) => item.status === 'Menunggu').length
  const doneCount = consultations.filter((item) => item.status === 'Selesai').length

  const upcoming = [
    ...schedules
      .filter((item) => item.mitraEmail === email && item.type === 'Konsultasi' && item.status !== 'Dibatalkan')
      .map((item) => ({ id: `s-${item.id}`, consultationId: item.consultationId, date: item.date, time: item.start, title: item.title.replace(/^Konsultasi\s+/, ''), method: 'Terjadwal' })),
    ...consultations
      .filter((item) => item.status === 'Dikonfirmasi')
      .map((item) => ({ id: `k-${item.id}`, consultationId: item.id, date: item.rawDate, time: item.rawTime, title: item.name, method: item.method })),
  ]
    .filter((item, index, list) =>
      item.date >= todayISO &&
      list.findIndex((other) => other.consultationId && other.consultationId === item.consultationId) === index
    )
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
    .slice(0, 3)

  return (
    <MitraLayout>
      <div className="mitra-dashboard">
        <header className="mitra-topbar">
          <div>
            <div className="mitra-breadcrumb">Mitra / Dashboard</div>
            <h1>Dashboard Mitra</h1>
            <p>Kelola aktivitas konsultasi dan layananmu di CalmMind.</p>
          </div>

          <div className="mitra-topbar-date">
            <span>◷</span>
            {todayLabel}
          </div>
        </header>

        <section className="mitra-welcome">
          <div>
            <span className="mitra-welcome-label">MITRA CALMMIND</span>
            <h2>Selamat datang, {name}! 👋</h2>
            <p>
              Semoga harimu menyenangkan. Mari berikan dukungan terbaik
              untuk setiap pengguna yang membutuhkan.
            </p>
            <Link to="/mitra/konsultasi" className="mitra-welcome-button">
              Lihat Konsultasi <span>→</span>
            </Link>
          </div>

          <div className="mitra-welcome-decoration">♡</div>
        </section>

        <section className="mitra-stat-grid">
          <article className="mitra-stat-card">
            <div className="mitra-stat-top">
              <span className="mitra-stat-icon purple">♡</span>
              <span className="mitra-stat-caption">Total konsultasi</span>
            </div>
            <strong>{pad(consultations.length)}</strong>
            <p>Seluruh sesi konsultasi</p>
          </article>

          <article className="mitra-stat-card">
            <div className="mitra-stat-top">
              <span className="mitra-stat-icon pink">◷</span>
              <span className="mitra-stat-caption">Menunggu</span>
            </div>
            <strong>{pad(waitingCount)}</strong>
            <p>Perlu ditindaklanjuti</p>
          </article>

          <article className="mitra-stat-card">
            <div className="mitra-stat-top">
              <span className="mitra-stat-icon blue">✓</span>
              <span className="mitra-stat-caption">Selesai</span>
            </div>
            <strong>{pad(doneCount)}</strong>
            <p>Konsultasi telah selesai</p>
          </article>

          <article className="mitra-stat-card">
            <div className="mitra-stat-top">
              <span className="mitra-stat-icon gold">★</span>
              <span className="mitra-stat-caption">Rating</span>
            </div>
            <strong>{partner?.rating || '-'}</strong>
            <p>Penilaian pengguna</p>
          </article>
        </section>

        <MitraEarnings />

        <section className="mitra-dashboard-content">
          <div className="mitra-panel">
            <div className="mitra-panel-header">
              <div>
                <h3>Konsultasi Terbaru</h3>
                <p>Daftar konsultasi pengguna</p>
              </div>

              <Link to="/mitra/konsultasi">Lihat semua →</Link>
            </div>

            <div className="mitra-consultation-list">
              {latest.length === 0 && (
                <p className="mitra-empty-note">Belum ada pengajuan konsultasi.</p>
              )}
              {latest.map((item) => (
                <div className="mitra-consultation-row" key={item.id}>
                  <div className="mitra-client-avatar">
                    {item.initials}
                  </div>

                  <div className="mitra-client-info">
                    <strong>{item.name}</strong>
                    <span>{item.topic}</span>
                    <small>
                      {item.date} · {item.time}
                    </small>
                  </div>

                  <span
                    className={`mitra-status ${STATUS_CLASS[item.status] || 'confirmed'}`}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mitra-panel mitra-schedule-panel">
            <div className="mitra-panel-header">
              <div>
                <h3>Jadwal Mendatang</h3>
                <p>Agenda konsultasimu</p>
              </div>
              <span className="mitra-calendar-icon">▣</span>
            </div>

            {upcoming.length === 0 && (
              <p className="mitra-empty-note">Belum ada jadwal konsultasi mendatang.</p>
            )}
            {upcoming.map((item) => {
              const date = new Date(`${item.date}T00:00:00`)
              return (
                <div className="mitra-schedule-item" key={item.id}>
                  <div className="mitra-schedule-date">
                    <strong>{pad(date.getDate())}</strong>
                    <span>{MONTHS[date.getMonth()]}</span>
                  </div>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.time.replace(':', '.')} WIB · {item.method}</span>
                  </div>
                </div>
              )
            })}

            <Link to="/mitra/jadwal" className="mitra-schedule-link">
              Lihat seluruh jadwal →
            </Link>
          </div>
        </section>

        <footer className="mitra-dashboard-footer">
          © 2026 CalmMind. Ruang aman untuk tumbuh dan pulih.
        </footer>
      </div>
    </MitraLayout>
  )
}

export default MitraDashboard