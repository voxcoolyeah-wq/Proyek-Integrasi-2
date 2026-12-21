import { useId } from 'react'
import './CalmMindLogo.css'

/**
 * Logo CalmMind: hati dengan gelombang tenang di dalam ubin ungu.
 * - variant "full": ikon + tulisan CalmMind (+ subjudul opsional)
 * - variant "mark": hanya ikon
 * - tone "light": tulisan putih untuk latar ungu/gelap
 */
export function CalmMindMark({ size = 40, className = '' }) {
  const gradientId = `cm-logo-${useId().replace(/:/g, '')}`

  return (
    <svg
      className={`cm-logo-mark ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="6"
          y1="4"
          x2="58"
          y2="62"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#b886d6" />
          <stop offset="0.55" stopColor="#8c5fae" />
          <stop offset="1" stopColor="#704593" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${gradientId})`} />
      <circle cx="49" cy="15" r="9" fill="#fff" fillOpacity="0.12" />
      <path
        d="M32 50C18.5 41.6 11.5 33.6 11.5 25.2c0-6.3 4.9-11.2 11-11.2 4 0 7.4 2.1 9.5 5.5 2.1-3.4 5.5-5.5 9.5-5.5 6.1 0 11 4.9 11 11.2 0 8.4-7 16.4-20.5 24.8z"
        fill="#fff"
        fillOpacity="0.16"
        stroke="#fff"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path
        d="M17 31.5c3.2 0 4.6-5.5 7.8-5.5s4.6 9 7.2 9 4.6-9 7.2-9 4.6 5.5 7.8 5.5"
        stroke="#fff"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CalmMindLogo({
  variant = 'full',
  size = 40,
  tone = 'dark',
  subtitle,
  className = '',
}) {
  if (variant === 'mark') {
    return <CalmMindMark size={size} className={className} />
  }

  return (
    <span
      className={`cm-logo cm-logo--${tone} ${className}`.trim()}
      style={{ '--cm-logo-size': `${size}px` }}
    >
      <CalmMindMark size={size} />
      <span className="cm-logo-text">
        <strong className="cm-logo-word">
          Calm<span>Mind</span>
        </strong>
        {subtitle && <small className="cm-logo-subtitle">{subtitle}</small>}
      </span>
    </span>
  )
}

export default CalmMindLogo
