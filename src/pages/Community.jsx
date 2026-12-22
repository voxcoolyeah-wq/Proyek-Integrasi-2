
import { useState } from 'react'
import UserLayout from '../User/UserLayout'
import './Community.css'

import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { requireLogin } from '../api/guest'
import { addItem, callItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'

const categories = [
  'Semua',
  'Kesehatan Mental',
  'Pengembangan Diri',
  'Dukungan',
  'Kehidupan Kampus',
  'Motivasi',
  'Relationship',
  'Keluarga',
]

const reportReasons = [
  'Perundungan atau pelecehan',
  'Ujaran kebencian atau diskriminasi',
  'Konten tidak pantas atau menyinggung',
  'Spam atau promosi berlebihan',
  'Membagikan informasi pribadi',
  'Informasi berbahaya atau menyesatkan',
  'Lainnya',
]

function Community() {
  const currentUser =
    localStorage.getItem('calmmindUserName') || 'Pengguna CalmMind'

  // Postingan komunitas dari database.
  const posts = useList('communityPosts')
  const reports = useList('communityReports')
  useRefresh('communityPosts,communityReports')

  const [activeCategory, setActiveCategory] = useState('Semua')
  const [newPost, setNewPost] = useState('')
  const [newCategory, setNewCategory] = useState('Dukungan')
  const [commentInputs, setCommentInputs] = useState({})
  const [replyInputs, setReplyInputs] = useState({})
  const [replyForms, setReplyForms] = useState({})
  const [expandedComments, setExpandedComments] = useState({})
  const [notice, setNotice] = useState('')

  // STATE LAPORAN
  const [reportTarget, setReportTarget] = useState(null)
  const [reportReason, setReportReason] = useState(
    'Perundungan atau pelecehan'
  )
  const [reportDetails, setReportDetails] = useState('')
  const [reportNotice, setReportNotice] = useState('')

  // STATE UBAH: postingan, komentar, balasan, atau laporan
  const [editTarget, setEditTarget] = useState(null)
  const [editError, setEditError] = useState('')

  const filteredPosts =
    activeCategory === 'Semua'
      ? posts
      : posts.filter((post) => post.category === activeCategory)

  // MEMBUAT POSTINGAN
  const handleCreatePost = async (event) => {
    event.preventDefault()
    if (!requireLogin('berbagi cerita')) return

    if (!newPost.trim()) {
      setNotice('Tuliskan ceritamu terlebih dahulu.')
      return
    }

    if (newPost.trim().length < 10) {
      setNotice('Ceritamu minimal 10 karakter.')
      return
    }

    const post = {
      id: `POST-${Date.now()}`,
      author: currentUser,
      initials: currentUser
        .split(' ')
        .slice(0, 2)
        .map((word) => word[0])
        .join('')
        .toUpperCase(),
      category: newCategory,
      time: new Date().toISOString(),
      content: newPost.trim(),
      likes: 0,
      liked: false,
      comments: [],
      owner: true,
    }

    setNewPost('')
    setActiveCategory('Semua')
    if (await addItem('communityPosts', post)) {
      setNotice('Postingan berhasil dibagikan!')
    } else {
      setNewPost(post.content)
      setNotice('Postingan belum terkirim. Coba lagi.')
    }
  }

  // LIKE POSTINGAN
  const handleLike = (post) => {
    if (!requireLogin('menyukai cerita')) return
    callItem('communityPosts', post.id, 'like', 'PUT', { liked: !post.liked })
  }

  // MENAMBAHKAN KOMENTAR
  const handleComment = (postId) => {
    const content = (commentInputs[postId] || '').trim()

    if (!content) return

    callItem('communityPosts', postId, 'comments', 'POST', { content })

    setCommentInputs((current) => ({
      ...current,
      [postId]: '',
    }))

    setExpandedComments((current) => ({
      ...current,
      [postId]: true,
    }))
  }

  // MEMBALAS KOMENTAR
  const handleReply = (postId, commentId) => {
    const key = `${postId}-${commentId}`
    const content = (replyInputs[key] || '').trim()

    if (!content) return

    callItem('communityPosts', postId, 'comments', 'POST', { content, parentId: commentId })

    setReplyInputs((current) => ({
      ...current,
      [key]: '',
    }))

    setReplyForms((current) => ({
      ...current,
      [key]: false,
    }))
  }

  // MEMBUKA FORM LAPORAN
  const openReportForm = (target) => {
    if (!requireLogin('melaporkan cerita')) return
    setReportTarget(target)
    setReportReason('Perundungan atau pelecehan')
    setReportDetails('')
    setReportNotice('')
  }

  // MENUTUP FORM LAPORAN
  const closeReportForm = () => {
    setReportTarget(null)
    setReportNotice('')
  }

  // MENGIRIM LAPORAN
  const handleSubmitReport = async (event) => {
    event.preventDefault()

    if (!reportTarget) return

    const alreadyReported = reports.some(
      (report) =>
        report.targetId === reportTarget.targetId &&
        report.targetType === reportTarget.targetType &&
        report.status === 'Menunggu'
    )

    if (alreadyReported) {
      setReportNotice(
        'Kamu sudah melaporkan konten ini dan laporan sedang menunggu tinjauan.'
      )
      return
    }

    const newReport = {
      id: `REPORT-${Date.now()}`,
      targetId: reportTarget.targetId,
      postId: reportTarget.postId,
      targetType: reportTarget.targetType,
      reportedAuthor: reportTarget.author,
      reportedContent: reportTarget.content,
      reporter: currentUser,
      reason: reportReason,
      details: reportDetails.trim(),
      status: 'Menunggu',
      createdAt: new Date().toISOString(),
    }

    if (!(await addItem('communityReports', newReport))) {
      setReportNotice('Laporan belum terkirim. Coba lagi.')
      return
    }

    setReportNotice(
      'Laporan berhasil dikirim dan disimpan untuk ditinjau Admin.'
    )

    window.setTimeout(() => {
      setReportTarget(null)
      setReportNotice('')
    }, 1300)
  }

  // MENGUBAH POSTINGAN, KOMENTAR, BALASAN, ATAU LAPORAN
  const openEdit = (target) => {
    setEditTarget(target)
    setEditError('')
  }

  const handleSaveEdit = (event) => {
    event.preventDefault()
    const text = editTarget.text.trim()

    if (editTarget.type === 'post') {
      if (text.length < 10) {
        setEditError('Ceritamu minimal 10 karakter.')
        return
      }
      updateItem('communityPosts', editTarget.id, { content: text, category: editTarget.category })
    } else if (editTarget.type === 'comment') {
      if (!text) {
        setEditError('Komentar tidak boleh kosong.')
        return
      }
      callItem('communityPosts', editTarget.postId, `comments/${encodeURIComponent(editTarget.id)}`, 'PUT', {
        content: text,
      })
    } else {
      updateItem('communityReports', editTarget.id, { reason: editTarget.reason, details: text })
    }
    setEditTarget(null)
  }

  const toggleComments = (postId) => {
    // Server tidak mengirim isi komentar ke pengunjung tanpa akun.
    if (!requireLogin('membaca dan menulis komentar')) return
    setExpandedComments((current) => ({
      ...current,
      [postId]: !current[postId],
    }))
  }

  const toggleReplyForm = (postId, commentId) => {
    const key = `${postId}-${commentId}`

    setReplyForms((current) => ({
      ...current,
      [key]: !current[key],
    }))
  }

  const formatTime = (value) => {
    if (!value || value === 'Cerita komunitas') return value

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
      return 'Postingan komunitas'
    }

    return date.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <UserLayout guest>
      <div className="ui-stack">

        <header className="ui-head">
          <h1>Community Support</h1>
          <p>Berbagi cerita dan saling menguatkan. Kamu tidak sendirian.</p>
        </header>

        <form className="community-compose" onSubmit={handleCreatePost}>
          <label htmlFor="new-post">Buat cerita/pertanyaan baru</label>
          <textarea
            id="new-post"
            value={newPost}
            onChange={(event) => {
              if (!requireLogin('berbagi cerita')) return
              setNewPost(event.target.value)
              setNotice('')
            }}
            placeholder="Apa yang sedang membebani pikiranmu hari ini? Ceritakan di sini..."
            maxLength={1000}
            rows={4}
          />
          <div className="community-compose-bottom">
            <select aria-label="Kategori cerita" value={newCategory} onChange={(event) => setNewCategory(event.target.value)}>
              {categories.filter((item) => item !== 'Semua').map((item) => <option key={item}>{item}</option>)}
            </select>
            <span>{newPost.length}/1000</span>
            <button type="submit" className="ui-button"><Icon name="send" size={20} /> Kirim</button>
          </div>
          {notice && <p className="ui-message" role="status">{notice}</p>}
        </form>

        <section>
          {/* FILTER KATEGORI */}
          <div className="ui-pills">
            {categories.map((category) => (
              <button
                type="button"
                key={category}
                className={activeCategory === category ? 'ui-pill active' : 'ui-pill'}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          {/* DAFTAR POSTING */}
          <div className="community-post-list">
            {filteredPosts.length > 0 ? (
              filteredPosts.map((post) => (
                <article
                  className="community-post-card"
                  key={post.id}
                >
                  <div className="community-post-main">
                    <Avatar name={post.author} size={68} />
                    <div>
                      <strong>{post.author}</strong>
                      <small>Kategori: {post.category}, {formatTime(post.time)}</small>
                      <p>{post.content}</p>
                    </div>
                    {post.owner && (
                      <button
                        type="button"
                        className="community-tool"
                        onClick={() => openEdit({ type: 'post', id: post.id, text: post.content, category: post.category })}
                      >
                        Ubah
                      </button>
                    )}
                  </div>

                  {/* AKSI POSTINGAN */}
                  <div className="community-post-actions">
                    <button
                      type="button"
                      className={post.liked ? 'liked' : ''}
                      onClick={() => handleLike(post)}
                    >
                      <Icon name={post.liked ? 'heartFill' : 'heart'} size={20} /> {post.likes || 0} Suka
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleComments(post.id)}
                    >
                      <Icon name="comment" size={20} /> {post.commentCount ?? post.comments?.length ?? 0} Komentar
                    </button>

                    {!post.owner && (
                      <button
                        type="button"
                        onClick={() =>
                          openReportForm({
                            targetId: post.id,
                            postId: post.id,
                            targetType: 'Postingan',
                            author: post.author,
                            content: post.content,
                          })
                        }
                      >
                        <Icon name="flag" size={20} /> Laporkan
                      </button>
                    )}
                  </div>

                  {/* KOMENTAR */}
                  {expandedComments[post.id] && (
                    <div className="community-comments">

                      {(post.comments || []).map((comment) => {
                        const replyKey = `${post.id}-${comment.id}`
                        const replies = comment.replies || []

                        return (
                          <div
                            className="community-comment"
                            key={comment.id}
                          >
                            <strong>{comment.author}</strong>
                            <p>{comment.content}{comment.edited && <small> (diubah)</small>}</p>

                            <div className="community-comment-tools">
                              <button
                                type="button"
                                className="community-tool"
                                onClick={() =>
                                  toggleReplyForm(post.id, comment.id)
                                }
                              >
                                Balas
                              </button>

                              <span>
                                {replies.length} balasan
                              </span>

                              {comment.owner && (
                                <button
                                  type="button"
                                  className="community-tool"
                                  onClick={() =>
                                    openEdit({ type: 'comment', id: comment.id, postId: post.id, text: comment.content })
                                  }
                                >
                                  Ubah
                                </button>
                              )}

                              {!comment.owner && (
                                <button
                                  type="button"
                                  className="community-tool"
                                  onClick={() =>
                                    openReportForm({
                                      targetId: comment.id,
                                      postId: post.id,
                                      targetType: 'Komentar',
                                      author: comment.author,
                                      content: comment.content,
                                    })
                                  }
                                >
                                  Laporkan
                                </button>
                              )}
                            </div>

                            {/* DAFTAR BALASAN */}
                            {replies.length > 0 && (
                              <div className="community-replies">
                                {replies.map((reply) => (
                                  <div
                                    className="community-reply"
                                    key={reply.id}
                                  >
                                    <strong>{reply.author}</strong>
                                    <p>{reply.content}{reply.edited && <small> (diubah)</small>}</p>

                                    {reply.time && (
                                      <span>
                                        {formatTime(reply.time)}
                                      </span>
                                    )}

                                    {reply.owner && (
                                      <div className="pm-row-actions">
                                        <button
                                          type="button"
                                          className="community-tool"
                                          onClick={() =>
                                            openEdit({ type: 'comment', id: reply.id, postId: post.id, text: reply.content })
                                          }
                                        >
                                          Ubah
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* FORM BALASAN */}
                            {replyForms[replyKey] && (
                              <div className="community-reply-form">
                                <input
                                  type="text"
                                  value={replyInputs[replyKey] || ''}
                                  maxLength={300}
                                  placeholder={`Balas komentar ${comment.author}...`}
                                  onChange={(event) =>
                                    setReplyInputs((current) => ({
                                      ...current,
                                      [replyKey]: event.target.value,
                                    }))
                                  }
                                />

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReply(post.id, comment.id)
                                  }
                                >
                                  Kirim Balasan
                                </button>
                              </div>
                            )}
                          </div>
                        )
                      })}

                      {(post.comments || []).length === 0 && (
                        <p className="community-no-comment">
                          Belum ada komentar. Jadilah yang pertama
                          memberikan dukungan.
                        </p>
                      )}

                      {/* FORM KOMENTAR */}
                      <div className="community-comment-form">
                        <input
                          type="text"
                          placeholder="Tulis komentar..."
                          value={commentInputs[post.id] || ''}
                          maxLength={300}
                          onChange={(event) =>
                            setCommentInputs((current) => ({
                              ...current,
                              [post.id]: event.target.value,
                            }))
                          }
                        />

                        <button
                          type="button"
                          onClick={() => handleComment(post.id)}
                        >
                          Kirim
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))
            ) : (
              <div className="ui-empty">
                <Icon name="comment" size={34} />
                Belum ada cerita di kategori ini. Jadilah orang pertama yang berbagi cerita.
              </div>
            )}
          </div>
        </section>

        {/* MODAL LAPORAN */}
        {reportTarget && (
          <Modal eyebrow="Keamanan komunitas" title={`Laporkan ${reportTarget.targetType}`} onClose={closeReportForm}>
            <p className="ui-text">Laporan ditinjau Admin. Kontennya tidak langsung hilang.</p>
            <div className="pm-session-note">
              <strong>{reportTarget.author}</strong>
              {reportTarget.content}
            </div>
            <form className="ks-form" onSubmit={handleSubmitReport}>
              <label htmlFor="report-reason">Alasan laporan</label>
              <select id="report-reason" value={reportReason} onChange={(event) => setReportReason(event.target.value)}>
                {reportReasons.map((reason) => <option key={reason}>{reason}</option>)}
              </select>
              <label htmlFor="report-details">Keterangan tambahan (opsional)</label>
              <textarea
                id="report-details"
                rows={3}
                maxLength={500}
                value={reportDetails}
                onChange={(event) => setReportDetails(event.target.value)}
                placeholder="Jelaskan alasan laporan jika diperlukan..."
              />
              {reportNotice && <p className="ui-message" role="status">{reportNotice}</p>}
              <div className="ks-nav">
                <button type="button" className="ui-button outline" onClick={closeReportForm}>Batal</button>
                <button type="submit" className="ui-button">Kirim Laporan</button>
              </div>
            </form>
          </Modal>
        )}

        {/* MODAL UBAH */}
        {editTarget && (
          <Modal
            eyebrow="Komunitas"
            title={{ post: 'Ubah postingan', comment: 'Ubah komentar', report: 'Ubah laporan' }[editTarget.type]}
            onClose={() => setEditTarget(null)}
          >
            <form className="ks-form" onSubmit={handleSaveEdit} noValidate>
              {editTarget.type === 'post' && (
                <>
                  <label htmlFor="edit-category">Kategori</label>
                  <select
                    id="edit-category"
                    value={editTarget.category}
                    onChange={(event) => setEditTarget({ ...editTarget, category: event.target.value })}
                  >
                    {categories.filter((item) => item !== 'Semua').map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </>
              )}

              {editTarget.type === 'report' && (
                <>
                  <label htmlFor="edit-reason">Alasan laporan</label>
                  <select
                    id="edit-reason"
                    value={editTarget.reason}
                    onChange={(event) => setEditTarget({ ...editTarget, reason: event.target.value })}
                  >
                    {reportReasons.map((reason) => <option key={reason}>{reason}</option>)}
                  </select>
                </>
              )}

              <label htmlFor="edit-text">
                {editTarget.type === 'report' ? 'Keterangan tambahan (opsional)' : 'Isi'}
              </label>
              <textarea
                id="edit-text"
                rows="5"
                maxLength={{ post: 1000, comment: 300, report: 500 }[editTarget.type]}
                value={editTarget.text}
                onChange={(event) => {
                  setEditTarget({ ...editTarget, text: event.target.value })
                  setEditError('')
                }}
              />
              {editError && <p className="pm-error" role="alert">{editError}</p>}
              <button type="submit" className="ui-button block">Simpan Perubahan</button>
            </form>
          </Modal>
        )}

        {/* LAPORAN SAYA */}
        {reports.length > 0 && (
          <section className="ui-card">
            <h2 className="ui-title">Laporan Saya</h2>
            <p className="ui-text">Laporan bisa diubah selama belum ditinjau Admin.</p>
            {reports.map((report) => (
              <div key={report.id} className="pm-session-note">
                <strong>
                  {report.targetType} oleh {report.reportedAuthor} · {report.status}
                </strong>
                {report.reason}
                {report.details && `: ${report.details}`}
                {report.status === 'Menunggu' && (
                  <div className="pm-row-actions">
                    <button
                      type="button"
                      className="community-tool"
                      onClick={() =>
                        openEdit({ type: 'report', id: report.id, reason: report.reason, text: report.details || '' })
                      }
                    >
                      Ubah
                    </button>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        {/* PEDOMAN KOMUNITAS */}
        <section className="ui-card community-guidelines">
          <h2 className="ui-title">Pedoman Komunitas CalmMind</h2>

          <ul>
            <li>Saling menghormati dan tidak menghakimi.</li>
            <li>Gunakan bahasa yang sopan dan mendukung.</li>
            <li>Jangan membagikan data pribadi atau informasi sensitif.</li>
            <li>Hindari perundungan, ujaran kebencian, dan diskriminasi.</li>
            <li>Hormati privasi dan pengalaman setiap anggota.</li>
          </ul>

          <p>
            Komunitas ini merupakan ruang berbagi dan bukan
            pengganti bantuan profesional. Jika kamu berada
            dalam situasi darurat, hubungi layanan darurat
            atau fasilitas kesehatan terdekat.
          </p>
        </section>

      </div>
    </UserLayout>
  )
}

export default Community