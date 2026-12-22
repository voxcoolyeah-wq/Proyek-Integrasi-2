import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Reminders.css'
import { markRemindersRead } from '../api/store'
import { useList } from '../api/useList'
import ReminderSettings from './ReminderSettings'

const icons = { consultation: '☏', mood: '♡', assessment: '☑', payment: '✦' }

// Lonceng pengingat di kepala halaman User beserta daftarnya.
function ReminderBell({ className = '' }) {
  const navigate = useNavigate()
  const reminders = useList('reminders')
  const [open, setOpen] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const boxRef = useRef(null)
  const unread = reminders.filter((item) => !item.read)

  useEffect(() => {
    if (!open) return undefined
    const closeOutside = (event) => {
      if (!boxRef.current?.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const toggle = () => {
    setOpen(!open)
    setShowSettings(false)
  }

  const openReminder = (reminder) => {
    if (!reminder.read) markRemindersRead([reminder.id])
    setOpen(false)
    navigate(reminder.link)
  }

  return (
    <div className={`reminder ${className}`} ref={boxRef}>
      <button
        type="button"
        className="reminder-bell"
        onClick={toggle}
        aria-expanded={open}
        aria-label={unread.length > 0 ? `Pengingat, ${unread.length} belum dibaca` : 'Pengingat'}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
          <path d="M10 20a2.2 2.2 0 0 0 4 0" />
        </svg>
        {unread.length > 0 && <span className="reminder-count">{unread.length > 9 ? '9+' : unread.length}</span>}
      </button>

      {open && (
        <section className="reminder-panel" aria-label="Daftar pengingat">
          <header>
            <h2>{showSettings ? 'Atur pengingat' : 'Pengingat'}</h2>
            <button type="button" className="reminder-text-button" onClick={() => setShowSettings(!showSettings)}>
              {showSettings ? 'Kembali' : 'Atur'}
            </button>
          </header>

          {showSettings ? (
            <ReminderSettings />
          ) : reminders.length === 0 ? (
            <p className="reminder-empty">
              Belum ada pengingat. Jadwal konsultasi dan ajakan mencatat mood akan muncul di sini.
            </p>
          ) : (
            <>
              <ul className="reminder-list">
                {reminders.map((reminder) => (
                  <li key={reminder.id}>
                    <button
                      type="button"
                      className={reminder.read ? 'reminder-item' : 'reminder-item unread'}
                      onClick={() => openReminder(reminder)}
                    >
                      <span className="reminder-icon" aria-hidden="true">{icons[reminder.type]}</span>
                      <span className="reminder-text">
                        <strong>{reminder.title}</strong>
                        <span>{reminder.message}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {unread.length > 0 && (
                <button
                  type="button"
                  className="reminder-text-button reminder-read-all"
                  onClick={() => markRemindersRead(unread.map((item) => item.id))}
                >
                  Tandai semua dibaca
                </button>
              )}
            </>
          )}
        </section>
      )}
    </div>
  )
}

export default ReminderBell
