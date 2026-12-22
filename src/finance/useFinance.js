import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client'

const OLD_BACKEND =
  'Backend belum memuat fitur keuangan. Salin ulang folder backend ke htdocs\\calmmind-api.'

const explain = (error) => new Error(error.status === 404 && /alamat/i.test(error.message) ? OLD_BACKEND : error.message)

// Data keuangan sesuai peran yang masuk (Admin atau Mitra). Setiap perubahan
// dibalas server dengan data terbaru, jadi angka selalu berasal dari database.
export function useFinance() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    try {
      setData(await api('finance'))
      setError('')
    } catch (problem) {
      setError(explain(problem).message)
    }
  }, [])

  useEffect(() => {
    let active = true
    api('finance')
      .then((result) => active && setData(result))
      .catch((problem) => active && setError(explain(problem).message))
    return () => {
      active = false
    }
  }, [])

  // Melempar error bila ditolak, agar form bisa menampilkan alasannya.
  const send = async (path, method, body) => {
    setBusy(true)
    try {
      setData(await api(`finance/${path}`, { method, body }))
    } finally {
      setBusy(false)
    }
  }

  return { data, error, busy, reload, send }
}
