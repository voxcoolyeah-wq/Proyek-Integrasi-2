import './CalmMindLogo.css'

const ASSETS = '/assets/figma'

/**
 * Logo CalmMind sesuai desain Figma (otak, hati, dan detak).
 * - CalmMindMark: ikon putih di ubin ungu
 * - variant "full": ikon + tulisan CalmMind (+ subjudul opsional)
 * - variant "stacked": logo putih lengkap untuk sidebar dan bilah ungu
 * - variant "hero": logo berwarna untuk halaman depan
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

  if (variant === 'stacked' || variant === 'hero') {
    return (
      <img
        className={`cm-logo-${variant} ${className}`.trim()}
        src={`${ASSETS}/${variant === 'hero' ? 'logo-warna' : 'logo-putih'}.png`}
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
