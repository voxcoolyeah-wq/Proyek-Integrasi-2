import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import Icon from '../components/Icon'
import CalmMindLogo from '../components/CalmMindLogo'
import { api } from '../api/client'
import { getCurrentUser } from '../api/store'
import { useList } from '../api/useList'
import { formatRupiah, getSubscriptionValue } from '../utils/subscriptionData'
import './Invoice.css'

const formatDate = (value) =>
  new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

// Bukti pembayaran langganan atau konsultasi, diisi dari data transaksi milik User.
function Invoice() {
  const { kind, id } = useParams()
  const navigate = useNavigate()
  const subscriptions = useList('subscriptions')
  const consultations = useList('consultations')
  const user = getCurrentUser() || {}
  const [payments, setPayments] = useState([])

  useEffect(() => {
    api('payments').then((data) => setPayments(data.payments)).catch(() => {})
  }, [])

  const isPlan = kind === 'langganan'
  const item = (isPlan ? subscriptions : consultations).find((row) => row.id === id)

  if (!item || (!isPlan && item.paymentStatus !== 'Lunas')) {
    return (
      <UserLayout>
        <header className="ui-head"><h1>Invoice</h1><p>Bukti pembayaranmu di CalmMind.</p></header>
        <div className="ui-card">
          <div className="ui-empty">Invoice tidak ditemukan.<br /><Link to="/dashboard" className="ui-button">Kembali ke Beranda</Link></div>
        </div>
      </UserLayout>
    )
  }

  const base = isPlan ? getSubscriptionValue(item) : item.basePrice || item.price
  const discount = base - item.price
  // Biaya layanan ditagih di luar harga sesi, jadi diambil dari pembayarannya.
  const payment = payments.find((row) => row.referenceId === item.id && row.status === 'Lunas')
  const serviceFee = !isPlan && payment ? payment.amount - item.price : 0
  const title = isPlan ? item.planName : item.serviceName || 'Konsultasi'
  const subtitle = isPlan
    ? `${formatDate(item.startDate)} sampai ${formatDate(item.endDate)}`
    : `${item.counselorName}, ${formatDate(item.date)} pukul ${item.time} WIB`

  return (
    <UserLayout>
      <article className="ui-card invoice">
        <div className="ui-row invoice-tools">
          <button type="button" className="ui-button outline" onClick={() => window.print()}><Icon name="print" size={20} /> Cetak</button>
          <button type="button" className="ui-back" onClick={() => navigate(-1)}><Icon name="arrowLeft" size={20} /> Kembali</button>
        </div>

        <header>
          <div><h1>INVOICE</h1><small>DIGITAL HEALTHCARE SOLUTIONS</small></div>
          <CalmMindLogo size={44} subtitle="Mental Wellness Center" />
        </header>

        <section className="invoice-to">
          <div><small>KEPADA:</small><strong>{user.name}</strong><span>{user.email}</span></div>
          <div><small>TANGGAL:</small><strong>{formatDate(item.createdAt || item.startDate)}</strong><small>NO INVOICE:</small><strong>{item.id}</strong></div>
        </section>

        <div className="invoice-table">
          <table>
            <thead><tr><th>Keterangan</th><th>Harga</th><th>Jml</th><th>Total</th></tr></thead>
            <tbody>
              <tr>
                <td><strong>{title}</strong><small>{subtitle}</small></td>
                <td>{formatRupiah(base)}</td><td>1</td><td>{formatRupiah(base)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <section className="invoice-sum">
          <div className="invoice-method">
            <small>METODE PEMBAYARAN:</small>
            <p>Metode: <strong>{item.paymentMethod || 'Midtrans'}</strong></p>
            <p>Status: <strong>Berhasil</strong></p>
          </div>
          <dl>
            <div><dt>SUB TOTAL</dt><dd>{formatRupiah(base)}</dd></div>
            {discount > 0 && <div><dt>{isPlan ? 'DIBAYAR DI PAKET LAMA' : 'POTONGAN'}</dt><dd>-{formatRupiah(discount)}</dd></div>}
            {serviceFee > 0 && <div><dt>BIAYA LAYANAN</dt><dd>{formatRupiah(serviceFee)}</dd></div>}
            <div className="total"><dt>TOTAL</dt><dd>{formatRupiah(item.price + serviceFee)}</dd></div>
          </dl>
        </section>

        <footer>
          <small>TERIMA KASIH ATAS</small>
          <strong>KEPERCAYAAN ANDA PADA CALM MIND</strong>
        </footer>
      </article>
    </UserLayout>
  )
}

export default Invoice
