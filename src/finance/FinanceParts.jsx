import { useState } from 'react'
import Modal from '../components/Modal'
import { periodLabel, periodOptions } from './financeSummary'

const BADGES = {
  Lunas: 'lunas',
  Dibayar: 'lunas',
  'Masuk saldo': 'lunas',
  'Menunggu Pembayaran': 'menunggu',
  Menunggu: 'menunggu',
  Tertunda: 'menunggu',
  'Perlu Dikembalikan': 'menunggu',
  Dikembalikan: 'berakhir',
  Kedaluwarsa: 'berakhir',
}

export function StatusBadge({ status }) {
  return <span className={`pm-badge ${BADGES[status] || 'dibatalkan'}`}>{status}</span>
}

export function PeriodSelect({ value, onChange }) {
  return (
    <select className="fin-select" aria-label="Pilih periode" value={value} onChange={(event) => onChange(event.target.value)}>
      {periodOptions().map((period) => (
        <option key={period} value={period}>{periodLabel(period)}</option>
      ))}
    </select>
  )
}

export function Pager({ page, pages, onChange }) {
  if (pages <= 1) return null
  return (
    <div className="fin-pager">
      <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" disabled={page === 1} onClick={() => onChange(page - 1)}>
        ‹ Sebelumnya
      </button>
      <span>Halaman {page} dari {pages}</span>
      <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" disabled={page === pages} onClick={() => onChange(page + 1)}>
        Berikutnya ›
      </button>
    </div>
  )
}

export function FinanceStatus({ error, onRetry }) {
  return (
    <div className="pm-empty" role={error ? 'alert' : 'status'}>
      {error || 'Memuat data keuangan...'}
      {error && (
        <div style={{ marginTop: 14 }}>
          <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={onRetry}>Coba lagi</button>
        </div>
      )}
    </div>
  )
}

// Form di dalam jendela. fields: [{ key, label, type, options, hint, optional }].
// type 'money' hanya menerima angka. onSubmit melempar error bila ditolak server.
export function FormModal({ eyebrow, title, intro, fields, initial, submitLabel = 'Simpan', busy, onSubmit, onClose }) {
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')

  const set = (key, value) => {
    setForm({ ...form, [key]: value })
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    try {
      await onSubmit(form)
      onClose()
    } catch (problem) {
      setError(problem.message)
    }
  }

  return (
    <Modal eyebrow={eyebrow} title={title} onClose={onClose}>
      {intro}
      <form className="ks-form" onSubmit={handleSubmit}>
        {(typeof fields === 'function' ? fields(form) : fields).map(({ key, label, type = 'text', options, hint, optional, max }) => {
          const common = {
            id: `fin-${key}`,
            value: form[key],
            required: !optional,
            onChange: (event) =>
              set(key, type === 'money' ? event.target.value.replace(/\D/g, '').slice(0, 10) : event.target.value),
          }
          return (
            <div className="fin-field" key={key}>
              <label htmlFor={common.id}>{label}</label>
              {options ? (
                <select {...common}>
                  {options.map((option) => <option key={option}>{option}</option>)}
                </select>
              ) : (
                <input
                  {...common}
                  type={type === 'money' ? 'text' : type}
                  inputMode={type === 'money' ? 'numeric' : undefined}
                  step={type === 'number' ? 'any' : undefined}
                  maxLength={max}
                />
              )}
              {hint && <small>{hint}</small>}
            </div>
          )
        })}
        {error && <p className="pm-error" role="alert">{error}</p>}
        <button type="submit" className="pm-btn pm-btn-primary pm-btn-block" disabled={busy}>
          {busy ? 'Memproses...' : submitLabel}
        </button>
      </form>
    </Modal>
  )
}
