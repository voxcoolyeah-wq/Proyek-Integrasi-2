import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import { ArticleCard, VideoCard } from '../components/ArticleCard'
import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import MoodPicker from '../components/MoodPicker'
import { isGuest, requireLogin } from '../api/guest'
import { useList, useRefresh } from '../api/useList'
import { addItem, updateItem } from '../api/store'
import { getAssessmentInfo } from '../utils/assessments'
import { getPartners } from '../utils/calmmindData'
import { getTodayEntry } from '../utils/moods'
import './Dashboard.css'

const ACTIVE = ['Menunggu Konfirmasi', 'Dikonfirmasi']

function relativeDay(date) {
  const today = new Date(new Date().toLocaleDateString('en-CA') + 'T00:00:00')
  const days = Math.round((new Date(`${date}T00:00:00`) - today) / 86400000)
  if (days === 0) return 'Hari ini'
  if (days === 1) return 'Besok'
  return new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })
}

function Dashboard() {
  const navigate = useNavigate()
  const moods = useList('moodEntries')
  const consultations = useList('consultations')
  const assessments = useList('selfAssessments')
  const articles = useList('articles')
  useRefresh('moodEntries,consultations,selfAssessments,articles')
  const [message, setMessage] = useState('')

  const name = isGuest() ? 'Sobat CalmMind' : localStorage.getItem('calmmindUserName') || 'Pengguna CalmMind'
  const today = getTodayEntry(moods)

  const now = new Date()
  const upcoming = consultations
    // Sesi masih dianggap terdekat sampai satu jam setelah mulai (WIB).
    .filter((item) => ACTIVE.includes(item.status) && new Date(`${item.date}T${item.time}:00+07:00`).getTime() + 3600000 > now)
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
    .slice(0, 2)
  const latest = assessments[0]
  const info = latest && getAssessmentInfo(latest)

  const published = articles.filter((item) => item.status === 'Terbit')
  const reading = published.filter((item) => !item.isVideo).slice(0, 2)
  const videos = published.filter((item) => item.isVideo).slice(0, 3)

  // Satu ketukan menyimpan mood hari ini. Memilih lagi mengubah catatan yang sama.
  const pickMood = async (mood) => {
    if (!requireLogin('mencatat mood')) return
    const saved = today
      ? await updateItem('moodEntries', today.id, { mood })
      : await addItem('moodEntries', { id: Date.now(), mood, note: '', date: new Date().toISOString() })
    setMessage(saved ? `Mood "${mood}" tersimpan untuk hari ini.` : 'Mood belum tersimpan. Coba lagi.')
  }

  return (
    <UserLayout guest>
      <header className="ui-head">
        <h1>Hallo, {name}</h1>
        <p>Bagaimana keadaan dan pikiranmu hari ini?</p>
      </header>

      <div className="ui-stack">
        <section className="ui-card">
          <h2 className="ui-title">Bagaimana perasaanmu, kondisi pikiran, energi, dan perasaanmu hari ini?</h2>
          <p className="ui-text">Pilih satu mood untuk mencatat kondisi mentalmu hari ini.</p>
          <MoodPicker selected={today?.mood} onSelect={pickMood} />
          {message && (
            <p className="dash-message" role="status">
              {message} <Link to="/mood-tracker" className="ui-link">Tambah cerita <Icon name="arrowRight" size={16} /></Link>
            </p>
          )}
        </section>

        <div className="ui-two">
          <section className="ui-card outlined">
            <div className="ui-row">
              <h2 className="ui-title icon"><Icon name="calendarMonth" size={26} /> Konsultasi Terdekat</h2>
              <Link to="/konsultasi?tab=history" className="ui-link">Lihat Semua <Icon name="arrowRight" size={18} /></Link>
            </div>
            {upcoming.length === 0 ? (
              <div className="dash-empty">
                <p>Belum ada jadwal konsultasi.</p>
                <Link to="/konsultasi" className="ui-button">Booking Jadwal</Link>
              </div>
            ) : (
              upcoming.map((item) => (
                <div className="dash-session" key={item.id}>
                  <Avatar
                    name={item.counselorName}
                    photo={getPartners().find((partner) => partner.email === item.counselorEmail)?.photo}
                    size={72}
                    shape="square"
                  />
                  <div>
                    <strong>{item.counselorName}</strong>
                    <span><Icon name="clock" size={17} /> {relativeDay(item.date)}, {item.time} WIB</span>
                    <span className="ui-tag">
                      <Icon name={item.method === 'Video Call' ? 'video' : item.method === 'Voice Call' ? 'phone' : 'comment'} size={16} />
                      {item.method}
                    </span>
                    {item.status !== 'Dikonfirmasi' && <small>Menunggu konfirmasi konselor</small>}
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="ui-card outlined">
            <div className="ui-row">
              <h2 className="ui-title icon"><Icon name="trend" size={26} /> Hasil Assessment Terakhir</h2>
              <Link to="/self-assessment?lihat=riwayat" className="ui-link">Lihat Semua <Icon name="arrowRight" size={18} /></Link>
            </div>
            {info ? (
              <>
                <div className="dash-assessment">
                  <span className="ui-tag">{info.level}</span>
                  <div>
                    <strong>Hasil {info.testName}</strong>
                    <small>{new Date(latest.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</small>
                  </div>
                </div>
                <p className="dash-advice">Saran: {info.suggestion}</p>
              </>
            ) : (
              <div className="dash-empty">
                <p>Kamu belum pernah mengisi self assessment.</p>
                <button type="button" className="ui-button" onClick={() => navigate('/self-assessment')}>Mulai Tes</button>
              </div>
            )}
          </section>
        </div>

        <div className="ui-row dash-section-title">
          <h2 className="ui-title">Rekomendasi Artikel & Edukasi Pilihan</h2>
          <Link to="/artikel" className="ui-link">Lihat Semua <Icon name="arrowRight" size={18} /></Link>
        </div>
        {published.length === 0 && <div className="ui-empty">Belum ada artikel yang terbit.</div>}
        {reading.length > 0 && <div className="ui-two">{reading.map((item) => <ArticleCard key={item.id} article={item} />)}</div>}
        {videos.length > 0 && <div className="ui-three">{videos.map((item) => <VideoCard key={item.id} article={item} />)}</div>}
      </div>
    </UserLayout>
  )
}

export default Dashboard
