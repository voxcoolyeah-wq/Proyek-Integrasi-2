import { useCallback, useEffect, useState } from 'react'
import { CalmMindMark } from './CalmMindLogo'
import { API_URL } from '../api/client'
import {
  ERROR_EVENT,
  getCurrentUser,
  isBusy,
  loadData,
} from '../api/store'

const REFRESH_MS = 5000

// Memuat data dari API sebelum halaman tampil, menyegarkan konsultasi & chat
// secara berkala, dan menampilkan pesan bila server menolak perubahan.
function DataGate({ children }) {
  const [state, setState] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [toast, setToast] = useState('')

  const fetchData = useCallback(
    () =>
      loadData()
        .then(() => setState('ready'))
        .catch((error) => {
          setErrorMessage(error.message)
          setState('error')
        }),
    []
  )

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const retry = () => {
    setState('loading')
    fetchData()
  }

  // Konsultasi dan chat diperbarui otomatis agar User dan Mitra saling melihat perubahan.
  useEffect(() => {
    if (state !== 'ready') return undefined

    const timer = window.setInterval(() => {
      if (!getCurrentUser() || isBusy() || document.hidden) return
      loadData(['consultations', 'chats', 'bookedSlots', 'activeCalls', 'reminders']).catch(() => {})
    }, REFRESH_MS)

    return () => window.clearInterval(timer)
  }, [state])

  useEffect(() => {
    let timer
    const showError = (event) => {
      setToast(event.detail)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setToast(''), 6000)
    }
    window.addEventListener(ERROR_EVENT, showError)
    return () => {
      window.removeEventListener(ERROR_EVENT, showError)
      window.clearTimeout(timer)
    }
  }, [])

  if (state === 'loading') {
    return (
      <main className="cm-status-page" aria-busy="true">
        <div className="cm-status-card">
          <div className="cm-status-icon cm-api-pulse"><CalmMindMark size={72} /></div>
          <p>Memuat data CalmMind...</p>
        </div>
      </main>
    )
  }

  if (state === 'error') {
    return (
      <main className="cm-status-page">
        <div className="cm-status-card">
          <div className="cm-status-icon"><CalmMindMark size={72} /></div>
          <span className="cm-status-code">SERVER TIDAK TERHUBUNG</span>
          <h1>Data belum bisa dimuat</h1>
          <p>
            {errorMessage}
            <br />
            Alamat API: <code>{API_URL}</code>
          </p>
          <div className="cm-status-actions">
            <button type="button" className="cm-btn cm-btn-primary" onClick={retry}>
              Coba Lagi
            </button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <>
      {children}
      {toast && (
        <div className="cm-api-toast" role="alert">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} aria-label="Tutup pesan">
            ×
          </button>
        </div>
      )}
    </>
  )
}

export default DataGate
