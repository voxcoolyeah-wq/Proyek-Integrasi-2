import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import UserLayout from '../User/UserLayout'
import { ArticleCard } from '../components/ArticleCard'
import Icon from '../components/Icon'
import LineChart from '../components/LineChart'
import { isGuest, requireLogin } from '../api/guest'
import { addItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import { TESTS, getAnswers, getAssessmentInfo, getLevels, getTest } from '../utils/assessments'
import { getActiveSubscription } from '../utils/subscriptionData'
import './SelfAssessment.css'

const formatDate = (date, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(date).toLocaleDateString('id-ID', options)

const toTop = () => window.scrollTo({ top: 0 })

function SelfAssessment() {
  const [params] = useSearchParams()
  const history = useList('selfAssessments')
  useList('subscriptions')
  useRefresh('selfAssessments')
  const subscribed = Boolean(getActiveSubscription(localStorage.getItem('calmmindUserEmail')))

  const [view, setView] = useState(params.get('lihat') === 'riwayat' && !isGuest() ? 'riwayat' : 'awal')
  const [quiz, setQuiz] = useState(null) // { testId, index, answers, editingId }
  const [resultId, setResultId] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const open = (next) => {
    setView(next)
    setError('')
    toTop()
  }

  const startTest = (testId) => {
    if (!requireLogin('mengisi tes')) return
    setQuiz({ testId, index: 0, answers: [], editingId: null })
    open('tes')
  }

  const editAnswers = (record) => {
    setQuiz({ testId: record.testType || '', index: 0, answers: [...(record.answers || [])], editingId: record.id })
    open('tes')
  }

  const showResult = (record) => {
    setResultId(record.id)
    open('hasil')
  }

  const submit = async () => {
    const test = getTest(quiz.testId)
    const data = {
      testType: test.id,
      answers: quiz.answers.slice(0, test.questions.length),
      score: quiz.answers.slice(0, test.questions.length).reduce((total, value) => total + value, 0),
    }
    data.category = getAssessmentInfo(data).level

    setSaving(true)
    const id = quiz.editingId || Date.now()
    const saved = quiz.editingId
      ? await updateItem('selfAssessments', id, data)
      : await addItem('selfAssessments', { id, date: new Date().toISOString(), note: '', ...data })
    setSaving(false)

    if (!saved) {
      setError('Hasil belum tersimpan. Coba lagi.')
      return
    }
    showResult({ id: saved.id || id })
  }

  const result = history.find((item) => String(item.id) === String(resultId)) || history[0]

  return (
    <UserLayout guest>
      {view === 'awal' && (
        <Start history={history} subscribed={subscribed} onStart={startTest} onOpen={showResult} onHistory={() => requireLogin('melihat riwayat tes') && open('riwayat')} />
      )}
      {view === 'tes' && (
        <Quiz
          quiz={quiz}
          subscribed={subscribed}
          saving={saving}
          error={error}
          onChange={setQuiz}
          onSwitch={startTest}
          onSubmit={submit}
          onBack={() => open('awal')}
        />
      )}
      {view === 'hasil' && result && (
        <Result key={result.id} record={result} onBack={() => open('awal')} onEdit={editAnswers} />
      )}
      {view === 'riwayat' && <History history={history} onOpen={showResult} onBack={() => open('awal')} />}
    </UserLayout>
  )
}

function Head({ title, onBack }) {
  return (
    <header className="ui-head">
      <h1>{title}</h1>
      <p>Kenali kondisi dirimu dengan aman dan rahasia.</p>
      {onBack && (
        <button type="button" className="ui-back sa-back" onClick={onBack}>
          <Icon name="arrowLeft" size={20} /> KEMBALI
        </button>
      )}
    </header>
  )
}

/* ---------- Pilihan tes ---------- */

function Start({ history, subscribed, onStart, onOpen, onHistory }) {
  const navigate = useNavigate()

  return (
    <>
      <Head title="Self Assessment" />
      <div className="ui-card ui-side">
        <div>
          <p className="sa-intro">
            Kenali kondisi psikologis Anda melalui tes singkat yang aman dan rahasia. Hasilnya untuk
            refleksi diri dan bukan diagnosis.
          </p>
          <div className="sa-tests">
            {TESTS.map((test) => {
              const locked = test.premium && !subscribed
              return (
                <article key={test.id}>
                  {locked ? (
                    <span className="sa-premium">BERLANGGANAN</span>
                  ) : (
                    <span className="sa-minutes"><Icon name="clock" size={14} /> {test.minutes} Menit</span>
                  )}
                  <span className="sa-icon"><Icon name={test.icon} size={26} /></span>
                  <h2>{test.name}</h2>
                  <p>{test.description}</p>
                  <footer>
                    <span>{test.questions.length} Pertanyaan</span>
                    <button
                      type="button"
                      className={locked ? 'ui-button gold' : 'ui-button'}
                      onClick={() => (locked ? navigate('/berlangganan') : onStart(test.id))}
                    >
                      {locked ? 'Berlangganan' : 'Mulai'}
                    </button>
                  </footer>
                </article>
              )
            })}
          </div>
        </div>

        <aside className="ui-stack">
          <section className="sa-history-box">
            <div className="ui-row">
              <h2 className="ui-title">Riwayat Assessment</h2>
              <button type="button" className="ui-link" onClick={onHistory} aria-label="Lihat semua riwayat"><Icon name="history" size={22} /></button>
            </div>
            {history.length === 0 && <div className="ui-empty"><Icon name="report" size={30} />Belum ada tes yang diisi.</div>}
            {history.slice(0, 2).map((record) => {
              const info = getAssessmentInfo(record)
              const percent = Math.round((record.score / info.max) * 100)
              return (
                <div className="sa-history-item" key={record.id}>
                  <div className="ui-row">
                    <strong>{info.testName}</strong>
                    <span className="sa-level" data-level={info.level}>{info.level}</span>
                  </div>
                  <small>{formatDate(record.date)}</small>
                  <div className="sa-meter"><i><b style={{ width: `${percent}%` }} /></i>{percent}%</div>
                  <button type="button" className="ui-button outline block" onClick={() => onOpen(record)}>Lihat Detail</button>
                </div>
              )
            })}
          </section>
          <section className="ui-card dark sa-tip">
            <h2 className="ui-title">Tahukah Anda?</h2>
            <p className="ui-text">Mengisi tes secara rutin, misalnya setiap 2 minggu, membantumu melihat perubahan kondisi emosional dari waktu ke waktu.</p>
            <Link to="/artikel">Pelajari Selengkapnya</Link>
          </section>
        </aside>
      </div>
    </>
  )
}

/* ---------- Mengisi tes ---------- */

function Quiz({ quiz, subscribed, saving, error, onChange, onSwitch, onSubmit, onBack }) {
  const navigate = useNavigate()
  const test = getTest(quiz.testId)
  const total = test.questions.length
  const answer = quiz.answers[quiz.index]
  const isLast = quiz.index === total - 1

  const choose = (value) => {
    const answers = [...quiz.answers]
    answers[quiz.index] = value
    onChange({ ...quiz, answers })
  }

  return (
    <>
      <Head title="Self Assessment" />
      <div className="ui-pills sa-tabs">
        {(quiz.editingId ? [test] : TESTS).map((item) => {
          const locked = item.premium && !subscribed && !quiz.editingId
          return (
            <button
              key={item.id}
              type="button"
              className={`ui-pill ${item.id === test.id ? 'active' : ''} ${locked ? 'locked' : ''}`}
              onClick={() => {
                if (locked) navigate('/berlangganan')
                else if (item.id !== test.id) onSwitch(item.id)
              }}
            >
              {item.name}{locked && ' (Berlangganan)'}
            </button>
          )
        })}
      </div>

      <section className="ui-card">
        <div className="ui-row sa-count">
          <span>Pertanyaan {quiz.index + 1} dari {total}</span>
          <span>{quiz.index + 1}/{total}</span>
        </div>
        <fieldset className="sa-question">
          <legend>{test.questions[quiz.index]}</legend>
          {getAnswers(test).map((label, value) => (
            <label key={`${quiz.index}-${value}`} className={answer === value ? 'selected' : ''}>
              <input type="radio" name="jawaban" checked={answer === value} onChange={() => choose(value)} />
              {label}
            </label>
          ))}
        </fieldset>
        {error && <p className="ui-message error" role="alert">{error}</p>}
        <div className="ui-row">
          <button
            type="button"
            className="ui-button outline"
            onClick={() => (quiz.index === 0 ? onBack() : onChange({ ...quiz, index: quiz.index - 1 }))}
          >
            {quiz.index === 0 ? 'Batal' : 'Sebelumnya'}
          </button>
          <button
            type="button"
            className="ui-button sa-next"
            disabled={answer === undefined || saving}
            onClick={() => (isLast ? onSubmit() : onChange({ ...quiz, index: quiz.index + 1 }))}
          >
            {isLast ? (saving ? 'Menyimpan...' : 'Lihat Hasil') : 'Lanjut'}
          </button>
        </div>
      </section>
    </>
  )
}

/* ---------- Hasil ---------- */

function Result({ record, onBack, onEdit }) {
  const info = getAssessmentInfo(record)
  const articles = useList('articles').filter((item) => item.status === 'Terbit' && !item.isVideo).slice(0, 2)
  const [note, setNote] = useState(record.note || '')
  const [message, setMessage] = useState('')

  const saveNote = async (event) => {
    event.preventDefault()
    const saved = await updateItem('selfAssessments', record.id, { note: note.trim() })
    setMessage(saved ? 'Catatan berhasil disimpan.' : 'Catatan belum tersimpan. Coba lagi.')
  }

  const circle = 2 * Math.PI * 80

  return (
    <>
      <Head title="Hasil Self Assessment" onBack={onBack} />
      <div className="ui-stack">
        <div className="sa-result-top">
          <section className="ui-card sa-score">
            <svg viewBox="0 0 200 200" role="img" aria-label={`Skor ${record.score} dari ${info.max}`}>
              <circle cx="100" cy="100" r="80" fill="none" stroke="var(--cm-purple-100)" strokeWidth="16" />
              <circle
                cx="100" cy="100" r="80" fill="none" stroke="var(--cm-button)" strokeWidth="16" strokeLinecap={record.score ? 'round' : 'butt'}
                strokeDasharray={`${(record.score / info.max) * circle} ${circle}`} transform="rotate(-90 100 100)"
              />
              <text x="100" y="106" textAnchor="middle" className="sa-score-number">{record.score}/{info.max}</text>
              <text x="100" y="128" textAnchor="middle" className="sa-score-label">TOTAL SKOR</text>
            </svg>
            <span>{info.testName}: {info.level}</span>
          </section>

          <section className="ui-card">
            <div className="sa-facts">
              <div><small>Total Skor</small><strong>{record.score}</strong></div>
              <div><small>Tingkat</small><strong>{info.level}</strong></div>
              <div><small>Tanggal Tes</small><strong>{formatDate(record.date)}</strong></div>
            </div>
            <div className="sa-analysis">
              <h2 className="ui-title">Analisis Kondisi</h2>
              <p>{info.analysis}</p>
            </div>
          </section>
        </div>

        {info.level === 'Tinggi' && (
          <section className="ui-card outlined sa-support">
            <Icon name="headset" size={36} />
            <p>
              Berbicara dengan seseorang bisa membantu. Kamu bisa membuat janji dengan konselor CalmMind, atau
              menghubungi layanan Kemenkes <strong>119 ext. 8</strong> bila membutuhkan dukungan segera.
            </p>
            <Link to="/konsultasi" className="ui-button">Hubungi Konselor</Link>
          </section>
        )}

        <div className="ui-two">
          <section className="ui-card">
            <h2 className="ui-title">Skala {info.testName.replace('Tes ', '')}</h2>
            <div className="sa-scale">
              {getLevels(info.test).map((item) => {
                const here = item.level === info.level
                const passed = record.score > item.to
                const width = passed ? 100 : here ? ((record.score - item.from + 1) / (item.to - item.from + 1)) * 100 : 0
                return (
                  <div key={item.level}>
                    <div className="ui-row">
                      <strong>{item.level} ({item.from} sampai {item.to})</strong>
                      {here && <span>Posisi Anda ({record.score})</span>}
                    </div>
                    <i><b style={{ width: `${width}%` }} /></i>
                  </div>
                )
              })}
            </div>
          </section>

          <form className="ui-card" onSubmit={saveNote}>
            <label className="ui-label">
              <span className="ui-title">Catatan untuk dirimu</span>
              <textarea
                className="ui-input"
                rows="3"
                value={note}
                onChange={(event) => { setNote(event.target.value); setMessage('') }}
                placeholder="Apa yang mungkin memengaruhi kondisimu? Misalnya tugas, kurang tidur, atau organisasi."
              />
            </label>
            <div className="ui-row sa-note-actions">
              <button type="button" className="ui-link" onClick={() => onEdit(record)}>Ubah jawaban tes</button>
              <button type="submit" className="ui-button">Simpan Catatan</button>
            </div>
            {message && <p className="ui-note" role="status">{message}</p>}
          </form>
        </div>

        <section className="ui-card">
          <h2 className="ui-title">Rekomendasi Langkah Selanjutnya</h2>
          <div className="sa-steps">
            {info.test.steps.map(([title, text]) => (
              <div key={title}><strong>{title}</strong><span>{text}</span></div>
            ))}
          </div>
        </section>

        {articles.length > 0 && (
          <section className="ui-card sa-articles">
            <div className="ui-row">
              <h2 className="ui-title">Artikel Pendukung untuk Anda</h2>
              <Link to="/artikel" className="ui-link">Lihat Semua <Icon name="chevronRight" size={18} /></Link>
            </div>
            <div className="ui-two">{articles.map((item) => <ArticleCard key={item.id} article={item} />)}</div>
          </section>
        )}

        <p className="ui-note">
          Hasil ini adalah refleksi diri dari jawabanmu dan bukan diagnosis medis atau psikologis.
        </p>
      </div>
    </>
  )
}

/* ---------- Riwayat ---------- */

function History({ history, onOpen, onBack }) {
  const [filter, setFilter] = useState('semua')
  const [search, setSearch] = useState('')
  const [oldestFirst, setOldestFirst] = useState(false)

  const hasOld = history.some((item) => !item.testType)
  const filters = [
    { id: 'semua', name: 'Semua' },
    ...TESTS.map((test) => ({ id: test.id, name: test.name.replace('Tes ', '') })),
    ...(hasOld ? [{ id: '', name: 'Refleksi Diri' }] : []),
  ]
  const byType = history.filter((item) => filter === 'semua' || (item.testType || '') === filter)
  const keyword = search.trim().toLowerCase()
  const shown = byType.filter((item) => {
    const info = getAssessmentInfo(item)
    return `${info.testName} ${info.level} ${formatDate(item.date)} ${item.note || ''}`.toLowerCase().includes(keyword)
  })
  if (oldestFirst) shown.reverse()

  const percent = (item) => Math.round((item.score / getAssessmentInfo(item).max) * 100)
  const trend = byType.slice(0, 8).reverse()
  const average = history.length
    ? Math.round(history.reduce((total, item) => total + percent(item), 0) / history.length)
    : 0

  return (
    <>
      <Head title="Riwayat Self Assessment" onBack={onBack} />
      <div className="ui-side">
        <div className="ui-stack">
          <section className="ui-card">
            <h2 className="ui-title">Tren Kesehatan Mental</h2>
            {trend.length < 2 ? (
              <p className="ui-text">Grafik muncul setelah kamu mengisi minimal dua tes.</p>
            ) : (
              <>
                <p className="ui-text">Persentase skor dari tiap tes. Makin rendah berarti makin jarang kamu mengalami hal yang ditanyakan.</p>
                <div className="mood-chart">
                  <LineChart
                    points={trend.map((item) => ({
                      label: formatDate(item.date, { day: 'numeric', month: 'short' }),
                      value: percent(item),
                      title: `${getAssessmentInfo(item).testName}, ${formatDate(item.date)}: ${percent(item)}%`,
                    }))}
                    ticks={[0, 25, 50, 75, 100].map((value) => ({ value, label: `${value}%` }))}
                    min={0}
                    max={100}
                    label={`Tren skor: ${trend.map((item) => `${formatDate(item.date)} ${percent(item)}%`).join(', ')}`}
                  />
                </div>
              </>
            )}
          </section>

          <section className="ui-card ui-stack">
            <div className="ui-pills">
              {filters.map((item) => (
                <button key={item.id} type="button" className={`ui-pill ${filter === item.id ? 'active' : ''}`} onClick={() => setFilter(item.id)}>
                  {item.name}
                </button>
              ))}
            </div>
            <div className="ui-row">
              <label className="ui-search">
                <Icon name="search" size={22} />
                <input type="search" placeholder="Cari assessment..." aria-label="Cari assessment" value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
              <select className="ui-select" aria-label="Urutan" value={oldestFirst ? 'lama' : 'baru'} onChange={(event) => setOldestFirst(event.target.value === 'lama')}>
                <option value="baru">Terbaru</option>
                <option value="lama">Terlama</option>
              </select>
            </div>
            {shown.length === 0 && <div className="ui-empty">Belum ada hasil tes yang sesuai.</div>}
            {shown.map((record) => {
              const info = getAssessmentInfo(record)
              return (
                <div className="sa-row" key={record.id}>
                  <span className="sa-icon"><Icon name={info.test.icon} size={26} /></span>
                  <div>
                    <strong>{info.testName}</strong>
                    <small>{formatDate(record.date)}, {new Date(record.date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small>
                  </div>
                  <div className="sa-row-score"><small>Skor</small><strong>{record.score}<span>/{info.max}</span></strong></div>
                  <div className="sa-row-end">
                    <span className="sa-level" data-level={info.level}>{info.level}</span>
                    <button type="button" className="ui-link" onClick={() => onOpen(record)}>Lihat Detail <Icon name="arrowRight" size={16} /></button>
                  </div>
                </div>
              )
            })}
          </section>
        </div>

        <aside className="ui-stack">
          <section className="ui-card">
            <h2 className="ui-title">Ringkasan Sesi</h2>
            <dl className="sa-summary">
              <Icon name="history" size={24} /><div><dt>Total Assessment</dt><dd>{history.length} Tes</dd></div>
              <Icon name="chart" size={24} /><div><dt>Rata-rata Skor</dt><dd>{average}%</dd></div>
              <Icon name="calendar" size={24} /><div><dt>Assessment Terakhir</dt><dd>{history[0] ? formatDate(history[0].date) : 'Belum ada'}</dd></div>
            </dl>
          </section>
          <section className="ui-card sa-expert">
            <Icon name="headset" size={40} />
            <h2 className="ui-title">Butuh Bantuan Ahli?</h2>
            <p className="ui-text">Konsultasikan hasil assessment Anda dengan psikolog profesional kami.</p>
            <Link to="/konsultasi" className="ui-button accent block">Hubungi Psikolog</Link>
          </section>
        </aside>
      </div>
    </>
  )
}

export default SelfAssessment
