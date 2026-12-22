import { useState } from 'react'
import Icon from '../components/Icon'

const toISO = (date) => date.toLocaleDateString('en-CA')
const parse = (value) => new Date(`${value}T00:00:00`)
const shift = (value, days) => {
  const date = parse(value)
  date.setDate(date.getDate() + days)
  return toISO(date)
}

// Senin dari minggu yang memuat tanggal ini.
const weekStart = (value) => shift(value, -((parse(value).getDay() + 6) % 7))
export const getWeek = (value) => Array.from({ length: 7 }, (_, index) => shift(weekStart(value), index))

function getMonthDays(value) {
  const first = weekStart(`${value.slice(0, 7)}-01`)
  const days = Array.from({ length: 42 }, (_, index) => shift(first, index))
  // Buang minggu terakhir bila semuanya sudah bulan berikutnya.
  return days[35].slice(0, 7) === value.slice(0, 7) ? days : days.slice(0, 35)
}

// Kalender mingguan atau bulanan dengan agenda pada tanggal yang dipilih.
function WeekCalendar({ schedules, selected, onSelect, onAdd, onOpen }) {
  const [monthly, setMonthly] = useState(false)
  const today = toISO(new Date())
  const days = monthly ? getMonthDays(selected) : getWeek(selected)
  const agenda = schedules
    .filter((item) => item.date === selected && item.status !== 'Dibatalkan')
    .sort((a, b) => a.start.localeCompare(b.start))

  const move = (direction) => {
    if (!monthly) return onSelect(shift(selected, direction * 7))
    const date = parse(`${selected.slice(0, 7)}-01`)
    date.setMonth(date.getMonth() + direction)
    return onSelect(toISO(date))
  }

  return (
    <section className="m-calendar">
      <header>
        <h3>{parse(selected).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</h3>
        <button type="button" onClick={() => move(-1)} aria-label="Sebelumnya"><Icon name="chevronLeft" size={22} /></button>
        <button type="button" onClick={() => move(1)} aria-label="Berikutnya"><Icon name="chevronRight" size={22} /></button>
        <div className="m-calendar-mode">
          <button type="button" aria-pressed={!monthly} className={monthly ? '' : 'active'} onClick={() => setMonthly(false)}>Mingguan</button>
          <button type="button" aria-pressed={monthly} className={monthly ? 'active' : ''} onClick={() => setMonthly(true)}>Bulanan</button>
        </div>
      </header>

      <div className="m-days">
        {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((name) => <span key={name}>{name}</span>)}
        {days.map((day) => {
          const busy = schedules.some((item) => item.date === day && item.status !== 'Dibatalkan')
          return (
            <button
              key={day}
              type="button"
              className={[day === selected && 'selected', day === today && 'today', day.slice(0, 7) !== selected.slice(0, 7) && 'other'].filter(Boolean).join(' ')}
              aria-pressed={day === selected}
              aria-label={`${parse(day).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}${busy ? ', ada agenda' : ''}`}
              onClick={() => onSelect(day)}
            >
              {parse(day).getDate()}
              {busy && <i />}
            </button>
          )
        })}
      </div>

      <div className="m-agenda">
        {agenda.map((item) => (
          <div className="m-agenda-row" key={item.id}>
            <time>{item.start}</time>
            <button type="button" className={item.type === 'Konsultasi' ? 'session' : 'free'} onClick={() => onOpen(item)}>
              <span><strong>{item.title}</strong><small>{item.type}{item.note && `, ${item.note}`}</small></span>
              <b>{item.start} - {item.end}</b>
            </button>
          </div>
        ))}
        {agenda.length === 0 && <p className="ui-text">Tidak ada agenda pada tanggal ini.</p>}
        {selected >= today && <button type="button" className="ui-link m-add-slot" onClick={onAdd}><Icon name="plus" size={18} /> Buka Slot</button>}
      </div>
    </section>
  )
}

export default WeekCalendar
