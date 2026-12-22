import { useCallback, useEffect, useRef, useState } from 'react'

export const canUseMedia = Boolean(navigator.mediaDevices?.getUserMedia)
export const canShareScreen = Boolean(navigator.mediaDevices?.getDisplayMedia)

const LABELS = { audio: 'Mikrofon', video: 'Kamera' }

function explain(kind, error) {
  const label = LABELS[kind]
  if (!canUseMedia) {
    return 'Kamera dan mikrofon hanya bisa dipakai bila website dibuka lewat localhost atau HTTPS.'
  }
  if (error.name === 'NotAllowedError') {
    return `${label} belum diizinkan. Klik ikon di sebelah kiri alamat website, izinkan ${label.toLowerCase()}, lalu coba lagi.`
  }
  if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') {
    return `${label} tidak ditemukan di perangkat ini.`
  }
  if (error.name === 'NotReadableError' || error.name === 'AbortError') {
    return `${label} sedang dipakai aplikasi atau browser lain. Tutup dulu, lalu coba lagi.`
  }
  return `${label} tidak bisa dinyalakan.`
}

const constraintsFor = (kind, deviceId) => {
  const device = deviceId ? { deviceId: { exact: deviceId } } : {}
  return kind === 'audio'
    ? { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...device } }
    : { video: { width: { ideal: 1280 }, height: { ideal: 720 }, ...device } }
}

// Kamera, mikrofon, dan layar milik pengguna sendiri.
// Kamera benar-benar dimatikan (lampunya padam) saat tombol kamera dinonaktifkan.
// voice: panggilan suara, kamera tidak pernah dibuka.
export function useLocalMedia({ voice = false } = {}) {
  const [tracks, setTracks] = useState({ audio: null, video: null, screen: null })
  const [micOn, setMicOn] = useState(true)
  const [errors, setErrors] = useState({ audio: '', video: '' })
  const [devices, setDevices] = useState([])
  const [selected, setSelected] = useState({ audio: '', video: '' })
  const live = useRef({ audio: null, video: null, screen: null })
  // Nomor permintaan terakhir per jenis: jawaban yang sudah usang dibuang.
  const requests = useRef({ audio: 0, video: 0, screen: 0 })
  const mounted = useRef(false)

  const put = useCallback((kind, track) => {
    const old = live.current[kind]
    if (old && old !== track) old.stop()
    live.current[kind] = track
    if (track) {
      // Perangkat dicabut, atau pengguna menekan "Berhenti berbagi" milik browser.
      track.onended = () => {
        if (live.current[kind] !== track) return
        live.current[kind] = null
        setTracks({ ...live.current })
      }
    }
    setTracks({ ...live.current })
  }, [])

  const refreshDevices = useCallback(async () => {
    if (!canUseMedia) return
    const list = await navigator.mediaDevices.enumerateDevices().catch(() => [])
    setDevices(list.filter((item) => item.deviceId && item.kind !== 'audiooutput'))
  }, [])

  const open = useCallback(
    async (kind, deviceId) => {
      if (!mounted.current) return
      const request = ++requests.current[kind]
      setErrors((current) => ({ ...current, [kind]: '' }))
      try {
        if (!canUseMedia) throw new Error('unavailable')
        // Sebagian kamera tidak bisa dibuka dua kali, jadi yang lama dilepas dulu.
        put(kind, null)
        const stream = await navigator.mediaDevices.getUserMedia(constraintsFor(kind, deviceId))
        const [track] = stream.getTracks()
        if (request !== requests.current[kind]) {
          track.stop()
          return
        }
        put(kind, track)
        setSelected((current) => ({ ...current, [kind]: track.getSettings().deviceId || '' }))
        refreshDevices()
      } catch (error) {
        if (request === requests.current[kind]) {
          setErrors((current) => ({ ...current, [kind]: explain(kind, error) }))
        }
      }
    },
    [put, refreshDevices]
  )

  const stop = useCallback(
    (kind) => {
      requests.current[kind] += 1
      put(kind, null)
    },
    [put]
  )

  const stopAll = useCallback(() => {
    stop('audio')
    stop('video')
    stop('screen')
  }, [stop])

  const start = useCallback(async () => {
    await open('audio')
    if (!voice) await open('video')
  }, [open, voice])

  useEffect(() => {
    mounted.current = true
    navigator.mediaDevices?.addEventListener?.('devicechange', refreshDevices)
    return () => {
      mounted.current = false
      navigator.mediaDevices?.removeEventListener?.('devicechange', refreshDevices)
      stopAll()
    }
  }, [refreshDevices, stopAll])

  // Mikrofon cukup dibisukan agar bisa menyala lagi seketika.
  const audioTrack = tracks.audio
  useEffect(() => {
    if (live.current.audio) live.current.audio.enabled = micOn
  }, [audioTrack, micOn])

  const toggleMic = () => {
    if (audioTrack) {
      setMicOn(!micOn)
    } else {
      setMicOn(true)
      open('audio', selected.audio)
    }
  }

  const toggleCam = () => {
    if (tracks.video) stop('video')
    else open('video', selected.video)
  }

  const toggleScreen = async () => {
    if (tracks.screen) {
      stop('screen')
      return
    }
    const request = ++requests.current.screen
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      const [track] = stream.getVideoTracks()
      if (request !== requests.current.screen) {
        track.stop()
        return
      }
      track.contentHint = 'detail' // utamakan teks yang tajam
      put('screen', track)
    } catch {
      // Pengguna menutup jendela pilihan layar.
    }
  }

  return {
    tracks,
    micOn: Boolean(audioTrack) && micOn,
    camOn: Boolean(tracks.video),
    screenOn: Boolean(tracks.screen),
    errors,
    devices,
    selected,
    start,
    stopAll,
    toggleMic,
    toggleCam,
    toggleScreen,
    selectDevice: (kind, deviceId) => open(kind, deviceId),
  }
}
