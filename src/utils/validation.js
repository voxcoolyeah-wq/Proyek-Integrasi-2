// Aturan validasi form yang dipakai bersama di seluruh halaman CalmMind.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_PATTERN = /^(\+62|62|0)8[0-9]{7,12}$/

export function isValidEmail(value = '') {
  return EMAIL_PATTERN.test(value.trim())
}

// Mengembalikan pesan error, atau string kosong bila valid.
export function validateEmail(value = '') {
  if (!value.trim()) return 'Email wajib diisi.'
  if (!isValidEmail(value)) return 'Format email belum benar, contoh: nama@email.com.'
  return ''
}

export function validateName(value = '') {
  const name = value.trim()
  if (!name) return 'Nama wajib diisi.'
  if (name.length < 3) return 'Nama minimal terdiri dari 3 karakter.'
  if (name.length > 60) return 'Nama maksimal 60 karakter.'
  if (!/^[a-zA-Z\s.,'-]+$/.test(name)) {
    return 'Nama hanya boleh berisi huruf, spasi, titik, koma, atau tanda hubung.'
  }
  return ''
}

export function validatePassword(value = '') {
  if (!value) return 'Password wajib diisi.'
  if (value.length < 8) return 'Password minimal harus terdiri dari 8 karakter.'
  if (!/[a-zA-Z]/.test(value) || !/[0-9]/.test(value)) {
    return 'Password harus berisi kombinasi huruf dan angka.'
  }
  return ''
}

// Nomor HP opsional: kosong dianggap valid.
export function validatePhone(value = '') {
  const phone = value.replace(/[\s-]/g, '')
  if (!phone || phone === '-') return ''
  if (!PHONE_PATTERN.test(phone)) {
    return 'Nomor HP belum benar, contoh: 081234567890.'
  }
  return ''
}

// Kekuatan password untuk indikator: 0 (lemah) sampai 3 (kuat).
export function passwordStrength(value = '') {
  let score = 0
  if (value.length >= 8) score += 1
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1
  if (/[0-9]/.test(value) && /[^a-zA-Z0-9]/.test(value)) score += 1
  return score
}
