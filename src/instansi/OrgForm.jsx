import { useState } from 'react'
import { addItem, updateItem } from '../api/store'
import { ORG_TYPES, orgType } from '../utils/orgData'
import { validatePhone } from '../utils/validation'

const emptyForm = {
  name: '',
  type: 'Perusahaan',
  city: '',
  picTitle: '',
  picPhone: '',
  peopleCount: '',
  guardianConsent: false,
}

// Daftarkan instansi baru, atau ubah data instansi (organization) milik PIC.
function OrgForm({ organization, onDone }) {
  const [form, setForm] = useState(
    organization ? { ...organization, peopleCount: String(organization.peopleCount) } : emptyForm
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const type = orgType(form.type)
  // Nama dan jenis yang sudah diverifikasi hanya bisa diubah Admin.
  const verified = organization && ['Aktif', 'Nonaktif'].includes(organization.status)

  const set = (key) => (event) => {
    setForm({ ...form, [key]: event.target.value })
    setError('')
  }

  const validate = () => {
    if (form.name.trim().length < 3) return 'Nama instansi minimal 3 karakter.'
    if (!form.city.trim()) return 'Isi kota instansi.'
    if (!form.picTitle.trim()) return 'Isi jabatanmu di instansi.'
    if (!form.picPhone.trim()) return 'Isi nomor HP yang bisa dihubungi.'
    if (validatePhone(form.picPhone)) return validatePhone(form.picPhone)
    if (!Number(form.peopleCount)) return `Isi perkiraan jumlah ${type.people}.`
    if (form.type === 'Sekolah' && !form.guardianConsent) {
      return 'Centang pernyataan izin orang tua atau wali.'
    }
    return ''
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const problem = validate()
    if (problem) {
      setError(problem)
      return
    }
    const data = {
      name: form.name.trim(),
      type: form.type,
      city: form.city.trim(),
      picTitle: form.picTitle.trim(),
      picPhone: form.picPhone.trim(),
      peopleCount: Number(form.peopleCount),
      guardianConsent: form.type === 'Sekolah' && form.guardianConsent,
    }
    setSaving(true)
    const saved = organization
      ? await updateItem('organizations', organization.id, data)
      : await addItem('organizations', {
          id: `INS-${Date.now()}`,
          ...data,
          status: 'Menunggu Verifikasi',
          isOwner: true,
        })
    if (saved) onDone?.()
    setSaving(false)
  }

  return (
    <form className="ks-form" onSubmit={handleSubmit} noValidate>
      <label htmlFor="org-type">Jenis instansi</label>
      <select id="org-type" value={form.type} onChange={set('type')} disabled={verified}>
        {ORG_TYPES.map((item) => (
          <option key={item.id} value={item.id}>{item.label}</option>
        ))}
      </select>

      <label htmlFor="org-name">Nama instansi</label>
      <input id="org-name" value={form.name} onChange={set('name')} maxLength={160} disabled={verified} />

      <label htmlFor="org-city">Kota</label>
      <input id="org-city" value={form.city} onChange={set('city')} maxLength={80} />

      <label htmlFor="org-title">Jabatanmu</label>
      <input id="org-title" placeholder={type.pic} value={form.picTitle} onChange={set('picTitle')} maxLength={80} />

      <label htmlFor="org-phone">Nomor HP penanggung jawab</label>
      <input id="org-phone" inputMode="tel" placeholder="081234567890" value={form.picPhone} onChange={set('picPhone')} maxLength={20} />

      <label htmlFor="org-people">Perkiraan jumlah {type.people}</label>
      <input
        id="org-people"
        inputMode="numeric"
        value={form.peopleCount}
        onChange={(event) => {
          setForm({ ...form, peopleCount: event.target.value.replace(/\D/g, '').slice(0, 6) })
          setError('')
        }}
      />

      {form.type === 'Sekolah' && (
        <label className="pm-check">
          <input
            type="checkbox"
            checked={form.guardianConsent}
            onChange={(event) => {
              setForm({ ...form, guardianConsent: event.target.checked })
              setError('')
            }}
          />
          Sekolah memastikan siswa di bawah 18 tahun sudah mendapat izin orang tua atau wali
          untuk mengikuti konseling.
        </label>
      )}

      {error && <p className="pm-error" role="alert">{error}</p>}
      <button type="submit" className="pm-btn pm-btn-primary pm-btn-block" disabled={saving}>
        {saving ? 'Menyimpan...' : organization ? 'Simpan' : 'Daftarkan Instansi'}
      </button>
    </form>
  )
}

export default OrgForm
