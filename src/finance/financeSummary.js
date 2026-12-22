// Perhitungan laba rugi per periode. Periode berupa 'YYYY-MM' atau 'YYYY' (WIB).

const WIB = 'Asia/Jakarta'

export const toDay = (value) => new Date(value).toLocaleDateString('en-CA', { timeZone: WIB })

export const currentMonth = () => toDay(Date.now()).slice(0, 7)

export const formatDay = (value) =>
  value
    ? new Date(value.length === 10 ? `${value}T00:00:00+07:00` : value).toLocaleDateString('id-ID', {
        timeZone: WIB,
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '-'

export function shiftMonth(month, offset) {
  const [year, index] = month.split('-').map(Number)
  return new Date(Date.UTC(year, index - 1 + offset, 1)).toISOString().slice(0, 7)
}

export function previousPeriod(period) {
  return period.length === 4 ? String(Number(period) - 1) : shiftMonth(period, -1)
}

export function periodLabel(period, month = 'long') {
  if (period.length === 4) return `Tahun ${period}`
  return new Date(`${period}-01T00:00:00Z`).toLocaleDateString('id-ID', {
    timeZone: 'UTC',
    month,
    year: 'numeric',
  })
}

// 12 bulan terakhir, lalu tahun yang tercakup.
export function periodOptions() {
  const now = currentMonth()
  const months = Array.from({ length: 12 }, (_, index) => shiftMonth(now, -index))
  return [...months, ...new Set(months.map((month) => month.slice(0, 4)))]
}

// Bulan yang digambar di grafik untuk satu periode.
export function chartMonths(period) {
  return period.length === 4
    ? Array.from({ length: 12 }, (_, index) => `${period}-${String(index + 1).padStart(2, '0')}`)
    : Array.from({ length: 6 }, (_, index) => shiftMonth(period, index - 5))
}

const sum = (list, key) => list.reduce((total, item) => total + item[key], 0)

const isConsultation = (item) => item.type.startsWith('Konsultasi')

// Target per bulan dari Tabel 3.1 laporan Proyek Integrasi 1. yearly dipakai bila
// target setahun (Tabel 3.2) bukan 12 kali target bulanan.
const INCOME = [
  { key: 'monthly', label: 'Berlangganan bulanan', target: 980000 },
  { key: 'yearly', label: 'Berlangganan tahunan / lebih dari 1 bulan', target: 2550000 },
  { key: 'consultation', label: 'Konsultasi', target: 2385000 },
  { key: 'serviceFee', label: 'Biaya layanan platform', target: 30000 },
  { key: 'Registrasi Mitra', label: 'Biaya registrasi mitra', target: 0, yearly: 500000 },
  { key: 'Institusi', label: 'Program perusahaan/sekolah', target: 0 },
  { key: 'Tiket Seminar/Webinar', label: 'Tiket seminar dan webinar', target: 3750000 },
  { key: 'Pemasukan Lain', label: 'Pemasukan lain', target: 0 },
]

const EXPENSE = [
  { key: 'share', label: 'Bagi hasil konselor', target: 1669500 },
  { key: 'gateway', label: 'Biaya payment gateway', target: 193900, yearly: 2336800 },
  { key: 'Gaji Operasional/Admin', label: 'Gaji operasional/admin', target: 2400000 },
  { key: 'Sewa Server & IT', label: 'Sewa server dan IT', target: 500000 },
  { key: 'Pemasaran', label: 'Pemasaran', target: 500000 },
  { key: 'Pengeluaran Lain', label: 'Pengeluaran lain', target: 0 },
]

function incomeKey(item) {
  if (item.type === 'Langganan') return item.planMonths > 1 ? 'yearly' : 'monthly'
  return isConsultation(item) ? 'consultation' : item.type
}

export function summarize(data, period) {
  const inPeriod = (value) => value.startsWith(period)
  const paid = data.transactions.filter((item) => item.counted && inPeriod(toDay(item.paidAt)))
  const programs = data.programSessions.filter((item) => inPeriod(toDay(item.paidAt)))
  const entries = data.entries.filter((item) => inPeriod(item.date))

  const amounts = {}
  const add = (key, value) => {
    amounts[key] = (amounts[key] || 0) + value
  }
  paid.forEach((item) => add(incomeKey(item), item.price))
  entries.forEach((item) => add(item.category, item.amount))
  add('serviceFee', sum(paid, 'serviceFee'))
  add('share', sum(paid, 'counselorShare') + sum(programs, 'counselorShare'))
  add('gateway', sum(paid, 'gatewayFee'))

  // Jenis pembayaran baru yang belum dikenal tetap ikut terhitung.
  const known = new Set([...INCOME, ...EXPENSE].map((line) => line.key))
  const others = Object.keys(amounts)
    .filter((key) => !known.has(key))
    .map((key) => ({ key, label: key, target: 0 }))

  const isYear = period.length === 4
  const fill = (lines) =>
    lines.map(({ key, label, target, yearly }) => ({
      key,
      label,
      amount: amounts[key] || 0,
      target: isYear ? yearly ?? target * 12 : target,
    }))

  const income = fill([...INCOME, ...others])
  const expense = fill(EXPENSE)
  const totals = (key) => {
    const incomeTotal = sum(income, key)
    const expenseTotal = sum(expense, key)
    return { income: incomeTotal, expense: expenseTotal, profit: incomeTotal - expenseTotal }
  }
  return { income, expense, actual: totals('amount'), target: totals('target'), paid }
}

// Sumber pendapatan dalam sedikit kelompok, untuk diagram.
export function incomeStreams(summary) {
  const value = (...keys) => sum(summary.income.filter((line) => keys.includes(line.key)), 'amount')
  const consultation = value('consultation', 'serviceFee')
  const subscription = value('monthly', 'yearly')
  const program = value('Institusi')
  return [
    { label: 'Konsultasi', value: consultation, color: '#704593' },
    { label: 'Langganan', value: subscription, color: '#d9822b' },
    { label: 'Perusahaan/Sekolah', value: program, color: '#3f76cc' },
    { label: 'Lainnya', value: summary.actual.income - consultation - subscription - program, color: '#c0447a' },
  ]
}

// Hasil: null bila belum ada pembanding, atau { text, tone: '' | 'up' | 'down' }.
export function changeFrom(now, before) {
  if (!before) return null
  const percent = Math.round(((now - before) / Math.abs(before)) * 100)
  if (percent === 0) return { text: 'Sama dengan', tone: '' }
  return percent > 0
    ? { text: `↑ ${percent}% dari`, tone: 'up' }
    : { text: `↓ ${-percent}% dari`, tone: 'down' }
}

/* =========================================
   EKSPOR CSV (dibuka dengan Excel)
========================================= */

// Teks dari pengguna yang diawali = + - @ tidak boleh dijalankan Excel sebagai rumus.
function csvCell(value) {
  let text = String(value ?? '')
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}

export function downloadCsv(filename, rows) {
  const content = rows.map((row) => row.map(csvCell).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
