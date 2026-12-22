import { useState } from 'react'
import { Link } from 'react-router-dom'
import CalmMindLogo from '../components/CalmMindLogo'
import PackageCards from '../instansi/PackageCards'
import { authLink } from '../api/guest'
import { useList } from '../api/useList'
import { ORG_TYPES } from '../utils/orgData'
import '../styles/Premium.css'
import '../styles/Instansi.css'

const STEPS = [
  ['Daftarkan instansi', 'HRD atau guru BK mendaftar dengan akun CalmMind. Admin memeriksa datanya.'],
  ['Pilih paket sesi', 'Bayar sekali lewat Midtrans untuk seluruh kuota sesi.'],
  ['Bagikan kode', 'Karyawan atau siswa bergabung memakai kode instansi.'],
  ['Mulai konseling', 'Mereka memilih konselor dan jadwal sendiri tanpa membayar.'],
]

// Halaman pengenalan untuk calon instansi, bisa dibuka tanpa login.
function UntukInstansi() {
  const packages = useList('orgPackages')
  const [type, setType] = useState('Perusahaan')
  const loggedIn = localStorage.getItem('calmmindUserRole') === 'user'
  const startLink = loggedIn ? '/program-instansi' : authLink('/register', '/program-instansi')

  return (
    <div className="org-public">
      <header className="org-public-header">
        <Link to="/" aria-label="CalmMind beranda"><CalmMindLogo size={40} /></Link>
        <Link to={loggedIn ? '/program-instansi' : authLink('/login', '/program-instansi')} className="pm-btn pm-btn-ghost">
          {loggedIn ? 'Program Instansi' : 'Masuk'}
        </Link>
      </header>

      <main className="pm-page">
        <section className="org-public-hero">
          <h1>Konseling untuk karyawan dan siswa, ditanggung instansimu</h1>
          <p>
            Sediakan sesi konseling pribadi dengan konselor mitra CalmMind. Instansi hanya
            menerima jumlah pemakaian, tidak pernah nama peserta atau isi sesi.
          </p>
          <Link to={startLink} className="pm-btn pm-btn-primary">Daftarkan Instansi</Link>
          {!loggedIn && (
            <small>Buat akun User dulu. Setelah masuk, formulir pendaftaran instansi langsung terbuka.</small>
          )}
        </section>

        <section className="pm-section">
          <div className="pm-section-title"><h2>Cara kerjanya</h2></div>
          <ol className="org-steps">
            {STEPS.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="pm-section">
          <div className="pm-section-title"><h2>Pilihan paket</h2></div>
          <div className="ui-pills org-tabs">
            {ORG_TYPES.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`ui-pill ${type === item.id ? 'active' : ''}`}
                aria-pressed={type === item.id}
                onClick={() => setType(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <PackageCards
            packages={packages.filter((item) => item.type === type && item.active)}
            renderAction={() => (
              <Link to={startLink} className="pm-btn pm-btn-ghost pm-btn-block">Mulai Daftar</Link>
            )}
          />
        </section>
      </main>
    </div>
  )
}

export default UntukInstansi
