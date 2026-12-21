import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import './Dashboard.css'

const features = [
  {
    icon: '♡',
    title: 'Self Assessment',
    description: 'Kenali kondisi dirimu melalui refleksi singkat.',
    link: '/self-assessment',
    color: 'lavender',
  },
  {
    icon: '☁',
    title: 'Mood Tracker',
    description: 'Catat dan kenali perubahan suasana hatimu.',
    link: '/mood-tracker',
    color: 'pink',
  },
  {
    icon: '✧',
    title: 'Konsultasi',
    description: 'Temukan dukungan dari tenaga profesional.',
    link: '/konsultasi',
    color: 'blue',
  },
  {
    icon: '☷',
    title: 'Artikel Edukasi',
    description: 'Pelajari cara merawat kesehatan mental.',
    link: '/artikel',
    color: 'peach',
  },
]

const moodEmojis = {
  Senang: '😄',
  Bahagia: '😊',
  Tenang: '😌',
  'Biasa saja': '😐',
  Sedih: '😢',
  Cemas: '😟',
  Stres: '😣',
}

function Dashboard() {
  const [userName, setUserName] = useState('Pengguna CalmMind')
  const [moodEntries, setMoodEntries] = useState([])

  useEffect(() => {
    const savedName = localStorage.getItem('calmmindUserName')
    if (savedName) {
      setUserName(savedName)
    }

    loadMoodEntries()

    const handleStorageChange = () => {
      loadMoodEntries()
    }

    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  const loadMoodEntries = () => {
    const savedEntries = localStorage.getItem('calmmindMoodEntries')

    if (savedEntries) {
      try {
        const parsedEntries = JSON.parse(savedEntries)
        setMoodEntries(Array.isArray(parsedEntries) ? parsedEntries : [])
      } catch {
        setMoodEntries([])
      }
    } else {
      setMoodEntries([])
    }
  }

  const latestMood = moodEntries.length > 0 ? moodEntries[0] : null

  const todayDate = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const firstName = userName.trim().split(' ')[0]
  const userInitial = userName.trim().charAt(0).toUpperCase() || 'U'

  return (
    <UserLayout>
      <div className="dashboard-page">
        <header className="dashboard-topbar">
          <div>
            <p className="dashboard-date">RUANG AMAN UNTUK DIRIMU</p>
            <h1>Dashboard</h1>
            <p className="dashboard-today">{todayDate}</p>
          </div>

          <div className="dashboard-profile">
            <div className="profile-avatar">{userInitial}</div>
            <div>
              <strong>{userName}</strong>
              <p>Member CalmMind</p>
            </div>
          </div>
        </header>

        <section className="dashboard-welcome">
          <div className="welcome-content">
            <span className="welcome-tag">♡ SELAMAT DATANG</span>

            <h2>Halo, {firstName}! Apa kabar dirimu hari ini?</h2>

            <p>
              Tidak perlu terburu-buru. Berikan dirimu ruang
              untuk bernapas dan dengarkan apa yang kamu rasakan.
              Setiap langkah kecil untuk merawat diri sangat berarti.
            </p>

            <Link to="/mood-tracker" className="welcome-button">
              Catat perasaanmu <span>→</span>
            </Link>
          </div>

          <div className="welcome-art" aria-hidden="true">
            <div className="art-circle art-circle-one" />
            <div className="art-circle art-circle-two" />
            <div className="art-heart">♡</div>
            <span className="art-star star-one">✦</span>
            <span className="art-star star-two">✧</span>
          </div>
        </section>

        <section className="dashboard-mood-summary">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">PERJALANAN DIRIMU</span>
              <h2>Ringkasan Mood Tracker</h2>
              <p>
                Lihat kembali catatan suasana hati yang sudah kamu buat.
              </p>
            </div>

            <Link to="/mood-tracker" className="section-more-link">
              Buka Mood Tracker →
            </Link>
          </div>

          <div className="mood-summary-grid">
            <div className="mood-summary-box">
              <span className="summary-icon">♡</span>
              <div>
                <strong>{moodEntries.length}</strong>
                <p>Total catatan mood</p>
              </div>
            </div>

            <div className="mood-summary-box latest-mood-box">
              <span className="summary-icon">
                {latestMood
                  ? moodEmojis[latestMood.mood] || '🙂'
                  : '☁️'}
              </span>
              <div>
                <strong>{latestMood ? latestMood.mood : 'Belum ada'}</strong>
                <p>Suasana hati terakhir</p>
              </div>
            </div>

            <div className="mood-summary-box">
              <span className="summary-icon">✧</span>
              <div>
                <strong>
                  {latestMood
                    ? new Date(latestMood.date).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                      })
                    : '—'}
                </strong>
                <p>Tanggal catatan terakhir</p>
              </div>
            </div>
          </div>

          {!latestMood && (
            <div className="mood-empty-notice">
              <span>🌱</span>
              <p>
                Kamu belum memiliki catatan mood. Mulai dengan mencatat
                perasaanmu hari ini.
              </p>
              <Link to="/mood-tracker">Mulai sekarang</Link>
            </div>
          )}
        </section>

        <section className="features-section">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">TEMAN PERJALANANMU</span>
              <h2>Jelajahi layanan CalmMind</h2>
              <p>
                Temukan dukungan yang sesuai dengan kebutuhanmu.
              </p>
            </div>
          </div>

          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.title}>
                <div className={`feature-icon ${feature.color}`}>
                  {feature.icon}
                </div>

                <h3>{feature.title}</h3>
                <p>{feature.description}</p>

                <Link to={feature.link} className="feature-link">
                  Jelajahi layanan <span>→</span>
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="dashboard-encouragement">
          <span>🌷</span>
          <div>
            <h3>Ingat, kamu berharga.</h3>
            <p>
              Tidak apa-apa jika hari ini terasa berat. Kamu tidak harus
              menjalani semuanya sendirian.
            </p>
          </div>
        </section>

        <footer className="dashboard-footer">
          CalmMind — Langkah kecil menuju dirimu yang lebih baik. ♡
        </footer>
      </div>
    </UserLayout>
  )
}

export default Dashboard
