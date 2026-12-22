// Memuat tombol resmi Google (Google Identity Services).
// Token dari Google diperiksa oleh backend PHP (backend/lib/google.php).

import { api } from './client'

const SCRIPT_URL = 'https://accounts.google.com/gsi/client?hl=id'

let loader = null
let onCredential = () => {}

async function load() {
  const { googleClientId } = await api('auth/config').catch((error) => {
    if (error.status === 404) {
      throw new Error('Backend belum memuat fitur login Google. Salin ulang folder backend ke htdocs\\calmmind-api.')
    }
    throw error
  })
  if (!googleClientId) {
    throw new Error('Login Google belum diatur. Isi google_client_id di config.local.php (lihat README langkah 9).')
  }

  await new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.onload = resolve
    script.onerror = () => {
      script.remove()
      reject(new Error('Tombol Google gagal dimuat. Periksa koneksi internetmu.'))
    }
    document.head.appendChild(script)
  })

  window.google.accounts.id.initialize({
    client_id: googleClientId,
    callback: ({ credential }) => onCredential(credential),
  })
  return window.google.accounts.id
}

// Google hanya boleh diinisialisasi sekali, jadi hasilnya dipakai bersama.
export function loadGoogle() {
  if (!loader) {
    loader = load().catch((error) => {
      loader = null
      throw error
    })
  }
  return loader
}

export function setCredentialHandler(handler) {
  onCredential = handler
}
