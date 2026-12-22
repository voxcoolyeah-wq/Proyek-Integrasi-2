// Penyimpanan data CalmMind di memori browser yang tersambung ke database.
//
// Cara kerja:
// 1. Saat aplikasi dibuka (dan setelah login), loadData() mengambil semua data
//    yang boleh dilihat pengguna dari API sekaligus.
// 2. Halaman membaca data secara langsung lewat getList(nama).
// 3. Saat halaman menyimpan, saveList() / addItem() / updateItem() / removeItem()
//    langsung memperbarui tampilan, lalu mengirim perubahan ke API
//    (POST untuk data baru, PUT untuk data berubah, DELETE untuk data dihapus).
// 4. Bila server menolak, pesan error ditampilkan dan data dimuat ulang dari server.

import { api, setToken, setUnauthorizedHandler } from './client'

const cache = {}
let currentUser = null
const queues = {}
let pending = 0
let revision = 0 // naik setiap ada perubahan dari pengguna
const EMPTY = []

// Data umum yang tetap disimpan saat keluar. Cerita komunitas tidak termasuk karena
// isinya berbeda untuk pengunjung (nama anggota disembunyikan server).
const PUBLIC_LISTS = ['partners', 'schedules', 'articles', 'plans', 'services', 'bookedSlots', 'orgPackages']

export const DATA_EVENT = 'calmmind:data'
export const ERROR_EVENT = 'calmmind:error'

// Halaman CalmMind sudah mendengarkan event "storage" untuk menyegarkan data,
// jadi event yang sama dikirim setiap kali data dari server berubah.
function notify() {
  window.dispatchEvent(new StorageEvent('storage', { key: DATA_EVENT }))
  window.dispatchEvent(new Event(DATA_EVENT))
}

export function reportError(message) {
  window.dispatchEvent(new CustomEvent(ERROR_EVENT, { detail: message }))
}

export function getList(name) {
  return Array.isArray(cache[name]) ? cache[name] : EMPTY
}

export function getCurrentUser() {
  return currentUser
}

export function isBusy() {
  return pending > 0
}

/* =========================================
   SESI LOGIN
========================================= */

// Kunci sesi lama tetap dipakai agar tata letak User, Mitra, dan Admin tidak berubah.
export function setSession(user, token) {
  if (token) setToken(token)
  currentUser = user
  localStorage.setItem('calmmindUserRole', user.role)
  localStorage.setItem('calmmindUserEmail', user.email)
  localStorage.setItem('calmmindUserName', user.name)

  if (user.role === 'admin') {
    localStorage.setItem('calmmindAdminLoggedIn', 'true')
    localStorage.removeItem('calmmindUserLoggedIn')
  } else {
    localStorage.setItem('calmmindUserLoggedIn', 'true')
    localStorage.removeItem('calmmindAdminLoggedIn')
  }
}

export function clearSession() {
  setToken('')
  currentUser = null
  ;[
    'calmmindUserLoggedIn',
    'calmmindAdminLoggedIn',
    'calmmindUserRole',
    'calmmindUserEmail',
    'calmmindUserName',
  ].forEach((key) => localStorage.removeItem(key))

  Object.keys(cache).forEach((name) => {
    if (!PUBLIC_LISTS.includes(name)) delete cache[name]
  })
}

// Halaman pertama sesuai peran akun.
export function homePath(role) {
  if (role === 'admin') return '/admin/dashboard'
  return role === 'mitra' ? '/mitra/dashboard' : '/dashboard'
}

export async function login(email, password) {
  const { token, user } = await api('auth/login', {
    method: 'POST',
    body: { email, password },
  })
  setSession(user, token)
  await loadData()
  return user
}

// Hasil: akun yang masuk, atau { needs: 'role' | 'password', name, email } bila server
// masih memerlukan peran (akun baru) atau password (email sudah terdaftar).
export async function loginWithGoogle(credential, extra) {
  const result = await api('auth/google', { method: 'POST', body: { credential, ...extra } })
  if (result.needs) return result
  setSession(result.user, result.token)
  await loadData()
  return result.user
}

export function logout() {
  api('auth/logout', { method: 'POST' }).catch(() => {})
  clearSession()
  loadData().catch(() => {})
}

setUnauthorizedHandler(() => {
  clearSession()
  if (!/^\/(login|register|forgot-password)?$/.test(window.location.pathname)) {
    window.location.assign('/login')
  }
})

/* =========================================
   MEMUAT DATA
========================================= */

// only: daftar nama data yang ingin dimuat ulang saja, misalnya ['consultations', 'chats'].
export async function loadData(only, { force = false } = {}) {
  const query = only ? `?only=${only.join(',')}` : ''
  const startedAt = revision
  const data = await api(`bootstrap${query}`)

  // Pengguna mengubah data selagi permintaan berjalan: jawaban ini sudah usang.
  if (only && !force && startedAt !== revision) return data

  if (data.user) {
    setSession(data.user)
  } else if (!only && currentUser === null) {
    // Token lama tidak berlaku lagi: bersihkan sisa sesi.
    clearSession()
  }

  if (!only) {
    Object.keys(cache).forEach((name) => delete cache[name])
  }
  Object.assign(cache, data.collections)

  notify()
  return data
}

// Ambil versi terbaru saat halaman dibuka, tanpa menampilkan error bila gagal.
export function refreshLists(names) {
  if (!getCurrentUser() || isBusy()) return
  loadData(names).catch(() => {})
}

/* =========================================
   MENYIMPAN DATA
========================================= */

const sameId = (a, b) => String(a) === String(b)

function replaceInCache(name, id, item) {
  const list = getList(name)
  cache[name] = list.some((entry) => sameId(entry.id, id))
    ? list.map((entry) => (sameId(entry.id, id) ? item : entry))
    : [item, ...list]
}

// Hanya kirim kolom yang berubah.
function changedFields(before, after) {
  const changes = {}
  Object.keys(after).forEach((key) => {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
      changes[key] = after[key]
    }
  })
  return changes
}

// Perubahan pada satu jenis data dikirim berurutan agar tidak saling mendahului.
function enqueue(name, operations) {
  if (operations.length === 0) return Promise.resolve(true)

  pending += 1
  revision += 1
  notify()
  const run = async () => {
    try {
      for (const operation of operations) {
        await operation()
      }
      return true
    } catch (error) {
      reportError(error.message)
      await loadData([name], { force: true }).catch(() => {})
      return false
    } finally {
      pending -= 1
      revision += 1
      notify()
    }
  }

  queues[name] = (queues[name] || Promise.resolve()).then(run)
  return queues[name]
}

function postOperation(name, item) {
  return async () => {
    const saved = await api(name, { method: 'POST', body: item })
    replaceInCache(name, item.id, saved)
  }
}

function putOperation(name, id, changes) {
  return async () => {
    const saved = await api(`${name}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: changes,
    })
    replaceInCache(name, id, saved)
  }
}

function deleteOperation(name, id) {
  return () => api(`${name}/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// Simpan seluruh daftar: bandingkan dengan data lama lalu kirim perbedaannya.
export function saveList(name, nextList) {
  const previous = getList(name)
  const next = Array.isArray(nextList) ? nextList : []
  const previousById = new Map(previous.map((item) => [String(item.id), item]))
  const nextIds = new Set()
  const operations = []

  next.forEach((item) => {
    const id = String(item.id)
    nextIds.add(id)
    const old = previousById.get(id)

    if (!old) {
      operations.push(postOperation(name, item))
    } else if (JSON.stringify(old) !== JSON.stringify(item)) {
      operations.push(putOperation(name, item.id, changedFields(old, item)))
    }
  })

  previous.forEach((item) => {
    if (!nextIds.has(String(item.id))) {
      operations.push(deleteOperation(name, item.id))
    }
  })

  cache[name] = next
  return enqueue(name, operations)
}

export function addItem(name, item) {
  cache[name] = [item, ...getList(name)]
  return enqueue(name, [postOperation(name, item)])
}

export function updateItem(name, id, changes) {
  const old = getList(name).find((item) => sameId(item.id, id))
  if (!old) return Promise.resolve(false)
  replaceInCache(name, id, { ...old, ...changes })
  return enqueue(name, [putOperation(name, id, changes)])
}

export function removeItem(name, id) {
  cache[name] = getList(name).filter((item) => !sameId(item.id, id))
  return enqueue(name, [deleteOperation(name, id)])
}

// Untuk alamat khusus di bawah satu data, misalnya komentar pada postingan.
// Server membalas data terbaru, lalu tampilan diperbarui.
export function callItem(name, id, path, method, body) {
  return enqueue(name, [
    async () => {
      const saved = await api(`${name}/${encodeURIComponent(id)}/${path}`, { method, body })
      replaceInCache(name, id, saved)
    },
  ])
}

/* =========================================
   PENGINGAT USER
========================================= */

// Server membalas daftar pengingat dan pengaturan terbaru.
function putReminders(path, body) {
  return enqueue('reminders', [
    async () => {
      Object.assign(cache, await api(`reminders/${path}`, { method: 'PUT', body }))
    },
  ])
}

export function markRemindersRead(ids) {
  if (ids.length === 0) return Promise.resolve(true)
  cache.reminders = getList('reminders').map((item) =>
    ids.includes(item.id) ? { ...item, read: true } : item
  )
  return putReminders('read', { ids })
}

export function saveReminderSettings(settings) {
  cache.reminderSettings = settings
  return putReminders('settings', { settings })
}

/* =========================================
   PROFIL, AKUN, DAN BOOKMARK
========================================= */

export async function changePassword(currentPassword, password) {
  await api('auth/password', { method: 'PUT', body: { currentPassword, password } })
  currentUser = { ...currentUser, hasPassword: true }
}

export async function deleteAccount(password) {
  await api('auth/me', { method: 'DELETE', body: { password } })
  clearSession()
  await loadData().catch(() => {})
}

export async function updateProfile(changes) {
  const { user } = await api('auth/me', { method: 'PUT', body: changes })
  setSession(user)
  notify()
  return user
}

export function saveBookmarks(ids) {
  cache.bookmarks = ids
  return enqueue('bookmarks', [
    async () => {
      cache.bookmarks = await api('bookmarks', { method: 'PUT', body: { ids } })
    },
  ])
}
