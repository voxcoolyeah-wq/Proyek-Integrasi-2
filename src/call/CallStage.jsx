import { useEffect, useRef, useState } from 'react'
import CallDevices from './CallDevices'
import CallIcon from './CallIcons'
import CallTile, { CallAudio, TrackVideo } from './CallTile'
import { canShareScreen } from './useLocalMedia'
import { ChatThread } from '../components/ConsultationChat'
import { useList } from '../api/useList'

function useDuration(running) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!running) return undefined
    const startedAt = Date.now()
    const timer = window.setInterval(
      () => setSeconds(Math.floor((Date.now() - startedAt) / 1000)),
      1000
    )
    return () => window.clearInterval(timer)
  }, [running])
  const pad = (value) => String(value).padStart(2, '0')
  const hours = Math.floor(seconds / 3600)
  const clock = `${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
  return hours ? `${hours}:${clock}` : clock
}

function Control({ icon, label, onClick, off, active, badge, className = '', ...rest }) {
  return (
    <button
      type="button"
      className={`call-control ${off ? 'off' : ''} ${active ? 'active' : ''} ${className}`}
      onClick={onClick}
      aria-label={label}
      title={label}
      {...rest}
    >
      <CallIcon name={icon} />
      {badge > 0 && <span className="call-badge">{badge}</span>}
    </button>
  )
}

function connectionText(call, partnerName) {
  if (call.serverLost) return 'Server CalmMind tidak terjangkau. Mencoba lagi...'
  if (call.failures >= 2) {
    return 'Belum bisa tersambung. Jaringan ini mungkin memblokir panggilan. Coba pindah Wi-Fi atau pakai data seluler.'
  }
  if (call.phase === 'connecting') return `Menyambungkan dengan ${partnerName}...`
  if (call.phase === 'reconnecting') return 'Sambungan terputus. Menyambungkan kembali...'
  return ''
}

// Tampilan selama video call berlangsung.
function CallStage({ consultation, role, me, partner, media, voice, call, hand, onToggleHand, onLeave }) {
  const [panel, setPanel] = useState('') // '' | chat | settings
  const [layout, setLayout] = useState('focus') // focus | grid
  const [fullscreen, setFullscreen] = useState(false)
  const rootRef = useRef(null)

  const { peer, remote } = call
  const [everConnected, setEverConnected] = useState(false)
  if (call.phase === 'connected' && !everConnected) setEverConnected(true)
  const duration = useDuration(everConnected)

  const received = useList('chats').filter(
    (message) => String(message.consultationId) === String(consultation.id) && message.from !== role
  ).length
  const [seen, setSeen] = useState(received)
  if (seen > received || (panel === 'chat' && seen !== received)) setSeen(received)

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else rootRef.current.requestFullscreen?.().catch(() => {})
  }

  const togglePanel = (name) => setPanel(panel === name ? '' : name)

  const remoteScreen = peer?.screen ? remote.screen : null
  const presenting = Boolean(remoteScreen) || media.screenOn
  const notice = connectionText(call, partner.name)
  const mediaErrors = [media.errors.audio, media.errors.video].filter(Boolean)

  const selfTile = (
    <CallTile
      key="self"
      className="self"
      name={me.name}
      label="Kamu"
      videoTrack={media.tracks.video}
      audioTrack={media.tracks.audio}
      micOn={media.micOn}
      hand={hand}
      mirrored
    />
  )

  const partnerTile = peer ? (
    <CallTile
      key="partner"
      className="partner"
      name={partner.name}
      videoTrack={peer.cam ? remote.camera : null}
      audioTrack={remote.audio}
      micOn={peer.mic}
      hand={peer.hand}
    />
  ) : (
    <div key="partner" className="call-tile partner call-waiting" role="status">
      <div className="call-avatar">{partner.initials}</div>
      <strong>{call.phase === 'joining' ? 'Masuk ke ruang...' : `Menunggu ${partner.name}`}</strong>
      {call.phase === 'waiting' && (
        <span>
          {everConnected
            ? `${partner.name} keluar dari ruang. Kamu tetap di sini bila sesi belum selesai.`
            : 'Ruang tersambung otomatis begitu peserta lain masuk.'}
        </span>
      )}
    </div>
  )

  return (
    <div className={`call-stage ${panel ? 'with-panel' : ''}`} ref={rootRef}>
      <CallAudio track={remote.audio} />

      <header className="call-top">
        <div>
          <strong>Ruang Konsultasi</strong>
          <span>{partner.name}, {consultation.topic}</span>
          {peer && <span className="call-active">SESI BERLANGSUNG</span>}
        </div>
        {everConnected && <span className="call-timer" aria-label="Lama sesi">{duration}</span>}
      </header>

      <div className="call-main">
        {notice && <p className="call-notice" role="status">{notice}</p>}

        <div className={`call-tiles ${presenting ? 'presenting' : layout}`}>
          {presenting && (
            <div className="call-tile call-shared">
              {remoteScreen ? (
                <>
                  <TrackVideo track={remoteScreen} contain />
                  <span className="call-name">Layar {partner.name}</span>
                </>
              ) : (
                <div className="call-sharing">
                  <CallIcon name="screen" />
                  <strong>Kamu sedang membagikan layar</strong>
                  <span>{partner.name} bisa melihat layar yang kamu pilih.</span>
                  <button type="button" className="pm-btn pm-btn-ghost" onClick={media.toggleScreen}>
                    Berhenti berbagi
                  </button>
                </div>
              )}
            </div>
          )}
          {partnerTile}
          {selfTile}
        </div>
      </div>

      {panel && (
        <aside className="call-panel" aria-label={panel === 'chat' ? 'Chat sesi' : 'Pengaturan'}>
          <div className="call-panel-head">
            <strong>{panel === 'chat' ? 'Chat sesi' : voice ? 'Mikrofon' : 'Kamera dan mikrofon'}</strong>
            <button type="button" onClick={() => setPanel('')} aria-label="Tutup panel">×</button>
          </div>
          {panel === 'chat' ? (
            <ChatThread consultation={consultation} role={role} senderName={me.name} />
          ) : (
            <div className="call-panel-body">
              <CallDevices media={media} voice={voice} />
              {mediaErrors.map((message) => (
                <p key={message} className="call-warning" role="alert">{message}</p>
              ))}
            </div>
          )}
        </aside>
      )}

      <footer className="call-controls">
        <Control
          icon={media.micOn ? 'mic' : 'micOff'}
          label={media.micOn ? 'Matikan mikrofon' : 'Nyalakan mikrofon'}
          off={!media.micOn}
          onClick={media.toggleMic}
        />
        {!voice && <Control
          icon={media.camOn ? 'cam' : 'camOff'}
          label={media.camOn ? 'Matikan kamera' : 'Nyalakan kamera'}
          off={!media.camOn}
          onClick={media.toggleCam}
        />}
        {!voice && canShareScreen && (
          <Control
            icon="screen"
            label={media.screenOn ? 'Berhenti berbagi layar' : 'Bagikan layar'}
            active={media.screenOn}
            onClick={media.toggleScreen}
          />
        )}
        <Control
          icon="hand"
          label={hand ? 'Turunkan tangan' : 'Angkat tangan'}
          active={hand}
          onClick={onToggleHand}
        />
        <Control
          icon="chat"
          label="Chat"
          active={panel === 'chat'}
          badge={received - seen}
          onClick={() => togglePanel('chat')}
        />
        <Control
          icon="layout"
          label={layout === 'focus' ? 'Tampilkan sama besar' : 'Fokus ke lawan bicara'}
          className="wide-only"
          active={layout === 'grid'}
          disabled={presenting}
          onClick={() => setLayout(layout === 'focus' ? 'grid' : 'focus')}
        />
        <Control
          icon="full"
          label={fullscreen ? 'Keluar dari layar penuh' : 'Layar penuh'}
          className="wide-only"
          active={fullscreen}
          onClick={toggleFullscreen}
        />
        <Control
          icon="settings"
          label={voice ? 'Pilih mikrofon' : 'Pilih kamera dan mikrofon'}
          active={panel === 'settings'}
          onClick={() => togglePanel('settings')}
        />
        <Control icon="leave" label={`Keluar dari ${voice ? 'voice call' : 'video call'}`} className="leave" onClick={onLeave} />
      </footer>

      {mediaErrors.length > 0 && panel !== 'settings' && (
        <p className="call-warning call-toast" role="alert">{mediaErrors.join(' ')}</p>
      )}
    </div>
  )
}

export default CallStage
