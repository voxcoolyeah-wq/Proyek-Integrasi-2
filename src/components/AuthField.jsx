import Icon from './Icon'

// Kolom isian dengan ikon. children: isian pengganti (misalnya select).
function AuthField({ id, label, icon, hint, action, children, ...input }) {
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-input-wrapper">
        <Icon name={icon} size={18} />
        {children || <input id={id} {...input} />}
        {action}
      </div>
      {hint}
    </div>
  )
}

export function PasswordToggle({ shown, onToggle }) {
  return (
    <button
      type="button"
      className="auth-toggle-password"
      onClick={onToggle}
      aria-label={shown ? 'Sembunyikan password' : 'Lihat password'}
    >
      {shown ? 'Sembunyikan' : 'Lihat'}
    </button>
  )
}

const ROLES = [
  { value: 'user', label: 'User', icon: '♡', description: 'Mencari dukungan' },
  { value: 'mitra', label: 'Mitra', icon: '✧', description: 'Memberikan layanan' },
]

// Pilihan jenis akun di halaman Daftar.
export function RoleOptions({ role, onChange }) {
  return (
    <div className="auth-role-options" role="group" aria-label="Jenis akun">
      {ROLES.map(({ value, label, icon, description }) => (
        <button
          key={value}
          type="button"
          className={`auth-role-card ${role === value ? 'active' : ''}`.trim()}
          aria-pressed={role === value}
          onClick={() => onChange(value)}
        >
          <span className="auth-role-icon" aria-hidden="true">{icon}</span>
          <span className="auth-role-name">{label}</span>
          <span className="auth-role-description">{description}</span>
          {role === value && <span className="auth-role-check" aria-hidden="true">✓</span>}
        </button>
      ))}
    </div>
  )
}

export default AuthField
