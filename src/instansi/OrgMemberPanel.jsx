import { useState } from 'react'
import { Link } from 'react-router-dom'
import OrgBooking from './OrgBooking'
import { updateItem } from '../api/store'
import { useList } from '../api/useList'
import { formatDate, joinOrganization, reloadOrganizations } from '../utils/orgData'

function JoinForm() {
  const [form, setForm] = useState({ code: '', unit: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!form.code.trim() || !form.unit.trim()) {
      setError('Isi kode instansi dan divisi atau kelasmu.')
      return
    }
    setSaving(true)
    try {
      await joinOrganization(form)
      await reloadOrganizations()
    } catch (joinError) {
      setError(joinError.message)
      setSaving(false)
    }
  }

  return (
    <section className="pm-panel">
      <h2>Gabung dengan kode instansi</h2>
      <p>Minta kodenya ke HRD, guru BK, atau penanggung jawab program di tempatmu.</p>
      <form className="ks-form" onSubmit={handleSubmit} noValidate>
        <label htmlFor="join-code">Kode instansi</label>
        <input
          id="join-code"
          className="org-code-input"
          autoComplete="off"
          maxLength={12}
          value={form.code}
          onChange={(event) => {
            setForm({ ...form, code: event.target.value.toUpperCase() })
            setError('')
          }}
        />
        <label htmlFor="join-unit">Divisi, kelas, atau jurusan</label>
        <input
          id="join-unit"
          placeholder="Contoh: XI IPA 2 atau Marketing"
          maxLength={80}
          value={form.unit}
          onChange={(event) => {
            setForm({ ...form, unit: event.target.value })
            setError('')
          }}
        />
        {error && <p className="pm-error" role="alert">{error}</p>}
        <button type="submit" className="pm-btn pm-btn-primary" disabled={saving}>
          {saving ? 'Memproses...' : 'Gabung'}
        </button>
      </form>
    </section>
  )
}

// Halaman karyawan/siswa: gabung, lalu pesan sesi yang dibayar instansi.
function OrgMemberPanel() {
  const membership = useList('orgMembers').find((item) => item.isMe && item.status === 'Aktif')
  const organization = useList('organizations').find((item) => item.id === membership?.orgId)
  const [booked, setBooked] = useState(null)

  if (!membership || !organization) return <JoinForm />

  const { program, sessionLimit, mySessions } = organization
  const mine = sessionLimit > 0 ? Math.max(0, sessionLimit - mySessions) : program.left
  const available = Math.min(mine, program.left)

  let blocked = ''
  if (organization.status !== 'Aktif') blocked = 'Instansimu sedang tidak aktif di CalmMind.'
  else if (!program.running) blocked = 'Program instansimu belum aktif atau sudah berakhir.'
  else if (program.left === 0) blocked = 'Kuota sesi instansimu sudah habis. Hubungi penanggung jawab program.'
  else if (available === 0) blocked = `Kamu sudah memakai ${sessionLimit} sesi, batas per orang dari instansimu.`

  const leave = async () => {
    if (!window.confirm(`Keluar dari program ${organization.name}? Kamu perlu kode instansi untuk bergabung lagi.`)) return
    await updateItem('orgMembers', membership.id, { status: 'Keluar' })
    reloadOrganizations().catch(() => {})
  }

  return (
    <>
      <div className="pm-status-card">
        <div>
          <span className="pm-badge aktif">Anggota</span>
          <h3>{organization.name}</h3>
          <p>
            {membership.unit}
            {program.running && ` · Program berlaku sampai ${formatDate(program.endDate)}`}
          </p>
          <div className="pm-status-meta">
            <span className="pm-chip">Sisa untukmu {available} sesi</span>
            <span className="pm-chip">Sudah dipakai {mySessions} sesi</span>
          </div>
        </div>
        <div className="pm-status-actions">
          <button type="button" className="pm-btn pm-btn-ghost" onClick={leave}>Keluar dari Program</button>
        </div>
      </div>

      <div className="pm-note">
        <strong>Privasimu terjaga.</strong> Instansi hanya melihat jumlah sesi yang terpakai.
        Namamu sebagai peserta konseling, ceritamu, dan catatan konselor tidak dibagikan.
      </div>

      {booked ? (
        <section className="ks-panel pm-success" style={{ marginTop: 24 }}>
          <div className="pm-success-icon">✓</div>
          <h2>Sesi sudah dipesan</h2>
          <p>
            {booked.counselorName} akan mengonfirmasi sesi pada {formatDate(booked.date)} pukul{' '}
            {booked.time} WIB. Kamu tidak perlu membayar.
          </p>
          <div className="ks-nav" style={{ justifyContent: 'center' }}>
            <button type="button" className="pm-btn pm-btn-ghost" onClick={() => setBooked(null)}>
              Kembali
            </button>
            <Link to="/konsultasi?tab=history" className="pm-btn pm-btn-primary">
              Lihat Riwayat Konsultasi
            </Link>
          </div>
        </section>
      ) : blocked ? (
        <div className="pm-empty" style={{ marginTop: 24 }}>{blocked}</div>
      ) : (
        <OrgBooking onBooked={setBooked} />
      )}
    </>
  )
}

export default OrgMemberPanel
