import '../styles/Home.css'
import CalmMindLogo from '../components/CalmMindLogo'
import Icon from '../components/Icon'
import PublicNav from '../components/PublicNav'

const values = [
  {
    icon: 'eye',
    title: 'Visi',
    text: 'Menjadi ekosistem kesehatan mental digital nomor satu di Indonesia yang mampu menghapus stigma negatif dan menyediakan ruang pemulihan yang aman bagi semua orang.',
  },
  {
    icon: 'target',
    title: 'Misi',
    text: 'Menyediakan instrumen penilaian mandiri, menghubungkan pengguna dengan psikolog secara efisien, serta membangun komunitas yang suportif dan terjaga privasinya.',
  },
  {
    icon: 'shieldPerson',
    title: 'Privasi & Keamanan',
    text: 'Kami memprioritaskan kerahasiaan Anda. Catatan mood dan hasil asesmen hanya bisa dilihat oleh pemilik akun.',
  },
]

function About() {
  return (
    <div className="home about">
      <PublicNav
        links={[
          { to: '/tentang', label: 'About Us' },
          { to: '/#edukasi', label: 'Edukasi' },
          { to: '/#komunitas', label: 'Komunitas' },
          { to: '/login', label: 'Masuk/Daftar', strong: true },
        ]}
      />

      <main>
        <section className="home-hero">
          <CalmMindLogo variant="hero" size={620} />
          <h1>Your Safe Space for <span>Mental Wellness</span></h1>
          <p>
            Mulai langkah kecil menuju hidup yang lebih sehat. Mari tumbuh bersama melalui
            dukungan, edukasi, dan layanan kesehatan mental yang terpercaya.
          </p>
        </section>

        <section className="home-section">
          <div className="home-panel about-story">
            <h2>“ Tentang Calmmind ”</h2>
            <p>
              <strong>CalmMind</strong> hadir sebagai platform digital kesehatan mental yang
              dirancang khusus untuk mendukung kesejahteraan psikologis generasi muda. Kami
              percaya bahwa setiap individu berhak mendapatkan akses terhadap layanan kesehatan
              mental yang mudah dijangkau, aman, nyaman, dan bebas dari stigma. Di tengah
              meningkatnya tekanan akademik, sosial, finansial, serta berbagai tantangan di era
              digital, banyak generasi muda masih mengalami kesulitan dalam memperoleh bantuan
              profesional.
            </p>
            <p>
              Oleh karena itu, CalmMind hadir sebagai solusi dengan mengintegrasikan berbagai
              layanan kesehatan mental dalam satu platform yang inklusif dan mudah digunakan.
              Melalui pendekatan desain UI/UX yang berfokus pada kenyamanan pengguna, CalmMind
              menyediakan layanan konsultasi profesional, self-assessment, mood tracker, artikel
              edukatif, serta komunitas dukungan sebaya yang dapat diakses kapan saja dan di mana
              saja. Kami berkomitmen untuk menciptakan pengalaman digital yang empatik,
              interaktif, dan terpercaya sehingga setiap pengguna dapat merasa didengar, dipahami,
              dan didukung dalam perjalanan menjaga kesehatan mentalnya. CalmMind bukan hanya
              sebuah platform, tetapi juga sahabat digital yang siap menemani setiap langkah menuju
              kehidupan yang lebih sehat, seimbang, dan bermakna.
            </p>
          </div>
        </section>

        <section className="home-section">
          <h2>“ Nilai Yang Kami Pegang ”</h2>
          <div className="about-values">
            {values.map((item) => (
              <article key={item.title}>
                <span><Icon name={item.icon} size={34} /></span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default About
