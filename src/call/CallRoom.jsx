import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import '../styles/Premium.css'
import './CallRoom.css'
import { CallConnection } from './callConnection'
import { useLocalMedia } from './useLocalMedia'
import CallLobby from './CallLobby'
import CallStage from './CallStage'
import CalmMindLogo from '../components/CalmMindLogo'
import { getCurrentUser, refreshLists } from '../api/store'
import { useList } from '../api/useList'
import { VOICE_METHOD, canJoinCall, getInitials, isCallMethod } from '../utils/calmmindData'

const formatSchedule = ({ date, time }) =>
  `${new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}, ${time} WIB`

const JOINING = { phase: 'joining', peer: null, remote: {}, serverLost: false, failures: 0, endReason: '' }

function CallMessage({ title, children }) {
  return (
    <main className="call-room call-message">
      <CalmMindLogo size={40} />
      <h1>{title}</h1>
      {children}
    </main>
  )
}

function closedReason(consultation) {
  if (!consultation) return 'Konsultasi ini tidak ditemukan di akunmu.'
  if (!isCallMethod(consultation.method)) return 'Konsultasi ini tidak memakai panggilan.'
  if (consultation.status === 'Menunggu Konfirmasi') {
    return 'Ruang panggilan dibuka setelah konselor mengonfirmasi sesi.'
  }
  return 'Sesi konsultasi ini sudah ditutup.'
}

function CallSession({ consultation, role, backTo }) {
  const voice = consultation.method === VOICE_METHOD
  const callName = voice ? 'voice call' : 'video call'
  const media = useLocalMedia({ voice })
  const { start, stopAll } = media
  const [stage, setStage] = useState('lobby') // lobby | call | left
  const [call, setCall] = useState(JOINING)
  const [hand, setHand] = useState(false)
  const connection = useRef(null)

  const partnerName = role === 'mitra' ? consultation.userName : consultation.counselorName
  const me = { name: getCurrentUser().name }
  const partner = { name: partnerName, initials: getInitials(partnerName) }

  // Kamera dan mikrofon dinyalakan di ruang persiapan.
  useEffect(() => {
    start()
  }, [start])

  // Keluar dari ruang saat halaman ditinggalkan atau tab ditutup.
  useEffect(() => {
    const leave = () => connection.current?.leave()
    window.addEventListener('pagehide', leave)
    return () => {
      window.removeEventListener('pagehide', leave)
      leave()
    }
  }, [])

  const { tracks, micOn, camOn, screenOn } = media
  useEffect(() => {
    connection.current?.setTracks({ audio: tracks.audio, camera: tracks.video, screen: tracks.screen })
  }, [tracks, stage])
  useEffect(() => {
    connection.current?.setStatus({ mic: micOn, cam: camOn, screen: screenOn, hand })
  }, [micOn, camOn, screenOn, hand, stage])

  const join = () => {
    const next = new CallConnection({
      consultationId: consultation.id,
      isCaller: role === 'mitra',
      onChange: (snapshot) => {
        setCall(snapshot)
        if (snapshot.phase === 'ended') stopAll()
      },
      onMessage: () => refreshLists(['chats']),
    })
    connection.current = next
    next.setTracks({ audio: tracks.audio, camera: tracks.video, screen: tracks.screen })
    next.setStatus({ mic: micOn, cam: camOn, screen: screenOn, hand: false })
    setCall(JOINING)
    setHand(false)
    setStage('call')
    next.join()
  }

  const leave = () => {
    connection.current?.leave()
    connection.current = null
    stopAll()
    setStage('left')
  }

  const backToLobby = () => {
    connection.current = null
    setStage('lobby')
    start()
  }

  if (stage === 'left' || (stage === 'call' && call.phase === 'ended')) {
    return (
      <CallMessage title={stage === 'left' ? `Kamu keluar dari ${callName}` : 'Panggilan berakhir'}>
        <p>
          {stage === 'left'
            ? `Sesi dengan ${partnerName} masih bisa dimasuki lagi selama belum ditandai selesai.`
            : call.endReason}
        </p>
        <div className="call-message-actions">
          <button type="button" className="pm-btn pm-btn-ghost" onClick={backToLobby}>Masuk lagi</button>
          <Link to={backTo} className="pm-btn pm-btn-primary">Kembali ke Konsultasi</Link>
        </div>
      </CallMessage>
    )
  }

  return (
    <main className="call-room">
      {stage === 'lobby' ? (
        <CallLobby
          consultation={consultation}
          schedule={formatSchedule(consultation)}
          me={me}
          partner={partner}
          media={media}
          voice={voice}
          backTo={backTo}
          onJoin={join}
        />
      ) : (
        <CallStage
          consultation={consultation}
          role={role}
          me={me}
          partner={partner}
          media={media}
          voice={voice}
          call={call}
          hand={hand}
          onToggleHand={() => setHand(!hand)}
          onLeave={leave}
        />
      )}
    </main>
  )
}

// Halaman /ruang-video/{idKonsultasi} untuk User dan Mitra.
function CallRoom() {
  const { consultationId } = useParams()
  const consultations = useList('consultations')
  const role = getCurrentUser()?.role
  const consultation = consultations.find((item) => String(item.id) === consultationId)
  // Sesi yang sudah terbuka tidak ditutup paksa dari sini; server yang memberi tahu alasannya.
  const [opened, setOpened] = useState(false)
  if (!opened && canJoinCall(consultation)) setOpened(true)

  if (role !== 'user' && role !== 'mitra') return <Navigate to="/login" replace />
  const backTo = role === 'mitra' ? '/mitra/konsultasi' : '/konsultasi?tab=history'

  if (!consultation || !opened) {
    return (
      <CallMessage title="Ruang panggilan belum bisa dibuka">
        <p>{closedReason(consultation)}</p>
        <div className="call-message-actions">
          <Link to={backTo} className="pm-btn pm-btn-primary">Kembali ke Konsultasi</Link>
        </div>
      </CallMessage>
    )
  }

  return <CallSession key={consultation.id} consultation={consultation} role={role} backTo={backTo} />
}

export default CallRoom
