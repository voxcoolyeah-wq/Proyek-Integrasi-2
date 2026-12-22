import { useEffect, useRef } from 'react'
import CallIcon from './CallIcons'
import { useSpeaking } from './useSpeaking'
import { getInitials } from '../utils/calmmindData'

// Suara lawan bicara diputar terpisah dari gambar agar tidak terputus saat tata letak berubah.
export function CallAudio({ track }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.srcObject = track ? new MediaStream([track]) : null
  }, [track])
  return <audio ref={ref} autoPlay />
}

export function TrackVideo({ track, mirrored = false, contain = false }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.srcObject = new MediaStream([track])
  }, [track])
  return (
    <video
      ref={ref}
      className={`${mirrored ? 'mirrored' : ''} ${contain ? 'contain' : ''}`}
      autoPlay
      playsInline
      muted
    />
  )
}

// Kotak satu peserta: gambar kamera, atau inisial bila kamera mati.
function CallTile({ name, label, videoTrack, audioTrack, micOn, hand, mirrored, className = '', children }) {
  const speaking = useSpeaking(audioTrack, micOn)

  return (
    <div className={`call-tile ${speaking ? 'speaking' : ''} ${className}`}>
      {videoTrack ? (
        <TrackVideo track={videoTrack} mirrored={mirrored} />
      ) : (
        <div className="call-avatar">{getInitials(name)}</div>
      )}
      {hand && <span className="call-hand" role="status">✋ Mengangkat tangan</span>}
      <span className="call-name">
        {!micOn && <span className="call-muted" title="Mikrofon mati"><CallIcon name="micOff" /></span>}
        {label || name}
      </span>
      {children}
    </div>
  )
}

export default CallTile
