
import { useState } from 'react'
import UserLayout from '../User/UserLayout'
import './SelfAssessment.css'

const questions = [
  'Saya merasa kesulitan mengelola tekanan atau tuntutan aktivitas sehari-hari.',
  'Saya merasa sulit untuk rileks meskipun sedang memiliki waktu istirahat.',
  'Saya mengalami kesulitan berkonsentrasi ketika mengerjakan sesuatu.',
  'Saya merasa kurang bersemangat untuk melakukan aktivitas yang biasanya saya sukai.',
  'Saya merasa kualitas tidur atau waktu istirahat saya terganggu.',
  'Saya merasa kesulitan mengungkapkan perasaan kepada orang yang saya percaya.',
  'Saya merasa kewalahan ketika menghadapi masalah atau perubahan.',
  'Saya merasa kesulitan menjalankan aktivitas sehari-hari karena kondisi emosional saya.',
]

const answerOptions = [
  { value: 0, label: 'Tidak pernah' },
  { value: 1, label: 'Jarang' },
  { value: 2, label: 'Sering' },
  { value: 3, label: 'Hampir selalu' },
]

const getResult = (score) => {
  if (score <= 7) {
    return {
      title: 'Terima kasih sudah mengenali dirimu',
      category: 'Banyak hal terasa terkendali',
      description:
        'Jawabanmu menunjukkan bahwa sebagian besar hal yang ditanyakan tidak sering kamu alami. Tetap luangkan waktu untuk beristirahat, menjaga keseimbangan aktivitas, dan memperhatikan kebutuhan dirimu.',
      suggestion:
        'Pertahankan kebiasaan positif dan terus berikan ruang bagi dirimu untuk beristirahat.',
      icon: '🌷',
    }
  }

  if (score <= 15) {
    return {
      title: 'Yuk, beri perhatian lebih pada dirimu',
      category: 'Ada beberapa hal yang perlu diperhatikan',
      description:
        'Beberapa hal dalam aktivitas atau perasaanmu mungkin sedang membutuhkan perhatian. Cobalah mengenali situasi yang membuatmu merasa kurang nyaman dan cari cara yang sehat untuk menghadapinya.',
      suggestion:
        'Kamu bisa mulai dengan menulis perasaan, mengatur waktu istirahat, atau berbicara dengan orang yang kamu percaya.',
      icon: '🌱',
    }
  }

  return {
    title: 'Kamu tidak harus menghadapi semuanya sendiri',
    category: 'Pertimbangkan untuk mencari dukungan',
    description:
      'Jawabanmu menunjukkan bahwa beberapa pengalaman yang ditanyakan cukup sering dirasakan. Tidak apa-apa untuk mengambil jeda dan mencari dukungan ketika kamu membutuhkannya.',
    suggestion:
      'Pertimbangkan untuk berbicara dengan orang tepercaya atau berkonsultasi dengan tenaga profesional agar kamu mendapatkan dukungan yang sesuai.',
    icon: '💜',
  }
}

function SelfAssessment() {
  const [started, setStarted] = useState(false)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('calmmindSelfAssessments') || '[]'
      )
    } catch {
      return []
    }
  })

  const answeredCount = Object.keys(answers).length
  const progress = (answeredCount / questions.length) * 100

  const handleAnswer = (value) => {
    setAnswers((previous) => ({
      ...previous,
      [currentQuestion]: value,
    }))
  }

  const handleNext = () => {
    if (answers[currentQuestion] === undefined) return

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion((previous) => previous + 1)
    }
  }

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion((previous) => previous - 1)
    }
  }

  const handleSubmit = () => {
    if (answeredCount !== questions.length) return

    const totalScore = Object.values(answers).reduce(
      (total, value) => total + value,
      0
    )

    const assessmentResult = getResult(totalScore)

    const newRecord = {
      id: Date.now(),
      date: new Date().toISOString(),
      score: totalScore,
      category: assessmentResult.category,
    }

    const updatedHistory = [newRecord, ...history].slice(0, 10)

    localStorage.setItem(
      'calmmindSelfAssessments',
      JSON.stringify(updatedHistory)
    )

    setHistory(updatedHistory)
    setResult({
      ...assessmentResult,
      score: totalScore,
      date: newRecord.date,
    })
  }

  const restartAssessment = () => {
    setStarted(false)
    setCurrentQuestion(0)
    setAnswers({})
    setResult(null)
  }

  const formatDate = (date) => {
    return new Date(date).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <UserLayout>
      <div className="assessment-page">
        <div className="assessment-heading">
          <div>
            <span className="assessment-eyebrow">
              KENALI DAN PAHAMI DIRIMU
            </span>
            <h1>Self Assessment</h1>
            <p>
              Luangkan waktu untuk memahami perasaan dan pengalamanmu
              dalam beberapa hari terakhir.
            </p>
          </div>
          <div className="assessment-heading-icon">♡</div>
        </div>

        {!started && !result && (
          <div className="assessment-intro">
            <div className="assessment-intro-art">🌷</div>

            <span className="assessment-tag">RUANG REFLEKSI DIRI</span>
            <h2>Kenali apa yang sedang kamu rasakan</h2>
            <p>
              Terkadang kita terlalu sibuk menjalani aktivitas hingga
              lupa memperhatikan diri sendiri. Melalui refleksi singkat
              ini, kamu dapat mulai mengenali pengalaman dan perasaanmu.
            </p>

            <div className="assessment-info-grid">
              <div>
                <span>📝</span>
                <strong>8 Pertanyaan</strong>
                <small>Pertanyaan refleksi sederhana</small>
              </div>
              <div>
                <span>⏱</span>
                <strong>3–5 Menit</strong>
                <small>Perkiraan waktu pengisian</small>
              </div>
              <div>
                <span>♡</span>
                <strong>Privat</strong>
                <small>Tersimpan di browser ini</small>
              </div>
            </div>

            <div className="assessment-instruction">
              <strong>Petunjuk pengisian</strong>
              <ul>
                <li>
                  Jawablah berdasarkan pengalamanmu selama 7 hari terakhir.
                </li>
                <li>
                  Pilih satu jawaban yang paling menggambarkan pengalamanmu.
                </li>
                <li>
                  Tidak ada jawaban benar atau salah.
                </li>
                <li>
                  Kamu dapat kembali ke pertanyaan sebelumnya sebelum
                  mengirim jawaban.
                </li>
              </ul>
            </div>

            <button
              className="assessment-primary-button"
              onClick={() => setStarted(true)}
            >
              Mulai Self Assessment <span>→</span>
            </button>
          </div>
        )}

        {started && !result && (
          <div className="assessment-question-card">
            <div className="assessment-progress-header">
              <div>
                <span>PERTANYAAN</span>
                <strong>
                  {currentQuestion + 1} dari {questions.length}
                </strong>
              </div>
              <span>{Math.round(progress)}% selesai</span>
            </div>

            <div className="assessment-progress-track">
              <div
                className="assessment-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="assessment-question-content">
              <span className="assessment-question-number">
                0{currentQuestion + 1}
              </span>

              <h2>{questions[currentQuestion]}</h2>

              <p>
                Seberapa sering kamu mengalami hal tersebut selama
                7 hari terakhir?
              </p>

              <div className="assessment-answer-list">
                {answerOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={
                      answers[currentQuestion] === option.value
                        ? 'assessment-answer selected'
                        : 'assessment-answer'
                    }
                    onClick={() => handleAnswer(option.value)}
                    aria-pressed={
                      answers[currentQuestion] === option.value
                    }
                  >
                    <span className="assessment-radio">
                      {answers[currentQuestion] === option.value ? '✓' : ''}
                    </span>
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="assessment-navigation">
              <button
                className="assessment-secondary-button"
                onClick={handlePrevious}
                disabled={currentQuestion === 0}
              >
                ← Sebelumnya
              </button>

              {currentQuestion < questions.length - 1 ? (
                <button
                  className="assessment-primary-button"
                  onClick={handleNext}
                  disabled={answers[currentQuestion] === undefined}
                >
                  Selanjutnya →
                </button>
              ) : (
                <button
                  className="assessment-primary-button"
                  onClick={handleSubmit}
                  disabled={answeredCount !== questions.length}
                >
                  Lihat Hasil Refleksi
                </button>
              )}
            </div>

            <p className="assessment-answered">
              {answeredCount} dari {questions.length} pertanyaan telah dijawab
            </p>
          </div>
        )}

        {result && (
          <div className="assessment-result-card">
            <div className="assessment-result-icon">{result.icon}</div>

            <span className="assessment-tag">HASIL REFLEKSI DIRI</span>
            <h2>{result.title}</h2>

            <div className="assessment-result-category">
              {result.category}
            </div>

            <div className="assessment-score">
              <span>Skor refleksi</span>
              <strong>{result.score} / 24</strong>
            </div>

            <p className="assessment-result-description">
              {result.description}
            </p>

            <div className="assessment-suggestion">
              <strong>Langkah kecil untuk dirimu</strong>
              <p>{result.suggestion}</p>
            </div>

            <div className="assessment-result-actions">
              <button
                className="assessment-primary-button"
                onClick={restartAssessment}
              >
                Ulangi Assessment
              </button>
            </div>

            <p className="assessment-disclaimer">
              Hasil ini merupakan refleksi mandiri berdasarkan jawabanmu,
              bukan diagnosis atau penilaian klinis. Skor dan kategorinya
              dibuat untuk kebutuhan prototype CalmMind dan belum
              menggunakan instrumen psikologis tervalidasi. Jika kamu
              merasa kesulitan atau membutuhkan bantuan, pertimbangkan
              untuk berkonsultasi dengan tenaga profesional.
            </p>
          </div>
        )}

        {history.length > 0 && !started && !result && (
          <section className="assessment-history">
            <div className="assessment-history-heading">
              <div>
                <span className="assessment-eyebrow">PERJALANANMU</span>
                <h2>Riwayat Refleksi</h2>
                <p>Hasil pengisian sebelumnya di perangkat ini.</p>
              </div>
            </div>

            {history.map((item) => (
              <div className="assessment-history-item" key={item.id}>
                <div className="assessment-history-icon">♡</div>
                <div>
                  <strong>{item.category}</strong>
                  <p>{formatDate(item.date)}</p>
                </div>
                <span>{item.score}/24</span>
              </div>
            ))}
          </section>
        )}

        <p className="assessment-footer-note">
          CalmMind percaya bahwa memahami diri sendiri adalah salah
          satu langkah awal untuk merawat kesehatan mental. ♡
        </p>
      </div>
    </UserLayout>
  )
}

export default SelfAssessment