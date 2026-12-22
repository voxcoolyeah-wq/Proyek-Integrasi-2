
import { useState } from 'react'
import { Link } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import AuthField from '../components/AuthField'
import Avatar from '../components/Avatar'
import ConsultationHistory from '../components/ConsultationHistory'
import Icon from '../components/Icon'
import '../Auth.css'
import './Profile.css'
import { validateEmail, validateName, validatePhone } from '../utils/validation'
import AccountSettings from '../components/AccountSettings'
import { getCurrentUser, updateProfile } from '../api/store'
import { useRefresh } from '../api/useList'
import { getActiveSubscription } from '../utils/subscriptionData'

const TABS = [
  { id: 'profil', icon: 'person', label: 'Edit Profil' },
  { id: 'riwayat', icon: 'history', label: 'Riwayat Konsultasi' },
  { id: 'keamanan', icon: 'shieldPerson', label: 'Keamanan Akun' },
]

function Profile() {
  // Data profil diambil dari akun yang sedang login (tabel users).
  const [profile, setProfile] = useState(() => {
    const user = getCurrentUser() || {}

    return {
      name: user.name || 'Pengguna CalmMind',
      email: user.email || '',
      phone: user.phone || '',
      gender: user.gender || '',
      birthDate: user.birthDate || '',
      bio: user.bio || '',
      photo: user.photo || '',
    }
  })

  const [tab, setTab] = useState('profil')
  useRefresh('consultations,subscriptions')
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('success')

  const [saving, setSaving] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target

    setProfile((current) => ({
      ...current,
      [name]: value,
    }))

    setNotice('')
  }

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setNoticeType('error')
      setNotice('Pilih file gambar dengan format yang didukung.')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setNoticeType('error')
      setNotice('Ukuran foto maksimal 2 MB.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      setProfile((current) => ({
        ...current,
        photo: String(reader.result),
      }))

      setNoticeType('success')
      setNotice('Foto berhasil dipilih. Klik Simpan Perubahan.')
    }

    reader.onerror = () => {
      setNoticeType('error')
      setNotice('Foto tidak dapat dibaca. Silakan coba kembali.')
    }

    reader.readAsDataURL(file)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!profile.name.trim() || !profile.email.trim()) {
      setNoticeType('error')
      setNotice('Nama dan email wajib diisi.')
      return
    }

    const fieldError =
      validateName(profile.name) ||
      validateEmail(profile.email) ||
      validatePhone(profile.phone)

    if (fieldError) {
      setNoticeType('error')
      setNotice(fieldError)
      return
    }

    const updatedProfile = {
      ...profile,
      name: profile.name.trim(),
      email: profile.email.trim(),
    }

    setSaving(true)

    try {
      const user = await updateProfile(updatedProfile)
      setProfile({ ...updatedProfile, email: user.email })
      setNoticeType('success')
      setNotice('Profil berhasil disimpan!')
    } catch (saveError) {
      setNoticeType('error')
      setNotice(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const plan = getActiveSubscription(localStorage.getItem('calmmindUserEmail'))

  return (
    <UserLayout>
      <header className="ui-head">
        <h1>Pengaturan Profil</h1>
        <p>Kelola informasi akun Anda dan tinjau aktivitas kesehatan mental Anda.</p>
      </header>

      <div className="profile-grid">
        <aside className="ui-card profile-side">
          <Avatar name={profile.name} photo={profile.photo} size={96} />
          <strong>{getCurrentUser()?.name || profile.name}</strong>
          <span className="ui-tag">{plan ? plan.planName : 'Member'}</span>
          <nav aria-label="Pengaturan profil">
            {TABS.map((item) => (
              <button key={item.id} type="button" className={`ui-pill ${tab === item.id ? 'active' : ''}`} onClick={() => setTab(item.id)}>
                <Icon name={item.icon} size={22} /> {item.label}
              </button>
            ))}
            <Link to="/berlangganan" className="ui-pill"><Icon name="crown" size={22} /> Status Berlangganan</Link>
          </nav>
        </aside>

        {tab === 'riwayat' && (
          <section className="ui-card">
            <h2 className="ui-title profile-title">Sesi Konsultasi</h2>
            <ConsultationHistory />
          </section>
        )}

        {tab === 'keamanan' && <div className="profile-security"><AccountSettings canDelete={false} /></div>}

        {tab === 'profil' && (
          <form className="ui-card profile-form" onSubmit={handleSubmit}>
            <h2 className="ui-title">Informasi Pribadi</h2>

            <div className="profile-photo">
              <Avatar name={profile.name} photo={profile.photo} size={72} />
              <label className="ui-button outline">
                Unggah Foto
                <input type="file" accept="image/*" onChange={handlePhotoChange} />
              </label>
              <small>Format gambar umum, maksimal 2 MB.</small>
            </div>

            <AuthField id="profile-name" label="Nama Lengkap" icon="person" name="name" type="text" value={profile.name} onChange={handleChange} placeholder="Masukkan nama lengkap" maxLength={80} required />
            <AuthField id="profile-email" label="E-mail" icon="mail" name="email" type="email" value={profile.email} onChange={handleChange} placeholder="nama@email.com" required />
            <div className="auth-row">
              <AuthField id="profile-phone" label="Nomor Telepon" icon="phone" name="phone" type="tel" value={profile.phone} onChange={handleChange} placeholder="081234567890" maxLength={20} />
              <AuthField id="profile-birthdate" label="Tanggal Lahir" icon="calendar" name="birthDate" type="date" value={profile.birthDate} onChange={handleChange} />
            </div>
            <AuthField id="profile-gender" label="Jenis Kelamin" icon="gender">
              <select id="profile-gender" name="gender" value={profile.gender} onChange={handleChange}>
                <option value="">Pilih jenis kelamin</option>
                <option>Laki-laki</option>
                <option>Perempuan</option>
                <option>Tidak ingin menyebutkan</option>
              </select>
            </AuthField>
            <label className="ui-label">
              Tentang Saya ({profile.bio.length}/300)
              <textarea className="ui-input" name="bio" rows="4" value={profile.bio} onChange={handleChange} placeholder="Tuliskan deskripsi singkat tentang dirimu..." maxLength={300} />
            </label>

            {notice && <p className={`ui-message ${noticeType === 'error' ? 'error' : ''}`} role="status">{notice}</p>}
            <button type="submit" className="ui-button profile-save" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</button>
          </form>
        )}
      </div>
    </UserLayout>
  )
}

export default Profile
