import { useState } from 'react'
import UserLayout from '../User/UserLayout'
import OrgForm from '../instansi/OrgForm'
import OrgMemberPanel from '../instansi/OrgMemberPanel'
import OrgOwnerPanel from '../instansi/OrgOwnerPanel'
import { useList, useRefresh } from '../api/useList'
import '../styles/Premium.css'
import '../styles/Instansi.css'

// Program Instansi di akun User: anggota memesan sesi, PIC mengelola instansinya.
function ProgramInstansi() {
  const owned = useList('organizations').find((item) => item.isOwner)
  useRefresh('organizations,orgMembers,orgPrograms,orgPackages')
  const [choice, setChoice] = useState('')
  const tab = choice || (owned ? 'manage' : 'member')

  return (
    <UserLayout>
      <div className="pm-page">
        <header className="ui-head">
          <h1>Program Instansi</h1>
          <p>Konseling dari perusahaan atau sekolahmu, tanpa membayar dan tetap rahasia.</p>
        </header>

        <div className="ui-pills org-tabs">
          {[
            ['member', 'Saya karyawan / siswa'],
            ['manage', 'Saya mewakili instansi'],
          ].map(([id, label]) => (
            <button
              type="button"
              key={id}
              className={`ui-pill ${tab === id ? 'active' : ''}`}
              aria-pressed={tab === id}
              onClick={() => setChoice(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'member' && <OrgMemberPanel />}
        {tab === 'manage' && owned && <OrgOwnerPanel organization={owned} />}
        {tab === 'manage' && !owned && (
          <section className="pm-panel">
            <h2>Daftarkan instansimu</h2>
            <p>Untuk HRD, guru BK, atau penanggung jawab program. Admin memeriksa datanya sebelum kamu membeli paket.</p>
            <OrgForm onDone={() => setChoice('manage')} />
          </section>
        )}

        <div className="pm-note">
          <strong>Dalam keadaan darurat?</strong> Bila kamu atau orang lain dalam bahaya, hubungi 112,
          hotline kesehatan jiwa 119 ext. 8, atau fasilitas kesehatan terdekat.
        </div>
      </div>
    </UserLayout>
  )
}

export default ProgramInstansi
