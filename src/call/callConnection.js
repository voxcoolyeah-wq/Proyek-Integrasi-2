// Penghubung video call antara User dan Mitra (WebRTC).
//
// Gambar dan suara mengalir langsung antar-browser. API PHP (/calls/{id}) hanya
// dipakai untuk saling menemukan: tiap peserta mengirim kabar secara berkala
// ("poll") dan menerima signal dari lawan bicara.
//
// Tiga jalur media disiapkan sejak awal: mikrofon, kamera, dan layar. Menyalakan
// atau mematikan salah satunya cukup mengganti isi jalurnya (replaceTrack), jadi
// kedua browser tidak perlu berunding ulang di tengah sesi.

import { api } from '../api/client'

const MEDIA = [
  ['audio', 'audio'],
  ['camera', 'video'],
  ['screen', 'video'],
]
const TICK_MS = 250
const POLL_FAST_MS = 500 // saat sedang menyambungkan
const POLL_MS = 1000

const EMPTY_REMOTE = { audio: null, camera: null, screen: null }

// Timer di tab yang tidak terlihat diperlambat browser. Timer di Web Worker tidak.
function startTicker(onTick) {
  const url = URL.createObjectURL(
    new Blob([`setInterval(() => postMessage(0), ${TICK_MS})`], { type: 'text/javascript' })
  )
  const worker = new Worker(url)
  worker.onmessage = onTick
  return () => {
    worker.terminate()
    URL.revokeObjectURL(url)
  }
}

export class CallConnection {
  // isCaller: hanya satu pihak (Mitra) yang memulai, agar tidak saling mendahului.
  constructor({ consultationId, isCaller, onChange, onMessage }) {
    this.path = `calls/${encodeURIComponent(consultationId)}`
    this.isCaller = isCaller
    this.onChange = onChange
    this.onMessage = onMessage
    this.sessionId = crypto.randomUUID()
    this.tracks = { audio: null, camera: null, screen: null }
    this.status = { mic: false, cam: false, screen: false, hand: false }
    this.outbox = []
    this.after = 0
    this.pc = null
    this.peerSession = null
    this.closed = false
    this.busy = false
    this.snapshot = {
      phase: 'joining', // joining | waiting | connecting | connected | reconnecting | ended
      peer: null,
      remote: EMPTY_REMOTE,
      serverLost: false,
      failures: 0,
      endReason: '',
    }
  }

  update(changes) {
    this.snapshot = { ...this.snapshot, ...changes }
    if (!this.closed || changes.phase === 'ended') this.onChange(this.snapshot)
  }

  setStatus(status) {
    this.status = status
    this.lastPoll = 0 // segera kabari lawan bicara
  }

  setTracks(tracks) {
    this.tracks = tracks
    this.applyTracks()
  }

  applyTracks() {
    this.transceivers?.forEach((transceiver, index) => {
      const track = this.tracks[MEDIA[index][0]] || null
      if (transceiver.sender.track !== track) {
        transceiver.sender.replaceTrack(track).catch(() => {})
      }
    })
  }

  /* ---------- Kabar ke dan dari server ---------- */

  async join() {
    try {
      const data = await this.send('join')
      if (this.closed) {
        this.send('leave', { keepalive: true }).catch(() => {})
        return
      }
      this.iceServers = data.iceServers
      this.lastMessageId = data.lastMessageId
      this.update({ phase: 'waiting' })
      await this.receive(data)
      this.lastPoll = Date.now()
      if (!this.closed) this.stopTicker = startTicker(() => this.tick())
    } catch (error) {
      this.end(
        error.status === 404
          ? 'Backend belum memuat fitur video call. Salin ulang isi folder backend ke C:\\xampp\\htdocs\\calmmind-api.'
          : error.message
      )
    }
  }

  send(action, { keepalive, ...body } = {}) {
    return api(this.path, {
      method: 'POST',
      keepalive,
      body: { action, sessionId: this.sessionId, state: this.status, ...body },
    })
  }

  async tick() {
    if (this.busy || this.closed) return
    const wait = this.snapshot.phase === 'connecting' ? POLL_FAST_MS : POLL_MS
    if (!this.outbox.length && Date.now() - this.lastPoll < wait) return

    this.busy = true
    this.lastPoll = Date.now()
    const signals = this.outbox.splice(0, 100)
    try {
      const data = await this.send('poll', { after: this.after, signals })
      if (this.closed) return
      if (data.replaced) {
        this.end('Sesi ini dibuka di tab atau perangkat lain dengan akunmu.')
        return
      }
      if (this.snapshot.serverLost) this.update({ serverLost: false })
      await this.receive(data)
    } catch (error) {
      if (this.closed) return
      if (error.status >= 400 && error.status < 500) {
        this.end(error.message)
      } else {
        // Server sempat tidak terjangkau: signal dikirim lagi nanti.
        this.outbox.unshift(...signals)
        this.lastPoll = Date.now() + 1000
        this.update({ serverLost: true })
      }
    } finally {
      this.busy = false
    }
  }

  async receive({ peer, signals, lastMessageId }) {
    if (lastMessageId !== this.lastMessageId) {
      this.lastMessageId = lastMessageId
      this.onMessage?.()
    }

    // Tab yang tidak memberi kabar masih dianggap hadir selama gambarnya tersambung.
    const present = peer && (!peer.stale || this.pc?.connectionState === 'connected')
    if (!present) {
      if (this.peerSession) this.dropPeer()
      return
    }

    if (peer.sessionId !== this.peerSession) {
      this.dropPeer()
      this.peerSession = peer.sessionId
      this.update({ phase: 'connecting', failures: 0 })
      this.openPeer()
      if (this.isCaller) await this.offer()
    }
    if (JSON.stringify(peer.state) !== JSON.stringify(this.snapshot.peer)) {
      this.update({ peer: peer.state })
    }

    for (const signal of signals) {
      this.after = signal.id
      if (signal.from !== this.peerSession || !this.pc) continue
      try {
        await this.handleSignal(signal)
      } catch (error) {
        console.warn('[CalmMind] Signal video call diabaikan:', signal.type, error)
      }
    }
  }

  /* ---------- Sambungan antar-browser ---------- */

  openPeer() {
    const pc = new RTCPeerConnection({ iceServers: this.iceServers })
    this.pc = pc

    pc.onicecandidate = ({ candidate }) => {
      if (candidate && this.pc === pc) this.queue('candidate', candidate.toJSON())
    }
    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return
      if (pc.connectionState === 'connected') {
        this.update({ phase: 'connected', failures: 0 })
      } else if (pc.connectionState === 'disconnected') {
        this.update({ phase: 'reconnecting' })
      } else if (pc.connectionState === 'failed') {
        this.update({ phase: 'reconnecting', failures: this.snapshot.failures + 1 })
        if (this.isCaller) this.offer({ iceRestart: true }).catch(() => {})
      }
    }

    if (this.isCaller) {
      MEDIA.forEach(([, kind]) => pc.addTransceiver(kind, { direction: 'sendrecv' }))
      this.useTransceivers()
    }
  }

  useTransceivers() {
    this.transceivers = this.pc.getTransceivers()
    this.applyTracks()
    const remote = {}
    MEDIA.forEach(([name], index) => {
      remote[name] = this.transceivers[index]?.receiver.track || null
    })
    this.update({ remote })
  }

  async offer(options) {
    const pc = this.pc
    await pc.setLocalDescription(await pc.createOffer(options))
    if (this.pc === pc) this.queue('offer', pc.localDescription.toJSON())
  }

  async handleSignal({ type, payload }) {
    const pc = this.pc
    if (type === 'candidate') {
      await pc.addIceCandidate(payload)
    } else if (type === 'answer') {
      await pc.setRemoteDescription(payload)
    } else if (type === 'offer') {
      await pc.setRemoteDescription(payload)
      if (!this.transceivers) {
        pc.getTransceivers().forEach((transceiver) => {
          transceiver.direction = 'sendrecv'
        })
        this.useTransceivers()
      }
      await pc.setLocalDescription(await pc.createAnswer())
      if (this.pc === pc) this.queue('answer', pc.localDescription.toJSON())
    }
  }

  queue(type, payload) {
    this.outbox.push({ to: this.peerSession, type, payload })
  }

  dropPeer() {
    this.pc?.close()
    this.pc = null
    this.transceivers = null
    this.peerSession = null
    this.outbox = []
    this.update({ phase: 'waiting', peer: null, remote: EMPTY_REMOTE, failures: 0 })
  }

  /* ---------- Keluar ---------- */

  close() {
    if (this.closed) return
    this.closed = true
    this.stopTicker?.()
    this.pc?.close()
    this.pc = null
  }

  leave() {
    if (this.closed) return
    this.close()
    this.send('leave', { keepalive: true }).catch(() => {})
  }

  end(reason) {
    this.close()
    this.update({ phase: 'ended', peer: null, remote: EMPTY_REMOTE, endReason: reason })
  }
}
