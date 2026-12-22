import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import Icon from '../components/Icon'
import LineChart from '../components/LineChart'
import MoodPicker from '../components/MoodPicker'
import { isGuest, requireLogin } from '../api/guest'
import { addItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { MOODS, getDailyMoods, getMood, getTodayEntry } from '../utils/moods'
import './MoodTracker.css'

const RANGES = [
  { days: 7, label: 'Ringkasan 7 Hari', title: 'Ringkasan Mingguan' },
  { days: 30, label: 'Ringkasan 30 Hari', title: 'Ringkasan Bulanan' },
]

const formatDateTime = (date) =>
  new Date(date).toLocaleString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })

// Kalimat singkat yang dihitung dari catatan pengguna sendiri.
function getInsights(daily) {
  const filled = daily.filter((day) => day.entry)
  if (filled.length === 0) {
    return ['Belum ada catatan. Pilih mood hari ini untuk mulai melihat polamu.', 'Catat mood di jam yang sama setiap hari agar mudah diingat.']
  }

  const counts = {}
  filled.forEach(({ entry }) => {
    counts[entry.mood] = (counts[entry.mood] || 0) + 1
  })
  const [topMood, topCount] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
  const heavy = filled.filter(({ entry }) => getMood(entry.mood).level <= 3).length

  return [
    `Mood yang paling sering kamu catat adalah ${topMood}, ${topCount} dari ${filled.length} hari.`,
    heavy > filled.length / 2
      ? 'Beberapa hari terasa berat. Coba latihan napas 5 menit atau ceritakan pada orang yang kamu percaya.'
      : 'Moodmu cenderung baik. Pertahankan kegiatan yang membuatmu nyaman.',
  ]
}

function MoodTracker() {
  const entries = useList('moodEntries')
  useRefresh('moodEntries')
  const today = getTodayEntry(entries)

  const [draft, setDraft] = useState(null) // { id, mood, note } saat sedang diisi
  const [range, setRange] = useState(RANGES[0])
  const [showAll, setShowAll] = useState(false)
  const [message, setMessage] = useState('')
  const formRef = useRef(null)

  const current = draft || { id: today?.id, mood: today?.mood || '', note: today?.note || '' }
  const editingOld = Boolean(draft?.id) && draft.id !== today?.id
  const name = isGuest() ? 'Sobat CalmMind' : localStorage.getItem('calmmindUserName') || 'Pengguna CalmMind'

  const change = (changes) => {
    if (!requireLogin('mencatat mood')) return
    setDraft({ ...current, ...changes })
    setMessage('')
  }

  const saveMood = async (event) => {
    event.preventDefault()
    if (!requireLogin('mencatat mood')) return
    if (!current.mood) {
      setMessage('Silakan pilih suasana hatimu terlebih dahulu.')
      return
    }

    const data = { mood: current.mood, note: current.note.trim() }
    const saved = current.id
      ? await updateItem('moodEntries', current.id, data)
      : await addItem('moodEntries', { id: Date.now(), ...data, date: new Date().toISOString() })
    if (saved) setDraft(null)
    setMessage(saved ? 'Catatan mood berhasil disimpan.' : 'Catatan belum tersimpan. Coba lagi.')
  }

  const startEdit = (entry) => {
    change({ id: entry.id, mood: entry.mood, note: entry.note || '' })
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const daily = getDailyMoods(entries, range.days)
  const points = daily.map(({ date, entry }, index) => ({
    label:
      index === daily.length - 1
        ? 'Hari ini'
        : date.toLocaleDateString('id-ID', range.days > 7 ? { day: 'numeric', month: 'short' } : { weekday: 'long' }),
    value: entry ? getMood(entry.mood).level : null,
    title: entry ? `${date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}: ${entry.mood}` : '',
  }))
  const insights = getInsights(daily)
  const history = showAll ? entries : entries.slice(0, 5)

  return (
    <UserLayout guest>
      <header className="ui-head">
        <h1>Hallo, {name}</h1>
        <p>Bagaimana keadaanmu dan pikiranmu hari ini?</p>
      </header>

      <div className="ui-stack">
        <form className="ui-card" onSubmit={saveMood} ref={formRef}>
          <h2 className="ui-title">
            {editingOld ? 'Ubah catatan mood' : 'Bagaimana perasaanmu, kondisi pikiran, energi, dan perasaanmu hari ini?'}
          </h2>
          <p className="ui-text">
            {editingOld ? 'Perbaiki mood atau cerita pada catatan yang kamu pilih.' : 'Pilih satu mood untuk mencatat kondisi mentalmu hari ini.'}
          </p>
          <MoodPicker selected={current.mood} onSelect={(mood) => change({ mood })} />

          <label className="ui-label mood-note">
            Apa yang ingin kamu ceritakan? (opsional)
            <textarea
              className="ui-input"
              value={current.note}
              onChange={(event) => change({ note: event.target.value })}
              placeholder="Tuliskan hal yang membuatmu merasa seperti ini..."
              rows="3"
            />
          </label>

          {message && <p className="ui-message mood-note" role="status">{message}</p>}
          <div className="mood-actions">
            {draft && (
              <button type="button" className="ui-button outline" onClick={() => { setDraft(null); setMessage('') }}>Batal</button>
            )}
            <button type="submit" className="ui-button">{current.id ? 'Simpan Perubahan' : 'Simpan Catatan'}</button>
          </div>
        </form>

        <section className="ui-card">
          <div className="ui-row">
            <h2 className="ui-title">{range.title}</h2>
            <select
              className="ui-select"
              aria-label="Rentang ringkasan"
              value={range.days}
              onChange={(event) => setRange(RANGES.find((item) => item.days === Number(event.target.value)))}
            >
              {RANGES.map((item) => <option key={item.days} value={item.days}>{item.label}</option>)}
            </select>
          </div>
          <div className="mood-chart">
            <LineChart
              points={points}
              ticks={MOODS.map((mood) => ({ value: mood.level, icon: mood.icon, label: mood.value }))}
              min={0.6}
              max={5}
              label={`Grafik mood ${range.days} hari terakhir. ${points.filter((point) => point.title).map((point) => point.title).join(', ') || 'Belum ada catatan.'}`}
            />
          </div>
        </section>

        <div className="ui-side">
          <section className="ui-card">
            <h2 className="ui-title">Insight untuk kamu</h2>
            <div className="mood-insights">
              <Insight icon="heartFill" title="Pola Moodmu" text={insights[0]} />
              <Insight icon="leaf" title="Saran untukmu" text={insights[1]} />
              <Insight
                icon="star"
                title="Jangan Lupa"
                text={today ? 'Kamu sudah meluangkan waktu untuk dirimu hari ini. Terus jaga kesehatan mentalmu.' : 'Kamu belum mencatat mood hari ini. Luangkan satu menit untuk dirimu.'}
              />
            </div>
          </section>
          <section className="ui-card">
            <h2 className="ui-title">Butuh bantuan?</h2>
            <p className="ui-text">Jika kamu merasa tidak baik-baik saja, jangan ragu untuk mencari bantuan profesional.</p>
            <Link to="/konsultasi" className="ui-button outline block mood-help"><Icon name="headset" size={20} /> Hubungi konselor</Link>
          </section>
        </div>

        <section className="ui-card">
          <div className="ui-row">
            <h2 className="ui-title">Riwayat Mood</h2>
            <span className="ui-tag">{entries.length} catatan</span>
          </div>
          {entries.length === 0 ? (
            <p className="ui-text">Belum ada catatan mood.</p>
          ) : (
            <ul className="mood-history">
              {history.map((entry) => (
                <li key={entry.id}>
                  <Icon name={getMood(entry.mood).icon} size={34} />
                  <div>
                    <strong>{entry.mood}</strong>
                    <small>{formatDateTime(entry.date)}</small>
                    {entry.note && <p>{entry.note}</p>}
                  </div>
                  <button type="button" className="ui-link" onClick={() => startEdit(entry)}>Ubah</button>
                </li>
              ))}
            </ul>
          )}
          {entries.length > 5 && (
            <button type="button" className="ui-link" onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Tampilkan lebih sedikit' : `Tampilkan semua (${entries.length})`}
            </button>
          )}
        </section>

        <p className="ui-note">
          Catatan Mood Tracker merupakan sarana refleksi pribadi dan bukan alat diagnosis
          atau pengganti konsultasi profesional.
        </p>
      </div>
    </UserLayout>
  )
}

function Insight({ icon, title, text }) {
  return (
    <div>
      <h3><span><Icon name={icon} size={20} /></span>{title}</h3>
      <p>{text}</p>
    </div>
  )
}

export default MoodTracker
