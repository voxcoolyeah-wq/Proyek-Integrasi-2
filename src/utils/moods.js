// Lima suasana hati sesuai desain Figma. level: posisi di grafik (atas = 5).
export const MOODS = [
  { value: 'Bahagia', icon: 'happy', level: 5 },
  { value: 'Tenang', icon: 'calm', level: 4 },
  { value: 'Sedih', icon: 'sad', level: 3 },
  { value: 'Marah', icon: 'angry', level: 2 },
  { value: 'Cemas', icon: 'anxious', level: 1 },
]

// Pilihan versi lama yang masih tersimpan di database.
const OLD_MOODS = {
  Senang: { icon: 'happy', level: 5 },
  'Biasa saja': { icon: 'neutral', level: 3.5 },
  Stres: { icon: 'anxious', level: 1 },
}

export const getMood = (name) =>
  MOODS.find((mood) => mood.value === name) || { value: name, icon: 'neutral', level: 3, ...OLD_MOODS[name] }

const dayKey = (date) => new Date(date).toLocaleDateString('en-CA')

export const getTodayEntry = (entries) =>
  entries.find((entry) => dayKey(entry.date) === dayKey(new Date()))

// Catatan terakhir pada setiap hari, dari yang terlama sampai hari ini.
export function getDailyMoods(entries, days) {
  return Array.from({ length: days }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (days - 1 - index))
    return { date, entry: entries.find((item) => dayKey(item.date) === dayKey(date)) }
  })
}
