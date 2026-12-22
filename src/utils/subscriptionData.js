// Data Berlangganan dan Konsultasi Khusus CalmMind.
// Paket dan layanan dikelola Admin, dipakai User, dan sesi dikerjakan Mitra.
// Data disimpan di database MySQL lewat REST API PHP (lihat src/api/store.js).

import { addItem, getList, saveList, updateItem } from '../api/store'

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

export function getPlans() {
  return getList('plans')
}

export function savePlans(plans) {
  return saveList('plans', plans)
}

export function getActivePlans() {
  return getPlans().filter((plan) => plan.active)
}

/* =========================================
   LANGGANAN PENGGUNA
========================================= */

export function getSubscriptions() {
  return getList('subscriptions')
}

export function saveSubscriptions(subscriptions) {
  return saveList('subscriptions', subscriptions)
}

export function isSubscriptionRunning(subscription) {
  return (
    subscription &&
    subscription.status !== 'Dibatalkan' &&
    subscription.endDate >= todayISO()
  )
}

// Status untuk tampilan: Aktif, Berakhir, Dibatalkan.
export function getSubscriptionStatus(subscription) {
  if (subscription.status === 'Dibatalkan') return 'Dibatalkan'
  return subscription.endDate < todayISO() ? 'Berakhir' : 'Aktif'
}

export function getActiveSubscription(userEmail) {
  const email = (userEmail || '').toLowerCase()
  return (
    getSubscriptions().find(
      (item) => item.userEmail === email && isSubscriptionRunning(item)
    ) || null
  )
}

// Harga penuh paket. price hanya uang yang dibayar, jadi pada upgrade ditambah potongannya.
export const getSubscriptionValue = (subscription) =>
  (subscription.price || 0) + (subscription.upgradeCredit || 0)

// Potongan saat naik ke paket lebih mahal: pelanggan cukup membayar selisihnya.
// Sama dengan upgrade_credit() di backend/lib/payments.php.
export function getUpgradeCredit(plan, subscription) {
  if (!subscription || subscription.planId === plan.id) return 0
  const value = getSubscriptionValue(subscription)
  return value < plan.price ? value : 0
}

export function updateSubscription(id, changes) {
  return updateItem('subscriptions', id, changes)
}

/* =========================================
   LAYANAN KONSULTASI KHUSUS
========================================= */

export function saveServices(services) {
  return saveList('services', services)
}

export const SPECIAL_TOPICS = [
  { id: 'anxiety', label: 'Kecemasan & Stres', icon: 'anxious', keywords: ['klinis', 'stres', 'mental'] },
  { id: 'mood', label: 'Suasana Hati & Depresi', icon: 'sad', keywords: ['klinis', 'mental'] },
  { id: 'relationship', label: 'Hubungan & Percintaan', icon: 'heart', keywords: ['keluarga', 'konselor'] },
  { id: 'family', label: 'Keluarga', icon: 'home', keywords: ['keluarga'] },
  { id: 'study', label: 'Akademik & Karier', icon: 'briefcase', keywords: ['remaja', 'konselor'] },
  { id: 'self', label: 'Pengembangan Diri', icon: 'sprout', keywords: ['remaja', 'konselor', 'keluarga'] },
  { id: 'grief', label: 'Trauma & Kehilangan', icon: 'leaf', keywords: ['klinis'] },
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
  const isPackage = service.sessionCount > 1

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

export function sendChatMessage(consultationId, message) {
  const entry = {
    id: `MSG-${Date.now()}`,
    consultationId,
    at: new Date().toISOString(),
    ...message,
  }
  addItem('chats', entry)
  return entry
}

// Dipakai Admin saat mencatat langganan secara manual.
export const PAYMENT_METHODS = [
  { id: 'Transfer Bank', label: 'Transfer Bank (Virtual Account)', icon: '▣' },
  { id: 'E-Wallet', label: 'E-Wallet', icon: '◈' },
  { id: 'QRIS', label: 'QRIS', icon: '▦' },
  { id: 'Kartu Debit/Kredit', label: 'Kartu Debit / Kredit', icon: '▭' },
]
