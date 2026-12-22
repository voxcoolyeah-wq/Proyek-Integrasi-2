import { useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from './Avatar'
import BookingModal from './BookingModal'
import ConsultationChat from './ConsultationChat'
import Icon from './Icon'
import PackageSessions from './PackageSessions'
import CallLink from '../call/CallLink'
import { refreshLists, updateItem } from '../api/store'
import { useList } from '../api/useList'
import { getActiveCounselors, getSessionLabel } from '../utils/calmmindData'
import { formatRupiah } from '../utils/subscriptionData'
import './Consultation.css'

const formatDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

const FILTERS = {
  Semua: () => true,
  Berjalan: (item) => ['Menunggu Konfirmasi', 'Dikonfirmasi'].includes(item.status),
  Selesai: (item) => item.status === 'Selesai',
  Batal: (item) => ['Dibatalkan', 'Ditolak'].includes(item.status),
}

// Riwayat konsultasi User, dipakai di halaman Konsultasi dan Pengaturan Profil.
function ConsultationHistory() {
  const consultations = useList('consultations')
  const counselors = getActiveCounselors(useList('partners'))
  const [filter, setFilter] = useState('Semua')
  const [editing, setEditing] = useState(null)
  const [chat, setChat] = useState(null)
  const shown = consultations.filter(FILTERS[filter])
  const counselorOf = (item) =>
    counselors.find((counselor) => counselor.email === item.counselorEmail) || {
      email: item.counselorEmail, name: item.counselorName, availableDays: [],
    }

  const saveEdit = async (form) => {
    const { date, time, description, method, topic } = form
    const changes = editing.category === 'Khusus' ? { date, time, description } : { date, time, description, method, topic }
    if (!(await updateItem('consultations', editing.id, changes))) return 'Perubahan belum tersimpan. Coba lagi.'
    setEditing(null)
    refreshLists(['bookedSlots'])
    return ''
  }

  const cancel = async (item) => {
    const isPaid = item.paymentStatus === 'Lunas' && item.price > 0
    const confirmed = window.confirm(
      item.packageId
        ? 'Batalkan sesi ini? Jatah sesinya kembali ke paketmu dan bisa dijadwalkan ulang.'
        : isPaid
          ? 'Batalkan konsultasi ini? Dana yang sudah dibayar tidak kembali otomatis. Hubungi Admin untuk pengembalian dana.'
          : 'Apakah kamu yakin ingin membatalkan pengajuan konsultasi ini?'
    )
    // Server mengembalikan kuota langganan bila sesi ini memakai kuota.
    if (confirmed && (await updateItem('consultations', item.id, { status: 'Dibatalkan' }))) {
      refreshLists(['subscriptions', 'bookedSlots'])
    }
  }

  return (
    <div className="ui-stack">
      <PackageSessions />

      <div className="ui-pills">
        {Object.keys(FILTERS).map((name) => (
          <button key={name} type="button" className={`ui-pill ${filter === name ? 'active' : ''}`} onClick={() => setFilter(name)}>
            {name}
          </button>
        ))}
      </div>

      {shown.length === 0 && (
        <div className="ui-empty">
          <Icon name="calendar" size={32} />
          {consultations.length === 0 ? 'Belum ada konsultasi. Pengajuanmu akan muncul di sini.' : 'Tidak ada konsultasi pada bagian ini.'}
        </div>
      )}

      {shown.map((item) => (
        <article className="history-item" key={item.id}>
          <Avatar name={item.counselorName} photo={counselorOf(item).photo} size={76} shape="square" />
          <div className="history-info">
            <div className="history-tags">
              <span className="ui-tag">{item.category === 'Khusus' ? item.serviceName || 'Konsultasi Khusus' : item.specialty}</span>
              <span className={`status-tag ${item.status.toLowerCase().replaceAll(' ', '-')}`}>{item.status}</span>
            </div>
            <h3>{item.counselorName}</h3>
            <ul>
              <li><Icon name="calendar" size={18} />{formatDate(item.date)}, {item.time} WIB</li>
              <li><Icon name={item.method === 'Chat' ? 'comment' : item.method === 'Voice Call' ? 'phone' : 'video'} size={18} />{item.method}</li>
              <li><Icon name="bulb" size={18} />{item.topic}{item.packageSessions > 1 && `, ${getSessionLabel(item)}`}</li>
              <li><Icon name="wallet" size={18} />{formatRupiah(item.price)}{item.paymentStatus && `, ${item.paymentStatus}`}</li>
            </ul>
            {item.counselorNote && (
              <div className="pm-session-note"><strong>Catatan dari konselor</strong>{item.counselorNote}</div>
            )}
          </div>
          <div className="history-actions">
            <CallLink consultation={item} partnerLabel="Konselor" className="ui-button" />
            {item.method === 'Chat' && item.status === 'Dikonfirmasi' && (
              <button type="button" className="ui-button" onClick={() => setChat(item)}>Buka Chat</button>
            )}
            {item.status === 'Menunggu Konfirmasi' && (
              <>
                <button type="button" className="ui-button outline" onClick={() => setEditing(item)}>Ubah</button>
                <button type="button" className="ui-button outline danger" onClick={() => cancel(item)}>Batalkan</button>
              </>
            )}
            {item.price > 0 && item.paymentStatus === 'Lunas' && (
              <Link to={`/invoice/konsultasi/${encodeURIComponent(item.id)}`} className="ui-link">Invoice</Link>
            )}
          </div>
        </article>
      ))}

      {editing && (
        <BookingModal counselor={counselorOf(editing)} booking={editing} onSubmit={saveEdit} onClose={() => setEditing(null)} />
      )}
      {chat && (
        <ConsultationChat
          consultation={chat}
          role="user"
          senderName={localStorage.getItem('calmmindUserName') || 'Pengguna CalmMind'}
          partnerName={chat.counselorName}
          onClose={() => setChat(null)}
        />
      )}
    </div>
  )
}

export default ConsultationHistory
