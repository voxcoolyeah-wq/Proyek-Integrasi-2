import './Cards.css'
import Icon from './Icon'
import { formatRupiah } from '../utils/subscriptionData'

// Kartu paket di Beranda dan halaman Berlangganan. children: tombol di bawah.
function PlanCard({ plan, children }) {
  return (
    <article className={plan.recommended ? 'plan-item recommended' : 'plan-item'}>
      {plan.recommended && <span className="plan-ribbon">Rekomendasi</span>}
      <div className="plan-item-top">
        <span className="plan-item-icon"><Icon name={plan.recommended ? 'crownFill' : 'sprout'} size={42} /></span>
        <div>
          <h3>{plan.name}</h3>
          <p>{plan.description}</p>
        </div>
      </div>
      <div className="plan-item-price">
        <strong>{plan.price === 0 ? 'Gratis' : formatRupiah(plan.price)}</strong>
        {plan.price > 0 && <span>{plan.periodLabel}</span>}
      </div>
      <ul>
        {(plan.features || []).map((feature) => (
          <li key={feature}><Icon name="checkCircle" size={20} />{feature}</li>
        ))}
      </ul>
      {children}
    </article>
  )
}

export default PlanCard
