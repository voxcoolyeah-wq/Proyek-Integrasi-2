
import { useEffect, useState } from 'react'
import UserLayout from '../User/UserLayout'
import './Community.css'

const STORAGE_KEY = 'calmmindCommunityPosts'
const REPORT_STORAGE_KEY = 'calmmindCommunityReports'

const demoPosts = [
  {
    id: 'POST001',
    author: 'Alya Putri',
    initials: 'AP',
    category: 'Pengembangan Diri',
    time: 'Cerita komunitas',
    content:
      'Akhir-akhir ini aku sedang belajar untuk tidak terlalu keras pada diri sendiri. Ternyata memberikan waktu untuk beristirahat juga merupakan bentuk menghargai diri sendiri. Semangat untuk kita semua! 💜',
    likes: 12,
    liked: false,
    comments: [
      {
        id: 'C001',
        author: 'Nadia',
        content: 'Setuju sekali! Jangan lupa apresiasi diri sendiri.',
        replies: [],
      },
    ],
    owner: false,
  },
  {
    id: 'POST002',
    author: 'Rizky Ramadhan',
    initials: 'RR',
    category: 'Kesehatan Mental',
    time: 'Cerita komunitas',
    content:
      'Minggu ini cukup melelahkan karena banyak tugas. Aku mencoba membuat daftar prioritas agar semuanya terasa lebih teratur. Ternyata membagi pekerjaan menjadi bagian kecil cukup membantu.',
    likes: 8,
    liked: false,
    comments: [],
    owner: false,
  },
  {
    id: 'POST003',
    author: 'Dinda Maharani',
    initials: 'DM',
    category: 'Dukungan',
    time: 'Cerita komunitas',
    content:
      'Untuk siapa pun yang sedang berjuang hari ini, kamu tidak harus menyelesaikan semuanya sekaligus. Satu langkah kecil tetap merupakan kemajuan. 🌷',
    likes: 20,
    liked: false,
    comments: [
      {
        id: 'C002',
        author: 'Maya',
        content: 'Terima kasih sudah mengingatkan hal ini.',
        replies: [],
      },
      {
        id: 'C003',
        author: 'Bima',
        content: 'Semangat semuanya!',
        replies: [],
      },
    ],
    owner: false,
  },
]

const categories = [
  'Semua',
  'Kesehatan Mental',
  'Pengembangan Diri',
  'Dukungan',
  'Kehidupan Kampus',
]

function Community() {
  const currentUser =
    localStorage.getItem('calmmindUserName') || 'Pengguna CalmMind'

  const [posts, setPosts] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || 'null'
      )

      return Array.isArray(saved) ? saved : demoPosts
    } catch {
      return demoPosts
    }
  })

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

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts))
  }, [posts])

  const filteredPosts =
    activeCategory === 'Semua'
      ? posts
      : posts.filter((post) => post.category === activeCategory)

  // MEMBUAT POSTINGAN
  const handleCreatePost = (event) => {
    event.preventDefault()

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

    setPosts((current) => [post, ...current])
    setNewPost('')
    setNotice('Postingan berhasil dibagikan!')
    setActiveCategory('Semua')
  }

  // LIKE POSTINGAN
  const handleLike = (postId) => {
    setPosts((current) =>
      current.map((post) => {
        if (post.id !== postId) return post

        const liked = !post.liked

        return {
          ...post,
          liked,
          likes: Math.max(
            0,
            (post.likes || 0) + (liked ? 1 : -1)
          ),
        }
      })
    )
  }

  // MENAMBAHKAN KOMENTAR
  const handleComment = (postId) => {
    const content = (commentInputs[postId] || '').trim()

    if (!content) return

    const comment = {
      id: `COMMENT-${Date.now()}`,
      author: currentUser,
      content,
      replies: [],
      time: new Date().toISOString(),
    }

    setPosts((current) =>
      current.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: [...(post.comments || []), comment],
            }
          : post
      )
    )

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

    const reply = {
      id: `REPLY-${Date.now()}`,
      author: currentUser,
      content,
      time: new Date().toISOString(),
    }

    setPosts((current) =>
      current.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: (post.comments || []).map((comment) =>
                comment.id === commentId
                  ? {
                      ...comment,
                      replies: [
                        ...(comment.replies || []),
                        reply,
                      ],
                    }
                  : comment
              ),
            }
          : post
      )
    )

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
  const handleSubmitReport = (event) => {
    event.preventDefault()

    if (!reportTarget) return

    let reports = []

    try {
      const savedReports = JSON.parse(
        localStorage.getItem(REPORT_STORAGE_KEY) || '[]'
      )

      reports = Array.isArray(savedReports)
        ? savedReports
        : []
    } catch {
      reports = []
    }

    const alreadyReported = reports.some(
      (report) =>
        report.reporter === currentUser &&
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

    localStorage.setItem(
      REPORT_STORAGE_KEY,
      JSON.stringify([newReport, ...reports])
    )

    setReportNotice(
      'Laporan berhasil dikirim dan disimpan untuk ditinjau Admin.'
    )

    window.setTimeout(() => {
      setReportTarget(null)
      setReportNotice('')
    }, 1300)
  }

  // MENGHAPUS POSTINGAN SENDIRI
  const handleDeletePost = (postId) => {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin menghapus postingan ini?'
    )

    if (!confirmed) return

    setPosts((current) =>
      current.filter((post) => post.id !== postId)
    )
  }

  const toggleComments = (postId) => {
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
    <UserLayout>
      <div className="community-page">

        {/* HEADER */}
        <section className="community-header">
          <div>
            <span className="community-eyebrow">
              CALMMIND COMMUNITY
            </span>

            <h1>Ruang Cerita & Dukungan</h1>

            <p>
              Terhubung, berbagi cerita, dan saling menguatkan
              dalam perjalanan menjaga kesehatan mental.
            </p>
          </div>

          <div className="community-header-icon">
            💜
          </div>
        </section>

        {/* INFORMASI KOMUNITAS */}
        <section className="community-welcome">
          <div className="community-welcome-icon">♡</div>

          <div>
            <h2>Kamu tidak sendirian.</h2>
            <p>
              Setiap cerita memiliki arti. Mari ciptakan ruang
              yang aman, nyaman, dan saling menghargai.
            </p>
          </div>
        </section>

        {/* FORM POSTING */}
        <section className="community-create-card">
          <div className="community-section-title">
            <h2>Bagikan Ceritamu</h2>
            <p>Apa yang ingin kamu bagikan hari ini?</p>
          </div>

          <form onSubmit={handleCreatePost}>
            <textarea
              value={newPost}
              onChange={(event) => {
                setNewPost(event.target.value)
                setNotice('')
              }}
              placeholder="Tuliskan cerita, pengalaman, atau pesan positifmu di sini..."
              maxLength={1000}
              rows={4}
            />

            <div className="community-compose-bottom">
              <div className="community-compose-category">
                <label htmlFor="post-category">
                  Kategori:
                </label>

                <select
                  id="post-category"
                  value={newCategory}
                  onChange={(event) =>
                    setNewCategory(event.target.value)
                  }
                >
                  {categories
                    .filter((item) => item !== 'Semua')
                    .map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                </select>
              </div>

              <span className="community-character-count">
                {newPost.length}/1000
              </span>

              <button
                type="submit"
                className="community-submit-button"
              >
                Bagikan Cerita
              </button>
            </div>

            {notice && (
              <p className="community-notice" role="status">
                {notice}
              </p>
            )}
          </form>
        </section>

        {/* AKTIVITAS KOMUNITAS */}
        <section className="community-feed-section">
          <div className="community-feed-heading">
            <div>
              <h2>Aktivitas Komunitas</h2>
              <p>
                Lihat cerita dan dukungan dari anggota lainnya.
              </p>
            </div>
          </div>

          {/* FILTER KATEGORI */}
          <div className="community-category-list">
            {categories.map((category) => (
              <button
                type="button"
                key={category}
                className={
                  activeCategory === category ? 'active' : ''
                }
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
                  <div className="community-post-header">
                    <div className="community-avatar">
                      {post.initials ||
                        post.author?.slice(0, 2).toUpperCase()}
                    </div>

                    <div className="community-post-author">
                      <strong>{post.author}</strong>
                      <span>{formatTime(post.time)}</span>
                    </div>

                    <span className="community-post-category">
                      {post.category}
                    </span>

                    {post.author === currentUser && (
                      <button
                        type="button"
                        className="community-delete-button"
                        onClick={() => handleDeletePost(post.id)}
                        title="Hapus postingan"
                      >
                        Hapus
                      </button>
                    )}
                  </div>

                  <p className="community-post-content">
                    {post.content}
                  </p>

                  {/* AKSI POSTINGAN */}
                  <div className="community-post-actions">
                    <button
                      type="button"
                      className={post.liked ? 'liked' : ''}
                      onClick={() => handleLike(post.id)}
                    >
                      {post.liked ? '♥' : '♡'} {post.likes || 0} Dukungan
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleComments(post.id)}
                    >
                      💬 {post.comments?.length || 0} Komentar
                    </button>

                    {post.author !== currentUser && (
                      <button
                        type="button"
                        className="community-report-button"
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
                        ⚑ Laporkan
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
                            <p>{comment.content}</p>

                            <div className="community-comment-tools">
                              <button
                                type="button"
                                className="community-reply-toggle"
                                onClick={() =>
                                  toggleReplyForm(post.id, comment.id)
                                }
                              >
                                Balas
                              </button>

                              <span>
                                {replies.length} balasan
                              </span>

                              {comment.author !== currentUser && (
                                <button
                                  type="button"
                                  className="community-report-button"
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
                                  ⚑ Laporkan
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
                                    <p>{reply.content}</p>

                                    {reply.time && (
                                      <span>
                                        {formatTime(reply.time)}
                                      </span>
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
              <div className="community-empty">
                <span>💬</span>
                <h3>Belum ada cerita di kategori ini</h3>
                <p>
                  Jadilah orang pertama yang berbagi cerita.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* MODAL LAPORAN */}
        {reportTarget && (
          <div
            className="community-report-overlay"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeReportForm()
              }
            }}
          >
            <section
              className="community-report-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="community-report-title"
            >
              <button
                type="button"
                className="community-report-close"
                onClick={closeReportForm}
                aria-label="Tutup formulir laporan"
              >
                ×
              </button>

              <span className="community-report-eyebrow">
                KEAMANAN KOMUNITAS
              </span>

              <h2 id="community-report-title">
                Laporkan {reportTarget.targetType}
              </h2>

              <p>
                Laporan akan disimpan agar Admin dapat meninjau
                konten yang berpotensi melanggar pedoman komunitas.
              </p>

              <div className="community-report-preview">
                <strong>{reportTarget.author}</strong>
                <span>{reportTarget.content}</span>
              </div>

              <form onSubmit={handleSubmitReport}>
                <label htmlFor="community-report-reason">
                  Alasan laporan
                </label>

                <select
                  id="community-report-reason"
                  value={reportReason}
                  onChange={(event) =>
                    setReportReason(event.target.value)
                  }
                >
                  <option>Perundungan atau pelecehan</option>
                  <option>Ujaran kebencian atau diskriminasi</option>
                  <option>Konten tidak pantas atau menyinggung</option>
                  <option>Spam atau promosi berlebihan</option>
                  <option>Membagikan informasi pribadi</option>
                  <option>Informasi berbahaya atau menyesatkan</option>
                  <option>Lainnya</option>
                </select>

                <label htmlFor="community-report-details">
                  Keterangan tambahan (opsional)
                </label>

                <textarea
                  id="community-report-details"
                  rows={3}
                  maxLength={500}
                  value={reportDetails}
                  onChange={(event) =>
                    setReportDetails(event.target.value)
                  }
                  placeholder="Jelaskan alasan laporan jika diperlukan..."
                />

                {reportNotice && (
                  <p
                    className="community-report-notice"
                    role="status"
                  >
                    {reportNotice}
                  </p>
                )}

                <div className="community-report-actions">
                  <button
                    type="button"
                    className="community-report-cancel"
                    onClick={closeReportForm}
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    className="community-report-submit"
                  >
                    Kirim Laporan
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* PEDOMAN KOMUNITAS */}
        <section className="community-guidelines">
          <h3>💜 Pedoman Komunitas CalmMind</h3>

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