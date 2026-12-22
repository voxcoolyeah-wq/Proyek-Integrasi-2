import { reportError } from '../api/store'
import { formatRupiah } from '../utils/subscriptionData'

const formatTime = (value) =>
  new Date(value).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })

const formatSlot = (payment) =>
  new Date(`${payment.slotDate}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
  })

// Tagihan Midtrans yang belum dibayar. payments: hasil usePayments().
function PendingPayments({ payments }) {
  const { pending, busy, resume, cancel } = payments
  if (pending.length === 0) return null

  const run = (action) => action.catch((error) => reportError(error.message))

  const handleCancel = (payment) => {
    if (window.confirm(`Batalkan pembayaran ${payment.itemName}?`)) run(cancel(payment.id))
  }

  return (
    <section className="pm-section" aria-label="Menunggu pembayaran">
      <div className="pm-section-title">
        <h2>Menunggu pembayaran</h2>
        <p>Status diperbarui otomatis setelah kamu membayar.</p>
      </div>
      {pending.map((payment) => (
        <div className="pm-status-card" key={payment.id}>
          <div>
            <span className="pm-badge menunggu">Menunggu Pembayaran</span>
            <h3>{payment.itemName}</h3>
            <p>
              {payment.slotDate && `Sesi ${formatSlot(payment)} pukul ${payment.slotTime} WIB. `}
              Bayar {formatRupiah(payment.amount)} sebelum {formatTime(payment.expiresAt)}.
            </p>
          </div>
          <div className="pm-status-actions">
            <button type="button" className="pm-btn pm-btn-primary" disabled={busy} onClick={() => run(resume(payment.id))}>
              Lanjutkan Pembayaran
            </button>
            <button type="button" className="pm-btn pm-btn-danger" disabled={busy} onClick={() => handleCancel(payment)}>
              Batalkan
            </button>
          </div>
        </div>
      ))}
    </section>
  )
}

export default PendingPayments
