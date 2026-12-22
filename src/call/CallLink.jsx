import { Link } from 'react-router-dom'
import './CallLink.css'
import { useList } from '../api/useList'
import { canJoinCall } from '../utils/calmmindData'

// Tombol menuju ruang panggilan. Hanya tampil untuk sesi Video/Voice Call yang sudah
// dikonfirmasi, dan memberi tahu bila lawan bicara sudah menunggu di ruang.
function CallLink({ consultation, partnerLabel, className = '' }) {
  const waiting = useList('activeCalls').includes(consultation.id)
  if (!canJoinCall(consultation)) return null

  return (
    <Link to={`/ruang-video/${encodeURIComponent(consultation.id)}`} className={`call-link ${className}`}>
      {waiting && <span className="call-link-dot" />}
      {waiting ? `${partnerLabel} menunggu, gabung` : `Masuk ${consultation.method}`}
    </Link>
  )
}

export default CallLink
