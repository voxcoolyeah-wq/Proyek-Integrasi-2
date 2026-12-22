// Penghubung data antar peran CalmMind (User, Mitra, Admin).
// Data diambil dari database MySQL lewat REST API PHP (lihat src/api/store.js).

import { getList, saveList, updateItem } from '../api/store'

export function getInitials(name = '') {
  const words = name
    .replace(/^(dr\.|psikolog)\s+/i, '')
    .split(/[\s,]+/)
    .filter((word) => /^[a-z]/i.test(word))

  return words
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

/* =========================================
   KONSELOR (dikelola Admin di Manajemen Konselor)
========================================= */

const avatarColors = ['purple', 'blue', 'pink', 'green']

export const DAY_NAMES = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
]

export function getPartners() {
  return getList('partners')
}

export function savePartners(partners) {
  return saveList('partners', partners)
}

// Konselor yang tampil untuk User: hanya yang berstatus Aktif di data Admin.
export function getActiveCounselors(partners = getPartners()) {
  return partners
    .filter((partner) => partner.status === 'Aktif')
    .map((partner, index) => {
      const email = partner.email.toLowerCase()

      return {
        id: email,
        email,
        name: partner.name,
        initials: getInitials(partner.name),
        specialty: partner.specialization,
        experience: partner.experience || 'Mitra CalmMind',
        rating: partner.rating || 'Baru',
        sessions: partner.sessions || 'Mitra baru',
        price: partner.price ?? 50000,
        color: avatarColors[index % avatarColors.length],
        photo: partner.photo || '',
        description:
          partner.biography ||
          partner.description ||
          'Konselor mitra CalmMind yang siap mendampingimu.',
        availableDays: Array.isArray(partner.availableDays)
          ? partner.availableDays
          : [],
      }
    })
}

/* =========================================
   KONSULTASI (dibuat User, dikelola Mitra)
========================================= */

export const USER_PENDING_STATUS = 'Menunggu Konfirmasi'
export const MITRA_PENDING_STATUS = 'Menunggu'

const ACTIVE_STATUSES = [USER_PENDING_STATUS, 'Dikonfirmasi']

export function getAllConsultations() {
  return getList('consultations')
}

export function saveAllConsultations(consultations) {
  return saveList('consultations', consultations)
}

function formatLongDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// Misalnya "Sesi 2 dari 4" untuk paket beberapa sesi.
export const getSessionLabel = (booking) =>
  booking.packageSessions > 1 ? `Sesi ${booking.sessionNumber} dari ${booking.packageSessions}` : ''

// Ubah data booking User menjadi format tabel di halaman Konsultasi Mitra.
export function toMitraConsultation(booking) {
  return {
    id: booking.id,
    source: 'user',
    initials: getInitials(booking.userName || 'Pengguna'),
    name: booking.userName || 'Pengguna CalmMind',
    email: booking.userEmail || '-',
    topic: booking.topic,
    date: formatLongDate(booking.date),
    rawDate: booking.date,
    time: `${booking.time.replace(':', '.')} WIB`,
    rawTime: booking.time,
    method: booking.method,
    status:
      booking.status === USER_PENDING_STATUS
        ? MITRA_PENDING_STATUS
        : booking.status,
    note: booking.description || '-',
    category: booking.category || 'Reguler',
    serviceName: booking.serviceName || '',
    serviceDuration: booking.serviceDuration || '',
    screening: booking.screening || null,
    paymentStatus: booking.paymentStatus || '',
    counselorNote: booking.counselorNote || '',
    sessionLabel: getSessionLabel(booking),
  }
}

// Simpan perubahan status dari Mitra agar ikut terlihat di riwayat User.
export function updateConsultationStatus(id, mitraStatus) {
  const status =
    mitraStatus === MITRA_PENDING_STATUS ? USER_PENDING_STATUS : mitraStatus
  return updateItem('consultations', id, { status })
}

/* =========================================
   VIDEO CALL DAN VOICE CALL
========================================= */

export const VOICE_METHOD = 'Voice Call'

export const isCallMethod = (method) => method === 'Video Call' || method === VOICE_METHOD

// Ruang panggilan hanya dibuka untuk sesi panggilan yang sudah dikonfirmasi.
export const canJoinCall = (consultation) =>
  isCallMethod(consultation?.method) && consultation.status === 'Dikonfirmasi'

/* =========================================
   JADWAL (diatur Mitra, dipakai User saat booking)
========================================= */

export const DEFAULT_TIME_OPTIONS = [
  '09:00',
  '10:00',
  '11:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
]

function hourlySlots(start, end) {
  const slots = []
  let [hour, minute] = start.split(':').map(Number)
  const [endHour, endMinute] = end.split(':').map(Number)

  while (hour * 60 + minute + 60 <= endHour * 60 + endMinute) {
    slots.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`)
    hour += 1
  }

  return slots
}

const toMinutes = (time) => {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}

// Jam konsultasi memakai WIB, apa pun zona waktu perangkat User.
export const isFutureSlot = (date, time) => new Date(`${date}T${time}:00+07:00`) > new Date()

// Jam yang bisa dipilih User untuk konselor dan tanggal tertentu.
// Jika Mitra sudah membuat jadwal "Ketersediaan", jam mengikuti jadwal itu.
// Jika belum, dipakai jam standar pada hari layanan konselor.
// booking: pengajuan yang sedang diubah, jamnya sendiri tetap boleh dipilih.
export function getAvailableTimes(counselor, date, booking = null) {
  if (!counselor || !date) return []

  // Ketersediaan yang sudah lewat diabaikan agar konselor tetap bisa dipesan.
  const today = new Date().toLocaleDateString('en-CA')
  const ownAvailability = getList('schedules').filter(
    (item) =>
      item.mitraEmail === counselor.email &&
      item.date >= today &&
      item.type === 'Ketersediaan' &&
      item.status !== 'Dibatalkan'
  )

  let times
  if (ownAvailability.length > 0) {
    times = ownAvailability
      .filter((item) => item.date === date)
      .flatMap((item) => hourlySlots(item.start, item.end))
  } else {
    const dayName = DAY_NAMES[new Date(`${date}T00:00:00`).getDay()]
    const days = counselor.availableDays || []
    times = days.length === 0 || days.includes(dayName) ? DEFAULT_TIME_OPTIONS : []
  }

  const isOwnSlot = (time) =>
    booking &&
    booking.counselorEmail === counselor.email &&
    booking.date === date &&
    booking.time === time

  // Jam yang sudah dipesan siapa pun (dari server) dan milik sendiri.
  const taken = [
    ...getList('bookedSlots'),
    ...getAllConsultations().filter((item) => ACTIVE_STATUSES.includes(item.status)),
  ]
    .filter(
      (item) =>
        item.counselorEmail === counselor.email && item.date === date && !isOwnSlot(item.time)
    )
    .map((item) => {
      const start = toMinutes(item.time)
      return { start, end: item.end ? toMinutes(item.end) : start + 60 }
    })

  // Satu sesi memakan waktu 60 menit.
  const isTaken = (time) => {
    const start = toMinutes(time)
    return taken.some((item) => start < item.end && start + 60 > item.start)
  }

  const free = [...new Set(times)].filter((time) => isFutureSlot(date, time) && !isTaken(time))
  if (booking && isOwnSlot(booking.time) && !free.includes(booking.time)) free.push(booking.time)
  return free.sort()
}
