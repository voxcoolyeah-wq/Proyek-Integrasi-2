import { useState } from 'react'
import { useList, useRefresh } from '../api/useList'
import { getActiveCounselors, getAvailableTimes } from '../utils/calmmindData'
import { SPECIAL_TOPICS } from '../utils/subscriptionData'
import { bookOrgSession, reloadOrganizations } from '../utils/orgData'

const emptyForm = { counselorId: '', date: '', time: '', method: 'Video Call', topic: '', description: '' }

// Form pesan sesi yang memakai kuota instansi, jadi tanpa langkah pembayaran.
function OrgBooking({ onBooked }) {
  // Dibaca agar pilihan jam ikut berubah saat jadwal atau pesanan lain masuk.
  useList('partners')
  useList('schedules')
  useList('bookedSlots')
  useRefresh('partners,schedules,bookedSlots')

  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const counselors = getActiveCounselors()
  const counselor = counselors.find((item) => item.id === form.counselorId)
  const times = getAvailableTimes(counselor, form.date).filter(
    (slot) => new Date(`${form.date}T${slot}:00+07:00`) > new Date()
  )

  const update = (changes) => {
    setForm((current) => ({ ...current, ...changes }))
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!counselor || !form.date || !form.time || !form.topic) {
      setError('Lengkapi konselor, tanggal, jam, dan topik.')
      return
    }
    setSaving(true)
    try {
      const consultation = await bookOrgSession({
        counselorEmail: counselor.email,
        date: form.date,
        time: form.time,
        method: form.method,
        topic: form.topic,
        description: form.description.trim(),
      })
      await reloadOrganizations('consultations', 'bookedSlots').catch(() => {})
      onBooked(consultation)
    } catch (bookError) {
      setError(bookError.message)
      setSaving(false)
    }
  }

  return (
    <section className="pm-panel">
      <h2>Pesan sesi konseling</h2>
      <p>Sesi pribadi 60 menit dengan konselor mitra CalmMind, dibayar oleh instansimu.</p>
      <form className="ks-form" onSubmit={handleSubmit} noValidate>
        <label htmlFor="ob-topic">Topik</label>
        <select id="ob-topic" value={form.topic} onChange={(event) => update({ topic: event.target.value })}>
          <option value="">Pilih topik</option>
          {SPECIAL_TOPICS.map((item) => <option key={item.id}>{item.label}</option>)}
        </select>

        <label htmlFor="ob-counselor">Konselor</label>
        <select
          id="ob-counselor"
          value={form.counselorId}
          onChange={(event) => update({ counselorId: event.target.value, time: '' })}
        >
          <option value="">Pilih konselor</option>
          {counselors.map((item) => (
            <option key={item.id} value={item.id}>{item.name}, {item.specialty}</option>
          ))}
        </select>

        <label htmlFor="ob-date">Tanggal</label>
        <input
          id="ob-date"
          type="date"
          min={new Date().toLocaleDateString('en-CA')}
          value={form.date}
          onChange={(event) => update({ date: event.target.value, time: '' })}
        />

        <label htmlFor="ob-time">Jam (WIB)</label>
        <select id="ob-time" value={form.time} onChange={(event) => update({ time: event.target.value })}>
          <option value="">
            {!counselor || !form.date
              ? 'Pilih konselor dan tanggal terlebih dahulu'
              : times.length === 0 ? 'Tidak ada jam kosong di tanggal ini' : 'Pilih jam'}
          </option>
          {times.map((slot) => <option key={slot}>{slot}</option>)}
        </select>

        <label htmlFor="ob-method">Metode</label>
        <select id="ob-method" value={form.method} onChange={(event) => update({ method: event.target.value })}>
          <option>Video Call</option>
          <option>Chat</option>
        </select>

        <label htmlFor="ob-description">Hal yang ingin dibahas (opsional)</label>
        <textarea
          id="ob-description"
          rows="3"
          maxLength={500}
          value={form.description}
          onChange={(event) => update({ description: event.target.value })}
        />
        <span className="ks-hint">Hanya dibaca konselor yang kamu pilih.</span>

        {error && <p className="pm-error" role="alert">{error}</p>}
        <button type="submit" className="pm-btn pm-btn-primary" disabled={saving}>
          {saving ? 'Memproses...' : 'Pesan Sesi'}
        </button>
      </form>
    </section>
  )
}

export default OrgBooking
