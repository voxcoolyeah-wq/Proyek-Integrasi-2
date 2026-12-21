// Penghubung data antar peran CalmMind (User, Mitra, Admin).
// Semua data masih disimpan di localStorage browser.

export const STORAGE_KEYS = {
  accounts: 'calmmindAccounts',
  adminUsers: 'calmmindAdminUsers',
  partners: 'calmmindAdminPartners',
  consultations: 'calmmindUserConsultations',
  mitraSchedules: 'calmmindMitraSchedules',
}

export function readJSON(key, fallback) {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

export function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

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

export const initialPartners = [
  {
    id: 1,
    name: 'Dr. Nadia Putri',
    email: 'nadia@calmmind.com',
    specialization: 'Psikolog Klinis',
    phone: '081234567801',
    status: 'Aktif',
  },
  {
    id: 2,
    name: 'Psikolog Raka Pratama',
    email: 'raka@calmmind.com',
    specialization: 'Psikolog Klinis',
    phone: '081234567802',
    status: 'Aktif',
  },
  {
    id: 3,
    name: 'Psikolog Anisa Rahma',
    email: 'anisa@calmmind.com',
    specialization: 'Konselor Keluarga',
    phone: '081234567803',
    status: 'Aktif',
  },
  {
    id: 4,
    name: 'Psikolog Dimas Saputra',
    email: 'dimas@calmmind.com',
    specialization: 'Konselor Remaja',
    phone: '081234567804',
    status: 'Nonaktif',
  },
]

// Informasi tambahan untuk tampilan kartu konselor di halaman Konsultasi.
const counselorDetails = {
  'nadia@calmmind.com': {
    experience: '5 tahun pengalaman',
    rating: '4.9',
    sessions: '120+ sesi',
    price: 75000,
    description:
      'Berfokus pada pendampingan pengelolaan stres, kecemasan, pengembangan diri, dan kesejahteraan emosional.',
    availableDays: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'],
  },
  'raka@calmmind.com': {
    experience: '4 tahun pengalaman',
    rating: '4.8',
    sessions: '100+ sesi',
    price: 65000,
    description:
      'Memiliki fokus pendampingan pada manajemen emosi, masalah akademik, relasi sosial, dan adaptasi kehidupan.',
    availableDays: ['Senin', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  },
  'anisa@calmmind.com': {
    experience: '6 tahun pengalaman',
    rating: '4.9',
    sessions: '150+ sesi',
    price: 80000,
    description:
      'Berfokus pada komunikasi interpersonal, hubungan keluarga, hubungan sosial, dan pengembangan kepercayaan diri.',
    availableDays: ['Selasa', 'Rabu', 'Kamis', 'Sabtu'],
  },
  'dimas@calmmind.com': {
    experience: '3 tahun pengalaman',
    rating: '4.7',
    sessions: '80+ sesi',
    price: 60000,
    description:
      'Mendampingi remaja dan dewasa muda dalam menghadapi tantangan pendidikan, pertemanan, dan pengembangan diri.',
    availableDays: ['Senin', 'Selasa', 'Jumat', 'Sabtu'],
  },
}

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
  const saved = readJSON(STORAGE_KEYS.partners, null)
  return Array.isArray(saved) ? saved : initialPartners
}

export function savePartners(partners) {
  writeJSON(STORAGE_KEYS.partners, partners)
}

// Konselor yang tampil untuk User: hanya yang berstatus Aktif di data Admin.
export function getActiveCounselors() {
  const mitraProfile = readJSON('calmmindMitraProfile', null)

  return getPartners()
    .filter((partner) => partner.status === 'Aktif')
    .map((partner, index) => {
      const email = partner.email.toLowerCase()
      const detail = counselorDetails[email] || {}
      const profile =
        mitraProfile && mitraProfile.email?.toLowerCase() === email
          ? mitraProfile
          : null

      return {
        id: email,
        email,
        name: partner.name,
        initials: getInitials(partner.name),
        specialty: partner.specialization,
        experience:
          detail.experience ||
          (profile?.experience ? `${profile.experience}` : 'Mitra CalmMind'),
        rating: detail.rating || 'Baru',
        sessions: detail.sessions || 'Mitra baru',
        price: detail.price || 50000,
        color: avatarColors[index % avatarColors.length],
        description:
          profile?.biography ||
          detail.description ||
          'Konselor mitra CalmMind yang siap mendampingimu.',
        availableDays: detail.availableDays || [],
      }
    })
}

// Tambahkan akun Mitra baru ke daftar konselor Admin.
export function addPartnerFromAccount(account) {
  const partners = getPartners()
  if (partners.some((item) => item.email.toLowerCase() === account.email)) {
    return
  }

  savePartners([
    ...partners,
    {
      id: Date.now(),
      name: account.name,
      email: account.email,
      specialization: 'Konselor',
      phone: '-',
      status: 'Aktif',
    },
  ])
}

// Tambahkan akun User baru ke daftar pengguna Admin (jika sudah pernah dibuka).
export function addAdminUserFromAccount(account) {
  const users = readJSON(STORAGE_KEYS.adminUsers, null)
  if (!Array.isArray(users)) return
  if (users.some((item) => item.email.toLowerCase() === account.email)) return

  writeJSON(STORAGE_KEYS.adminUsers, [
    ...users,
    {
      id: Date.now(),
      name: account.name,
      email: account.email,
      phone: '-',
      status: 'Aktif',
    },
  ])
}

/* =========================================
   KONSULTASI (dibuat User, dikelola Mitra)
========================================= */

export const USER_PENDING_STATUS = 'Menunggu Konfirmasi'
export const MITRA_PENDING_STATUS = 'Menunggu'

const ACTIVE_STATUSES = [USER_PENDING_STATUS, 'Dikonfirmasi']

export function getAllConsultations() {
  const saved = readJSON(STORAGE_KEYS.consultations, [])
  return Array.isArray(saved) ? saved : []
}

export function saveAllConsultations(consultations) {
  writeJSON(STORAGE_KEYS.consultations, consultations)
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
  saveAllConsultations(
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

  const schedules = readJSON(STORAGE_KEYS.mitraSchedules, [])
  const ownAvailability = (Array.isArray(schedules) ? schedules : []).filter(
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

  const taken = getAllConsultations()
    .filter(
      (item) =>
        item.counselorEmail === counselor.email &&
        item.date === date &&
        ACTIVE_STATUSES.includes(item.status)
    )
    .map((item) => item.time)

  return [...new Set(times)].filter((time) => !taken.includes(time)).sort()
}
