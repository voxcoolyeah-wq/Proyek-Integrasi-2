import { useId } from 'react'
import './CalmMindLogo.css'

const ASSETS = '/assets/figma'

/**
 * Logo CalmMind sesuai desain Figma (otak, hati, dan detak).
 * - CalmMindMark: ikon putih di ubin ungu
 * - variant "full": ikon + tulisan CalmMind (+ subjudul opsional)
 * - variant "stacked": logo putih lengkap untuk sidebar dan bilah ungu
 * - variant "hero": logo berwarna untuk halaman depan, berupa vektor agar tetap tajam
 * - tone "light": tulisan putih untuk latar ungu/gelap
 */
export function CalmMindMark({ size = 40, className = '' }) {
  return (
    <span
      className={`cm-logo-mark ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img src={`${ASSETS}/logo-otak-putih.png`} alt="" />
    </span>
  )
}

// Otak yang menyatu dengan hati dan garis detak.
function HeroLogo({ size, className }) {
  const gradient = useId()

  return (
    <span className={`cm-logo-hero ${className}`.trim()} style={{ width: `min(${size}px, 78vw)` }} role="img" aria-label="CalmMind">
      <svg viewBox="0 0 412 298" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x1="20" y1="250" x2="390" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#5f43a6" />
            <stop offset="0.5" stopColor="#8a64dc" />
            <stop offset="1" stopColor="#d47be6" />
          </linearGradient>
        </defs>
        <path
          d="M82 181C44 188 12 166 12 130C12 108 24 94 42 88C36 50 72 24 112 34C136 6 200 2 228 60C242 32 266 14 305 14C352 14 384 52 384 98C384 180 300 244 243 284L176 222C160 232 126 234 106 214C98 206 90 196 88 180Z"
          fill="#fff"
          fillOpacity="0.72"
        />
        <g stroke={`url(#${gradient})`} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round">
          <path d="M176 214C160 231 126 232 106 214C82 192 86 156 116 146C146 137 186 146 210 112C234 78 242 14 305 14C352 14 384 52 384 98C384 114 381 126 375 138" />
          <path d="M86 180C44 188 12 166 12 130C12 108 24 94 42 88C36 50 72 24 112 34C136 6 200 2 228 58" />
          <path d="M42 88C30 112 42 132 64 132" />
          <path d="M112 34C130 62 118 92 90 94" />
          <path d="M194 62C164 58 146 84 162 110" />
          <path d="M134 184C150 168 182 174 214 172L240 134L268 208L303 86L336 172H398" />
          <path d="M176 222L243 284C288 250 318 226 338 198" />
        </g>
      </svg>
      <span aria-hidden="true">Calm<span>Mind</span></span>
    </span>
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

  if (variant === 'hero') {
    return <HeroLogo size={size} className={className} />
  }

  if (variant === 'stacked') {
    return (
      <img
        className={`cm-logo-stacked ${className}`.trim()}
        src={`${ASSETS}/logo-putih.png`}
        alt="Calm Mind"
        style={{ width: size }}
      />
    )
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
