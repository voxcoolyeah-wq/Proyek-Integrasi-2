import { useState } from 'react'
import AdminLayout from './AdminLayout'
import Modal from '../components/Modal'
import { addItem, callItem, getCurrentUser, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { getInitials } from '../utils/calmmindData'

const REPORT_STATUSES = ['Menunggu', 'Ditindak', 'Tidak Melanggar']
const CATEGORIES = ['Kesehatan Mental', 'Pengembangan Diri', 'Dukungan', 'Kehidupan Kampus']

const reportBadge = { Menunggu: 'menunggu', Ditindak: 'ditolak', 'Tidak Melanggar': 'selesai' }

const formatTime = (value) =>
  value
    ? new Date(value).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '-'

function AdminCommunity() {
  const reports = useList('communityReports')
  const posts = useList('communityPosts')
  useRefresh('communityReports,communityPosts')

  const [tab, setTab] = useState('reports')
  const [statusFilter, setStatusFilter] = useState('Menunggu')
  const [search, setSearch] = useState('')
  const [openPostId, setOpenPostId] = useState(null)
  const [editing, setEditing] = useState(null) // null | 'new' | postingan Admin
  const [form, setForm] = useState({ category: CATEGORIES[0], content: '' })
  const [error, setError] = useState('')

  const waitingCount = reports.filter((item) => item.status === 'Menunggu').length
  const visibleReports = reports.filter((item) => statusFilter === 'Semua' || item.status === statusFilter)
  const keyword = search.trim().toLowerCase()
  const visiblePosts = posts.filter((post) =>
    [post.author, post.content, post.category].some((value) => value.toLowerCase().includes(keyword))
  )
  const openPost = posts.find((post) => post.id === openPostId)

  const contentExists = (report) => {
    const post = posts.find((item) => String(item.id) === String(report.postId))
    if (!post || report.targetType === 'Postingan') return Boolean(post)
    return post.comments.some(
      (comment) =>
        comment.id === report.targetId || (comment.replies || []).some((reply) => reply.id === report.targetId)
    )
  }

  const removeReportedContent = async (report) => {
    if (!window.confirm(`Hapus ${report.targetType.toLowerCase()} milik ${report.reportedAuthor}? Tindakan ini permanen.`)) return

    const removed = await (report.targetType === 'Postingan'
      ? removeItem('communityPosts', report.postId)
      : callItem('communityPosts', report.postId, `comments/${encodeURIComponent(report.targetId)}`, 'DELETE'))
    if (removed) updateItem('communityReports', report.id, { status: 'Ditindak' })
  }

  const deleteReport = (report) => {
    if (window.confirm('Hapus laporan ini dari daftar?')) removeItem('communityReports', report.id)
  }

  const deletePost = (post) => {
    if (window.confirm(`Hapus postingan ${post.author}? Komentarnya ikut terhapus permanen.`)) {
      removeItem('communityPosts', post.id)
      setOpenPostId(null)
    }
  }

  const deleteComment = (postId, commentId) => {
    if (window.confirm('Hapus komentar ini?')) {
      callItem('communityPosts', postId, `comments/${encodeURIComponent(commentId)}`, 'DELETE')
    }
  }

  const openForm = (post) => {
    setForm(post ? { category: post.category, content: post.content } : { category: CATEGORIES[0], content: '' })
    setError('')
    setEditing(post || 'new')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const content = form.content.trim()
    if (content.length < 10) {
      setError('Isi postingan minimal 10 karakter.')
      return
    }

    if (editing === 'new') {
      const author = getCurrentUser()?.name || 'Admin CalmMind'
      addItem('communityPosts', {
        id: `POST-${Date.now()}`,
        author,
        initials: getInitials(author),
        category: form.category,
        time: new Date().toISOString(),
        content,
        likes: 0,
        liked: false,
        comments: [],
        owner: true,
      })
    } else {
      updateItem('communityPosts', editing.id, { category: form.category, content })
    }
    setEditing(null)
  }

  return (
    <>
      <AdminLayout
        title="Moderasi Komunitas"
        subtitle="Tinjau laporan pengguna, kelola postingan, dan bagikan pengumuman."
      >
        <div className="pm-row-actions" style={{ marginBottom: 18 }}>
          <button type="button" className={`pm-btn ${tab === 'reports' ? 'pm-btn-primary' : 'pm-btn-ghost'}`} onClick={() => setTab('reports')}>
            Laporan ({waitingCount} menunggu)
          </button>
          <button type="button" className={`pm-btn ${tab === 'posts' ? 'pm-btn-primary' : 'pm-btn-ghost'}`} onClick={() => setTab('posts')}>
            Postingan ({posts.length})
          </button>
        </div>

        {tab === 'reports' && (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Laporan Pengguna</h2>
                <p>Tentukan apakah konten melanggar pedoman komunitas.</p>
              </div>
              <div className="pm-filters" style={{ margin: 0 }}>
                <select aria-label="Filter laporan" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option value="Semua">Semua Laporan</option>
                  {REPORT_STATUSES.map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
            </div>

            {visibleReports.length === 0 ? (
              <div className="pm-empty">Tidak ada laporan di kategori ini.</div>
            ) : (
              <div className="pm-table-wrap">
                <table className="pm-table">
                  <thead>
                    <tr>
                      <th>Konten dilaporkan</th>
                      <th>Alasan</th>
                      <th>Pelapor</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleReports.map((report) => (
                      <tr key={report.id}>
                        <td>
                          <strong>{report.targetType} oleh {report.reportedAuthor}</strong>
                          <small>{report.reportedContent}</small>
                        </td>
                        <td>
                          {report.reason}
                          <small>{report.details}</small>
                        </td>
                        <td>
                          {report.reporter}
                          <small>{formatTime(report.createdAt)}</small>
                        </td>
                        <td>
                          <span className={`pm-badge ${reportBadge[report.status] || ''}`}>{report.status}</span>
                        </td>
                        <td>
                          <div className="pm-row-actions">
                            {contentExists(report) && (
                              <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" onClick={() => removeReportedContent(report)}>
                                Hapus Konten
                              </button>
                            )}
                            {report.status === 'Menunggu' ? (
                              <button
                                type="button"
                                className="pm-btn pm-btn-ghost pm-btn-sm"
                                onClick={() => updateItem('communityReports', report.id, { status: 'Tidak Melanggar' })}
                              >
                                Tidak Melanggar
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="pm-btn pm-btn-ghost pm-btn-sm"
                                  onClick={() => updateItem('communityReports', report.id, { status: 'Menunggu' })}
                                >
                                  Tinjau Ulang
                                </button>
                                <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" onClick={() => deleteReport(report)}>
                                  Hapus Laporan
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {tab === 'posts' && (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Semua Postingan</h2>
                <p>Admin bisa menghapus postingan siapa pun, dan mengubah postingannya sendiri.</p>
              </div>
              <button type="button" className="pm-btn pm-btn-primary" onClick={() => openForm(null)}>
                + Buat Postingan
              </button>
            </div>

            <div className="pm-filters">
              <input
                type="search"
                placeholder="Cari penulis, isi, atau kategori..."
                aria-label="Cari postingan"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            {visiblePosts.length === 0 ? (
              <div className="pm-empty">Tidak ada postingan yang cocok.</div>
            ) : (
              <div className="pm-table-wrap">
                <table className="pm-table">
                  <thead>
                    <tr>
                      <th>Postingan</th>
                      <th>Kategori</th>
                      <th>Interaksi</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePosts.map((post) => (
                      <tr key={post.id}>
                        <td>
                          <strong>{post.author}</strong>
                          <small>{post.content.length > 110 ? `${post.content.slice(0, 110)}...` : post.content}</small>
                        </td>
                        <td>{post.category}</td>
                        <td>
                          {post.likes} dukungan
                          <small>{post.comments.length} komentar</small>
                        </td>
                        <td>
                          <div className="pm-row-actions">
                            <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => setOpenPostId(post.id)}>
                              Lihat
                            </button>
                            {post.owner && (
                              <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => openForm(post)}>
                                Ubah
                              </button>
                            )}
                            <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" onClick={() => deletePost(post)}>
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </AdminLayout>

      {openPost && (
        <Modal eyebrow={openPost.category} title={`Postingan ${openPost.author}`} onClose={() => setOpenPostId(null)}>
          <p style={{ whiteSpace: 'pre-wrap', fontSize: 13.5, lineHeight: 1.7 }}>{openPost.content}</p>
          <strong>Komentar ({openPost.comments.length})</strong>
          {openPost.comments.length === 0 && <p className="ks-hint">Belum ada komentar.</p>}
          {openPost.comments.flatMap((comment) => [
            { ...comment, isReply: false },
            ...(comment.replies || []).map((reply) => ({ ...reply, isReply: true })),
          ]).map((comment) => (
            <div key={comment.id} className="pm-session-note" style={{ marginLeft: comment.isReply ? 22 : 0 }}>
              <strong>{comment.author}</strong>
              {comment.content}
              <div>
                <button type="button" className="pm-link-btn danger" onClick={() => deleteComment(openPost.id, comment.id)}>
                  Hapus {comment.isReply ? 'balasan' : 'komentar'}
                </button>
              </div>
            </div>
          ))}
        </Modal>
      )}

      {editing && (
        <Modal eyebrow="Komunitas" title={editing === 'new' ? 'Buat postingan' : 'Ubah postingan'} onClose={() => setEditing(null)}>
          <form className="ks-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="cm-category">Kategori</label>
            <select id="cm-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
              {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>

            <label htmlFor="cm-content">Isi</label>
            <textarea
              id="cm-content"
              rows="5"
              maxLength={1000}
              value={form.content}
              onChange={(event) => {
                setForm({ ...form, content: event.target.value })
                setError('')
              }}
            />
            {error && <p className="pm-error" role="alert">{error}</p>}
            <button type="submit" className="pm-btn pm-btn-primary pm-btn-block">Simpan</button>
          </form>
        </Modal>
      )}
    </>
  )
}

export default AdminCommunity
