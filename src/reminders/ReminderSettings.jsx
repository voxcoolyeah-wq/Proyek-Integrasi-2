import { useState } from 'react'
import { saveReminderSettings } from '../api/store'
import { useList } from '../api/useList'
import { askNoticePermission, noticePermission } from './browserNotice'

const labels = {
  consultation: ['Jadwal konsultasi', 'Saat dikonfirmasi, 24 jam dan 1 jam sebelum sesi'],
  mood: ['Catat mood harian', 'Bila kamu belum mencatat mood hari itu'],
  assessment: ['Self Assessment mingguan', 'Tujuh hari setelah refleksi terakhir'],
  payment: ['Tagihan dan langganan', 'Pembayaran belum selesai dan paket akan berakhir'],
}

const permissionText = {
  granted: 'Aktif. Pengingat juga muncul di layar selama CalmMind terbuka di salah satu tab.',
  denied: 'Diblokir browser. Izinkan lewat ikon di sebelah kiri alamat website.',
  unsupported: 'Browser ini tidak mendukung pemberitahuan di layar.',
}

function ReminderSettings() {
  const settings = useList('reminderSettings')
  const [permission, setPermission] = useState(noticePermission)

  const change = (id, changes) =>
    saveReminderSettings(settings.map((item) => (item.id === id ? { ...item, ...changes } : item)))

  return (
    <div className="reminder-settings">
      {settings.map((item) => (
        <div key={item.id} className="reminder-setting">
          <label>
            <span>
              <strong>{labels[item.id][0]}</strong>
              <small>{labels[item.id][1]}</small>
            </span>
            <input
              type="checkbox"
              checked={item.enabled}
              onChange={(event) => change(item.id, { enabled: event.target.checked })}
            />
          </label>
          {item.time && item.enabled && (
            <label className="reminder-time">
              Ingatkan mulai pukul (WIB)
              <input
                type="time"
                value={item.time}
                onChange={(event) => event.target.value && change(item.id, { time: event.target.value })}
              />
            </label>
          )}
        </div>
      ))}

      <div className="reminder-setting">
        <strong>Pemberitahuan di layar</strong>
        {permission === 'default' ? (
          <button
            type="button"
            className="pm-btn pm-btn-ghost pm-btn-sm"
            onClick={async () => setPermission(await askNoticePermission())}
          >
            Aktifkan pemberitahuan
          </button>
        ) : (
          <small>{permissionText[permission]}</small>
        )}
      </div>
    </div>
  )
}

export default ReminderSettings
