// Pemberitahuan sistem (muncul di layar walau tab CalmMind sedang tidak dibuka).
// Browser hanya mengizinkannya di localhost atau alamat HTTPS.

const supported = () => 'Notification' in window

// 'granted', 'denied', 'default', atau 'unsupported'.
export const noticePermission = () => (supported() ? Notification.permission : 'unsupported')

export async function askNoticePermission() {
  if (!supported()) return 'unsupported'
  return Notification.requestPermission()
}

export function showNotice(reminder, onClick) {
  if (noticePermission() !== 'granted') return
  try {
    const notice = new Notification(`CalmMind: ${reminder.title}`, {
      body: reminder.message,
      tag: reminder.id,
      icon: '/favicon.svg',
    })
    notice.onclick = () => {
      window.focus()
      notice.close()
      onClick()
    }
  } catch {
    // Sebagian browser HP menolak pemberitahuan langsung dari halaman.
  }
}
