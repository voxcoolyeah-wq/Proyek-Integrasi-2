import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import '../styles/Home.css'
import CalmMindLogo from '../components/CalmMindLogo'
import CounselorCard from '../components/CounselorCard'
import Icon from '../components/Icon'
import PlanCard from '../components/PlanCard'
import PublicNav from '../components/PublicNav'
import { getCurrentUser, homePath } from '../api/store'
import { useList } from '../api/useList'
import { getActiveCounselors } from '../utils/calmmindData'

const benefits = [
  { icon: 'shieldCheck', title: 'Privasi Terjamin', text: 'Semua sesi konsultasi bersifat rahasia dan aman.' },
  { icon: 'person', title: 'Dukungan Profesional', text: 'Dibimbing oleh psikolog dan konselor berpengalaman.' },
  { icon: 'calendarMonth', title: 'Mudah & Fleksibel', text: 'Pilih jadwal yang sesuai dengan waktumu.' },
  { icon: 'heart', title: 'Ruang Aman', text: 'Tempat berbagi keluhan tanpa dihakimi.' },
]

const services = [
  {
    title: 'Calmmind Protege',
    text: 'Akses layanan ini ditujukan untuk seluruh pelajar, mahasiswa, dan pengajar, untuk layanan dan dukungan kesehatan mental education.',
  },
  {
    title: 'Calmmind Expert',
    text: 'Akses layanan ini ditujukan untuk generasi muda yang sudah memasuki ranah pekerjaan atau fresh graduate yang membutuhkan bimbingan konseling di lingkup pekerjaan.',
  },
]

function Home() {
  const { hash } = useLocation()
  const user = getCurrentUser()
  const counselors = getActiveCounselors(useList('partners')).slice(0, 3)
  const plans = useList('plans').filter((plan) => plan.active && plan.price > 0)
  const articles = useList('articles').filter((item) => item.status === 'Terbit').slice(0, 3)

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [hash])

  return (
    <div className="home">
      <PublicNav
        links={[
          { to: '/#layanan', label: 'Layanan' },
          { to: '/tentang', label: 'About Us' },
          { to: '/#edukasi', label: 'Edukasi' },
          { to: '/#komunitas', label: 'Komunitas' },
        ]}
      />

      <main>
        <section className="home-hero">
          <h1><CalmMindLogo variant="hero" size={560} /></h1>
          <p>Ruang aman untuk mengenali perasaanmu, bercerita, dan bertemu psikolog.</p>
          <div className="home-hero-actions">
            <Link to={user ? homePath(user.role) : '/dashboard'} className="home-hero-button">
              {user ? 'Buka Dashboard' : 'Lihat Fitur CalmMind'}
            </Link>
            {!user && <Link to="/register" className="home-hero-button outline">Daftar Gratis</Link>}
          </div>
        </section>

        <section className="home-stats" aria-label="CalmMind dalam angka">
          <div><strong>20K+</strong><span>Generasi Muda terbantu</span></div>
          <div><strong>100+</strong><span>Psikolog Profesional</span></div>
          <div><strong>4.9/5</strong><span>Rating Kepuasan</span></div>
        </section>

        {counselors.length > 0 && (
          <section className="home-section" id="konselor">
            <h2>Konselor &amp; Psikolog terbaik untukmu</h2>
            <p className="home-lead">Pilih psikolog klinis atau konselor yang paling memahami kebutuhanmu.</p>
            <div className="home-counselors">
              {counselors.map((counselor) => (
                <CounselorCard key={counselor.id} counselor={counselor}>
                  <Link to="/konsultasi" className="counselor-book">Booking Jadwal</Link>
                </CounselorCard>
              ))}
            </div>
          </section>
        )}

        <section className="home-section">
          <h2>Mengapa harus di CalmMind?</h2>
          <div className="home-panel home-benefits">
            {benefits.map((item) => (
              <article key={item.title}>
                <span className="home-benefit-icon"><Icon name={item.icon} size={32} /></span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        {plans.length > 0 && (
          <section className="home-section" id="berlangganan">
            <h2>Akses Fitur Berlangganan untuk pengalaman yang lebih baik</h2>
            <div className="plan-grid">
              {plans.map((plan) => (
                <PlanCard key={plan.id} plan={plan}>
                  <Link to="/berlangganan" className="plan-button">
                    Berlangganan {plan.name}
                  </Link>
                </PlanCard>
              ))}
            </div>
          </section>
        )}

        <section className="home-section" id="layanan">
          <h2>Layanan Kami</h2>
          <div className="home-services">
            {services.map((item) => (
              <article key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        {articles.length > 0 && (
          <section className="home-section" id="edukasi">
            <h2>Edukasi pilihan</h2>
            <div className="home-articles">
              {articles.map((article) => (
                <Link key={article.id} to={`/artikel?baca=${article.id}`}>
                  <span className="cm-tag">{article.category}</span>
                  <h3>{article.title}</h3>
                  <p>{article.excerpt}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="home-section" id="komunitas">
          <div className="home-panel home-community">
            <div>
              <h2>Komunitas CalmMind</h2>
              <p>Berbagi cerita dan saling mendukung bersama anggota lainnya.</p>
            </div>
            <Link to="/community" className="counselor-book">Buka Komunitas</Link>
          </div>
        </section>

        <section className="home-section" id="instansi">
          <div className="home-panel home-community">
            <div>
              <h2>Konseling untuk perusahaan dan sekolah</h2>
              <p>Instansi yang membayar sesi untuk karyawan atau siswa, dan cerita mereka tetap rahasia.</p>
            </div>
            <Link to="/untuk-instansi" className="counselor-book">Lihat Program</Link>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <strong>CALM MIND</strong>
        <span>© {new Date().getFullYear()} Calm Mind Platform. All rights reserved.</span>
        <Link to="/tentang">Tentang</Link>
        <Link to="/register?role=mitra">Daftar sebagai Mitra</Link>
      </footer>
    </div>
  )
}

export default Home
