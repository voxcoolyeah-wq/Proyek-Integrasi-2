
import { useState } from 'react'
import AdminLayout from './AdminLayout'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import '../components/Consultation.css'
import { getYoutubeId } from '../components/ArticleCard'
import { addItem, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'


const emptyForm = {
  title: '',
  category: 'Kesehatan Mental',
  author: 'Tim CalmMind',
  status: 'Draft',
  excerpt: '',
  content: '',
  videoUrl: '',
}

const formatDate = (value) =>
  value ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'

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
      content: article.content,
      videoUrl: article.videoUrl || '',
    })
    setNotice('')
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setNotice('')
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

    if (form.videoUrl.trim() && !getYoutubeId(form.videoUrl)) {
      setNotice('Tautan video harus dari YouTube, contoh: https://www.youtube.com/watch?v=...')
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
      >

        <section className="admin-stats-grid">
          <article className="admin-stat-card">
            <Icon name="article" />
            <p>Total Artikel</p>
            <h3>{articles.length}</h3>
          </article>
          <article className="admin-stat-card">
            <Icon name="checkCircle" />
            <p>Artikel Terbit</p>
            <h3>{publishedCount}</h3>
          </article>
          <article className="admin-stat-card">
            <Icon name="pencil" />
            <p>Artikel Draft</p>
            <h3>{draftCount}</h3>
          </article>
        </section>

        {notice && !showForm && <p className="ui-message admin-notice" role="status">{notice}</p>}

        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Daftar Artikel</h2>
              <p>Tambah, ubah, atau hapus konten edukasi.</p>
            </div>

            <button
              type="button"
              className="pm-btn pm-btn-primary"
              onClick={openAddForm}
            >
              + Tambah Artikel
            </button>
          </div>

          <div className="pm-filters">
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

          <div className="pm-table-wrap">
            <table className="pm-table">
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
                        <strong>
                          {article.title}
                        </strong>
                        <small className="admin-clamp">
                          {article.content}
                        </small>
                      </td>

                      <td>{article.category}</td>
                      <td>{article.author}</td>
                      <td className="admin-nowrap">{formatDate(article.date)}</td>

                      <td>
                        <span className={`status-tag ${article.status === 'Terbit' ? 'aktif' : 'menunggu'}`}>
                          {article.status}
                        </span>
                      </td>

                      <td>
                        <div className="pm-row-actions">
                          <button
                            type="button"
                            className="pm-btn pm-btn-ghost pm-btn-sm"
                            onClick={() => openEditForm(article)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="pm-btn pm-btn-danger pm-btn-sm"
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
                    <td colSpan="6">
                      Artikel tidak ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="ui-note">
            Menampilkan {filteredArticles.length} dari {articles.length} artikel
          </p>
        </section>
      </AdminLayout>

      {showForm && (
        <Modal title={editingId !== null ? 'Edit Artikel' : 'Tambah Artikel Baru'} onClose={closeForm}>
          <form className="ks-form" onSubmit={handleSubmit}>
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

          <div className="admin-form-row">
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
            Tautan video YouTube (opsional)
            <input
              type="url"
              value={form.videoUrl}
              onChange={(event) =>
                setForm({ ...form, videoUrl: event.target.value })
              }
              placeholder="https://www.youtube.com/watch?v=..."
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

          {notice && <p className="pm-error" role="alert">{notice}</p>}
          <div className="admin-form-actions">
            <button
              type="button"
              className="ui-button outline"
              onClick={closeForm}
            >
              Batal
            </button>

            <button type="submit" className="ui-button">
              {editingId !== null ? 'Simpan Perubahan' : 'Simpan Artikel'}
            </button>
          </div>
          </form>
        </Modal>
      )}
    </>
  )
}

export default AdminContent