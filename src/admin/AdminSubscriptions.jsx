import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './AdminDashboard.css'
import '../styles/Premium.css'
import { getAllConsultations } from '../utils/calmmindData'
import {
  formatRupiah,
  getPlans,
  getServices,
  getSubscriptionStatus,
  getSubscriptions,
  savePlans,
  saveServices,
} from '../utils/subscriptionData'

const emptyPlan = {
  name: '',
  price: '',
  periodMonths: '1',
  description: '',
  features: '',
  sessionQuota: '0',
  discount: '0',
  recommended: false,
  active: true,
}

const emptyService = {
  name: '',
  method: 'Chat',
  duration: '',
  price: '',
  description: '',
  icon: '✦',
  active: true,
}

const periodLabel = (months) =>
  months === 0 ? 'selamanya' : months === 1 ? '/bulan' : months === 12 ? '/tahun' : `/${months} bulan`

const statusClass = (status) => status.toLowerCase().replaceAll(' ', '-')

function AdminSubscriptions() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('plans')
  const [plans, setPlans] = useState(getPlans)
  const [services, setServices] = useState(getServices)
  const [subscriptions] = useState(getSubscriptions)
  const [specialSessions] = useState(() =>
    getAllConsultations().filter((item) => item.category === 'Khusus')
  )

  const [editing, setEditing] = useState(null) // { type: 'plan'|'service', id }
  const [form, setForm] = useState(emptyPlan)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (localStorage.getItem('calmmindAdminLoggedIn') !== 'true') {
      navigate('/login', { replace: true })
    }
  }, [navigate])

  const updatePlans = (next) => {
    setPlans(next)
    savePlans(next)
  }

  const updateServices = (next) => {
    setServices(next)
    saveServices(next)
  }

  function handleLogout() {
    localStorage.removeItem('calmmindAdminLoggedIn')
    navigate('/login', { replace: true })
  }

  const openPlanForm = (plan) => {
    setFormError('')
    setEditing({ type: 'plan', id: plan?.id ?? null })
    setForm(
      plan
        ? {
            ...plan,
            price: String(plan.price),
            periodMonths: String(plan.periodMonths),
            features: plan.features.join('\n'),
            sessionQuota: String(plan.sessionQuota),
            discount: String(plan.discount),
          }
        : emptyPlan
    )
  }

  const openServiceForm = (service) => {
    setFormError('')
    setEditing({ type: 'service', id: service?.id ?? null })
    setForm(service ? { ...service, price: String(service.price) } : emptyService)
  }

  const closeForm = () => {
    setEditing(null)
    setFormError('')
  }

  const validateNumber = (value, label, { min = 0, max = Infinity } = {}) => {
    if (value === '' || !/^\d+$/.test(String(value))) return `${label} harus berupa angka bulat.`
    const number = Number(value)
    if (number < min || number > max) return `${label} harus di antara ${min} dan ${max}.`
    return ''
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setFormError('')

    if (form.name.trim().length < 3) {
      setFormError('Nama minimal 3 karakter.')
      return
    }

    if (editing.type === 'plan') {
      const message =
        validateNumber(form.price, 'Harga', { max: 10000000 }) ||
        validateNumber(form.periodMonths, 'Periode (bulan)', { max: 24 }) ||
        validateNumber(form.sessionQuota, 'Kuota sesi', { max: 50 }) ||
        validateNumber(form.discount, 'Diskon', { max: 100 })
      if (message) {
        setFormError(message)
        return
      }

      const features = form.features
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean)
      if (features.length === 0) {
        setFormError('Tuliskan minimal satu fitur paket (satu fitur per baris).')
        return
      }

      const months = Number(form.periodMonths)
      if (Number(form.price) > 0 && months === 0) {
        setFormError('Paket berbayar harus memiliki periode minimal 1 bulan.')
        return
      }

      const data = {
        name: form.name.trim(),
        price: Number(form.price),
        periodMonths: months,
        periodLabel: periodLabel(months),
        description: form.description.trim(),
        features,
        sessionQuota: Number(form.sessionQuota),
        discount: Number(form.discount),
        recommended: form.recommended,
        active: form.active,
      }

      let next = editing.id
        ? plans.map((plan) => (plan.id === editing.id ? { ...plan, ...data } : plan))
        : [...plans, { id: `plan-${Date.now()}`, ...data }]

      // Hanya satu paket yang ditandai sebagai pilihan utama.
      if (data.recommended) {
        const targetId = editing.id || next[next.length - 1].id
        next = next.map((plan) => ({ ...plan, recommended: plan.id === targetId }))
      }

      updatePlans(next)
    } else {
      const message = validateNumber(form.price, 'Harga', { min: 1000, max: 10000000 })
      if (message) {
        setFormError(message)
        return
      }
      if (!form.duration.trim()) {
        setFormError('Tuliskan durasi atau bentuk sesi.')
        return
      }

      const data = {
        name: form.name.trim(),
        method: form.method,
        duration: form.duration.trim(),
        price: Number(form.price),
        description: form.description.trim(),
        icon: form.icon || '✦',
        active: form.active,
      }

      updateServices(
        editing.id
          ? services.map((item) => (item.id === editing.id ? { ...item, ...data } : item))
          : [...services, { id: `svc-${Date.now()}`, ...data }]
      )
    }

    closeForm()
  }

  const togglePlan = (id) =>
    updatePlans(plans.map((plan) => (plan.id === id ? { ...plan, active: !plan.active } : plan)))

  const toggleService = (id) =>
    updateServices(services.map((item) => (item.id === id ? { ...item, active: !item.active } : item)))

  const deletePlan = (plan) => {
    if (subscriptions.some((item) => item.planId === plan.id)) {
      window.alert('Paket ini sudah pernah dibeli pengguna. Nonaktifkan saja agar riwayat tetap utuh.')
      return
    }
    if (window.confirm(`Hapus paket ${plan.name}?`)) {
      updatePlans(plans.filter((item) => item.id !== plan.id))
    }
  }

  const runningSubs = subscriptions.filter((item) =>
    ['Aktif', 'Tidak Diperpanjang'].includes(getSubscriptionStatus(item))
  )
  const revenue =
    subscriptions.reduce((sum, item) => sum + (item.price || 0), 0) +
    specialSessions
      .filter((item) => item.status !== 'Dibatalkan')
      .reduce((sum, item) => sum + (item.price || 0), 0)

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin/dashboard" className="admin-brand">
          <span className="admin-brand-icon">C</span>
          <span>
            <strong>CalmMind</strong>
            <small>Admin Panel</small>
          </span>
        </Link>

        <div className="admin-menu-label">MENU UTAMA</div>

        <nav className="admin-nav">
          <Link to="/admin/dashboard" className="admin-nav-link">
            <span>▦</span> Dashboard
          </Link>
          <Link to="/admin/users" className="admin-nav-link">
            <span>♙</span> Manajemen Pengguna
          </Link>
          <Link to="/admin/partners" className="admin-nav-link">
            <span>✚</span> Manajemen Konselor
          </Link>
          <Link to="/admin/content" className="admin-nav-link">
            <span>▤</span> Manajemen Konten
          </Link>
          <Link to="/admin/langganan" className="admin-nav-link active" aria-current="page">
            <span>✦</span> Langganan & Layanan
          </Link>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <small>Admin CalmMind</small>
            </div>
          </div>
          <button type="button" className="admin-logout" onClick={handleLogout}>
            <span>↪</span> Keluar
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-breadcrumb">CalmMind / Langganan & Layanan</div>
            <h1>Langganan & Konsultasi Khusus</h1>
            <p>Atur paket langganan, layanan Konsultasi Khusus, dan pantau pelanggan.</p>
          </div>
          <div className="admin-topbar-badge">
            <span className="admin-online-dot" />
            Administrator
          </div>
        </header>

        <section className="admin-stats-grid">
          <article className="admin-stat-card">
            <div className="admin-stat-icon purple">✦</div>
            <p>Pelanggan Aktif</p>
            <h3>{runningSubs.length}</h3>
            <span>Dari {subscriptions.length} transaksi paket</span>
          </article>
          <article className="admin-stat-card">
            <div className="admin-stat-icon green">▤</div>
            <p>Paket Aktif</p>
            <h3>{plans.filter((plan) => plan.active).length}</h3>
            <span>Dari {plans.length} paket</span>
          </article>
          <article className="admin-stat-card">
            <div className="admin-stat-icon blue">☏</div>
            <p>Sesi Konsultasi Khusus</p>
            <h3>{specialSessions.length}</h3>
            <span>{specialSessions.filter((item) => item.status === 'Menunggu Konfirmasi').length} menunggu konfirmasi</span>
          </article>
          <article className="admin-stat-card">
            <div className="admin-stat-icon pink">Rp</div>
            <p>Pendapatan (simulasi)</p>
            <h3 style={{ fontSize: 20 }}>{formatRupiah(revenue)}</h3>
            <span>Paket + Konsultasi Khusus</span>
          </article>
        </section>

        <div style={{ display: 'flex', gap: 8, margin: '26px 0 18px', flexWrap: 'wrap' }}>
          {[
            ['plans', 'Paket Langganan'],
            ['services', 'Layanan Konsultasi Khusus'],
            ['subscribers', 'Pelanggan & Sesi'],
          ].map(([id, label]) => (
            <button
              type="button"
              key={id}
              className={`pm-btn ${tab === id ? 'pm-btn-primary' : 'pm-btn-ghost'}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'plans' && (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Paket Langganan</h2>
                <p>Paket nonaktif tidak tampil di halaman Berlangganan pengguna.</p>
              </div>
              <button type="button" className="pm-btn pm-btn-primary" onClick={() => openPlanForm(null)}>
                + Tambah Paket
              </button>
            </div>

            <div className="pm-plan-grid">
              {plans.map((plan) => (
                <article key={plan.id} className={`pm-plan-card ${plan.recommended ? 'featured' : ''}`}>
                  {plan.recommended && <span className="pm-plan-ribbon">Pilihan utama</span>}
                  <span className={`pm-badge ${plan.active ? 'aktif' : 'nonaktif'}`} style={{ alignSelf: 'flex-start', marginBottom: 8 }}>
                    {plan.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                  <h3>{plan.name}</h3>
                  <p>{plan.description}</p>
                  <div className="pm-plan-price">
                    <strong>{plan.price === 0 ? 'Gratis' : formatRupiah(plan.price)}</strong>
                    {plan.price > 0 && <span>{plan.periodLabel}</span>}
                  </div>
                  <div className="pm-status-meta" style={{ marginTop: 0, marginBottom: 14 }}>
                    <span className="pm-chip">Kuota {plan.sessionQuota} sesi</span>
                    <span className="pm-chip">Diskon {plan.discount}%</span>
                  </div>
                  <ul>
                    {plan.features.map((feature) => (
                      <li key={feature}>
                        <span>✓</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <div className="ks-nav" style={{ marginTop: 0 }}>
                    <button type="button" className="pm-btn pm-btn-ghost" onClick={() => openPlanForm(plan)}>
                      Ubah
                    </button>
                    <button type="button" className="pm-btn pm-btn-ghost" onClick={() => togglePlan(plan.id)}>
                      {plan.active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button type="button" className="pm-btn pm-btn-danger" onClick={() => deletePlan(plan)} aria-label={`Hapus ${plan.name}`}>
                      Hapus
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === 'services' && (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Layanan Konsultasi Khusus</h2>
                <p>Jenis sesi yang bisa dipilih pengguna di halaman Konsultasi Khusus.</p>
              </div>
              <button type="button" className="pm-btn pm-btn-primary" onClick={() => openServiceForm(null)}>
                + Tambah Layanan
              </button>
            </div>

            <div className="pm-table-wrap">
              <table className="pm-table">
                <thead>
                  <tr>
                    <th>Layanan</th>
                    <th>Metode</th>
                    <th>Harga</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.icon} {item.name}</strong>
                        <small>{item.duration}</small>
                      </td>
                      <td>{item.method}</td>
                      <td>{formatRupiah(item.price)}</td>
                      <td>
                        <span className={`pm-badge ${item.active ? 'aktif' : 'nonaktif'}`}>
                          {item.active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="button" className="pm-btn pm-btn-ghost" onClick={() => openServiceForm(item)}>
                            Ubah
                          </button>
                          <button type="button" className="pm-btn pm-btn-ghost" onClick={() => toggleService(item.id)}>
                            {item.active ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'subscribers' && (
          <>
            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Pelanggan</h2>
                  <p>Transaksi paket dari semua pengguna.</p>
                </div>
              </div>
              {subscriptions.length === 0 ? (
                <div className="pm-empty">Belum ada pengguna yang berlangganan.</div>
              ) : (
                <div className="pm-table-wrap">
                  <table className="pm-table">
                    <thead>
                      <tr>
                        <th>Pengguna</th>
                        <th>Paket</th>
                        <th>Periode</th>
                        <th>Kuota terpakai</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subscriptions.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.userName}</strong>
                            <small>{item.userEmail}</small>
                          </td>
                          <td>
                            {item.planName}
                            <small>{formatRupiah(item.price)} · {item.paymentMethod}</small>
                          </td>
                          <td>
                            {item.startDate}
                            <small>s.d. {item.endDate}</small>
                          </td>
                          <td>{item.quotaUsed} / {item.sessionQuota}</td>
                          <td>
                            <span className={`pm-badge ${statusClass(getSubscriptionStatus(item))}`}>
                              {getSubscriptionStatus(item)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="admin-panel" style={{ marginTop: 20 }}>
              <div className="admin-panel-heading">
                <div>
                  <h2>Sesi Konsultasi Khusus</h2>
                  <p>Pemesanan dari pengguna, dikonfirmasi oleh mitra psikolog.</p>
                </div>
              </div>
              {specialSessions.length === 0 ? (
                <div className="pm-empty">Belum ada sesi Konsultasi Khusus.</div>
              ) : (
                <div className="pm-table-wrap">
                  <table className="pm-table">
                    <thead>
                      <tr>
                        <th>Pengguna</th>
                        <th>Layanan</th>
                        <th>Psikolog</th>
                        <th>Jadwal</th>
                        <th>Bayar</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {specialSessions.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.userName}</strong>
                            <small>{item.topic}</small>
                          </td>
                          <td>{item.serviceName}</td>
                          <td>{item.counselorName}</td>
                          <td>
                            {item.date}
                            <small>{item.time} WIB</small>
                          </td>
                          <td>
                            {formatRupiah(item.price)}
                            <small>{item.paymentMethod}</small>
                          </td>
                          <td>
                            <span className={`pm-badge ${statusClass(item.status)}`}>{item.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        <footer className="admin-footer">
          © {new Date().getFullYear()} CalmMind Admin Panel
          <span>Calmmind</span>
        </footer>
      </main>

      {editing && (
        <div className="pm-modal-overlay" onClick={closeForm}>
          <div
            className="pm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sub-form-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button type="button" className="pm-modal-close" onClick={closeForm} aria-label="Tutup">
              ×
            </button>
            <span className="pm-eyebrow">{editing.type === 'plan' ? 'Paket langganan' : 'Layanan khusus'}</span>
            <h2 id="sub-form-title">{editing.id ? 'Ubah' : 'Tambah'} {editing.type === 'plan' ? 'paket' : 'layanan'}</h2>

            <form className="ks-form" onSubmit={handleSubmit} noValidate>
              <label htmlFor="sf-name">Nama</label>
              <input id="sf-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={60} />

              {editing.type === 'plan' ? (
                <>
                  <label htmlFor="sf-price">Harga (Rp)</label>
                  <input id="sf-price" inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, '') })} />

                  <label htmlFor="sf-period">Periode (bulan, 0 untuk paket gratis)</label>
                  <input id="sf-period" inputMode="numeric" value={form.periodMonths} onChange={(e) => setForm({ ...form, periodMonths: e.target.value.replace(/\D/g, '') })} />

                  <label htmlFor="sf-quota">Kuota sesi Konsultasi Khusus per periode</label>
                  <input id="sf-quota" inputMode="numeric" value={form.sessionQuota} onChange={(e) => setForm({ ...form, sessionQuota: e.target.value.replace(/\D/g, '') })} />

                  <label htmlFor="sf-discount">Diskon Konsultasi Khusus (%)</label>
                  <input id="sf-discount" inputMode="numeric" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value.replace(/\D/g, '') })} />

                  <label htmlFor="sf-desc">Deskripsi singkat</label>
                  <input id="sf-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={120} />

                  <label htmlFor="sf-features">Fitur (satu per baris)</label>
                  <textarea id="sf-features" rows="4" value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} />

                  <label className="pm-check" style={{ margin: '6px 0 0' }}>
                    <input type="checkbox" checked={form.recommended} onChange={(e) => setForm({ ...form, recommended: e.target.checked })} />
                    Tandai sebagai paket pilihan utama
                  </label>
                </>
              ) : (
                <>
                  <label htmlFor="sf-method">Metode</label>
                  <select id="sf-method" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                    <option>Chat</option>
                    <option>Voice Call</option>
                    <option>Video Call</option>
                  </select>

                  <label htmlFor="sf-duration">Durasi / bentuk sesi</label>
                  <input id="sf-duration" placeholder="Contoh: Video call 60 menit" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} maxLength={60} />

                  <label htmlFor="sf-price">Harga (Rp)</label>
                  <input id="sf-price" inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, '') })} />

                  <label htmlFor="sf-desc">Deskripsi</label>
                  <textarea id="sf-desc" rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={200} />
                </>
              )}

              <label className="pm-check" style={{ margin: '6px 0 0' }}>
                <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
                Tampilkan untuk pengguna (aktif)
              </label>

              {formError && <p className="pm-error" role="alert">{formError}</p>}

              <button type="submit" className="pm-btn pm-btn-primary pm-btn-block" style={{ marginTop: 8 }}>
                Simpan
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminSubscriptions
