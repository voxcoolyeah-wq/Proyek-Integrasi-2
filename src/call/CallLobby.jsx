import { Link } from 'react-router-dom'
import CallDevices from './CallDevices'
import CallIcon from './CallIcons'
import CallTile from './CallTile'
import { useList } from '../api/useList'

// Ruang persiapan: cek kamera dan mikrofon sebelum bergabung.
function CallLobby({ consultation, schedule, me, partner, media, voice, backTo, onJoin }) {
  const partnerWaiting = useList('activeCalls').includes(consultation.id)

  return (
    <div className="call-lobby">
      <div className="call-lobby-preview">
        <CallTile
          name={me.name}
          label="Kamu"
          videoTrack={media.tracks.video}
          audioTrack={media.tracks.audio}
          micOn={media.micOn}
          mirrored
        >
          <div className="call-preview-controls">
            <button
              type="button"
              className={`call-control ${media.micOn ? '' : 'off'}`}
              onClick={media.toggleMic}
              aria-label={media.micOn ? 'Matikan mikrofon' : 'Nyalakan mikrofon'}
            >
              <CallIcon name={media.micOn ? 'mic' : 'micOff'} />
            </button>
            {!voice && <button
              type="button"
              className={`call-control ${media.camOn ? '' : 'off'}`}
              onClick={media.toggleCam}
              aria-label={media.camOn ? 'Matikan kamera' : 'Nyalakan kamera'}
            >
              <CallIcon name={media.camOn ? 'cam' : 'camOff'} />
            </button>}
          </div>
        </CallTile>
        <CallDevices media={media} voice={voice} />
      </div>

      <div className="call-lobby-info">
        <h1>Sesi dengan {partner.name}</h1>
        <p>{consultation.topic}</p>
        <p className="call-lobby-schedule">{schedule}</p>

        <p className={`call-presence ${partnerWaiting ? 'here' : ''}`} role="status">
          {partnerWaiting
            ? `${partner.name} sudah di ruang dan menunggumu.`
            : `${partner.name} belum masuk. Kamu bisa bergabung lebih dulu.`}
        </p>

        {[media.errors.audio, media.errors.video].filter(Boolean).map((message) => (
          <p key={message} className="call-warning" role="alert">{message}</p>
        ))}

        <button type="button" className="pm-btn pm-btn-primary pm-btn-block" onClick={onJoin}>
          {media.micOn || media.camOn ? 'Gabung sekarang' : voice ? 'Gabung tanpa mikrofon' : 'Gabung tanpa kamera dan mikrofon'}
        </button>
        <Link to={backTo} className="call-text-link">Kembali ke Konsultasi</Link>

        <p className="call-privacy">
          Hanya kamu dan {partner.name} yang bisa masuk. CalmMind tidak merekam {voice ? 'voice call' : 'video call'} ini.
        </p>
      </div>
    </div>
  )
}

export default CallLobby
