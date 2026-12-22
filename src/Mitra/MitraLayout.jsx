import { useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import { useList } from '../api/useList'
import './Mitra.css'

const menuItems = [
  { path: '/mitra/dashboard', icon: 'home', label: 'Dashboard' },
  { path: '/mitra/konsultasi', icon: 'doctor', label: 'Konsultasi' },
  { path: '/mitra/pesan', icon: 'message', label: 'Pesan' },
  { path: '/mitra/jadwal', icon: 'calendar', label: 'Jadwal Saya' },
  { path: '/mitra/artikel', icon: 'article', label: 'Artikel & Edukasi' },
  { path: '/mitra/keuangan', icon: 'wallet', label: 'Keuangan' },
  { path: '/mitra/profile', icon: 'settings', label: 'Pengaturan' },
]

function MitraLayout({ children }) {
  const navigate = useNavigate()
  const email = localStorage.getItem('calmmindUserEmail')
  const partner = useList('partners').find((item) => item.email === email)

  useEffect(() => {
    const isLoggedIn =
      localStorage.getItem('calmmindUserLoggedIn') === 'true'
    const role = localStorage.getItem('calmmindUserRole')

    if (!isLoggedIn || role !== 'mitra') {
      navigate('/login', { replace: true })
    }
  }, [navigate])

  return (
    <AppShell role="mitra" menu={menuItems} badge="Konselor" photo={partner?.photo} accountPath="/mitra/profile">
      {children || <Outlet />}
    </AppShell>
  )
}

export default MitraLayout
