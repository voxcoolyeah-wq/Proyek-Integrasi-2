import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import '../styles/Premium.css'
import { sendChatMessage } from '../utils/subscriptionData'
import { removeItem, updateItem } from '../api/store'
import { useList } from '../api/useList'

const formatTime = (iso) =>
  new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

// Isi percakapan satu sesi konsultasi: daftar pesan dan kolom tulis.
// Dipakai di jendela chat dan di dalam ruang video call.
// Pesan disimpan di database dan diperbarui otomatis setiap beberapa detik.
export function ChatThread({ consultation, role, senderName }) {
  const allMessages = useList('chats')
  // Pesan lama di atas, pesan terbaru di bawah.
  const messages = allMessages
    .filter((message) => String(message.consultationId) === String(consultation.id))
    .sort((a, b) => a.at.localeCompare(b.at) || String(a.id).localeCompare(String(b.id)))
  const lastMessageId = messages.at(-1)?.id
  const [editingId, setEditingId] = useState(null)
  const [text, setText] = useState('')
  const bodyRef = useRef(null)

  // Status terbaru, karena sesi bisa ditutup saat jendela chat masih terbuka.
  const current = useList('consultations').find(
    (item) => String(item.id) === String(consultation.id)
  )
  const canChat = (current || consultation).status === 'Dikonfirmasi'

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight
    }
  }, [lastMessageId])

  const handleSend = (event) => {
    event.preventDefault()
    const message = text.trim()
    if (!message || !canChat) return

    if (editingId) {
      updateItem('chats', editingId, { text: message.slice(0, 1000), edited: true })
      setEditingId(null)
    } else {
      sendChatMessage(consultation.id, {
        from: role,
        name: senderName,
        text: message.slice(0, 1000),
      })
    }
    setText('')
  }

  const startEdit = (message) => {
    setEditingId(message.id)
    setText(message.text)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setText('')
  }

  const handleDelete = (message) => {
    if (!window.confirm('Hapus pesan ini untuk semua peserta?')) return
    if (editingId === message.id) cancelEdit()
    removeItem('chats', message.id)
  }

  return (
    <>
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
              {message.edited ? ' · diubah' : ''}
            </small>
            {message.from === role && canChat && (
              <div className="chat-tools">
                <button type="button" className="pm-link-btn" onClick={() => startEdit(message)}>Ubah</button>
                {role !== 'user' && (
                  <button type="button" className="pm-link-btn" onClick={() => handleDelete(message)}>Hapus</button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {editingId && (
        <div className="chat-editing">
          Mengubah pesan
          <button type="button" className="pm-link-btn" onClick={cancelEdit}>Batal</button>
        </div>
      )}

      <form className="chat-form" onSubmit={handleSend}>
        <input
          type="text"
          placeholder={canChat ? 'Tulis pesan...' : 'Chat hanya terbuka saat sesi dikonfirmasi'}
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={!canChat}
          maxLength={1000}
          aria-label="Tulis pesan"
        />
        <button type="submit" className="pm-btn pm-btn-primary" disabled={!canChat || !text.trim()}>
          {editingId ? 'Simpan' : 'Kirim'}
        </button>
      </form>
    </>
  )
}

// Jendela chat antara User dan Mitra untuk satu sesi konsultasi.
function ConsultationChat({ consultation, role, senderName, partnerName, onClose }) {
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

        <ChatThread consultation={consultation} role={role} senderName={senderName} />
      </div>
    </div>,
    document.body
  )
}

export default ConsultationChat
