import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import { ArticleCard, VideoCard, getYoutubeId } from '../components/ArticleCard'
import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import { requireLogin } from '../api/guest'
import { getList, saveBookmarks } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { getActiveSubscription } from '../utils/subscriptionData'
import './Artikel.css'

const formatDate = (value) =>
  value ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : ''

function Artikel() {
  // Artikel berstatus Terbit dari database, ditulis Admin dan Mitra.
  const articles = useList('articles').filter((item) => item.status === 'Terbit')
  useList('subscriptions')
  useRefresh('articles')
  const [params] = useSearchParams()
  const [search, setSearch] = useState('')
  const [type, setType] = useState('semua')
  const [category, setCategory] = useState('')
  const [bookmarks, setBookmarks] = useState(() => getList('bookmarks').map(String))

  const subscribed = Boolean(getActiveSubscription(localStorage.getItem('calmmindUserEmail')))
  const reading = articles.find((item) => String(item.id) === params.get('baca'))

  const toggleSave = (id) => {
    if (!requireLogin('menyimpan artikel')) return
    const key = String(id)
    const updated = bookmarks.includes(key) ? bookmarks.filter((item) => item !== key) : [...bookmarks, key]
    setBookmarks(updated)
    saveBookmarks(updated)
  }

  const chooseType = (id) => {
    if (id === 'simpanan' && !requireLogin('melihat artikel tersimpan')) return
    setType(id)
  }

  const cardProps = (item) => ({ article: item, saved: bookmarks.includes(String(item.id)), onToggleSave: toggleSave })

  if (params.get('baca')) {
    return (
      <UserLayout guest>
        <Reader article={reading} subscribed={subscribed} />
      </UserLayout>
    )
  }

  const keyword = search.trim().toLowerCase()
  const found = articles.filter(
    (item) =>
      `${item.title} ${item.excerpt} ${item.author} ${item.category}`.toLowerCase().includes(keyword) &&
      (!category || item.category === category) &&
      (type !== 'simpanan' || bookmarks.includes(String(item.id)))
  )
  const texts = type === 'video' ? [] : found.filter((item) => !item.isVideo)
  const videos = type === 'artikel' ? [] : found.filter((item) => item.isVideo)
  const categories = [...new Set(articles.map((item) => item.category).filter(Boolean))]

  return (
    <UserLayout guest>
      <header className="ui-head">
        <h1>Mind Library</h1>
        <p>Wawasan terlatih dari psikolog untuk membantumu memahami diri sendiri.</p>
      </header>

      <div className="ui-stack">
        <div className="library-search">
          <label className="ui-search">
            <Icon name="search" size={24} />
            <input type="search" placeholder="Cari topik Edukasi kesehatan mental, kecemasan, meditasi..." aria-label="Cari artikel" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
        </div>

        <div className="ui-row">
          <div className="ui-pills">
            {[
              ['semua', 'Semua Topik'],
              ['artikel', 'Artikel'],
              ['video', 'Video Edukasi'],
              ['simpanan', 'Tersimpan'],
            ].map(([id, label]) => (
              <button key={id} type="button" className={`ui-pill ${type === id ? 'active' : ''}`} onClick={() => chooseType(id)}>
                {label}
                {id === 'video' && !subscribed && <Icon name="lock" size={16} />}
              </button>
            ))}
          </div>
          <select className="ui-select" aria-label="Kategori" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Semua Kategori</option>
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>

        {type === 'video' && !subscribed && (
          <div className="ui-card outlined ui-row">
            <div>
              <h2 className="ui-title icon"><Icon name="crown" size={26} /> Video Edukasi untuk pelanggan</h2>
              <p className="ui-text">Berlangganan untuk memutar semua video edukasi di CalmMind.</p>
            </div>
            <Link to="/berlangganan" className="ui-button gold">Berlangganan</Link>
          </div>
        )}

        {texts.length > 0 && <div className="ui-two">{texts.map((item) => <ArticleCard key={item.id} {...cardProps(item)} />)}</div>}
        {videos.length > 0 && <div className="ui-three">{videos.map((item) => <VideoCard key={item.id} {...cardProps(item)} />)}</div>}

        {texts.length + videos.length === 0 && (
          <div className="ui-empty">
            <Icon name={type === 'video' ? 'video' : 'search'} size={34} />
            {type === 'video' && !keyword && !category
              ? 'Belum ada video edukasi yang terbit.'
              : type === 'simpanan' && bookmarks.length === 0
                ? 'Belum ada artikel tersimpan. Tekan tanda simpan pada artikel yang kamu suka.'
                : 'Artikel tidak ditemukan. Coba kata kunci atau kategori lain.'}
          </div>
        )}

        <p className="ui-note">
          Artikel dan video ditujukan sebagai informasi dan edukasi, bukan pengganti diagnosis atau konsultasi
          dengan tenaga kesehatan profesional.
        </p>
      </div>
    </UserLayout>
  )
}

function Reader({ article, subscribed }) {
  const navigate = useNavigate()
  const video = article && getYoutubeId(article.videoUrl)

  return (
    <>
      <header className="ui-head">
        <h1>Mind Library</h1>
        <p>Wawasan terlatih dari psikolog untuk membantumu memahami diri sendiri.</p>
      </header>
      <div className="ui-card reader">
        <button type="button" className="ui-back" onClick={() => navigate('/artikel')}><Icon name="arrowLeft" size={20} /> Kembali</button>
        {!article ? (
          <div className="ui-empty">Artikel tidak ditemukan atau sudah tidak terbit.</div>
        ) : (
          <article>
            <span className="ui-tag">{article.category}</span>
            <h2>{article.title}</h2>
            <div className="reader-author">
              <Avatar name={article.author} size={56} />
              <div><strong>{article.author}</strong><span>Terbit {formatDate(article.date)}</span></div>
            </div>
            {video && (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${video}`}
                title={article.title}
                allow="encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            )}
            {article.isVideo && !video && (
              <div className="ui-empty">
                <Icon name="lock" size={32} />
                {subscribed ? 'Video ini belum bisa diputar.' : 'Video ini khusus pelanggan CalmMind.'}
                {!subscribed && <><br /><Link to="/berlangganan" className="ui-button gold">Berlangganan</Link></>}
              </div>
            )}
            {String(article.content || '').split('\n').filter((line) => line.trim()).map((line, index) => <p key={index}>{line}</p>)}
          </article>
        )}
      </div>
    </>
  )
}

export default Artikel
