import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import { useList } from '../api/useList'
import ReminderBell from '../reminders/ReminderBell'
import { getActiveSubscription } from '../utils/subscriptionData'

const menuItems = [
  { path: '/dashboard', icon: 'home', label: 'Beranda' },
  { path: '/konsultasi', icon: 'doctor', label: 'Konsultasi' },
  { path: '/konsultasi-khusus', icon: 'headset', label: 'Konsultasi Khusus' },
  { path: '/program-instansi', icon: 'briefcase', label: 'Program Instansi' },
  { path: '/self-assessment', icon: 'chart', label: 'Self Assessment' },
  { path: '/mood-tracker', icon: 'mood', label: 'Mood Tracker' },
  { path: '/community', icon: 'people', label: 'Komunitas' },
  { path: '/artikel', icon: 'article', label: 'Artikel Edukasi' },
  { path: '/berlangganan', icon: 'crown', label: 'Berlangganan', highlight: true },
]

function UserLayout({ children }) {
  const navigate = useNavigate()
  useList('subscriptions')
  const plan = getActiveSubscription(localStorage.getItem('calmmindUserEmail'))

  useEffect(() => {
    const isLoggedIn = localStorage.getItem('calmmindUserLoggedIn')
    const role = localStorage.getItem('calmmindUserRole')

    if (isLoggedIn !== 'true' || role !== 'user') {
      navigate('/login')
    }
  }, [navigate])

  return (
    <AppShell
      role="user"
      menu={menuItems}
      badge={plan ? plan.planName.replace(/^CalmMind\s+/i, '') : 'Member'}
      badgeGold={Boolean(plan)}
      accountPath="/profile"
      actions={<ReminderBell />}
    >
      {children}
    </AppShell>
  )
}

export default UserLayout
