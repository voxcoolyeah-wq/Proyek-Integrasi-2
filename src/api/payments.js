// Pembayaran Midtrans Snap. Tagihan dibuat dan diperiksa oleh backend PHP
// (backend/lib/payments.php); browser hanya membuka jendela pembayarannya.

import { useCallback, useEffect, useRef, useState } from 'react'
import { api, getToken } from './client'
import { loadData } from './store'

const PENDING = 'Menunggu Pembayaran'
const POLL_MS = 8000

let snapLoader = null

function loadSnap({ url, clientKey }) {
  if (window.snap) return Promise.resolve(window.snap)
  if (!snapLoader) {
    snapLoader = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = url
      script.dataset.clientKey = clientKey
      script.onload = () => resolve(window.snap)
      script.onerror = () => {
        snapLoader = null
        script.remove()
        reject(new Error('Jendela pembayaran Midtrans gagal dimuat. Periksa koneksi internetmu.'))
      }
      document.head.appendChild(script)
    })
  }
  return snapLoader
}

// Selesai saat User membayar, memilih cara bayar, atau menutup jendela.
// Hasil dari browser tidak dipakai: status asli ditanyakan ke backend.
async function openSnap(snapConfig, token) {
  const snap = await loadSnap(snapConfig)
  return new Promise((resolve) => {
    snap.pay(token, {
      onSuccess: resolve,
      onPending: resolve,
      onError: resolve,
      onClose: resolve,
    })
  })
}

// type: 'Langganan', 'Konsultasi' (Khusus), 'Konsultasi Reguler',
// atau 'Registrasi Mitra'. onPaid dipanggil sekali untuk tiap
// pembayaran yang baru lunas, setelah data terbaru dimuat.
export function usePayments(type, onPaid) {
  const [pending, setPending] = useState([])
  const [serviceFee, setServiceFee] = useState(0)
  const [busy, setBusy] = useState(false)
  const waiting = useRef(new Set())
  const onPaidRef = useRef(onPaid)

  useEffect(() => {
    onPaidRef.current = onPaid
  })

  const receive = useCallback(async (payments) => {
    const paid = []
    payments.forEach((payment) => {
      if (payment.status === PENDING) {
        waiting.current.add(payment.id)
      } else if (waiting.current.delete(payment.id) && payment.status === 'Lunas') {
        paid.push(payment)
      }
    })
    if (paid.length > 0) {
      await loadData(['subscriptions', 'consultations', 'bookedSlots'], { force: true })
      onPaidRef.current(paid[0])
    }
  }, [])

  const refresh = useCallback(async () => {
    if (!getToken()) return // pengunjung tanpa akun tidak punya tagihan
    const { payments, serviceFee: fee } = await api('payments')
    setServiceFee(fee || 0)
    const mine = payments.filter((payment) => payment.type === type)
    setPending(mine.filter((payment) => payment.status === PENDING))
    await receive(mine)
  }, [receive, type])

  useEffect(() => {
    // Beberapa cara bayar kembali ke halaman ini dengan ?order_id=... di alamatnya.
    const orderId = new URLSearchParams(window.location.search).get('order_id')
    if (orderId) {
      waiting.current.add(orderId)
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
    refresh().catch(() => {})
  }, [refresh])

  // Virtual Account atau QRIS bisa dibayar belakangan, jadi status dicek berkala.
  const hasPending = pending.length > 0
  useEffect(() => {
    if (!hasPending) return undefined
    const timer = window.setInterval(() => {
      if (!document.hidden) refresh().catch(() => {})
    }, POLL_MS)
    return () => window.clearInterval(timer)
  }, [hasPending, refresh])

  const run = async (work) => {
    setBusy(true)
    try {
      return await work()
    } finally {
      setBusy(false)
    }
  }

  const openPayment = async (payment, snapConfig) => {
    waiting.current.add(payment.id)
    try {
      await openSnap(snapConfig, payment.snapToken)
    } finally {
      await refresh()
    }
  }

  return {
    pending,
    busy,
    serviceFee, // biaya layanan per transaksi konsultasi berbayar
    // Buat tagihan baru lalu buka Snap. Hasil: jawaban dari backend.
    checkout: (path, body) =>
      run(async () => {
        const result = await api(`payments/${path}`, { method: 'POST', body })
        if (result.payment) await openPayment(result.payment, result.snap)
        return result
      }),
    resume: (id) =>
      run(async () => {
        const { payment, snap } = await api(`payments/${id}/sync`, { method: 'POST' })
        if (payment.status === PENDING) await openPayment(payment, snap)
        else await refresh()
      }),
    cancel: (id) =>
      run(async () => {
        await api(`payments/${id}/cancel`, { method: 'POST' })
        await refresh()
        await loadData(['bookedSlots'], { force: true })
      }),
  }
}
