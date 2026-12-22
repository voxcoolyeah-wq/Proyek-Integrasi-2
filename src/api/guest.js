// Pengunjung tanpa akun boleh melihat halaman User. Begitu mereka memakai fitur,
// requireLogin() membuka ajakan masuk (components/LoginPrompt.jsx).

import { getCurrentUser, homePath } from './store'

export const LOGIN_EVENT = 'calmmind:login'

export const isGuest = () => !getCurrentUser()

// true bila sudah masuk. reason melengkapi kalimat "Masuk atau daftar dulu untuk ...".
export function requireLogin(reason) {
  if (!isGuest()) return true
  window.dispatchEvent(new CustomEvent(LOGIN_EVENT, { detail: reason }))
  return false
}

// Alamat /login atau /register yang mengingat halaman asal.
export function authLink(path, next, role) {
  const params = new URLSearchParams()
  if (role === 'mitra') params.set('role', 'mitra')
  if (next) params.set('next', next)
  const query = params.toString()
  return query ? `${path}?${query}` : path
}

// Halaman asal dari alamat. Hanya alamat di dalam CalmMind yang diterima.
export function getNext(params) {
  const next = params.get('next') || ''
  return /^\/(?![/\\])/.test(next) ? next : ''
}

// Halaman setelah masuk: User kembali ke halaman asal, peran lain ke dashboardnya.
export const afterLogin = (role, next) => (role === 'user' && next ? next : homePath(role))
