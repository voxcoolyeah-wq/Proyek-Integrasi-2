// Program Instansi: konseling untuk perusahaan dan sekolah.
// Aturannya dijaga server di backend/lib/organizations.php.

import { api } from '../api/client'
import { loadData } from '../api/store'

export const ORG_TYPES = [
  { id: 'Perusahaan', label: 'Perusahaan', people: 'karyawan', unit: 'Divisi atau bagian', pic: 'Contoh: HR Manager' },
  { id: 'Sekolah', label: 'Sekolah / Kampus', people: 'siswa', unit: 'Kelas atau jurusan', pic: 'Contoh: Guru BK' },
]

export const orgType = (type) => ORG_TYPES.find((item) => item.id === type) || ORG_TYPES[0]

export const ORG_LISTS = ['organizations', 'orgMembers', 'orgPrograms']

export const reloadOrganizations = (...others) => loadData([...ORG_LISTS, ...others], { force: true })

export const joinOrganization = (body) => api('instansi/join', { method: 'POST', body })
export const bookOrgSession = (body) => api('instansi/sessions', { method: 'POST', body })
export const renewJoinCode = () => api('instansi/code', { method: 'POST' })

export const statusClass = (status) => status.toLowerCase().replaceAll(' ', '-')

const todayISO = () => new Date().toLocaleDateString('en-CA')

export const programStatus = (program) => {
  if (program.status === 'Dibatalkan') return 'Dibatalkan'
  return program.endDate < todayISO() ? 'Berakhir' : 'Aktif'
}

export const formatDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
