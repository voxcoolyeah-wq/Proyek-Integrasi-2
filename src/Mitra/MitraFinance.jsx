import { useState } from 'react'
import MitraLayout from './MitraLayout'
import PendingPayments from '../components/PendingPayments'
import { usePayments } from '../api/payments'
import { reportError } from '../api/store'
import { formatRupiah } from '../utils/subscriptionData'
import { useFinance } from '../finance/useFinance'
import { TrendChart } from '../finance/FinanceCharts'
import { FinanceStatus, FormModal, Pager, StatusBadge } from '../finance/FinanceParts'
import { changeFrom, downloadCsv, formatDay } from '../finance/financeSummary'
import { mitraTrend, thisMonth } from '../finance/mitraEarnings'
import './MitraDashboard.css'
import '../styles/Premium.css'
import '../finance/Finance.css'

const PAGE_SIZE = 10

function earningStatus(item) {
  if (!item.counted) return 'Dibatalkan'
  return item.releasedShare >= item.counselorShare ? 'Masuk saldo' : 'Tertunda'
}

function MitraFinance() {
  const { data, error, busy, reload, send } = useFinance()
  const registration = usePayments('Registrasi Mitra', reload)
  const [requesting, setRequesting] = useState(false)
  const [page, setPage] = useState(1)

  const layout = (children) => (
    <MitraLayout>
      <div className="mitra-dashboard">
        <header className="mitra-topbar">
          <div>
            <div className="mitra-breadcrumb">Mitra / Keuangan</div>
            <h1>Keuangan</h1>
            <p>Pantau penghasilan dari sesi konsultasimu dan ajukan pencairan.</p>
          </div>
        </header>
        {children}
      </div>
    </MitraLayout>
  )

  if (!data) return layout(<FinanceStatus error={error} onRetry={reload} />)

  const { transactions, payouts, balance } = data
  const { now, before } = thisMonth(transactions)
  const change = changeFrom(now, before)
  const pages = Math.max(1, Math.ceil(transactions.length / PAGE_SIZE))
  const last = payouts[0]
  const canRequest = balance.available >= data.payoutMin && !data.registration.required

  const payRegistration = () =>
    registration.checkout('registration', {}).catch((problem) => reportError(problem.message))

  const cancelPayout = async (item) => {
    if (!window.confirm(`Batalkan pencairan ${formatRupiah(item.amount)}?`)) return
    try {
      await send(`payouts/${encodeURIComponent(item.id)}`, 'PUT', { status: 'Dibatalkan' })
    } catch (problem) {
      reportError(problem.message)
    }
  }

  const handleExport = () =>
    downloadCsv('penghasilan-mitra-calmmind.csv', [
      ['Tanggal sesi', 'Klien', 'Layanan', 'Harga sesi', 'Bagi hasil (%)', 'Bagian kamu', 'Sudah bisa dicairkan', 'Status'],
      ...transactions.map((item) => [
        item.sessionDate, item.customerName, item.itemName, item.price, item.counselorPercent,
        item.counselorShare, item.releasedShare, earningStatus(item),
      ]),
    ])

  return (
    <>
      {layout(
        <>
          {data.registration.required && registration.pending.length === 0 && (
            <section className="fin-bill">
              <div>
                <h2>Biaya registrasi mitra {formatRupiah(data.registration.fee)}</h2>
                <p>Dibayar satu kali. Penghasilan baru bisa dicairkan setelah biaya ini lunas.</p>
              </div>
              <div>
                <button type="button" className="pm-btn pm-btn-primary" disabled={registration.busy} onClick={payRegistration}>
                  {registration.busy ? 'Memproses...' : 'Bayar Sekarang'}
                </button>
              </div>
            </section>
          )}
          <PendingPayments payments={registration} />

          <section className="fin-tiles">
            <article className="fin-tile">
              <p>Penghasilan Bulan Ini</p>
              <strong>{formatRupiah(now)}</strong>
              {change === null ? (
                <small>Belum ada pembanding bulan lalu</small>
              ) : (
                <small className={change.tone}>{change.text} bulan lalu</small>
              )}
            </article>
            <article className="fin-tile">
              <p>Saldo Tersedia</p>
              <strong>{formatRupiah(balance.available)}</strong>
              <small>{balance.requested > 0 ? `${formatRupiah(balance.requested)} sedang diajukan` : 'Bisa diajukan untuk dicairkan'}</small>
            </article>
            <article className="fin-tile">
              <p>Tertunda</p>
              <strong>{formatRupiah(balance.pending)}</strong>
              <small>Cair setelah sesi ditandai Selesai</small>
            </article>
            <article className="fin-tile">
              <p>Sudah Dicairkan</p>
              <strong>{formatRupiah(balance.paid)}</strong>
              <small>Total sejak bergabung</small>
            </article>
          </section>

          <section className="fin-panel">
            <header>
              <div>
                <h2>Ringkasan Penghasilan</h2>
                <p>Bagian kamu {data.counselorPercent}% dari harga sesi, 6 bulan terakhir</p>
              </div>
            </header>
            <TrendChart label="Penghasilan per bulan" points={mitraTrend(transactions)} series={[{ name: 'Penghasilan', color: '#704593' }]} />
          </section>

          <section className="fin-panel">
            <header>
              <div>
                <h2>Pencairan</h2>
                <p>Admin mentransfer dana ke rekeningmu. Minimal {formatRupiah(data.payoutMin)}.</p>
              </div>
              <button type="button" className="pm-btn pm-btn-primary" disabled={!canRequest} onClick={() => setRequesting(true)}>
                Ajukan Pencairan
              </button>
            </header>
            {payouts.length === 0 ? (
              <div className="pm-empty">Belum ada pencairan.</div>
            ) : (
              <div className="pm-table-wrap">
                <table className="pm-table">
                  <thead>
                    <tr><th>Diajukan</th><th>Rekening</th><th className="fin-number">Jumlah</th><th>Status</th><th>Aksi</th></tr>
                  </thead>
                  <tbody>
                    {payouts.map((item) => (
                      <tr key={item.id}>
                        <td>{formatDay(item.createdAt)}</td>
                        <td>{item.bankName} {item.accountNumber}<small>a.n. {item.accountName}</small></td>
                        <td className="fin-number">{formatRupiah(item.amount)}</td>
                        <td><StatusBadge status={item.status} />{item.note && <small>{item.note}</small>}</td>
                        <td>
                          {item.status === 'Menunggu' ? (
                            <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" disabled={busy} onClick={() => cancelPayout(item)}>Batalkan</button>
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
                <h2>Riwayat Penghasilan</h2>
                <p>{transactions.length} sesi berbayar</p>
              </div>
              {transactions.length > 0 && (
                <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={handleExport}>Ekspor</button>
              )}
            </header>
            {transactions.length === 0 ? (
              <div className="pm-empty">Penghasilan muncul di sini setelah pengguna membayar konsultasi denganmu.</div>
            ) : (
              <div className="pm-table-wrap">
                <table className="pm-table">
                  <thead>
                    <tr><th>Klien</th><th>Tanggal sesi</th><th className="fin-number">Harga sesi</th><th className="fin-number">Bagian kamu</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {transactions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => (
                      <tr key={item.id}>
                        <td><strong>{item.customerName}</strong><small>{item.itemName}</small></td>
                        <td>{formatDay(item.sessionDate)}</td>
                        <td className="fin-number">{formatRupiah(item.price)}</td>
                        <td className="fin-number">{formatRupiah(item.counselorShare)}<small>{item.counselorPercent}%</small></td>
                        <td><StatusBadge status={earningStatus(item)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pager page={page} pages={pages} onChange={setPage} />
          </section>
        </>
      )}

      {requesting && (
        <FormModal
          eyebrow="Pencairan"
          title="Ajukan pencairan"
          intro={<p className="fin-hint">Saldo tersedia {formatRupiah(balance.available)}.</p>}
          fields={[
            { key: 'amount', label: 'Jumlah (Rp)', type: 'money' },
            { key: 'bankName', label: 'Bank atau e-wallet', max: 60 },
            { key: 'accountNumber', label: 'Nomor rekening', type: 'text', max: 40 },
            { key: 'accountName', label: 'Nama pemilik rekening', max: 120 },
          ]}
          initial={{
            amount: String(balance.available),
            bankName: last?.bankName || '',
            accountNumber: last?.accountNumber || '',
            accountName: last?.accountName || '',
          }}
          submitLabel="Ajukan Pencairan"
          busy={busy}
          onSubmit={(form) => send('payouts', 'POST', form)}
          onClose={() => setRequesting(false)}
        />
      )}
    </>
  )
}

export default MitraFinance
