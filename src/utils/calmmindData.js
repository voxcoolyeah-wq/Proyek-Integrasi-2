// Penghubung data antar peran CalmMind (User, Mitra, Admin).
// Data diambil dari database MySQL lewat REST API PHP (lihat src/api/store.js).

import { getList, saveList } from '../api/store'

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
export function getActiveCounselors() {
  return getPartners()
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
        price: partner.price || 50000,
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
  }
}

export function getConsultationsForMitra(mitraEmail) {
  const email = (mitraEmail || '').toLowerCase()
  return getAllConsultations()
    .filter((item) => item.counselorEmail === email)
    .map(toMitraConsultation)
}

// Simpan perubahan status dari Mitra agar ikut terlihat di riwayat User.
export function updateConsultationStatus(id, mitraStatus) {
  const status =
    mitraStatus === MITRA_PENDING_STATUS ? USER_PENDING_STATUS : mitraStatus
  return saveAllConsultations(
    getAllConsultations().map((item) =>
      item.id === id ? { ...item, status } : item
    )
  )
}

/* =========================================
   JADWAL (diatur Mitra, dipakai User saat booking)
========================================= */

// Sesi dari User yang sudah dikonfirmasi tapi belum ada di Jadwal Mitra.
export function getMissingConfirmedSessions(mitraEmail, schedules) {
  const email = (mitraEmail || '').toLowerCase()

  return getAllConsultations()
    .filter(
      (booking) =>
        booking.counselorEmail === email &&
        booking.status === 'Dikonfirmasi' &&
        !schedules.some((item) => item.consultationId === booking.id)
    )
    .map((booking, index) => {
      const [hour, minute] = booking.time.split(':').map(Number)
      return {
        id: Date.now() + index,
        consultationId: booking.id,
        mitraEmail: email,
        title: `Konsultasi ${booking.userName || 'Pengguna'}`,
        date: booking.date,
        start: booking.time,
        end: `${String(hour + 1).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
        type: 'Konsultasi',
        status: 'Terjadwal',
        note: booking.topic,
      }
    })
}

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

// Jam yang bisa dipilih User untuk konselor dan tanggal tertentu.
// Jika Mitra sudah membuat jadwal "Ketersediaan", jam mengikuti jadwal itu.
// Jika belum, dipakai jam standar pada hari layanan konselor.
export function getAvailableTimes(counselor, date) {
  if (!counselor || !date) return []

  const ownAvailability = getList('schedules').filter(
    (item) =>
      item.mitraEmail === counselor.email &&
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

  // Jam yang sudah dipesan siapa pun (dari server) dan milik sendiri.
  const taken = [
    ...getList('bookedSlots'),
    ...getAllConsultations().filter((item) => ACTIVE_STATUSES.includes(item.status)),
  ]
    .filter((item) => item.counselorEmail === counselor.email && item.date === date)
    .map((item) => item.time)

  return [...new Set(times)].filter((time) => !taken.includes(time)).sort()
}
