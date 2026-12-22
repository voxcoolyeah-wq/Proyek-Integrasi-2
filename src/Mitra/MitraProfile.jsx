
import { useState } from 'react'
import MitraLayout from './MitraLayout'
import '../components/Consultation.css'
import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import { useList } from '../api/useList'
import { getPartners } from '../utils/calmmindData'
import AccountSettings from '../components/AccountSettings'
import { getCurrentUser, loadData, updateItem } from '../api/store'

const SPECIALTIES = [
  'Psikolog Klinis',
  'Psikolog Pendidikan',
  'Konselor Kesehatan Mental',
  'Konselor Remaja',
  'Konselor Keluarga',
  'Lainnya',
]
const EDUCATIONS = ['S1', 'S2', 'S3', 'Lainnya']

// Isian dari Admin yang tidak ada di pilihan tetap ditampilkan.
const withCurrent = (options, current) =>
  current && !options.includes(current) ? [current, ...options] : options

function MitraProfile() {
  const accountName =
    localStorage.getItem('calmmindUserName') || 'Mitra CalmMind'

  const accountEmail =
    localStorage.getItem('calmmindUserEmail') || ''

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

  const handleCancel = () => {
    setForm(profile)
    setMessage('')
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

    // Nama, email, dan foto di sidebar ikut diperbarui.
    localStorage.setItem('calmmindUserEmail', updatedProfile.email)
    await loadData(['partners'], { force: true }).catch(() => {})

    setMessage('Profil berhasil diperbarui.')
  }

  const partner = useList('partners').find((item) => item.id === profile.id)
  const consultations = useList('consultations')
  const articles = useList('articles').filter((item) => item.authorId && item.authorId === getCurrentUser()?.id)
  const hasSchedule = useList('schedules').some((item) => item.type === 'Ketersediaan')

  const checks = [
    ['Informasi pribadi', Boolean(profile.name && profile.phone && profile.gender)],
    ['Informasi profesional', Boolean(profile.specialty && profile.education && profile.experience)],
    ['Tentang saya', Boolean(profile.biography)],
    ['Foto profil', Boolean(profile.photo)],
    ['Jadwal praktik', hasSchedule || (partner?.availableDays || []).length > 0],
  ]
  const complete = Math.round((checks.filter(([, done]) => done).length / checks.length) * 100)
  const changed = JSON.stringify(form) !== JSON.stringify(profile)

  return (
    <MitraLayout>
      <header className="ui-head">
        <h1>Pengaturan Profil</h1>
        <p>Kelola informasi profesional dan ketersediaan layanan Anda.</p>
      </header>

      <div className="ui-side">
        <div className="ui-stack">
          <form className="ui-stack" onSubmit={handleSubmit} noValidate>
            <section className="ui-card m-photo">
              <Avatar name={form.name} photo={form.photo} size={104} />
              <div>
                <h2 className="ui-title">Foto Profil</h2>
                <p className="ui-text">Format gambar JPG atau PNG dengan ukuran maksimal 2 MB.</p>
                <div className="pm-row-actions">
                  <label className="ui-button">
                    Upload Foto Baru
                    <input type="file" accept="image/*" onChange={handlePhotoChange} />
                  </label>
                  {form.photo && <button type="button" className="ui-button outline" onClick={() => setForm({ ...form, photo: '' })}>Hapus</button>}
                </div>
              </div>
            </section>

            <section className="ui-card">
              <h2 className="ui-title icon m-line"><Icon name="person" size={22} /> Informasi Pribadi</h2>
              <div className="m-fields">
                <Field label="Nama Lengkap"><input className="ui-input" name="name" type="text" value={form.name} onChange={handleChange} placeholder="Masukkan nama lengkap" /></Field>
                <Field label="Alamat Email"><input className="ui-input" name="email" type="email" value={form.email} onChange={handleChange} placeholder="nama@email.com" /></Field>
                <Field label="Nomor Telepon"><input className="ui-input" name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="Contoh: 081234567890" /></Field>
                <Field label="Jenis Kelamin">
                  <select className="ui-input" name="gender" value={form.gender} onChange={handleChange}>
                    <option value="">Pilih jenis kelamin</option>
                    <option>Laki-laki</option>
                    <option>Perempuan</option>
                    <option>Tidak ingin menyebutkan</option>
                  </select>
                </Field>
                <Field label="Spesialisasi">
                  <select className="ui-input" name="specialty" value={form.specialty} onChange={handleChange}>
                    <option value="">Pilih spesialisasi</option>
                    {withCurrent(SPECIALTIES, profile.specialty).map((item) => <option key={item}>{item}</option>)}
                  </select>
                </Field>
                <Field label="Pendidikan Terakhir">
                  <select className="ui-input" name="education" value={form.education} onChange={handleChange}>
                    <option value="">Pilih pendidikan</option>
                    {withCurrent(EDUCATIONS, profile.education).map((item) => <option key={item}>{item}</option>)}
                  </select>
                </Field>
                <Field label="Pengalaman Profesional"><input className="ui-input" name="experience" type="text" value={form.experience} onChange={handleChange} placeholder="Contoh: 3 tahun pengalaman" /></Field>
              </div>
            </section>

            <section className="ui-card">
              <div className="ui-row m-line">
                <h2 className="ui-title icon"><Icon name="pencil" size={22} /> Tentang Saya</h2>
                <small>{form.biography.length} / 1000</small>
              </div>
              <textarea className="ui-input m-bio" name="biography" rows="7" maxLength={1000} aria-label="Tentang saya" value={form.biography} onChange={handleChange} placeholder="Ceritakan pengalaman, pendekatan layanan, dan informasi profesionalmu..." />
            </section>

            {message && <p className={`ui-message ${message.includes('berhasil') ? '' : 'error'}`} role="status">{message}</p>}
            <div className="ui-card m-savebar">
              <button type="button" className="ui-button outline" onClick={handleCancel} disabled={!changed || saving}>Batal</button>
              <button type="submit" className="ui-button" disabled={!changed || saving}>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</button>
            </div>
          </form>

          <div className="m-security"><AccountSettings /></div>
        </div>

        <aside className="ui-stack">
          <section className="ui-card m-side-card">
            <span className={`status-tag ${partner?.status === 'Aktif' ? 'aktif' : 'berakhir'}`}>{partner?.status === 'Aktif' ? 'Terverifikasi' : 'Menunggu verifikasi'}</span>
            <h2 className="ui-title">Status Profesional</h2>
            <div className="m-mini-stats">
              <div><small>Total Konsultasi</small><strong>{consultations.length}</strong></div>
              <div><small>Total Artikel</small><strong>{articles.length}</strong></div>
            </div>
            <p className="m-rating">Rating Keseluruhan <span><Icon name="star" size={20} /> {partner?.rating || 'Baru'}</span></p>
          </section>
          <section className="ui-card">
            <h2 className="ui-title">Kelengkapan Profil</h2>
            <div className="m-bar plain"><span>{complete}%<b>{complete === 100 ? 'Lengkap' : 'Belum lengkap'}</b></span><i><b style={{ width: `${complete}%` }} /></i></div>
            <ul className="m-checks">
              {checks.map(([label, done]) => <li key={label} className={done ? 'done' : ''}><Icon name={done ? 'checkCircle' : 'info'} size={18} />{label}</li>)}
            </ul>
          </section>
        </aside>
      </div>
    </MitraLayout>
  )
}

function Field({ label, children }) {
  return <label className="ui-label">{label}{children}</label>
}

export default MitraProfile
