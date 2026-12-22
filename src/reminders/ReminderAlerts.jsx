import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Reminders.css'
import { getCurrentUser, loadData, markRemindersRead } from '../api/store'
import { useList } from '../api/useList'
import { noticePermission, showNotice } from './browserNotice'

const HIDDEN_POLL_MS = 60000
const ALERT_MS = 10000

const shownKey = (user) => `calmmindRemindersShown:${user.id}`

function readShown(user) {
  try {
    return JSON.parse(localStorage.getItem(shownKey(user))) || []
  } catch {
    return []
  }
}

// Menampilkan pengingat baru satu kali, di semua halaman User: kartu di pojok
// layar, ditambah pemberitahuan sistem bila User mengizinkannya.
function ReminderAlerts() {
  const navigate = useNavigate()
  const reminders = useList('reminders')
  const [alert, setAlert] = useState(null)

  useEffect(() => {
    const user = getCurrentUser()
    if (user?.role !== 'user') {
      setAlert(null)
      return
    }

    const shown = readShown(user)
    const fresh = reminders.filter((item) => !item.read && !shown.includes(item.id))
    if (fresh.length === 0) return

    // Simpan hanya id yang masih berlaku agar daftarnya tidak terus bertambah.
    const current = reminders.map((item) => item.id)
    localStorage.setItem(
      shownKey(user),
      JSON.stringify([...shown.filter((id) => current.includes(id)), ...fresh.map((item) => item.id)])
    )

    setAlert({ reminder: fresh[0], others: fresh.length - 1 })
    fresh.forEach((item) =>
      showNotice(item, () => {
        markRemindersRead([item.id])
        navigate(item.link)
      })
    )
  }, [reminders, navigate])

  useEffect(() => {
    if (!alert) return undefined
    const timer = window.setTimeout(() => setAlert(null), ALERT_MS)
    return () => window.clearTimeout(timer)
  }, [alert])

  // Penyegaran biasa berhenti saat tab disembunyikan, padahal saat itulah
  // pemberitahuan sistem dibutuhkan.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden || noticePermission() !== 'granted') return
      if (getCurrentUser()?.role === 'user') loadData(['reminders']).catch(() => {})
    }, HIDDEN_POLL_MS)
    return () => window.clearInterval(timer)
  }, [])

  if (!alert) return null

  const { reminder, others } = alert
  const open = () => {
    setAlert(null)
    markRemindersRead([reminder.id])
    navigate(reminder.link)
  }

  return (
    <div className="reminder-alert" role="status">
      <button type="button" className="reminder-alert-body" onClick={open}>
        <strong>{reminder.title}</strong>
        <span>{reminder.message}</span>
        {others > 0 && <small>dan {others} pengingat lain di ikon lonceng</small>}
      </button>
      <button type="button" className="reminder-close" onClick={() => setAlert(null)} aria-label="Tutup pengingat">
        ×
      </button>
    </div>
  )
}

export default ReminderAlerts
