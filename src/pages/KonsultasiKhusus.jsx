import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import '../styles/Premium.css'
import {
  isCallMethod,
  getActiveCounselors,
  getAvailableTimes,
} from '../utils/calmmindData'
import {
  SPECIAL_TOPICS,
  calculateSpecialPrice,
  formatRupiah,
  getActiveSubscription,
  isCounselorRecommended,
} from '../utils/subscriptionData'
import { getList, loadData } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { usePayments } from '../api/payments'
import PendingPayments from '../components/PendingPayments'

const STEPS = ['Layanan', 'Ceritamu', 'Psikolog', 'Jadwal', 'Pembayaran']

const FEELING_DURATIONS = [
  'Kurang dari 2 minggu',
  '2 minggu - 1 bulan',
  '1 - 6 bulan',
  'Lebih dari 6 bulan',
]

const toISO = (date) => date.toLocaleDateString('en-CA')

const formatDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

const shortDate = (value) => {
  const date = new Date(`${value}T00:00:00`)
  return {
    day: date.toLocaleDateString('id-ID', { weekday: 'short' }),
    date: date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
  }
}

// Tanggal yang bisa dipilih: 14 hari ke depan.
function buildDateOptions() {
  const list = []
  const start = new Date()
  for (let offset = 0; offset < 14; offset += 1) {
    const day = new Date(start)
    day.setDate(start.getDate() + offset)
    list.push(toISO(day))
  }
  return list
}

const UNPAID_MESSAGE =
  'Pembayaran sesi ini belum selesai. Lanjutkan atau batalkan lewat bagian Menunggu pembayaran di atas.'

const emptyStory = {
  topic: '',
  description: '',
  duration: '',
  intensity: 0,
  selfHarm: '',
}

function KonsultasiKhusus() {
  const userEmail = (localStorage.getItem('calmmindUserEmail') || '').toLowerCase()

  // Layanan, tarif, dan psikolog selalu mengikuti data terbaru.
  const services = useList('services').filter((item) => item.active)
  const partners = useList('partners')
  const counselors = useMemo(() => getActiveCounselors(partners), [partners])
  useRefresh('services,partners,schedules,subscriptions,bookedSlots')
  useList('subscriptions')
  const subscription = getActiveSubscription(userEmail)

  const [step, setStep] = useState(1)
  const [serviceId, setServiceId] = useState('')
  const [story, setStory] = useState(emptyStory)
  const [counselorId, setCounselorId] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [booked, setBooked] = useState(null)

  const payments = usePayments('Konsultasi', (payment) => {
    const consultation = getList('consultations').find((item) => item.id === payment.referenceId)
    if (consultation) setBooked(consultation)
  })

  const service = services.find((item) => item.id === serviceId)
  const counselor = counselors.find((item) => item.id === counselorId)
  const topic = SPECIAL_TOPICS.find((item) => item.id === story.topic)
  const pricing = calculateSpecialPrice(service, subscription)
  // Biaya layanan platform tidak dikenakan bila sesi memakai kuota langganan.
  const payTotal = pricing.total > 0 ? pricing.total + payments.serviceFee : 0

  const sortedCounselors = useMemo(
    () =>
      [...counselors].sort(
        (a, b) =>
          Number(isCounselorRecommended(b, story.topic)) -
          Number(isCounselorRecommended(a, story.topic))
      ),
    [counselors, story.topic]
  )

  const [dateOptions] = useState(buildDateOptions)

  const timesFor = (value) => getAvailableTimes(counselor, value)

  const availableTimes = date ? timesFor(date) : []

  const updateStory = (changes) => {
    setStory((current) => ({ ...current, ...changes }))
    setError('')
  }

  const goTo = (target) => {
    setError('')
    setStep(target)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const validateStep = () => {
    if (step === 1 && !service) return 'Pilih salah satu jenis layanan.'
    if (step === 2) {
      if (!story.topic) return 'Pilih topik yang paling sesuai dengan ceritamu.'
      if (story.description.trim().length < 20) {
        return 'Ceritakan keluhanmu minimal 20 karakter agar psikolog lebih siap.'
      }
      if (!story.duration) return 'Pilih sudah berapa lama kamu merasakannya.'
      if (!story.intensity) return 'Pilih seberapa berat yang kamu rasakan (1-5).'
      if (!story.selfHarm) return 'Jawab pertanyaan keamanan terlebih dahulu.'
    }
    if (step === 3 && !counselor) return 'Pilih psikolog yang akan mendampingimu.'
    if (step === 4) {
      if (!date || !time) return 'Pilih tanggal dan jam sesi.'
      if (!timesFor(date).includes(time)) return 'Jam tersebut sudah tidak tersedia. Pilih jam lain.'
    }
    return ''
  }

  const next = () => {
    const message = validateStep()
    if (message) {
      setError(message)
      return
    }
    goTo(step + 1)
  }

  const autoMatch = () => {
    const match =
      sortedCounselors.find((item) => isCounselorRecommended(item, story.topic)) ||
      sortedCounselors[0]
    if (match) {
      setCounselorId(match.id)
      setDate('')
      setTime('')
      setError('')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!agreed) {
      setError('Centang persetujuan layanan untuk melanjutkan.')
      return
    }

    if (payments.pending.some((item) => item.slotDate === date && item.slotTime === time)) {
      setError(UNPAID_MESSAGE)
      return
    }

    if (!timesFor(date).includes(time)) {
      setError('Jadwal baru saja terisi. Kembali ke langkah Jadwal dan pilih jam lain.')
      return
    }

    setError('')
    try {
      const { consultation, payment } = await payments.checkout('consultation', {
        serviceId: service.id,
        counselorEmail: counselor.email,
        date,
        time,
        topic: topic.label,
        description: story.description.trim(),
        screening: {
          duration: story.duration,
          intensity: story.intensity,
          selfHarm: story.selfHarm,
        },
      })
      if (consultation) {
        // Sesi memakai kuota langganan, jadi langsung terkirim tanpa pembayaran.
        await loadData(['subscriptions', 'consultations', 'bookedSlots'], { force: true })
        setBooked(consultation)
      }
      if (payment) {
        // Terlihat hanya bila pembayaran belum lunas; bila lunas, halaman sukses yang tampil.
        setError(UNPAID_MESSAGE)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } catch (payError) {
      setError(payError.message)
    }
  }

  const restart = () => {
    setBooked(null)
    setStep(1)
    setServiceId('')
    setStory(emptyStory)
    setCounselorId('')
    setDate('')
    setTime('')
    setAgreed(false)
    setError('')
  }

  return (
    <UserLayout>
      <div className="pm-page">
        <div className="pm-heading">
          <div>
            <span className="pm-eyebrow">Konsultasi Khusus</span>
            <h1>Didampingi psikolog yang tepat untukmu</h1>
            <p>
              Pilih cara bercerita yang paling nyaman, ceritakan yang kamu
              rasakan, dan kami bantu mencocokkan dengan psikolog sesuai topikmu.
            </p>
          </div>
          <Link to="/berlangganan" className="pm-btn pm-btn-ghost">
            {subscription ? `Paket ${subscription.planName}` : 'Lihat paket hemat'}
          </Link>
        </div>

        {subscription ? (
          <div className="pm-note" style={{ marginTop: 0 }}>
            <strong>Langgananmu aktif.</strong> Sisa kuota{' '}
            {Math.max(0, subscription.sessionQuota - subscription.quotaUsed)} sesi dan diskon{' '}
            {subscription.discount}% untuk layanan lainnya.
          </div>
        ) : (
          <div className="pm-note" style={{ marginTop: 0 }}>
            <strong>Belum berlangganan?</strong> Dengan paket CalmMind kamu mendapat
            kuota sesi gratis dan diskon hingga 20%.{' '}
            <Link to="/berlangganan">Lihat paket</Link>
          </div>
        )}

        <PendingPayments payments={payments} />

        {booked ? (
          <section className="ks-panel pm-success" style={{ marginTop: 24 }}>
            <div className="pm-success-icon">✓</div>
            <span className="pm-eyebrow">Pemesanan terkirim</span>
            <h2>Sesi {booked.serviceName} sudah dipesan</h2>
            <p>
              {booked.counselorName} akan mengonfirmasi sesi pada{' '}
              {formatDate(booked.date)} pukul {booked.time} WIB.
              {booked.method === 'Chat' &&
                ' Setelah dikonfirmasi, ruang chat bisa dibuka dari Riwayat Konsultasi.'}
              {isCallMethod(booked.method) &&
                ` Setelah dikonfirmasi, ruang ${booked.method.toLowerCase()} bisa dibuka dari Riwayat Konsultasi.`}
              {booked.packageLeft > 0 &&
                ` Kamu masih punya ${booked.packageLeft} sesi yang bisa dijadwalkan di sana tanpa bayar lagi.`}
            </p>
            <div className="ks-nav" style={{ justifyContent: 'center' }}>
              <button type="button" className="pm-btn pm-btn-ghost" onClick={restart}>
                Pesan sesi lain
              </button>
              <Link to="/konsultasi?tab=history" className="pm-btn pm-btn-primary">
                Lihat Riwayat Konsultasi
              </Link>
            </div>
          </section>
        ) : (
          <>
            <ol className="ks-stepper">
              {STEPS.map((label, index) => (
                <li
                  key={label}
                  className={
                    index + 1 === step ? 'active' : index + 1 < step ? 'done' : ''
                  }
                >
                  <b>{index + 1 < step ? '✓' : index + 1}</b>
                  <span>{label}</span>
                </li>
              ))}
            </ol>

            <section className="ks-panel">
              {step === 1 && (
                <>
                  <h2>Pilih jenis layanan</h2>
                  <p>Semua sesi dilakukan bersama psikolog atau konselor mitra CalmMind.</p>
                  <div className="ks-card-grid">
                    {services.map((item) => {
                      const itemPrice = calculateSpecialPrice(item, subscription)
                      return (
                        <button
                          type="button"
                          key={item.id}
                          className={`ks-select-card ${serviceId === item.id ? 'selected' : ''}`}
                          onClick={() => {
                            setServiceId(item.id)
                            setError('')
                          }}
                          aria-pressed={serviceId === item.id}
                        >
                          {itemPrice.usesQuota && <span className="ks-tag">Pakai kuota</span>}
                          <span className="ks-icon">{item.icon}</span>
                          <strong>{item.name}</strong>
                          <small>{item.duration}</small>
                          <small>{item.description}</small>
                          <span className="ks-price">
                            {itemPrice.total === 0 ? 'Gratis' : formatRupiah(itemPrice.total)}
                            {itemPrice.discount > 0 && itemPrice.total > 0 && (
                              <small style={{ textDecoration: 'line-through', marginLeft: 6 }}>
                                {formatRupiah(item.price)}
                              </small>
                            )}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  {services.length === 0 && (
                    <div className="pm-empty">Layanan Konsultasi Khusus belum tersedia.</div>
                  )}
                </>
              )}

              {step === 2 && (
                <>
                  <h2>Ceritakan yang kamu rasakan</h2>
                  <p>Jawabanmu hanya dibaca oleh psikolog yang kamu pilih.</p>

                  <div className="ks-topic-grid" role="radiogroup" aria-label="Topik">
                    {SPECIAL_TOPICS.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        className={`ks-topic ${story.topic === item.id ? 'selected' : ''}`}
                        onClick={() => updateStory({ topic: item.id })}
                        aria-pressed={story.topic === item.id}
                      >
                        <span className="pm-option-icon">{item.icon}</span>
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="ks-form">
                    <label htmlFor="ks-description">Apa yang sedang kamu alami?</label>
                    <textarea
                      id="ks-description"
                      rows="4"
                      maxLength={800}
                      placeholder="Contoh: Akhir-akhir ini aku sulit tidur karena memikirkan tugas akhir..."
                      value={story.description}
                      onChange={(event) => updateStory({ description: event.target.value })}
                    />
                    <span className="ks-hint">{story.description.trim().length}/800 karakter, minimal 20.</span>

                    <label htmlFor="ks-duration">Sudah berapa lama kamu merasakannya?</label>
                    <select
                      id="ks-duration"
                      value={story.duration}
                      onChange={(event) => updateStory({ duration: event.target.value })}
                    >
                      <option value="">Pilih durasi</option>
                      {FEELING_DURATIONS.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>

                    <label>Seberapa berat rasanya? (1 = ringan, 5 = sangat berat)</label>
                    <div className="ks-scale">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          type="button"
                          key={value}
                          className={story.intensity === value ? 'selected' : ''}
                          onClick={() => updateStory({ intensity: value })}
                          aria-pressed={story.intensity === value}
                        >
                          {value}
                        </button>
                      ))}
                    </div>

                    <label>Dalam 2 minggu terakhir, apakah muncul pikiran untuk menyakiti diri sendiri?</label>
                    <div className="ks-radio-row">
                      {['Tidak', 'Kadang-kadang', 'Ya'].map((value) => (
                        <label key={value}>
                          <input
                            type="radio"
                            name="self-harm"
                            checked={story.selfHarm === value}
                            onChange={() => updateStory({ selfHarm: value })}
                          />
                          {value}
                        </label>
                      ))}
                    </div>

                    {(story.selfHarm === 'Ya' || story.selfHarm === 'Kadang-kadang') && (
                      <div className="ks-crisis" role="alert">
                        <strong>Kamu tidak sendirian.</strong> Terima kasih sudah jujur.
                        Bila kamu merasa tidak aman saat ini, segera hubungi layanan
                        darurat 112, hotline kesehatan jiwa 119 ext. 8, atau datangi
                        IGD rumah sakit terdekat. Kamu tetap bisa melanjutkan pemesanan
                        dan psikolog akan memprioritaskan sesimu.
                      </div>
                    )}
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <h2>Pilih psikolog</h2>
                  <p>
                    Psikolog yang paling cocok dengan topik {topic?.label.toLowerCase()} ditampilkan lebih dulu.
                  </p>

                  <button type="button" className="pm-btn pm-btn-ghost" onClick={autoMatch} style={{ marginBottom: 14 }}>
                    ✦ Pilihkan yang paling cocok
                  </button>

                  <div className="ks-card-grid">
                    {sortedCounselors.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        className={`ks-select-card ${counselorId === item.id ? 'selected' : ''}`}
                        onClick={() => {
                          setCounselorId(item.id)
                          setDate('')
                          setTime('')
                          setError('')
                        }}
                        aria-pressed={counselorId === item.id}
                      >
                        {isCounselorRecommended(item, story.topic) && (
                          <span className="ks-tag">Cocok untukmu</span>
                        )}
                        <div className="ks-counselor">
                          <span className="ks-avatar">
                            {item.photo ? <img src={item.photo} alt="" /> : item.initials}
                          </span>
                          <div>
                            <strong>{item.name}</strong>
                            <br />
                            <small>{item.specialty} · {item.experience}</small>
                          </div>
                        </div>
                        <small>{item.description}</small>
                        <small>★ {item.rating} · {item.sessions}</small>
                      </button>
                    ))}
                  </div>
                  {counselors.length === 0 && (
                    <div className="pm-empty">Belum ada psikolog aktif.</div>
                  )}
                </>
              )}

              {step === 4 && (
                <>
                  <h2>Pilih jadwal</h2>
                  <p>
                    Jadwal mengikuti ketersediaan {counselor?.name}. Waktu dalam WIB.
                  </p>

                  <div className="ks-slot-grid" aria-label="Tanggal">
                    {dateOptions.map((value) => {
                      const label = shortDate(value)
                      const count = timesFor(value).length
                      return (
                        <button
                          type="button"
                          key={value}
                          className={date === value ? 'selected' : ''}
                          disabled={count === 0}
                          onClick={() => {
                            setDate(value)
                            setTime('')
                            setError('')
                          }}
                          style={count === 0 ? { opacity: 0.4 } : undefined}
                          aria-pressed={date === value}
                        >
                          {label.day}
                          <br />
                          {label.date}
                        </button>
                      )
                    })}
                  </div>

                  <div className="ks-form">
                    <label>Jam tersedia {date ? `· ${formatDate(date)}` : ''}</label>
                  </div>
                  {date ? (
                    availableTimes.length > 0 ? (
                      <div className="ks-slot-grid">
                        {availableTimes.map((slot) => (
                          <button
                            type="button"
                            key={slot}
                            className={time === slot ? 'selected' : ''}
                            onClick={() => {
                              setTime(slot)
                              setError('')
                            }}
                            aria-pressed={time === slot}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="pm-empty">Tidak ada jam kosong di tanggal ini.</div>
                    )
                  ) : (
                    <span className="ks-hint">Pilih tanggal terlebih dahulu.</span>
                  )}
                </>
              )}

              {step === 5 && (
                <form onSubmit={handleSubmit} noValidate>
                  <h2>Konfirmasi dan pembayaran</h2>
                  <p>Periksa kembali detail sesimu sebelum memesan.</p>

                  <div className="ks-review">
                    <dl>
                      <dt>Layanan</dt>
                      <dd>{service.name} · {service.duration}</dd>
                      <dt>Psikolog</dt>
                      <dd>{counselor.name}</dd>
                      <dt>Jadwal</dt>
                      <dd>{formatDate(date)}, {time} WIB</dd>
                      <dt>Topik</dt>
                      <dd>{topic.label}</dd>
                      <dt>Tingkat beban</dt>
                      <dd>{story.intensity} dari 5 · {story.duration}</dd>
                    </dl>

                    <div>
                      <div className="pm-summary" style={{ marginTop: 0 }}>
                        <div>
                          <span>Harga layanan</span>
                          <strong>{formatRupiah(pricing.base)}</strong>
                        </div>
                        {pricing.discount > 0 && (
                          <div>
                            <span>{pricing.usesQuota ? 'Kuota langganan' : `Diskon langganan ${subscription.discount}%`}</span>
                            <strong>-{formatRupiah(pricing.discount)}</strong>
                          </div>
                        )}
                        {payTotal > 0 && (
                          <div>
                            <span>Biaya layanan</span>
                            <strong>{formatRupiah(payments.serviceFee)}</strong>
                          </div>
                        )}
                        <div className="pm-summary-total">
                          <span>Total bayar</span>
                          <strong>{formatRupiah(payTotal)}</strong>
                        </div>
                      </div>

                      {pricing.total > 0 && (
                        <p className="ks-hint">
                          Pilih cara bayar (transfer bank, e-wallet, QRIS, atau kartu) di
                          jendela Midtrans setelah menekan Bayar. Jadwalmu ditahan 60 menit
                          sampai pembayaran selesai.
                        </p>
                      )}
                    </div>
                  </div>

                  <label className="pm-check">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(event) => {
                        setAgreed(event.target.checked)
                        setError('')
                      }}
                    />
                    Saya memahami bahwa sesi bersifat rahasia, dan jadwal dapat
                    dibatalkan selama belum dikonfirmasi psikolog.
                  </label>

                  {error && <p className="pm-error" role="alert">{error}</p>}

                  <div className="ks-nav">
                    <button type="button" className="pm-btn pm-btn-ghost" onClick={() => goTo(4)}>
                      ← Kembali
                    </button>
                    <button type="submit" className="pm-btn pm-btn-primary" disabled={payments.busy}>
                      {payments.busy
                        ? 'Memproses...'
                        : pricing.total > 0
                          ? `Bayar ${formatRupiah(payTotal)}`
                          : 'Pesan dengan Kuota'}
                    </button>
                  </div>
                </form>
              )}

              {step < 5 && (
                <>
                  {error && <p className="pm-error" role="alert">{error}</p>}
                  <div className="ks-nav">
                    <button
                      type="button"
                      className="pm-btn pm-btn-ghost"
                      onClick={() => goTo(step - 1)}
                      disabled={step === 1}
                    >
                      ← Kembali
                    </button>
                    <button type="button" className="pm-btn pm-btn-primary" onClick={next}>
                      Lanjut →
                    </button>
                  </div>
                </>
              )}
            </section>
          </>
        )}

        <div className="pm-note">
          <strong>Catatan.</strong> Pembayaran diproses oleh Midtrans. Layanan ini bukan
          pengganti penanganan darurat. Bila kamu atau orang lain dalam bahaya,
          hubungi 112 atau fasilitas kesehatan terdekat.
        </div>
      </div>
    </UserLayout>
  )
}

export default KonsultasiKhusus
