import { useCallback, useState } from 'react'
import { formatRupiah } from '../utils/subscriptionData'

const HEIGHT = 240
const PAD = { top: 16, right: 20, bottom: 30, left: 62 }

const compact = (value) =>
  new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(value)

// Garis bantu dengan angka bulat, selalu mencakup nol.
function niceTicks(values, whole) {
  if (values.every((value) => value === 0)) return whole ? [0, 5] : [0, 100000]
  const min = Math.min(0, ...values)
  const max = Math.max(0, ...values)
  const rough = (max - min) / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  let step = [1, 2, 5, 10].map((unit) => unit * power).find((unit) => unit >= rough)
  if (whole) step = Math.max(1, Math.ceil(step))
  const ticks = []
  for (let tick = Math.floor(min / step) * step; tick < max + step; tick += step) ticks.push(tick)
  return ticks
}

// points: [{ label, values: [angka per seri] }], series: [{ name, color, dashed }]
export function TrendChart({ points, series, label, format = formatRupiah, whole = false }) {
  const [active, setActive] = useState(null)
  // Digambar sesuai lebar wadah agar ukuran huruf sama di layar besar dan HP.
  const [width, setWidth] = useState(640)
  const measure = useCallback((node) => {
    if (!node) return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const ticks = niceTicks(points.flatMap((point) => point.values), whole)
  const low = ticks[0]
  const high = ticks.at(-1)
  const x = (index) => PAD.left + (index * (width - PAD.left - PAD.right)) / (points.length - 1)
  const y = (value) => PAD.top + ((high - value) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom)
  const step = x(1) - x(0)
  const current = active === null ? null : points[active]

  return (
    <div className="fin-chart">
      {series.length > 1 && (
        <div className="fin-legend">
          {series.map((item) => (
            <span key={item.name}>
              <i style={{ borderTop: `3px ${item.dashed ? 'dashed' : 'solid'} ${item.color}` }} />
              {item.name}
            </span>
          ))}
        </div>
      )}
      <div className="fin-chart-plot" ref={measure} onMouseLeave={() => setActive(null)}>
        <svg viewBox={`0 0 ${width} ${HEIGHT}`} role="group" aria-label={label}>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} className={tick === 0 ? 'fin-axis' : 'fin-grid'} />
              <text x={PAD.left - 10} y={y(tick) + 4} textAnchor="end">{compact(tick)}</text>
            </g>
          ))}
          {points.map((point, index) => (
            <text key={point.label} x={x(index)} y={HEIGHT - 8} textAnchor="middle">{point.label}</text>
          ))}
          {current && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={HEIGHT - PAD.bottom} className="fin-crosshair" />}
          {series.map((item, order) => (
            <g key={item.name}>
              <polyline
                points={points.map((point, index) => `${x(index)},${y(point.values[order])}`).join(' ')}
                fill="none"
                stroke={item.color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={item.dashed ? '6 5' : undefined}
              />
              {points.map((point, index) => (
                <circle key={point.label} cx={x(index)} cy={y(point.values[order])} r={active === index ? 5.5 : 4} fill={item.color} stroke="#fff" strokeWidth="2" />
              ))}
            </g>
          ))}
          {points.map((point, index) => (
            <rect
              key={point.label}
              x={x(index) - step / 2}
              y="0"
              width={step}
              height={HEIGHT}
              fill="transparent"
              tabIndex="0"
              role="img"
              aria-label={`${point.title || point.label}: ${series.map((item, order) => `${item.name} ${format(point.values[order])}`).join(', ')}`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            />
          ))}
        </svg>
        {current && (
          <div
            className="fin-tooltip"
            style={{
              left: `${(x(active) / width) * 100}%`,
              transform: `translateX(${active > (points.length - 1) / 2 ? 'calc(-100% - 12px)' : '12px'})`,
            }}
          >
            <strong>{current.title || current.label}</strong>
            {series.map((item, order) => (
              <span key={item.name}>
                <i style={{ background: item.color }} />
                {item.name}: <b>{format(current.values[order])}</b>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// items: [{ label, value, note }]. Batang mendatar dengan angka di ujung baris.
export function BarList({ items, format = formatRupiah, empty }) {
  const max = Math.max(...items.map((item) => item.value), 0)
  if (max === 0) return <div className="pm-empty">{empty}</div>
  return (
    <ul className="fin-bars">
      {items.map((item) => (
        <li key={item.label}>
          <div>
            <span>{item.label}</span>
            <strong>{format(item.value)}</strong>
          </div>
          <span className="fin-bar-track">
            <span style={{ width: `${(Math.max(0, item.value) / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  )
}

const RADIUS = 58
const CIRCLE = 2 * Math.PI * RADIUS

// items: [{ label, value, color }]
export function Donut({ items, label, empty }) {
  const shown = items.filter((item) => item.value > 0)
  const total = shown.reduce((sum, item) => sum + item.value, 0)
  if (total === 0) return <div className="pm-empty">{empty}</div>
  const gap = shown.length > 1 ? 3 : 0
  const slices = shown.map((item, index) => ({
    ...item,
    length: (item.value / total) * CIRCLE,
    start: (shown.slice(0, index).reduce((sum, other) => sum + other.value, 0) / total) * CIRCLE,
  }))

  return (
    <div className="fin-donut">
      <svg viewBox="0 0 150 150" role="img" aria-label={label}>
        {slices.map((item) => (
          <circle
            key={item.label}
            cx="75"
            cy="75"
            r={RADIUS}
            fill="none"
            stroke={item.color}
            strokeWidth="18"
            strokeDasharray={`${Math.max(1, item.length - gap)} ${CIRCLE}`}
            strokeDashoffset={-item.start}
            transform="rotate(-90 75 75)"
          >
            <title>{`${item.label}: ${formatRupiah(item.value)}`}</title>
          </circle>
        ))}
        <text x="75" y="72" textAnchor="middle">Total</text>
        <text x="75" y="90" textAnchor="middle" className="fin-donut-total">{compact(total)}</text>
      </svg>
      <ul>
        {slices.map((item) => (
          <li key={item.label}>
            <i style={{ background: item.color }} />
            <span>{item.label}<small>{formatRupiah(item.value)}</small></span>
            <strong>{Math.round((item.value / total) * 100)}%</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}
