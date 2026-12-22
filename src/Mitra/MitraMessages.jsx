import { useState } from 'react'
import { Link } from 'react-router-dom'
import MitraLayout from './MitraLayout'
import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import { ChatThread } from '../components/ConsultationChat'
import CallLink from '../call/CallLink'
import { useList, useRefresh } from '../api/useList'

const FILTERS = ['Semua', 'Aktif', 'Belum Dibalas']

const formatTime = (value) => {
  const date = new Date(value)
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

// Semua percakapan dengan klien. Pesan hanya bisa dikirim selama sesi dikonfirmasi.
function MitraMessages() {
  const consultations = useList('consultations')
  const chats = useList('chats')
  useRefresh('consultations,chats')
  const [filter, setFilter] = useState('Semua')
  const [selectedId, setSelectedId] = useState(null)

  const threads = consultations
    .map((consultation) => {
      const last = chats
        .filter((message) => String(message.consultationId) === String(consultation.id))
        .reduce((latest, message) => (!latest || message.at > latest.at ? message : latest), null)
      return { consultation, last, active: consultation.status === 'Dikonfirmasi' }
    })
    .filter((item) => item.last || item.active)
    .filter((item) =>
      filter === 'Semua' || (filter === 'Aktif' ? item.active : item.active && item.last?.from === 'user'))
    .sort((a, b) => (b.last?.at || '').localeCompare(a.last?.at || ''))

  const selected = consultations.find((item) => item.id === selectedId)

  return (
    <MitraLayout>
      <div className={`m-chat ${selected ? 'open' : ''}`}>
        <section className="ui-card m-chat-list">
          <header>
            <h1>Pesan</h1>
            <div className="ui-pills">
              {FILTERS.map((item) => (
                <button key={item} type="button" className={`ui-pill ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)}>{item}</button>
              ))}
            </div>
          </header>
          {threads.length === 0 && <p className="ui-text m-chat-none">Belum ada percakapan. Percakapan muncul setelah kamu menerima konsultasi.</p>}
          {threads.map(({ consultation, last }) => (
            <button
              key={consultation.id}
              type="button"
              className={consultation.id === selectedId ? 'm-chat-item active' : 'm-chat-item'}
              onClick={() => setSelectedId(consultation.id)}
            >
              <Avatar name={consultation.userName} size={44} />
              <span>
                <strong>{consultation.userName}</strong>
                <small>{last ? `${last.from === 'mitra' ? 'Anda: ' : ''}${last.text}` : consultation.topic}</small>
              </span>
              {last && <time>{formatTime(last.at)}</time>}
            </button>
          ))}
        </section>

        <section className="ui-card m-chat-room">
          {selected ? (
            <>
              <header>
                <button type="button" className="m-chat-back" onClick={() => setSelectedId(null)} aria-label="Kembali ke daftar pesan"><Icon name="arrowLeft" size={24} /></button>
                <Avatar name={selected.userName} size={46} />
                <div><strong>{selected.userName}</strong><small>{selected.topic}, sesi {selected.method} ({selected.status.toLowerCase()})</small></div>
                <CallLink consultation={selected} partnerLabel="Klien" className="pm-btn pm-btn-primary pm-btn-sm" />
                <Link to="/mitra/konsultasi" className="m-chat-back shown" aria-label="Buka halaman Konsultasi" title="Halaman Konsultasi"><Icon name="info" size={24} /></Link>
              </header>
              <ChatThread key={selected.id} consultation={selected} role="mitra" senderName={localStorage.getItem('calmmindUserName') || 'Konselor'} />
            </>
          ) : (
            <div className="m-chat-empty"><Icon name="message" size={48} /><p>Pilih percakapan untuk membaca pesan klien.</p></div>
          )}
        </section>
      </div>
    </MitraLayout>
  )
}

export default MitraMessages
