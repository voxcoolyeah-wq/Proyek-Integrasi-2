import { useState } from 'react'
import Modal from '../components/Modal'
import PendingPayments from '../components/PendingPayments'
import OrgForm from './OrgForm'
import PackageCards from './PackageCards'
import { reportError, updateItem } from '../api/store'
import { useList } from '../api/useList'
import { usePayments } from '../api/payments'
import { formatRupiah } from '../utils/subscriptionData'
import {
  formatDate,
  orgType,
  programStatus,
  reloadOrganizations,
  renewJoinCode,
  statusClass,
} from '../utils/orgData'

// Halaman PIC (HRD, guru BK): paket, kode gabung, anggota, dan laporan tanpa nama.
function OrgOwnerPanel({ organization }) {
  const members = useList('orgMembers').filter((item) => item.orgId === organization.id)
  const programs = useList('orgPrograms').filter((item) => item.orgId === organization.id)
  const packages = useList('orgPackages').filter((item) => item.type === organization.type)

  const [editing, setEditing] = useState(false)
  const [copied, setCopied] = useState(false)
  const [paid, setPaid] = useState(false)
  const [limit, setLimit] = useState(null) // null: belum diubah

  const payments = usePayments('Institusi', () => {
    setPaid(true)
    reloadOrganizations().catch(() => {})
  })

  const { status, program, report } = organization
  const type = orgType(organization.type)
  const limitValue = limit ?? String(organization.sessionLimit ?? '')

  const buy = async (item) => {
    setPaid(false)
    try {
      await payments.checkout('organization', { orgId: organization.id, packageId: item.id })
    } catch (error) {
      reportError(error.message)
    }
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(organization.joinCode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      reportError('Kode tidak bisa disalin otomatis. Pilih kodenya lalu salin secara manual.')
    }
  }

  const changeCode = async () => {
    if (!window.confirm('Ganti kode instansi? Kode lama tidak bisa dipakai lagi. Anggota yang sudah bergabung tidak terpengaruh.')) return
    try {
      await renewJoinCode()
      await reloadOrganizations()
    } catch (error) {
      reportError(error.message)
    }
  }

  const saveLimit = async (event) => {
    event.preventDefault()
    if (await updateItem('organizations', organization.id, { sessionLimit: Number(limitValue) })) setLimit(null)
  }

  const setMemberStatus = async (member, next) => {
    if (next === 'Nonaktif' && !window.confirm(`Nonaktifkan ${member.userName}? Sesi yang sudah dipesan tetap berjalan.`)) return
    await updateItem('orgMembers', member.id, { status: next })
    reloadOrganizations().catch(() => {})
  }

  return (
    <>
      <div className="pm-status-card">
        <div>
          <span className={`pm-badge ${statusClass(status)}`}>{status}</span>
          <h3>{organization.name}</h3>
          <p>
            {status === 'Menunggu Verifikasi' && 'Admin CalmMind akan memeriksa datamu. Setelah disetujui, kamu bisa membeli paket.'}
            {status === 'Ditolak' && `Belum disetujui: ${organization.adminNote} Perbaiki datanya untuk mengajukan ulang.`}
            {status === 'Nonaktif' && `Instansi dinonaktifkan Admin. ${organization.adminNote}`}
            {status === 'Aktif' && `${type.label} · ${organization.city}`}
          </p>
        </div>
        <div className="pm-status-actions">
          <button type="button" className="pm-btn pm-btn-ghost" onClick={() => setEditing(true)}>
            {status === 'Ditolak' ? 'Perbaiki Data' : 'Ubah Data'}
          </button>
        </div>
      </div>

      {status === 'Aktif' && (
        <>
          {paid && (
            <div className="pm-note" role="status">
              <strong>Pembayaran berhasil.</strong> Paket sudah aktif. Bagikan kode instansi
              kepada {type.people} agar mereka bisa memesan sesi.
            </div>
          )}

          <PendingPayments payments={payments} />

          {program?.running && (
            <section className="pm-section">
              <div className="org-stats">
                <article>
                  <span>Sisa kuota</span>
                  <strong>{program.left}</strong>
                  <small>dari {program.quota} sesi</small>
                </article>
                <article>
                  <span>Anggota aktif</span>
                  <strong>{organization.memberCount}</strong>
                  <small>batas {program.memberLimit} {type.people}</small>
                </article>
                <article>
                  <span>Sesi selesai</span>
                  <strong>{report.done}</strong>
                  <small>dari {report.total} sesi dipesan</small>
                </article>
                <article>
                  <span>Berlaku sampai</span>
                  <strong className="org-stat-date">{formatDate(program.endDate)}</strong>
                  <small>{programs.filter((item) => programStatus(item) === 'Aktif').length} paket aktif</small>
                </article>
              </div>

              <div className="org-columns">
                <div className="pm-panel">
                  <h2>Kode instansi</h2>
                  <p>Bagikan kode ini. {type.label} membayar sesinya, jadi {type.people} tidak membayar apa pun.</p>
                  <div className="org-code">{organization.joinCode}</div>
                  <div className="pm-row-actions">
                    <button type="button" className="pm-btn pm-btn-primary pm-btn-sm" onClick={copyCode}>
                      {copied ? 'Tersalin' : 'Salin Kode'}
                    </button>
                    <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={changeCode}>
                      Ganti Kode
                    </button>
                  </div>
                </div>

                <div className="pm-panel">
                  <h2>Batas sesi per orang</h2>
                  <p>Agar kuota terbagi rata selama paket berjalan. Isi 0 untuk tanpa batas.</p>
                  <form className="org-limit" onSubmit={saveLimit}>
                    <input
                      aria-label="Batas sesi per orang"
                      inputMode="numeric"
                      value={limitValue}
                      onChange={(event) => setLimit(event.target.value.replace(/\D/g, '').slice(0, 2))}
                    />
                    <button
                      type="submit"
                      className="pm-btn pm-btn-primary pm-btn-sm"
                      disabled={limitValue === '' || Number(limitValue) === organization.sessionLimit}
                    >
                      Simpan
                    </button>
                  </form>
                </div>
              </div>
            </section>
          )}

          {report?.total > 0 && (
            <section className="pm-section">
              <div className="pm-section-title">
                <h2>Topik yang dibahas</h2>
                <p>Kamu hanya melihat jumlah. Nama peserta, cerita, dan catatan konselor tidak dibagikan ke instansi.</p>
              </div>
              {report.topics.length > 0 ? (
                <div className="org-topics">
                  {report.topics.map((item) => (
                    <div key={item.topic}>
                      <span>{item.topic}</span>
                      <meter min="0" max={report.total} value={item.sessions} aria-label={item.topic} />
                      <strong>{item.sessions} sesi</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="pm-empty">
                  Topik tampil setelah dipakai cukup banyak orang (minimal {report.minPeople}), agar
                  tidak bisa ditebak siapa yang berkonsultasi.
                </div>
              )}
            </section>
          )}

          <section className="pm-section">
            <div className="pm-section-title">
              <h2>{program?.running ? 'Tambah paket' : 'Pilih paket'}</h2>
              <p>
                {program?.running
                  ? 'Kuota sesi dan batas anggota dari paket baru ditambahkan ke paket yang sedang berjalan.'
                  : `Paket untuk ${type.label.toLowerCase()}. Bayar lewat Midtrans, lalu bagikan kode ke ${type.people}.`}
              </p>
            </div>
            <PackageCards
              packages={packages}
              renderAction={(item) => (
                <button
                  type="button"
                  className="pm-btn pm-btn-primary pm-btn-block"
                  disabled={payments.busy}
                  onClick={() => buy(item)}
                >
                  {payments.busy ? 'Memproses...' : 'Beli Paket'}
                </button>
              )}
            />
          </section>

          {members.length > 0 && (
            <section className="pm-section">
              <div className="pm-section-title">
                <h2>Anggota</h2>
                <p>Daftar yang bergabung dengan kode instansimu, bukan daftar yang sudah berkonsultasi.</p>
              </div>
              <div className="pm-table-wrap">
                <table className="pm-table">
                  <thead>
                    <tr>
                      <th>Nama</th>
                      <th>{type.unit}</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((member) => (
                      <tr key={member.id}>
                        <td>
                          <strong>{member.userName}</strong>
                          <small>{member.userEmail}</small>
                        </td>
                        <td>{member.unit}</td>
                        <td><span className={`pm-badge ${statusClass(member.status)}`}>{member.status}</span></td>
                        <td>
                          {member.status === 'Aktif' && (
                            <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => setMemberStatus(member, 'Nonaktif')}>
                              Nonaktifkan
                            </button>
                          )}
                          {member.status === 'Nonaktif' && (
                            <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => setMemberStatus(member, 'Aktif')}>
                              Aktifkan
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {programs.length > 0 && (
            <section className="pm-section">
              <div className="pm-section-title">
                <h2>Riwayat paket</h2>
              </div>
              <div className="pm-table-wrap">
                <table className="pm-table">
                  <thead>
                    <tr>
                      <th>Paket</th>
                      <th>Masa berlaku</th>
                      <th>Kuota terpakai</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {programs.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.packageName}</strong>
                          <small>{formatRupiah(item.price)} · {item.paymentMethod}</small>
                        </td>
                        <td>{formatDate(item.startDate)}<small>s.d. {formatDate(item.endDate)}</small></td>
                        <td>{item.used} / {item.sessionQuota}</td>
                        <td>
                          <span className={`pm-badge ${statusClass(programStatus(item))}`}>{programStatus(item)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {editing && (
        <Modal eyebrow="Program Instansi" title="Ubah data instansi" onClose={() => setEditing(false)}>
          <OrgForm organization={organization} onDone={() => setEditing(false)} />
        </Modal>
      )}
    </>
  )
}

export default OrgOwnerPanel
