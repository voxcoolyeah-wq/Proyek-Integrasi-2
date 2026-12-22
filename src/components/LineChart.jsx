import { ICON_PATHS } from './iconPaths'

const WIDTH = 760
const HEIGHT = 270
const LEFT = 58
const RIGHT = 24
const TOP = 22
const BOTTOM = 44

/**
 * Grafik garis sederhana.
 * points: [{ label, value (null bila kosong), title }]
 * ticks: [{ value, label } atau { value, icon }], dari bawah ke atas.
 */
function LineChart({ points, ticks, min, max, label }) {
  const plotWidth = WIDTH - LEFT - RIGHT
  const plotHeight = HEIGHT - TOP - BOTTOM
  const step = plotWidth / Math.max(points.length, 1)
  const x = (index) => LEFT + step * (index + 0.5)
  const y = (value) => TOP + plotHeight * (1 - (value - min) / (max - min))
  const filled = points
    .map((point, index) => ({ ...point, index }))
    .filter((point) => point.value !== null && point.value !== undefined)
  // Label dibuat jarang bila titiknya banyak agar tidak bertumpuk.
  const labelEvery = Math.ceil(points.length / 8)

  return (
    <svg className="line-chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
      {ticks.map((tick) => (
        <g key={tick.value}>
          <line x1={LEFT} x2={WIDTH - RIGHT} y1={y(tick.value)} y2={y(tick.value)} stroke="currentColor" strokeOpacity="0.55" strokeDasharray="3 3" />
          {tick.icon ? (
            <svg x="10" y={y(tick.value) - 13} width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
              <title>{tick.label}</title>
              <path d={ICON_PATHS[tick.icon]} />
            </svg>
          ) : (
            <text x={LEFT - 12} y={y(tick.value) + 5} textAnchor="end">{tick.label}</text>
          )}
        </g>
      ))}
      <path d={`M${LEFT} ${TOP - 14}V${HEIGHT - BOTTOM + 12}H${WIDTH - RIGHT}`} fill="none" stroke="currentColor" strokeWidth="1.5" />

      <polyline
        points={filled.map((point) => `${x(point.index)},${y(point.value)}`).join(' ')}
        fill="none"
        stroke="var(--cm-button)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {filled.map((point) => (
        <circle key={point.index} cx={x(point.index)} cy={y(point.value)} r="6" fill="var(--cm-button)" stroke="#fff" strokeWidth="2">
          <title>{point.title}</title>
        </circle>
      ))}

      {points.map((point, index) =>
        (points.length - 1 - index) % labelEvery === 0 ? (
          <text key={index} x={x(index)} y={HEIGHT - 10} textAnchor="middle" fontWeight={index === points.length - 1 ? 700 : 400}>
            {point.label}
          </text>
        ) : null
      )}
    </svg>
  )
}

export default LineChart
