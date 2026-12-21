
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './AdminDashboard.css'
import './AdminContent.css'

const STORAGE_KEY = 'calmmindAdminContent'

const initialArticles = [
  {
    id: 1,
    title: 'Mengenal Kesehatan Mental pada Generasi Muda',
    category: 'Kesehatan Mental',
    author: 'Tim CalmMind',
    status: 'Terbit',
    date: '2026-10-20',
    content:
      'Kesehatan mental merupakan bagian penting dari kesejahteraan seseorang. Mengenali emosi dan mencari dukungan ketika diperlukan merupakan langkah yang baik untuk menjaga kesehatan mental.'
  },
  {
    id: 2,
    title: 'Cara Mengelola Stres di Tengah Kesibukan',
    category: 'Manajemen Stres',
    author: 'Tim CalmMind',
    status: 'Draft',
    date: '2026-10-22',
    content:
      'Mengelola stres dapat dimulai dengan mengatur waktu, beristirahat secara cukup, melakukan aktivitas yang disukai, dan berbicara dengan orang tepercaya.'
  },
  {
    id: 3,
    title: 'Pentingnya Istirahat dan Tidur yang Cukup',
    category: 'Gaya Hidup Sehat',
    author: 'Tim CalmMind',
    status: 'Terbit',
    date: '2026-10-24',
    content:
      'Istirahat dan tidur yang cukup mendukung konsentrasi, suasana hati, dan aktivitas sehari-hari. Buat rutinitas tidur yang konsisten sesuai kebutuhan tubuh.'
  }
]

const emptyForm = {
  title: '',
  category: 'Kesehatan Mental',
  author: 'Tim CalmMind',
  status: 'Draft',
  content: ''
}

function AdminContent() {
  const navigate = useNavigate()

  const [articles, setArticles] = useState([])
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('Semua')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ ...emptyForm })
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (localStorage.getItem('calmmindAdminLoggedIn') !== 'true') {
      navigate('/login', { replace: true })
      return
    }

    try {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (saved) {
        setArticles(JSON.parse(saved))
      } else {
        setArticles(initialArticles)
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initialArticles))
      }
    } catch {
      setArticles(initialArticles)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialArticles))
    }
  }, [navigate])

  function saveArticles(updatedArticles) {
    setArticles(updatedArticles)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedArticles))
  }

  function openAddForm() {
    setEditingId(null)
    setForm({ ...emptyForm })
    setNotice('')
    setShowForm(true)
  }

  function openEditForm(article) {
    setEditingId(article.id)
    setForm({
      title: article.title,
      category: article.category,
      author: article.author,
      status: article.status,
      content: article.content
    })
    setNotice('')
    setShowForm(true)
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (
      !form.title.trim() ||
      !form.author.trim() ||
      !form.content.trim()
    ) {
      setNotice('Judul, penulis, dan isi artikel wajib diisi.')
      return
    }

    const today = new Date().toLocaleDateString('sv-SE')

    if (editingId !== null) {
      const updatedArticles = articles.map((article) =>
        article.id === editingId
          ? { ...article, ...form, date: today }
          : article
      )

      saveArticles(updatedArticles)
      setNotice('Artikel berhasil diperbarui.')
    } else {
      const newArticle = {
        id: Date.now(),
        ...form,
        date: today
      }

      saveArticles([newArticle, ...articles])
      setNotice('Artikel berhasil ditambahkan.')
    }

    setShowForm(false)
    setEditingId(null)
    setForm({ ...emptyForm })
  }

  function deleteArticle(id) {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin menghapus artikel ini?'
    )

    if (!confirmed) return

    saveArticles(articles.filter((article) => article.id !== id))
    setNotice('Artikel berhasil dihapus.')
  }

  function handleLogout() {
    localStorage.removeItem('calmmindAdminLoggedIn')
    navigate('/login', { replace: true })
  }

  const keyword = search.toLowerCase()

  const filteredArticles = articles.filter((article) => {
    const matchesSearch =
      article.title.toLowerCase().includes(keyword) ||
      article.category.toLowerCase().includes(keyword) ||
      article.author.toLowerCase().includes(keyword)

    const matchesStatus =
      filterStatus === 'Semua' || article.status === filterStatus

    return matchesSearch && matchesStatus
  })

  const publishedCount = articles.filter(
    (article) => article.status === 'Terbit'
  ).length

  const draftCount = articles.filter(
    (article) => article.status === 'Draft'
  ).length

  return (
    <div className="admin-shell content-admin-shell">
      {/* SIDEBAR — mengikuti AdminDashboard.jsx */}
      <aside className="admin-sidebar">
        <Link to="/admin/dashboard" className="admin-brand">
          <span className="admin-brand-icon">C</span>
          <span>
            <strong>CalmMind</strong>
            <small>Admin Panel</small>
          </span>
        </Link>

        <div className="admin-menu-label">MENU UTAMA</div>

        <nav className="admin-nav">
          <Link to="/admin/dashboard" className="admin-nav-link">
            <span>▦</span> Dashboard
          </Link>

          <Link to="/admin/users" className="admin-nav-link">
            <span>♙</span> Manajemen Pengguna
          </Link>

          <Link to="/admin/partners" className="admin-nav-link">
            <span>✚</span> Manajemen Konselor
          </Link>

          <Link
            to="/admin/content"
            className="admin-nav-link active"
            aria-current="page"
          >
            <span>▤</span> Manajemen Konten
          </Link>
          <Link to="/admin/langganan" className="admin-nav-link">
            <span>✦</span> Langganan & Layanan
          </Link>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <small>Admin CalmMind</small>
            </div>
          </div>

          <button
            type="button"
            className="admin-logout"
            onClick={handleLogout}
          >
            <span>↪</span> Keluar
          </button>
        </div>
      </aside>

      {/* KONTEN UTAMA */}
      <main className="admin-main content-admin-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-breadcrumb">
              CalmMind / Manajemen Konten
            </div>
            <h1>Manajemen Konten</h1>
            <p>Kelola artikel dan edukasi kesehatan mental CalmMind.</p>
          </div>

          <div className="admin-topbar-badge">
            <span className="admin-online-dot" />
            Administrator
          </div>
        </header>

        {/* STATISTIK */}
        <section className="content-stats">
          <article className="admin-stat-card content-stat-card">
            <div className="admin-stat-icon purple">▤</div>
            <p>Total Artikel</p>
            <h3>{articles.length}</h3>
            <span>Seluruh artikel</span>
          </article>

          <article className="admin-stat-card content-stat-card">
            <div className="admin-stat-icon green">✓</div>
            <p>Artikel Terbit</p>
            <h3>{publishedCount}</h3>
            <span>Artikel dipublikasikan</span>
          </article>

          <article className="admin-stat-card content-stat-card">
            <div className="admin-stat-icon pink">✎</div>
            <p>Artikel Draft</p>
            <h3>{draftCount}</h3>
            <span>Artikel belum diterbitkan</span>
          </article>
        </section>

        {/* NOTIFIKASI */}
        {notice && (
          <div className="content-notice" role="status">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice('')}
              aria-label="Tutup pesan"
            >
              ×
            </button>
          </div>
        )}

        {/* PANEL DAFTAR ARTIKEL */}
        <section className="admin-panel content-panel">
          <div className="admin-panel-heading content-panel-heading">
            <div>
              <h2>Daftar Artikel</h2>
              <p>Tambah, ubah, atau hapus konten edukasi.</p>
            </div>

            <button
              type="button"
              className="content-primary-btn"
              onClick={openAddForm}
            >
              + Tambah Artikel
            </button>
          </div>

          {/* PENCARIAN DAN FILTER */}
          <div className="content-filters">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari judul, kategori, atau penulis..."
              aria-label="Cari artikel"
            />

            <select
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
              aria-label="Filter status artikel"
            >
              <option value="Semua">Semua Status</option>
              <option value="Terbit">Terbit</option>
              <option value="Draft">Draft</option>
            </select>
          </div>

          {/* FORM TAMBAH DAN EDIT */}
          {showForm && (
            <form className="content-form" onSubmit={handleSubmit}>
              <div className="content-form-heading">
                <h3>
                  {editingId !== null ? 'Edit Artikel' : 'Tambah Artikel Baru'}
                </h3>

                <button
                  type="button"
                  className="content-close-btn"
                  onClick={() => {
                    setShowForm(false)
                    setNotice('')
                  }}
                  aria-label="Tutup formulir"
                >
                  ×
                </button>
              </div>

              <label>
                Judul Artikel
                <input
                  type="text"
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="Masukkan judul artikel"
                  required
                />
              </label>

              <div className="content-form-row">
                <label>
                  Kategori
                  <select
                    value={form.category}
                    onChange={(event) =>
                      setForm({ ...form, category: event.target.value })
                    }
                  >
                    <option>Kesehatan Mental</option>
                    <option>Manajemen Stres</option>
                    <option>Gaya Hidup Sehat</option>
                    <option>Hubungan Sosial</option>
                    <option>Pengembangan Diri</option>
                  </select>
                </label>

                <label>
                  Penulis
                  <input
                    type="text"
                    value={form.author}
                    onChange={(event) =>
                      setForm({ ...form, author: event.target.value })
                    }
                    placeholder="Nama penulis"
                    required
                  />
                </label>

                <label>
                  Status Publikasi
                  <select
                    value={form.status}
                    onChange={(event) =>
                      setForm({ ...form, status: event.target.value })
                    }
                  >
                    <option value="Draft">Draft</option>
                    <option value="Terbit">Terbit</option>
                  </select>
                </label>
              </div>

              <label>
                Isi Artikel
                <textarea
                  value={form.content}
                  onChange={(event) =>
                    setForm({ ...form, content: event.target.value })
                  }
                  placeholder="Tuliskan isi artikel edukasi..."
                  rows={6}
                  required
                />
              </label>

              <div className="content-form-actions">
                <button
                  type="button"
                  className="content-secondary-btn"
                  onClick={() => {
                    setShowForm(false)
                    setNotice('')
                  }}
                >
                  Batal
                </button>

                <button type="submit" className="content-primary-btn">
                  {editingId !== null ? 'Simpan Perubahan' : 'Simpan Artikel'}
                </button>
              </div>
            </form>
          )}

          {/* TABEL ARTIKEL */}
          <div className="content-table-wrap">
            <table className="content-table">
              <thead>
                <tr>
                  <th>Artikel</th>
                  <th>Kategori</th>
                  <th>Penulis</th>
                  <th>Tanggal</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {filteredArticles.length > 0 ? (
                  filteredArticles.map((article) => (
                    <tr key={article.id}>
                      <td>
                        <strong className="content-article-title">
                          {article.title}
                        </strong>
                        <small className="content-article-preview">
                          {article.content}
                        </small>
                      </td>

                      <td>{article.category}</td>
                      <td>{article.author}</td>
                      <td>{article.date}</td>

                      <td>
                        <span
                          className={`content-status ${
                            article.status === 'Terbit'
                              ? 'is-published'
                              : 'is-draft'
                          }`}
                        >
                          {article.status}
                        </span>
                      </td>

                      <td>
                        <div className="content-actions">
                          <button
                            type="button"
                            className="content-edit-btn"
                            onClick={() => openEditForm(article)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="content-delete-btn"
                            onClick={() => deleteArticle(article.id)}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="content-empty">
                      Artikel tidak ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="content-table-footer">
            Menampilkan {filteredArticles.length} dari {articles.length} artikel
          </p>
        </section>

        <footer className="admin-footer">
          © {new Date().getFullYear()} CalmMind Admin Panel
          <span>Pengelolaan konten edukasi kesehatan mental.</span>
        </footer>
      </main>
    </div>
  )
}

export default AdminContent