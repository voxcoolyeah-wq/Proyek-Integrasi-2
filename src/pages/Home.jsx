
import { useState } from 'react'
import { Link } from 'react-router-dom'
import '../styles/Home.css'
import { getActivePlans } from '../utils/subscriptionData'
import CalmMindLogo, { CalmMindMark } from '../components/CalmMindLogo'

const services = [
  {
    icon: '♡',
    title: 'Konsultasi Online',
    description: 'Temukan dukungan profesional dan konsultasikan kebutuhanmu.',
    link: '/konsultasi',
  },
  {
    icon: '◎',
    title: 'Self Assessment',
    description: 'Kenali kondisi emosional dan kesehatan mentalmu.',
    link: '/self-assessment',
  },
  {
    icon: '◷',
    title: 'Mood Tracker',
    description: 'Catat dan pantau perubahan suasana hatimu.',
    link: '/mood-tracker',
  },
  {
    icon: '✧',
    title: 'Edukasi Mental',
    description: 'Pelajari informasi kesehatan mental dari berbagai artikel.',
    link: '/artikel',
  },
]

const counselors = [
  {
    initials: 'SW',
    name: 'Dr. Setia Wijaya, M.Psi.',
    specialty: 'Konselor Remaja',
    experience: '4 Tahun pengalaman',
    price: 'Rp159.000',
  },
  {
    initials: 'AD',
    name: 'Dr. Ayu Dilla, M.Psi.',
    specialty: 'Konselor Mental',
    experience: '3 Tahun pengalaman',
    price: 'Rp159.000',
  },
  {
    initials: 'JM',
    name: 'Dr. Jully Maham, M.Psi.',
    specialty: 'Konselor Remaja',
    experience: '2 Tahun pengalaman',
    price: 'Rp159.000',
  },
]

const benefits = [
  ['♡', 'Privasi Terjaga', 'Ruang aman untuk bercerita dan mendapatkan dukungan.'],
  ['✧', 'Profesional', 'Dukungan dari tenaga profesional sesuai kebutuhan.'],
  ['◷', 'Fleksibel', 'Akses layanan secara lebih mudah dan praktis.'],
  ['◎', 'Berpusat pada Pengguna', 'Pengalaman yang dirancang untuk menemani perjalananmu.'],
]

// Paket mengikuti data yang dikelola Admin di menu Langganan & Layanan.
const formatPrice = (value) =>
  value === 0
    ? 'Gratis'
    : new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }).format(value)

function SectionTitle({ eyebrow, title, description }) {
  return (
    <div className="cm-section-heading">
      <span className="cm-eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  )
}

function Home() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [plans] = useState(getActivePlans)

  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="cm-home">

      {/* NAVBAR */}
      <header className="cm-navbar">
        <div className="cm-navbar-inner">
          <Link to="/" className="cm-nav-logo" onClick={closeMenu} aria-label="CalmMind beranda">
            <CalmMindLogo size={40} />
          </Link>

          <button
            className="cm-menu-toggle"
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Buka navigasi"
            aria-expanded={menuOpen}
          >
            {menuOpen ? '✕' : '☰'}
          </button>

          <nav className={`cm-nav ${menuOpen ? 'cm-nav-open' : ''}`}>
            <a href="#layanan" onClick={closeMenu}>Layanan</a>
            <a href="#tentang" onClick={closeMenu}>Tentang Kami</a>
            <a href="#konselor" onClick={closeMenu}>Konselor</a>
            <a href="#edukasi" onClick={closeMenu}>Edukasi</a>
            <a href="#komunitas" onClick={closeMenu}>Komunitas</a>

            <div className="cm-mobile-actions">
              <Link to="/login" onClick={closeMenu}>Masuk</Link>
              <Link to="/register" onClick={closeMenu}>Daftar sebagai User</Link>
              <Link to="/login?role=mitra" onClick={closeMenu}>Akses Mitra</Link>
            </div>
          </nav>

          <div className="cm-navbar-actions">
            <Link to="/login" className="cm-nav-login">Masuk</Link>
            <Link to="/register" className="cm-nav-register">Daftar</Link>
          </div>
        </div>
      </header>

      <main>

        {/* HERO */}
        <section className="cm-hero">
          <div className="cm-hero-content">
            <span className="cm-hero-label">
              YOUR MENTAL WELLNESS COMPANION
            </span>

            <h1>
              Tidak apa-apa untuk
              <span> tidak selalu baik-baik saja.</span>
            </h1>

            <p>
              Setiap perasaanmu berarti. CalmMind hadir sebagai ruang aman
              untuk mengenali diri, memahami perasaan, dan menemukan
              dukungan kesehatan mental.
            </p>

            <div className="cm-hero-actions">
              <Link to="/register" className="cm-primary-button">
                Mulai Perjalananmu <span>→</span>
              </Link>
              <a href="#layanan" className="cm-secondary-button">
                Jelajahi Layanan
              </a>
            </div>

            <div className="cm-hero-trust">
              <span>✦</span>
              Ruang aman untuk tumbuh dan memahami diri
            </div>
          </div>

          <div className="cm-hero-visual">
            <div className="cm-hero-decoration cm-decoration-one">✧</div>
            <div className="cm-hero-decoration cm-decoration-two">✦</div>

            <div className="cm-hero-logo-card">
              <div className="cm-hero-brand" role="img" aria-label="Logo CalmMind">
                <CalmMindMark size={96} />
                <span className="cm-hero-brand-word">
                  Calm<span>Mind</span>
                </span>
              </div>
              <div className="cm-hero-note">
                <span>♡</span>
                <div>
                  <strong>Take a moment for yourself</strong>
                  <small>One step at a time.</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STATISTIK */}
        <section className="cm-statistics">
          <div className="cm-stat-item">
            <strong>20K+</strong>
            <span>Generasi Muda Terbantu</span>
          </div>
          <div className="cm-stat-item">
            <strong>100+</strong>
            <span>Psikolog Profesional</span>
          </div>
          <div className="cm-stat-item">
            <strong>4.9/5</strong>
            <span>Rating Kepuasan</span>
          </div>
        </section>

        {/* LAYANAN */}
        <section className="cm-section cm-services" id="layanan">
          <SectionTitle
            eyebrow="LAYANAN CALMMIND"
            title="Dukungan untuk setiap langkahmu"
            description="Pilih layanan yang sesuai dengan kebutuhan dan perjalanan kesehatan mentalmu."
          />

          <div className="cm-service-grid">
            {services.map((service) => (
              <article className="cm-service-card" key={service.title}>
                <div className="cm-service-icon">{service.icon}</div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <Link to={service.link} className="cm-service-link">
                  Pelajari lebih lanjut <span>→</span>
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* KONSELOR */}
        <section className="cm-section cm-counselors" id="konselor">
          <SectionTitle
            eyebrow="TENAGA PROFESIONAL"
            title="Temukan konselor yang tepat untukmu"
            description="Kenali pilihan konselor dan temukan pendampingan yang sesuai dengan kebutuhanmu."
          />

          <div className="cm-counselor-grid">
            {counselors.map((counselor) => (
              <article className="cm-counselor-card" key={counselor.initials}>
                <div className="cm-counselor-top">
                  <div className="cm-counselor-avatar">
                    {counselor.initials}
                  </div>
                  <div className="cm-counselor-info">
                    <span>{counselor.specialty}</span>
                    <h3>{counselor.name}</h3>
                    <small>{counselor.experience}</small>
                  </div>
                </div>

                <div className="cm-counselor-bottom">
                  <div>
                    <small>Biaya konsultasi</small>
                    <strong>{counselor.price}</strong>
                    <small> / sesi</small>
                  </div>
                  <Link to="/login" className="cm-book-button">
                    Lihat Profil
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <p className="cm-demo-note">
            Profil dan harga merupakan data contoh untuk tampilan prototype.
          </p>
        </section>

        {/* ABOUT / BENEFITS */}
        <section className="cm-section cm-benefits" id="tentang">
          <div className="cm-about-layout">
            <div className="cm-about-copy">
              <span className="cm-eyebrow">TENTANG CALMMIND</span>
              <h2>Karena kesehatan mental sama pentingnya dengan kesehatan fisik.</h2>
              <p>
                CalmMind merupakan platform digital yang dirancang untuk
                membantu generasi muda mengenali kondisi diri, memperoleh
                informasi, dan mengakses dukungan kesehatan mental.
              </p>
              <Link to="/register" className="cm-primary-button">
                Kenali CalmMind <span>→</span>
              </Link>
            </div>

            <div className="cm-benefit-grid">
              {benefits.map(([icon, title, description]) => (
                <article className="cm-benefit-card" key={title}>
                  <div className="cm-benefit-icon">{icon}</div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* EDUKASI */}
        <section className="cm-section cm-education" id="edukasi">
          <SectionTitle
            eyebrow="RUANG EDUKASI"
            title="Mulai dengan memahami dirimu"
            description="Temukan informasi yang membantu kamu mengenali emosi dan menjaga kesehatan mental."
          />

          <div className="cm-education-grid">
            <article className="cm-education-card cm-education-main">
              <span className="cm-education-category">SELF DEVELOPMENT</span>
              <div className="cm-education-art">✧</div>
              <h3>Belajar memahami perasaan sendiri</h3>
              <p>
                Mengenali emosi merupakan salah satu langkah awal untuk
                memahami kebutuhan diri.
              </p>
              <Link to="/artikel">Baca selengkapnya →</Link>
            </article>

            <article className="cm-education-card">
              <span className="cm-education-category">MENTAL WELLNESS</span>
              <div className="cm-education-art">♡</div>
              <h3>Menjaga kesehatan mental sehari-hari</h3>
              <p>
                Bangun kebiasaan sederhana untuk menjaga keseimbangan diri.
              </p>
              <Link to="/artikel">Baca selengkapnya →</Link>
            </article>

            <article className="cm-education-card">
              <span className="cm-education-category">SELF CARE</span>
              <div className="cm-education-art">☁</div>
              <h3>Memberikan waktu untuk diri sendiri</h3>
              <p>
                Belajar memberikan ruang untuk beristirahat dan melakukan refleksi.
              </p>
              <Link to="/artikel">Baca selengkapnya →</Link>
            </article>
          </div>
        </section>

        {/* KOMUNITAS */}
        <section className="cm-section cm-community" id="komunitas">
          <div className="cm-community-content">
            <span className="cm-eyebrow">COMMUNITY SUPPORT</span>
            <h2>Kamu tidak harus menghadapi semuanya sendirian.</h2>
            <p>
              Temukan ruang untuk berbagi pengalaman, saling mendukung,
              dan belajar bersama komunitas yang positif.
            </p>
            <Link to="/login" className="cm-primary-button">
              Jelajahi Komunitas <span>→</span>
            </Link>
          </div>
          <div className="cm-community-visual">♡</div>
        </section>

        {/* PAKET */}
        <section className="cm-section cm-subscriptions" id="berlangganan">
          <SectionTitle
            eyebrow="PILIH PAKETMU"
            title="Temukan pengalaman yang sesuai kebutuhanmu"
            description="Pilih paket CalmMind untuk mendapatkan akses layanan yang tersedia."
          />

          <div className="cm-plan-grid">
            {plans.map((plan) => (
              <article
                className={`cm-plan-card ${plan.recommended ? 'cm-plan-featured' : ''}`}
                key={plan.id}
              >
                {plan.recommended && (
                  <span className="cm-plan-recommended">Pilihan populer</span>
                )}

                <h3>{plan.name}</h3>
                <p>{plan.description}</p>

                <div className="cm-plan-price">
                  <strong>{formatPrice(plan.price)}</strong>
                  {plan.price > 0 && <span>{plan.periodLabel}</span>}
                </div>

                <ul>
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <span>✓</span> {feature}
                    </li>
                  ))}
                </ul>

                <Link to="/berlangganan" className="cm-plan-button">
                  {plan.price === 0 ? 'Mulai Gratis' : 'Pilih Paket'}
                </Link>
              </article>
            ))}
          </div>

          <p className="cm-demo-note">
            Harga dan fitur paket diatur Admin CalmMind. Konfirmasi fasilitas
            dan harga sebelum layanan diluncurkan.
          </p>
        </section>

        {/* PERUSAHAAN DAN SEKOLAH */}
        <section className="cm-section cm-partner">
          <div>
            <span className="cm-eyebrow">PROGRAM INSTANSI</span>
            <h2>Konseling untuk perusahaan dan sekolah.</h2>
            <p>
              Sediakan sesi konseling bagi karyawan atau siswa. Instansi yang
              membayar, dan cerita mereka tetap rahasia.
            </p>
          </div>
          <Link to="/untuk-instansi" className="cm-partner-button">
            Lihat Program <span>→</span>
          </Link>
        </section>

        {/* AKSES MITRA */}
        <section className="cm-section cm-partner">
          <div>
            <span className="cm-eyebrow">CALMMIND PARTNER</span>
            <h2>Jadilah bagian dari perjalanan kesehatan mental.</h2>
            <p>
              Bergabunglah sebagai mitra profesional dan bantu lebih banyak
              orang memperoleh dukungan yang mereka butuhkan.
            </p>
          </div>
          <Link to="/login?role=mitra" className="cm-partner-button">
            Akses Mitra <span>→</span>
          </Link>
        </section>

        {/* FINAL CTA */}
        <section className="cm-final-cta">
          <span className="cm-eyebrow">YOUR JOURNEY STARTS HERE</span>
          <h2>Mulai langkah kecil untuk dirimu hari ini.</h2>
          <p>
            Tidak perlu terburu-buru. Setiap langkah kecil tetap berarti.
          </p>
          <Link to="/register" className="cm-primary-button">
            Mulai Bersama CalmMind <span>→</span>
          </Link>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="cm-footer">
        <div className="cm-footer-main">
          <div className="cm-footer-brand">
            <CalmMindLogo size={42} />
            <p>
              Ruang digital untuk mengenali diri, memahami perasaan,
              dan menemukan dukungan kesehatan mental.
            </p>
          </div>

          <div className="cm-footer-column">
            <h3>Jelajahi</h3>
            <a href="#tentang">Tentang Kami</a>
            <a href="#layanan">Layanan</a>
            <a href="#edukasi">Edukasi</a>
            <a href="#komunitas">Komunitas</a>
          </div>

          <div className="cm-footer-column">
            <h3>Akun</h3>
            <Link to="/login">Masuk</Link>
            <Link to="/register">Daftar User</Link>
            <Link to="/login?role=mitra">Akses Mitra</Link>
          </div>
        </div>

        <div className="cm-footer-bottom">
          <span>© {new Date().getFullYear()} CalmMind. All rights reserved.</span>
          <span>Designed for mental wellness.</span>
        </div>
      </footer>
    </div>
  )
}

export default Home
