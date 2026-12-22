import './Cards.css'
import { getInitials } from '../utils/calmmindData'

// Foto bila ada, selain itu inisial nama. shape: 'circle' atau 'square'.
function Avatar({ name = '', photo = '', size = 56, shape = 'circle' }) {
  return (
    <span
      className={`cm-avatar ${shape}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.34) }}
      aria-hidden="true"
    >
      {photo ? <img src={photo} alt="" /> : getInitials(name) || 'CM'}
    </span>
  )
}

export default Avatar
