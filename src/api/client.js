// Penghubung frontend ke REST API PHP CalmMind (XAMPP).
// Alamat API diatur lewat VITE_API_URL di file .env (lihat .env.example).

export const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost/calmmind-api'
).replace(/\/+$/, '')

const TOKEN_KEY = 'calmmindToken'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

let onUnauthorized = () => {}

// Dipanggil saat token sudah tidak berlaku (misalnya login di perangkat lain berakhir).
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

export async function api(path, { method = 'GET', body, keepalive = false } = {}) {
  const token = getToken()
  let response

  try {
    response = await fetch(`${API_URL}/${path}`, {
      method,
      keepalive,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(
      'Tidak dapat terhubung ke server CalmMind. Pastikan Apache dan MySQL di XAMPP sudah berjalan.',
      0
    )
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    if (response.status === 401 && token) onUnauthorized()
    throw new ApiError(
      data?.error || `Server CalmMind mengalami kendala (kode ${response.status}).`,
      response.status
    )
  }

  return data
}
