import { useMemo, useState } from 'react'
import UserLayout from '../User/UserLayout'
import './Artikel.css'

const demoArticles = [
  {
    id: 'DEMO001',
    title: 'Mengenal Kesehatan Mental dan Pentingnya Menjaganya',
    category: 'Kesehatan Mental',
    author: 'Tim Edukasi CalmMind',
    date: '2026-11-01',
    excerpt: 'Memahami kesehatan mental merupakan langkah awal untuk mengenali kebutuhan diri dan menjaga kesejahteraan emosional.',
    content: `Kesehatan mental merupakan bagian penting dari kesejahteraan seseorang. Kesehatan mental berkaitan dengan cara kita berpikir, merasakan, mengambil keputusan, menghadapi tekanan, dan menjalin hubungan dengan orang lain.

Menjaga kesehatan mental dapat dimulai dari langkah sederhana, seperti mengenali emosi, menjaga pola istirahat, melakukan aktivitas yang disukai, membangun hubungan yang suportif, serta mencari bantuan ketika diperlukan.

Setiap orang memiliki pengalaman yang berbeda. Karena itu, hindari membandingkan perjalanan diri sendiri dengan orang lain. Berikan ruang bagi diri untuk beristirahat dan berkembang.`,
  },
  {
    id: 'DEMO002',
    title: 'Cara Mengelola Stres di Tengah Kesibukan Kuliah',
    category: 'Manajemen Stres',
    author: 'Tim Edukasi CalmMind',
    date: '2026-11-03',
    excerpt: 'Tugas, ujian, dan kegiatan organisasi dapat terasa berat. Kenali beberapa kebiasaan sederhana untuk membantu mengelola stres.',
    content: `Kesibukan kuliah dapat menghadirkan berbagai tekanan, mulai dari tugas, ujian, kegiatan organisasi, hingga tuntutan pribadi. Stres merupakan respons yang dapat muncul ketika seseorang menghadapi situasi yang dirasa menantang.

Cobalah membagi tugas besar menjadi beberapa langkah kecil. Susun prioritas yang realistis, sisihkan waktu istirahat, dan komunikasikan kebutuhanmu kepada orang yang dipercaya.

Jika stres terasa terus-menerus atau mengganggu aktivitas sehari-hari, pertimbangkan untuk berbicara dengan tenaga profesional.`,
  },
  {
    id: 'DEMO003',
    title: 'Belajar Menerima Diri dan Membangun Kepercayaan Diri',
    category: 'Pengembangan Diri',
    author: 'Tim Edukasi CalmMind',
    date: '2026-11-05',
    excerpt: 'Penerimaan diri membantu kita memahami kelebihan dan kekurangan tanpa harus terus-menerus membandingkan diri.',
    content: `Penerimaan diri adalah proses memahami diri secara lebih utuh, termasuk kelebihan, keterbatasan, dan pengalaman yang telah dilalui.

Mulailah dengan berbicara kepada diri sendiri secara lebih ramah. Hargai kemajuan kecil, tetapkan tujuan yang realistis, dan ingat bahwa setiap orang memiliki proses perkembangan yang berbeda.

Kepercayaan diri tidak harus muncul sekaligus. Ia dapat dibangun melalui pengalaman, latihan, dan dukungan yang sehat.`,
  },
  {
    id: 'DEMO004',
    title: 'Pentingnya Memiliki Lingkungan Pertemanan yang Suportif',
    category: 'Relasi Sosial',
    author: 'Tim Edukasi CalmMind',
    date: '2026-11-07',
    excerpt: 'Hubungan yang saling menghargai dan mendukung dapat menjadi salah satu sumber kekuatan ketika menghadapi masa sulit.',
    content: `Lingkungan pertemanan yang suportif memberikan ruang bagi seseorang untuk didengar, dihargai, dan menjadi diri sendiri.

Pertemanan yang sehat dibangun melalui komunikasi terbuka, rasa saling menghormati, batasan yang jelas, dan kepedulian dua arah.

Kamu tidak harus menceritakan semua hal kepada setiap orang. Pilih orang yang kamu percaya dan tetap jaga batasan pribadi.`,
  },
]

const formatDate = (value) => {
  if (!value) return 'Tanggal tidak tersedia'
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function Artikel() {
  const [articles, setArticles] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('calmmindAdminContent') || '[]')
      if (!Array.isArray(saved)) return demoArticles

      const published = saved.filter((item) => {
        const status = String(item.status || '').toLowerCase()
        return status === 'terbit' || status === 'published'
      })

      return published.length > 0 ? published : demoArticles
    } catch {
      return demoArticles
    }
  })

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Semua')
  const [selectedArticle, setSelectedArticle] = useState(null)
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('calmmindArticleBookmarks') || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })

  const getTitle = (item) => item.title || item.judul || 'Artikel CalmMind'
  const getCategory = (item) => item.category || item.kategori || 'Umum'
  const getAuthor = (item) => item.author || item.penulis || 'Tim CalmMind'
  const getDate = (item) => item.date || item.tanggal || item.createdAt || ''
  const getExcerpt = (item) =>
    item.excerpt || item.description || item.deskripsi || item.content || item.isi || 'Baca artikel ini untuk mengetahui informasi selengkapnya.'
  const getContent = (item) => item.content || item.isi || item.description || item.deskripsi || getExcerpt(item)
  const getId = (item, index) => String(item.id || item._id || `ARTICLE-${index}`)

  const categories = useMemo(
    () => ['Semua', ...new Set(articles.map((item) => getCategory(item)))],
    [articles]
  )

  const filteredArticles = articles.filter((item, index) => {
    const keyword = search.toLowerCase()
    const matchesSearch =
      getTitle(item).toLowerCase().includes(keyword) ||
      getExcerpt(item).toLowerCase().includes(keyword) ||
      getAuthor(item).toLowerCase().includes(keyword)
    const matchesCategory = category === 'Semua' || getCategory(item) === category
    return matchesSearch && matchesCategory
  })

  const toggleBookmark = (article, index) => {
    const id = getId(article, index)
    const updated = bookmarks.includes(id)
      ? bookmarks.filter((item) => item !== id)
      : [...bookmarks, id]

    setBookmarks(updated)
    localStorage.setItem('calmmindArticleBookmarks', JSON.stringify(updated))
  }

  return (
    <UserLayout>
      <div className="article-page">
        <section className="article-hero">
          <div>
            <span className="article-eyebrow">RUANG BELAJAR CALMMIND</span>
            <h1>Artikel & Edukasi</h1>
            <p>
              Temukan informasi dan wawasan untuk membantu kamu lebih memahami
              diri sendiri serta menjaga kesehatan mental.
            </p>
          </div>
          <div className="article-hero-icon" aria-hidden="true">📖</div>
        </section>

        <section className="article-intro">
          <div>
            <span className="article-small-label">PENGETAHUAN UNTUK DIRI SENDIRI</span>
            <h2>Mulai dari memahami, lalu bertumbuh.</h2>
            <p>
              Luangkan waktu untuk membaca dan mengenali berbagai hal yang
              berkaitan dengan kesehatan mental dan pengembangan diri.
            </p>
          </div>
          <div className="article-intro-decoration">✦</div>
        </section>

        <section className="article-list-section">
          <div className="article-section-heading">
            <div>
              <h2>Jelajahi Artikel</h2>
              <p>Pilih topik yang ingin kamu pelajari hari ini.</p>
            </div>
            <span className="article-count">{filteredArticles.length} artikel</span>
          </div>

          <div className="article-filters">
            <input
              type="search"
              placeholder="Cari judul atau topik artikel..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Cari artikel"
            />
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filter kategori artikel"
            >
              {categories.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>

          {filteredArticles.length > 0 ? (
            <div className="article-grid">
              {filteredArticles.map((article, index) => {
                const id = getId(article, index)
                const isBookmarked = bookmarks.includes(id)

                return (
                  <article className="article-card" key={id}>
                    <div className="article-card-top">
                      <span className="article-category">{getCategory(article)}</span>
                      <button
                        type="button"
                        className={`article-bookmark ${isBookmarked ? 'saved' : ''}`}
                        onClick={() => toggleBookmark(article, index)}
                        aria-label={isBookmarked ? 'Hapus dari tersimpan' : 'Simpan artikel'}
                        title={isBookmarked ? 'Hapus dari tersimpan' : 'Simpan artikel'}
                      >
                        {isBookmarked ? '♥' : '♡'}
                      </button>
                    </div>

                    <div className="article-card-illustration" aria-hidden="true">✧</div>
                    <h3>{getTitle(article)}</h3>
                    <p className="article-excerpt">{getExcerpt(article)}</p>

                    <div className="article-meta">
                      <span>{getAuthor(article)}</span>
                      <span>{formatDate(getDate(article))}</span>
                    </div>

                    <button
                      type="button"
                      className="article-read-button"
                      onClick={() => setSelectedArticle(article)}
                    >
                      Baca Selengkapnya <span>→</span>
                    </button>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="article-empty">
              <span>🔎</span>
              <h3>Artikel tidak ditemukan</h3>
              <p>Coba kata kunci atau kategori yang berbeda.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setCategory('Semua')
                }}
              >
                Atur Ulang Pencarian
              </button>
            </div>
          )}
        </section>

        <div className="article-note">
          <strong>Catatan CalmMind</strong>
          <p>
            Artikel ini ditujukan sebagai informasi dan edukasi, bukan pengganti
            diagnosis atau konsultasi dengan tenaga kesehatan profesional.
            Konten contoh pada halaman ini dapat diganti melalui pengelolaan
            artikel di halaman Admin.
          </p>
        </div>

        {selectedArticle && (
          <div
            className="article-modal-overlay"
            onClick={() => setSelectedArticle(null)}
            role="presentation"
          >
            <article
              className="article-modal"
              role="dialog"
              aria-modal="true"
              aria-label={getTitle(selectedArticle)}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="article-modal-close"
                onClick={() => setSelectedArticle(null)}
                aria-label="Tutup artikel"
              >
                ×
              </button>
              <span className="article-category">{getCategory(selectedArticle)}</span>
              <h2>{getTitle(selectedArticle)}</h2>
              <div className="article-modal-meta">
                {getAuthor(selectedArticle)} · {formatDate(getDate(selectedArticle))}
              </div>
              <div className="article-modal-content">
                {String(getContent(selectedArticle)).split('\n').filter(Boolean).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              <button
                type="button"
                className="article-read-button modal-done"
                onClick={() => setSelectedArticle(null)}
              >
                Selesai Membaca
              </button>
            </article>
          </div>
        )}
      </div>
    </UserLayout>
  )
}

export default Artikel