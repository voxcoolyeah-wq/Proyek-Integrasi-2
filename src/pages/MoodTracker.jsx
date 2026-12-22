
import { useState } from 'react'
import UserLayout from '../User/UserLayout'
import './MoodTracker.css'
import '../styles/Premium.css'
import { addItem, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'

const moodOptions = [
  { value: 'Senang', emoji: '😄', color: '#fff1c9' },
  { value: 'Tenang', emoji: '😌', color: '#e4f5e9' },
  { value: 'Biasa saja', emoji: '😐', color: '#edf0f7' },
  { value: 'Sedih', emoji: '😢', color: '#e7eaff' },
  { value: 'Cemas', emoji: '😟', color: '#fce8ef' },
]

function MoodTracker() {
  const [selectedMood, setSelectedMood] = useState('')
  const [note, setNote] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const entries = useList('moodEntries')
  useRefresh('moodEntries')
  const [message, setMessage] = useState('')

  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const resetForm = () => {
    setEditingId(null)
    setSelectedMood('')
    setNote('')
  }

  const saveMood = async (event) => {
    event.preventDefault()

    if (!selectedMood) {
      setMessage('Silakan pilih suasana hatimu terlebih dahulu.')
      return
    }

    const data = { mood: selectedMood, note: note.trim() }
    const saving = editingId
      ? updateItem('moodEntries', editingId, data)
      : addItem('moodEntries', { id: Date.now(), ...data, date: new Date().toISOString() })
    const successText = editingId
      ? 'Catatan suasana hati berhasil diperbarui.'
      : 'Catatan suasana hati berhasil disimpan.'

    resetForm()
    setMessage((await saving) ? successText : 'Catatan belum tersimpan. Coba lagi.')
  }

  const startEdit = (entry) => {
    setEditingId(entry.id)
    setSelectedMood(entry.mood)
    setNote(entry.note || '')
    setMessage('')
    document.querySelector('.mood-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const deleteEntry = (id) => {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin menghapus catatan ini?'
    )

    if (!confirmed) return

    if (editingId === id) resetForm()
    removeItem('moodEntries', id)
  }

  const getMoodEmoji = (mood) => {
    return moodOptions.find((item) => item.value === mood)?.emoji || '🙂'
  }

  const getMoodColor = (mood) => {
    return moodOptions.find((item) => item.value === mood)?.color || '#f5eff8'
  }

  const recentEntries = showAll ? entries : entries.slice(0, 7)

  const moodCounts = moodOptions.map((mood) => ({
    ...mood,
    count: entries.filter((entry) => entry.mood === mood.value).length,
  }))

  return (
    <UserLayout>
      <div className="mood-page">
        <div className="mood-heading">
          <div>
            <span className="mood-eyebrow">KENALI DIRIMU LEBIH BAIK</span>
            <h1>Mood Tracker</h1>
            <p>
              Luangkan waktu sejenak untuk mengenali dan mencatat
              perasaanmu hari ini.
            </p>
          </div>

          <div className="mood-heading-illustration">🌷</div>
        </div>

        <div className="mood-welcome-card">
          <div>
            <span>HARI INI</span>
            <h2>Bagaimana perasaanmu?</h2>
            <p>{today}</p>
          </div>
          <div className="mood-welcome-emoji">☁️</div>
        </div>

        <div className="mood-content-grid">
          <section className="mood-form-card">
            <div className="mood-card-heading">
              <div>
                <h3>{editingId ? 'Ubah catatan mood' : 'Ceritakan perasaanmu'}</h3>
                <p>Tidak ada perasaan yang salah. Semua perasaan valid.</p>
              </div>
              <span className="mood-heading-heart">♡</span>
            </div>

            <form onSubmit={saveMood}>
              <label className="mood-field-label">
                Apa yang sedang kamu rasakan?
              </label>

              <div className="mood-options">
                {moodOptions.map((mood) => (
                  <button
                    type="button"
                    key={mood.value}
                    className={
                      selectedMood === mood.value
                        ? 'mood-option selected'
                        : 'mood-option'
                    }
                    onClick={() => {
                      setSelectedMood(mood.value)
                      setMessage('')
                    }}
                  >
                    <span
                      className="mood-option-emoji"
                      style={{ background: mood.color }}
                    >
                      {mood.emoji}
                    </span>
                    <span>{mood.value}</span>
                  </button>
                ))}
              </div>

              <label className="mood-field-label" htmlFor="mood-note">
                Apa yang ingin kamu ceritakan?
                <span> (Opsional)</span>
              </label>

              <textarea
                id="mood-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Tuliskan hal yang membuatmu merasa seperti ini..."
                rows="5"
              />

              {message && (
                <p className="mood-feedback">{message}</p>
              )}

              <button type="submit" className="mood-save-button">
                {editingId ? 'Simpan Perubahan' : 'Simpan Catatan'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="pm-btn pm-btn-ghost pm-btn-block"
                  style={{ marginTop: 10 }}
                  onClick={resetForm}
                >
                  Batal Mengubah
                </button>
              )}
            </form>
          </section>

          <section className="mood-summary-card">
            <div className="mood-card-heading">
              <div>
                <h3>Ringkasan Mood</h3>
                <p>Catatan suasana hati yang tersimpan</p>
              </div>
              <span className="mood-summary-icon">♡</span>
            </div>

            <div className="mood-total">
              <strong>{entries.length}</strong>
              <span>Total catatan</span>
            </div>

            <div className="mood-count-list">
              {moodCounts.map((mood) => (
                <div className="mood-count-item" key={mood.value}>
                  <span>{mood.emoji} {mood.value}</span>
                  <strong>{mood.count}</strong>
                </div>
              ))}
            </div>

            <div className="mood-reminder">
              <span>🌱</span>
              <p>
                Mengenali perasaan adalah salah satu langkah kecil
                untuk lebih memahami diri sendiri.
              </p>
            </div>
          </section>
        </div>

        <section className="mood-history-card">
          <div className="mood-history-heading">
            <div>
              <h3>Riwayat Mood</h3>
              <p>Perjalanan perasaan yang sudah kamu catat.</p>
            </div>
            <span>{entries.length} catatan</span>
          </div>

          {recentEntries.length === 0 ? (
            <div className="mood-empty">
              <div>📖</div>
              <h4>Belum ada catatan mood</h4>
              <p>
                Mulai catat suasana hatimu hari ini untuk membangun
                kebiasaan memahami diri sendiri.
              </p>
            </div>
          ) : (
            <div className="mood-history-list">
              {recentEntries.map((entry) => (
                <div className="mood-history-item" key={entry.id}>
                  <div
                    className="mood-history-emoji"
                    style={{ background: getMoodColor(entry.mood) }}
                  >
                    {getMoodEmoji(entry.mood)}
                  </div>

                  <div className="mood-history-info">
                    <strong>{entry.mood}</strong>
                    <span>
                      {new Date(entry.date).toLocaleString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {entry.note && <p>{entry.note}</p>}
                  </div>

                  <button
                    type="button"
                    className="mood-delete-button"
                    onClick={() => startEdit(entry)}
                  >
                    Ubah
                  </button>

                  <button
                    type="button"
                    className="mood-delete-button"
                    onClick={() => deleteEntry(entry.id)}
                    aria-label="Hapus catatan"
                    title="Hapus catatan"
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          )}

          {entries.length > 7 && (
            <button
              type="button"
              className="pm-btn pm-btn-ghost pm-btn-sm"
              style={{ marginTop: 14 }}
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? 'Tampilkan lebih sedikit' : `Tampilkan semua (${entries.length})`}
            </button>
          )}
        </section>

        <p className="mood-disclaimer">
          Catatan Mood Tracker merupakan sarana refleksi pribadi dan
          bukan alat diagnosis atau pengganti konsultasi profesional.
        </p>
      </div>
    </UserLayout>
  )
}

export default MoodTracker
