// Data Berlangganan dan Konsultasi Khusus CalmMind.
// Paket dan layanan dikelola Admin, dipakai User, dan sesi dikerjakan Mitra.
// Semua data masih disimpan di localStorage browser.

import { readJSON, writeJSON } from './calmmindData'

export const SUBSCRIPTION_KEYS = {
  plans: 'calmmindPlans',
  subscriptions: 'calmmindSubscriptions',
  services: 'calmmindSpecialServices',
  chats: 'calmmindConsultationChats',
}

export const formatRupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value || 0)

const todayISO = () => new Date().toLocaleDateString('en-CA')

/* =========================================
   PAKET LANGGANAN
========================================= */

export const initialPlans = [
  {
    id: 'free',
    name: 'CalmMind Basic',
    price: 0,
    periodMonths: 0,
    periodLabel: 'selamanya',
    description: 'Mulai mengenali diri dengan fitur dasar.',
    features: [
      'Mood Tracker dan Self Assessment',
      'Artikel edukasi kesehatan mental',
      'Community Support',
    ],
    sessionQuota: 0,
    discount: 0,
    recommended: false,
    active: true,
  },
  {
    id: 'grow',
    name: 'CalmMind Grow',
    price: 49000,
    periodMonths: 1,
    periodLabel: '/bulan',
    description: 'Untuk kamu yang ingin rutin didampingi.',
    features: [
      'Semua fitur Basic',
      '1 sesi Chat Konsultasi Khusus setiap periode',
      'Diskon 10% Konsultasi Khusus',
      'Latihan relaksasi dan jurnal terpandu',
    ],
    sessionQuota: 1,
    discount: 10,
    recommended: false,
    active: true,
  },
  {
    id: 'thrive',
    name: 'CalmMind Thrive',
    price: 150000,
    periodMonths: 3,
    periodLabel: '/3 bulan',
    description: 'Pendampingan lebih lengkap dan hemat.',
    features: [
      'Semua fitur Grow',
      '3 sesi Konsultasi Khusus setiap periode',
      'Diskon 20% Konsultasi Khusus',
      'Prioritas jadwal dengan psikolog',
    ],
    sessionQuota: 3,
    discount: 20,
    recommended: true,
    active: true,
  },
]

export function getPlans() {
  const saved = readJSON(SUBSCRIPTION_KEYS.plans, null)
  return Array.isArray(saved) ? saved : initialPlans
}

export function savePlans(plans) {
  writeJSON(SUBSCRIPTION_KEYS.plans, plans)
}

export function getActivePlans() {
  return getPlans().filter((plan) => plan.active)
}

/* =========================================
   LANGGANAN PENGGUNA
========================================= */

export function getSubscriptions() {
  const saved = readJSON(SUBSCRIPTION_KEYS.subscriptions, [])
  return Array.isArray(saved) ? saved : []
}

export function saveSubscriptions(subscriptions) {
  writeJSON(SUBSCRIPTION_KEYS.subscriptions, subscriptions)
}

export function isSubscriptionRunning(subscription) {
  return (
    subscription &&
    subscription.status !== 'Dibatalkan' &&
    subscription.endDate >= todayISO()
  )
}

// Status untuk tampilan: Aktif, Tidak Diperpanjang, Berakhir, Dibatalkan.
export function getSubscriptionStatus(subscription) {
  if (subscription.status === 'Dibatalkan') return 'Dibatalkan'
  if (subscription.endDate < todayISO()) return 'Berakhir'
  return subscription.autoRenew ? 'Aktif' : 'Tidak Diperpanjang'
}

export function getActiveSubscription(userEmail) {
  const email = (userEmail || '').toLowerCase()
  return (
    getSubscriptions().find(
      (item) => item.userEmail === email && isSubscriptionRunning(item)
    ) || null
  )
}

function addMonths(dateISO, months) {
  const date = new Date(`${dateISO}T00:00:00`)
  date.setMonth(date.getMonth() + months)
  return date.toLocaleDateString('en-CA')
}

export function subscribe({ user, plan, paymentMethod }) {
  const email = user.email.toLowerCase()
  const start = todayISO()

  // Paket lama yang masih berjalan digantikan paket baru.
  const others = getSubscriptions().map((item) =>
    item.userEmail === email && isSubscriptionRunning(item)
      ? { ...item, status: 'Dibatalkan', autoRenew: false, replacedAt: start }
      : item
  )

  const subscription = {
    id: `SUB-${Date.now()}`,
    userEmail: email,
    userName: user.name,
    planId: plan.id,
    planName: plan.name,
    price: plan.price,
    periodLabel: plan.periodLabel,
    sessionQuota: plan.sessionQuota,
    discount: plan.discount,
    quotaUsed: 0,
    startDate: start,
    endDate: addMonths(start, plan.periodMonths || 1),
    paymentMethod,
    autoRenew: true,
    status: 'Aktif',
    createdAt: new Date().toISOString(),
  }

  saveSubscriptions([subscription, ...others])
  return subscription
}

export function updateSubscription(id, changes) {
  saveSubscriptions(
    getSubscriptions().map((item) => (item.id === id ? { ...item, ...changes } : item))
  )
}

/* =========================================
   LAYANAN KONSULTASI KHUSUS
========================================= */

export const initialServices = [
  {
    id: 'chat-3d',
    name: 'Chat Intensif',
    method: 'Chat',
    duration: 'Chat 3 hari dengan psikolog',
    price: 99000,
    description:
      'Bercerita lewat pesan teks kapan pun selama 3 hari. Cocok bila kamu lebih nyaman menulis.',
    icon: '✉',
    active: true,
  },
  {
    id: 'voice-45',
    name: 'Voice Call',
    method: 'Voice Call',
    duration: 'Panggilan suara 45 menit',
    price: 120000,
    description:
      'Bicara langsung tanpa kamera. Nyaman untuk kamu yang ingin tetap privat.',
    icon: '☏',
    active: true,
  },
  {
    id: 'video-60',
    name: 'Video Call',
    method: 'Video Call',
    duration: 'Tatap muka online 60 menit',
    price: 150000,
    description:
      'Sesi tatap muka online agar psikolog bisa memahami ceritamu lebih utuh.',
    icon: '▶',
    active: true,
  },
  {
    id: 'video-pack-4',
    name: 'Paket Pemulihan 4 Sesi',
    method: 'Video Call',
    duration: '4 sesi video call, 60 menit',
    price: 520000,
    description:
      'Pendampingan berkelanjutan dengan psikolog yang sama. Sesi pertama dijadwalkan sekarang.',
    icon: '✦',
    active: true,
  },
]

export function getServices() {
  const saved = readJSON(SUBSCRIPTION_KEYS.services, null)
  return Array.isArray(saved) ? saved : initialServices
}

export function saveServices(services) {
  writeJSON(SUBSCRIPTION_KEYS.services, services)
}

export const SPECIAL_TOPICS = [
  { id: 'anxiety', label: 'Kecemasan & Stres', icon: '◌', keywords: ['klinis', 'stres', 'mental'] },
  { id: 'mood', label: 'Suasana Hati & Depresi', icon: '☁', keywords: ['klinis', 'mental'] },
  { id: 'relationship', label: 'Hubungan & Percintaan', icon: '♡', keywords: ['keluarga', 'konselor'] },
  { id: 'family', label: 'Keluarga', icon: '⌂', keywords: ['keluarga'] },
  { id: 'study', label: 'Akademik & Karier', icon: '✎', keywords: ['remaja', 'konselor'] },
  { id: 'self', label: 'Pengembangan Diri', icon: '✧', keywords: ['remaja', 'konselor', 'keluarga'] },
  { id: 'grief', label: 'Trauma & Kehilangan', icon: '❀', keywords: ['klinis'] },
]

// Konselor cocok bila spesialisasinya memuat kata kunci topik.
export function isCounselorRecommended(counselor, topicId) {
  const topic = SPECIAL_TOPICS.find((item) => item.id === topicId)
  if (!topic) return false
  const specialty = (counselor.specialty || '').toLowerCase()
  return topic.keywords.some((keyword) => specialty.includes(keyword))
}

// Hitung harga akhir: pakai kuota langganan bila ada, jika tidak beri diskon paket.
export function calculateSpecialPrice(service, subscription) {
  if (!service) return { base: 0, discount: 0, total: 0, usesQuota: false }

  const quotaLeft = subscription
    ? Math.max(0, (subscription.sessionQuota || 0) - (subscription.quotaUsed || 0))
    : 0

  // Kuota hanya berlaku untuk satu sesi, bukan paket beberapa sesi.
  const isPackage = /paket/i.test(service.name)

  if (quotaLeft > 0 && !isPackage) {
    return { base: service.price, discount: service.price, total: 0, usesQuota: true }
  }

  const percent = subscription?.discount || 0
  const discount = Math.round((service.price * percent) / 100)
  return { base: service.price, discount, total: service.price - discount, usesQuota: false }
}

/* =========================================
   RUANG CHAT KONSULTASI (User ↔ Mitra)
========================================= */

export function getChatMessages(consultationId) {
  const all = readJSON(SUBSCRIPTION_KEYS.chats, {})
  return Array.isArray(all?.[consultationId]) ? all[consultationId] : []
}

export function sendChatMessage(consultationId, message) {
  const all = readJSON(SUBSCRIPTION_KEYS.chats, {}) || {}
  const list = Array.isArray(all[consultationId]) ? all[consultationId] : []
  const entry = { id: `MSG-${Date.now()}`, at: new Date().toISOString(), ...message }
  writeJSON(SUBSCRIPTION_KEYS.chats, { ...all, [consultationId]: [...list, entry] })
  return entry
}

export const PAYMENT_METHODS = [
  { id: 'Transfer Bank', label: 'Transfer Bank (Virtual Account)', icon: '▣' },
  { id: 'E-Wallet', label: 'E-Wallet', icon: '◈' },
  { id: 'QRIS', label: 'QRIS', icon: '▦' },
  { id: 'Kartu Debit/Kredit', label: 'Kartu Debit / Kredit', icon: '▭' },
]
