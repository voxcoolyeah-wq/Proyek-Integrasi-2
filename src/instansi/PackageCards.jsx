import { formatRupiah } from '../utils/subscriptionData'
import { orgType } from '../utils/orgData'

// Kartu paket instansi. renderAction(paket) mengisi tombol di bawah kartu.
function PackageCards({ packages, renderAction }) {
  if (packages.length === 0) {
    return <div className="pm-empty">Belum ada paket untuk jenis instansi ini.</div>
  }

  return (
    <div className="pm-plan-grid">
      {packages.map((item) => (
        <article className="pm-plan-card" key={item.id}>
          <h3>{item.name}</h3>
          <p>{item.description}</p>
          <div className="pm-plan-price">
            <strong>{formatRupiah(item.price)}</strong>
            <span>/{item.periodMonths} bulan</span>
          </div>
          <ul>
            <li><span>✓</span>{item.sessionQuota} sesi konseling pribadi</li>
            <li><span>✓</span>Sampai {item.memberLimit} {orgType(item.type).people}</li>
            <li><span>✓</span>Setara {formatRupiah(item.price / item.sessionQuota)} per sesi</li>
            <li><span>✓</span>Laporan pemakaian tanpa nama</li>
          </ul>
          {renderAction(item)}
        </article>
      ))}
    </div>
  )
}

export default PackageCards
