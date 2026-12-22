
import { useState } from 'react'
import AdminLayout from './AdminLayout'
import './AdminContent.css'
import { addItem, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'


const emptyForm = {
  title: '',
  category: 'Kesehatan Mental',
  author: 'Tim CalmMind',
  status: 'Draft',
  excerpt: '',
  content: ''
}

const CATEGORIES = [
  'Kesehatan Mental',
  'Manajemen Stres',
  'Gaya Hidup Sehat',
  'Hubungan Sosial',
  'Pengembangan Diri',
]

function AdminContent() {
  const articles = useList('articles')
  useRefresh('articles')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('Semua')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ ...emptyForm })
  const [notice, setNotice] = useState('')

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
      excerpt: article.excerpt || '',
      content: article.content
    })
    setNotice('')
    setShowForm(true)
  }

  async function handleSubmit(event) {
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

    const isEditing = editingId !== null
    const saving = isEditing
      ? updateItem('articles', editingId, { ...form, date: today })
      : addItem('articles', { id: `ART-${Date.now()}`, ...form, date: today })

    setShowForm(false)
    setEditingId(null)
    setForm({ ...emptyForm })

    if (await saving) {
      setNotice(isEditing ? 'Artikel berhasil diperbarui.' : 'Artikel berhasil ditambahkan.')
    }
  }

  async function deleteArticle(id) {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin menghapus artikel ini?'
    )

    if (!confirmed) return

    if (await removeItem('articles', id)) {
      setNotice('Artikel berhasil dihapus.')
    }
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
    <>
      <AdminLayout
        title="Manajemen Konten"
        subtitle="Kelola artikel dan edukasi kesehatan mental CalmMind."
        className="content-admin-main"
      >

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
                    {[...new Set([...CATEGORIES, form.category])].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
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
                Ringkasan (opsional, tampil di kartu artikel)
                <input
                  type="text"
                  value={form.excerpt}
                  onChange={(event) =>
                    setForm({ ...form, excerpt: event.target.value })
                  }
                  placeholder="Kosongkan untuk memakai awal isi artikel"
                  maxLength={300}
                />
              </label>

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
      </AdminLayout>
    </>
  )
}

export default AdminContent