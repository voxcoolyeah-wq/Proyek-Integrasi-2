import { Link } from 'react-router-dom'
import Icon from './Icon'
import { formatRupiah } from '../utils/subscriptionData'
import './Payment.css'

// Semua cara bayar ini tersedia di jendela Midtrans.
const METHODS = [
  { icon: 'wallet', name: 'Virtual Account (VA)', detail: 'BCA, BNI, BRI, Mandiri, Permata' },
  { icon: 'phone', name: 'E-Wallet dan QRIS', detail: 'GoPay, ShopeePay, dan aplikasi yang mendukung QRIS' },
  { icon: 'briefcase', name: 'Kartu Kredit / Debit', detail: 'Visa, Mastercard, JCB' },
  { icon: 'bank', name: 'Transfer Bank', detail: 'Lewat ATM, mobile banking, atau internet banking' },
]

export function DetailRows({ rows }) {
  return (
    <dl className="pay-rows">
      {rows.map(([icon, label, value]) => (
        <div key={label}>
          <dt>{icon && <Icon name={icon} size={20} />}{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Halaman ringkasan sebelum membayar. children: isi kartu kiri (detail pesanan).
 * costs: [[label, nilai]] baris biaya. note: kalimat di kotak "Penting!".
 */
export function PaymentReview({ title, children, costs, total, note, busy, error, onPay, onBack }) {
  return (
    <>
      <header className="ui-head">
        <h1>Pembayaran</h1>
        <p>{title}</p>
      </header>
      <div className="pay-grid">
        <section className="ui-card">
          {children}
          <dl className="pay-costs">
            {costs.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{typeof value === 'number' ? formatRupiah(value) : value}</dd></div>
            ))}
          </dl>
          <div className="pay-total">
            <span>Total Pembayaran</span>
            <strong>{formatRupiah(total)}</strong>
          </div>
        </section>

        <section className="ui-card pay-methods">
          <div className="ui-row">
            <h2 className="ui-title">Metode Pembayaran</h2>
            <button type="button" className="ui-link" onClick={onBack} aria-label="Kembali"><Icon name="arrowLeft" size={26} /></button>
          </div>
          <p className="ui-text">Tersedia lewat Midtrans. Kamu memilihnya setelah menekan Bayar sekarang.</p>
          <ul>
            {METHODS.map((method) => (
              <li key={method.name}>
                <Icon name={method.icon} size={28} />
                <div><strong>{method.name}</strong><small>{method.detail}</small></div>
              </li>
            ))}
          </ul>
          <div className="pay-note">
            <Icon name="info" size={26} />
            <div><strong>Penting!</strong><p>{note}</p></div>
          </div>
          {error && <p className="ui-message error" role="alert">{error}</p>}
          <button type="button" className="ui-button block" disabled={busy} onClick={onPay}>
            {busy ? 'Memproses...' : 'Bayar sekarang'}
          </button>
        </section>

        <PaymentHelp />
      </div>
    </>
  )
}

// Halaman setelah pembayaran lunas. info: baris rincian transaksi, detail: baris pesanan.
export function PaymentSuccess({ message, info, detail, total, invoicePath, onClose, closeLabel = 'Kembali', children }) {
  return (
    <>
      <header className="ui-head">
        <h1>Pembayaran</h1>
        <p>Terima kasih, pesananmu sudah kami terima.</p>
      </header>
      <div className="pay-grid">
        <section className="ui-card">
          <h2 className="ui-title">Rincian Pembayaran</h2>
          <DetailRows rows={info} />
          <h2 className="ui-title pay-second">Detail Pesanan</h2>
          <DetailRows rows={detail} />
          <div className="pay-total row">
            <span>Total Pembayaran</span>
            <strong>{formatRupiah(total)}</strong>
          </div>
        </section>
        <section className="ui-card pay-done" role="status">
          <span className="pay-check"><Icon name="check" size={64} /></span>
          <h2 className="ui-title">Pembayaran Berhasil</h2>
          <p className="ui-text">{message}</p>
          {children}
          {invoicePath && <Link to={invoicePath} className="ui-button block">Invoice</Link>}
          <button type="button" className="ui-button outline block" onClick={onClose}>{closeLabel}</button>
        </section>
        <PaymentHelp />
      </div>
    </>
  )
}

function PaymentHelp() {
  return (
    <>
      <div className="pay-help">
        <Icon name="shieldCheck" size={30} />
        <div><strong>Transaksi aman & terpercaya</strong><p>Pembayaran diproses oleh Midtrans.</p></div>
      </div>
      <div className="pay-help">
        <Icon name="headset" size={30} />
        <div><strong>Butuh Bantuan?</strong><p>Tagihan yang belum selesai bisa dilanjutkan dari bagian Menunggu pembayaran.</p></div>
      </div>
    </>
  )
}
