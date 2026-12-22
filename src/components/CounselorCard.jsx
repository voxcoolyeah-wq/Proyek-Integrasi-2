import Avatar from './Avatar'
import { formatRupiah } from '../utils/subscriptionData'

// Kartu konselor di Beranda dan halaman Konsultasi. children: tombol di kanan bawah.
function CounselorCard({ counselor, children }) {
  return (
    <article className="counselor-item">
      <div className="counselor-item-top">
        <Avatar name={counselor.name} photo={counselor.photo} size={84} shape="square" />
        <div>
          <span className="cm-tag">{counselor.specialty}</span>
          <h3>{counselor.name}</h3>
          <small>Pengalaman: {counselor.experience}</small>
        </div>
      </div>
      <p>{counselor.description}</p>
      <div className="counselor-item-bottom">
        <div>
          <span>Biaya konsultasi</span>
          <strong>{counselor.price > 0 ? formatRupiah(counselor.price) : 'Gratis'}{counselor.price > 0 && <small>/Sesi</small>}</strong>
        </div>
        {children}
      </div>
    </article>
  )
}

export default CounselorCard
