import { useState } from 'react'
import AdminLayout from './AdminLayout'
import Modal from '../components/Modal'
import { addItem, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { PAYMENT_METHODS, formatRupiah } from '../utils/subscriptionData'
import {
  ORG_TYPES,
  formatDate,
  orgType,
  programStatus,
  reloadOrganizations,
  statusClass,
} from '../utils/orgData'
import '../styles/Instansi.css'

const TABS = [
  ['organizations', 'Instansi'],
  ['programs', 'Paket Terjual'],
  ['packages', 'Daftar Paket'],
]

const PACKAGE_FIELDS = [
  ['price', 'Harga (Rp)'],
  ['sessionQuota', 'Kuota sesi'],
  ['memberLimit', 'Batas anggota'],
  ['periodMonths', 'Masa berlaku (bulan)'],
]

const emptyPackage = {
  name: '',
  type: 'Perusahaan',
  price: '',
  sessionQuota: '',
  memberLimit: '',
  periodMonths: '6',
  description: '',
  active: true,
}

const digits = (value) => value.replace(/\D/g, '')
const refreshAll = () => reloadOrganizations().catch(() => {})

// Admin: verifikasi instansi, catat pembayaran manual, dan atur paket.
function AdminOrganizations() {
  const organizations = useList('organizations')
  const programs = useList('orgPrograms')
  const packages = useList('orgPackages')
  useRefresh('organizations,orgMembers,orgPrograms,orgPackages')

  const [tab, setTab] = useState('organizations')
  // { type: 'organization' | 'package' | 'program' | 'newProgram', item }
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const [error, setError] = useState('')

  const waiting = organizations.filter((item) => item.status === 'Menunggu Verifikasi').length
  const running = programs.filter((item) => programStatus(item) === 'Aktif')
  const activeOrganizations = organizations.filter((item) => item.status === 'Aktif')
  const orgName = (id) => organizations.find((item) => item.id === id)?.name || '-'
  const packagesFor = (orgId) => {
    const type = organizations.find((item) => item.id === orgId)?.type
    return packages.filter((item) => item.active && item.type === type)
  }

  const open = (type, item, values) => {
    setEditing({ type, item })
    setForm(values)
    setError('')
  }
  const close = () => setEditing(null)
  const set = (key, clean = (value) => value) => (event) => {
    setForm({ ...form, [key]: clean(event.target.value) })
    setError('')
  }

  const openPackage = (item) => {
    const values = { ...(item || emptyPackage) }
    PACKAGE_FIELDS.forEach(([key]) => { values[key] = String(values[key]) })
    open('package', item, values)
  }

  const openNewProgram = (organization) => {
    const orgId = organization?.id || activeOrganizations[0]?.id || ''
    open('newProgram', null, {
      orgId,
      packageId: packagesFor(orgId)[0]?.id || '',
      paymentMethod: PAYMENT_METHODS[0].id,
    })
  }

  const approve = (item) => updateItem('organizations', item.id, { status: 'Aktif', adminNote: '' })

  const save = async () => {
    const { type, item } = editing
    if (type === 'organization') {
      if (form.status === 'Ditolak' && !form.adminNote.trim()) {
        return 'Tuliskan alasan penolakan agar penanggung jawab bisa memperbaikinya.'
      }
      updateItem('organizations', item.id, {
        name: form.name.trim(),
        type: form.type,
        guardianConsent: form.type === 'Sekolah' ? form.guardianConsent : false,
        status: form.status,
        adminNote: form.adminNote.trim(),
      })
      return ''
    }
    if (type === 'package') {
      if (form.name.trim().length < 3) return 'Nama paket minimal 3 karakter.'
      const empty = PACKAGE_FIELDS.find(([key]) => !Number(form[key]))
      if (empty) return `${empty[1]} harus lebih dari 0.`
      const data = {
        name: form.name.trim(),
        type: form.type,
        description: form.description.trim(),
        active: form.active,
        ...Object.fromEntries(PACKAGE_FIELDS.map(([key]) => [key, Number(form[key])])),
      }
      if (item) updateItem('orgPackages', item.id, data)
      else addItem('orgPackages', { id: `PKI-${Date.now()}`, ...data })
      return ''
    }
    if (type === 'program') {
      if (!form.endDate || form.endDate < item.startDate) return 'Tanggal berakhir tidak boleh sebelum tanggal mulai.'
      const minQuota = Math.min(item.sessionQuota, Math.max(1, item.used))
      if (Number(form.sessionQuota) < minQuota) return `Kuota tidak boleh kurang dari ${minQuota} sesi.`
      if (!Number(form.memberLimit)) return 'Batas anggota harus lebih dari 0.'
      await updateItem('orgPrograms', item.id, {
        endDate: form.endDate,
        sessionQuota: Number(form.sessionQuota),
        memberLimit: Number(form.memberLimit),
        status: form.status,
      })
      refreshAll()
      return ''
    }
    const chosen = packages.find((entry) => entry.id === form.packageId)
    if (!form.orgId || !chosen) return 'Pilih instansi dan paket.'
    const today = new Date().toLocaleDateString('en-CA')
    await addItem('orgPrograms', {
      id: `PRG-${Date.now()}`,
      orgId: form.orgId,
      packageId: chosen.id,
      packageName: chosen.name,
      price: chosen.price,
      sessionQuota: chosen.sessionQuota,
      memberLimit: chosen.memberLimit,
      startDate: today,
      endDate: today,
      used: 0,
      paymentMethod: form.paymentMethod,
      status: 'Aktif',
    })
    refreshAll()
    return ''
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const problem = await save()
    if (problem) setError(problem)
    else close()
  }

  const remove = (name, item, label) => {
    if (window.confirm(`Hapus ${label}? Data ini hilang permanen.`)) removeItem(name, item.id)
  }

  return (
    <AdminLayout
      title="Program Instansi"
      subtitle="Konseling untuk perusahaan dan sekolah: verifikasi, paket, dan pemakaian kuota."
    >
      <section className="admin-stats-grid">
        <article className="admin-stat-card">
          <div className="admin-stat-icon pink">◷</div>
          <p>Menunggu Verifikasi</p>
          <h3>{waiting}</h3>
          <span>Dari {organizations.length} instansi</span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-icon purple">⌂</div>
          <p>Instansi Aktif</p>
          <h3>{activeOrganizations.length}</h3>
          <span>{activeOrganizations.reduce((sum, item) => sum + item.memberCount, 0)} anggota bergabung</span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-icon blue">☏</div>
          <p>Kuota Terpakai</p>
          <h3>{running.reduce((sum, item) => sum + item.used, 0)}</h3>
          <span>Dari {running.reduce((sum, item) => sum + item.sessionQuota, 0)} sesi yang berjalan</span>
        </article>
        <article className="admin-stat-card">
          <div className="admin-stat-icon green">Rp</div>
          <p>Penjualan Paket</p>
          <h3 style={{ fontSize: 20 }}>
            {formatRupiah(programs.filter((item) => item.status !== 'Dibatalkan').reduce((sum, item) => sum + item.price, 0))}
          </h3>
          <span>Tanpa paket yang dibatalkan</span>
        </article>
      </section>

      <div className="org-tabs" style={{ marginTop: 26 }}>
        {TABS.map(([id, label]) => (
          <button
            type="button"
            key={id}
            className={`pm-btn ${tab === id ? 'pm-btn-primary' : 'pm-btn-ghost'}`}
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'organizations' && (
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Instansi</h2>
              <p>Hubungi penanggung jawabnya sebelum menyetujui.</p>
            </div>
          </div>
          {organizations.length === 0 ? (
            <div className="pm-empty">Belum ada perusahaan atau sekolah yang mendaftar.</div>
          ) : (
            <div className="pm-table-wrap">
              <table className="pm-table">
                <thead>
                  <tr><th>Instansi</th><th>Penanggung jawab</th><th>Anggota</th><th>Sisa kuota</th><th>Status</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {organizations.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.name}</strong>
                        <small>{orgType(item.type).label} · {item.city}</small>
                      </td>
                      <td>
                        {item.ownerName}, {item.picTitle}
                        <small>{item.picPhone} · {item.ownerEmail}</small>
                      </td>
                      <td>{item.memberCount}<small>perkiraan {item.peopleCount}</small></td>
                      <td>{item.program.running ? `${item.program.left} / ${item.program.quota}` : '-'}</td>
                      <td><span className={`pm-badge ${statusClass(item.status)}`}>{item.status}</span></td>
                      <td>
                        <div className="pm-row-actions">
                          {item.status === 'Menunggu Verifikasi' && (
                            <button type="button" className="pm-btn pm-btn-primary pm-btn-sm" onClick={() => approve(item)}>
                              Setujui
                            </button>
                          )}
                          {item.status === 'Aktif' && (
                            <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => openNewProgram(item)}>
                              Catat Paket
                            </button>
                          )}
                          <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => open('organization', item, { ...item })}>
                            Ubah
                          </button>
                          {!programs.some((program) => program.orgId === item.id) && (
                            <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" onClick={() => remove('organizations', item, item.name)}>
                              Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'programs' && (
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Paket Terjual</h2>
              <p>Pembelian lewat Midtrans masuk otomatis. Catat sendiri bila instansi membayar dengan cara lain.</p>
            </div>
            <button
              type="button"
              className="pm-btn pm-btn-primary"
              disabled={activeOrganizations.length === 0}
              onClick={() => openNewProgram(null)}
            >
              + Catat Paket
            </button>
          </div>
          {programs.length === 0 ? (
            <div className="pm-empty">Belum ada paket yang terjual.</div>
          ) : (
            <div className="pm-table-wrap">
              <table className="pm-table">
                <thead>
                  <tr><th>Instansi</th><th>Paket</th><th>Masa berlaku</th><th>Kuota terpakai</th><th>Status</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {programs.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{orgName(item.orgId)}</strong></td>
                      <td>{item.packageName}<small>{formatRupiah(item.price)} · {item.paymentMethod}</small></td>
                      <td>{formatDate(item.startDate)}<small>s.d. {formatDate(item.endDate)}</small></td>
                      <td>{item.used} / {item.sessionQuota}</td>
                      <td><span className={`pm-badge ${statusClass(programStatus(item))}`}>{programStatus(item)}</span></td>
                      <td>
                        <button
                          type="button"
                          className="pm-btn pm-btn-ghost pm-btn-sm"
                          onClick={() => open('program', item, {
                            endDate: item.endDate,
                            sessionQuota: String(item.sessionQuota),
                            memberLimit: String(item.memberLimit),
                            status: item.status,
                          })}
                        >
                          Ubah
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'packages' && (
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Daftar Paket</h2>
              <p>Paket nonaktif tidak bisa dibeli. Perubahan harga tidak memengaruhi paket yang sudah terjual.</p>
            </div>
            <button type="button" className="pm-btn pm-btn-primary" onClick={() => openPackage(null)}>
              + Tambah Paket
            </button>
          </div>
          <div className="pm-table-wrap">
            <table className="pm-table">
              <thead>
                <tr><th>Paket</th><th>Harga</th><th>Isi</th><th>Status</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                {packages.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong><small>{orgType(item.type).label}</small></td>
                    <td>{formatRupiah(item.price)}<small>{formatRupiah(item.price / item.sessionQuota)} per sesi</small></td>
                    <td>{item.sessionQuota} sesi, {item.memberLimit} anggota<small>{item.periodMonths} bulan</small></td>
                    <td><span className={`pm-badge ${item.active ? 'aktif' : 'nonaktif'}`}>{item.active ? 'Aktif' : 'Nonaktif'}</span></td>
                    <td>
                      <div className="pm-row-actions">
                        <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => openPackage(item)}>Ubah</button>
                        {!programs.some((program) => program.packageId === item.id) && (
                          <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" onClick={() => remove('orgPackages', item, `paket ${item.name}`)}>
                            Hapus
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {editing && (
        <Modal
          eyebrow="Program Instansi"
          title={{
            organization: `Ubah ${editing.item?.name}`,
            package: editing.item ? 'Ubah paket' : 'Tambah paket',
            program: `Ubah paket ${orgName(editing.item?.orgId)}`,
            newProgram: 'Catat paket yang sudah dibayar',
          }[editing.type]}
          onClose={close}
        >
          <form className="ks-form" onSubmit={handleSubmit} noValidate>
            {editing.type === 'organization' && (
              <>
                <label htmlFor="ao-name">Nama instansi</label>
                <input id="ao-name" value={form.name} onChange={set('name')} maxLength={160} />
                <label htmlFor="ao-type">Jenis</label>
                <select id="ao-type" value={form.type} onChange={set('type')}>
                  {ORG_TYPES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
                {form.type === 'Sekolah' && (
                  <label className="pm-check">
                    <input
                      type="checkbox"
                      checked={form.guardianConsent}
                      onChange={(event) => setForm({ ...form, guardianConsent: event.target.checked })}
                    />
                    Sekolah memastikan izin orang tua atau wali untuk siswa di bawah 18 tahun
                  </label>
                )}
                <label htmlFor="ao-status">Status</label>
                <select id="ao-status" value={form.status} onChange={set('status')}>
                  <option>Menunggu Verifikasi</option>
                  <option>Aktif</option>
                  <option>Ditolak</option>
                  <option>Nonaktif</option>
                </select>
                <label htmlFor="ao-note">Catatan untuk penanggung jawab</label>
                <textarea id="ao-note" rows="3" value={form.adminNote} onChange={set('adminNote')} maxLength={300} />
              </>
            )}

            {editing.type === 'package' && (
              <>
                <label htmlFor="ap-name">Nama paket</label>
                <input id="ap-name" value={form.name} onChange={set('name')} maxLength={120} />
                <label htmlFor="ap-type">Untuk</label>
                <select id="ap-type" value={form.type} onChange={set('type')}>
                  {ORG_TYPES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
                {PACKAGE_FIELDS.map(([key, label]) => (
                  <div key={key} className="ks-form" style={{ marginTop: 0 }}>
                    <label htmlFor={`ap-${key}`}>{label}</label>
                    <input id={`ap-${key}`} inputMode="numeric" value={form[key]} onChange={set(key, digits)} />
                  </div>
                ))}
                <label htmlFor="ap-desc">Deskripsi</label>
                <textarea id="ap-desc" rows="2" value={form.description} onChange={set('description')} maxLength={300} />
                <label className="pm-check">
                  <input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} />
                  Bisa dibeli (aktif)
                </label>
              </>
            )}

            {editing.type === 'program' && (
              <>
                <label htmlFor="pr-status">Status</label>
                <select id="pr-status" value={form.status} onChange={set('status')}>
                  <option>Aktif</option>
                  <option>Dibatalkan</option>
                </select>
                <label htmlFor="pr-end">Berlaku sampai</label>
                <input id="pr-end" type="date" value={form.endDate} onChange={set('endDate')} />
                <label htmlFor="pr-quota">Kuota sesi</label>
                <input id="pr-quota" inputMode="numeric" value={form.sessionQuota} onChange={set('sessionQuota', digits)} />
                <label htmlFor="pr-limit">Batas anggota</label>
                <input id="pr-limit" inputMode="numeric" value={form.memberLimit} onChange={set('memberLimit', digits)} />
              </>
            )}

            {editing.type === 'newProgram' && (
              <>
                <label htmlFor="np-org">Instansi</label>
                <select
                  id="np-org"
                  value={form.orgId}
                  onChange={(event) => {
                    const orgId = event.target.value
                    setForm({ ...form, orgId, packageId: packagesFor(orgId)[0]?.id || '' })
                    setError('')
                  }}
                >
                  {activeOrganizations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
                <label htmlFor="np-package">Paket</label>
                <select id="np-package" value={form.packageId} onChange={set('packageId')}>
                  {packagesFor(form.orgId).map((item) => (
                    <option key={item.id} value={item.id}>{item.name}, {formatRupiah(item.price)}</option>
                  ))}
                </select>
                <label htmlFor="np-method">Cara pembayaran</label>
                <select id="np-method" value={form.paymentMethod} onChange={set('paymentMethod')}>
                  {PAYMENT_METHODS.map((item) => <option key={item.id}>{item.id}</option>)}
                </select>
                <span className="ks-hint">Paket langsung aktif dan tercatat sebagai pembayaran lunas.</span>
              </>
            )}

            {error && <p className="pm-error" role="alert">{error}</p>}
            <button type="submit" className="pm-btn pm-btn-primary pm-btn-block">Simpan</button>
          </form>
        </Modal>
      )}
    </AdminLayout>
  )
}

export default AdminOrganizations
