
import { Link } from 'react-router-dom'
import MitraLayout from './MitraLayout'
import './MitraDashboard.css'

const consultations = [
  {
    initials: 'AN',
    name: 'Alya Nuraini',
    topic: 'Konsultasi Kecemasan',
    date: '12 November 2026',
    time: '10.00 WIB',
    status: 'Menunggu',
  },
  {
    initials: 'RF',
    name: 'Rizky Firmansyah',
    topic: 'Konsultasi Pengembangan Diri',
    date: '12 November 2026',
    time: '13.00 WIB',
    status: 'Dikonfirmasi',
  },
  {
    initials: 'DS',
    name: 'Dinda Safitri',
    topic: 'Konsultasi Stres Akademik',
    date: '13 November 2026',
    time: '09.00 WIB',
    status: 'Menunggu',
  },
]

function MitraDashboard() {
  const name = localStorage.getItem('calmmindUserName') || 'Mitra'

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
            12 November 2026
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
            <strong>24</strong>
            <p>Seluruh sesi konsultasi</p>
          </article>

          <article className="mitra-stat-card">
            <div className="mitra-stat-top">
              <span className="mitra-stat-icon pink">◷</span>
              <span className="mitra-stat-caption">Menunggu</span>
            </div>
            <strong>05</strong>
            <p>Perlu ditindaklanjuti</p>
          </article>

          <article className="mitra-stat-card">
            <div className="mitra-stat-top">
              <span className="mitra-stat-icon blue">✓</span>
              <span className="mitra-stat-caption">Selesai</span>
            </div>
            <strong>19</strong>
            <p>Konsultasi telah selesai</p>
          </article>

          <article className="mitra-stat-card">
            <div className="mitra-stat-top">
              <span className="mitra-stat-icon gold">★</span>
              <span className="mitra-stat-caption">Rating</span>
            </div>
            <strong>4.9</strong>
            <p>Penilaian pengguna</p>
          </article>
        </section>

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
              {consultations.map((item, index) => (
                <div className="mitra-consultation-row" key={index}>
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
                    className={`mitra-status ${
                      item.status === 'Menunggu'
                        ? 'waiting'
                        : 'confirmed'
                    }`}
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

            <div className="mitra-schedule-item">
              <div className="mitra-schedule-date">
                <strong>12</strong>
                <span>NOV</span>
              </div>
              <div>
                <strong>Alya Nuraini</strong>
                <span>10.00 WIB · Online</span>
              </div>
            </div>

            <div className="mitra-schedule-item">
              <div className="mitra-schedule-date">
                <strong>12</strong>
                <span>NOV</span>
              </div>
              <div>
                <strong>Rizky Firmansyah</strong>
                <span>13.00 WIB · Online</span>
              </div>
            </div>

            <div className="mitra-schedule-item">
              <div className="mitra-schedule-date">
                <strong>13</strong>
                <span>NOV</span>
              </div>
              <div>
                <strong>Dinda Safitri</strong>
                <span>09.00 WIB · Online</span>
              </div>
            </div>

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