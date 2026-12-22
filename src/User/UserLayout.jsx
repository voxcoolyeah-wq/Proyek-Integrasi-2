import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import { authLink, isGuest } from '../api/guest'
import { homePath } from '../api/store'
import { useList } from '../api/useList'
import LoginPrompt from '../components/LoginPrompt'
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

// Pengunjung tanpa akun diarahkan ke halaman pengenalan Program Instansi.
const guestMenu = menuItems.map((item) =>
  item.path === '/program-instansi' ? { ...item, path: '/untuk-instansi' } : item
)

// guest: halaman boleh dilihat tanpa login. Tanpa itu, pengunjung diminta masuk dulu.
function UserLayout({ guest = false, children }) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const visiting = guest && isGuest()
  useList('subscriptions')
  const plan = getActiveSubscription(localStorage.getItem('calmmindUserEmail'))

  useEffect(() => {
    const isLoggedIn = localStorage.getItem('calmmindUserLoggedIn')
    const role = localStorage.getItem('calmmindUserRole')

    if (role && role !== 'user') navigate(homePath(role), { replace: true })
    else if (isLoggedIn !== 'true' && !visiting) {
      navigate(authLink('/login', pathname + search), { replace: true })
    }
  }, [navigate, pathname, search, visiting])

  if (visiting) {
    return (
      <AppShell role="user" menu={guestMenu} loginPath={authLink('/login', pathname + search)}>
        {children}
        <LoginPrompt />
      </AppShell>
    )
  }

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
