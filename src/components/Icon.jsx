import { ICON_PATHS } from './iconPaths'

// Ikon satu warna yang mengikuti warna teks. Nama yang tidak dikenal ditampilkan
// apa adanya, jadi menu lama yang memakai simbol teks tetap tampil.
function Icon({ name, size = 22, className = '' }) {
  const path = ICON_PATHS[name]
  if (!path) return <span className={className} aria-hidden="true">{name}</span>

  return (
    <svg
      className={`cm-icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} />
    </svg>
  )
}

export default Icon
