import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import '../styles/Premium.css'
import { getChatMessages, sendChatMessage } from '../utils/subscriptionData'

const formatTime = (iso) =>
  new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

// Ruang chat sederhana antara User dan Mitra untuk satu sesi konsultasi.
// Pesan disimpan di database dan diperbarui otomatis setiap beberapa detik.
function ConsultationChat({ consultation, role, senderName, partnerName, onClose }) {
  const [messages, setMessages] = useState(() => getChatMessages(consultation.id))
  const [text, setText] = useState('')
  const bodyRef = useRef(null)

  const canChat = consultation.status === 'Dikonfirmasi'

  useEffect(() => {
    const sync = () => setMessages(getChatMessages(consultation.id))
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [consultation.id])

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight
    }
  }, [messages])

  const handleSend = (event) => {
    event.preventDefault()
    const message = text.trim()
    if (!message || !canChat) return

    const entry = sendChatMessage(consultation.id, {
      from: role,
      name: senderName,
      text: message.slice(0, 1000),
    })
    setMessages((current) => [...current, entry])
    setText('')
  }

  // Dirender ke body agar overlay tidak ikut animasi/transform konten halaman.
  return createPortal(
    <div className="pm-modal-overlay" onClick={onClose}>
      <div
        className="pm-modal chat-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Ruang chat dengan ${partnerName}`}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="pm-modal-close" onClick={onClose} aria-label="Tutup">
          ×
        </button>

        <div className="chat-header">
          <strong>{partnerName}</strong>
          <small>
            {consultation.serviceName || consultation.method} · {consultation.topic}
          </small>
        </div>

        <div className="chat-body" ref={bodyRef}>
          <div className="chat-system">
            Percakapan ini bersifat rahasia antara kamu dan {role === 'user' ? 'psikolog' : 'klien'}.
          </div>

          {messages.length === 0 && (
            <div className="chat-system">
              {canChat ? 'Belum ada pesan. Mulai sapa terlebih dahulu.' : 'Chat dibuka setelah sesi dikonfirmasi.'}
            </div>
          )}

          {messages.map((message) => (
            <div key={message.id} className={`chat-bubble ${message.from === role ? 'mine' : ''}`}>
              {message.text}
              <small>
                {message.from === role ? 'Kamu' : message.name} · {formatTime(message.at)}
              </small>
            </div>
          ))}
        </div>

        <form className="chat-form" onSubmit={handleSend}>
          <input
            type="text"
            placeholder={canChat ? 'Tulis pesan...' : 'Menunggu konfirmasi sesi'}
            value={text}
            onChange={(event) => setText(event.target.value)}
            disabled={!canChat}
            maxLength={1000}
            aria-label="Tulis pesan"
          />
          <button type="submit" className="pm-btn pm-btn-primary" disabled={!canChat || !text.trim()}>
            Kirim
          </button>
        </form>
      </div>
    </div>,
    document.body
  )
}

export default ConsultationChat
