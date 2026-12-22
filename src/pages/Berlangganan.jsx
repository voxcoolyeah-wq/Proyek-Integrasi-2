import { useState } from 'react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import UserLayout from '../User/UserLayout'
import '../styles/Premium.css'
import {
  formatRupiah,
  getActiveSubscription,
  getSubscriptionStatus,
  updateSubscription,
} from '../utils/subscriptionData'
import { getList, removeItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { usePayments } from '../api/payments'
import PendingPayments from '../components/PendingPayments'

const formatDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

const daysUntil = (value) =>
  Math.ceil((new Date(`${value}T23:59:59`) - new Date()) / 86400000)

const statusClass = (status) => status.toLowerCase().replaceAll(' ', '-')

function Berlangganan() {
  const userEmail = (localStorage.getItem('calmmindUserEmail') || '').toLowerCase()

  const plans = useList('plans').filter((plan) => plan.active)
  const history = useList('subscriptions')
  const active = getActiveSubscription(userEmail)
  useRefresh('plans,subscriptions')
  const [checkoutPlan, setCheckoutPlan] = useState(null)
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [paidSubscription, setPaidSubscription] = useState(null)

  const payments = usePayments('Langganan', (payment) => {
    const subscription = getList('subscriptions').find((item) => item.id === payment.referenceId)
    if (subscription) setPaidSubscription(subscription)
  })

  const deleteHistory = (item) => {
    if (window.confirm(`Hapus transaksi ${item.planName} dari riwayatmu?`)) {
      removeItem('subscriptions', item.id)
    }
  }

  const openCheckout = (plan) => {
    setCheckoutPlan(plan)
    setAgreed(false)
    setError('')
    setPaidSubscription(null)
  }

  const closeCheckout = () => {
    setCheckoutPlan(null)
    setPaidSubscription(null)
  }

  const handlePay = async (event) => {
    event.preventDefault()

    if (!agreed) {
      setError('Centang persetujuan pembayaran untuk melanjutkan.')
      return
    }

    setError('')
    try {
      await payments.checkout('subscription', { planId: checkoutPlan.id })
      // Bila lunas, jendela sukses dibuka oleh usePayments. Bila belum,
      // tagihannya tampil di bagian Menunggu pembayaran.
      setCheckoutPlan(null)
    } catch (payError) {
      setError(payError.message)
    }
  }

  const toggleReminder = () => {
    if (!active) return

    updateSubscription(active.id, { autoRenew: !active.autoRenew })
  }

  const quotaLeft = active
    ? Math.max(0, (active.sessionQuota || 0) - (active.quotaUsed || 0))
    : 0

  return (
    <UserLayout>
      <div className="pm-page">
        <div className="pm-heading">
          <div>
            <span className="pm-eyebrow">Berlangganan CalmMind</span>
            <h1>Pilih paket pendampinganmu</h1>
            <p>
              Berlangganan untuk mendapatkan kuota sesi dan potongan harga
              Konsultasi Khusus bersama psikolog, serta fitur perawatan diri
              yang lebih lengkap.
            </p>
          </div>
        </div>

        <section className="pm-hero">
          <span className="pm-eyebrow">Investasi kecil untuk dirimu</span>
          <h2>Rawat kesehatan mentalmu secara rutin, bukan hanya saat sedang berat.</h2>
          <p>
            Bayar sekali untuk satu periode. Paket berjalan sampai akhir periode
            yang sudah kamu bayar, tanpa tagihan otomatis.
          </p>
          <div className="pm-hero-stats">
            <span>✓ Psikolog terverifikasi</span>
            <span>✓ Kuota sesi tiap periode</span>
            <span>✓ Tanpa tagihan otomatis</span>
          </div>
        </section>

        {active ? (
          <section className="pm-status-card">
            <div>
              <span className={`pm-badge ${statusClass(getSubscriptionStatus(active))}`}>
                {getSubscriptionStatus(active)}
              </span>
              <h3>{active.planName}</h3>
              <p>
                Berlaku {formatDate(active.startDate)} sampai{' '}
                {formatDate(active.endDate)}.{' '}
                Paket tidak diperpanjang otomatis, jadi tidak ada tagihan tanpa
                persetujuanmu.
              </p>
              {active.autoRenew && daysUntil(active.endDate) <= 7 && (
                <p>
                  <strong>Pengingat:</strong> paketmu berakhir dalam {daysUntil(active.endDate)} hari.
                  Setelah berakhir, kamu bisa membeli paket lagi di halaman ini.
                </p>
              )}
              <div className="pm-status-meta">
                <span className="pm-chip">
                  ◷ Sisa kuota sesi: {quotaLeft} dari {active.sessionQuota}
                </span>
                <span className="pm-chip">％ Diskon konsultasi {active.discount}%</span>
              </div>
            </div>

            <div className="pm-status-actions">
              <Link to="/konsultasi-khusus" className="pm-btn pm-btn-primary">
                Pakai untuk Konsultasi Khusus
              </Link>
              <button
                type="button"
                className="pm-btn pm-btn-ghost"
                onClick={toggleReminder}
              >
                {active.autoRenew ? 'Matikan Pengingat' : 'Aktifkan Pengingat'}
              </button>
            </div>
          </section>
        ) : (
          <section className="pm-status-card">
            <div>
              <span className="pm-badge berakhir">Paket Basic</span>
              <h3>Kamu belum berlangganan</h3>
              <p>
                Fitur dasar tetap bisa kamu pakai gratis. Pilih paket di bawah
                untuk membuka kuota dan diskon Konsultasi Khusus.
              </p>
            </div>
          </section>
        )}

        <PendingPayments payments={payments} />

        <section className="pm-section">
          <div className="pm-section-title">
            <h2>Paket tersedia</h2>
            <p>Harga sudah termasuk semua fitur yang tercantum.</p>
          </div>

          <div className="pm-plan-grid">
            {plans.map((plan) => {
              const isCurrent = active ? active.planId === plan.id : plan.price === 0
              return (
                <article
                  key={plan.id}
                  className={`pm-plan-card ${plan.recommended ? 'featured' : ''} ${isCurrent ? 'current' : ''}`}
                >
                  {plan.recommended && <span className="pm-plan-ribbon">Paling hemat</span>}
                  <h3>{plan.name}</h3>
                  <p>{plan.description}</p>

                  <div className="pm-plan-price">
                    <strong>{plan.price === 0 ? 'Gratis' : formatRupiah(plan.price)}</strong>
                    {plan.price > 0 && <span>{plan.periodLabel}</span>}
                  </div>

                  <ul>
                    {plan.features.map((feature) => (
                      <li key={feature}>
                        <span>✓</span>
                        {feature}
                      </li>
                    ))}
                  </ul>

                  {isCurrent ? (
                    <button type="button" className="pm-btn pm-btn-ghost pm-btn-block" disabled>
                      Paket saat ini
                    </button>
                  ) : plan.price === 0 ? (
                    <button type="button" className="pm-btn pm-btn-ghost pm-btn-block" disabled>
                      Termasuk di semua paket
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`pm-btn pm-btn-block ${plan.recommended ? 'pm-btn-primary' : 'pm-btn-ghost'}`}
                      onClick={() => openCheckout(plan)}
                    >
                      {active ? 'Ganti ke paket ini' : 'Pilih paket'}
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        </section>

        <section className="pm-section">
          <div className="pm-section-title">
            <h2>Riwayat langganan</h2>
            <p>Catatan pembayaran paket di akunmu.</p>
          </div>

          {history.length === 0 ? (
            <div className="pm-empty">Belum ada transaksi langganan.</div>
          ) : (
            <div className="pm-table-wrap">
              <table className="pm-table">
                <thead>
                  <tr>
                    <th>Paket</th>
                    <th>Periode</th>
                    <th>Pembayaran</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.planName}</strong>
                        <small>{item.id}</small>
                      </td>
                      <td>
                        {formatDate(item.startDate)}
                        <small>s.d. {formatDate(item.endDate)}</small>
                      </td>
                      <td>{item.paymentMethod}</td>
                      <td>{formatRupiah(item.price)}</td>
                      <td>
                        <span className={`pm-badge ${statusClass(getSubscriptionStatus(item))}`}>
                          {getSubscriptionStatus(item)}
                        </span>
                      </td>
                      <td>
                        {['Dibatalkan', 'Berakhir'].includes(getSubscriptionStatus(item)) ? (
                          <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" onClick={() => deleteHistory(item)}>
                            Hapus
                          </button>
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="pm-section">
          <div className="pm-section-title">
            <h2>Pertanyaan umum</h2>
          </div>
          <div className="pm-faq">
            <details>
              <summary>Apa bedanya Konsultasi biasa dan Konsultasi Khusus?</summary>
              <p>
                Konsultasi biasa adalah pengajuan jadwal langsung ke konselor.
                Konsultasi Khusus memberi pilihan layanan (chat, voice call,
                video call, atau paket beberapa sesi), pencocokan psikolog sesuai
                topik, dan formulir pra-konsultasi agar psikolog lebih siap.
              </p>
            </details>
            <details>
              <summary>Bagaimana kuota sesi dipakai?</summary>
              <p>
                Setiap pemesanan Konsultasi Khusus satu sesi otomatis memakai
                kuota bila masih ada. Bila kuota habis, kamu tetap mendapat
                diskon sesuai paket.
              </p>
            </details>
            <details>
              <summary>Apakah paket diperpanjang otomatis?</summary>
              <p>
                Tidak. Paket berhenti sendiri di akhir periode. Aktifkan pengingat
                bila ingin diberi tahu di halaman ini saat paket hampir berakhir.
              </p>
            </details>
          </div>
        </section>

        <div className="pm-note">
          <strong>Pembayaran.</strong> Diproses oleh Midtrans lewat transfer bank,
          e-wallet, QRIS, atau kartu. Harga dan fasilitas paket diatur oleh Admin
          CalmMind.
        </div>

        {(checkoutPlan || paidSubscription) && createPortal(
          <div className="pm-modal-overlay" onClick={closeCheckout}>
            <div
              className="pm-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="checkout-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button type="button" className="pm-modal-close" onClick={closeCheckout} aria-label="Tutup">
                ×
              </button>

              {paidSubscription ? (
                <div className="pm-success">
                  <div className="pm-success-icon">✓</div>
                  <span className="pm-eyebrow">Pembayaran berhasil</span>
                  <h2 id="checkout-title">Selamat, {paidSubscription.planName} aktif!</h2>
                  <p>
                    Paketmu berlaku sampai {formatDate(paidSubscription.endDate)}.
                    Kamu punya {paidSubscription.sessionQuota} kuota sesi Konsultasi
                    Khusus untuk periode ini.
                  </p>
                  <div className="ks-nav">
                    <button type="button" className="pm-btn pm-btn-ghost" onClick={closeCheckout}>
                      Tutup
                    </button>
                    <Link to="/konsultasi-khusus" className="pm-btn pm-btn-primary">
                      Mulai Konsultasi Khusus
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handlePay} noValidate>
                  <span className="pm-eyebrow">Checkout</span>
                  <h2 id="checkout-title">{checkoutPlan.name}</h2>

                  <div className="pm-summary">
                    <div>
                      <span>Harga paket</span>
                      <strong>{formatRupiah(checkoutPlan.price)}</strong>
                    </div>
                    <div>
                      <span>Periode</span>
                      <strong>{checkoutPlan.periodLabel.replace('/', '')}</strong>
                    </div>
                    <div>
                      <span>Kuota Konsultasi Khusus</span>
                      <strong>{checkoutPlan.sessionQuota} sesi</strong>
                    </div>
                    <div className="pm-summary-total">
                      <span>Total bayar</span>
                      <strong>{formatRupiah(checkoutPlan.price)}</strong>
                    </div>
                  </div>

                  {active && (
                    <p className="ks-hint">
                      Paket {active.planName} yang sedang berjalan akan digantikan oleh paket ini.
                    </p>
                  )}

                  <p className="ks-hint">
                    Pilih cara bayar (transfer bank, e-wallet, QRIS, atau kartu) di
                    jendela Midtrans setelah menekan Bayar.
                  </p>

                  <label className="pm-check">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(event) => {
                        setAgreed(event.target.checked)
                        setError('')
                      }}
                    />
                    Saya setuju membayar paket ini untuk satu periode. Paket tidak
                    diperpanjang otomatis.
                  </label>

                  {error && (
                    <p className="pm-error" role="alert">
                      {error}
                    </p>
                  )}

                  <button type="submit" className="pm-btn pm-btn-primary pm-btn-block" disabled={payments.busy}>
                    {payments.busy ? 'Memproses...' : `Bayar ${formatRupiah(checkoutPlan.price)}`}
                  </button>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
      </div>
    </UserLayout>
  )
}

export default Berlangganan
