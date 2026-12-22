import { useState } from 'react'
import { Link } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import Icon from '../components/Icon'
import PendingPayments from '../components/PendingPayments'
import { PaymentReview, PaymentSuccess } from '../components/Payment'
import PlanCard from '../components/PlanCard'
import { requireLogin } from '../api/guest'
import { getList } from '../api/store'
import { usePayments } from '../api/payments'
import { useList, useRefresh } from '../api/useList'
import {
  formatRupiah,
  getActiveSubscription,
  getSubscriptionStatus,
  getSubscriptionValue,
  getUpgradeCredit,
  updateSubscription,
} from '../utils/subscriptionData'
import '../styles/Premium.css'
import '../components/Consultation.css'
import './Berlangganan.css'

const formatDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

const daysUntil = (value) => Math.max(0, Math.ceil((new Date(`${value}T23:59:59`) - new Date()) / 86400000))

// upgradeFrom: langganan yang di-upgrade. Masa aktifnya dihitung sejak langganan itu dimulai.
const planEnd = (months, upgradeFrom) => {
  const date = upgradeFrom ? new Date(`${upgradeFrom.startDate}T00:00:00`) : new Date()
  date.setMonth(date.getMonth() + months)
  const end = date.toLocaleDateString('en-CA')
  return upgradeFrom && upgradeFrom.endDate > end ? upgradeFrom.endDate : end
}

// createdAt adalah waktu bayar; startDate bisa lebih awal pada langganan hasil upgrade.
const paidDate = (item) =>
  formatDate(item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-CA') : item.startDate)

const REASONS = [
  { icon: 'shield', title: 'Aman dan Terpercaya', text: 'Pembayaran diproses oleh Midtrans dan datamu hanya bisa dilihat olehmu.' },
  { icon: 'brain', title: 'Didampingi Ahli', text: 'Sesi dilakukan bersama psikolog atau konselor mitra CalmMind.' },
  { icon: 'heart', title: 'Dukungan Nyata', text: 'Kuota sesi tiap periode untuk mendukung perjalananmu.' },
  { icon: 'star', title: 'Lebih Hemat', text: 'Dapatkan potongan harga untuk setiap Konsultasi Khusus.' },
]

function Berlangganan() {
  const plans = useList('plans').filter((plan) => plan.active)
  const history = useList('subscriptions')
  useRefresh('plans,subscriptions')
  const active = getActiveSubscription(localStorage.getItem('calmmindUserEmail'))

  const [choosing, setChoosing] = useState(false) // pelanggan yang ingin ganti paket
  const [plan, setPlan] = useState(null) // paket yang akan dibayar
  const [paid, setPaid] = useState(null)
  const [error, setError] = useState('')

  const payments = usePayments('Langganan', (payment) => {
    setPlan(null)
    setChoosing(false)
    setPaid(getList('subscriptions').find((item) => item.id === payment.referenceId) || null)
    window.scrollTo({ top: 0 })
  })

  const openPlan = (item) => {
    if (!requireLogin(`berlangganan ${item.name}`)) return
    setPlan(item)
    setError('')
    window.scrollTo({ top: 0 })
  }

  const handlePay = async () => {
    setError('')
    try {
      await payments.checkout('subscription', { planId: plan.id })
      // Bila lunas, halaman sukses dibuka oleh usePayments. Bila belum,
      // tagihannya tampil di bagian Menunggu pembayaran.
      setPlan(null)
    } catch (payError) {
      setError(payError.message)
    }
  }

  if (paid) {
    return (
      <UserLayout guest>
        <PaymentSuccess
          message={`${paid.planName} sudah aktif sampai ${formatDate(paid.endDate)}. Selamat menikmati manfaatnya!`}
          info={[
            ['', 'No. Transaksi', paid.id],
            ['', 'Tanggal Pembayaran', paidDate(paid)],
            ['', 'Metode Pembayaran', paid.paymentMethod],
            ['', 'Status', 'Berhasil'],
          ]}
          detail={[
            ['crown', 'Paket', paid.planName],
            ['calendar', 'Berlaku sampai', formatDate(paid.endDate)],
            ['headset', 'Kuota Konsultasi Khusus', `${paid.sessionQuota} sesi`],
            ...(paid.upgradeCredit > 0
              ? [
                  ['', 'Harga Paket', formatRupiah(getSubscriptionValue(paid))],
                  ['', 'Sudah dibayar di paket lama', `-${formatRupiah(paid.upgradeCredit)}`],
                ]
              : []),
          ]}
          total={paid.price}
          invoicePath={`/invoice/langganan/${encodeURIComponent(paid.id)}`}
          closeLabel="Lihat Status Berlangganan"
          onClose={() => setPaid(null)}
        />
      </UserLayout>
    )
  }

  if (plan) {
    const credit = getUpgradeCredit(plan, active)
    const quotaUsed = active?.quotaUsed || 0
    let note = 'Kamu membayar untuk satu periode. Paket tidak diperpanjang otomatis, jadi tidak ada tagihan tanpa persetujuanmu.'
    if (credit > 0) {
      note = `Kamu cukup membayar selisih dari ${active.planName}. Masa aktif dihitung sejak ${formatDate(active.startDate)}`
        + `${quotaUsed > 0 ? `, dan ${quotaUsed} kuota yang sudah terpakai tetap terhitung.` : '.'}`
    } else if (active) {
      note = `Paket ${active.planName} yang sedang berjalan akan digantikan oleh paket ini.`
    }
    return (
      <UserLayout guest>
        <PaymentReview
          title="Selesaikan pembayaran untuk mengklaim benefit Anda."
          costs={[
            ['Durasi', `${plan.periodMonths} Bulan`],
            ['Akses hingga', formatDate(planEnd(plan.periodMonths, credit > 0 ? active : null))],
            ['Biaya Paket', plan.price],
            ...(credit > 0 ? [[`Sudah dibayar (${active.planName})`, `-${formatRupiah(credit)}`]] : []),
          ]}
          total={plan.price - credit}
          note={note}
          busy={payments.busy}
          error={error}
          onPay={handlePay}
          onBack={() => setPlan(null)}
        >
          <div className="sub-plan">
            <span className="plan-item-icon"><Icon name={plan.recommended ? 'crownFill' : 'sprout'} size={42} /></span>
            <div>
              <h2 className="ui-title">{plan.name}</h2>
              <p className="ui-text">{plan.description}</p>
            </div>
          </div>
          <h3 className="ui-title sub-benefit-title">Benefit</h3>
          <BenefitList items={plan.features} />
        </PaymentReview>
      </UserLayout>
    )
  }

  if (active && !choosing) {
    return (
      <UserLayout guest>
        <Status active={active} plan={plans.find((item) => item.id === active.planId)} history={history} payments={payments} onChangePlan={() => setChoosing(true)} />
      </UserLayout>
    )
  }

  return (
    <UserLayout guest>
      <header className="ui-head">
        <h1>Pilih Ruang Tumbuh mu</h1>
        <p>Dapatkan kuota sesi, tes lengkap, dan video edukasi untuk mendampingi perjalananmu.</p>
        {active && (
          <button type="button" className="ui-back" onClick={() => setChoosing(false)}><Icon name="arrowLeft" size={20} /> Kembali ke status</button>
        )}
      </header>

      <div className="ui-stack">
        <PendingPayments payments={payments} />

        <div className="plan-grid sub-plans">
          {plans.filter((item) => item.price > 0).map((item) => {
            const isCurrent = active?.planId === item.id
            const credit = getUpgradeCredit(item, active)
            let label = `Berlangganan ${item.name}`
            if (isCurrent) label = 'Paket saat ini'
            else if (credit > 0) label = `Upgrade, bayar ${formatRupiah(item.price - credit)}`
            return (
              <PlanCard key={item.id} plan={item}>
                {credit > 0 && (
                  <p className="sub-upgrade">
                    Kamu sudah membayar {formatRupiah(credit)} untuk {active.planName}, jadi cukup bayar selisihnya.
                  </p>
                )}
                <button type="button" className="plan-button" disabled={isCurrent} onClick={() => openPlan(item)}>
                  {label}
                </button>
              </PlanCard>
            )
          })}
        </div>

        <section className="ui-card">
          <h2 className="ui-title">Kenapa Berlangganan Calmmind?</h2>
          <div className="sub-reasons">
            {REASONS.map((item) => (
              <div key={item.title}>
                <span><Icon name={item.icon} size={26} /></span>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {history.length > 0 && <PaymentHistory history={history} />}

        <section className="ui-card">
          <h2 className="ui-title">Pertanyaan umum</h2>
          <div className="pm-faq sub-faq">
            <details>
              <summary>Apa bedanya Konsultasi biasa dan Konsultasi Khusus?</summary>
              <p>
                Konsultasi biasa adalah pengajuan jadwal langsung ke konselor. Konsultasi Khusus memberi pilihan
                layanan (chat, voice call, video call, atau paket beberapa sesi), pencocokan psikolog sesuai topik,
                dan formulir pra-konsultasi agar psikolog lebih siap.
              </p>
            </details>
            <details>
              <summary>Bagaimana kuota sesi dipakai?</summary>
              <p>
                Setiap pemesanan Konsultasi Khusus satu sesi otomatis memakai kuota bila masih ada. Bila kuota habis,
                kamu tetap mendapat diskon sesuai paket.
              </p>
            </details>
            <details>
              <summary>Bagaimana bila ingin naik ke paket yang lebih mahal?</summary>
              <p>
                Selama paketmu masih aktif, kamu cukup membayar selisih harganya. Masa aktif paket baru dihitung sejak
                paket lama dimulai, dan kuota yang sudah terpakai tetap terhitung.
              </p>
            </details>
            <details>
              <summary>Apakah paket diperpanjang otomatis?</summary>
              <p>Tidak. Paket berhenti sendiri di akhir periode. Kamu bisa mengaktifkan pengingat di halaman status.</p>
            </details>
          </div>
        </section>
      </div>
    </UserLayout>
  )
}

function BenefitList({ items = [] }) {
  return (
    <ul className="sub-benefits">
      {items.map((item) => <li key={item}><Icon name="checkCircle" size={20} />{item}</li>)}
    </ul>
  )
}

/* ---------- Status Berlangganan ---------- */

function Status({ active, plan, history, payments, onChangePlan }) {
  const left = daysUntil(active.endDate)
  const total = Math.max(1, Math.round((new Date(active.endDate) - new Date(active.startDate)) / 86400000))
  const quotaLeft = Math.max(0, (active.sessionQuota || 0) - (active.quotaUsed || 0))
  const circle = 2 * Math.PI * 62

  return (
    <>
      <header className="ui-head">
        <h1>Status Berlangganan</h1>
        <p>Kelola status langganan dan nikmati seluruh manfaat CalmMind.</p>
      </header>

      <div className="ui-stack">
        <PendingPayments payments={payments} />

        <section className="ui-card">
          <div className="sub-active">
            <span><Icon name="checkCircle" size={34} /></span>
            <div>
              <h2 className="ui-title">Langganan Aktif</h2>
              <p className="ui-text">Terima kasih telah menjadi bagian dari CalmMind.</p>
            </div>
            <span className="status-tag aktif">AKTIF</span>
          </div>
          <div className="sub-facts">
            <div><small>Paket Berlangganan</small><strong>{active.planName}</strong></div>
            <div><small>Harga</small><strong>{formatRupiah(getSubscriptionValue(active))} {active.periodLabel}</strong></div>
            <div><small>Tanggal Aktif</small><strong>{formatDate(active.startDate)}</strong></div>
            <div><small>Tanggal Berakhir</small><strong>{formatDate(active.endDate)}</strong></div>
          </div>
        </section>

        <div className="ui-two">
          <section className="ui-card">
            <h2 className="ui-title">Sisa Masa Aktif</h2>
            <div className="sub-remaining">
              <svg viewBox="0 0 150 150" role="img" aria-label={`${left} hari lagi`}>
                <circle cx="75" cy="75" r="62" fill="none" stroke="var(--cm-purple-100)" strokeWidth="11" />
                <circle cx="75" cy="75" r="62" fill="none" stroke="var(--cm-accent)" strokeWidth="11" strokeLinecap="round"
                  strokeDasharray={`${Math.min(1, left / total) * circle} ${circle}`} transform="rotate(-90 75 75)" />
                <text x="75" y="78" textAnchor="middle">{left}</text>
                <text x="75" y="98" textAnchor="middle" className="small">HARI LAGI</text>
              </svg>
              <div>
                <small>Berakhir pada</small>
                <strong>{formatDate(active.endDate)}</strong>
                <p>Paket tidak diperpanjang otomatis.</p>
              </div>
            </div>
          </section>

          <section className="ui-card">
            <h2 className="ui-title">Manfaat Aktif Anda</h2>
            <BenefitList
              items={[
                `Sisa ${quotaLeft} dari ${active.sessionQuota} kuota Konsultasi Khusus`,
                `Diskon ${active.discount}% untuk Konsultasi Khusus`,
                'Tes Burnout, Tes Kesepian, dan video edukasi',
                // Kuota dan diskon sudah tampil di atas dengan angka terbaru.
                ...(plan?.features || []).filter((item) => !/kuota|diskon|sesi/i.test(item)),
              ]}
            />
          </section>
        </div>

        <h2 className="ui-title">Kelola Langganan Anda</h2>
        <div className="ui-three">
          <section className="ui-card sub-manage">
            <h3>Ganti Paket</h3>
            <p>Ubah paket berlangganan sesuai kebutuhanmu.</p>
            <button type="button" className="ui-button outline" onClick={onChangePlan}>Ganti Paket</button>
          </section>
          <section className="ui-card sub-manage">
            <h3>Pengingat Berakhir</h3>
            <p>{active.autoRenew ? 'Kamu akan diingatkan sebelum paket berakhir.' : 'Pengingat sebelum paket berakhir sedang mati.'}</p>
            <button type="button" className="ui-button outline" onClick={() => updateSubscription(active.id, { autoRenew: !active.autoRenew })}>
              {active.autoRenew ? 'Matikan' : 'Aktifkan'}
            </button>
          </section>
          <section className="ui-card sub-manage">
            <h3>Pakai Kuota Sesi</h3>
            <p>Pesan Konsultasi Khusus dengan kuota atau diskonmu.</p>
            <Link to="/konsultasi-khusus" className="ui-button">Mulai</Link>
          </section>
        </div>

        <PaymentHistory history={history} />
      </div>
    </>
  )
}

function PaymentHistory({ history }) {
  return (
    <section className="ui-card">
      <h2 className="ui-title">Riwayat Pembayaran</h2>
      <div className="pm-table-wrap sub-history">
        <table className="pm-table">
          <thead>
            <tr><th>Invoice ID</th><th>Paket</th><th>Tanggal</th><th>Metode</th><th>Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            {history.map((item) => {
              const status = getSubscriptionStatus(item)
              return (
                <tr key={item.id}>
                  <td><Link to={`/invoice/langganan/${encodeURIComponent(item.id)}`} className="ui-link">{item.id}</Link></td>
                  <td>{item.planName}</td>
                  <td>{paidDate(item)}</td>
                  <td>{item.paymentMethod}</td>
                  <td>{formatRupiah(item.price)}</td>
                  <td><span className={`status-tag ${status.toLowerCase()}`}>{status}</span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default Berlangganan
