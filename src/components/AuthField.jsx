import Icon from './Icon'

// Kolom isian ungu dengan ikon, sesuai desain Figma. children: isian pengganti (misalnya select).
function AuthField({ id, label, icon, hint, action, children, ...input }) {
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-input-wrapper">
        <Icon name={icon} size={22} />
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
      <Icon name={shown ? 'eyeOff' : 'eye'} size={20} />
    </button>
  )
}

export function RoleTabs({ role, onChange }) {
  return (
    <div className="auth-tabs" role="group" aria-label="Jenis akun">
      {[['user', 'User'], ['mitra', 'Mitra']].map(([value, label]) => (
        <button
          key={value}
          type="button"
          className={role === value ? 'active' : ''}
          aria-pressed={role === value}
          onClick={() => onChange(value)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export default AuthField
