import { useState } from 'react'
import MitraLayout from './MitraLayout'
import Icon from '../components/Icon'
import { addItem, getCurrentUser, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { getYoutubeId } from '../components/ArticleCard'

const CATEGORIES = ['Kesehatan Mental', 'Manajemen Stres', 'Pengembangan Diri', 'Relasi Sosial', 'Self Care', 'Edukasi']
const emptyForm = { title: '', content: '', excerpt: '', category: CATEGORIES[0], videoUrl: '' }

const formatDate = (value) =>
  value ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

function MitraArticles() {
  const userId = getCurrentUser()?.id
  const articles = useList('articles').filter((item) => item.authorId && item.authorId === userId)
  useRefresh('articles')
  const [form, setForm] = useState(null) // { id?, ... } saat menulis
  const [message, setMessage] = useState('')

  const published = articles.filter((item) => item.status === 'Terbit')
  const drafts = articles.filter((item) => item.status !== 'Terbit')
  const byCategory = Object.entries(
    published.reduce((counts, item) => ({ ...counts, [item.category]: (counts[item.category] || 0) + 1 }), {})
  ).sort((a, b) => b[1] - a[1]).slice(0, 3)

  const openEditor = (article) => {
    setForm(article ? { ...emptyForm, ...article } : emptyForm)
    setMessage('')
    window.scrollTo({ top: 0 })
  }

  const remove = async (article) => {
    if (!window.confirm(`Hapus artikel "${article.title}"?`)) return
    if (await removeItem('articles', article.id)) setMessage('Artikel dihapus.')
  }

  const save = async (status) => {
    if (!form.title.trim() || !form.content.trim()) {
      setMessage('Judul dan isi artikel wajib diisi.')
      return
    }
    if (form.videoUrl.trim() && !getYoutubeId(form.videoUrl)) {
      setMessage('Tautan video harus dari YouTube, contoh: https://www.youtube.com/watch?v=...')
      return
    }
    const content = form.content.trim()
    const data = {
      title: form.title.trim(),
      content,
      excerpt: form.excerpt.trim() || content.slice(0, 160),
      category: form.category,
      videoUrl: form.videoUrl.trim(),
      status,
    }
    const saved = form.id
      ? await updateItem('articles', form.id, data)
      : await addItem('articles', { id: Date.now(), authorId: userId, date: new Date().toLocaleDateString('en-CA'), ...data })
    if (!saved) {
      setMessage('Artikel belum tersimpan. Coba lagi.')
      return
    }
    setForm(null)
    setMessage(status === 'Terbit' ? 'Artikel sudah terbit dan bisa dibaca pengguna.' : 'Draf tersimpan.')
  }

  const change = (key) => (event) => {
    setForm({ ...form, [key]: event.target.value })
    setMessage('')
  }

  if (form) {
    const categories = CATEGORIES.includes(form.category) ? CATEGORIES : [form.category, ...CATEGORIES]
    return (
      <MitraLayout>
        <header className="ui-head">
          <h1>Artikel & Edukasi</h1>
          <p>Kelola konten edukasi dan artikel untuk klien Anda.</p>
        </header>
        <div className="ui-card ui-side">
          <div className="ui-stack">
            <input className="m-editor-title" type="text" maxLength={180} placeholder="Masukkan Judul Artikel Di Sini..." aria-label="Judul artikel" value={form.title} onChange={change('title')} />
            <textarea className="m-editor-body" rows="18" placeholder="Mulai menulis kisah inspiratif atau panduan kesehatan mental Anda..." aria-label="Isi artikel" value={form.content} onChange={change('content')} />
          </div>
          <aside className="ui-stack">
            <div className="m-box lilac ui-stack">
              <h2>Pengaturan Artikel</h2>
              <label className="ui-label">Kategori
                <select className="ui-input" value={form.category} onChange={change('category')}>{categories.map((item) => <option key={item}>{item}</option>)}</select>
              </label>
              <label className="ui-label">Ringkasan (opsional)
                <textarea className="ui-input" rows="3" maxLength={250} placeholder="Kalimat singkat di kartu artikel" value={form.excerpt} onChange={change('excerpt')} />
              </label>
              <label className="ui-label">Tautan video YouTube (opsional)
                <input className="ui-input" type="url" placeholder="https://www.youtube.com/watch?v=..." value={form.videoUrl} onChange={change('videoUrl')} />
              </label>
              <p className="ui-note">Artikel dengan video masuk ke Video Edukasi yang bisa diputar pelanggan.</p>
            </div>
            {message && <p className="ui-message error" role="alert">{message}</p>}
            <button type="button" className="ui-button block" onClick={() => save('Terbit')}><Icon name="send" size={18} /> Terbitkan</button>
            <button type="button" className="ui-button outline block" onClick={() => save('Draft')}>Simpan Draf</button>
            <button type="button" className="ui-back" onClick={() => { setForm(null); setMessage('') }}><Icon name="arrowLeft" size={18} /> Batal</button>
          </aside>
        </div>
      </MitraLayout>
    )
  }

  return (
    <MitraLayout>
      <header className="ui-head">
        <h1>Artikel & Edukasi</h1>
        <p>Kelola konten edukasi dan artikel untuk klien Anda.</p>
      </header>

      <div className="ui-card ui-side">
        <div>
          <div className="ui-row">
            <h2 className="ui-title">Artikel Terbit</h2>
            <button type="button" className="ui-button" onClick={() => openEditor()}><Icon name="plus" size={18} /> Upload Artikel Baru</button>
          </div>
          {message && <p className="ui-message m-gap" role="status">{message}</p>}
          <div className="m-articles">
            {published.map((item) => (
              <article key={item.id}>
                <small>{formatDate(item.date)}{item.isVideo && ', video'}</small>
                <h3>{item.title}</h3>
                <p>{item.excerpt}</p>
                <footer>
                  <span className="ui-tag">{item.category}</span>
                  <button type="button" className="ui-link" onClick={() => openEditor(item)}>Edit <Icon name="pencil" size={16} /></button>
                  <button type="button" className="ui-link" onClick={() => remove(item)} aria-label={`Hapus ${item.title}`}><Icon name="trash" size={18} /></button>
                </footer>
              </article>
            ))}
          </div>
          {published.length === 0 && <div className="ui-empty m-gap"><Icon name="article" size={34} />Belum ada artikel yang kamu terbitkan.</div>}
        </div>

        <aside className="ui-stack">
          <div className="m-box">
            <div className="ui-row"><h2>Draf Saya</h2><span className="ui-tag">{drafts.length} Draf</span></div>
            {drafts.length === 0 && <p className="ui-text">Tidak ada draf.</p>}
            {drafts.map((item) => (
              <div className="m-draft" key={item.id}>
                <strong>{item.title}</strong>
                <div>
                  <button type="button" className="ui-link" onClick={() => openEditor(item)} aria-label={`Edit ${item.title}`}><Icon name="pencil" size={18} /></button>
                  <button type="button" className="ui-link" onClick={() => remove(item)} aria-label={`Hapus ${item.title}`}><Icon name="trash" size={18} /></button>
                </div>
              </div>
            ))}
          </div>
          <div className="m-box indigo">
            <h2>Statistik Artikel</h2>
            <div className="m-article-stats">
              <div><small>Total Terbit</small><strong>{published.length}</strong></div>
              <div><small>Video</small><strong>{published.filter((item) => item.isVideo).length}</strong></div>
            </div>
            {byCategory.map(([name, count]) => (
              <div className="m-bar" key={name}>
                <span>{name}<b>{count}</b></span>
                <i><b style={{ width: `${(count / published.length) * 100}%` }} /></i>
              </div>
            ))}
          </div>
          <div className="m-box mauve">
            <h2><Icon name="bulb" size={22} /> Tips Menulis Artikel</h2>
            <p>Gunakan bahasa yang empatik dan beri tips praktis di akhir tulisan agar mudah dicoba pembaca.</p>
          </div>
        </aside>
      </div>
    </MitraLayout>
  )
}

export default MitraArticles
