import { Link } from 'react-router-dom'
import { formatRupiah } from '../utils/subscriptionData'
import { TrendChart } from './FinanceCharts'
import { changeFrom } from './financeSummary'
import { mitraTrend, thisMonth } from './earningsSummary'
import { useFinance } from './useFinance'
import '../styles/Premium.css'
import './Finance.css'

// Ringkasan Penghasilan di Dashboard Mitra.
function MitraEarnings() {
  const { data } = useFinance()
  if (!data) return null

  const { now, before } = thisMonth(data.transactions)
  const change = changeFrom(now, before)

  return (
    <section className="fin-panel">
      <header>
        <div>
          <h2>Ringkasan Penghasilan</h2>
          <p>
            Bulan ini <strong>{formatRupiah(now)}</strong>
            {change && ` (${change.text.toLowerCase()} bulan lalu)`}. Saldo tersedia{' '}
            <strong>{formatRupiah(data.balance.available)}</strong>.
          </p>
        </div>
        <Link to="/mitra/keuangan" className="pm-btn pm-btn-ghost pm-btn-sm">Cek Penghasilan</Link>
      </header>
      <TrendChart
        label="Penghasilan per bulan"
        points={mitraTrend(data.transactions)}
        series={[{ name: 'Penghasilan', color: '#704593' }]}
      />
    </section>
  )
}

export default MitraEarnings
