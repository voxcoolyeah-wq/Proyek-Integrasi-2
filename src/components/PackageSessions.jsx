import { useState } from 'react'
import Modal from './Modal'
import { api } from '../api/client'
import { loadData } from '../api/store'
import { useList } from '../api/useList'
import { getActiveCounselors, getAvailableTimes } from '../utils/calmmindData'

const emptyForm = { date: '', time: '', description: '' }

// Paket beberapa sesi yang jatahnya belum habis dijadwalkan.
function PackageSessions() {
  const consultations = useList('consultations')
  const partners = useList('partners')
  useList('bookedSlots')
  const [openId, setOpenId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const packages = [
    ...new Map(
      consultations.filter((item) => item.packageLeft > 0).map((item) => [item.packageId, item])
    ).values(),
  ]
  const selected = packages.find((item) => item.packageId === openId)
  const counselorOf = (item) =>
    getActiveCounselors(partners).find((counselor) => counselor.email === item.counselorEmail)
  const times = selected ? getAvailableTimes(counselorOf(selected), form.date) : []

  const open = (item) => {
    setOpenId(item.packageId)
    setForm(emptyForm)
    setError('')
    setNotice('')
  }

  const change = (changes) => {
    setForm({ ...form, ...changes })
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!form.date || !form.time) {
      setError('Pilih tanggal dan jam sesi.')
      return
    }
    setBusy(true)
    try {
      await api(`packages/${encodeURIComponent(selected.packageId)}/sessions`, { method: 'POST', body: form })
      setOpenId(null)
      setNotice('Sesi berikutnya sudah dijadwalkan. Konselor akan mengonfirmasinya.')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setBusy(false)
      loadData(['consultations', 'bookedSlots'], { force: true }).catch(() => {})
    }
  }

  return (
    <>
      {notice && <p className="pm-success-text" role="status">{notice}</p>}

      {packages.map((item) => (
        <div className="pm-status-card" key={item.packageId}>
          <div>
            <span className="pm-badge khusus">Sisa {item.packageLeft} dari {item.packageSessions} sesi</span>
            <h3>{item.serviceName}</h3>
            <p>
              {counselorOf(item)
                ? `Jadwalkan sesi berikutnya dengan ${item.counselorName} tanpa bayar lagi.`
                : `${item.counselorName} sedang tidak aktif. Hubungi Admin untuk sisa sesimu.`}
            </p>
          </div>
          {counselorOf(item) && (
            <div className="pm-status-actions">
              <button type="button" className="pm-btn pm-btn-primary" onClick={() => open(item)}>
                Jadwalkan Sesi Berikutnya
              </button>
            </div>
          )}
        </div>
      ))}

      {selected && (
        <Modal eyebrow={selected.serviceName} title="Jadwalkan sesi berikutnya" onClose={() => setOpenId(null)}>
          <form className="ks-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="ps-date">Tanggal</label>
            <input
              id="ps-date"
              type="date"
              min={new Date().toLocaleDateString('en-CA')}
              value={form.date}
              onChange={(event) => change({ date: event.target.value, time: '' })}
            />

            <label htmlFor="ps-time">Jam</label>
            <select id="ps-time" value={form.time} onChange={(event) => change({ time: event.target.value })}>
              <option value="">
                {!form.date
                  ? 'Pilih tanggal terlebih dahulu'
                  : times.length === 0
                    ? 'Tidak ada jadwal di tanggal ini'
                    : 'Pilih jam'}
              </option>
              {times.map((time) => <option key={time} value={time}>{time} WIB</option>)}
            </select>

            <label htmlFor="ps-note">Yang ingin dibahas (opsional)</label>
            <textarea
              id="ps-note"
              rows="3"
              maxLength={800}
              value={form.description}
              onChange={(event) => change({ description: event.target.value })}
            />

            {error && <p className="pm-error" role="alert">{error}</p>}
            <button type="submit" className="pm-btn pm-btn-primary pm-btn-block" disabled={busy}>
              {busy ? 'Memproses...' : 'Jadwalkan Sesi'}
            </button>
          </form>
        </Modal>
      )}
    </>
  )
}

export default PackageSessions
