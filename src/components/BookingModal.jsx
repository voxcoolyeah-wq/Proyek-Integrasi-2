import { useState } from 'react'
import Avatar from './Avatar'
import Modal from './Modal'
import { useList } from '../api/useList'
import { getAvailableTimes, isFutureSlot } from '../utils/calmmindData'
import './Consultation.css'

/**
 * Formulir jadwal konsultasi. booking: pengajuan yang sedang diubah (kosong untuk pengajuan baru).
 * onSubmit(form) mengembalikan pesan kesalahan, atau kosong bila berhasil.
 */
function BookingModal({ counselor, booking = null, initial, onSubmit, onClose }) {
  useList('bookedSlots')
  const [form, setForm] = useState({
    date: '', time: '', method: 'Video Call', topic: '', description: '', ...booking, ...initial,
  })
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const times = getAvailableTimes(counselor, form.date, booking)
  // Metode dan topik Konsultasi Khusus mengikuti layanan yang dibayar.
  const isSpecial = booking?.category === 'Khusus'

  const change = (key) => (event) => {
    setForm({ ...form, [key]: event.target.value, ...(key === 'date' ? { time: '' } : {}) })
    setNotice('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!form.date || !form.time || !form.topic.trim()) {
      setNotice('Lengkapi tanggal, waktu, dan topik konsultasi.')
      return
    }
    if (!isFutureSlot(form.date, form.time)) {
      setNotice('Pilih jadwal yang masih tersedia di waktu mendatang.')
      return
    }
    if (!times.includes(form.time)) {
      setNotice('Jadwal tersebut sudah tidak tersedia. Pilih waktu lain.')
      return
    }

    setBusy(true)
    const error = await onSubmit({
      date: form.date,
      time: form.time,
      method: form.method,
      topic: form.topic.trim(),
      description: form.description.trim(),
    })
    setBusy(false)
    if (error) setNotice(error)
  }

  return (
    <Modal title={booking ? 'Ubah jadwal konseling' : 'Formulir penjadwalan konseling'} onClose={onClose}>
      <p className="ui-text">Lengkapi preferensi metode interaksi di bawah ini.</p>
      <div className="booking-counselor">
        <Avatar name={counselor.name} photo={counselor.photo} size={72} shape="square" />
        <div>
          {counselor.specialty && <span className="ui-tag">{counselor.specialty}</span>}
          <strong>{counselor.name}</strong>
        </div>
      </div>

      <form className="booking-form" onSubmit={handleSubmit} noValidate>
        <label className="ui-label">
          Pilih Tanggal Sesi
          <input className="ui-input" type="date" min={new Date().toLocaleDateString('en-CA')} value={form.date} onChange={change('date')} />
        </label>
        <label className="ui-label">
          Pilih Jam Konsultasi
          <select className="ui-input" value={form.time} onChange={change('time')}>
            <option value="">
              {!form.date ? 'Pilih tanggal terlebih dahulu' : times.length === 0 ? 'Tidak ada jadwal di tanggal ini' : 'Pilih jam'}
            </option>
            {times.map((time) => <option key={time} value={time}>{time} WIB</option>)}
          </select>
        </label>
        <label className="ui-label">
          Metode Konsultasi
          <select className="ui-input" value={form.method} onChange={change('method')} disabled={isSpecial}>
            <option>Video Call</option>
            {form.method === 'Voice Call' && <option>Voice Call</option>}
            <option>Chat</option>
          </select>
        </label>
        <label className="ui-label">
          Topik Konsultasi
          <input className="ui-input" type="text" maxLength={100} placeholder="Contoh: Manajemen stres" value={form.topic} onChange={change('topic')} disabled={isSpecial} />
        </label>
        <label className="ui-label">
          Yang ingin dibahas (opsional)
          <textarea className="ui-input" rows="3" maxLength={500} placeholder="Tuliskan gambaran singkat kebutuhan konsultasimu..." value={form.description} onChange={change('description')} />
        </label>
        {notice && <p className="ui-message error" role="alert">{notice}</p>}
        <button type="submit" className="ui-button block" disabled={busy}>
          {busy ? 'Memproses...' : booking ? 'Simpan perubahan' : 'Booking jadwal'}
        </button>
      </form>
    </Modal>
  )
}

export default BookingModal
