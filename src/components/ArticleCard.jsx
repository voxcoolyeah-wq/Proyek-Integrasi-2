import { Link } from 'react-router-dom'
import Icon from './Icon'
import './ArticleCard.css'

// Kartu artikel. onToggleSave ada: tampilkan tombol simpan.
export function ArticleCard({ article, saved, onToggleSave }) {
  return (
    <article className="article-item">
      <div className="article-item-top">
        <span className="ui-tag">{article.category || 'Artikel'}</span>
        {onToggleSave && <SaveButton saved={saved} onClick={() => onToggleSave(article.id)} />}
      </div>
      <Link to={`/artikel?baca=${encodeURIComponent(article.id)}`}>
        <h3>{article.title}</h3>
        <p>{article.excerpt || article.content}</p>
      </Link>
    </article>
  )
}

export function VideoCard({ article, saved, onToggleSave }) {
  const thumbnail = getYoutubeId(article.videoUrl)

  return (
    <article className="video-item">
      <Link to={`/artikel?baca=${encodeURIComponent(article.id)}`} className="video-thumb" aria-label={`Putar ${article.title}`}>
        {thumbnail && <img src={`https://i.ytimg.com/vi/${thumbnail}/mqdefault.jpg`} alt="" loading="lazy" />}
        <Icon name="play" size={44} />
      </Link>
      <h3>{article.title}</h3>
      <p>{article.excerpt || article.content}</p>
      <footer>
        <span>Oleh: <strong>{article.author}</strong></span>
        {onToggleSave && <SaveButton saved={saved} onClick={() => onToggleSave(article.id)} />}
      </footer>
    </article>
  )
}

function SaveButton({ saved, onClick }) {
  return (
    <button
      type="button"
      className="article-save"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? 'Batal simpan' : 'Simpan artikel'}
      title={saved ? 'Batal simpan' : 'Simpan artikel'}
    >
      <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={24} />
    </button>
  )
}

export const getYoutubeId = (url = '') =>
  /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(url || '')?.[1] || ''
