
import { useEffect, useState } from 'react'
import UserLayout from '../User/UserLayout'
import './Profile.css'
import { validateEmail, validateName, validatePhone } from '../utils/validation'

const STORAGE_KEY = 'calmmindUserProfile'

function getInitials(name) {
  return String(name || 'Pengguna')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
}

function Profile() {
  const [profile, setProfile] = useState(() => {
    let savedProfile = {}

    try {
      savedProfile = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '{}'
      )
    } catch {
      savedProfile = {}
    }

    return {
      name:
        savedProfile.name ||
        localStorage.getItem('calmmindUserName') ||
        'Pengguna CalmMind',

      email:
        savedProfile.email ||
        localStorage.getItem('calmmindUserEmail') ||
        '',

      phone: savedProfile.phone || '',
      gender: savedProfile.gender || '',
      birthDate: savedProfile.birthDate || '',
      bio: savedProfile.bio || '',
      photo: savedProfile.photo || '',
    }
  })

  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('success')

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(profile)
    )
  }, [profile])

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

  const handleSubmit = (event) => {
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

    const previousEmail = String(
      localStorage.getItem('calmmindUserEmail') || profile.email
    ).toLowerCase()

    // Memperbarui akun demo
    try {
      const accounts = JSON.parse(
        localStorage.getItem('calmmindAccounts') || '[]'
      )

      if (Array.isArray(accounts)) {
        const updatedAccounts = accounts.map((account) => {
          const currentEmail = String(
            account.email || ''
          ).toLowerCase()

          if (currentEmail === previousEmail) {
            return {
              ...account,
              name: updatedProfile.name,
              email: updatedProfile.email,
              phone: updatedProfile.phone,
              gender: updatedProfile.gender,
            }
          }

          return account
        })

        localStorage.setItem(
          'calmmindAccounts',
          JSON.stringify(updatedAccounts)
        )
      }
    } catch {
      // Akun demo belum tersedia.
    }

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updatedProfile)
    )

    localStorage.setItem(
      'calmmindUserName',
      updatedProfile.name
    )

    localStorage.setItem(
      'calmmindUserEmail',
      updatedProfile.email
    )

    setProfile(updatedProfile)
    setNoticeType('success')
    setNotice('Profil berhasil disimpan!')
  }

  const handleResetPhoto = () => {
    setProfile((current) => ({
      ...current,
      photo: '',
    }))

    setNoticeType('success')
    setNotice('Foto profil akan dihapus setelah disimpan.')
  }

  return (
    <UserLayout>
      <div className="user-profile-page">

        {/* HEADER */}
        <section className="user-profile-heading">
          <div>
            <span className="user-profile-eyebrow">
              AKUN CALMMIND
            </span>

            <h1>Profil Saya</h1>

            <p>
              Kelola informasi pribadi dan preferensi akun
              CalmMind kamu.
            </p>
          </div>

          <div className="user-profile-heading-icon">
            ♡
          </div>
        </section>

        <form
          className="user-profile-form"
          onSubmit={handleSubmit}
        >

          {/* FOTO PROFIL */}
          <section className="profile-card">

            <div className="profile-card-heading">
              <h2>Foto Profil</h2>
              <p>
                Gunakan foto yang membantu kamu mengenali akunmu.
              </p>
            </div>

            <div className="profile-photo-content">

              <div className="profile-avatar-preview">
                {profile.photo ? (
                  <img
                    src={profile.photo}
                    alt="Foto profil pengguna"
                  />
                ) : (
                  <span>{getInitials(profile.name)}</span>
                )}
              </div>

              <div className="profile-photo-actions">

                <strong>
                  {profile.name || 'Pengguna CalmMind'}
                </strong>

                <span>{profile.email}</span>

                <div className="profile-photo-buttons">

                  <label className="profile-upload-button">
                    Unggah Foto

                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                    />
                  </label>

                  {profile.photo && (
                    <button
                      type="button"
                      className="profile-remove-photo"
                      onClick={handleResetPhoto}
                    >
                      Hapus Foto
                    </button>
                  )}

                </div>

                <small>
                  Format gambar umum, maksimal 2 MB.
                </small>

              </div>
            </div>
          </section>

          {/* INFORMASI PRIBADI */}
          <section className="profile-card">

            <div className="profile-card-heading">
              <h2>Informasi Pribadi</h2>
              <p>
                Pastikan informasi akun kamu sudah sesuai.
              </p>
            </div>

            <div className="profile-fields-grid">

              <div className="profile-field">
                <label htmlFor="profile-name">
                  Nama Lengkap
                </label>

                <input
                  id="profile-name"
                  name="name"
                  type="text"
                  value={profile.name}
                  onChange={handleChange}
                  placeholder="Masukkan nama lengkap"
                  maxLength={80}
                  required
                />
              </div>

              <div className="profile-field">
                <label htmlFor="profile-email">
                  Alamat Email
                </label>

                <input
                  id="profile-email"
                  name="email"
                  type="email"
                  value={profile.email}
                  onChange={handleChange}
                  placeholder="nama@email.com"
                  required
                />
              </div>

              <div className="profile-field">
                <label htmlFor="profile-phone">
                  Nomor Telepon
                </label>

                <input
                  id="profile-phone"
                  name="phone"
                  type="tel"
                  value={profile.phone}
                  onChange={handleChange}
                  placeholder="Contoh: 081234567890"
                  maxLength={20}
                />
              </div>

              <div className="profile-field">
                <label htmlFor="profile-gender">
                  Jenis Kelamin
                </label>

                <select
                  id="profile-gender"
                  name="gender"
                  value={profile.gender}
                  onChange={handleChange}
                >
                  <option value="">
                    Pilih jenis kelamin
                  </option>

                  <option value="Laki-laki">
                    Laki-laki
                  </option>

                  <option value="Perempuan">
                    Perempuan
                  </option>

                  <option value="Tidak ingin menyebutkan">
                    Tidak ingin menyebutkan
                  </option>
                </select>
              </div>

              <div className="profile-field">
                <label htmlFor="profile-birthdate">
                  Tanggal Lahir
                </label>

                <input
                  id="profile-birthdate"
                  name="birthDate"
                  type="date"
                  value={profile.birthDate}
                  onChange={handleChange}
                />
              </div>

              <div className="profile-field profile-field-full">
                <label htmlFor="profile-bio">
                  Tentang Saya
                </label>

                <textarea
                  id="profile-bio"
                  name="bio"
                  rows="4"
                  value={profile.bio}
                  onChange={handleChange}
                  placeholder="Tuliskan deskripsi singkat tentang dirimu..."
                  maxLength={300}
                />

                <small>
                  {profile.bio.length}/300 karakter
                </small>
              </div>

            </div>
          </section>

          {/* INFORMASI AKUN */}
          <section className="profile-account-info">
            <div className="profile-account-icon">
              ✓
            </div>

            <div>
              <strong>Informasi Akun</strong>

              <p>
                Perubahan profil disimpan di browser yang
                sedang kamu gunakan. Versi ini belum
                tersinkron dengan database server.
              </p>
            </div>
          </section>

          {/* NOTIFIKASI */}
          {notice && (
            <div
              className={`profile-notice ${noticeType}`}
              role="status"
            >
              {notice}
            </div>
          )}

          {/* TOMBOL SIMPAN */}
          <div className="profile-form-actions">
            <button
              type="submit"
              className="profile-save-button"
            >
              Simpan Perubahan
            </button>
          </div>

        </form>
      </div>
    </UserLayout>
  )
}

export default Profile