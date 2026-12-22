
import { useState } from 'react'
import MitraLayout from './MitraLayout'
import './MitraProfile.css'
import { getPartners } from '../utils/calmmindData'
import AccountSettings from '../components/AccountSettings'
import { updateItem } from '../api/store'

function MitraProfile() {
  const accountName =
    localStorage.getItem('calmmindUserName') || 'Mitra CalmMind'

  const accountEmail =
    localStorage.getItem('calmmindUserEmail') || ''

  const [isEditing, setIsEditing] = useState(false)
  const [message, setMessage] = useState('')

  // Profil Mitra = data konselor miliknya di tabel counselors.
  const [profile, setProfile] = useState(() => {
    const partner = getPartners().find(
      (item) => item.email.toLowerCase() === accountEmail.toLowerCase()
    )

    return {
      id: partner?.id ?? null,
      name: partner?.name || accountName,
      email: partner?.email || accountEmail,
      phone: partner?.phone && partner.phone !== '-' ? partner.phone : '',
      gender: partner?.gender || '',
      specialty: partner?.specialization || '',
      education: partner?.education || '',
      experience: partner?.experience || '',
      biography: partner?.biography || '',
      photo: partner?.photo || '',
    }
  })

  const [form, setForm] = useState(profile)

  const [saving, setSaving] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setMessage('File harus berupa gambar.')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage('Ukuran foto maksimal 2 MB.')
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      setForm((previous) => ({
        ...previous,
        photo: reader.result,
      }))
      setMessage('')
    }

    reader.onerror = () => {
      setMessage('Foto gagal dibaca. Silakan coba kembali.')
    }

    reader.readAsDataURL(file)
  }

  const handleEdit = () => {
    setForm(profile)
    setMessage('')
    setIsEditing(true)
  }

  const handleCancel = () => {
    setForm(profile)
    setMessage('')
    setIsEditing(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')

    if (!form.name.trim()) {
      setMessage('Nama lengkap wajib diisi.')
      return
    }

    if (!form.email.trim()) {
      setMessage('Email wajib diisi.')
      return
    }

    if (form.phone && !/^[0-9+\-\s]{8,20}$/.test(form.phone)) {
      setMessage('Format nomor telepon tidak valid.')
      return
    }

    const updatedProfile = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      biography: form.biography.trim(),
    }

    if (profile.id === null) {
      setMessage('Data konselor untuk akun ini belum ada. Hubungi Admin CalmMind.')
      return
    }

    setSaving(true)
    const saved = await updateItem('partners', profile.id, {
      name: updatedProfile.name,
      email: updatedProfile.email,
      phone: updatedProfile.phone || '-',
      gender: updatedProfile.gender,
      specialization: updatedProfile.specialty || 'Konselor',
      education: updatedProfile.education,
      experience: updatedProfile.experience,
      biography: updatedProfile.biography,
      photo: updatedProfile.photo,
    })
    setSaving(false)

    if (!saved) {
      setMessage('Profil belum tersimpan. Periksa kembali datamu.')
      return
    }

    setProfile(updatedProfile)
    setForm(updatedProfile)

    // Perbarui informasi nama dan email untuk sidebar Mitra.
    localStorage.setItem('calmmindUserName', updatedProfile.name)
    localStorage.setItem('calmmindUserEmail', updatedProfile.email)

    setIsEditing(false)
    setMessage('Profil berhasil diperbarui.')
  }

  const initials = profile.name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()

  return (
    <MitraLayout>
      <div className="mp-page">
        <header className="mp-header">
          <div>
            <div className="mp-breadcrumb">Mitra / Profil Saya</div>
            <h1>Profil Mitra</h1>
            <p>
              Kelola informasi diri dan identitas profesionalmu di CalmMind.
            </p>
          </div>

          {!isEditing && (
            <button
              type="button"
              className="mp-edit-button"
              onClick={handleEdit}
            >
              <span>✎</span> Edit Profil
            </button>
          )}
        </header>

        {message && (
          <div
            className={`mp-message ${
              message.includes('berhasil') ? 'success' : 'error'
            }`}
            role="status"
          >
            {message}
          </div>
        )}

        <section className="mp-profile-banner">
          <div className="mp-banner-decoration">♡</div>

          <div className="mp-banner-content">
            <div className="mp-avatar">
              {profile.photo ? (
                <img src={profile.photo} alt="Foto profil Mitra" />
              ) : (
                <span>{initials || 'CM'}</span>
              )}
            </div>

            <div className="mp-banner-info">
              <span className="mp-banner-label">PROFIL MITRA CALMMIND</span>
              <h2>{profile.name || 'Nama Mitra'}</h2>
              <p>{profile.specialty || 'Spesialisasi belum diisi'}</p>
              <span className="mp-account-status">
                <span></span> Akun Mitra
              </span>
            </div>
          </div>
        </section>

        <form onSubmit={handleSubmit}>
          <section className="mp-card">
            <div className="mp-card-heading">
              <div>
                <h3>Informasi Pribadi</h3>
                <p>Informasi dasar mengenai identitas Mitra.</p>
              </div>
              <span className="mp-heading-icon">♙</span>
            </div>

            {isEditing && (
              <div className="mp-photo-upload">
                <div className="mp-photo-preview">
                  {form.photo ? (
                    <img src={form.photo} alt="Preview foto profil" />
                  ) : (
                    <span>{initials || 'CM'}</span>
                  )}
                </div>

                <div>
                  <label htmlFor="mp-photo">Foto Profil</label>
                  <input
                    id="mp-photo"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                  />
                  <small>Format gambar, ukuran maksimal 2 MB.</small>
                </div>
              </div>
            )}

            <div className="mp-form-grid">
              <div className="mp-field">
                <label htmlFor="mp-name">Nama Lengkap</label>
                <input
                  id="mp-name"
                  name="name"
                  type="text"
                  value={isEditing ? form.name : profile.name}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="Masukkan nama lengkap"
                />
              </div>

              <div className="mp-field">
                <label htmlFor="mp-email">Alamat Email</label>
                <input
                  id="mp-email"
                  name="email"
                  type="email"
                  value={isEditing ? form.email : profile.email}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="nama@email.com"
                />
              </div>

              <div className="mp-field">
                <label htmlFor="mp-phone">Nomor Telepon</label>
                <input
                  id="mp-phone"
                  name="phone"
                  type="tel"
                  value={isEditing ? form.phone : profile.phone}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="Contoh: 081234567890"
                />
              </div>

              <div className="mp-field">
                <label htmlFor="mp-gender">Jenis Kelamin</label>
                <select
                  id="mp-gender"
                  name="gender"
                  value={isEditing ? form.gender : profile.gender}
                  onChange={handleChange}
                  disabled={!isEditing}
                >
                  <option value="">Pilih jenis kelamin</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                  <option value="Tidak ingin menyebutkan">
                    Tidak ingin menyebutkan
                  </option>
                </select>
              </div>
            </div>
          </section>

          <section className="mp-card">
            <div className="mp-card-heading">
              <div>
                <h3>Informasi Profesional</h3>
                <p>Informasi keahlian dan latar belakang profesional.</p>
              </div>
              <span className="mp-heading-icon">✧</span>
            </div>

            <div className="mp-form-grid">
              <div className="mp-field">
                <label htmlFor="mp-specialty">Spesialisasi</label>
                <select
                  id="mp-specialty"
                  name="specialty"
                  value={isEditing ? form.specialty : profile.specialty}
                  onChange={handleChange}
                  disabled={!isEditing}
                >
                  <option value="">Pilih spesialisasi</option>
                  <option value="Psikolog Klinis">
                    Psikolog Klinis
                  </option>
                  <option value="Psikolog Pendidikan">
                    Psikolog Pendidikan
                  </option>
                  <option value="Konselor Kesehatan Mental">
                    Konselor Kesehatan Mental
                  </option>
                  <option value="Konselor Remaja">
                    Konselor Remaja
                  </option>
                  <option value="Konselor Keluarga">
                    Konselor Keluarga
                  </option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div className="mp-field">
                <label htmlFor="mp-education">Pendidikan Terakhir</label>
                <select
                  id="mp-education"
                  name="education"
                  value={isEditing ? form.education : profile.education}
                  onChange={handleChange}
                  disabled={!isEditing}
                >
                  <option value="">Pilih pendidikan</option>
                  <option value="S1">S1</option>
                  <option value="S2">S2</option>
                  <option value="S3">S3</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div className="mp-field">
                <label htmlFor="mp-experience">Pengalaman Profesional</label>
                <input
                  id="mp-experience"
                  name="experience"
                  type="text"
                  value={isEditing ? form.experience : profile.experience}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="Contoh: 3 tahun pengalaman"
                />
              </div>
            </div>

            <div className="mp-field mp-biography-field">
              <label htmlFor="mp-biography">Deskripsi Singkat / Biografi</label>
              <textarea
                id="mp-biography"
                name="biography"
                rows="5"
                value={isEditing ? form.biography : profile.biography}
                onChange={handleChange}
                disabled={!isEditing}
                placeholder="Ceritakan pengalaman, pendekatan layanan, dan informasi profesionalmu..."
              />
              <small>
                Tuliskan informasi profesional secara jelas dan sesuai
                dengan kualifikasi yang kamu miliki.
              </small>
            </div>
          </section>

          {isEditing && (
            <div className="mp-form-actions">
              <button
                type="button"
                className="mp-cancel-button"
                onClick={handleCancel}
              >
                Batal
              </button>

              <button type="submit" className="mp-save-button" disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          )}
        </form>

        <AccountSettings />

        <footer className="mp-footer">
          © 2026 CalmMind. Ruang aman untuk tumbuh dan pulih.
        </footer>
      </div>
    </MitraLayout>
  )
}

export default MitraProfile
