import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import Avatar from '../components/Avatar'
import BookingModal from '../components/BookingModal'
import ConsultationHistory from '../components/ConsultationHistory'
import CounselorCard from '../components/CounselorCard'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import PendingPayments from '../components/PendingPayments'
import { DetailRows, PaymentReview, PaymentSuccess } from '../components/Payment'
import '../styles/Premium.css'
import { getActiveCounselors } from '../utils/calmmindData'
import { isGuest, requireLogin } from '../api/guest'
import { getList, loadData } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { usePayments } from '../api/payments'
import { formatRupiah } from '../utils/subscriptionData'

const UNPAID_MESSAGE =
  'Pembayaran untuk jadwal ini belum selesai. Tutup formulir ini, lalu lanjutkan atau batalkan lewat bagian Menunggu pembayaran.'

const PRICES = [
  { label: 'Semua Harga', test: () => true },
  { label: 'Sampai Rp 75.000', test: (price) => price <= 75000 },
  { label: 'Rp 75.000 - 150.000', test: (price) => price > 75000 && price <= 150000 },
  { label: 'Di atas Rp 150.000', test: (price) => price > 150000 },
]

const formatDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

const sessionRows = (item) => [
  ['calendar', 'Tanggal Konsultasi', formatDate(item.date)],
  ['clock', 'Jam Konsultasi', `${item.time} WIB`],
  ['video', 'Metode Konsultasi', item.method === 'Chat' ? 'Online (Chat)' : `Online (${item.method})`],
]

function Konsultasi() {
  // Konselor dan tarif selalu mengikuti data terbaru dari Admin dan Mitra.
  const partners = useList('partners')
  const counselors = useMemo(() => getActiveCounselors(partners), [partners])
  const consultations = useList('consultations')
  useRefresh('partners,schedules,consultations,bookedSlots')

  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState(searchParams.get('tab') === 'history' && !isGuest() ? 'history' : 'counselors')
  const [search, setSearch] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [price, setPrice] = useState(0)
  const [detail, setDetail] = useState(null)
  const [counselor, setCounselor] = useState(null) // formulir jadwal terbuka
  const [order, setOrder] = useState(null) // { counselor, form } yang akan dibayar
  const [paid, setPaid] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const payments = usePayments('Konsultasi Reguler', (payment) => {
    setOrder(null)
    const booking = getList('consultations').find((item) => item.id === payment.referenceId)
    setPaid(booking ? { ...booking, amount: payment.amount } : null)
    window.scrollTo({ top: 0 })
  })

  const specialties = [...new Set(counselors.map((item) => item.specialty))]
  const keyword = search.trim().toLowerCase()
  const shown = counselors.filter(
    (item) =>
      `${item.name} ${item.specialty}`.toLowerCase().includes(keyword) &&
      (!specialty || item.specialty === specialty) &&
      PRICES[price].test(item.price)
  )

  const openBooking = (item) => {
    setDetail(null)
    if (!requireLogin(`booking jadwal dengan ${item.name}`)) return
    setNotice('')
    setCounselor(item)
  }

  const openTab = (next) => {
    if (next === 'history' && !requireLogin('melihat riwayat konsultasi')) return
    setPaid(null)
    setTab(next)
  }

  const send = async (target, form) => {
    const { consultation } = await payments.checkout('consultation', { counselorEmail: target.email, ...form })
    if (consultation) {
      // Konselor tanpa tarif: pengajuan langsung terkirim.
      await loadData(['consultations', 'bookedSlots'], { force: true })
      setNotice('Pengajuan konsultasimu sudah terkirim. Konselor akan mengonfirmasinya.')
    }
  }

  const handleBooking = async (form) => {
    if (payments.pending.some((item) =>
      item.counselorEmail === counselor.email && item.slotDate === form.date && item.slotTime === form.time)) {
      return UNPAID_MESSAGE
    }

    if (counselor.price > 0) {
      setOrder({ counselor, form })
      setError('')
      window.scrollTo({ top: 0 })
    } else {
      try {
        await send(counselor, form)
        openTab('history')
      } catch (sendError) {
        return sendError.message
      }
    }
    setCounselor(null)
    return ''
  }

  const handlePay = async () => {
    setError('')
    try {
      await send(order.counselor, order.form)
      // Bila belum lunas, tagihannya tampil di bagian Menunggu pembayaran.
      setOrder(null)
    } catch (payError) {
      setError(payError.message)
    }
  }

  if (paid) {
    return (
      <UserLayout guest>
        <PaymentSuccess
          message={`Konsultasi dengan ${paid.counselorName} sudah dipesan. Konselor akan mengonfirmasi jadwalmu.`}
          info={[
            ['', 'No. Transaksi', paid.id],
            ['', 'Tanggal Pembayaran', new Date(paid.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })],
            ['', 'Metode Pembayaran', paid.paymentMethod || 'Midtrans'],
            ['', 'Status', 'Berhasil'],
          ]}
          detail={[...sessionRows(paid), ['person', 'Konselor', paid.counselorName]]}
          total={paid.amount}
          invoicePath={`/invoice/konsultasi/${encodeURIComponent(paid.id)}`}
          closeLabel="Lihat Riwayat Konsultasi"
          onClose={() => openTab('history')}
        />
      </UserLayout>
    )
  }

  if (order) {
    const { counselor: chosen, form } = order
    return (
      <UserLayout guest>
        <PaymentReview
          title="Selesaikan pembayaran untuk mengonfirmasi jadwal konsultasi Anda."
          costs={[['Biaya Konsultasi', chosen.price], ['Biaya layanan', payments.serviceFee]]}
          total={chosen.price + payments.serviceFee}
          note="Jadwalmu ditahan 60 menit. Selesaikan pembayaran dalam waktu itu agar jadwal tetap aman."
          busy={payments.busy}
          error={error}
          onPay={handlePay}
          onBack={() => setOrder(null)}
        >
          <h2 className="ui-title">Detail Konsultasi</h2>
          <div className="counselor-detail-top">
            <Avatar name={chosen.name} photo={chosen.photo} size={78} shape="square" />
            <div>
              <span className="ui-tag">{chosen.specialty}</span>
              <strong>{chosen.name}</strong>
              <small>Pengalaman: {chosen.experience}</small>
            </div>
          </div>
          <DetailRows rows={[...sessionRows(form), ['bulb', 'Topik', form.topic]]} />
        </PaymentReview>
      </UserLayout>
    )
  }

  return (
    <UserLayout guest>
      <header className="ui-head">
        <h1>Konsultasi Online</h1>
        <p>Bicarakan masalahmu secara privat bersama konselor ahli pilihanmu.</p>
      </header>

      <div className="ui-stack">
        <PendingPayments payments={payments} />
        {notice && <p className="ui-message" role="status">{notice}</p>}

        <div className="ui-pills">
          <button type="button" className={`ui-pill ${tab === 'counselors' ? 'active' : ''}`} onClick={() => openTab('counselors')}>Cari Konselor</button>
          <button type="button" className={`ui-pill ${tab === 'history' ? 'active' : ''}`} onClick={() => openTab('history')}>
            Riwayat Konsultasi ({consultations.length})
          </button>
        </div>

        {tab === 'history' ? (
          <section className="ui-card"><ConsultationHistory /></section>
        ) : (
          <>
            <div className="ui-card consult-filters">
              <label className="ui-search">
                <Icon name="search" size={24} />
                <input type="search" placeholder="Cari nama konselor atau psikolog..." aria-label="Cari konselor" value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
              <select className="ui-select" aria-label="Jenis konselor" value={specialty} onChange={(event) => setSpecialty(event.target.value)}>
                <option value="">Semua Konselor</option>
                {specialties.map((item) => <option key={item}>{item}</option>)}
              </select>
              <select className="ui-select" aria-label="Harga" value={price} onChange={(event) => setPrice(Number(event.target.value))}>
                {PRICES.map((item, index) => <option key={item.label} value={index}>{item.label}</option>)}
              </select>
            </div>

            {shown.length === 0 && (
              <div className="ui-empty"><Icon name="search" size={32} />Konselor tidak ditemukan. Coba kata kunci atau pilihan lain.</div>
            )}
            <div className="consult-grid">
              {shown.map((item) => (
                <CounselorCard key={item.id} counselor={item}>
                  <div className="consult-actions">
                    <button type="button" className="ui-link" onClick={() => setDetail(item)}>Lihat Profil</button>
                    <button type="button" className="counselor-book" onClick={() => openBooking(item)}>Booking Jadwal</button>
                  </div>
                </CounselorCard>
              ))}
            </div>
          </>
        )}

        <p className="ui-note">
          Untuk kebutuhan darurat atau ketika keselamatanmu terancam, segera hubungi layanan darurat 112 atau
          fasilitas kesehatan terdekat.
        </p>
      </div>

      {detail && (
        <Modal title="Profil Konselor" onClose={() => setDetail(null)}>
          <div className="counselor-detail">
            <div className="counselor-detail-top">
              <Avatar name={detail.name} photo={detail.photo} size={92} shape="square" />
              <div>
                <span className="ui-tag">{detail.specialty}</span>
                <strong>{detail.name}</strong>
                <small>{detail.experience}, {detail.sessions}</small>
              </div>
            </div>
            <h3>Tentang Konselor</h3>
            <p className="ui-text">{detail.description}</p>
            <h3>Hari Layanan</h3>
            <div className="history-tags">
              {(detail.availableDays.length > 0 ? detail.availableDays : ['Mengikuti jadwal praktik konselor']).map((day) => (
                <span className="ui-tag" key={day}>{day}</span>
              ))}
            </div>
            <h3>Biaya: {detail.price > 0 ? `${formatRupiah(detail.price)} / Sesi` : 'Gratis'}</h3>
            <button type="button" className="ui-button block" onClick={() => openBooking(detail)}>Booking Jadwal</button>
          </div>
        </Modal>
      )}

      {counselor && <BookingModal counselor={counselor} onSubmit={handleBooking} onClose={() => setCounselor(null)} />}
    </UserLayout>
  )
}

export default Konsultasi
