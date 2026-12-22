import { useMemo, useState } from 'react'
import UserLayout from '../User/UserLayout'
import './Artikel.css'
import { getList, saveBookmarks } from '../api/store'
import { useList, useRefresh } from '../api/useList'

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
  // Artikel berstatus Terbit dari database (dikelola Admin di Manajemen Konten).
  const allArticles = useList('articles')
  const articles = useMemo(
    () =>
      allArticles.filter((item) => {
        const status = String(item.status || '').toLowerCase()
        return status === 'terbit' || status === 'published'
      }),
    [allArticles]
  )
  useRefresh('articles')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Semua')
  const [selectedArticle, setSelectedArticle] = useState(null)
  const [bookmarks, setBookmarks] = useState(() => getList('bookmarks').map(String))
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

  const filteredArticles = articles.filter((item) => {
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
    saveBookmarks(updated)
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