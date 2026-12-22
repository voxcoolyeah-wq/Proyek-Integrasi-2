import { useState } from 'react'
import AdminLayout from './AdminLayout'
import Modal from '../components/Modal'
import { reportError } from '../api/store'
import { formatRupiah } from '../utils/subscriptionData'
import { useFinance } from '../finance/useFinance'
import { BarList, TrendChart } from '../finance/FinanceCharts'
import { FinanceStatus, FormModal, Pager, PeriodSelect, StatusBadge } from '../finance/FinanceParts'
import {
  changeFrom,
  chartMonths,
  currentMonth,
  downloadCsv,
  formatDay,
  periodLabel,
  previousPeriod,
  summarize,
  toDay,
} from '../finance/financeSummary'
import '../finance/Finance.css'

const PAGE_SIZE = 10
const TABS = ['Ringkasan', 'Transaksi', 'Pencairan Mitra', 'Kas Lainnya']
const STATUSES = ['Lunas', 'Menunggu Pembayaran', 'Perlu Dikembalikan', 'Dikembalikan', 'Kedaluwarsa', 'Dibatalkan', 'Gagal']
const TYPES = {
  Konsultasi: 'Konsultasi Khusus',
  'Konsultasi Reguler': 'Konsultasi',
  Institusi: 'Perusahaan/Sekolah',
}

const typeLabel = (type) => TYPES[type] || type

// Contoh jumlah per bulan dari Tabel 3.1 laporan.
const ENTRY_HINTS = {
  'Tiket Seminar/Webinar': 'Harga tiket di laporan: Rp75.000 per orang.',
  'Gaji Operasional/Admin': 'Perkiraan di laporan: Rp2.400.000 per bulan (2 orang).',
  'Sewa Server & IT': 'Perkiraan di laporan: Rp500.000 per bulan.',
  Pemasaran: 'Perkiraan di laporan: Rp500.000 per bulan.',
}

function ChangeNote({ now, before }) {
  const change = changeFrom(now, before)
  if (change === null) return <small>Belum ada pembanding</small>
  return <small className={change.tone}>{change.text} periode sebelumnya</small>
}

function StatementRows({ title, lines, total, target }) {
  return (
    <>
      <tr className="fin-group"><td colSpan="3">{title}</td></tr>
      {lines.map((line) => (
        <tr key={line.key}>
          <td>{line.label}</td>
          <td>{formatRupiah(line.amount)}</td>
          <td>{line.target ? formatRupiah(line.target) : '-'}</td>
        </tr>
      ))}
      <tr className="fin-total">
        <td>Total {title.toLowerCase()}</td>
        <td>{formatRupiah(total)}</td>
        <td>{formatRupiah(target)}</td>
      </tr>
    </>
  )
}

function AdminFinance() {
  const { data, error, busy, reload, send } = useFinance()
  const [tab, setTab] = useState(TABS[0])
  const [period, setPeriod] = useState(currentMonth)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('Semua')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState(null)
  const [dialog, setDialog] = useState(null) // { type, item }

  const layout = (children) => (
    <AdminLayout
      title="Manajemen Keuangan"
      subtitle="Pantau pendapatan, keuntungan, bagi hasil konselor, dan semua transaksi."
    >
      {children}
    </AdminLayout>
  )

  if (!data) return layout(<FinanceStatus error={error} onRetry={reload} />)

  const summary = summarize(data, period)
  const before = summarize(data, previousPeriod(period))
  const transactions = data.transactions.filter((item) => toDay(item.paidAt || item.createdAt).startsWith(period))
  const waiting = data.transactions.filter(
    (item) => item.status === 'Menunggu Pembayaran' && new Date(item.expiresAt) > new Date()
  )
  const refunds = data.transactions.filter((item) => item.status === 'Perlu Dikembalikan')
  const openPayouts = data.payouts.filter((item) => item.status === 'Menunggu')
  const entries = data.entries.filter((item) => item.date.startsWith(period))

  const keyword = search.trim().toLowerCase()
  const filtered = transactions.filter(
    (item) =>
      (status === 'Semua' || item.status === status) &&
      [item.id, item.customerName, item.counselorName, item.itemName].some((value) => value.toLowerCase().includes(keyword))
  )
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pages)
  const shown = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const resetPage = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  const run = async (path, method, body) => {
    try {
      await send(path, method, body)
      return true
    } catch (problem) {
      reportError(problem.message)
      return false
    }
  }

  const handleRefund = (item) => {
    if (
      window.confirm(
        `Catat ${formatRupiah(item.amount)} sebagai sudah dikembalikan ke ${item.customerName}? Kirim dananya dulu lewat dashboard Midtrans atau transfer. Catatan ini tidak bisa diurungkan.`
      )
    ) {
      run(`transactions/${encodeURIComponent(item.id)}/refund`, 'POST')
    }
  }

  const handleSync = (item) => run(`transactions/${encodeURIComponent(item.id)}/sync`, 'POST')

  const handleDeleteEntry = (item) => {
    if (window.confirm(`Hapus catatan ${item.category} ${formatRupiah(item.amount)}?`)) {
      run(`entries/${encodeURIComponent(item.id)}`, 'DELETE')
    }
  }

  const handleExport = () => {
    const lines = (list) => list.map((line) => [line.label, line.amount, line.target])
    downloadCsv(`laporan-keuangan-calmmind-${period}.csv`, [
      ['Laporan Laba Rugi CalmMind', periodLabel(period)],
      [],
      ['Keterangan', 'Realisasi (Rp)', 'Target laporan (Rp)'],
      ...lines(summary.income),
      ['Total pendapatan', summary.actual.income, summary.target.income],
      ...lines(summary.expense),
      ['Total pengeluaran', summary.actual.expense, summary.target.expense],
      ['Laba / rugi bersih', summary.actual.profit, summary.target.profit],
      [],
      ['No. Transaksi', 'Tanggal', 'Pelanggan', 'Konselor', 'Jenis', 'Layanan', 'Jumlah', 'Biaya layanan', 'Bagian konselor', 'Payment gateway', 'Status'],
      ...transactions.map((item) => [
        item.id,
        toDay(item.paidAt || item.createdAt),
        item.customerName,
        item.counselorName,
        typeLabel(item.type),
        item.itemName,
        item.amount,
        item.serviceFee,
        item.counselorShare,
        item.gatewayFee,
        item.status,
      ]),
    ])
  }

  const trend = chartMonths(period).map((month) => {
    const { actual } = summarize(data, month)
    return { label: periodLabel(month, 'short').split(' ')[0], title: periodLabel(month), values: [actual.income, actual.profit] }
  })

  const byItem = Object.entries(
    summary.paid.reduce((totals, item) => {
      const name = item.type === 'Konsultasi Reguler' ? 'Konsultasi dengan konselor' : item.itemName.replace('Konsultasi Khusus: ', '')
      return { ...totals, [name]: (totals[name] || 0) + item.amount }
    }, {})
  )
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6)

  return (
    <>
      {layout(
        <>
          <div className="fin-toolbar">
            <div className="fin-tabs">
              {TABS.map((name) => (
                <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>
                  {name}
                  {name === 'Pencairan Mitra' && openPayouts.length > 0 && <b>{openPayouts.length}</b>}
                </button>
              ))}
            </div>
            <div>
              <PeriodSelect value={period} onChange={resetPage(setPeriod)} />
              <button type="button" className="pm-btn pm-btn-primary" onClick={handleExport}>Ekspor Laporan</button>
            </div>
          </div>

          {tab === 'Ringkasan' && (
            <>
              <section className="fin-tiles">
                <article className="fin-tile">
                  <p>Total Pendapatan</p>
                  <strong>{formatRupiah(summary.actual.income)}</strong>
                  <ChangeNote now={summary.actual.income} before={before.actual.income} />
                </article>
                <article className="fin-tile">
                  <p>Laba Bersih</p>
                  <strong>{formatRupiah(summary.actual.profit)}</strong>
                  <ChangeNote now={summary.actual.profit} before={before.actual.profit} />
                </article>
                <article className="fin-tile">
                  <p>Menunggu Pembayaran</p>
                  <strong>{formatRupiah(waiting.reduce((sum, item) => sum + item.amount, 0))}</strong>
                  <small>{waiting.length} tagihan masih berlaku</small>
                </article>
                <article className="fin-tile">
                  <p>Pengembalian Dana</p>
                  <strong>{refunds.length}</strong>
                  <small>{refunds.length ? `${formatRupiah(refunds.reduce((sum, item) => sum + item.amount, 0))} perlu dikembalikan` : 'Tidak ada yang perlu diproses'}</small>
                </article>
              </section>

              <div className="fin-grid-2">
                <section className="fin-panel">
                  <header>
                    <div>
                      <h2>Pertumbuhan Pendapatan</h2>
                      <p>{period.length === 4 ? periodLabel(period) : `6 bulan sampai ${periodLabel(period)}`}</p>
                    </div>
                  </header>
                  <TrendChart
                    label="Pendapatan dan laba bersih per bulan"
                    points={trend}
                    series={[
                      { name: 'Pendapatan', color: '#704593' },
                      { name: 'Laba bersih', color: '#a273c2', dashed: true },
                    ]}
                  />
                </section>
                <section className="fin-panel">
                  <header>
                    <div>
                      <h2>Pendapatan per Paket</h2>
                      <p>Dari pembayaran lunas, {periodLabel(period)}</p>
                    </div>
                  </header>
                  <BarList items={byItem} empty="Belum ada pembayaran lunas di periode ini." />
                </section>
              </div>

              <section className="fin-panel">
                <header>
                  <div>
                    <h2>Laba Rugi {periodLabel(period)}</h2>
                    <p>Target berasal dari proyeksi di laporan Proyek Integrasi 1, bukan transaksi nyata.</p>
                  </div>
                  <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => setDialog({ type: 'settings' })}>
                    Atur Tarif
                  </button>
                </header>
                <div className="pm-table-wrap">
                  <table className="pm-table fin-statement">
                    <thead>
                      <tr><th>Keterangan</th><th>Realisasi</th><th>Target laporan</th></tr>
                    </thead>
                    <tbody>
                      <StatementRows title="Pendapatan" lines={summary.income} total={summary.actual.income} target={summary.target.income} />
                      <StatementRows title="Pengeluaran" lines={summary.expense} total={summary.actual.expense} target={summary.target.expense} />
                      <tr className="fin-profit">
                        <td>Laba / rugi bersih</td>
                        <td>{formatRupiah(summary.actual.profit)}</td>
                        <td>{formatRupiah(summary.target.profit)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="fin-hint">
                  Tarif sekarang: konselor {data.settings.counselorPercent}%, platform {100 - data.settings.counselorPercent}%,
                  biaya layanan {formatRupiah(data.settings.serviceFee)} per transaksi konsultasi, registrasi mitra{' '}
                  {formatRupiah(data.settings.registrationFee)}, payment gateway {data.settings.gatewayPercent}% (perkiraan).
                  Konsultasi yang ditolak, dibatalkan, atau sudah dikembalikan dananya tidak dihitung.
                </p>
              </section>
            </>
          )}

          {tab === 'Transaksi' && (
            <section className="fin-panel">
              <header>
                <div>
                  <h2>Transaksi {periodLabel(period)}</h2>
                  <p>{filtered.length} dari {transactions.length} transaksi</p>
                </div>
              </header>
              <div className="pm-filters">
                <input
                  type="search"
                  placeholder="Cari pelanggan, konselor, layanan, atau nomor..."
                  aria-label="Cari transaksi"
                  value={search}
                  onChange={(event) => resetPage(setSearch)(event.target.value)}
                />
                <select aria-label="Filter status" value={status} onChange={(event) => resetPage(setStatus)(event.target.value)}>
                  <option value="Semua">Semua Status</option>
                  {STATUSES.map((name) => <option key={name}>{name}</option>)}
                </select>
              </div>
              {shown.length === 0 ? (
                <div className="pm-empty">Tidak ada transaksi yang cocok di periode ini.</div>
              ) : (
                <div className="pm-table-wrap">
                  <table className="pm-table">
                    <thead>
                      <tr>
                        <th>Transaksi</th><th>Pelanggan</th><th>Konselor</th><th className="fin-number">Jumlah</th><th>Status</th><th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{typeLabel(item.type)}</strong>
                            <small>{formatDay(item.paidAt || item.createdAt)}</small>
                          </td>
                          <td>{item.customerName}</td>
                          <td>{item.counselorName || '-'}</td>
                          <td className="fin-number">{formatRupiah(item.amount)}</td>
                          <td><StatusBadge status={item.status} /></td>
                          <td>
                            <div className="pm-row-actions">
                              <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => setDetail(item)}>Detail</button>
                              {item.status === 'Menunggu Pembayaran' && (
                                <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" disabled={busy} onClick={() => handleSync(item)}>
                                  Cek Status
                                </button>
                              )}
                              {item.status === 'Perlu Dikembalikan' && (
                                <button type="button" className="pm-btn pm-btn-primary pm-btn-sm" disabled={busy} onClick={() => handleRefund(item)}>
                                  Tandai Dikembalikan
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
              <Pager page={currentPage} pages={pages} onChange={setPage} />
            </section>
          )}

          {tab === 'Pencairan Mitra' && (
            <>
              <section className="fin-panel">
                <header>
                  <div>
                    <h2>Permintaan Pencairan</h2>
                    <p>Transfer dananya ke rekening Mitra, lalu tandai sudah dibayar.</p>
                  </div>
                </header>
                {data.payouts.length === 0 ? (
                  <div className="pm-empty">Belum ada permintaan pencairan dari Mitra.</div>
                ) : (
                  <div className="pm-table-wrap">
                    <table className="pm-table">
                      <thead>
                        <tr><th>Mitra</th><th>Rekening</th><th className="fin-number">Jumlah</th><th>Status</th><th>Aksi</th></tr>
                      </thead>
                      <tbody>
                        {[...openPayouts, ...data.payouts.filter((item) => item.status !== 'Menunggu')].map((item) => (
                          <tr key={item.id}>
                            <td><strong>{item.mitraName}</strong><small>{formatDay(item.createdAt)}</small></td>
                            <td>{item.bankName} {item.accountNumber}<small>a.n. {item.accountName}</small></td>
                            <td className="fin-number">{formatRupiah(item.amount)}</td>
                            <td><StatusBadge status={item.status} />{item.note && <small>{item.note}</small>}</td>
                            <td>
                              {item.status === 'Menunggu' ? (
                                <div className="pm-row-actions">
                                  <button type="button" className="pm-btn pm-btn-primary pm-btn-sm" onClick={() => setDialog({ type: 'pay', item })}>Tandai Dibayar</button>
                                  <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" onClick={() => setDialog({ type: 'reject', item })}>Tolak</button>
                                </div>
                              ) : formatDay(item.processedAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
              <section className="fin-panel">
                <header>
                  <div>
                    <h2>Saldo Mitra</h2>
                    <p>Bagian konselor dari semua konsultasi. Sesi yang belum selesai masih tertunda.</p>
                  </div>
                </header>
                <div className="pm-table-wrap">
                  <table className="pm-table">
                    <thead>
                      <tr><th>Mitra</th><th className="fin-number">Tertunda</th><th className="fin-number">Sudah dicairkan</th><th className="fin-number">Diajukan</th><th className="fin-number">Saldo tersedia</th></tr>
                    </thead>
                    <tbody>
                      {data.balances.map((item) => (
                        <tr key={item.email}>
                          <td><strong>{item.name}</strong></td>
                          <td className="fin-number">{formatRupiah(item.pending)}</td>
                          <td className="fin-number">{formatRupiah(item.paid)}</td>
                          <td className="fin-number">{formatRupiah(item.requested)}</td>
                          <td className="fin-number"><strong>{formatRupiah(item.available)}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {tab === 'Kas Lainnya' && (
            <section className="fin-panel">
              <header>
                <div>
                  <h2>Kas Lainnya {periodLabel(period)}</h2>
                  <p>Tiket seminar dan biaya operasional yang tidak lewat Midtrans.</p>
                </div>
                <button type="button" className="pm-btn pm-btn-primary" onClick={() => setDialog({ type: 'entry' })}>+ Tambah Catatan</button>
              </header>
              {entries.length === 0 ? (
                <div className="pm-empty">Belum ada catatan di periode ini. Tambahkan gaji, sewa server, pemasaran, atau tiket seminar.</div>
              ) : (
                <div className="pm-table-wrap">
                  <table className="pm-table">
                    <thead>
                      <tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th className="fin-number">Jumlah</th><th>Aksi</th></tr>
                    </thead>
                    <tbody>
                      {entries.map((item) => (
                        <tr key={item.id}>
                          <td>{formatDay(item.date)}</td>
                          <td><strong>{item.category}</strong><small>{item.kind}</small></td>
                          <td>{item.note || '-'}</td>
                          <td className="fin-number">{item.kind === 'Pengeluaran' ? '-' : '+'}{formatRupiah(item.amount)}</td>
                          <td>
                            <div className="pm-row-actions">
                              <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => setDialog({ type: 'entry', item })}>Ubah</button>
                              <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" disabled={busy} onClick={() => handleDeleteEntry(item)}>Hapus</button>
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
        </>
      )}

      {detail && (
        <Modal eyebrow={typeLabel(detail.type)} title={detail.itemName} onClose={() => setDetail(null)}>
          <div className="pm-summary">
            <div><span>No. transaksi</span><strong>{detail.id}</strong></div>
            <div><span>Pelanggan</span><strong>{detail.customerName}</strong></div>
            {detail.counselorName && <div><span>Konselor</span><strong>{detail.counselorName}</strong></div>}
            {detail.sessionStatus && <div><span>Status sesi</span><strong>{detail.sessionStatus}</strong></div>}
            <div><span>Status pembayaran</span><strong>{detail.status}</strong></div>
            <div><span>Metode</span><strong>{detail.paymentMethod || '-'}</strong></div>
            <div><span>Dibayar</span><strong>{formatDay(detail.paidAt)}</strong></div>
            {detail.refundedAt && <div><span>Dikembalikan</span><strong>{formatDay(detail.refundedAt)}</strong></div>}
          </div>
          <div className="pm-summary">
            <div><span>Harga</span><strong>{formatRupiah(detail.price)}</strong></div>
            {detail.serviceFee > 0 && <div><span>Biaya layanan</span><strong>{formatRupiah(detail.serviceFee)}</strong></div>}
            <div className="pm-summary-total"><span>Total dibayar pelanggan</span><strong>{formatRupiah(detail.amount)}</strong></div>
            {detail.counselorShare > 0 && (
              <div><span>Bagian konselor ({detail.counselorPercent}%)</span><strong>-{formatRupiah(detail.counselorShare)}</strong></div>
            )}
            <div><span>Payment gateway ({detail.gatewayFee ? detail.gatewayPercent : 0}%, perkiraan)</span><strong>-{formatRupiah(detail.gatewayFee)}</strong></div>
            <div className="pm-summary-total">
              <span>Bagian platform</span>
              <strong>{formatRupiah(detail.amount - detail.counselorShare - detail.gatewayFee)}</strong>
            </div>
          </div>
        </Modal>
      )}

      {dialog?.type === 'settings' && (
        <FormModal
          eyebrow="Keuangan"
          title="Atur tarif"
          intro={<p className="fin-hint">Tarif baru hanya berlaku untuk transaksi berikutnya.</p>}
          fields={[
            { key: 'counselorPercent', label: 'Bagi hasil konselor (%)', type: 'number' },
            { key: 'serviceFee', label: 'Biaya layanan per transaksi konsultasi (Rp)', type: 'money' },
            { key: 'registrationFee', label: 'Biaya registrasi mitra (Rp)', type: 'money' },
            { key: 'gatewayPercent', label: 'Biaya payment gateway (%)', type: 'number' },
          ]}
          initial={data.settings}
          busy={busy}
          onSubmit={(form) => send('settings', 'PUT', form)}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.type === 'entry' && (
        <FormModal
          eyebrow="Kas lainnya"
          title={dialog.item ? 'Ubah catatan' : 'Tambah catatan'}
          fields={(form) => [
            { key: 'category', label: 'Kategori', options: Object.values(data.entryCategories).flat(), hint: ENTRY_HINTS[form.category] },
            { key: 'amount', label: 'Jumlah (Rp)', type: 'money' },
            { key: 'date', label: 'Tanggal', type: 'date' },
            { key: 'note', label: 'Keterangan (opsional)', optional: true, max: 300 },
          ]}
          initial={dialog.item || { category: 'Gaji Operasional/Admin', amount: '', date: toDay(Date.now()), note: '' }}
          busy={busy}
          onSubmit={(form) => {
            const kind = Object.keys(data.entryCategories).find((name) => data.entryCategories[name].includes(form.category))
            const path = dialog.item ? `entries/${encodeURIComponent(dialog.item.id)}` : 'entries'
            return send(path, dialog.item ? 'PUT' : 'POST', { ...form, kind })
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {(dialog?.type === 'pay' || dialog?.type === 'reject') && (
        <FormModal
          eyebrow="Pencairan Mitra"
          title={dialog.type === 'pay' ? 'Tandai sudah dibayar' : 'Tolak pencairan'}
          intro={
            <div className="pm-summary">
              <div><span>Mitra</span><strong>{dialog.item.mitraName}</strong></div>
              <div><span>Rekening</span><strong>{dialog.item.bankName} {dialog.item.accountNumber}</strong></div>
              <div><span>Atas nama</span><strong>{dialog.item.accountName}</strong></div>
              <div className="pm-summary-total"><span>Jumlah</span><strong>{formatRupiah(dialog.item.amount)}</strong></div>
            </div>
          }
          fields={[
            dialog.type === 'pay'
              ? { key: 'note', label: 'Nomor referensi transfer (opsional)', optional: true, max: 300 }
              : { key: 'note', label: 'Alasan penolakan', max: 300 },
          ]}
          initial={{ note: '' }}
          submitLabel={dialog.type === 'pay' ? 'Sudah Saya Transfer' : 'Tolak Pencairan'}
          busy={busy}
          onSubmit={(form) =>
            send(`payouts/${encodeURIComponent(dialog.item.id)}`, 'PUT', {
              ...form,
              status: dialog.type === 'pay' ? 'Dibayar' : 'Ditolak',
            })
          }
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}

export default AdminFinance
